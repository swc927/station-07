import {clamp,blend,cos,sin,hypot,sites,home} from './motion.js'
// The original start in motion.js also serves Relay 09 and the legacy film.
export const entrance=()=>({...home(),x:-1.2})
export const orbit=()=>({yaw:0,pitch:-.122,range:4.86,first:false})
export function follow(cam,p,view){
 const {yaw,pitch,range,first}=view
 const c=cos(yaw),s=sin(yaw),ratio=cam.aspect
 if(first){
  const y=1.585+p.y+(p.air?0:Math.sin(p.distance*9)*Math.min(.017,p.speed*.006))
  cam.position.set(p.x,y,p.z)
  cam.rotation.set(-pitch,yaw,0,'YXZ')
  cam.fov=ratio<.8?80:67;cam.updateProjectionMatrix();return
 }
 // Fold the camera boom upward near walls and tall instruments.
 const margin=clamp((7.79-hypot(p.x,p.z))/2.34,0,1)
 // Widen the entrance view to fit both screen banks. Return to a shoulder
 // camera as the operator leaves the entrance or zooms in.
 const framing=clamp((p.z-.48)/2.7,0,1)*clamp((range-3.25)/1.61,0,1)
 const overview=framing*framing*(3-2*framing)
 const side=margin*blend(clamp(ratio*.98-.57,.49,1.08),1.08,overview)*range/4.37
 const bx=p.x+c*side,bz=p.z-s*side
 const along=s*bx+c*bz
 const limit=Math.max(.26,Math.sqrt(Math.max(0,8.04**2-bx*bx-bz*bz+along*along))-along)
 let reach=Math.min(limit,range*cos(pitch))
 let rise=Math.max(0,range*cos(pitch)-limit)
 // Lift above obstacles between the camera and subject. Preserve player-relative controls.
 for(const site of sites){
  const ax=site.x-bx,az=site.z-bz,dot=ax*s+az*c
  if(dot<=0||dot>=reach+1.4)continue
  const sideD=Math.abs(ax*c-az*s)
  const k=clamp((site.r+.28-sideD)/.77,0,1)*clamp((reach+.99-dot)/1.25,0,1)*clamp(dot/.8,0,1)
  rise=Math.max(rise,k*(site===sites[0]?4.6:3.21))
  reach=blend(reach,Math.min(reach,Math.max(1.08,dot-.8)),k*.75)
 }
 const anchor=1.59+.51*overview*Math.min(1,reach/4.7)+p.y*.78
 const dy=clamp(anchor+range*sin(pitch)+rise*.84,.42,4.39)
 cam.position.set(bx+s*reach,dy,bz+c*reach)
 cam.lookAt(bx,anchor-.28*clamp(rise,0,1),bz)
 const walkFov=clamp(59+Math.max(0,1.74-ratio)*30,59,90)
 const fullFov=clamp(2*Math.atan(1.076/ratio)*180/Math.PI,64.5,138)
 cam.fov=blend(walkFov,fullFov,overview)
 cam.updateProjectionMatrix()
}
