import {recordings,firstFilm,localView,launchView,missionView} from './recordings.js'
import * as T from 'three'
import {mesh} from './kit.js'

// Two cameras in each city show distinct morning and night recordings.
// Space views use a single recording, with time of day affecting the interior only.
const tracks=[['hk-night','hk-day'],['ny-night','ny-day'],['iss'],['orion']]
// Vertical framing and light compensation are calibrated from the window camera.
const films=[...recordings,{name:'local',subject:0,day:1,bias:.02,gain:1}]
function makeClip(name,manual,failed,blob,offset=0){
 const stream=!manual&&!blob&&parent.movieSource?.(name)
 if(!blob&&!stream){
  const b64=parent.recording(name)
  const bytes=Uint8Array.fromBase64?Uint8Array.fromBase64(b64):Uint8Array.from(atob(b64),c=>c.charCodeAt(0))
  if(manual)return manual(name,bytes)
  blob=new Blob([bytes],{type:'video/mp4'})
 }
 const video=document.createElement('video')
 video.dataset.clip=name
 video.muted=true;video.defaultMuted=true;video.playsInline=true
 video.preload='auto';video.loop=true
 const url=stream||URL.createObjectURL(blob)
 video.src=url
 const texture=new T.VideoTexture(video)
 texture.generateMipmaps=false
 let alive=true,playing=false
 video.onerror=()=>{if(alive)failed(name)}
 video.load()
 if(offset>0)video.currentTime=offset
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
  video.removeAttribute('src');video.load();if(!stream)URL.revokeObjectURL(url)
 }
 return {texture,video,playback,release}
}
export function movies(parentGroup,manual){
 let current=-1,clips=[],held=[],rate=1,paused=false,problem=null
 let request,file
 const offsets=manual?{}:(parent.filmOffsets??={})
 const u={mission:{value:false},azimuth:{value:0},launch:{value:false},gain:{value:1},heightBias:{value:0},aspect:{value:16/9},night:{value:null},morning:{value:null},day:{value:0},subject:{value:0}}
 const material=new T.ShaderMaterial({
  uniforms:u,side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 ray;
  void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position+cameraPosition,1.);}`,
  fragmentShader:`
   varying vec3 ray;
   uniform sampler2D night,morning;
   uniform float day,subject,heightBias,aspect,gain,azimuth;
   uniform bool launch,mission;
   // A cylindrical screen keeps the recorded horizon level as the player turns.
   // The side returns are dimmed continuations beyond the camera's real field.
   void main(){
    vec3 d=normalize(ray);
    float a=atan(d.x,-d.z)-.12-azimuth;
    float h=atan(d.y,length(d.xz));
    bool space=subject>1.5;
    bool inBay=launch&&azimuth!=0.;
    float span=inBay?.84:space?2.30:2.15;
    float u=a/span;
    float lift=subject<.5?.48:subject<1.5?.42:subject<2.5?.54:.525;
    float v=lift+heightBias+h*aspect/span;
    float wing=smoothstep(.42,.89,abs(u));
    // Fit the unwarped full launch frame to the 59 degree exterior camera.
    if(launch&&!inBay){
     u=tan(clamp(a,-1.45,1.45))/2.012;
     v=.5+tan(h)/(max(.1,cos(a))*1.132);
     if(mission&&(abs(u)>.5||v<0.||v>1.)){
      gl_FragColor=vec4(.001,.004,.009,1.);return;
     }
    }
    // Reflect a narrow strip of the edges, keeping a single rocket in the sky.
    float s=.5+sign(u)*(.5-abs(.5-min(launch?.579:.96,abs(u))));
    vec2 xy=vec2(s,clamp(v,.003,.997));
    vec3 pixels=texture2D(night,xy).rgb;
    if(launch&&v>1.)pixels=mix(pixels,texture2D(night,vec2(.16,.97)).rgb,smoothstep(1.,1.045,v));
    if(day>.0001&&!space)pixels=mix(pixels,texture2D(morning,xy).rgb,day);
    // Continue nearby sky under the top-left HUD. Look out retains the source clock.
    if(mission&&inBay&&s<.18&&v>.84)pixels=texture2D(night,vec2(.18,xy.y)).rgb;
    // VideoTexture supplies encoded RGB. Lights and reflections use linear space.
    vec3 c=sRGBTransferEOTF(vec4(pixels,1.)).rgb;
    float lights=subject<.5?1.34:1.55;
    c*=gain*(space?1.18:mix(lights,1.04,day));
    vec3 high=space?vec3(.001,.002,.006):mix(vec3(.004,.011,.029),vec3(.33,.55,.85),day);
    vec3 low=space?vec3(.002,.003,.008):mix(vec3(.003,.009,.026),vec3(.101,.148,.183),day);
    if(!launch){
     c=mix(low,c,smoothstep(.0,.098,v));
     c=mix(c,high,smoothstep(.91,1.,v));
    }
    gl_FragColor=vec4(c*(1.-.67*wing),1.);
   }`})
 const dome=mesh(parentGroup,new T.SphereGeometry(490,100,60),material,0,0,0)
 dome.renderOrder=-15;dome.frustumCulled=false;dome.visible=false
 function status(){
  if(manual)return
  const state=problem|| (current<4?'original':!clips.length?'loading':paused?'paused':clips.every(c=>c.video.readyState>=2)?'playing':'loading')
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
  request?.abort()
  if(current>=8&&current<localView&&clips[0]?.video.readyState){
   offsets[films[current-firstFilm].name]=clips[0].video.currentTime
  }
  // Keep the outgoing frame on the glass until the replacement has decoded.
  if(!manual&&env>=4&&dome.visible&&!held.length){
   held=clips
   held.forEach(c=>c.playback(false))
  }else clips.forEach(c=>c.release())
  if(env<4){held.forEach(c=>c.release());held=[]}
  if(problem)paused=false
  problem=null;current=env;clips=[]
  if(!held.length)u.night.value=u.morning.value=null
  if(env>=8){
   const {name}=films[env-firstFilm]
   request=new AbortController()
   const {signal}=request
   const source=name==='local'?Promise.resolve(file):
    parent.movieSource?Promise.resolve(null):parent.loadFilm(name,signal)
   source.then(blob=>{
    if(!signal.aborted)clips=[makeClip(name,null,fail,blob,offsets[name])]
   }).catch(()=>{if(!signal.aborted)fail(name)})
  }else if(env>=4){
   clips=tracks[env-4].map(name=>makeClip(name,manual,fail))
   if(!manual)for(const c of clips)c.video.playbackRate=rate
  }
  status()
 }
 function chooseFile(value){
  if(current===localView)select(-1)
  file=value
 }
 function progress(){
  const video=clips[0]?.video
  if(current>=8&&video&&Number.isFinite(video.duration))return video
 }
 function seek(time){
  const v=progress()
  if(v)v.currentTime=Math.min(Math.max(time,0),v.duration-.05)
 }
 function update(env,day,outside=false){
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
   // The two city flights retain their own exposure under either room light.
   const film=films[current-firstFilm]
   u.subject.value=film?.subject??(current-4)
   // Place the launch in the bay left of the projector, then centre it in Look out.
   u.mission.value=current===missionView
   u.launch.value=current===launchView||u.mission.value
   u.azimuth.value=u.launch.value&&!outside?-.212:0
   u.heightBias.value=film?.bias??0
   u.gain.value=film?.gain??1
   u.aspect.value=current===localView?clips[0].video.videoWidth/clips[0].video.videoHeight:1.778
   u.night.value=clips[0].texture;u.morning.value=clips.at(-1).texture
   u.day.value=film?.day??day
  }
  dome.visible=ready||held.length>0||!!(active&&u.night.value)
  return dome.visible
 }
 function replay(time=0){
  const v=progress()
  if(!v)return
  seek(time)
  if(paused)toggle()
 }
 function speed(){
  if(current>=8)return 1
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
 return {update,cue,toggle,speed,replay,progress,seek,chooseFile}
}
