import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import {pi,random,metal,glow,group,mesh,box,cyl,plane,ring,wire,bake,drawMap,label,shade,light} from './kit.js'

const dark=metal(0x181e28,.44),rim=metal(0x45505b,.29),matte=metal(0x12141c,.68,.13)
const rubber=metal(0x080a10,.7,.08),key=metal(0x242631,.39,.24),al=metal(0x788693,.25,.8)
const red=glow(0xff0817,3.2),dim=glow(0xd40c20,.6),cyan=glow(0x53e7ff,2.35),white=glow(0xc7ecff,1.4)
const rand=random(51)

function display(p,i,map){
 const k=i-1,a=-.425*k,x=.70*k,z=-1.165+Math.abs(k)*.151
 const g=group(p,x,.775,z,a), s=group(g,0,.486,0)
 s.rotation.x=-.075
 box(s,dark,0,0,-.024,.727,.47,.05,.014)
 box(s,rim,0,0,.0001,.726,.469,.008,.004)
 box(s,rubber,0,0,.002,.721,.464,.009,.004)
 box(s,matte,0,0,-.051,.448,.302,.038,.019)
 for(let j=0;j<23;j++)box(s,rubber,-.199+j*.018,.115,-.070,.009,.042,.003)
 for(const side of [-1,1]) {
  box(s,dim,.31*side,0,-.051,.003,.23,.002)
  box(s,red,.31*side,.132,-.051,.003,.016,.002)
 }
 box(s,i===1?cyan:red,.315,-.225,.008,.019,.002,.002)
 for(let j=0;j<3;j++)box(s,dim,j*.005-.005,-.225,.008,.002,.006,.002).rotation.z=-.24
 box(g,rim,0,.228,-.092,.065,.442,.056,.013)
 box(g,rubber,0,.245,-.061,.042,.392,.008,.003)
 box(g,dim,0,.123,-.056,.002,.148,.003)
 box(g,matte,0,.465,-.096,.133,.09,.1,.02)
 for(let j of [1,-1]){
  box(g,dark,.074*j,.016,-.026,.04,.026,.292,.009).rotation.y=.67*j
  box(g,al,.135*j,.011,.062,.048,.018,.029,.004).rotation.y=.67*j
  wire(g,rubber,[[.006*j,.36,-.106],[.04*j,.19,-.136],[.106*j,.014,-.09],[.22*j,.008,-.082],[.29*j,.01,-.269]])
 }
 shade(g,0,.002,-.008,.64,.38)
 map.anisotropy=4
 const screen=plane(s,new T.MeshBasicMaterial({map,color:new T.Color(1.51,1.41,1.45)}),0,.003,.0071,.699,.437)
 return screen
}
function deck(p){
 const g=group(p,0,.775,-.61)
 box(g,rubber,0,.004,0,.627,.008,.231,.004)
 box(g,rim,0,.012,0,.624,.012,.228,.005)
 box(g,red,0,.017,0,.619,.005,.223,.002)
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
    box(g,edge?dim:red,u,.024,v,w0-.002,.007,.038,.002)
    box(g,edge?matte:key,u,.031,v,w0-.003,.014,.035,.004)
    c.fillStyle=edge?'#ff3243':'#ff896f';c.font='700 34px Menlo'
    c.fillText(keys[j],(u/.6+.5)*w,(v/.22+.5)*h,92);x+=w0
   }
  }
 })
 const glyphs=new T.MeshBasicMaterial({map:digits,transparent:true,depthWrite:false,color:new T.Color(2,1.45,1.4)})
 plane(g,glyphs,0,.0382,0,.6,.22,-pi/2)
 shade(g,0,.001,0,.91,.37)
 const mouse=group(p,.43,.777,-.60,.14)
 box(mouse,rubber,0,.001,0,.197,.002,.26)
 mesh(mouse,new T.SphereGeometry(1,24,16),dark,0,.003,0).scale.set(.046,.044,.076)
 box(mouse,red,0,.044,-.013,.004,.003,.03)
 ring(mouse,dim,0,.011,0,.046,.0012).scale.y=1.59
 wire(mouse,rubber,[[0,.013,-.069],[.039,.009,-.18],[.11,.009,-.27],[.056,.009,-.33],[.013,.007,-.51]],.004)
}
function emitter(p,x,z){
 const g=group(p,x,.775,z)
 shade(g,0,.001,0,.92,.92)
 for(const [r,y,h,m] of [[.289,.012,.024,matte],[.284,.026,.006,cyan],[.289,.037,.018,rim],[.28,.05,.012,dark],[.245,.06,.006,rubber],[.177,.066,.008,rim],[.161,.072,.006,dark],[.085,.076,.005,cyan]])cyl(g,m,0,y,0,r,h,0,80)
 for(const r of [.24,.232,.165,.095,.07])ring(g,r===.232?rim:cyan,0,.077,0,r,.0018)
 for(let j=0;j<72;j++){
  const h=group(g,0,0,0,pi*j/36)
  if(j%6===0)box(h,cyan,0,.061,.261,.018,.003,.006)
  box(h,j%6===0?white:rim,0,.065,.204,.004,.002,.025)
  if(j%2===0)box(h,rubber,0,.039,.289,.024,.009,.002)
 }
}
function interfaceUnit(p,x,z,yaw){
 const g=group(p,x,.779,z,yaw)
 shade(g,0,0,0,.84,.6)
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
function deskMirror(scene){
 const shader={...Reflector.ReflectorShader,fragmentShader:`
 uniform sampler2D tDiffuse; varying vec4 vUv;
 float grain(vec2 p){return fract(52.982*fract(dot(p,vec2(.06711,.005837))));}
 void main(){
 vec2 uv=vUv.xy/vUv.w;
 float n=grain(gl_FragCoord.xy)-.5;
 vec2 d=vec2(.0019,.0036)*(1.+n*.8);
 vec3 c=texture2D(tDiffuse,uv).rgb*2.;
 c+=texture2D(tDiffuse,uv+d).rgb+texture2D(tDiffuse,uv-d).rgb;
 d.y*=-1.;
 c+=texture2D(tDiffuse,uv+d).rgb+texture2D(tDiffuse,uv-d).rgb;
 gl_FragColor=vec4(c*.045*(1.+n*.45)+vec3(.011,.015,.022)*(1.+n*.42),1.);
 }`}
 const r=new Reflector(new T.PlaneGeometry(3.724,1.262),{textureWidth:768,textureHeight:448,clipBias:.0004,multisample:0,shader})
 r.rotation.x=-pi/2;r.position.set(0,.775,-1.023)
 scene.add(r);return r
}
export const projector=[1.363,.86,-.888]
export function createDesk(scene,textures){
 const base=group(scene)
 box(base,dark,0,.713,-1.023,3.75,.122,1.285,.027)
 box(base,rim,0,.758,-1.023,3.747,.03,1.28,.012)
 box(base,rubber,0,.711,-1.023,3.755,.022,1.289,.008)
 box(base,dim,0,.712,-1.023,3.757,.006,1.291)
 for(const j of [-1,1]){
  const g=group(base,j*1.43,0,-1.01)
  box(g,dark,0,.33,0,.293,.65,1.03,.04)
  box(g,rim,0,.075,0,.34,.147,1.08,.025)
  box(g,matte,0,.36,.509,.229,.52,.046,.021)
  box(g,red,0,.41,.535,.005,.335,.004)
  for(let i=0;i<6;i++)box(g,rubber,0,.19+i*.014,.535,.146,.007,.006)
  for(let i=0;i<13;i++)box(g,rubber,j*.148,.359,-.38+i*.059,.009,.372,.024)
  shade(g,0,.01,0,1,1.9)
  for(let i=0;i<6;i++)box(base,i<2?red:dim,j*(1.66+i*.024),.737,-.379,.016,.006,.002)
 }
 deck(base)
 emitter(base,projector[0],projector[2])
 interfaceUnit(base,-1.02,-.67,.19)
 // Braided cables in the signal trough
 for(let i=0;i<9;i++){
  const side=i%2===0?-1:1
  wire(base,i===1?rim:rubber,[[side*.63,.788,-1.38],[side*(1.1+rand()*.14),.785,-1.28],[side*(1.23+rand()*.18),.791,-1.42],[side*1.54,.785,-1.23-rand()*.12],[side*1.56,.786,-1.08]],.006)
 }
 for(let i=0;i<3;i++){
  const g=group(base,-1.474,.777,-1.27+i*.121)
  box(g,matte,0,.063,0,.47,.121,.114,.01)
  box(g,rim,0,.121,0,.451,.006,.105)
  for(let j=0;j<13;j++)box(g,j%6===0?cyan:dim,-.193+j*.03,.126,0,.02,.004,.006)
 }
 bake(base)
 const boards=group(scene),screens=textures.map((t,i)=>display(boards,i,t))
 screens.forEach(o=>scene.attach(o));bake(boards)
 const mirror=deskMirror(scene)
 const power=light(scene,0xff0a1e,.19,0,.88,-.6,.83)
 light(scene,0xff2838,.37,0,1.23,-.84,1.38)
 light(scene,0x37deff,.36,projector[0],1.05,projector[2],1.65)
 return {screens,mirror,update(t,b){power.intensity=.145+.03*Math.sin(t*3.3)+b[1]*.00042}}
}
