import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {pathToFileURL} from 'node:url'
import {launch} from './browser.mjs'
import {home,sites,stationTarget,near,step,jump,pathTo,dist,boundary,place} from '../sky/motion.js'
import {orbit,follow} from '../sky/camera.js'
import {analyserBands} from '../sky/fft.js'
import {reel} from '../sky/reel.js'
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
const cam=new PerspectiveCamera(48,16/9,.042,190)
const view=orbit()
let max=0
for(let j=0;j<32;j++)for(let i=0;i<32;i++){
 const a=Math.PI*i/16,r=2.09+5.51*(i%5)/4
 const p=place({...home(),x:Math.cos(a)*r,z:Math.sin(a)*r})
 view.yaw=Math.PI*j/16;follow(cam,p,view);cam.updateMatrixWorld()
 const pt=new Vector3(p.x,.98,p.z).project(cam)
 max=Math.max(max,Math.abs(pt.x),Math.abs(pt.y))
 assert(Number.isFinite(pt.x)&&Math.abs(pt.z)<1)
}
assert(max<.95,'player off screen')
for(let i=0;i<2160;i++){
 const {p,shot}=reel(i/24)
 check(p);assert(shot.every(Number.isFinite))
}
const b=analyserBands({frequencyBinCount:1024,getFloatFrequencyData(v){v.fill(-100);v[32]=-17}},48000)()
assert.equal(b.peakHz,750)
console.log('PASS walk, sprint, jump, landing, 96 routes, 1024 camera bearings and positions, film, FFT calibration')
const browser=await launch()
try{
 const p=await browser.newPage({viewport:{width:1440,height:810}})
 const errors=[],net=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,180))})
 p.on('request',r=>{if(/^https?:/.test(r.url()))net.push(r.url())})
 p.setDefaultTimeout(12500)
 await p.context().setOffline(true)
 await p.goto(pathToFileURL('dist/Aerie.html').href,{waitUntil:'commit'})
 await p.waitForSelector('body[data-ready]',{state:'attached',timeout:95000})
 const press=k=>p.keyboard.press(k),click=s=>p.locator(s).click()
 const shot=async(name,ms=160)=>{await p.waitForTimeout(ms);await p.screenshot({path:'dist/'+name+'.jpg',quality:94})}
 await shot('start',900)
 await press('m');await p.waitForSelector('#tune[aria-pressed=true]')
 await p.locator('#tune').hover()
 await p.locator('#loudness').focus()
 await press('ArrowLeft')
 assert.equal(await p.locator('#loudness').inputValue(),'62')
 await p.keyboard.down('w')
 await p.waitForSelector('#act:not([hidden])');await p.keyboard.up('w')
 await shot('walk')
 await press('Space');await shot('jump',375)
 await p.waitForSelector('#act:not([hidden])')
 await press('e');await p.waitForSelector('[data-mode="1"][aria-pressed=true]')
 await shot('lotus',1430)
 await press('Home')
 await p.mouse.click(1126,292);await p.waitForSelector('#analysis[open]')
 assert.match(await p.innerText('#heading'),/Acoustic/)
 await shot('spectrum',310)
 const signal=()=>p.evaluate(()=>document.querySelector('#readout canvas').toDataURL().slice(-17000))
 const a=await signal();await p.waitForTimeout(270);assert.notEqual(a,await signal())
 await press('Escape');await press('Home')
 await p.mouse.click(283,307);await p.waitForSelector('#analysis[open]')
 assert.match(await p.innerText('#heading'),/Field notes/)
 await press('Escape');await press('Home')
 await click('[data-mode="2"]');await press('f');await shot('orrery',1800)
 await press('v');await p.waitForSelector('#perspective[aria-pressed=true]');await shot('first')
 await press('v');await press('h');assert(await p.locator('body.clear').count());await press('h')
 await p.mouse.move(420,390);await p.mouse.down();await p.mouse.move(1012,400,{steps:14});await p.mouse.up()
 await p.mouse.wheel(0,100);await shot('turn')
 await press('Home');await press('1')
 await click('#help');await p.waitForSelector('#guide[open]');await press('Escape')
 await press('m');await p.waitForSelector('#tune[aria-pressed=false]')
 console.log('PASS offline launch, live spectrum, walking, jump, interaction, both instrument dialogs, three models, scan, orbit, first person and reset')
 for(const [width,height] of [[1440,810],[1280,720],[1120,732],[1024,600],[844,390],[768,800],[390,844],[360,720]]){
  await p.setViewportSize({width,height});await p.waitForTimeout(220)
  const ok=await p.evaluate(()=>{
   const visible=e=>e.getBoundingClientRect().width>0
   const rects=[...document.querySelectorAll('header button,.picks button,.hotkey,.touch button,#pad,.brand')].filter(visible).map(o=>o.getBoundingClientRect())
   return rects.every((r,i)=>r.right<=innerWidth+1&&r.left>=0&&r.bottom<=innerHeight+1&&rects.slice(i+1).every(q=>q.left>=r.right||r.left>=q.right||q.top>=r.bottom||r.top>=q.bottom))
  })
  assert(ok,'controls overlap at '+width)
  if(width===390||width===844)await shot('layout-'+width)
 }
 await p.mouse.move(74,640);await p.mouse.down();await p.mouse.move(73,604)
 await p.waitForSelector('#act:not([hidden])');await p.mouse.up()
 await click('#leap');await shot('pad-hop',330)
 assert.deepEqual(net,[]);assert.deepEqual(errors,[])
 console.log('PASS eight layouts and movement pad, no external requests or browser errors')
 await p.close()
 const phone=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
 phone.on('pageerror',e=>errors.push(e.message))
 await phone.context().setOffline(true)
 phone.setDefaultTimeout(20000)
 await phone.goto(pathToFileURL('dist/Aerie.html').href,{waitUntil:'commit'})
 await phone.waitForSelector('body[data-ready]',{state:'attached',timeout:95000})
 await phone.locator('[data-mode="1"]').tap()
 await phone.waitForSelector('[data-mode="1"][aria-pressed=true]')
 const touch=await phone.context().newCDPSession(phone)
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
 await phone.setViewportSize({width:844,height:390})
 await phone.locator('#reset').tap()
 await phone.waitForTimeout(250)
 await phone.screenshot({path:'dist/landscape-touch.jpg',quality:94})
 await phone.locator('#perspective').tap()
 await phone.waitForSelector('#perspective[aria-pressed=true]')
 assert.deepEqual(errors,[])
 console.log('PASS emulated touch, movement, change projection, jump, landing, landscape view and camera')
}finally{await browser.close()}
