import * as T from 'three'
import {mesh} from './kit.js'

// Two cameras in each city show distinct morning and night recordings.
// Space views use a single recording, with time of day affecting the interior only.
const tracks=[['hk-night','hk-day'],['ny-night','ny-day'],['iss'],['orion']]
function makeClip(name,manual,failed){
 const b64=parent.recording(name)
 const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(b64):Uint8Array.from(atob(b64),c=>c.charCodeAt(0))
 if(manual)return manual(name,bytes)
 const video=document.createElement('video')
 video.dataset.clip=name
 video.muted=true;video.defaultMuted=true;video.playsInline=true
 video.preload='auto';video.loop=true
 const url=URL.createObjectURL(new Blob([bytes],{type:'video/mp4'}))
 video.src=url
 const texture=new T.VideoTexture(video)
 texture.generateMipmaps=false
 let alive=true,playing=false
 video.onerror=()=>{if(alive)failed(name)}
 video.load()
 function playback(value){
  if(playing===value)return
  playing=value
  if(value)video.play().catch(e=>{
   if(alive&&playing&&e.name!=='AbortError')failed(name,e.name)
  })
  else video.pause()
 }
 function release(){
  alive=false
  video.pause();texture.dispose()
  video.removeAttribute('src');video.load();URL.revokeObjectURL(url)
 }
 return {texture,video,playback,release}
}
export function movies(parentGroup,manual){
 let current=-1,clips=[],held=[],rate=1,paused=false,problem=null
 const u={night:{value:null},morning:{value:null},day:{value:0},subject:{value:0}}
 const material=new T.ShaderMaterial({
  uniforms:u,side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 ray;
  void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position+cameraPosition,1.);}`,
  fragmentShader:`
   varying vec3 ray;
   uniform sampler2D night,morning;
   uniform float day,subject;
   // A cylindrical screen keeps the recorded horizon level as the player turns.
   // The side returns are dimmed continuations beyond the camera's real field.
   void main(){
    vec3 d=normalize(ray);
    float a=atan(d.x,-d.z)-.12;
    float h=atan(d.y,length(d.xz));
    bool space=subject>1.5;
    float span=space?2.30:2.15;
    float u=a/span;
    float lift=subject<.5?.48:subject<1.5?.42:subject<2.5?.54:.525;
    float v=lift+h*1.778/span;
    float wing=smoothstep(.42,.89,abs(u));
    float s=.5+sign(u)*(.5-abs(.5-min(.96,abs(u))));
    vec2 xy=vec2(s,clamp(v,.003,.997));
    vec3 pixels=texture2D(night,xy).rgb;
    if(day>.0001&&!space)pixels=mix(pixels,texture2D(morning,xy).rgb,day);
    // VideoTexture supplies encoded RGB. Lights and reflections use linear space.
    vec3 c=sRGBTransferEOTF(vec4(pixels,1.)).rgb;
    float lights=subject<.5?1.34:1.55;
    c*=space?1.18:mix(lights,1.04,day);
    vec3 high=space?vec3(.001,.002,.006):mix(vec3(.004,.011,.029),vec3(.33,.55,.85),day);
    vec3 low=space?vec3(.002,.003,.008):mix(vec3(.003,.009,.026),vec3(.101,.148,.183),day);
    c=mix(low,c,smoothstep(.0,.098,v));
    c=mix(c,high,smoothstep(.91,1.,v));
    gl_FragColor=vec4(c*(1.-.67*wing),1.);
   }`})
 const dome=mesh(parentGroup,new T.SphereGeometry(490,100,60),material,0,0,0)
 dome.renderOrder=-15;dome.frustumCulled=false;dome.visible=false
 function status(){
  if(manual)return
  const state=problem|| (current<4?'original':paused?'paused':clips.every(c=>c.video.readyState>=2)?'playing':'loading')
  if(document.body.dataset.footage!==state){
   document.body.dataset.footage=state
   window.dispatchEvent(new Event('footage'))
  }
 }
 function fail(name,reason){
  problem=reason==='NotAllowedError'?'blocked':'error'
  paused=true;clips.forEach(c=>c.playback(false));status()
 }
 function select(env){
  if(env===current)return
  if(!manual&&env>=4&&dome.visible&&!held.length){
   held=clips
   held.forEach(c=>c.playback(false))
  }else clips.forEach(c=>c.release())
  if(env<4){held.forEach(c=>c.release());held=[]}
  if(problem)paused=false
  problem=null;current=env
  if(!held.length)u.night.value=u.morning.value=null
  clips=env<4?[]:tracks[env-4].map(name=>makeClip(name,manual,fail))

  if(!manual)for(const c of clips)c.video.playbackRate=rate
  status()
 }
 function update(env,day){
  select(env)
  const active=clips.length>0
  if(!manual&&active){
   const run=!document.hidden&&!paused
   clips.forEach((clip,i)=>clip.playback(run&&(clips.length===1||(i?day>0:day<1))))
   status()
  }
  const ready=active&&(manual||clips.every(c=>c.video.readyState>=2))
  if(ready){
   if(held.length){held.forEach(c=>c.release());held=[]}
   u.subject.value=current-4
   u.night.value=clips[0].texture;u.morning.value=clips.at(-1).texture
   u.day.value=day
  }
  dome.visible=ready||held.length>0
  return dome.visible
 }
 function speed(){
  rate=rate===1?.75:rate===.75?.5:1
  for(const c of clips)c.video.playbackRate=rate
  return rate
 }
 function toggle(){
  if(problem==='error'){const before=current;select(-1);select(before);paused=false}
  else paused=!paused
  problem=null
  update(current,window.daylight())
 }
 async function cue(env,day,t){
  select(env)
  await Promise.all(clips.map(c=>c.seek(t)))
 }
 if(!manual){
  addEventListener('pagehide',()=>select(-1))
  document.addEventListener('visibilitychange',()=>update(current,window.daylight()))
 }
 return {update,cue,toggle,speed}
}
