import * as T from 'three'
import {pi,random,metal,glow,group,mesh,box,cyl,plane,ring,wire,bake,drawMap,label,shade,light} from './kit.js'
import skyline from '../assets/skyline.png'
import sunrise from '../assets/dawn.png'

const charcoal=metal(0x141b25,.45),panel=metal(0x324051,.39),trim=metal(0x606e7e,.28)
const black=metal(0x06090f,.66,.1),silver=metal(0xa2afba,.32),baffle=metal(0x0e111b,.7)
const red=glow(0xff0716,3.45),soft=glow(0xf61429,.73),ice=glow(0xbbebff,2.98),blue=glow(0x46c8ed,.65)
const rnd=random(246)
function city(scene){
 const tex=new T.TextureLoader().load(skyline)
 tex.colorSpace=T.SRGBColorSpace;tex.wrapS=T.MirroredRepeatWrapping;tex.anisotropy=2
 const morning=new T.TextureLoader().load(sunrise)
 morning.colorSpace=T.SRGBColorSpace;morning.wrapS=T.MirroredRepeatWrapping
 const u={day:{value:0},morning:{value:morning},sky:{value:tex},time:{value:0},defocus:{value:1}}
 // Reproject the distant panorama onto bearings. Rain lives in the nearer window planes.
 const sky=new T.ShaderMaterial({uniforms:u,side:T.BackSide,depthWrite:false,
 vertexShader:`varying vec3 w;
 void main(){w=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
 uniform sampler2D sky,morning;uniform float time,defocus,day;varying vec3 w;
 void main(){
 vec3 d=normalize(w);
 float b=atan(d.x,-d.z);
 if(b>1.92)b-=6.283185;
 float e=d.y/length(d.xz);
 vec2 uv=vec2(.5+(b+.71)/3.58,.47+e*.81);
 float fog=smoothstep(.39,.78,abs(e));
 vec3 c=textureLod(sky,uv,.23+defocus*2.28).rgb;
 float flare=smoothstep(.18,.6,c.r-c.g)*(.66+.35*sin(time*1.66+w.x*.9+w.z));
 c*=vec3(1.1,1.,1.14);c+=vec3(1.47,.021,.01)*flare;
 c=mix(c,vec3(.013,.025,.039),fog);
 vec3 sun=textureLod(morning,vec2(uv.x,.52+e*1.08),.12+defocus*1.86).rgb;
 sun=mix(sun,vec3(.44,.6,.85),smoothstep(.36,.61,e));
 gl_FragColor=vec4(mix(c*.84+vec3(.009,.014,.024),sun*1.3,day),1.);
 }`})
 const sphere=mesh(scene,new T.SphereGeometry(42,72,36),sky,0,1.4,0)
 sphere.renderOrder=-10
 // Exterior falling rain and slow water trails, scaled to the physical pane size.
 const glass=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,
 vertexShader:`varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform float time,defocus,day;varying vec2 v;
 float rand(vec2 p){vec3 a=fract(p.xyx*vec3(.1131,.167,.093));a+=dot(a,a.zxy+33.33);return fract((a.x+a.y)*a.z);}
 float curtain(vec2 p,float phase){
  p.x=p.x*54.+p.y*3.;p.y=p.y*1.9;
  float n=rand(vec2(floor(p.x),phase));
  p.y+=time*(2.4+n*2.2)+n*10.;vec2 i=floor(p),q=fract(p);
  return step(.58,rand(i))*(1.-smoothstep(0.,.10,abs(q.x-.5)))*(1.-smoothstep(0.,.43,abs(q.y-.5)))*n;
 }
 void main(){
  vec2 p=v*vec2(15.,3.);
  float n=rand(vec2(floor(p.x),12.));
  p.y+=n*21.+time*(.05+pow(n,3.)*.54);
  p.x+=.072*sin(p.y*4.+n*12.);
  float k=rand(floor(p));
  vec2 a=fract(p)-vec2(.28+k*.43,.27);
  float drop=length(a*vec2(.86,3.35));
  float beads=(1.-smoothstep(.042,.062,drop))*(.36+smoothstep(.014,.057,drop));
  float trail=(1.-smoothstep(.0,.017,abs(a.x)))*smoothstep(.0,.04,a.y)*(1.-smoothstep(.0,.61,a.y));
  float alpha=(beads+.38*trail)*smoothstep(.3,.93,k)*.37+.19*curtain(v,0.)+.1*curtain(v*1.52,2.);
  gl_FragColor=vec4(.4,.68,.89,alpha*(1.-defocus*.59)*(1.-day*.95));
 }`})
 plane(scene,glass,0,1.78,-3.48,8.4,3.56)
 plane(scene,glass,-4.175,1.78,0,7,3.56,0,pi/2)
 return u
}
function windowFrame(p,w){
 box(p,charcoal,0,.19,0,w,.38,.225)
 box(p,trim,0,.382,0,w,.022,.23)
 box(p,black,0,.262,.114,w,.06,.008)
 box(p,soft,0,.262,.12,w,.007,.004)
 box(p,panel,0,3.30,0,w,.4,.21)
 box(p,black,0,3.107,.075,w,.066,.248)
 box(p,ice,0,3.075,.16,w,.009,.047)
 for(let i=-2;i<=2;i++){
  const x=i*w/4
  box(p,charcoal,x,1.7,0,.061,3.4,.13)
  box(p,trim,x,1.7,.067,.011,3.4,.012)
  for(let y of [.45,2.95]){
   box(p,panel,x,y,.061,.11,.42,.125,.018)
   box(p,black,x,y,.121,.06,.25,.02)
   box(p,red,x,y,.134,.01,.166,.002)
  }
 }
}
function rack(g,index){
 box(g,black,0,1.572,0,.952,3.14,.62)
 box(g,charcoal,0,1.582,.298,.874,2.98,.07,.027)
 for(let i of [-1,1]){
  box(g,trim,i*.447,1.58,.317,.043,3,.096)
  box(g,baffle,i*.447,1.58,.375,.027,2.74,.024)
  box(g,i===1?soft:blue,i*.447,2.595,.39,.007,.49,.004)
 }
 // Equipment blades, indicator clusters and cooling fans.
 for(let j=0;j<14;j++){
  const y=.24+j*.155
  if(j===4||j===5||j===6)continue
  box(g,panel,0,y,.34,.805,.141,.084)
  box(g,baffle,0,y,.383,.715,.116,.007)
  for(let i=0;i<17;i++)box(g,black,i*.026-.291,y,.39,.012,.081,.014)
  for(let i=0;i<5;i++)box(g,rnd()>.67?red:rnd()>.53?blue:soft,.171+i*.033,y+.022,.388,.021,.012,.005)
  box(g,trim,.238,y-.02,.394,.14,.021,.029)
  box(g,j%4===0?red:soft,-.346,y,.39,.007,.091,.003)
 }
 for(const j of [-1,1]){
  const x=j*.197,y=1.016
  cyl(g,black,x,y,.37,.184,.054,pi/2)
  ring(g,trim,x,y,.398,.175,.008,0,40)
  ring(g,index%2?soft:blue,x,y,.404,.145,.004,0,40)
  for(let k=0;k<10;k++){
   const a=pi*k/5
   box(g,panel,x+Math.sin(a)*.085,y+Math.cos(a)*.085,.401,.061,.106,.01).rotation.z=-a+.42
  }
  cyl(g,black,x,y,.412,.053,.026,pi/2)
  for(let k=0;k<8;k++)box(g,charcoal,x,y+.033*(k-3.5),.429,.301,.007,.008)
 }
 box(g,baffle,0,2.64,.34,.811,.502,.12)
 label(g,'R  /  0'+(index+1),-.005,2.668,.406,.436,.149,'#a2bac5')
 box(g,red,0,2.471,.41,.696,.009,.006)
 shade(g,0,.012,.23,1.6,1.51)
}
function door(g){
 box(g,black,0,1.52,0,2.61,3.04,.23)
 for(const k of [-1,1]){
  box(g,panel,.493*k,1.378,.144,.978,2.755,.144,.031)
  box(g,charcoal,.493*k,1.341,.217,.896,2.525,.037,.013)
  box(g,trim,1.092*k,1.455,.21,.195,2.91,.203,.033)
  box(g,black,1.092*k,1.452,.307,.136,2.815,.05)
  box(g,red,1.092*k,1.765,.338,.031,1.835,.01)
  box(g,ice,1.092*k,.605,.338,.031,.27,.01)
  for(let j=0;j<23;j++)box(g,black,.477*k,.248+j*.013,.238,.64,.006,.012)
  box(g,black,.493*k,1.739,.24,.836,.343,.05,.015)
  for(let i=0;i<6;i++)box(g,trim,.49*k,1.626+i*.045,.267,.796,.008,.004)
 }
 box(g,ice,0,2.886,.238,1.863,.032,.047)
 label(g,'07',-.47,1.18,.24,.88,.596,'#a4b9ca')
 label(g,'STATION',-.47,.84,.241,.42,.078,'#83919e')
 box(g,black,.256,1.192,.25,.251,.357,.054,.015)
 box(g,blue,.256,1.237,.279,.186,.158,.004)
 box(g,red,.256,1.09,.279,.106,.01,.003)
}
export function createRoom(scene,renderer){
 const sky=city(scene),g=group(scene)
 windowFrame(group(g,0,0,-3.5),8.4)
 windowFrame(group(g,-4.2,0,0,pi/2),7)
 const floor=metal(0x212932,.38,.6)
 box(g,black,0,-.049,0,8.6,.071,7.2)
 for(let j=0;j<10;j++)for(let i=0;i<8;i++){
  const x=(j-4.5)*.84,z=(i-3.5)*.875
  box(g,floor,x,-.02,z,.833,.04,.87)
  for(let k=0;k<2;k++)box(g,charcoal,x-.365+k*.73,.0004,z+.375,.04,.001,.008)
 }
 for(let k of [-1,1]){
  for(const a of [1.94,2.015]){
   box(g,black,0,.001,k*a,5.51,.003,.037)
   box(g,a===1.94?soft:trim,0,.004,k*a,5.38,.003,.009)
  }
  for(let j=0;j<16;j++){
   box(g,j%4?trim:ice,k*2.76,.003,-1.86+j*.248,.018,.003,.178)
  }
 }
 shade(g,0,.007,-.921,5.7,3.3);shade(g,0,.008,0,1.44,1.39)
 box(g,charcoal,0,1.78,3.57,8.54,3.56,.145)
 box(g,charcoal,4.27,1.78,0,.143,3.56,7.1)
 const rear=group(g,0,0,3.5,pi)
 door(rear)
 for(let j=0;j<4;j++)rack(group(rear,(j%2?1:-1)*(1.92+Math.floor(j/2)*1.055),0,-.04),j)
 const side=group(g,4.18,0,0,-pi/2)
 for(let j=0;j<5;j++)rack(group(side,(j-2)*1.04,0,-.04),j+4)
 for(let k of [1,-1]){
  for(let j=0;j<3;j++){
   const x=3.796*k+j*.082
   cyl(rear,j===1?trim:panel,x,1.69,.12,.042,3.4,0,16)
   for(let i=0;i<5;i++)cyl(rear,i%2?black:soft,x,.2+i*.669,.12,.051,.084,0,16)
  }
  box(g,black,0,3.31,k*2.36,8.4,.38,.28)
  for(let j=-2;j<=2;j++)box(g,ice,j*1.535,3.113,k*2.36,1.37,.015,.046)
 }
 box(g,black,0,3.55,0,8.55,.1,7.4)
 for(let j=-5;j<=5;j++){
  box(g,charcoal,j*.762,3.449,0,.746,.124,7)
  box(g,panel,j*.762,3.367,0,.095,.049,6.97)
  for(let k of [1,-1])box(g,trim,j*.762+k*.097,3.369,0,.021,.046,6.97)
 }
 for(let x of [-2.78,2.78]){
  box(g,panel,x,3.189,0,.373,.223,6.92)
  box(g,black,x,3.063,0,.309,.076,6.92)
  box(g,red,x,3.02,0,.076,.012,6.77)
 }
 for(let [r,y,w,m] of [[1.689,3.215,.151,charcoal],[1.69,3.201,.172,trim],[1.69,3.13,.124,black],[1.722,3.103,.015,red],[1.634,3.103,.032,ice],[1.46,3.222,.045,panel],[1.4,3.195,.009,blue]]){
  cyl(g,m,0,y,-.43,r,w,0,96).scale.y=1
 }
 ring(g,ice,0,3.042,-.43,1.53,.02,pi/2,100)
 ring(g,red,0,3.059,-.43,1.659,.012,pi/2,100)
 cyl(g,black,0,3.077,-.43,1.483,.089,0,96)
 for(let i=0;i<48;i++){
  let part=group(g,0,0,-.43,i*pi/24)
  box(part,i%4?panel:trim,0,3.022,1.312,.031,.028,.24)
 }
 bake(g)
 const fill=new T.HemisphereLight(0xdeeeff,0x514257,.62);scene.add(fill)
 const key=new T.DirectionalLight(0xb8ddff,2.08);key.position.set(-3,4,-2);scene.add(key)
 const rim=new T.DirectionalLight(0xc5dcff,1.29);rim.position.set(2,3,1);scene.add(rim)
 light(scene,0x9dd9ff,4.15,-.94,2.45,.13,4.25)
 light(scene,0xff0a23,1.14,-.87,1.39,-.53,2.54)
 light(scene,0xff1226,1.75,2.49,1.25,2.12,3.25)
 light(scene,0xff0011,1.03,-2.36,.49,2.19,2.92)
 light(scene,0xff0a1e,1.53,.02,.29,-1.03,3)
 const cool=new T.Color(0xb8ddff),sunny=new T.Color(0xffb472)
 return {update(t,blur){
  const d=window.daylight?.()??0
  sky.day.value=d;sky.time.value=t;sky.defocus.value=blur
  key.color.lerpColors(cool,sunny,d);key.intensity=2.08+3.7*d
  fill.intensity=.62+d*.92
 }}
}
