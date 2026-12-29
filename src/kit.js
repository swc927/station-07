import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const pi=Math.PI, V=T.Vector3
export function random(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)}
export const metal=(color,roughness=.38,metalness=.66)=>new T.MeshStandardMaterial({color,roughness,metalness})
export function glow(color,k=1){return new T.MeshBasicMaterial({color:new T.Color(color).multiplyScalar(k)})}
export function group(p,x=0,y=0,z=0,ry=0){
 const g=new T.Group();g.position.set(x,y,z);g.rotation.y=ry;p.add(g);return g
}
export function mesh(p,g,m,x,y,z,rx=0,ry=0,rz=0){
 const o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);p.add(o);return o
}
export const box=(p,m,x,y,z,w,h,d,r=0)=>mesh(p,r?new RoundedBoxGeometry(w,h,d,1,r):new T.BoxGeometry(w,h,d),m,x,y,z)
export const cyl=(p,m,x,y,z,r,h,rx=0,n=40)=>mesh(p,new T.CylinderGeometry(r,r,h,n),m,x,y,z,rx)
export const plane=(p,m,x,y,z,w,h,rx=0,ry=0)=>mesh(p,new T.PlaneGeometry(w,h),m,x,y,z,rx,ry)
export const ring=(p,m,x,y,z,r,t=.002,rx=pi/2,n=64)=>mesh(p,new T.TorusGeometry(r,t,6,n),m,x,y,z,rx)
export function wire(p,m,points,r=.008){
 return mesh(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(v=>new V(...v))),36,r,8),m,0,0,0)
}
export function bake(g){
 const bin=new Map();g.updateWorldMatrix(true,true)
 const inverse=g.matrixWorld.clone().invert()
 g.traverse(o=>{
  if(!o.isMesh) return
  if(!bin.has(o.material))bin.set(o.material,[])
  const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry
  bin.get(o.material).push(geo.applyMatrix4(new T.Matrix4().multiplyMatrices(inverse,o.matrixWorld)))
 })
 g.clear()
 for(const [m,geos] of bin){
  const geo=mergeGeometries(geos);mesh(g,geo,m,0,0,0)
  geos.forEach(o=>o.dispose())
 }
}
export function drawMap(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h)
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
}
export function label(p,text,x,y,z,width,height,color='#dcefff',bg='',weight=700){
 const map=drawMap(1024,256,(c,w,h)=>{
  if(bg){c.fillStyle=bg;c.fillRect(0,0,w,h)}
  c.font=weight+' 208px Arial';c.textBaseline='middle';c.textAlign='center'
  c.fillStyle=color;c.fillText(text,w/2,h*.545,w)
 })
 return plane(p,new T.MeshBasicMaterial({map,transparent:!bg,depthWrite:!!bg}),x,y,z,width,height)
}
export function led(p,m,x,y,z,w,h,d=.005){return box(p,m,x,y,z,w,h,d)}
const shadowTex=drawMap(256,256,c=>{
 const a=c.createRadialGradient(128,128,0,128,128,128)
 a.addColorStop(0,'#000');a.addColorStop(.42,'#000c');a.addColorStop(.7,'#0006');a.addColorStop(1,'#0000')
 c.fillStyle=a;c.fillRect(0,0,256,256)
})
export function shade(p,x,y,z,w,d,opacity=.95){
 return plane(p,new T.MeshBasicMaterial({map:shadowTex,transparent:true,opacity,depthWrite:false}),x,y,z,w,d,-pi/2)
}
export function light(p,color,k,x,y,z,dist=3,r=2){
 const l=new T.PointLight(color,k,dist,r);l.position.set(x,y,z);p.add(l);return l
}
export function softBox(renderer,scene){
 const rig=new T.Scene();rig.background=new T.Color(0x3b4859)
 for(const [x,y,z,w,h,col,k] of [[-3,2,1,3,4,0xc6eaff,3],[0,4,-1,3,.5,0xffffff,4],[3,1,1,3,1,0xa9d2ff,2],[0,1,-4,4,1.4,0xff304b,2],[-2,.5,3,.1,5,0xff4444,3],[2,0,-2,.3,4,0x9cfcff,5]]){
  const s=plane(rig,glow(col,k),x,y,z,w,h);s.lookAt(0,0,0)
 }
 const pm=new T.PMREMGenerator(renderer)
 scene.environment=pm.fromScene(rig,0,.1,20,{size:64}).texture
 scene.environmentIntensity=.48;pm.dispose()
}
