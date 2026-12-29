import { createStage } from './render.js'
import { film, interpolate, views, step, setPose } from './cameras.js'
import { player } from './audio.js'
import { icon } from './icons.js'

const $=id=>document.getElementById(id)
const all=s=>Array.from(document.querySelectorAll(s))
const clamp=(v,l,h)=>Math.min(h,Math.max(l,v))
const world=$('world'),body=document.body
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
const nextFrame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
let hide
function notice(value){
 clearTimeout(hide);$('toast').textContent=value;$('toast').hidden=false
 hide=setTimeout(()=>$('toast').hidden=true,2050)
}
all('[data-icon]').forEach(b=>b.insertAdjacentHTML('afterbegin',icon(b.dataset.icon)))
const music=player($,icon,notice)
const cameras=all('[data-cam]'),models=all('[data-mode]'),channels=all('[data-screen]')
const select=(buttons,i)=>buttons.forEach((b,j)=>b.setAttribute('aria-pressed',i===j))
const modal=()=>$('detail').open||$('guide').open
let scene,camIdx=0,mode=0,startScan=null,t=0,cinema=null,manual=false
let walking=false,travel=null,pose=views[0].slice(),zoom=1,walk=0,swayTime=0
const pressed=new Set()
const aim={x:0,y:0},stick={x:0,y:0}

