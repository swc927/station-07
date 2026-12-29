import * as T from 'three'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {pi,tau,random,metal,glow,group,mesh,box,cyl,plane,ring,wire,bake,drawMap,shade} from './kit.js'
import {city} from './city.js'
import {bays} from './bays.js'

const black=metal(0x090d16,.63,.26),iron=metal(0x263145,.39,.6),titanium=metal(0x5f7284,.3,.69),silver=metal(0xb9c6ce,.28,.8)
const red=glow(0xff123f,2.9),ice=glow(0x59eaff,2.16),tube=glow(0xd9f8ff,3.4),amber=metal(0xef9446,.43,.37)
const dim=glow(0xb32a44,.62),dark=metal(0x121824,.3,.46)
function lights(scene,renderer){
 const env=new T.Scene();env.background=new T.Color(0x8793b4)
 for(const [x,y,z,w,h,c,p] of [[0,-4,0,16,15,0x242332,.71],[-7,2,-6,5,7,0x70d6ff,2.8],[5,1,2,3,7,0xff3353,1.7],[0,4,0,7,6,0xdaeaff,2.2],[-4,1,4,1,5,0xf32059,1.75],[0,1,-7,5,.67,0xebfaff,3],[4,2,-5,3,6,0x77d6ff,2.4]]){
  const b=plane(env,glow(c,p),x,y,z,w,h);b.lookAt(0,0,0)
 }
 const pm=new T.PMREMGenerator(renderer)
 scene.environment=pm.fromScene(env,0,.05,26,{size:64}).texture;pm.dispose()
 const sun=new T.DirectionalLight(0xc9f2ff,2.2)
 sun.position.set(-11,5.2,-10);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-10.5,right:10.5,bottom:-7.8,top:7.8,near:.2,far:34})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(2048,2048)
 sun.shadow.normalBias=.014;sun.shadow.bias=-.00014;sun.shadow.radius=2.1
 const fill=new T.DirectionalLight(0xb6d8ff,1.2);fill.position.set(3,6,3)
 const bounce=new T.HemisphereLight(0xc3dbff,0x5f5161,.45)
 const heart=new T.PointLight(0x24dcff,9,6,2);heart.position.set(0,1.94,0)
 const edge=new T.PointLight(0xff0b41,11,7,2);edge.position.set(-3.4,2.18,4.54)
 const rack=new T.PointLight(0xe62944,7,6,2);rack.position.set(3.5,2.43,5.54)
 scene.add(sun,fill,bounce,heart,edge,rack)
 const night=new T.Color(0x91ceff),warm=new T.Color(0xffaa60),cool=new T.Color(0x87beff),day=new T.Color(0xffe8cd)
 return (t,d,env)=>{
  sun.color.lerpColors(night,warm,d);sun.intensity=1.47+4.82*d
  if(env===1)sun.color.setHex(0x70beff).lerp(day,d)
  if(env===2)sun.color.setHex(0xff9168).lerp(day,d)
  if(env===3)sun.color.setHex(0x988dff).lerp(day,d)
  fill.color.lerpColors(cool,day,d);fill.intensity=1.07+.32*d
  bounce.intensity=.44+.71*d;scene.environmentIntensity=.4+.28*d
  heart.intensity=9.4+1.12*Math.sin(t*2.04);edge.intensity=11.5-8*d;rack.intensity=7-4*d
  red.color.setHex(0xff093c).multiplyScalar(3.22-1.55*d)
  tube.color.setHex(0xcdf4ff).multiplyScalar(3.24-1.75*d)
 }
}
function deckMap(c,w){
 const rng=random(541),n=w/16
 c.fillStyle='#080d19';c.fillRect(0,0,w,w)
 for(let i=0;i<16;i++)for(let j=0;j<16;j++){
  c.save();c.translate(i*n,j*n)
  const v=32+Math.floor(rng()*9)
  c.beginPath()
  for(const [x,y] of [[2,14],[14,2],[n-14,2],[n-2,14],[n-2,n-14],[n-14,n-2],[14,n-2],[2,n-14]])c.lineTo(x,y)
  c.closePath()
  c.fillStyle='rgb('+v+','+(v+8)+','+(v+19)+')';c.fill()
  c.strokeStyle='#708090';c.lineWidth=1.4;c.stroke()
  if((i+j)%3===0){
   c.fillStyle='#0d1521';c.fillRect(51,9,90,7)
   c.fillStyle='#9ca4ad';c.fillRect(67,12,40,2)
   c.fillStyle='#758190';c.font='bold 8px monospace';c.fillText('RX / '+(i+16*j).toString().padStart(3,'0'),14,n-14)
  }
  for(let a of [13,n-13])for(let b of [13,n-13]){
   c.fillStyle='#0c1625';c.fillRect(a-3,b-3,6,6);c.fillStyle='#778299';c.fillRect(a-2,b-1,4,2)
  }
  for(let k=0;k<62;k++){
   c.fillStyle=rng()>.39?'#c7e5ff0c':'#00000014';c.fillRect(4+rng()*(n-30),rng()*n,24*rng(),1)
  }
  c.restore()
 }
 c.translate(w/2,w/2);c.scale(w/20,w/20)
 for(let rad of [2.03,2.12,3.153,5.52,5.68,7.67]){
  c.lineWidth=rad===2.12?.033:.014;c.strokeStyle=rad===2.12?'#b97855':'#728699'
  c.beginPath();c.arc(0,0,rad,0,tau);c.stroke()
 }
 for(let i=0;i<192;i++){
  c.rotate(tau/192)
  c.fillStyle=i%8?'#919fac':'#feb276'
  c.fillRect(2.16,-.012,i%8?.061:.156,.024)
  if(i%4===0){c.fillStyle='#a5b2bd';c.fillRect(5.57,-.165,.029,.33)}
  if(i%12===0){
   c.save();c.translate(0,5.35);c.font='bold 0.12px monospace';c.textAlign='center'
   c.fillStyle='#b6cad5';c.fillText('RLY  /  '+(i/12+1).toString().padStart(2,'0'),0,0);c.restore()
  }
 }
 for(let i=0;i<2200;i++){
  c.fillStyle=i%2?'#ffffff24':'#090d2138';c.fillRect(17*rng()-8.5,17*rng()-8.5,rng()*.083,.005)
 }
}
function floor(scene){
 const mat=metal(0xe2edff,.41,.35)
 mat.map=drawMap(3072,3072,deckMap);mat.map.anisotropy=8
 const p=mesh(scene,new T.CircleGeometry(10,160),mat,0,0,0,-pi/2);p.receiveShadow=true
 const shader={...Reflector.ReflectorShader,fragmentShader:`
  varying vec4 vUv;uniform sampler2D tDiffuse;
  void main(){
   vec2 uv=vUv.xy/vUv.w;
   float n=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5;
   vec3 c=texture2D(tDiffuse,uv).rgb;
   for(int i=1;i<=3;i++){
    vec2 offset=vec2(.0014,.004)*float(i)*(.8+n);
    c+=texture2D(tDiffuse,uv+offset).rgb+texture2D(tDiffuse,uv-offset).rgb;
   }
   gl_FragColor=vec4(min(c/7.,vec3(1.6)),.129+.054*n);
  }`}
 const mirror=new Reflector(new T.CircleGeometry(8.82,112),{textureWidth:800,textureHeight:480,clipBias:.00015,multisample:0,shader})
 mirror.rotation.x=-pi/2;mirror.position.y=.002
 mirror.material.transparent=true;mirror.material.depthWrite=false;mirror.renderOrder=-5
 scene.add(mirror)
 for(const x of [-3.87,3.87])shade(scene,x,-.73,4.2,3.23,.91)
 shade(scene,0,0,4.87,4.87,.94)
}
function framework(root){
 for(let j=-2;j<=2;j++){
  const g=group(root,0,0,0,j*pi/8)
  box(g,iron,0,6.43,8.74,3.53,2.87,.39)
  box(g,black,0,6.35,8.504,3.36,1.92,.144)
  for(let i=-7;i<=7;i++){
   box(g,iron,i*.208,6.35,8.414,.15,1.89,.095)
   if(i%3===0)box(g,dim,i*.208,6.35,8.36,.021,1.34,.018)
  }
  box(g,tube,0,5.4,8.403,2.87,.029,.041)
 }
 for(let j=-5;j<=5;j++){
  const g=group(root,0,0,0,j*pi/8)
  box(g,dark,0,.287,-8.75,3.5,.585,.359)
  box(g,iron,0,.346,-8.527,3.5,.414,.118)
  box(g,black,0,.326,-8.454,3.43,.163,.034)
  box(g,j%3?dim:red,0,.387,-8.426,3.12,.019,.018)
  box(g,titanium,0,.57,-8.602,3.48,.036,.336)
  box(g,red,0,.086,-8.543,3.409,.023,.037)
  box(g,iron,0,7.44,-8.763,3.5,.76,.391)
  box(g,black,0,7.105,-8.572,3.46,.17,.264)
  box(g,tube,0,7.027,-8.491,3.16,.018,.106)
  for(const x of [-.97,.97]){
   box(g,black,x,.653,-8.648,.203,.189,.14)
   box(g,titanium,x,.655,-8.557,.131,.122,.048)
   box(g,ice,x,.66,-8.531,.061,.017,.013)
  }
  for(let k=-6;k<=6;k++){
   box(g,k%4?iron:titanium,k*.234,.302,-8.426,.157,.025,.018)
   box(g,k%3?iron:black,k*.234,7.294,-8.515,.159,.226,.106)
  }
 }
 for(let j=-6;j<=5;j++){
  const g=group(root,0,0,0,(j+.5)*pi/8)
  box(g,black,0,3.85,-8.923,.134,7.8,.34)
  box(g,titanium,0,3.85,-8.732,.097,7.78,.081)
  box(g,iron,0,3.883,-8.68,.068,7.68,.055)
  box(g,dim,0,3.86,-8.642,.013,5.64,.013)
  for(const y of [1.09,6.64]){
   box(g,black,0,y,-8.786,.303,1.176,.419,.042)
   box(g,iron,0,y,-8.571,.248,1.095,.09,.031)
   box(g,black,0,y,-8.515,.106,.682,.036)
   box(g,red,0,y,-8.489,.034,.572,.022)
   for(const dy of [-.463,.463])for(const x of [-.067,.067])cyl(g,silver,x,y+dy,-8.512,.025,.054,pi/2,6)
  }
 }
}
function ceiling(g){
 cyl(g,dark,0,5.505,0,9.6,.21,0,96)
 for(const [r,y,d,m] of [[3.21,5.14,.19,black],[3.22,5,.032,red],[3.05,5.01,.034,tube],[2.771,5.12,.061,iron],[2.03,5.19,.093,black],[1.95,5.145,.031,ice],[.64,5.34,.039,titanium],[7.55,5.2,.172,iron],[7.443,5.074,.031,red],[8.25,5.16,.096,black]]){
  ring(g,m,0,y,0,r,d,pi/2,128)
 }
 for(let i=0;i<32;i++){
  const m=group(g,0,0,0,i*pi/16)
  box(m,iron,0,5.324,5.53,.24,.163,4.341)
  box(m,black,0,5.175,5.661,.194,.159,3.571)
  box(m,i%4?dim:tube,0,5.08,5.669,.035,.037,3.2)
  box(m,iron,0,5.28,2.43,.235,.149,.448)
  box(m,titanium,0,5.23,1.613,.052,.163,.444)
  if(i%2===0){
   box(m,black,0,-2.398,6.593,.127,.007,2.065)
   box(m,i%4?red:ice,0,-2.394,6.569,.029,.005,1.805)
  }
 }
}
function emitter(g){
 for(const [r,y,h,m] of [[1.59,.078,.155,black],[1.547,.151,.051,titanium],[1.48,.209,.12,dark],[1.375,.299,.095,black],[1.43,.38,.092,iron],[1.402,.43,.039,silver],[1.38,.472,.061,black],[1.348,.518,.044,iron],[1.028,.55,.028,titanium],[.982,.568,.034,black]]){
  cyl(g,m,0,y,0,r,h,0,112)
 }
 for(const [r,y,d,m] of [[1.549,.106,.023,red],[1.4,.298,.02,ice],[1.414,.453,.009,ice],[1.319,.538,.009,titanium],[1.184,.544,.007,dim],[.94,.585,.016,ice],[.85,.58,.006,tube],[1.71,.006,.01,red]]){
  ring(g,m,0,y,0,r,d,pi/2,112)
 }
 for(let i=0;i<48;i++){
  const p=group(g,0,0,0,i*pi/24)
  box(p,i%2?iron:titanium,0,.255,1.49,.131,.14,.107)
  box(p,i%4?black:red,0,.255,1.548,.088,.023,.009)
  cyl(p,silver,0,.541,1.272,.024,.013,0,6)
  box(p,i%4?dim:ice,0,.546,1.111,.097,.01,.027)
  box(p,i%6?black:amber,0,.081,1.586,.104,.112,.034)
  if(!(i%6)){
   box(p,iron,0,.321,1.502,.266,.383,.19,.024)
   box(p,black,0,.347,1.598,.191,.266,.024)
   for(let k=-2;k<3;k++)box(p,k===2?red:titanium,0,.341+.041*k,1.612,.131,.016,.014)
   for(let d of [-1,1])box(p,amber,d*.126,.505,1.511,.025,.014,.154)
  }
 }
}
export function chamber(scene,renderer,manual){
 const exterior=group(scene)
 const sky=city(exterior,manual),rear=bays(scene),shine=lights(scene,renderer)
 floor(scene)
 const g=group(scene);framework(g);emitter(g);bake(g)
 g.traverse(o=>{if(o.isMesh&&o.material.isMeshStandardMaterial){o.castShadow=true;o.receiveShadow=true}})
 const roof=group(scene);ceiling(roof);bake(roof);roof.position.y=2.4
 return {exterior,movie:sky.movie,ready:sky.ready,update(t,d,env,outside){
  shine(t,d,env===6||env===10||env===11?1:env===7?2:env);rear.update(t,d);sky.update(t,d,env,outside)
 }}
}
