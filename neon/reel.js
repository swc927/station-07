import {home,clamp,blend,sin,cos,PI} from './motion.js'
const unit=x=>clamp(x,0,1)
const ease=u=>unit(u)**2*(3-2*unit(u))
function frame(a,b,u){return a.map((v,i)=>blend(v,b[i],u))}

// Use bearing and elevation for distant vistas. A circular camera target keeps
// the angular pan independent of focal length and near-window translation.
function vista(x,y,z,bearing,elevation,fov){
 const r=10*cos(elevation)
 return [x,y,z,x+r*sin(bearing),y+10*sin(elevation),z-r*cos(bearing),fov]
}

// Nine ten-second shots. Positions are in the same metres as the playable room.
export function reel(t){
 t=t%90
 const p=home(),u=(t%10)/10,k=Math.floor(t/10),v=.47*u+.53*ease(u)
 let shot,mode=0,scan=-1,env=4,day=0,outside=false,tape=t
 const start=[-1.53,2.09,7.56,-.54,1.55,0,49]
 function sweep(dt){
  p.action=Math.sin(PI*unit(dt/1.08))**.8
  scan=dt>=0&&dt<=3.75?dt/3.75:-1
 }
 if(k===0){
  // Push through the operator's shoulder line as the scan begins.
  const r=unit((t-2.8)/1.27)
  p.x+=ease(r)*.67;p.z-=ease(r)*1.055;p.angle=-.566
  p.distance=1.25*ease(r);p.speed=1.25*6*r*(1-r)/1.27
  shot=frame(start,[-.51,2.043,6.1,-.155,1.658,0,48],ease(u))
  sweep(t-5.05)
 }else if(k===1){
  // Cut to the Hong Kong ferry passage and dissolve into morning over Kowloon.
  outside=true
  day=ease((t-14.3)/1.45)
  shot=vista(-1.75+3.5*v,1.9+.53*v,-7.03,.012+.203*v,-.032+.056*v,48-4*v)
 }else if(k===2){
  // Sweep past the projector with Manhattan in the windows.
  env=5;tape=t-20
  day=1
  p.x=-1.27;p.z=2.125;p.angle=-.566;p.distance=1.25
  shot=frame([1.08,1.89,3.745,0,2.138,0,47],[2.72,3.65,3.154,0,1.986,0,48],v)
  sweep(t-24.54)
 }else if(k===3){
  // Integrate the sprint speed, freezing foot phase during the jump.
  env=5;tape=t-20;day=1-ease((t-30)/2.5)
  const run=unit((t-30.12)/9.45),ramp=.135
  const f=(run<ramp?run*run/(2*ramp):run>1-ramp?1-ramp-(1-run)**2/(2*ramp):run-ramp/2)/(1-ramp)
  const a=-.445+f*PI*2,r=5.946
  p.x=sin(a)*r;p.z=cos(a)*r
  p.angle=a-PI*.5+PI*.5*ease((t-39.12)/.83)
  p.speed=2*PI*r/(9.45*(1-ramp))*Math.min(1,run/ramp,(1-run)/ramp)
  const j=t-34.33
  p.distance=1.25+2*PI*r*f-clamp(j,0,.8)*2*PI*r/(9.45*(1-ramp))
  if(j>=0&&j<.80){p.air=true;p.y=4.97*j-6.2*j*j;p.vy=4.97-12.4*j}
  shot=[sin(a-.55)*7.27,2.15+.5*cos(a)+p.y*.85,cos(a-.55)*7.27,sin(a+.052)*5.68,1.08+p.y*.9,cos(a+.052)*5.68,54]
 }else if(k===4){
  // Let the orbit fill the glass behind the live spectrum.
  env=6;tape=t-40;mode=1
  p.x=-1.72;p.z=1.715;p.angle=-.774
  shot=frame([-1.52,2.293,7.5,-.57,1.21,0,49],[1.59,2.518,6.46,.07,1.701,0,46],v)
  sweep(t-44.94)
 }else if(k===5){
  // Look through the ISS recording at the moving aurora.
  env=6;outside=true;tape=t-40
  shot=vista(0,2,-7,.23-.231*v,-.062+.072*v,48+5*v)
 }else if(k===6){
  // The Orion flight begins behind the projection.
  env=7;tape=t-60;mode=2
  p.x=-2.63;p.z=1.93
  shot=frame([-2.48,1.83,6.23,-.45,1.66,0,50],[.32,2.04,5.41,.21,2.21,0,49],v)
  sweep(t-63.5)
 }else if(k===7){
  // Continue through the nebula without interrupting its motion.
  env=7;tape=t-60;outside=true
  shot=vista(0,2,-7,.068+.113*v,-.032+.044*v,51.5-4*v)
 }else{
  // Match the opening camera and harbour frame at the loop.
  tape=t-90+368/24
  p.angle=-.566
  shot=frame([3.01,4.21,7.03,-.16,1.213,0,61],start,ease(u))
  sweep(t-82.51)
 }
 return {shot,p,scan,mode,day,env,outside,tape}
}
