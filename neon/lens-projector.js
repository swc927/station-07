import * as T from 'three'
import {drawMap,group,plane,random,tau} from './kit.js'

// A small projection stage rides in front of the visitor in every camera mode.
// CSS pixels are world units here so the beam meets the glass after rotation.
export function lensProjector(renderer){
 const panel=document.getElementById('marketLens')
 const stage=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,1,2400)
 camera.position.z=1200
 const source=group(stage)
 const light=map=>new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,depthTest:false,
  blending:T.AdditiveBlending,side:T.DoubleSide,toneMapped:false})
 const floor=drawMap(768,768,c=>{
  c.translate(384,384)
  const glow=c.createRadialGradient(0,0,2,0,0,375)
  glow.addColorStop(0,'#efffff');glow.addColorStop(.17,'#48eafaab')
  glow.addColorStop(.65,'#0583f14d');glow.addColorStop(1,'#146bfa00')
  c.fillStyle=glow;c.fillRect(-384,-384,768,768)
  for(let i=0;i<144;i++){
   c.rotate(tau/144)
   c.fillStyle=i%6?'#42c4efab':'#c1ffff'
   c.fillRect(0,298,i%6?3:7,i%6?15:38)
  }
  for(const r of [88,107,180,248,281,350]){
   c.lineWidth=r===248?12:4
   c.strokeStyle=r===350?'#388deb':'#8cffff'
   c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
  }
  for(let i=0;i<3;i++){
   c.rotate(tau/3);c.strokeStyle='#c6ffff';c.lineWidth=13
   c.beginPath();c.arc(0,0,215,0,1.56);c.stroke()
  }
 })
 const lamp=light(floor)
 lamp.color.setRGB(1.5,2.9,3.4)
 const carrier=group(source)
 carrier.rotation.x=-1.38
 const disc=plane(carrier,lamp,0,0,0,2,2)
 const upper=group(source)
 upper.rotation.x=-1.38
 const rotor=plane(upper,lamp,0,0,0,1.12,1.12)
 const beam=drawMap(1024,256,c=>{
  const glow=c.createLinearGradient(0,0,0,256)
  glow.addColorStop(0,'#258bff04');glow.addColorStop(.72,'#1bdff942');glow.addColorStop(1,'#88ffffaa')
  c.fillStyle=glow;c.fillRect(0,0,1024,256)
  for(let i=0;i<113;i++){
   c.fillStyle=i%14?'#51eaff48':'#9fffffe0'
   c.fillRect(i*9.1,0,i%14?1:3,256)
  }
 })
 const fan=plane(source,light(beam),0,0,0,2,1)
 // Project a narrow foot into a wide, gently faceted fan of light.
 const geo=new T.PlaneGeometry(2,1,64,1)
 fan.geometry.dispose();fan.geometry=geo
 const v=geo.attributes.position
 for(let i=0;i<v.count;i++){
  const x=v.getX(i),base=v.getY(i)<0
  v.setXYZ(i,x*(base?.18:1),base?0:1,base?.13*(1-x*x):0)
 }
 const n=96,rand=random(903),seeds=Array.from({length:n},()=>[rand()*2-1,rand(),rand()])
 const dust=new T.BufferGeometry(),xyz=new T.BufferAttribute(new Float32Array(n*3),3)
 dust.setAttribute('position',xyz)
 const stars=new T.Points(dust,new T.PointsMaterial({size:2.1,color:0x78eeff,
  transparent:true,opacity:.84,depthTest:false,depthWrite:false,blending:T.AdditiveBlending}))
 stars.frustumCulled=false
 source.add(stars)
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 let dirty=true
 new ResizeObserver(()=>{dirty=true}).observe(panel)
 addEventListener('resize',()=>{dirty=true})
 return time=>{
  if(!panel.open)return
  if(dirty){
   dirty=false
   const half=innerHeight/2
   camera.left=-innerWidth/2;camera.right=-camera.left
   camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix()
   const gap=innerHeight-panel.offsetTop-panel.offsetHeight
   const size=Math.min(gap*1.13,innerWidth*.27,180)
   source.visible=gap>24
   source.position.y=-half+gap*.32
   source.scale.setScalar(size)
   upper.position.y=.092
   fan.scale.set(Math.min(panel.offsetWidth*.4/size,3.7),gap*.79/size,1)
  }
  if(!source.visible)return
  const t=motion.matches?0:time
  disc.rotation.z=t*.24;rotor.rotation.z=-t*.7
  for(const [i,[x,phase,speed]] of seeds.entries()){
   const y=(phase+t*(.18+.36*speed))%1
   xyz.setXYZ(i,x*(.24+y*fan.scale.x),y*fan.scale.y,.1+speed*.35)
  }
  xyz.needsUpdate=true
  const clear=renderer.autoClear
  renderer.autoClear=false
  renderer.render(stage,camera)
  renderer.autoClear=clear
 }
}
