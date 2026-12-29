import * as T from 'three'
import clouds from '../assets/clouds.png'
import {Reflector} from 'three/addons/objects/Reflector.js'
import {pi,tau,V,random,metal,glow,group,mesh,box,cyl,plane,ring,wire,bake,drawMap,gold,bronze,cream,opal,ink,beam,star,violet,shade,lantern,dome} from './kit.js'

function vault(scene,renderer){
 const tex=new T.TextureLoader().load(clouds)
 tex.colorSpace=T.SRGBColorSpace
 tex.wrapS=T.MirroredRepeatWrapping
 const sky=new T.ShaderMaterial({
  uniforms:{atlas:{value:tex},day:{value:1}},side:T.BackSide,depthWrite:false,
  vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`
  varying vec3 v;uniform sampler2D atlas;uniform float day;
  void main(){
   vec3 dir=normalize(v);
   float a=atan(dir.x,-dir.z);
   float h=asin(dir.y);
   float s=a/3.14159265+.5;
   float t=h/.962+.415;
   vec3 c=texture2D(atlas,vec2(s,t)).rgb;
   c=mix(c,vec3(.175,.178,.56),smoothstep(.88,1.32,t));
   c=mix(c,vec3(.79,.59,.65),smoothstep(.0,.42,-t));
   vec2 q=vec2(a,h)*277.;
   vec2 sp=fract(q)-.5;
   float star=step(.996,fract(sin(dot(floor(q),vec2(25.56,11.45)))*15323.45))*(1.-smoothstep(.0,.245,length(sp)));
   vec3 night=c*vec3(.049,.068,.197)+vec3(.003,.008,.034)+smoothstep(.2,.39,h)*star;
   gl_FragColor=vec4(mix(night,c*vec3(1.04,.97,1.13),day),1.);
  }`
 })
 const sphere=mesh(scene,new T.SphereGeometry(114,80,48),sky,0,2.25,0)
 sphere.renderOrder=-15
 const boxRoom=new T.Scene();boxRoom.background=new T.Color(0xd1b0c2)
 for(const [x,y,z,w,h,c,k] of [[0,-5,0,12,10,0x89769e,.46],[-4,3,-4,3.8,7,0xffdf92,3],[4,3,4,5,3,0xffc591,1.2],[0,3,3,10,.2,0xfff6ce,3],[0,5,0,7,7,0xa8a2ff,1.12],[3,0,-2,.7,5,0xfff4d2,3.4]]){
  const l=plane(boxRoom,glow(c,k),x,y,z,w,h);l.lookAt(0,0,0)
 }
 const pm=new T.PMREMGenerator(renderer)
 scene.environment=pm.fromScene(boxRoom,0,.05,24,{size:64}).texture
 scene.environmentIntensity=.56
 pm.dispose()
 const sun=new T.DirectionalLight(0xffe4b8,3.8)
 sun.position.set(-8,11,-7);sun.castShadow=true
 Object.assign(sun.shadow.camera,{left:-11,right:11,bottom:-11,top:11,near:.2,far:42})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.mapSize.set(2048,2048);sun.shadow.normalBias=.017;sun.shadow.bias=-.00015;sun.shadow.radius=3.1
 scene.add(sun)
 const fill=new T.DirectionalLight(0xd1bcff,1.03);fill.position.set(1,1,2);scene.add(fill)
 const ambient=new T.HemisphereLight(0xfff1e1,0xac7cd2,.51);scene.add(ambient)
 const heart=new T.PointLight(0xe490ff,6.4,5.3,2);heart.position.set(0,1.28,0);scene.add(heart)
 const moon=new T.Color(0x76bbff),daytime=new T.Color(0xffe4b8)
 const lamps=[-1,1].map(sign=>{
  const light=new T.PointLight(0xff9b60,0,6.1,2);light.position.set(sign*4.8,2.24,-1.5);scene.add(light);return light
 })
 return {tex,update(){
  const d=window.daylight?.()??1
  sky.uniforms.day.value=d
  scene.environmentIntensity=.09+.47*d
  sun.color.lerpColors(moon,daytime,d);sun.intensity=.92+2.88*d;fill.intensity=.23+.8*d
  ambient.intensity=.138+.372*d;heart.intensity=8.2-d*1.8
  lamps.forEach(l=>l.intensity=10.5*(1-d))
 }}
}

