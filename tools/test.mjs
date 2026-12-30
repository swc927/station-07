import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {pathToFileURL} from 'node:url'
import {launch} from './browser.mjs'
import {home,sites,stationTarget,near,step,jump,pathTo,dist,boundary,place} from '../neon/motion.js'
import {orbit,follow} from '../neon/camera.js'
import {analyserBands} from '../neon/fft.js'
import {reel} from '../neon/reel.js'
const check=p=>{
 assert(Math.hypot(p.x,p.z)<boundary+.00001)
 for(const o of sites)assert(dist(p,o)>=o.r-.0001,'equipment collision')
 assert(p.y>=0&&p.y<1.01)
}
const walk=home(),run=home(),idle={x:0,z:0}
for(let i=0;i<70;i++){
 step(walk,1/90,{x:1,z:0});step(run,1/90,{x:1,z:0,run:true})
 check(walk);check(run)
}
assert(run.distance>walk.distance*2)
assert(jump(run));assert(!jump(run))
let apex=0
for(let i=0;i<120;i++){step(run,1/90,idle);check(run);apex=Math.max(apex,run.y)}
assert(!run.air&&run.y===0&&apex>.98)
for(let a=0;a<32;a++){
 const theta=a*Math.PI/16
 for(let id=0;id<3;id++){
  const p={...home(),x:7.55*Math.cos(theta),z:7.55*Math.sin(theta)}
  const goal=stationTarget(id,p),route=pathTo(p,goal)
  assert(route.length)
  for(let i=0;i<1850&&route.length;i++){
   step(p,1/90,{...idle,goal:route[0]});check(p)
   if(dist(p,route[0])<.095)route.shift()
  }
  assert(!route.length&&dist(p,goal)<.11,'route stalled')
  if(id>0)assert.equal(near(p),id)
 }
}
const cam=new PerspectiveCamera(48,16/9,.042,750)
const view=orbit()
let max=0
for(let j=0;j<32;j++)for(let i=0;i<32;i++){
 const a=Math.PI*i/16,r=2.09+5.51*(i%5)/4
 const p=place({...home(),x:Math.cos(a)*r,z:Math.sin(a)*r})
 view.yaw=Math.PI*j/16;follow(cam,p,view);cam.updateMatrixWorld()
 assert(cam.position.y<=4.39&&Math.hypot(cam.position.x,cam.position.z)<=8.041,'camera left room')
 for(const pitch of [-.21,.92,1.14]){
  follow(cam,{...p,air:true,y:.99},{...view,pitch,range:6.4})
  assert(cam.position.y<=4.39&&Math.hypot(cam.position.x,cam.position.z)<=8.041,'jump camera left room')
 }
 follow(cam,p,view);cam.updateMatrixWorld()
 const pt=new Vector3(p.x,.98,p.z).project(cam)
 max=Math.max(max,Math.abs(pt.x),Math.abs(pt.y))
 assert(Number.isFinite(pt.x)&&Math.abs(pt.z)<1)
}
assert(max<.95,'player off screen')
for(let i=0;i<2160;i++){
 const {p,shot,day}=reel(i/24)
 check(p);assert(shot.every(Number.isFinite));assert(day>=0&&day<=1)
}
const b=analyserBands({frequencyBinCount:1024,getFloatFrequencyData(v){v.fill(-100);v[32]=-17}},48000)()
assert.equal(b.peakHz,750)
console.log('PASS walk, sprint, jump, landing, 96 routes, 1024 camera bearings and positions, film, FFT calibration')
const browser=await launch()
try{
 const page=await browser.newPage({viewport:{width:1440,height:810}})
 const errors=[],net=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
 page.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())})
 page.setDefaultTimeout(26000)
 await page.addInitScript(()=>{
  // Keep test references outside the renderer to verify video frames, not just button states.
  const create=document.createElement
  window.recordings=[]
  document.createElement=function(tag,...args){
   const el=create.call(this,tag,...args)
   if(tag==='video')window.recordings.push(el)
   return el
  }
 })
 await page.context().setOffline(true)
 await page.goto(pathToFileURL('dist/Horizon-Mission/index.html').href,{waitUntil:'commit'})
 const p=await (await page.waitForSelector('#room')).contentFrame()
 await p.waitForSelector('body[data-ready]',{state:'attached',timeout:95000})
 const press=k=>page.keyboard.press(k),click=s=>p.locator(s).click()
 const shot=async(name,ms=160)=>{await p.waitForTimeout(ms);await page.screenshot({path:'dist/'+name+'.jpg',quality:94})}
 async function checkRoom(id){
  await p.waitForSelector('body[data-room='+id+'][data-ready]',{state:'attached',timeout:70000})
  const first=id==='sky'?'morning':'night'
  await shot(id+'-'+first,1000)
  assert.equal(await p.getAttribute('body','data-time'),first)
  await click('[data-time="'+(id==='sky'?0:1)+'"]')
  const dst=id==='sky'?0:1
  await p.waitForFunction(d=>window.daylight()===d,dst)
  await shot(id+'-'+(id==='sky'?'night':'morning'),310)
  await press('t')
  await p.waitForFunction(d=>window.daylight()===d,1-dst)
  console.log('PASS lighting switch and shortcut on '+id)
 }
 await p.waitForFunction(()=>document.body.dataset.footage==='playing')
 assert.equal(await p.textContent('#nowShowing'),'To orbit')
 await checkRoom('neon')
 const fromFilm=name=>p.evaluate(key=>{
  const v=window.recordings.find(v=>v.dataset.clip===key&&v.src)
  const out=document.createElement('canvas')
  out.width=112;out.height=64
  const context=out.getContext('2d')
  context.drawImage(v,0,0,112,64)
  return {wall:performance.now()/1000,pixels:Array.from(context.getImageData(0,0,112,64).data),time:v.currentTime,width:v.videoWidth,frames:v.getVideoPlaybackQuality().totalVideoFrames}
 },name)
 const select=async n=>{
  await click('#chooseView')
  await click('[data-env="'+n+'"]')
 }
 const ready=async name=>p.waitForFunction(key=>document.body.dataset.footage==='playing'&&
  window.recordings.some(v=>v.dataset.clip===key&&v.src&&!v.paused&&v.readyState>=2),name)
 await press('o');await p.waitForSelector('#viewList[open]')
 assert.equal(await p.locator('#viewList .group button').count(),14)
 assert(await p.evaluate(()=>[...document.querySelectorAll('#viewList img')].every(pic=>pic.naturalWidth>0)))
 await shot('choose-view');await press('Escape')
 await ready('mission')
 await press('p')
 await p.locator('#timeline').fill('39')
 await shot('mission-room',500)
 await press('c')
 await shot('flight-chapters')
 assert.equal(await p.locator('#flightGrid button').count(),6)
 for(const at of [21,172,267,423,532,502]){
  if(at!==21)await click('#openChapters')
  await click('[data-cue="'+at+'"]')
  await p.waitForFunction(t=>document.body.classList.contains('observing')&&window.recordings.some(v=>v.src&&!v.seeking&&!v.paused&&v.currentTime>=t&&v.currentTime<t+3),at)
 }
 await press('p');await p.locator('#timeline').fill('518')
 await shot('mission-landing',500)
 await press('r');await ready('mission')
 await p.waitForFunction(()=>window.recordings.some(v=>v.src&&v.currentTime<2&&!v.seeking))
 await press('g')
 await select(12);await ready('falcon')
 await press('p')
 await p.locator('#timeline').fill('14')
 await shot('launch-room',750)
 await press('g');await shot('launch-window',420)
 await click('#replay');await ready('falcon')
 assert((await fromFilm('falcon')).time<1.5)
 await press('g')
 await p.locator('#timeline').fill('160')
 await p.waitForFunction(()=>window.recordings.some(v=>v.src&&v.currentTime>=160&&!v.seeking))
 await press('r')
 await p.waitForFunction(()=>window.recordings.some(v=>v.src&&!v.paused&&v.currentTime<2&&!v.seeking))
 await press('u');await ready('mission');await press('u');await ready('charlotte')
 console.log('PASS six flight chapters, replay from pause in Look out, keyboard restart and next view')
 for(const [i,name,seconds] of [[8,'charlotte',219],[9,'manhattan',301],[10,'earth',900],[11,'helene',618],[12,'falcon',174],[13,'mission',617]]){
  if(i!==8)await select(i)
  await ready(name)
  const v=await p.evaluate(()=>{
   const active=window.recordings.filter(v=>v.src)
   return [active.length,Math.round(active[0].duration),active[0].playbackRate,active[0].muted,active[0].loop]
  })
  assert.deepEqual(v,[1,seconds,1,true,true])
  const a=await fromFilm(name)
  await shot('long-'+name,1200)
  const b=await fromFilm(name)
  const elapsed=b.wall-a.wall,played=b.time-a.time
  assert(b.frames>a.frames&&played>.7&&b.pixels.some((pixel,j)=>pixel!==a.pixels[j]))
  assert(Math.abs(played-elapsed)<.20,'Playback out of sync with the wall clock')
  console.log(name,'playback seconds',played.toFixed(3),'elapsed',elapsed.toFixed(3))
  await press('g');await press('h');await shot('look-'+name);await press('h');await press('g')
  await press('p')
  await p.waitForFunction(()=>document.body.dataset.footage==='paused')
  await p.locator('#timeline').fill('63')
  await p.waitForFunction(()=>window.recordings.some(v=>v.src&&v.paused&&!v.seeking&&Math.abs(v.currentTime-63)<.2))
  await press('p');await ready(name)
  console.log('PASS',name,seconds,'s, 1x silent video, moving pixels, seek and resume')
 }
 await press('u');await ready('charlotte')
 assert((await fromFilm('charlotte')).time>=62.9)
 await press('t');await p.waitForFunction(()=>window.daylight()===1)
 assert((await fromFilm('charlotte')).time>63.5)
 await press('t');await p.waitForFunction(()=>window.daylight()===0)
 await click('#chooseView')
 const file=page.waitForEvent('filechooser')
 await click('#pickFile')
 await (await file).setFiles('assets/motion/hk-day.mp4')
 await ready('local')
 assert(await p.evaluate(()=>window.recordings.some(v=>v.src&&v.muted&&v.playbackRate===1)))
 await select(10);await ready('earth')
 await select(12);await ready('falcon')
 assert((await fromFilm('falcon')).time>=62.9)
 await select(14);await ready('local')
 await select(8);await press('u');await press('u');await press('u');await ready('helene')
 assert.equal(await p.evaluate(()=>window.recordings.filter(v=>v.src).length),1)
 console.log('PASS gallery thumbnails, saved playheads, lighting independence, local file and rapid changes')
 async function movement(index,name){
  await click('#chooseView');await click('[data-env="'+index+'"]')
  await p.waitForFunction(key=>window.recordings.some(v=>v.dataset.clip===key&&v.src&&!v.paused&&v.currentTime>.13)&&document.body.dataset.footage==='playing',name)
  const a=await fromFilm(name)
  await press('h');await shot('motion-'+name,550);await press('h')
  const b=await fromFilm(name)
  const change=b.pixels.reduce((total,n,i)=>total+Math.abs(n-a.pixels[i]),0)/b.pixels.length
  assert.equal(b.width,1920)
  assert(a.time!==b.time&&a.frames<b.frames&&change>.025,'Video motion absent for '+name)
  console.log('PASS',name,'frames',b.frames-a.frames,'mean change',change.toFixed(2))
 }
 for(const [index,name] of [[4,'hk-night'],[5,'ny-night'],[6,'iss'],[7,'orion']]){
  await movement(index,name)
  await click('#windowView');await press('h');await shot('motion-'+name+'-window',650);await press('h')
  await click('#windowView')
  if(index<6){
   await press('t');await p.waitForFunction(()=>window.daylight()===1)
   await movement(index,index===4?'hk-day':'ny-day')
   await press('t');await p.waitForFunction(()=>window.daylight()===0)
  }
 }
 await press('m');await p.waitForSelector('#tune[aria-pressed=true]')
 await click('#filmSpeed')
 assert(await p.evaluate(()=>window.recordings.some(v=>v.src&&v.playbackRate===.75)))
 await click('#filmSpeed')
 assert(await p.evaluate(()=>window.recordings.some(v=>v.src&&v.playbackRate===.5)))
 await click('#filmSpeed')
 await click('#pauseFilm')
 await p.waitForFunction(()=>document.body.dataset.footage==='paused')
 const paused=await fromFilm('orion')
 await p.waitForTimeout(500)
 assert(Math.abs((await fromFilm('orion')).time-paused.time)<.03)
 assert.equal(await p.getAttribute('#tune','aria-pressed'),'true')
 await press('p');await p.waitForFunction(()=>document.body.dataset.footage==='playing')
 await press('m');await p.waitForSelector('#tune[aria-pressed=false]')
 await press('u');await p.waitForSelector('[data-env="4"][aria-pressed=true]',{state:'attached'})
 await click('#stillSet');await p.waitForFunction(()=>document.body.dataset.footage==='original')
 assert(await p.evaluate(()=>window.recordings.every(v=>!v.src)))
 console.log('PASS speed, movie pause, resume, separate audio, release and original views')
 await click('#windowView');await p.waitForSelector('body.observing',{state:'attached'})
 await shot('harbour-view',370)
 await click('#location');await p.waitForSelector('#sources[open]')
 assert.equal(await p.locator('#sources a[href^="https://www.youtube.com/watch?v="]').count(),14)
 await press('Escape');await p.waitForSelector('#sources',{state:'hidden'})
 await press('g');await p.waitForSelector('body:not(.observing)',{state:'attached'})
 for(const [i,name] of [[1,'orbit'],[2,'carina'],[3,'galaxy']]){
  await click('#chooseView');await click('[data-env="'+i+'"]')
  await p.waitForSelector('[data-env="'+i+'"][aria-pressed=true]',{state:'attached'})
  await press('h');await shot(name+'-room',580)
  await press('g');await shot(name+'-view',490)
  await press('h')
  await page.mouse.move(520,365);await page.mouse.down();await page.mouse.move(670,415);await page.mouse.up()
  await page.mouse.wheel(0,-160);await shot(name+'-pan',380)
  await press('Escape');await p.waitForSelector('body:not(.observing)',{state:'attached'})
 }
 await press('u');await p.waitForSelector('[data-env="0"][aria-pressed=true]',{state:'attached'})
 console.log('PASS all four destinations, unobstructed mode, return and credits')
 await press('h');await shot('clean-night')
 await press('t');await p.waitForFunction(()=>window.daylight()===1);await shot('clean-day')
 await press('h');await press('t');await p.waitForFunction(()=>window.daylight()===0)
 await press('b');await p.waitForFunction(()=>document.body.dataset.footage==='playing')
 await press('m');await p.waitForSelector('#tune[aria-pressed=true]')
 await p.locator('#tune').hover()
 await p.locator('#loudness').focus()
 await press('ArrowLeft')
 assert.equal(await p.locator('#loudness').inputValue(),'62')
 await page.keyboard.down('w')
 await p.waitForSelector('#act:not([hidden])');await page.keyboard.up('w')
 await shot('walk')
 await press('Space');await shot('jump',375)
 await p.waitForSelector('#act:not([hidden])')
 await press('e');await p.waitForSelector('[data-mode="1"][aria-pressed=true]')
 await shot('frequency',1430)
 await press('Home')
 await page.mouse.click(1126,348);await p.waitForSelector('#analysis[open]')
 assert.match(await p.innerText('#heading'),/Acoustic/)
 await shot('spectrum',310)
 const signal=()=>p.evaluate(()=>document.querySelector('#readout canvas').toDataURL().slice(-17000))
 const a=await signal();await p.waitForTimeout(270);assert.notEqual(a,await signal())
 await press('Escape');await press('Home')
 await page.mouse.click(288,349);await p.waitForSelector('#analysis[open]')
 assert.match(await p.innerText('#heading'),/Radar scope/)
 await press('Escape');await press('Home')
 await click('[data-mode="2"]');await press('f');await shot('terrain',1800)
 await press('v');await p.waitForSelector('#perspective[aria-pressed=true]');await shot('first')
 await press('v');await press('h');assert(await p.locator('body.clear').count());await press('h')
 await page.mouse.move(420,390);await page.mouse.down();await page.mouse.move(1012,400,{steps:14});await page.mouse.up()
 await page.mouse.wheel(0,100);await shot('turn')
 await press('Home');await press('1')
 await click('#help');await p.waitForSelector('#guide[open]');await press('Escape')
 await press('m');await p.waitForSelector('#tune[aria-pressed=false]')
 console.log('PASS offline launch, live spectrum, walking, jump, interaction, both instrument dialogs, three models, scan, orbit, first person and reset')
 for(const [width,height] of [[1440,810],[1280,720],[1120,732],[1024,600],[844,390],[768,800],[390,844],[360,720]]){
  await page.setViewportSize({width,height});await p.waitForTimeout(220)
  const ok=await p.evaluate(()=>{
   const visible=e=>e.getBoundingClientRect().width>0
   const rects=[...document.querySelectorAll('header button,#mediaBar button,#vistas button,.picks button,.hotkey,.touch button,#pad,.brand')].filter(visible).map(o=>o.getBoundingClientRect())
   return rects.every((r,i)=>r.right<=innerWidth+1&&r.left>=0&&r.bottom<=innerHeight+1&&rects.slice(i+1).every(q=>q.left>=r.right||r.left>=q.right||q.top>=r.bottom||r.top>=q.bottom))
  })
  assert(ok,'controls overlap at '+width)
  if(width===390||width===844)await shot('layout-'+width)
 }
 await page.mouse.move(74,640);await page.mouse.down();await page.mouse.move(73,604)
 await p.waitForSelector('#act:not([hidden])');await page.mouse.up()
 await click('#leap');await shot('pad-hop',330)
 assert.deepEqual(net,[]);assert.deepEqual(errors,[])
 console.log('PASS eight layouts and movement pad, no external requests or browser errors')
 await page.setViewportSize({width:1440,height:810})
 await press('Home');await press('1')
 await select(10);await ready('earth')
 await click('#chooseRoom');await shot('room-menu',270);await press('Escape')
 await p.waitForSelector('#roomList',{state:'hidden'})
 for(const id of ['src','sky','classic','neon']){
  await click('#chooseRoom');await click('#destinations button[data-room='+id+']')
  if(id==='neon'){
   await p.waitForSelector('body[data-room=neon][data-ready]',{state:'attached',timeout:70000})
  }else{
   await checkRoom(id)
   if(id==='src'){
    await click('[data-cam="1"]');await shot('original-desk',1100)
    await click('#play');await p.waitForSelector('#play[aria-pressed=true]')
    await click('#play')
   }else{
    await press('v');await p.waitForSelector('#perspective[aria-pressed=true]')
    await press('m');await p.waitForSelector('#tune[aria-pressed=true]')
    await press('m')
   }
  }
 }
 assert.deepEqual(net,[]);assert.deepEqual(errors,[])
 await ready('earth')
 assert((await fromFilm('earth')).time>61)
 console.log('PASS four rooms offline and return to the selected view')
 await page.close()
 const device=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 device.on('pageerror',e=>errors.push(e.message))
 await device.context().setOffline(true)
 device.setDefaultTimeout(20000)
 await device.goto(pathToFileURL('dist/Horizon-Mission/index.html').href,{waitUntil:'commit'})
 const phone=await (await device.waitForSelector('#room')).contentFrame()
 await phone.waitForSelector('body[data-ready]',{state:'attached',timeout:95000})
 await phone.waitForFunction(()=>document.body.dataset.footage==='playing'&&Math.round(+document.getElementById('timeline').max)===617)
 await phone.locator('#pauseFilm').tap()
 await phone.locator('#openChapters').tap()
 await phone.locator('[data-cue="502"]').tap()
 await phone.waitForSelector('body.observing',{state:'attached'})
 await phone.locator('#windowView').tap()
 await phone.locator('#pauseFilm').tap()
 await phone.locator('#timeline').fill('39')
 await phone.waitForTimeout(500)
 await device.screenshot({path:'dist/launch-touch.jpg',quality:94})
 await phone.locator('#replay').tap()
 await phone.waitForFunction(()=>document.body.dataset.footage==='playing'&&Number(document.getElementById('timeline').value)<2)
 await phone.locator('#chooseView').tap()
 await device.screenshot({path:'dist/choose-touch.jpg',quality:94})
 await phone.locator('[data-env="10"]').tap()
 await phone.waitForFunction(()=>document.body.dataset.footage==='playing'&&document.getElementById('timeline').max==='900')
 await phone.locator('#chooseView').tap()
 await phone.locator('[data-env="6"]').tap()
 await phone.waitForFunction(()=>document.body.dataset.footage==='playing')
 await phone.locator('#pauseFilm').tap()
 await phone.waitForFunction(()=>document.body.dataset.footage==='paused')
 await phone.locator('#pauseFilm').tap()
 await phone.waitForFunction(()=>document.body.dataset.footage==='playing')
 await phone.locator('#windowView').tap()
 await phone.waitForSelector('body.observing',{state:'attached'})
 await device.screenshot({path:'dist/orbit-touch.jpg',quality:94})
 await phone.locator('#windowView').tap()
 await phone.waitForSelector('body:not(.observing)',{state:'attached'})
 await phone.locator('#chooseView').tap()
 await phone.locator('[data-env="4"]').tap()
 await phone.locator('#chooseRoom').tap()
 await device.screenshot({path:'dist/rooms-touch.jpg',quality:94})
 await phone.locator('#roomExit').tap()
 await phone.locator('[data-time="1"]').tap()
 await phone.waitForFunction(()=>window.daylight()===1)
 await phone.locator('[data-mode="1"]').tap()
 await phone.waitForSelector('[data-mode="1"][aria-pressed=true]')
 const touch=await device.context().newCDPSession(device)
 const slide=(type,points)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:points})
 const pad=await phone.locator('#pad').boundingBox()
 const x=pad.x+pad.width/2,y=pad.y+pad.height/2
 await slide('touchStart',[{x,y}]);await slide('touchMove',[{x,y:y-40}])
 await phone.waitForSelector('#act:not([hidden])')
 await slide('touchEnd',[])
 await phone.locator('#act').tap()
 await phone.waitForSelector('[data-mode="2"][aria-pressed=true]')
 await phone.locator('#leap').tap()
 await phone.waitForSelector('#act',{state:'hidden'})
 await phone.waitForSelector('#act:not([hidden])')
 await device.setViewportSize({width:844,height:390})
 await phone.locator('#reset').tap()
 await phone.waitForTimeout(250)
 await device.screenshot({path:'dist/landscape-touch.jpg',quality:94})
 await phone.locator('#perspective').tap()
 await phone.waitForSelector('#perspective[aria-pressed=true]')
 assert.deepEqual(errors,[])
 console.log('PASS emulated touch, movement, change projection, jump, landing, landscape view and camera')
}finally{await browser.close()}
