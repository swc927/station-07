import * as T from 'three'
import {pi,tau,group,mesh,box,cyl,plane,ring,wire,bake,drawMap,gold,bronze,cream,opal,ink,beam,star,violet,shade} from './kit.js'
import {sites} from './motion.js'
export const species=['Sky manta','Sun lotus','Orrery']
const {sin,cos}=Math
function paint(ctx,t,i,mode,bins,scan){
 const c=ctx,w=960,h=540
 const honey='#ffd583',pearl='#fff6dc',lilac='#cca2ff',soft='#907bb0'
 const text=(s,x,y,f=20,clr=pearl,face='monospace')=>{
  c.fillStyle=clr;c.font=f+'px '+face;c.fillText(s,x,y)
 }
 const line=(a,b,d,e,col,n=1)=>{c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.strokeStyle=col;c.lineWidth=n;c.stroke()}
 const arc=(x,y,r,col,n=1,f=0,l=tau)=>{
  c.beginPath();c.arc(x,y,r,f,l);c.strokeStyle=col;c.lineWidth=n;c.stroke()
 }
 const bg=c.createRadialGradient(226,271,40,430,261,630)
 bg.addColorStop(0,'#40205b');bg.addColorStop(1,'#181026');c.fillStyle=bg;c.fillRect(0,0,w,h)
 const live=!!bins.peakHz
 text(i?'ACOUSTICS    /    02':'MORPHOLOGY    /    01',36,51,22,honey)
 text(i?(live?'MUSIC  •  LIVE':'TEST WAVE'):'SPECIMEN  •  SIM',700,51,21,lilac)
 line(36,73,922,73,'#a47c54',2)
 text(i?'Resonance':species[mode],488,170,61,pearl,'Georgia')
 const f=[.62,.34,.14][mode],p=(t*f)%1
 const rows=i?['Peak frequency','Intensity','Spectrum']:['Structure','Span','Cycle time']
 const values=i?[live?bins.peakHz+' Hz':'Standby',live?(bins.reduce((a,v)=>a+v,0)/326.4).toFixed(1)+' %':'Simulated','128 bands']:[['Pelagic','Flower','Planetary'][mode],['4.1 m','2.8 m','3.2 m'][mode],(1/f).toFixed(2)+' s']
 rows.forEach((s,k)=>{
  const y=242+74*k
  text(s,489,y,21,lilac);text(values[k],740,y,25,pearl)
  line(488,y+19,922,y+19,'#795c87')
 })
 const x=244,y=272
 if(!i){
  for(let k=0;k<64;k++){
   const a=k*tau/64,r=k%4?172:165
   line(x+r*cos(a),y+r*sin(a),x+180*cos(a),y+180*sin(a),honey,k%4?1:3)
  }
  arc(x,y,157,soft);arc(x,y,117,soft);arc(x,y,58,soft)
  arc(x,y,188,honey,4,p*tau,p*tau+1.75)
  for(let k=0;k<12;k++){
   c.beginPath()
   for(let j=0;j<=280;j++){
    const a=tau*j/280,r=42+k*7+(mode===0?17*cos(2*a)+12*sin(5*a+t*2+k*.1):mode===1?22*cos(7*a+t*.3):20*sin(a*2+k*.35+t*.6))
    c.lineTo(x+r*cos(a),y+r*sin(a))
   }
   c.strokeStyle=k%4?honey:lilac;c.lineWidth=k%4?1.5:3;c.stroke()
  }
  arc(x,y,12,pearl,7)
 }else{
  for(let j=0;j<12;j++)line(34,126+j*28,449,126+j*28,'#664675')
  for(let j=0;j<64;j++){
   const a=live?bins[j*2]/255:.25+.18*cos(.24*j+t*2)+.12*sin(.54*j+t*2.2)
   line(40+j*6.4,424,40+j*6.4,424-218*a,lilac,4)
  }
  c.beginPath()
  for(let j=0;j<420;j++){
   const a=live?bins[Math.floor(j/420*128)]/255:.44
   c.lineTo(33+j,207+(sin(j*.06-t*3.1)+.38*sin(j*.164+t*2.8))*(14+58*a))
  }
  c.lineWidth=3;c.strokeStyle=honey;c.stroke()
 }
 line(37,474,923,474,'#8a6c68')
 line(37,474,37+886*(scan>=0?scan:p),474,pearl,4)
 text(scan>=0?'SCANNING   '+Math.round(scan*100)+' %':'A E R I E    /    SKY GARDEN',38,515,20,honey)
 text('T + '+t.toFixed(1)+' s',754,515,19,lilac)
}
export function instruments(scene){
 const root=group(scene),panels=[]
 for(let i=0;i<2;i++){
  const {x,z,angle}=sites[i+1],g=group(root,x,0,z,angle)
  shade(g,0,0,2.31,1.95)
  for(const [r,y,h,m] of [[.87,.042,.082,bronze],[.84,.1,.041,gold],[.765,.15,.06,cream],[.703,.214,.074,ink],[.631,.26,.025,beam],[.612,.29,.051,gold],[.36,.585,.57,cream],[.422,.82,.088,bronze],[.497,.874,.036,gold]])cyl(g,m,0,y,0,r,h,0,60)
  for(let j=0;j<15;j++){
   let a=tau*j/15
   cyl(g,gold,.362*sin(a),.565,.362*cos(a),.019,.52,0,8)
  }
  const s=group(g,0,1.568,0);s.rotation.x=-.13
  box(s,bronze,0,0,0,2.16,1.29,.096,.044)
  box(s,gold,0,0,.022,2.135,1.256,.096,.034)
  box(s,ink,0,0,.058,2.085,1.216,.045,.02)
  for(let k of [-1,1]){
   wire(g,gold,[[k*.4,.3,.05],[k*.972,.72,-.06],[k*1.18,1.37,.04],[k*1.097,1.715,.019]],.028)
   mesh(g,new T.OctahedronGeometry(.077),beam,k*1.179,1.43,.052).scale.y=1.72
   box(s,beam,k*.89,-.586,.083,.187,.007,.004)
  }
  ring(s,gold,0,0,-.048,.481,.026,0);ring(s,beam,0,0,-.053,.395,.01,0)
  for(let j=0;j<8;j++){
   const r=group(s,0,0,-.063);r.rotation.z=j*pi/4
   mesh(r,new T.OctahedronGeometry(.084),gold,0,.22,0).scale.y=2.2
  }
  const map=drawMap(960,540,()=>{});map.anisotropy=4
  const display=plane(s,new T.MeshBasicMaterial({map}),0,0,.082,2.015,1.132)
  scene.attach(display);panels.push({map,display,ctx:map.image.getContext('2d')})
 }
 bake(root);root.traverse(o=>{if(o.isMesh&&!o.material.transparent){o.castShadow=true;o.receiveShadow=true}})
 let last=-1,lastMode=-1,previous=-1
 return {screens:panels.map(p=>p.display),images:panels.map(p=>p.map.image),update(t,mode,bins,scan){
  if(Math.floor(t*18)===last&&mode===lastMode&&(scan<0)===(previous<0))return
  last=Math.floor(t*18);lastMode=mode;previous=scan
  panels.forEach(({ctx,map},i)=>{paint(ctx,t,i,mode,bins,scan);map.needsUpdate=true})
 }}
}
