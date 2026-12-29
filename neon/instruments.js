import * as T from 'three'
import { createTelemetry } from './telemetry.js'
import {sites} from './motion.js'
import {pi,random,metal,glow,group,mesh,box,cyl,plane,ring,wire,bake,drawMap,shade} from './kit.js'

export const species=['Orbital','Spectrum','Topography']
const dark=metal(0x26303e,.34),rim=metal(0x526579,.29),matte=metal(0x12141c,.68,.13)
const rubber=metal(0x080a10,.7,.08),key=metal(0x242631,.39,.24),al=metal(0x788693,.25,.8)
const red=glow(0xff0a38,3.15),dim=glow(0xd40c34,.78),cyan=glow(0x36e6ff,2.34),white=glow(0xc7ecff,1.4)
const rand=random(51)

function deck(p,i){
 const glowKey=i?cyan:red
 const g=group(p,0,.775,-.61)
 box(g,rubber,0,.004,0,.627,.008,.231,.004)
 box(g,rim,0,.012,0,.624,.012,.228,.005)
 box(g,glowKey,0,.017,0,.619,.005,.223,.002)
 box(g,matte,0,.021,0,.615,.007,.218,.003)
 const letters=['ESC 1 2 3 4 5 6 7 8 9 0 - + ← INS 7 8 9','TAB Q W E R T Y U I O P [ ] \\ DEL 4 5 6','CAP A S D F G H J K L : ” ENTER . ← 1 2 3','↑ Z X C V B N M , . / ↑ . ↑ . 0 . +','CTRL ◆ ALT SPACE ALT FN CTRL ← ↓ →']
 const digits=drawMap(2048,768,(c,w,h)=>{
  c.textAlign='center';c.textBaseline='middle'
  for(let row=0;row<5;row++){
   const keys=letters[row].split(' '),sizes=keys.map((k,j)=>k==='SPACE'?6:(row===4&&j<7?1.5:1))
   const step=.586/sizes.reduce((a,b)=>a+b)
   let x=-.293
   for(let j=0;j<keys.length;j++){
    const w0=sizes[j]*step,u=x+w0*.5,v=(row-2)*.04
    const edge=j===0||j>14
    box(g,edge?dim:glowKey,u,.024,v,w0-.002,.007,.038)
    box(g,edge?matte:key,u,.031,v,w0-.003,.014,.035,.004)
    c.fillStyle=edge?'#ff426c':i?'#75f3ff':'#ff896f';c.font='700 34px Menlo'
    c.fillText(keys[j],(u/.6+.5)*w,(v/.22+.5)*h,92);x+=w0
   }
  }
 })
 const glyphs=new T.MeshBasicMaterial({map:digits,transparent:true,depthWrite:false,color:new T.Color(2,1.45,1.4)})
 plane(g,glyphs,0,.0382,0,.6,.22,-pi/2)

 const mouse=group(p,.43,.777,-.60,.14)
 box(mouse,rubber,0,.001,0,.197,.003,.26)
 mesh(mouse,new T.SphereGeometry(1,24,16),dark,0,.003,0).scale.set(.046,.044,.076)
 box(mouse,glowKey,0,.044,-.013,.004,.003,.03)
 ring(mouse,dim,0,.011,0,.046,.0012).scale.y=1.59
 wire(mouse,rubber,[[0,.013,-.069],[.039,.009,-.18],[.11,.009,-.27],[.056,.009,-.33],[.013,.007,-.51]],.004)
}
function interfaceUnit(p,x,z,yaw){
 const g=group(p,x,.779,z,yaw)

 box(g,dark,0,.029,0,.53,.058,.32,.014)
 box(g,rim,0,.056,0,.516,.01,.306,.006)
 box(g,matte,0,.061,0,.51,.006,.298,.003)
 for(let i=0;i<12;i++){
  const x=-.224+.025*i
  box(g,rubber,x,.064,0,.016,.004,.183)
  box(g,i%4===0?al:rim,x,.071,.055*Math.sin(i*2),.019,.011,.026,.003)
  box(g,red,x,.077,.055*Math.sin(i*2),.016,.001,.002)
  box(g,i%3===0?red:dim,x,.064,.12,.018,.004,.014)
  for(let j=0;j<3;j++)box(g,i%4===0?cyan:dim,x,.064,-.106-j*.012,.016,.002,.005)
 }
 for(let j=0;j<2;j++)for(let k=0;k<3;k++){
  let x=.123+j*.079,z=(k-1)*.089
  cyl(g,k===2?red:cyan,x,.067,z,.029,.007)
  cyl(g,rim,x,.075,z,.028,.016)
  cyl(g,matte,x,.086,z,.026,.011)
  box(g,white,x,.092,z-.019,.002,.001,.009)
 }
}
const warning=metal(0xfcb33a,.37,.24)
const bolts=[-1,1]
function slug(id){
 const map=drawMap(768,224,(c,w,h)=>{
  c.fillStyle='#131926';c.fillRect(0,0,w,h)
  c.fillStyle=id?'#62e6fb':'#ff5265'
  c.fillRect(0,0,12,h)
  c.font='900 122px Arial';c.fillText('RX–0'+(id+1),41,133)
  c.font='bold 36px Courier';c.fillStyle='#cfdee8'
  c.fillText(id?'ACOUSTIC ARRAY':'ORBITAL CONTROL',46,193)
  for(let j=0;j<52;j++) c.fillRect(444+j*5.2,50,1+rand()*4,77)
  c.font='bold 22px Courier';c.fillText('HARDLINE   /   16-B',444,185)
  for(let j=0;j<3200;j++){
   c.fillStyle=rand()>.6?'#8589914a':'#08081555'
   c.fillRect(rand()*w,rand()*h,1+rand()*6,rand()*3)
  }
 })
 return new T.MeshBasicMaterial({map,color:new T.Color(.85,.86,.88)})
}
function chassis(g,light,tag){
 // Deck. Both corners and the instrument mounts fit inside the movement collision cylinder.
 box(g,dark,0,.682,.088,2.48,.126,1.154,.038)
 box(g,al,0,.752,.088,2.469,.024,1.14,.011)
 box(g,matte,0,.767,.088,2.455,.016,1.128,.008)
 box(g,rubber,0,.703,.088,2.482,.041,1.156,.018)
 box(g,light,0,.704,.088,2.485,.008,1.158,.004)
 box(g,rubber,0,.637,.663,.442,.096,.044,.013)
 plane(g,tag,0,.638,.686,.297,.086)
 for(const k of bolts){
  const foot=group(g,.941*k,0,.061)
  box(foot,rubber,0,.034,0,.489,.064,1.06,.024)
  box(foot,rim,0,.078,0,.469,.053,1.026,.022)
  box(foot,dark,0,.355,0,.389,.522,.89,.04)
  box(foot,matte,0,.596,0,.461,.073,1.014,.031)
  box(foot,light,0,.112,0,.396,.016,.88,.007)
  box(foot,rim,0,.354,.436,.298,.421,.053,.017)
  box(foot,rubber,0,.354,.462,.287,.408,.012,.004)
  for(let j=0;j<6;j++){
   const y=.19+j*.026
   box(foot,dark,0,y,.475,.235,.017,.031).rotation.x=.22
  }
  plane(foot,tag,0,.474,.471,.217,.063)
  for(let j=0;j<6;j++)box(foot,j===1?white:j>3?dim:light,(j-2.5)*.036,.389,.47,.024,.008,.003)
  for(let j=0;j<11;j++)box(foot,rubber,k*.196,.352,-.312+j*.063,.01,.32,.029)
  for(let j=0;j<6;j++)box(foot,warning,(j-2.5)*.05,.078,.514,.021,.043,.005).rotation.z=-.42
  box(foot,matte,0,.341,-.432,.243,.354,.048,.018)
  for(const side of bolts){
   cyl(foot,rim,.098*side,.532,.471,.009,.008,pi/2,6)
   cyl(foot,al,.098*side,.532,.476,.004,.004,pi/2,6)
   box(foot,light,.092*side,.345,-.456,.007,.24,.009)
   box(foot,rim,.158*side,.388,.482,.014,.336,.034,.006)
  }
  for(let j=0;j<3;j++){
   const x=.57+k*j*.075
   wire(g,j===1?rim:rubber,[[k*.89,.578,-.336],[k*.818,.346,-.418-j*.019],[k*x,.044,-.452],[k*x*.64,.017,-.262],[k*.22,.019,-.142+j*.052]],.011)
  }
  for(let j=0;j<8;j++)box(g,j%3?al:warning,k*(1.112-j*.038),.649,.667,.017,.036,.003).rotation.z=-.48
  const handle=group(g,k*.562,.647,.647)
  wire(handle,rim,[[-.172,0,0],[-.151,0,.064],[-.109,0,.074],[.111,0,.074],[.15,0,.064],[.171,0,0]],.012)
  box(handle,rubber,0,0,.077,.182,.031,.033,.011)
 }
 box(g,dark,0,.042,-.118,.465,.082,.377,.031)
 box(g,matte,0,.478,-.327,1.532,.25,.085,.018)
 for(let j=0;j<30;j++)box(g,j%12===0?light:rubber,-.65+.045*j,.45,-.371,.016,.107,.004)
 for(let j=0;j<4;j++)wire(g,j===1?dim:rubber,[[-.471,.553,-.349],[.002,.21-j*.045,-.468],[.41,.324-j*.029,-.449],[.553,.578,-.361]],.009)
}
function display(g,light,tag,texture){
 const face=group(g,0,1.643,-.192)
 face.rotation.x=-.057
 box(face,dark,0,0,-.035,2.397,1.546,.123,.044)
 box(face,al,0,0,.023,2.383,1.519,.035,.016)
 box(face,rubber,0,0,.044,2.375,1.513,.019,.008)
 box(face,matte,0,0,-.087,1.97,1.333,.079,.032)
 box(face,rim,0,-.023,-.136,1.017,1.003,.049,.024)
 box(face,dark,0,-.023,-.151,.998,.979,.042,.019)
 box(face,rubber,0,.042,-.169,.518,.241,.032,.013)
 plane(face,tag,0,.042,-.186,.451,.131,0,pi)
 box(face,light,0,-.188,-.174,.306,.008,.006)
 for(let j=0;j<7;j++)box(face,j>2?dark:light,(j-3)*.042,-.741,.056,.024,.006,.003)
 for(const k of bolts){
  const x=k*1.183
  box(face,dark,x,.037,0,.083,1.008,.156,.018)
  box(face,rubber,x,.037,.076,.054,.959,.021,.01)
  box(face,light,x,.131,.087,.009,.689,.004)
  for(let j=0;j<7;j++)box(face,j===2?white:dim,x,-.239-j*.028,.088,.016,.012,.005)
  for(const s of bolts){
   const y=s*.704
   box(face,rim,k*1.176,y,-.019,.106,.147,.158,.02)
   cyl(face,rubber,x,y,.062,.018,.011,pi/2,6)
   cyl(face,al,x,y,.068,.009,.004,pi/2,6)
   box(face,light,k*.965,s*.744,.054,.286,.006,.004)
   for(let j=0;j<12;j++){
    box(face,rubber,k*(.591+j*.029),s*.489,-.132,.014,.155,.013)
    box(face,rubber,k*(.584+j*.046),s*.772,-.034,.022,.006,.059)
   }
  }
  const mount=group(g,.691*k,0,-.402)
  box(mount,dark,0,1.201,0,.154,.85,.112,.024)
  box(mount,rim,0,.837,0,.212,.094,.19,.024)
  box(mount,rubber,0,1.23,-.052,.096,.652,.024,.011)
  box(mount,light,0,1.24,-.065,.009,.294,.004)
  cyl(mount,rim,0,1.579,-.01,.102,.171,pi/2,16)
  cyl(mount,rubber,0,1.579,-.096,.086,.013,pi/2,16)
  ring(mount,light,0,1.579,-.104,.069,.003,0,32)
  for(let j=0;j<3;j++)wire(g,j===1?rim:rubber,[[k*.46,1.39-j*.043,-.367],[k*.449,1.17,-.441-j*.025],[k*.545,.913,-.47-j*.027],[k*.648,.77,-.416-j*.018]],.011)
 }
 const display=plane(face,new T.MeshBasicMaterial({map:texture,color:new T.Color(1.54,1.59,1.67)}),0,0,.0543,2.31,1.444)
 return display
}
function auxiliary(g,light,map){
 const controller=group(g,.863,.784,.327,-.169)
 const tablet=group(controller,0,.098,.002)
 tablet.rotation.x=-1.01
 box(controller,matte,0,.041,-.062,.495,.097,.191,.017)
 box(controller,rim,0,.011,.12,.472,.022,.024,.006)
 box(tablet,dark,0,0,-.016,.536,.35,.063,.021)
 box(tablet,al,0,0,.016,.531,.341,.015,.007)
 box(tablet,rubber,0,0,.024,.517,.327,.009,.004)
 plane(tablet,new T.MeshBasicMaterial({map,color:new T.Color(1.65,1.55,1.42)}),0,0,.029,.494,.309)
 for(let j=0;j<4;j++){
  const x=.742+j*.087
  box(g,dark,x,.789,.565,.064,.031,.067,.009)
  box(g,j===1?white:light,x,.805,.567,.034,.003,.008)
 }
 // Low profile power strip, signal plugs and braided uplinks to the screen.
 const power=group(g,-.749,.776,.051)
 // A recessed junction for the keyboard and mouse cables.
 box(g,rubber,.304,.787,-.046,.358,.028,.115,.012)
 box(g,rim,.304,.802,-.041,.339,.006,.091,.003)
 box(g,matte,.304,.805,-.041,.333,.005,.087,.002)
 for(let j=0;j<10;j++){
  box(g,j===4?white:j%2?light:dim,.187+.026*j,.809,-.027,.016,.002,.006)
  box(g,rubber,.187+.026*j,.809,-.054,.011,.006,.022)
 }
 wire(g,rubber,[[.176,.786,.339],[.091,.782,.194],[.106,.782,.088],[.233,.788,-.021]],.004)
 box(g,rim,.176,.787,.315,.028,.013,.039,.004)
 for(let j=0;j<5;j++)box(g,al,-.147+j*.032,.777,.074,.011,.003,.038).rotation.y=-.43
 for(const s of bolts){
  box(g,rim,s*1.18,.775,.182,.006,.004,.713)
  for(let j=0;j<9;j++)box(g,j<3?light:rubber,s*1.168,.777,.471-j*.031,.032,.003,.009)
  for(const z of [-.345,.592]){
   cyl(g,al,s*1.177,.777,z,.011,.006,0,6)
   cyl(g,rubber,s*1.177,.781,z,.006,.002,0,6)
  }
 }

 box(power,matte,0,.043,0,.56,.083,.155,.01)
 for(let j=0;j<13;j++){
  const x=-.223+.036*j
  box(power,j%3?dim:light,x,.056,.078,.023,.011,.004)
  box(power,rubber,x,.087,0,.014,.007,.068)
 }
 for(let j=0;j<4;j++)wire(g,j===1?dim:rubber,[[-.484,.808,.027+j*.02],[-.263,.788,.005+j*.015],[-.412,.792,-.118+j*.01],[-.568,.828,-.146+j*.009],[-.588,.904,-.167+j*.007]],.006)
}
export function instruments(scene){
 const root=group(scene),screens=[],lights=[],feed=createTelemetry()
 for(let i=0;i<2;i++){
  const {x,z,angle}=sites[i+1],g=group(root,x,0,z,angle)
  const tag=slug(i),light=i?cyan:red
  shade(g,0,.047,2.58,1.54,.71)
  for(const k of bolts) shade(g,k*.941,.061,.806,1.481,.8)
  chassis(g,light,tag)
  deck(group(g,0,0,1.049),i)
  interfaceUnit(g,-.741,.405,.124)
  auxiliary(g,light,feed.textures[2])
  const screen=display(g,light,tag,feed.textures[i])
  scene.attach(screen);screens.push(screen)
  const spill=new T.PointLight(i?0x24caff:0xff1257,.5,1.98)
  spill.position.set(x+.5*Math.sin(angle),1.273,z+.5*Math.cos(angle))
  scene.add(spill);lights.push(spill)
 }
 bake(root)
 root.traverse(o=>{
  if(o.material?.isMeshStandardMaterial){o.castShadow=true;o.receiveShadow=true}
 })
 return {screens,images:screens.map(o=>o.material.map.image),update(t,mode,bins,scan,day=0){
  feed.update(t,bins,mode,scan)
  for(let i=0;i<2;i++)lights[i].intensity=(.61+.035*Math.sin(t*2.1+i)+.001*(bins?.[i+4]||0))*(1-day*.51)
 }}
}
