export const {sin,cos,hypot,atan2,PI}=Math
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export const blend=(a,b,q)=>a+(b-a)*q
export const delta=a=>atan2(sin(a),cos(a))
export const sites=[
 {x:0,z:0,r:1.87,label:'Change projection'},
 {x:-3.87,z:-.73,r:1.38,angle:.54,label:'Read field notes'},
 {x:3.87,z:-.73,r:1.38,angle:-.54,label:'Inspect spectrum'}
]
export const boundary=7.61
export const home=()=>({x:-1.94,z:3.18,y:0,speed:0,distance:0,angle:-.42,turn:0,vy:0,air:false,action:0,vx:0,vz:0})
export const dist=(p,o)=>hypot(p.x-o.x,p.z-o.z)
export function place(p){
 const r=hypot(p.x,p.z)
 if(r>boundary){p.x*=boundary/r;p.z*=boundary/r}
 for(const o of sites){
  const d=dist(p,o)
  if(d<o.r){
   const a=atan2(p.x-o.x,p.z-o.z)
   p.x=o.x+o.r*sin(a);p.z=o.z+o.r*cos(a)
  }
 }
 return p
}
export function near(p){
 let id=-1,best=1.22
 sites.forEach((o,i)=>{const edge=dist(p,o)-o.r;if(edge<best){best=edge;id=i}})
 return id
}
export function stationTarget(i,from){
 const o=sites[i],a=o.angle??atan2(from.x,from.z)
 return {x:o.x+(o.r+.44)*sin(a),z:o.z+(o.r+.44)*cos(a)}
}
function clear(p,q){
 const x=q.x-p.x,z=q.z-p.z,len=x*x+z*z||1
 return sites.every(o=>{
  const t=clamp(((o.x-p.x)*x+(o.z-p.z)*z)/len,0,1)
  return hypot(p.x+t*x-o.x,p.z+t*z-o.z)>=o.r-.0001
 })
}
// Visibility graph around circular equipment. Only built when a floor target is chosen.
export function pathTo(from,dest){
 const to=place({...dest})
 if(clear(from,to))return [to]
 const nodes=[from,to]
 for(const o of sites)for(let i=0;i<20;i++){
  const a=i*.1*PI
  nodes.push({x:o.x+(o.r+.155)*cos(a),z:o.z+(o.r+.155)*sin(a)})
 }
 const cost=nodes.map(()=>Infinity),prev=[],done=[]
 cost[0]=0
 for(;;){
  let k=-1
  for(let j=0;j<nodes.length;j++)if(!done[j]&&cost[j]<(cost[k]??Infinity))k=j
  if(k<0)return []
  if(k===1)break
  done[k]=true
  for(let i=0;i<nodes.length;i++){
   if(done[i])continue
   const trial=cost[k]+dist(nodes[k],nodes[i])
   if(trial<cost[i]&&clear(nodes[k],nodes[i])){cost[i]=trial;prev[i]=k}
  }
 }
 const points=[]
 for(let i=1;i;i=prev[i])points.unshift(nodes[i])
 return points
}
export function jump(p){
 if(p.air)return false
 p.vy=4.97;p.air=true;return true
}
export function step(p,dt,input){
 let {x,z,run,goal,face}=input
 const prevX=p.x,prevZ=p.z,prevAngle=p.angle
 const speed=run?4.83:2.28
 if(goal){
  const d=dist(p,goal)||1
  const k=Math.min(1,d/.37)
  x=k*(goal.x-p.x)/d;z=k*(goal.z-p.z)/d
 }
 const mag=hypot(x,z),gain=1-Math.exp(-dt*(p.air?6:goal?20:17))
 p.vx=blend(p.vx,x*speed/Math.max(mag,1),gain)
 p.vz=blend(p.vz,z*speed/Math.max(mag,1),gain)
 if(mag>.012||face!=null){
  const aim=mag>.012?atan2(-x,-z):face
  p.angle+=delta(aim-p.angle)*(1-Math.exp(-dt*15))
 }
 p.turn=blend(p.turn,(p.angle-prevAngle)/dt,1-Math.exp(-dt*10))
 p.x+=p.vx*dt;p.z+=p.vz*dt
 place(p)
 const moved=hypot(p.x-prevX,p.z-prevZ)
 p.speed=blend(p.speed,moved/dt,1-Math.exp(-dt*26))
 if(!p.air)p.distance+=moved
 else{
  p.y+=p.vy*dt-6.2*dt*dt;p.vy-=12.4*dt
  if(p.y<=0){p.y=0;p.vy=0;p.air=false}
 }
}
