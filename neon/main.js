import {nextView,launchView,missionView,chapters,localView,firstFilm,recordings} from './recordings.js'
import {installChooser,viewName,clock} from './views.js'
import {wallCamera} from './wall-hardware.js'
import {installMarkets} from './markets.js'
import {createStage} from './stage.js'
import {createPlayer} from './audio.js'
import {species} from './instruments.js'
import {icons} from './icons.js'
import {entrance,orbit,follow} from './camera.js'
import {step,jump,sites,stationTarget,near,pathTo,dist,clamp,sin,cos,hypot,atan2} from './motion.js'

const $=id=>document.getElementById(id),all=s=>[...document.querySelectorAll(s)]
const world=$('world'),keys=new Set(),active=new Map(),axes={x:0,z:0},body=document.body
const hero=entrance(),view=orbit()
const modal=()=>$('marketLens').open||$('leaders').open||$('markets').open||$('chapters').open||$('viewList').open||$('sources').open||$('guide').open||$('analysis').open
const key=k=>Number(keys.has(k))
const next=()=>new Promise(r=>requestAnimationFrame(r))
let scene,marketScreens,t=0,last=0,mode=0,path=[],arrival=-1,focus=-1,sweep=-10,gesture=-10,aim=null,timer
all('[data-glyph]').forEach(b=>b.innerHTML=icons[b.dataset.glyph])
const choices=all('[data-mode]')
function notify(text,ms=2100){
 $('toast').hidden=false;$('toast').textContent=text
 clearTimeout(timer);timer=setTimeout(()=>$('toast').hidden=true,ms)
}
const music=createPlayer($('tune'),$('loudness'),icons,notify)
const meter=$('meter').getContext('2d')
function waveform(data){
 meter.clearRect(0,0,82,38);meter.fillStyle='#57efff'
 for(let i=0;i<13;i++){
  const h=data.peakHz?Math.min(38,3+data[i*4]*.17):4+19*Math.sin(i*.64)**2
  meter.fillRect(2+i*6,(38-h)*.5,3,h)
 }
}
function cancelWalk(){path=[];arrival=-1}
function stopInput(){
 keys.clear();axes.x=axes.z=0;active.clear()
 $('pad').firstElementChild.style.transform=''
}
function straighten(){
 hero.speed=hero.vx=hero.vz=0;cancelWalk();stopInput();$('tooltip').hidden=true
}
let env=parent.savedView??missionView,lens=null,watching=false,bank=0,reading=-1
const recent=[0,4]
const timeline=$('timeline')
timeline.oninput=()=>scene?.movie.seek(+timeline.value)
function transport(){
 if(env<8)return
 const v=scene.movie.progress()
 timeline.disabled=$('openChapters').disabled=$('replay').disabled=!v
 if(v){
  if(+timeline.max!==v.duration)timeline.max=v.duration
  if(Math.abs(+timeline.value-v.currentTime)>.07)timeline.value=v.currentTime
 }
 const stamp=v?clock(v.currentTime)+' / '+clock(Math.round(v.duration)):body.dataset.footage==='error'?'Unavailable':'Loading…'
 if($('timecode').textContent!==stamp)$('timecode').textContent=stamp
}
function switchSet(set){selectWorld(recent[set])}
$('videoSet').onclick=()=>switchSet(1)
$('stillSet').onclick=()=>switchSet(0)
$('replay').onclick=()=>scene?.movie.replay()
$('openChapters').onclick=()=>{
 straighten();$('chapters').showModal();$('chapters').scrollTop=0
}
for(const [at,label] of chapters){
 const btn=document.createElement('button'),pic=new Image(),text=document.createElement('b'),time=document.createElement('small')
 pic.src='views/flight-'+at+'.jpg';pic.alt=''
 text.textContent=label;time.textContent=clock(at)
 btn.append(pic,time,text)
 btn.dataset.cue=at
 btn.onclick=()=>{
  $('chapters').close()
  setView(true);scene.movie.replay(at)
 }
 $('flightGrid').append(btn)
}
$('pauseFilm').onclick=()=>scene?.movie.toggle()
$('filmSpeed').onclick=()=>{
 if(!scene)return
 const rate=scene.movie.speed()
 $('filmSpeed').textContent=rate+'×'
 $('filmSpeed').setAttribute('aria-label','Window playback speed '+rate+' times. Select to change.')
}
addEventListener('footage',()=>{
 const state=body.dataset.footage
 const play=['blocked','paused','error'].includes(state)
 const label=state==='error'?'Retry window video':play?'Play window video':'Pause window video'
 $('pauseFilm').title=label+' (P)'
 $('pauseFilm').setAttribute('aria-label',label)
 $('transport').setAttribute('d',play?'M5 2L18 10L5 18Z':'M4 3h4v14H4zm8 0h4v14h-4z')
 const blocked='Select Play to start the window video'
 const failed=env===localView?'Try an MP4 or WebM supported by your browser.':'Video unavailable. Keep the views folder beside index.html and press P to retry.'
 if(state==='blocked')notify(blocked)
 else if(state==='error')notify(failed,5000)
 else if([blocked,failed].includes($('toast').textContent)){
  clearTimeout(timer);$('toast').hidden=true
 }
})
function setView(look){
 if(watching)showWall(false)
 straighten()
 body.classList.toggle('observing',look)
 $('windowView').setAttribute('aria-pressed',look)
 $('windowView').querySelector('span').textContent=look?'Back':'Look out'
 $('windowView').title=look?'Back to room (G)':'Unobstructed view (G)'
 lens=look?{pitch:env===1?.104:0,yaw:-.12,fov:recordings[env-firstFilm]?.fov??[36,58,44,64,50,48,53,51][env]??48}:null
 world.style.cursor=''
 syncCamera()
}
function selectWorld(n){
 env=n
 const recorded=n>=4,long=n>=8
 if(n!==localView)parent.savedView=n
 if(!long)recent[Number(recorded)]=n
 $('videoSet').hidden=$('stillSet').hidden=long
 $('videoSet').setAttribute('aria-pressed',recorded)
 $('stillSet').setAttribute('aria-pressed',!recorded)
 $('filmSpeed').hidden=!recorded||long
 $('pauseFilm').hidden=!recorded
 $('position').hidden=!long
 $('replay').hidden=n!==launchView&&n!==missionView
 $('openChapters').hidden=n!==missionView
 body.classList.toggle('mission',n===missionView)
 all('[data-env]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.env===n))
 $('location').querySelector('span').textContent=$('nowShowing').textContent=viewName(n)
 if(lens)setView(true)
 if(scene)scene.movie.update(n,window.daylight())
}
installChooser(selectWorld,file=>scene.movie.chooseFile(file),straighten)
selectWorld(env)
$('windowView').onclick=()=>setView(!lens)
all('[data-source]').forEach(b=>b.onclick=()=>{
 if($('guide').open)$('guide').close()
 straighten();$('sources').showModal()
})
function perspective(){
 view.first=!view.first
 view.pitch=view.first?.025:orbit().pitch
 syncCamera()
 $('perspective').setAttribute('aria-pressed',view.first)
 $('perspective').title=view.first?'Third person (V)':'First person (V)'
}
// The room stays loaded while the rear display rig is deployed.
function setBank(n){
 bank=n
 all('[data-bank]').forEach(b=>b.setAttribute('aria-pressed',Number(b.dataset.bank)===n))
 syncCamera()
}
for(let i=1;i<=5;i++){
 const button=document.createElement('button')
 button.textContent=i
 button.dataset.bank=i
 button.title='Screens '+((i-1)*20+1)+'–'+(i*20)
 button.setAttribute('aria-label',button.title)
 document.querySelector('.wallBank').append(button)
}
all('[data-bank]').forEach(b=>b.onclick=()=>setBank(Number(b.dataset.bank)))
function showWall(value,initial){
 if(!scene)return
 if(reading>=0)readScreen(-1)
 straighten()
 watching=scene.markets.wall.visible=value
 body.classList.toggle('watching',value)
 world.style.cursor=''
 setBank(initial??(value&&innerWidth<innerHeight?1:0))
 world.focus({preventScroll:true})
}
let readBarHeight=0
new ResizeObserver(([entry])=>{
 readBarHeight=entry.target.offsetHeight
}).observe($('readControls').firstElementChild)
// Inspect the actual monitor without changing the operator or orbit camera.
function readScreen(index){
 if(index===reading)return
 if(index>=0){
  if(watching)showWall(false)
  if(lens)setView(false)
  if(body.classList.contains('clear'))clearHud(false)
 }
 straighten()
 reading=index
 body.classList.toggle('reading',index>=0)
 world.style.cursor=''
 syncCamera()
 if(!modal())world.focus({preventScroll:true})
}
function syncCamera(){
 if(!scene)return
 const cam=scene.camera
 cam.near=.042
 if(reading>=0){
  const face=scene.markets.screens[reading],{width,height}=face.geometry.parameters
  const distance=1.85,fit=Math.min(.72,1-2*(readBarHeight+12)/innerHeight)
  const span=Math.max(height/Math.max(.35,fit),width/(cam.aspect*(cam.aspect<1?.93:.79)))
  cam.position.copy(face.position)
  cam.quaternion.copy(face.quaternion)
  cam.translateZ(distance)
  cam.fov=2*Math.atan(span/(2*distance))*180/Math.PI
  cam.updateProjectionMatrix()
 }else if(watching){
  wallCamera(cam,bank,scene.markets)
 }else if(lens){
  const {yaw,pitch,fov}=lens
  cam.position.set(0,1.8,-7.1)
  cam.rotation.set(-pitch,yaw,0,'YXZ')
  // Keep the entire 16:9 broadcast between the controls, even in portrait.
  const fit=env===missionView?Math.min(body.classList.contains('clear')?1:.76,cam.aspect*9/16):1
  cam.fov=2*Math.atan(Math.tan(fov*Math.PI/360)/fit)*180/Math.PI;cam.updateProjectionMatrix()
 }else follow(cam,hero,view)
 cam.updateMatrixWorld()
}
function reset(){
 if(reading>=0)readScreen(-1)
 if(watching)showWall(false)
 if(lens)setView(false)
 straighten();Object.assign(hero,entrance());Object.assign(view,orbit())
 syncCamera()
 $('perspective').title='First person (V)';$('perspective').setAttribute('aria-pressed','false')
 sweep=gesture=-10;aim=null;wasScanning=false
 $('toast').hidden=true
}
function point(id){
 const o=sites[id]
 aim=atan2(hero.x-o.x,hero.z-o.z);gesture=t
}
function project(i){
 mode=i;choices.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
 $('subject').textContent=species[i]
 point(0);sweep=t
}
function scan(){point(0);sweep=t;notify('Scanning '+species[mode].toLowerCase(),1450)}
function use(id){
 if(id<0||hero.air||modal())return
 straighten();point(id)
 if(id===0){project((mode+1)%3);return}
 $('heading').textContent=id===1?'Radar scope':'Acoustic spectrum'
 $('summary').textContent=id===1?'Simulated orbital traffic. Select a projection at the central emitter to change the tracking profile.':'Play Night Relay to measure its frequency spectrum. The display uses a test wave when the music is off.'
 $('readout').replaceChildren(scene.images[id-1]);$('analysis').showModal()
}
function route(hit){
 if(!hit)return
 const i=hit.id
 if(hit.beacon){marketScreens.read(i-3);return}
 if(reading>=0&&i<3)return
 if(i>=3){marketScreens.inspect(i-3);return}
 if(i>=0&&near(hero)===i&&!hero.air){use(i);return}
 path=pathTo(hero,i<0?{x:hit.x,z:hit.z}:stationTarget(i,hero));arrival=i
 if(!path.length)notify('Choose a spot on the walkway')
}
function doJump(){if(!modal())jump(hero)}
$('act').onclick=()=>use(near(hero))
$('hop').onclick=$('leap').onclick=doJump
$('pulse').onclick=$('sweep').onclick=scan
$('perspective').onclick=perspective;$('reset').onclick=reset
$('help').onclick=()=>{straighten();$('guide').showModal()}
$('expand').hidden=!document.fullscreenEnabled
$('expand').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{notify('Fullscreen unavailable in this window')}
}
choices.forEach((b,i)=>b.onclick=()=>project(i))
all('dialog:not(#roomList)').forEach(d=>{
 d.querySelector('.disc').onclick=()=>d.close()
 d.onclick=e=>{if(e.target===d)d.close()}
 d.onclose=()=>world.focus({preventScroll:true})
})
function clearHud(value){
 body.classList.toggle('clear',value)
 $('hud').inert=value
}
addEventListener('keydown',e=>{
 if(!scene||e.ctrlKey||e.metaKey||e.altKey)return
 const k=e.key.toLowerCase()
 if(e.target.tagName==='BUTTON'&&e.target.id==='tune'&&['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k))world.focus({preventScroll:true})
 if($('markets').open||$('marketLens').open)return
 if(k==='m'&&!e.repeat){music.toggle();return}
 if(modal())return
 if(k==='i'&&!e.repeat){marketScreens.inspect();return}
 if(k==='l'&&!e.repeat){$('leadersButton').click();return}
 if(k==='z'&&!e.repeat){
  if(reading>=0)readScreen(-1)
  else marketScreens.read()
  return
 }
 if(reading>=0&&k!=='j'){
  if(e.repeat)return
  if(k==='arrowleft'||k==='arrowright'){
   e.preventDefault();marketScreens.shift(k==='arrowleft'?-1:1);return
  }
  if(k==='k'){$('readEdit').click();return}
  if(!['escape','home','w','a','s','d','g','v'].includes(k))return
  readScreen(-1)
  if(k==='escape')return
 }
 if(k==='j'&&!e.repeat){
  if(body.classList.contains('clear'))clearHud(false)
  showWall(!watching);return
 }
 if(watching){
  if(e.repeat)return
  if(k==='escape'||k==='home')showWall(false)
  if(k==='k')marketScreens.open()
  if(/^[0-5]$/.test(k))setBank(+k)
  if(k==='arrowleft'||k==='arrowright'){
   e.preventDefault();setBank((bank+(k==='arrowleft'?5:1))%6)
  }
  return
 }
 if(e.target.tagName==='INPUT'){
  if(!['w','a','s','d','v','f','e',' ','1','2','3','h','g','u','p','b','o','r','c','k','?','escape'].includes(k))return
  world.focus({preventScroll:true})
 }
 if([' ','arrowup','arrowdown','arrowleft','arrowright'].includes(k))e.preventDefault()
 if(e.repeat)return
 keys.add(k)
 if(k==='escape'){
  if(body.classList.contains('clear'))clearHud(false)
  else if(lens)setView(false)
  cancelWalk();return
 }
 if(k==='b'){if(env>=8)$('chooseView').click();else switchSet(Number(env<4));return}
 if(k==='c'&&env===missionView){$('openChapters').click();return}
 if(k==='r'&&(env===launchView||env===missionView)){scene.movie.replay();return}
 if(k==='k'){marketScreens.open();return}
 if(k==='o'){$('chooseView').click();return}
 if(k==='p'&&env>=4){scene.movie.toggle();return}
 if(k==='u'){selectWorld(nextView(env));return}
 if(k==='g'){setView(!lens);return}
 if(lens&&['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','v'].includes(k)){
  setView(false);keys.add(k)
 }
 if(lens&&['1','2','3',' ','f','e'].includes(k))return
 if(k==='h'){clearHud(!body.classList.contains('clear'));return}
 if(k==='/'||k==='?')$('help').click()
 if(k==='v')perspective()
 if(k==='home')reset()
 if(k===' ')doJump()
 if(k==='e'){const i=near(hero);if(i<0)notify('Walk up to an instrument or the plinth');else use(i)}
 if(k==='f')scan()
 if(['1','2','3'].includes(k))project(+k-1)
})
addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
// An embedded quote may request focus on the first keystroke. Only reclaim
// focus inside the active room, never after leaving the tab or opening a dialog.
addEventListener('blur',event=>{
 if(event.isTrusted&&!modal()&&document.querySelector('body > .quoteLayer:not([hidden]) iframe')){
  setTimeout(()=>{
   if(parent.document.hasFocus()&&parent.document.activeElement===frameElement&&
      !document.hidden&&!modal()&&!document.hasFocus())world.focus({preventScroll:true})
   if(!document.hasFocus())stopInput()
  },0)
 }else stopInput()
})
document.addEventListener('visibilitychange',()=>{stopInput();last=0})
addEventListener('resize',()=>scene?.resize())
function zoom(k){
 if(watching||reading>=0)return
 if(lens){lens.fov=clamp(lens.fov*k,env===0?16:12,env>=4?59:env===0?44:96);return}
 if(!view.first)view.range=clamp(view.range*k,2.56,6.4)}
world.onwheel=e=>{e.preventDefault();zoom(Math.exp(.00125*clamp(e.deltaY,-160,160)))}
world.oncontextmenu=e=>e.preventDefault()
let travel=0,pinch=1,previousHover=0
function separation(){const [a,b]=[...active.values()];return dist(a,b)}
world.onpointerdown=e=>{
 if(!scene)return
 world.focus({preventScroll:true})
 $('tooltip').hidden=true;world.setPointerCapture(e.pointerId)
 active.set(e.pointerId,{x:e.clientX,z:e.clientY})
 if(active.size===1)travel=0
 else if(active.size===2){pinch=separation();travel=60}
}
world.onpointermove=e=>{
 if(!scene)return
 const ptr=active.get(e.pointerId)
 if(ptr){
  const dx=e.clientX-ptr.x,dy=e.clientY-ptr.z
  ptr.x=e.clientX;ptr.z=e.clientY
  if(active.size>1){
   const d=separation();if(pinch>1&&d>1)zoom(pinch/d)
   pinch=d;return
  }
  travel+=hypot(dx,dy)
  if(travel>4){
   if(watching||reading>=0)return
   if(lens){
    const scale=lens.fov*Math.PI/(180*innerHeight)
    lens.yaw-=dx*scale
    lens.pitch=clamp(lens.pitch+dy*scale,env>=4?-.265:env===0?-.145:-1.54,env>=4?.252:env===0?.187:1.54)
    if(env===0||env>=4)lens.yaw=clamp(lens.yaw,-.718,.478)
    return
   }
   view.yaw-=dx*.0052
   view.pitch=clamp(view.pitch+dy*.004,view.first?-1.32:-.21,view.first?1.27:1.14)
  }
 }else if((!lens||watching)&&e.pointerType==='mouse'&&performance.now()-previousHover>46){
  previousHover=performance.now()
  const result=scene.pick(e.clientX,e.clientY)
  const tip=$('tooltip')
  tip.hidden=!result||result.id<0
  world.style.cursor=tip.hidden?'':'pointer'
  if(!tip.hidden){
   tip.textContent=sites[result.id]?.label??(marketScreens.label(result.id-3)+(result.beacon?' · Zoom':' · Analyse'))
   tip.style.left=clamp(e.clientX+17,12,innerWidth-tip.offsetWidth-10)+'px'
   tip.style.top=Math.max(12,e.clientY-32)+'px'
  }
 }
}
world.onpointerup=e=>{
 if(!active.has(e.pointerId))return
 active.delete(e.pointerId)
 if(travel>5||active.size||e.button!==0)return
 if(body.classList.contains('clear')){clearHud(false);return}
 if(!lens||watching)route(scene.pick(e.clientX,e.clientY))
}
// A touch pick opens the lens on pointerup. Suppress the same tap's follow-up
// click so it cannot dismiss the new backdrop or activate a feed button.
world.addEventListener('touchend',event=>{
 if($('marketLens').open)event.preventDefault()
},{passive:false})
world.onpointerleave=()=>$('tooltip').hidden=true
world.onpointercancel=e=>active.delete(e.pointerId)
const pad=$('pad')
function stick(e){
 const r=pad.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,z=e.clientY-r.top-r.height/2
 const scale=Math.max(hypot(x,z),r.width*.37)
 axes.x=x/scale;axes.z=z/scale
 pad.firstElementChild.style.transform='translate('+axes.x*32+'px,'+axes.z*32+'px)'
}
pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);stick(e)}
pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))stick(e)}
pad.onlostpointercapture=()=>{axes.x=axes.z=0;pad.firstElementChild.style.transform=''}
function update(dt){
 const forward=key('w')+key('arrowup')-key('s')-key('arrowdown')-axes.z
 const side=key('d')+key('arrowright')-key('a')-key('arrowleft')+axes.x
 const run=key('shift')||hypot(axes.x,axes.z)>.88
 if(forward||side){cancelWalk();gesture=-10}
 if(path.length&&dist(path[0],hero)<.095&&(!hero.air||path.length>1)){
  path.shift()
  if(!path.length){
   const id=arrival;arrival=-1
   if(id>=0&&!hero.air&&dist(hero,sites[id])<=sites[id].r+1.22)use(id)
  }
 }
 const a=view.yaw
 const input={x:side*cos(a)-forward*sin(a),z:-forward*cos(a)-side*sin(a),run,goal:path[0],face:t-gesture<1.02?aim:null}
 for(let remaining=dt;remaining>0;remaining-=1/90)step(hero,Math.min(1/90,remaining),input)
 const f=clamp((t-gesture)/1.08,0,1)
 hero.action=hero.air?0:Math.sin(f*Math.PI)**.7
 const now=hero.air?-1:near(hero)
 if(now!==focus){
  focus=now;$('act').hidden=now<0
  if(now>=0)$('act').querySelector('span').textContent=sites[now].label
 }
}
let wasScanning=false
function frame(ms){
 const dt=last?Math.min(.08,(ms-last)*.001):0
 last=ms;t+=dt
 if(!lens&&!watching&&reading<0)update(dt)
 const bands=music.read();waveform(bands)
 syncCamera()
 const q=(t-sweep)/3.75
 if(wasScanning&&q>1)notify(species[mode]+' scan complete')
 wasScanning=q<=1
 scene.render(t,hero,bands,mode,q<=1?q:-1,path.at(-1),view.first||reading>=0,window.daylight(),env,!!lens&&!watching,reading>=0)
 marketScreens.position(scene.camera,!!lens)
 transport()
 requestAnimationFrame(frame)
}
async function main(){
 await next();await next()
 scene=createStage(world)
 marketScreens=installMarkets(scene.markets,straighten,showWall,readScreen)
 scene.movie.update(env,window.daylight())
 const loaded=performance.now()
 while(!scene.ready()||(body.dataset.footage==='loading'&&performance.now()-loaded<6000))await next()
 await next()
 frame(performance.now())
 await next();await next()
 $('boot').style.opacity=0;$('boot').style.pointerEvents='none'
 body.dataset.ready='true'
 setTimeout(()=>$('boot').remove(),550)
}
main().catch(e=>{console.error(e);$('loading').textContent='Open in Chrome with WebGL 2 enabled'})
