// Five back wall sectors. Measurements are in metres from each chord toward the room.
import * as T from 'three'
import {pi,tau,group,metal,glow,bake,wire,ring,cyl,drawMap,plane,box,random} from './kit.js'

const carbon=0x10141d,black=0x060a10,gun=0x293642,plate=0x43515f,chrome=0x91a5b2,
      oxide=0xbe243f,amber=0xf4a927,white=0xfff9ed,cyan=0x39e8ff,coral=0xff163d

export function bays(scene){
 const rnd=random(613)
 const base=group(scene),fixed=group(base),rotors=[],staticRects=[],lit=[],lamps=[[],[],[]]
 const trim=metal(0x45586b,.35,.52),sleeve=metal(carbon,.55,.25),rubber=metal(0x101019,.72,.15),
       redCable=metal(0x97273a,.43,.26),bus=metal(0x7f94a0,.28,.65)
 const flare=drawMap(128,128,c=>{
  const g=c.createRadialGradient(64,64,0,64,64,64)
  g.addColorStop(0,'white');g.addColorStop(.24,'#666');g.addColorStop(1,'black')
  c.fillStyle=g;c.fillRect(0,0,128,128)
 })
 const wash=color=>new T.MeshBasicMaterial({color,map:flare,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:.22})
 const rose=wash(0xff0034),aqua=wash(0x00bdff)
 const labels=[],badge=drawMap(2048,1024,c=>{c.clearRect(0,0,2048,1024)})
 const labelMat=new T.MeshBasicMaterial({map:badge,alphaTest:.5,color:0xc8d8ea})
 function tag(g,x,y,z,w,text,color='#bdcad7',bg='#111823'){
  const id=labels.length,i=id%4*512,j=Math.floor(id/4)*64
  const ctx=badge.image.getContext('2d')
  ctx.fillStyle=bg;ctx.fillRect(i,j,512,64)
  ctx.fillStyle=color;ctx.fillRect(i+8,j+9,7,46)
  ctx.font='bold 42px monospace';ctx.textBaseline='middle'
  ctx.fillText(text,i+27,j+34,461)
  const p=plane(g,labelMat,x,y,z,w,w/8)
  const uv=p.geometry.attributes.uv
  for(let v=0;v<4;v++)uv.setXY(v,(i+1+510*uv.getX(v))/2048,1-(j+63-62*uv.getY(v))/1024)
  labels.push(p)
 }
 // All rectangular parts share the unit cube. Colors and transforms vary per instance.
 const dummy=new T.Object3D(),mat=new T.MeshStandardMaterial({metalness:.39,roughness:.42,emissive:0x020306})
 function rect(g,x,y,z,w,h,d,color,channel=staticRects,rz=0){
  dummy.position.set(x,y,z);dummy.rotation.set(0,0,rz);dummy.scale.set(w,h,d);dummy.updateMatrix()
  channel.push([new T.Matrix4().multiplyMatrices(g.matrix,dummy.matrix),color])
 }
 function lamp(g,x,y,z,w,h,col,channel=lit){rect(g,x,y,z,w,h,.011,col,channel)}
 function pipe(g,x,y,z,len,r,m,lateral=false){
  const a=cyl(g,m,x,y,z,r,len,0,14)
  if(lateral)a.rotation.z=pi/2
 }
 function cable(g,m,x1,y1,x2,y2,sag,depth=.451){
  wire(g,m,[[x1,y1,.334],[x1,y1-.12,depth],[(x1+x2)/2,Math.min(y1,y2)-sag,depth+.02],[x2,y2-.15,depth],[x2,y2,.34]],.014)
 }
 function caution(g,x,y,z,w){
  rect(g,x,y,z,w,.082,.009,black)
  for(let d=-w*.5+.079;d<w*.5-.045;d+=.117)rect(g,x+d,y,z+.007,.061,.085,.008,amber,staticRects,-.52)
 }
 function duct(g,x,y,z,w,h){
  rect(g,x,y,z,w,h,.05,black)
  const n=Math.floor(h/.062)
  for(let a=0;a<n;a++)rect(g,x,y+(a-(n-1)/2)*.062,z+.037,w-.04,.021,.042,plate)
 }
 function frame(g){
  rect(g,0,2.7,.047,3.51,5.4,.094,carbon)
  rect(g,0,2.13,.119,3.39,4.17,.09,gun)
  rect(g,0,2.13,.17,3.11,3.79,.056,black)
  for(const sign of [-1,1]){
   const x=1.61*sign
   rect(g,x,2.72,.206,.145,5.35,.216,carbon)
   rect(g,x,2.57,.334,.089,5.1,.057,plate)
   rect(g,x,2.57,.37,.031,5.1,.018,black)
   for(const h of [.28,1.26,2.7,3.78,5.13]){
    rect(g,x,h,.379,.13,.145,.055,gun)
    rect(g,x,h,.41,.034,.04,.02,chrome)
   }
   lamp(g,x,3.315,.387,.018,.66,cyan)
   lamp(g,x,.719,.387,.018,.43,coral)
  }
  rect(g,0,.108,.31,3.312,.216,.248,carbon)
  rect(g,0,.206,.415,3.31,.045,.105,plate)
  lamp(g,0,.114,.44,2.94,.021,coral)
  rect(g,0,4.042,.309,3.225,.19,.195,gun)
  rect(g,0,4.061,.418,3.17,.119,.037,black)
  for(const sign of [-1,1]){
   lamp(g,sign*.846,4.061,.441,1.32,.029,white)
   rect(g,sign*1.12,4.789,.29,.115,.83,.33,gun)
   rect(g,sign*1.12,4.772,.473,.043,.79,.04,chrome)
  }
  for(let k=0;k<4;k++)pipe(g,0,4.382+k*.191,.249,3.46,[.087,.056,.069,.084][k],[sleeve,bus,redCable,trim][k],true)
  rect(g,0,5.281,.268,3.32,.229,.243,plate)
  rect(g,0,5.291,.403,3.278,.13,.03,carbon)
  for(let k=0;k<23;k++)rect(g,k*.136-1.51,5.284,.428,.07,.077,.03,gun)
  cable(g,rubber,-1.38,4.87,.61,4.83,.39,.464)
  cable(g,redCable,-1.26,4.99,.59,4.88,.364,.48)
  cable(g,rubber,-.9,4.97,1.46,4.78,.54,.5)
 }
 function gate(g){
  rect(g,0,1.807,.176,2.399,3.61,.188,black)
  for(const s of [-1,1]){
   const x=1.316*s
   rect(g,.556*s,1.784,.244,1.087,3.16,.184,gun)
   rect(g,.552*s,1.88,.341,1.049,2.44,.041,plate)
   rect(g,.557*s,1.846,.37,.964,1.725,.034,gun)
   rect(g,.465*s,1.654,.396,.858,1.197,.023,carbon)
   rect(g,.56*s,.469,.34,1.08,.411,.07,carbon)
   for(let i=0;i<3;i++)rect(g,.56*s,.362+i*.095,.383,.911,.039,.026,gun)
   rect(g,.557*s,2.83,.373,.884,.357,.082,carbon)
   duct(g,.557*s,2.83,.391,.798,.237)
   rect(g,.565*s,2.485,.41,.835,.078,.076,black)
   lamp(g,.565*s,2.485,.453,.704,.028,coral)
   caution(g,s*.56,.812,.389,.91)
   plane(g,rose,.56*s,2.485,.464,1.73,.541)
   plane(g,rose,x,1.856,.536,.72,3.704)
   rect(g,x,2.02,.307,.401,3.65,.208,carbon)
   rect(g,x,2.02,.408,.293,3.44,.095,gun)
   rect(g,x,1.836,.469,.124,2.896,.056,black)
   for(let i=0;i<4;i++){
    const h=.734+i*.737
    lamp(g,x,h,.505,.042,.646,coral)
    rect(g,x,h-.322,.483,.303,.076,.111,oxide)
    for(const side of [-1,1])rect(g,x+side*.098,h-.322,.543,.012,.022,.014,chrome)
   }
   rect(g,s*.976,3.165,.411,.887,.155,.16,carbon,staticRects,s*.81)
   rect(g,s*.976,3.165,.493,.832,.112,.017,oxide,staticRects,s*.81)
   for(let k=-2;k<=2;k++)rect(g,s*(.976+k*.067),3.165+k*.07,.504,.026,.082,.019,black,staticRects,s*.81)
   for(const v of [-1,1]){
    const bx=s*(.976+v*.272),by=3.165+v*.284
    cyl(g,bus,bx,by,.509,.047,.04,pi/2,6)
    cyl(g,sleeve,bx,by,.533,.026,.012,pi/2,6)
   }
   for(const x of [.114,.854])for(const y of [1.106,2.202]){
    cyl(g,bus,s*x,y,.412,.023,.02,pi/2,6)
    cyl(g,sleeve,s*x,y,.423,.012,.007,pi/2,6)
   }
   for(const y of [1.076,2.29])rect(g,s*.978,y,.399,.102,.309,.035,chrome)
  }
  rect(g,0,3.694,.319,3.08,.422,.178,carbon)
  tag(g,0,3.713,.456,2.366,'R E L A Y   /   0 9','#f8fcff','#121925')
  const id=drawMap(768,512,c=>{
   c.fillStyle='#cbdbdc';c.textAlign='center';c.font='900 440px Arial';c.fillText('09',384,382,680)
   c.fillStyle='#ff6c73';c.font='bold 43px monospace'
   c.fillText('S E C T O R',196,461);c.fillText('L O C K',576,461)
   c.clearRect(371,0,26,512)
  })
  plane(g,new T.MeshBasicMaterial({map:id,alphaTest:.5,color:0x9aacbf}),0,1.66,.413,1.711,1.14)
  rect(g,1.31,1.49,.491,.331,.446,.079,black)
  lamp(g,1.31,1.58,.535,.23,.082,cyan)
  for(let i=-1;i<2;i++)for(let j=0;j<3;j++)rect(g,1.31+i*.076,1.356+j*.045,.537,.059,.031,.01,plate)
 }
 function stack(g,x,id){
  rect(g,x,2.052,.23,1.386,3.573,.149,gun)
  tag(g,x,3.667,.319,1.16,'RX   //   '+id+'   BANK','#63f4ff')
  for(const s of [-1,1]){
   rect(g,x+s*.63,1.88,.349,.081,3.13,.099,plate)
   for(let j=0;j<15;j++)rect(g,x+s*.63,.425+.209*j,.406,.037,.044,.026,black)
  }
  for(let j=0;j<14;j++){
   const y=.469+j*.218
   rect(g,x,y,.345,1.18,.205,.111,j%3?carbon:gun)
   for(let q=0;q<11;q++)rect(g,x-.075+q*.03,y,.406,.014,.14,.014,black)
   for(let q=0;q<7;q++){
    const xx=x-.512+q*.051
    rect(g,xx,y,.407,.036,.131,.019,plate)
    lamp(g,xx,y+.037,.423,.019,.028,q<5?cyan:coral,rnd()>.45?lamps[Math.floor(rnd()*3)]:lit)
   }
   for(let q=0;q<4;q++){
    rect(g,x+.302+q*.066,y,.413,.048,.053,.031,black)
    lamp(g,x+.301+q*.066,y+.046,.422,.031,.014,rnd()>.6?coral:amber,lamps[(q+j)%3])
   }
  }
  for(let k=0;k<3;k++){
   const xx=x+.305+k*.067,h=1.55+k*.283
   cable(g,k===2?redCable:rubber,xx,3.279,x+.586,h,.16,.44+k*.025)
   rect(g,xx,3.279,.433,.042,.057,.061,plate)
   rect(g,x+.586,h,.416,.06,.058,.05,plate)
   for(const y of [2.249,2.89])rect(g,xx,y,.456+k*.025,.044,.024,.052,chrome)
  }
 }
 function fan(g,x,y){
  const z=.326
  rect(g,x,y,.237,1.39,1.385,.101,gun)
  cyl(g,sleeve,x,y,.31,.629,.063,pi/2,48)
  ring(g,bus,x,y,.38,.6,.022,0,46)
  ring(g,trim,x,y,.38,.491,.009,0,44)
  const rotor=group(base)
  rotor.position.set(x,y,z+.034).applyMatrix4(g.matrix)
  rotor.rotation.y=g.rotation.y
  const blades=group(rotor)
  for(let i=0;i<11;i++){
   const a=tau*i/11
   const vane=box(blades,trim,.319*Math.cos(a),.319*Math.sin(a),0,.427,.129,.019)
   vane.rotation.z=a-.46
  }
  bake(blades);rotors.push(blades)
  for(let k=-7;k<=7;k++){
   const dx=k*.077
   rect(g,x+dx,y,.421,.014,2*Math.sqrt(.345-dx*dx),.019,carbon)
  }
  cyl(g,bus,x,y,.4,.16,.095,pi/2,24)
  cyl(g,sleeve,x,y,.452,.107,.013,pi/2,24)
  lamp(g,x,y,.468,.14,.019,coral)
  for(const s of [-1,1])for(const v of [-1,1])rect(g,x+s*.58,y+v*.58,.303,.048,.048,.029,chrome)
 }
 function coolant(g){
  for(let i=-2;i<3;i++){
   const x=i*.535
   pipe(g,x,2.012,.349,3.51,.159,sleeve)
   for(const y of [.516,1.015,2.84,3.46])pipe(g,x,y,.349,.13,.186,trim)
   for(const y of [.709,3.188])pipe(g,x,y,.349,.133,.168,bus)
   rect(g,x,1.95,.494,.155,1.58,.051,carbon)
   lamp(g,x,1.95,.527,.097,1.51,cyan)
   plane(g,aqua,x,1.95,.552,.954,3.244)
   for(let j=0;j<12;j++)rect(g,x,1.278+.102*j,.538,.124,.009,.013,carbon)
  }
  for(const side of [-1,1]){
   pipe(g,side*1.424,2.085,.386,3.562,.039,redCable)
   pipe(g,side*1.33,2.085,.386,3.562,.04,bus)
  }
  rect(g,0,3.644,.464,2.83,.361,.093,carbon)
  tag(g,0,3.65,.517,2.36,'CRYO   /   RETURN','#b5fcfd')
  rect(g,0,.415,.475,2.84,.203,.12,gun)
  caution(g,0,.424,.546,2.66)
 }
 function lockers(g){
  for(let j=-1;j<=1;j++){
   const x=j*.965
   rect(g,x,2.038,.26,.937,3.416,.149,j===0?oxide:plate)
   rect(g,x,2.025,.344,.853,3.326,.029,gun)
   for(let i=0;i<2;i++){
    const y=1.202+i*1.65
    rect(g,x,y,.377,.83,1.557,.039,j===0?oxide:plate)
    tag(g,x,y+.15,.403,.674,'K I T  /  0'+(2*(j+1)+1+i))
    duct(g,x,y+.47,.414,.638,.241)
    rect(g,x,y-.309,.419,.609,.342,.049,gun)
    rect(g,x,y-.309,.452,.503,.203,.029,carbon)
    rect(g,x,y-.332,.486,.473,.054,.049,chrome)
    lamp(g,x-.203,y-.031,.41,.119,.024,cyan)
    for(let k=0;k<3;k++)rect(g,x+.088+.068*k,y-.031,.41,.03,.059,.012,black)
   }
  }
  caution(g,0,3.841,.333,2.793)
 }
 for(let k=-2;k<=2;k++){
  const a=k*pi/8
  const g=group(fixed,8.768*Math.sin(a),0,8.768*Math.cos(a),pi+a)
  g.updateMatrix();frame(g)
  if(k===0)gate(g)
  if(k===1){stack(g,-.74,'01');stack(g,.74,'02')}
  if(k===2){
   tag(g,0,3.708,.318,2.225,'V E N T   /   0 3')
   for(const s of [-1,1]){
    fan(g,.737*s,2.748);fan(g,.737*s,1.309)
    duct(g,.737*s,.437,.306,1.357,.238)
   }
  }
  if(k===-1)coolant(g)
  if(k===-2)lockers(g)
 }
 bake(fixed)
 const cube=new T.BoxGeometry(1,1,1)
 function batch(items,m){
  const inst=new T.InstancedMesh(cube,m,items.length)
  items.forEach(([matrix,col],i)=>{inst.setMatrixAt(i,matrix);inst.setColorAt(i,new T.Color(col))})
  base.add(inst);return inst.material.color
 }
 batch(staticRects,mat)
 const solid=batch(lit,glow(0xffffff)),banks=lamps.map(a=>batch(a,glow(0xffffff)))
 return {update(t,day=0){
  rotors.forEach((v,i)=>v.rotation.z=t*(i%2?-2.1:2.7)+i)
  solid.setScalar(3.02-day*1.48)
  rose.opacity=.31-day*.218
  aqua.opacity=.24-day*.17
  banks.forEach((v,i)=>v.setScalar((.2+Math.pow(.5+.5*Math.sin(t*4.91+i*2.1+Math.sin(t*16+i)),2)*2.62)*(1-.35*day)))
 }}
}
