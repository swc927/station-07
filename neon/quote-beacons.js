import * as T from 'three'
import {drawMap,group,plane,pi,random} from './kit.js'
import {percent,price} from './market-art.js'

// Project the actual leaderboard over two light wells in the central gap.
// With the feeds off, the single blue number identifies the screen count.
function letter(map,row,count){
 const c=map.image.getContext('2d')
 const up=row?.quote.change>0
 const tint=!row?'#5de9ff':up?'#53ffce':'#ff72ad'
 c.clearRect(0,0,880,600)
 const fog=c.createRadialGradient(440,272,160,440,272,505)
 fog.addColorStop(0,'#020d1afd');fog.addColorStop(.6,'#021324ea');fog.addColorStop(1,'#02172800')
 c.fillStyle=fog;c.fillRect(0,0,880,600)
 c.fillStyle='#021027c9'
 c.beginPath()
 c.moveTo(24,72);c.lineTo(855,72);c.lineTo(855,437);c.lineTo(795,494)
 c.lineTo(85,494);c.lineTo(24,437);c.closePath();c.fill()
 c.textAlign='center'
 const label=(word,y,font,width,color,glow=0)=>{
  c.save()
  c.font=font;c.fillStyle=color
  c.shadowBlur=glow;c.shadowColor=tint
  c.fillText(word,440,y,width)
  c.restore()
 }
 const title=row?(up?'24H GAINER':'24H LOSER'):'MARKET SCREENS'
 label(title,146,'800 55px Orbitron',652,tint,6)
 c.fillStyle=tint
 for(const sign of [-1,1]){
  const x=440+sign*374
  c.fillRect(x,82,6,47)
  c.fillRect(x,sign>0?123:82,-sign*46,6)
  c.fillRect(x,449,6,47)
  c.fillRect(x,sign>0?449:491,-sign*46,6)
 }
 if(row){
  label(row.symbol+'   /   '+price(row.quote.price),252,'600 81px Space',723,'#f0faff')
  label(percent(row.quote.change),405,'800 167px Orbitron',734,tint,12)
  c.fillStyle=tint
  for(const sign of [-1,1])c.fillRect(440+sign*120,458,sign*129,4)
  for(let i=-3;i<=3;i++)c.fillRect(439+i*27,448,7,24)
 }else{
  label(String(count),371,'800 232px Orbitron',794,'#a5f8ff',34)
  label('STANDBY',462,'600 53px Mono',625,tint,10)
 }
 map.needsUpdate=true
 return tint
}

function projector(root,seed){
 const base=group(root,0,3.61,.93)
 const map=drawMap(880,600,()=>{})
 const text=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false})
 const face=plane(base,text,0,.86,0,2.055,1.41,.154)
 face.renderOrder=5
 // An inclined emitter and broken rings give the floating text a visible
 // point of origin even against a bright daytime window.
 const disc=drawMap(512,512,c=>{
  c.translate(256,256)
  const circle=(r,w,start=0,length=2*pi)=>{
   c.beginPath();c.arc(0,0,r,start,start+length);c.lineWidth=w;c.stroke()
  }
  c.fillStyle='#000000d8'
  c.beginPath();c.arc(0,0,247,0,2*pi);c.fill()
  c.strokeStyle='#eaffff'
  circle(238,5);circle(140,4);circle(59,12)
  for(let i=0;i<3;i++)circle(201,11,i*2*pi/3,1.55)
  for(let i=0;i<48;i++)circle(i%4?168:173,i%4?10:20,i*pi/24,.032)
  const glow=c.createRadialGradient(0,0,6,0,0,136)
  glow.addColorStop(0,'#ffffff');glow.addColorStop(1,'#ffffff00')
  c.fillStyle=glow;c.fillRect(-136,-136,272,272)
 })
 const lamp=new T.MeshBasicMaterial({map:disc,transparent:true,depthWrite:false,side:T.DoubleSide})
 const rotor=plane(base,lamp,0,0,0,1.77,1.77,1.47)
 rotor.renderOrder=3
 const shaft=drawMap(384,224,(c,w,h)=>{
  for(let i=0;i<=36;i++){
   const x=(i/36-.5)
   const g=c.createLinearGradient(0,0,0,h)
   g.addColorStop(0,'#ffffff00');g.addColorStop(.72,'#ffffff40');g.addColorStop(1,'#ffffffa0')
   c.strokeStyle=g;c.lineWidth=i%6?2:4
   c.beginPath();c.moveTo((.5+x)*w,0);c.lineTo((.5+.33*x)*w,h);c.stroke()
  }
 })
 const halo=new T.MeshBasicMaterial({map:shaft,transparent:true,depthWrite:false,blending:T.AdditiveBlending})
 plane(base,halo,0,.34,.025,1.40,.68,.154).renderOrder=4
 const rand=random(seed)
 const points=new T.BufferGeometry(),data=new Float32Array(96*3)
 for(let i=0;i<data.length;i+=3){
  const a=rand()*2*pi,r=.77*Math.sqrt(rand())
  data[i]=Math.cos(a)*r;data[i+1]=rand();data[i+2]=Math.sin(a)*r
 }
 points.setAttribute('position',new T.BufferAttribute(data,3))
 const dust=new T.PointsMaterial({transparent:true,opacity:.76,size:.023,depthWrite:false,blending:T.AdditiveBlending})
 base.add(new T.Points(points,dust))
 let last,screen=-1,previous=0
 function show(row,count){
  base.visible=!!row||!!count
  screen=row?.index??-1
  const key=JSON.stringify([screen,row?.symbol,row?.quote.price,row?.quote.change,count])
  if(last===key||!base.visible)return
  last=key
  const tint=letter(map,row,count)
  for(const m of [lamp,dust,halo])m.color.set(tint).multiplyScalar(2.1)
 }
 function update(t,moving){
  if(!base.visible)return
  rotor.rotation.z=t*.55
  face.position.y=.933+.038*Math.sin(1.68*t+seed)
  const dt=Math.min(.08,Math.max(0,t-previous))
  previous=t
  if(!moving)return
  for(let i=1;i<data.length;i+=3)data[i]=(data[i]+dt*.37)%1
  points.attributes.position.needsUpdate=true
 }
 return {base,show,update,target:ray=>base.visible&&screen>=0&&ray.intersectObject(face,false).length?
  {id:3+screen,beacon:true}:null}
}

export function quoteBeacons(parent,count){
 const root=group(parent)
 const pair=[projector(root,17),projector(root,21)]
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 function show(rows,connected){
  pair.forEach((unit,i)=>{
   unit.base.position.x=rows.length===2?(i?1.025:-1.025):0
   unit.show(rows[i],i===0&&!rows.length&&!connected?count:0)
  })
 }
 show([])
 const direction=new T.Vector3()
 function update(t,camera,allowed){
  const {x,z}=camera.position
  const aimed=camera.getWorldDirection(direction).z<-.84
  root.visible=allowed&&aimed&&z>4.5&&Math.abs(x)<3.45
  if(document.body.classList.contains('projecting')!==root.visible)document.body.classList.toggle('projecting',root.visible)
  if(root.visible)for(const unit of pair)unit.update(motion.matches?0:t,!motion.matches)
 }
 return {show,update,pick:ray=>root.visible&&(pair[0].target(ray)||pair[1].target(ray))}
}