function menu(open){$('menu').hidden=!open;$('channel').setAttribute('aria-expanded',open)}
function model(i){
 mode=i;select(models,i);menu(false)
 $('channel').innerHTML=models[i].innerHTML+icon('down')
}
model(0)
function scan(){
 startScan=t
 $('scan').setAttribute('aria-busy','true')
}
function panel(i){
 select(channels,i)
 $('readout').replaceChildren(scene.panels[i])
 if(!$('detail').open)$('detail').showModal()
}
function controlVisibility(hidden){
 body.classList.toggle('clean',hidden)
 $('hud').inert=hidden
 if(hidden){menu(false);$('tip').hidden=true;document.activeElement?.blur()}
}
function stopFilm(){
 cinema=null;controlVisibility(false)
 $('cinema').setAttribute('aria-pressed','false')
}
function view(i){
 const cut=manual||reduced||cinema!==null||i===1||camIdx===1||i===4||camIdx===4||scene.camera.aspect<.89
 stopFilm()
 if(modal())return
 aim.x=aim.y=0;zoom=1;manual=false;walking=false
 travel=cut?null:{from:pose.slice(),at:t}
 camIdx=i;select(cameras,i);body.classList.toggle('roam',i===3)
 if(cut)pose=views[i].slice()
}
function tour(){
 if(cinema!==null){view(camIdx);return}
 cinema=t;music.start();startScan=null;manual=false;travel=null;menu(false)
 $('scan').setAttribute('aria-busy','false');$('scan').querySelector('span').textContent='Scan'
 $('cinema').setAttribute('aria-pressed','true')
 controlVisibility(true)
}
function enterWalk(move=false){
 const cam=scene.camera
 if(move&&!walking){
  walking=true
  const unsafe=Math.abs(cam.position.x)<2.03&&cam.position.z<.57&&cam.position.z> -1.85
  if(unsafe){
   cam.position.set(1.16,1.61,.68)
   cam.lookAt(.2,1.23,-1.14)
   manual=false
  }
 }
 if(!manual){
  cam.rotation.reorder('YXZ');aim.x=cam.rotation.y;aim.y=cam.rotation.x
  travel=null;manual=true;zoom=1
  body.classList.add('roam');select(cameras,-1)
 }
}
function look(dx,dy){
 enterWalk()
 aim.x-=dx
 aim.y=clamp(aim.y-dy,-1.43,1.43)
}
function lens(amount){
 if(manual&&!walking){scene.camera.fov=clamp(scene.camera.fov*amount,22,104);scene.camera.updateProjectionMatrix()}
 else if(manual)zoom=clamp(zoom*amount,.38,1.65)
 else zoom=clamp(zoom*amount,.52,1.32)
}
function fullscreen(){
 try{
  const op=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()
  op?.catch(()=>notice('Fullscreen unavailable in this window'))
 }catch{notice('Fullscreen unavailable in this window')}
}
if(!document.fullscreenEnabled)$('fs').hidden=true
$('fs').onclick=fullscreen
$('guideBtn').onclick=()=>$('guide').showModal()
$('cinema').onclick=tour
$('channel').onclick=()=>menu($('menu').hidden)
$('scan').onclick=scan
models.forEach((b,i)=>b.onclick=()=>model(i))
cameras.forEach((b,i)=>b.onclick=()=>view(i))
channels.forEach((b,i)=>b.onclick=()=>panel(i))
all('dialog:not(#roomList)').forEach(d=>{
 d.querySelector('.icon').onclick=()=>d.close()
 d.onclick=e=>{if(e.target===d)d.close()}
 d.addEventListener('close',()=>pressed.clear())
})
document.addEventListener('pointerdown',e=>{if(!$('picker').contains(e.target))menu(false)})
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||!scene)return
 const k=e.key.toLowerCase()
 if(modal()){
  if(k===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();if(!e.repeat)music.toggle()}
  return
 }
 if(k==='escape'){
  if(!$('menu').hidden)menu(false)
  else if(cinema!==null)view(camIdx)
  else if(body.classList.contains('clean'))controlVisibility(false)
  else view(0)
  return
 }
 if(e.target.tagName==='INPUT')return
 if(k===' '){
  if(e.target.tagName==='BUTTON'&&e.target.matches(':focus-visible')&&e.target!==$('play')&&e.target.dataset.keyboard)return
  e.preventDefault();if(!e.repeat)music.toggle();return
 }
 if(k==='tab')document.addEventListener('focusin',ev=>{ev.target.dataset.keyboard='1'},{once:true})
 if(e.repeat)return
 if(k==='c'){tour();return}
 if(k==='f'){fullscreen();return}
 if(k==='h'){if(cinema!==null)view(camIdx);else controlVisibility(!body.classList.contains('clean'));return}
 if(k>='1'&&k<='5'&&k.length===1){view(+k-1);return}
 if(cinema!==null)return
 if(k==='?'||k==='/')$('guide').showModal()
 if(k==='m')model((mode+1)%3)
 if(k==='r')scan()
 if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].includes(k)){
  e.preventDefault();pressed.add(k);enterWalk(k.length===1)
 }
})
addEventListener('keyup',e=>pressed.delete(e.key.toLowerCase()))
addEventListener('blur',()=>{pressed.clear();stick.x=stick.y=0})
addEventListener('resize',()=>{scene?.resize()})
world.addEventListener('wheel',e=>{
 e.preventDefault()
 if(cinema===null&&scene)lens(Math.exp(clamp(e.deltaY,-130,130)*.001))
},{passive:false})
const touches=new Map()
const distance=()=>{const [p,q]=[...touches.values()];return Math.hypot(p.x-q.x,p.y-q.y)}
let drag=0,pinch=0,hoverTime=0
world.onpointerdown=e=>{
 if(!scene)return
 if(e.button!==0)return
 $('tip').hidden=true;world.setPointerCapture(e.pointerId)
 touches.set(e.pointerId,{x:e.clientX,y:e.clientY})
 if(touches.size===1)drag=0
 if(touches.size===2){pinch=distance();drag=50}
}
world.onpointermove=e=>{
 if(!scene||cinema!==null||body.classList.contains('clean'))return
 const p=touches.get(e.pointerId)
 if(p){
  const dx=e.clientX-p.x,dy=e.clientY-p.y;p.x=e.clientX;p.y=e.clientY
  if(touches.size===2){const d=distance();if(d>1&&pinch>1)lens(pinch/d);pinch=d;return}
  drag+=Math.hypot(dx,dy)
  if(drag>5)look(dx*.004,dy*.004)
 }else if(e.pointerType==='mouse'&&performance.now()-hoverTime>35){
  hoverTime=performance.now()
  const id=scene.pick(e.clientX,e.clientY)
  world.style.cursor=id<0?'':'pointer'
  const tip=$('tip');tip.hidden=id<0
  if(id>=0){tip.style.left=Math.min(innerWidth-193,e.clientX+18)+'px';tip.style.top=(e.clientY-31)+'px'
   tip.textContent=['Inspect radar','Inspect signal','Inspect surface','Change projection','Inspect operator'][id]}
 }
}
world.onpointerleave=()=>$('tip').hidden=true
world.onpointercancel=e=>touches.delete(e.pointerId)
world.onpointerup=e=>{
 if(!touches.has(e.pointerId))return
 touches.delete(e.pointerId)
 if(cinema!==null){view(camIdx);return}
 if(drag>5||touches.size)return
 if(body.classList.contains('clean')){controlVisibility(false);return}
 const id=scene.pick(e.clientX,e.clientY)
 if(id===4)view(4)
 else if(id===3)model((mode+1)%3)
 else if(id>=0)panel(id)
}
const pad=$('stick')
function moveStick(e){
 const rect=pad.getBoundingClientRect(),dx=e.clientX-rect.x-39,dy=e.clientY-rect.y-39,n=Math.max(26,Math.hypot(dx,dy))
 stick.x=dx/n;stick.y=dy/n
 pad.firstElementChild.style.transform='translate('+stick.x*24+'px,'+stick.y*24+'px)'
}
pad.onpointerdown=e=>{enterWalk(true);pad.setPointerCapture(e.pointerId);moveStick(e)}
pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))moveStick(e)}
pad.onlostpointercapture=()=>{stick.x=stick.y=0;pad.firstElementChild.style.transform=''}
const key=k=>Number(pressed.has(k))
function freeCamera(dt){
 const cam=scene.camera
 aim.x+=(key('arrowleft')-key('arrowright'))*dt*1.38
 aim.y=clamp(aim.y+(key('arrowup')-key('arrowdown'))*dt*1.25,-1.43,1.43)
 cam.rotation.set(aim.y,aim.x,0,'YXZ')
 if(!walking)return
 const w=key('w')-key('s')-stick.y,r=key('d')-key('a')+stick.x
 const speed=Math.hypot(w,r),d=1.72*dt/Math.max(1,speed),sin=Math.sin(aim.x),cos=Math.cos(aim.x)
 if(speed>.01)walk+=dt*9
 step(cam.position,d*(cos*r-sin*w),-d*(sin*r+cos*w))
 const height=1.606+(reduced?0:Math.min(speed,1)*.016*Math.sin(walk))
 cam.position.y+=(height-cam.position.y)*(1-Math.exp(-dt*6.5))
 const target=cameraFov()
 cam.fov+=(target-cam.fov)*(1-Math.exp(-dt*5))
 cam.updateProjectionMatrix()
}
function cameraFov(){return clamp((scene.camera.aspect<1?79:60)*zoom,23,102)}
function directed(){
 const ratio=scene.camera.aspect
 if(travel){
  const f=Math.min(1,(t-travel.at)/.98)
  pose=interpolate(travel.from,views[camIdx],f*f*(3-2*f))
  if(f>=1)travel=null
 }else pose=views[camIdx].slice()
 const v=pose.slice()
 if(!reduced){v[0]+=.016*Math.sin(swayTime*.23);v[1]+=.007*Math.sin(swayTime*.42);v[2]+=.012*Math.sin(swayTime*.28)}
 if(ratio<.89){
  if(camIdx===0){v[0]=3.21;v[1]=1.65;v[2]=1.86;v[3]=.49;v[4]=1.095;v[5]=-.81;v[6]=24}
  if(camIdx===1){v[0]=.02;v[1]=1.33;v[2]=-.337;v[3]=0;v[4]=1.24;v[5]=-1.15;v[6]=37}
  if(camIdx===2){v[6]=19;v[4]=1.18}
  if(camIdx===4)v[6]=20
 }
 v[6]*=zoom
 return setPose(scene.camera,v)
}
let last=0,sec=-1
function frame(now){
 const dt=last?Math.min(.09,(now-last)/1000):0;last=now
 t+=dt;swayTime+=dt
 if(Math.floor(t)!==sec){
  sec=Math.floor(t)
  const base=body.dataset.time==='morning'?7*3600+18*60:22*3600+9*60
  $('clock').textContent=new Date(1000*(base+sec)).toISOString().slice(11,19)
  $('clock').title='Simulated station time'
 }
 let active=mode,progress=-1,blur=0
 if(cinema!==null){
  const cut=film(music.time())
  active=cut.mode;progress=cut.progress;blur=setPose(scene.camera,cut.pose)
 }else{
  if(manual)freeCamera(dt)
  else blur=directed()
  if(startScan!==null){
   progress=(t-startScan)/3.75
   const s=$('scan').querySelector('span')
   if(progress>=1){startScan=null;progress=-1;s.textContent='Scan';$('scan').setAttribute('aria-busy','false');notice(models[mode].textContent+' scan complete')}
   else s.textContent=Math.round(progress*100)+'%'
  }
 }
 scene.render(t,music.spectrum(),active,progress,blur)
 requestAnimationFrame(frame)
}
async function init(){
 await nextFrame();await nextFrame()
 scene=createStage(world)
 $('loading').textContent='Connecting displays'
 await nextFrame();await nextFrame()
 scene.render(0,music.spectrum(),0,-1,setPose(scene.camera,views[0]))
 await nextFrame()
 frame(performance.now())
 await nextFrame();await nextFrame()
 $('splash').style.opacity=0;$('splash').style.pointerEvents='none'
 body.dataset.ready='true'
 setTimeout(()=>$('splash').remove(),650)
}
init().catch(e=>{console.error(e);$('loading').textContent='WebGL 2 required · Open in Chrome with hardware acceleration'})
