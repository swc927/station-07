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
export const tau=pi*2
export const cream=metal(0xefe3bf,.46,.13),gold=metal(0xd89546,.285,.79),bronze=metal(0x7d4b2f,.39,.75)
export const ink=metal(0x372442,.36,.43),opal=metal(0x605a76,.23,.63)
export const beam=glow(0xffd987,2.35),star=glow(0xffebbd,4),violet=glow(0xc697ff,2.41)
const soft=drawMap(128,128,(c,w)=>{
 const stop=c.createRadialGradient(64,64,0,64,64,64)
 stop.addColorStop(0,'#160c25ff');stop.addColorStop(.57,'#210e22cf');stop.addColorStop(1,'#401e3000')
 c.fillStyle=stop;c.fillRect(0,0,w,w)
})
export function shade(p,x,z,w,d,k=.58){
 return plane(p,new T.MeshBasicMaterial({map:soft,transparent:true,opacity:k,depthWrite:false}),x,.009,z,w,d,-pi/2)
}
export function lantern(g,x,y,z,r=.13){
 cyl(g,bronze,x,y-.93*r,z,r*.48,.25*r,0,12)
 cyl(g,gold,x,y+.9*r,z,r*.49,.25*r,0,12)
 mesh(g,new T.SphereGeometry(r,12,10),star,x,y,z).scale.set(.68,1,.68)
 for(let i=0;i<3;i++){const band=ring(g,gold,x,y,z,r*1.12,.012,0,18);band.scale.x=.62;band.rotation.y=i*pi/3}
}
export function dome(p,m,r,y,h=0,d=.05){
 const geo=new T.TorusGeometry(r,d,7,160)
 const o=mesh(p,geo,m,0,y,0,pi/2)
 o.scale.z=1+h/d
 return o
}