function compass(c,w){
 const mid=w/2,rnd=random(456)
 c.translate(mid,mid);c.scale(mid/10,mid/10)
 const stroke=(color,width)=>{c.lineWidth=width;c.strokeStyle=color;c.stroke()}
 const arc=(r,col,width,from=0,to=tau)=>{c.beginPath();c.arc(0,0,r,from,to);stroke(col,width)}
 const disc=(r,col)=>{c.beginPath();c.arc(0,0,r,0,tau);c.fillStyle=col;c.fill()}
 const path=(p,col,weight=0)=>{c.beginPath();p.forEach(([x,y])=>c.lineTo(x,y));c.closePath();if(weight)stroke(col,weight);else{c.fillStyle=col;c.fill()}}
 const copper='#aa7546',light='#e1bd76',dark='#573754'
 disc(10,'#695569');disc(8.03,'#d5beaa');disc(7.38,dark);disc(7.08,'#e0d0b9')
 disc(5.46,'#aa8a73');disc(5.39,'#e0cdb4');disc(3.99,'#cbb098')
 disc(3.87,'#54415a');disc(3.36,'#e6c994');disc(3.28,'#998081')
 disc(3.12,'#d2b49b');disc(2.93,'#e9d5c1');disc(1.88,dark)
 for(let i=0;i<32;i++){
  c.rotate(tau/32)
  c.fillStyle=i%2?'#6f4f6811':'#fff5d919'
  c.beginPath();c.moveTo(0,0);c.arc(0,0,8.1,0,tau/32);c.fill()
  path([[1.6,0],[8.12,0]],'#6d4c4d',.012)
  if(i%2===0){
   path([[1.5,0],[2.99,-.24],[5.63,0],[2.99,.24]],copper)
   path([[1.5,0],[2.99,-.207],[5.35,0],[2.99,.207]],light)
   path([[1.6,0],[2.98,.005],[5.33,0],[2.99,.198]],'#70525c')
   path([[5.56,0],[5.73,-.083],[5.92,0],[5.73,.083]],dark)
   for(const k of [-1,1]){
    c.beginPath();c.moveTo(4.16,k*.14)
    c.bezierCurveTo(6.06,k*.31,5.86,k*.91,7.08,k*1.398)
    stroke(copper,.017)
   }
  }
 }
 for(let r of [1.81,1.93,2.56,2.86,3.12,3.34,3.39,3.81,3.88,4.03,5.4,5.46,6.92,7.115,7.33,7.4,7.782,7.923]){
  arc(r,'#765049',.034);arc(r+.006,light,.016)
 }
 for(let i=0;i<256;i++){
  c.rotate(tau/256)
  path([[3.48,0],[i%4?3.54:3.69,0]],light,i%4?.013:.024)
  path([[7.14,0],[i%4?7.19:7.29,0]],light,.021)
  if(i%4===2)path([[3.54,0],[3.628,-.049],[3.72,0],[3.628,.049]],light)
 }
 // Mineral veins and tiny aggregate give material scale at foot level.
 for(let i=0;i<1900;i++){
  let x=rnd()*20-10,y=rnd()*20-10
  c.beginPath();c.moveTo(x,y)
  for(let j=0;j<8;j++){x+=rnd()*.083-.013;y+=rnd()*.066-.019;c.lineTo(x,y)}
  stroke(i%2?'#5a35451b':'#fffbf442',rnd()*.011)
 }
 const data=c.getImageData(0,0,w,w),px=data.data
 for(let j=0;j<px.length;j+=4){
  const n=(rnd()-.5)*13+(rnd()<.011?-20:0)
  for(let k=0;k<3;k++)px[j+k]+=n
 }
 c.putImageData(data,0,0)
}
function floor(scene){
 const mat=metal(0xffffff,.345,.25);mat.map=drawMap(3072,3072,compass);mat.map.anisotropy=8
 const p=mesh(scene,new T.CircleGeometry(10,160),mat,0,0,0,-pi/2);p.receiveShadow=true
 const shader={...Reflector.ReflectorShader,fragmentShader:`
  varying vec4 vUv;uniform sampler2D tDiffuse;
  void main(){
   vec2 q=vUv.xy/vUv.w;
   float n=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5;
   vec2 d=vec2(.003,.006)*(1.+n*1.6);
   vec3 c=texture2D(tDiffuse,q).rgb*2.+texture2D(tDiffuse,q+d).rgb+texture2D(tDiffuse,q-d).rgb;
   d.y*=-1.;c+=texture2D(tDiffuse,q+d).rgb+texture2D(tDiffuse,q-d).rgb;
   gl_FragColor=vec4(min(c/6.,vec3(1.55)),.173+n*.05);
  }`}
 const mirror=new Reflector(new T.CircleGeometry(8.09,96),{textureWidth:680,textureHeight:420,clipBias:.00012,multisample:0,shader})
 mirror.rotation.x=-pi/2;mirror.position.y=.003
 mirror.material.transparent=true;mirror.material.depthWrite=false;mirror.renderOrder=-5
 scene.add(mirror)
}
function colonnade(g){
 const jade=metal(0x316550,.48,.36)
 const earth=metal(0x453035,.91,.08)
 // The inner face of the raised bed, built as a ring to leave the floor clear.
 mesh(g,new T.RingGeometry(8.08,10,144),earth,0,.46,0,-pi/2)
 for(const [rad,y,h,d,m] of [[8.21,.22,.12,.15,cream],[8.16,.421,.02,.115,gold],[8.161,.49,0,.065,cream],[8.05,.334,0,.018,bronze],[8.06,.108,0,.018,gold],[9.79,.39,.33,.22,bronze],[9.73,.71,0,.061,cream],[9.76,5.6,.08,.11,cream],[9.69,5.53,0,.034,gold],[9.75,5.9,0,.084,gold]])dome(g,m,rad,y,h,d)
 for(let j=0;j<12;j++){
  const a=(j+.5)*tau/12, f=group(g,0,0,0,a)
  // Bundled mullions branch into a pointed window and meet the roof lantern.
  const x=9.48
  for(const [h,r,depth,m] of [[.78,.322,1.1,bronze],[1.01,.334,.54,cream],[1.302,.335,.075,gold],[1.394,.264,.088,gold],[1.525,.21,.09,bronze],[3.15,.148,3.45,cream],[4.77,.205,.2,bronze],[4.92,.22,.13,gold],[5.19,.19,.41,cream]])cyl(f,m,0,h,x,r,depth,0,12)
  for(let i of [-1,1]){
   cyl(f,gold,i*.132,3.11,x-.048,.052,3.41,0,10)
   for(const [width,m,h] of [[.122,cream,0],[.033,gold,-.124],[.023,gold,.18]]){
    wire(f,m,[[.12*i,3.13,x+h],[i*.24,3.89,x+h],[i*.79,4.764,x-.06+h],[i*1.76,5.179,x-.18+h],[i*2.559,5.57,9.20+h]],width)
   }
   wire(f,gold,[[0,4.05,9.53],[i*.24,4.81,9.49],[i*.97,5.29,9.44],[i*1.65,5.61,9.37]],.026)
  }
  cyl(f,gold,0,3.28,x-.158,.025,3.6,0,8)
  const rib=[[0,4.45,9.52],[0,5.86,9.64],[0,7.56,8.48],[0,9,6.28],[0,9.81,3.85],[0,10.21,1.21]]
  wire(f,cream,rib,.16);wire(f,gold,rib.map(([x,y,z])=>[x,y-.139,z-.047]),.048)
  for(const k of [-1,1])wire(f,gold,rib.map(([x,y,z])=>[x+k*.23,y+.01,z]),.027)
  const f2=group(f,0,0,0,pi/12)
  wire(f2,bronze,[[0,5.56,9.68],[0,7.56,8.47],[0,9.16,5.91],[0,9.96,3.24],[0,10.25,1.25]],.045)
  if(j%2===0){
   const h=4.54+.37*Math.cos(j*2.734)
   cyl(f,bronze,0,(h+7.9)/2,8.17,.013,7.9-h,0,8)
   lantern(f,0,h,8.17,.21)
   ring(f,gold,0,h,8.17,.297,.019,0,36)
   mesh(f,new T.OctahedronGeometry(.061),gold,0,h-.417,8.17).scale.y=1.79
  }
 }
 for(const r of [1.3,3.84,6.27,8.46])dome(g,bronze,r,r<2?10.21:r<4?9.84:r<7?9.01:7.57,0,.052)
 dome(g,gold,1.32,10.15,.072,.124)
 cyl(g,jade,0,10.26,0,1.22,.146)
 for(let j=0;j<3;j++){dome(g,j===1?beam:gold,.73+.186*j,9.88+.12*j,0,.03)}
}
function core(g){
 const dark=metal(0x3f3257,.227,.47)
 shade(g,0,0,4.8,4.8,.74)
 for(const [r,y,h,m] of [[1.566,.036,.071,bronze],[1.56,.083,.024,gold],[1.479,.123,.06,cream],[1.46,.16,.024,gold],[1.41,.19,.04,ink],[1.39,.235,.045,violet],[1.349,.32,.15,dark],[1.351,.39,.029,gold],[1.39,.44,.082,cream],[1.453,.492,.029,gold],[1.454,.527,.048,opal],[1.41,.563,.021,gold],[1.365,.576,.008,ink]])cyl(g,m,0,y,0,r,h,0,112)
 for(let j=0;j<72;j++){
  const f=group(g,0,0,0,j*tau/72)
  box(f,gold,0,.32,1.354,.031,.133,.023).rotation.z=.29
  box(f,j%3?gold:beam,0,.583,1.25,.016,.009,j%3?.061:.126)
  if(j%6===0){
   const el=mesh(f,new T.OctahedronGeometry(.104),gold,0,.318,1.37)
   el.scale.set(1.34,1.35,.55)
   mesh(f,new T.OctahedronGeometry(.05),star,0,.319,1.425).scale.set(1,1,.37)
  }
 }
 for(const r of [.598,.64,.997,1.148,1.18,1.34])dome(g,r===1.148?violet:gold,r,.578,0,.009)
}
export function pavilion(scene,renderer){
 const tex=vault(scene,renderer)
 floor(scene)
 const frame=group(scene);colonnade(frame);core(frame);bake(frame)
 frame.traverse(o=>{if(o.isMesh&&!o.material.transparent){o.castShadow=true;o.receiveShadow=true}})
 const a=group(scene)
 for(let i=0;i<3;i++){
  const h=group(a,0,.68,0,i*tau/3)
  mesh(h,new T.TorusGeometry(1.33,.018,8,48,1.61),gold,0,0,0,pi/2)
  mesh(h,new T.TorusGeometry(1.33,.009,8,20,.38),beam,0,0,0,pi/2)
  mesh(h,new T.OctahedronGeometry(.056),star,1.33,0,0)
 }
 bake(a)
 return {ready:()=>!!tex.tex.image,update(t){tex.update();a.rotation.y=-t*.19}}
}
