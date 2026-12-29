import {home,clamp,blend,sin,cos,PI} from './motion.js'
const unit=x=>clamp(x,0,1)
const ease=u=>unit(u)**2*(3-2*unit(u))
function frame(a,b,u){return a.map((v,i)=>blend(v,b[i],u))}
// All poses are sampled in world metres. The route respects the same radii as live play.
export function reel(t){
 const p=home(),u=(t%10)/10,k=Math.floor(t/10),v=.47*u+.53*ease(u)
 let shot,mode=0,scan=-1
 const start=[-1.53,2.296,7.56,-.54,1.226,0,49]
 function sweep(dt){
  p.action=Math.sin(PI*unit(dt/1.08))**.8
  scan=dt>=0&&dt<=3.75?dt/3.75:-1
 }
 if(k===0){
  const r=unit((t-2.8)/1.27)
  p.x+=ease(r)*.67;p.z-=ease(r)*1.055;p.angle=-.566
  p.distance=1.25*ease(r);p.speed=1.25*6*r*(1-r)/1.27
  shot=frame(start,[-.51,2.043,6.1,-.155,1.658,0,48],v)
  sweep(t-5.05)
 }else if(k===1){
  p.x=-1.27;p.z=2.125;p.angle=-.566;p.distance=1.25
  shot=frame([1.37,1.02,3.49,-1.24,1.157,2.1,43],[.219,1.68,1.132,-1.28,1.30,2.12,40],v)
  sweep(u*10-5.58)
 }else if(k===2){
  p.x=-1.27;p.z=2.125;p.angle=-.566;p.distance=1.25
  shot=frame([1.08,1.89,3.745,0,2.138,0,47],[2.72,3.65,3.154,0,1.986,0,48],v)
  sweep(t-24.54)
 }else if(k===3){
  // Follow the explorer on a short clockwise run, including a jump.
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
  p.x=-1.72;p.z=1.715;p.angle=-.774;mode=1
  shot=frame([-1.52,2.293,7.5,-.57,1.21,0,49],[1.59,2.518,6.46,.07,1.701,0,46],v)
  sweep(t-45.74)
 }else if(k===5){
  p.x=-2.96;p.z=.77;p.angle=.54;mode=1
  shot=frame([-.41,1.6,2.236,-3.82,1.44,-.55,35],[-2.08,1.68,.91,-3.86,1.552,-.71,37],v)
  sweep(t-54)
 }else if(k===6){
  p.x=2.98;p.z=.871;p.angle=-.54;mode=2
  shot=frame([2.046,1.697,.93,3.83,1.565,-.694,38],[.24,1.85,2.14,3.65,1.47,-.56,36],v)
  sweep(t-63.15)
 }else if(k===7){
  p.x=1.39;p.z=2.42;p.angle=.46;mode=2
  const a=-1.85+1.56*v
  shot=[3.91*sin(a),3.24-1.51*v,3.91*cos(a),0,1.984,0,54]
  sweep(t-72.72)
 }else{
  shot=frame([3.01,4.21,7.03,-.16,1.213,0,61],start,v)
  sweep(t-82.51)
 }
 const day=ease((t-40.72)/4.72)*(1-ease((t-81.27)/4.83))
 return {shot,p,scan,mode,day}
}
