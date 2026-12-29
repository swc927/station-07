import * as T from 'three'
import {mesh} from './kit.js'
import blue from '../assets/blue-marble.jpg'
import black from '../assets/black-marble.jpg'
import clouds from '../assets/cloud-atlas.jpg'
import vapor from '../assets/weather.jpg'
import galaxy from '../assets/galaxy.jpg'
import cliffs from '../assets/carina.jpg'

// Sky directions are at infinity. The observer can rotate without translating the stars.
export function universe(parent){
 const maps=[blue,black,clouds,galaxy,cliffs,vapor].map((src,i)=>{
  // Keep the big Earth maps within the texture budget of compact displays.
  const map=new T.TextureLoader().load(src,t=>{
   const img=t.image,max=innerWidth<960||navigator.deviceMemory<=4?3072:8192
   if(img.width<=max)return
   const canvas=document.createElement('canvas')
   canvas.width=max;canvas.height=Math.round(img.height*max/img.width)
   canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height)
   t.image=canvas;t.needsUpdate=true
  })
  if(i!==5)map.colorSpace=T.SRGBColorSpace
  if(i!==4)map.wrapS=T.RepeatWrapping
  map.anisotropy=4
  return map
 })
 const u={time:{value:0},day:{value:0},destination:{value:1}}
 ;['terrain','night','cloud','stars','carina','moisture'].forEach((name,i)=>u[name]={value:maps[i]})
 const sky=new T.ShaderMaterial({uniforms:u,side:T.BackSide,depthWrite:false,
 vertexShader:`varying vec3 ray;void main(){
   ray=position;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position+cameraPosition,1.);
 }`,
 fragmentShader:`
 varying vec3 ray;
 uniform sampler2D terrain,night,cloud,stars,carina,moisture;
 uniform float time,day,destination;
 const float pi=3.14159265;
 vec2 angles(vec3 n){return vec2(atan(n.x,n.z)/(2.*pi),asin(clamp(n.y,-1.,1.))/pi)+.5;}
 mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
 vec3 galaxy(vec3 d){
  d.xy=turn(-.34)*d.xy;
  vec2 uv=angles(vec3(d.x,d.y,-d.z));uv.x-=.021+time*.00018;
  vec3 c=texture2D(stars,uv,-.8).rgb;
  return c*vec3(1.27,1.5,2.24)+vec3(.0018,.003,.009);
 }
 vec3 nebula(vec3 d,vec3 bg){
  float a=atan(d.x,-d.z)-.135-.028*sin(time*.024);
  float h=asin(d.y);
  vec2 uv=vec2(.5+a*.464,.51+h*.809);
  vec2 edge=smoothstep(vec2(.36),vec2(.5),abs(uv-.5));
  vec3 data=texture2D(carina,uv,-.38).rgb;
  return mix(data*.96,bg,max(edge.x,edge.y));
 }
 vec3 orbit(vec3 d,vec3 bg){
  // Intersect a ray with a unit sphere, in Earth radii. The limb cuts diagonally across the glass.
  vec3 center=normalize(vec3(-.235,-.761,-.659))*1.212;
  float b=dot(d,center);
  float r2=dot(center,center)-b*b;
  float altitude=sqrt(max(0.,r2))-1.;
  float edgeWidth=max(fwidth(altitude),.00005);
  if(b<0.)return bg;
  vec3 n=normalize((b-sqrt(max(0.,1.-r2)))*d-center);
  vec3 earth=n;
  earth.yz=turn(.861)*earth.yz;
  vec2 uv=angles(earth);uv.x+=.249+time*.00065;
  vec3 land=texture2D(terrain,uv,-.35).rgb;
  vec3 dark=texture2D(night,uv,-.55).rgb;
  // Estimate cloud opacity from the blue and green channels of the NASA cloud composite.
  vec3 atlas=texture2D(cloud,uv+vec2(time*.000048,0.),-.53).rgb;
  float clouds=clamp((min(atlas.g,atlas.b)-.06)*1.39,0.,1.);
  float detail=texture2D(cloud,uv*vec2(5.,3.)+vec2(.24,.1)).g;
  float humidity=texture2D(moisture,uv+vec2(time*.00011,0.)).r;
  float wisps=texture2D(moisture,uv*vec2(13.,6.)).r;
  clouds=clamp(clouds*(.28+.46*humidity+.21*detail+.12*wisps)+.46*humidity,0.,1.);
  vec3 sun=normalize(mix(vec3(-.667,-.107,-.79),vec3(-.49,.73,-.44),day));
  float ndl=dot(n,sun);
  float daylight=smoothstep(-.14,.135,ndl);
  float ocean=smoothstep(.002,.036,land.b-land.r);
  float glint=pow(max(0.,dot(reflect(d,n),sun)),130.)*ocean;
  float fresnel=pow(1.-clamp(dot(n,-d),0.,1.),3.);
  vec3 lit=mix(land*1.78+vec3(.19,.24,.32)*glint,vec3(.91,.93,.98),pow(clouds,1.2));
  lit*=vec3(1.21,1.11,1.02)*(.125+1.16*max(ndl,0.));
  lit+=vec3(.015,.085,.22)*(.28+fresnel*2.);
  float lamp=max(0.,dark.r-dark.b*.23);
  vec3 shaded=dark*vec3(.36,.54,.87)+vec3(.001,.004,.014)+clouds*vec3(.026,.049,.097);
  shaded+=lamp*vec3(4.1,1.94,.54)*(1.-.62*clouds);
  vec3 body=mix(shaded,lit,daylight);
  vec3 rim=mix(vec3(.06,.30,1.1),vec3(.36,.86,1.56),daylight);
  body+=rim*fresnel*(.21+.36*daylight);
  vec3 col=mix(body,bg,smoothstep(-edgeWidth,edgeWidth,altitude));
  float exposure=.46+.59*daylight;
  col+=rim*(exp(-abs(altitude)*195.)*.86+exp(-abs(altitude)*54.)*.22)*exposure;
  // A thin auroral curtain above the nightside arc, independent of the cloud layer.
  float x=atan(d.x,-d.z),f=.021+.008*sin(x*9.+time*.15)+.003*cos(x*29.-time*.31);
  float curtain=exp(-abs(altitude-f)*102.)*smoothstep(.01,.28,x)*smoothstep(-1.1,-.69,-x);
  col+=vec3(.009,.39,.214)*curtain*(1.-daylight)*(.78+.115*sin(x*492.+time*.12));
  return col;
 }
 void main(){
  vec3 d=normalize(ray),bg=galaxy(d);
  vec3 c=destination<1.5?orbit(d,bg*.37):destination<2.5?nebula(d,bg):bg;
  gl_FragColor=vec4(c,1.);
 }`})
 const ball=mesh(parent,new T.SphereGeometry(490,92,52),sky,0,0,0)
 ball.renderOrder=-16;ball.frustumCulled=false
 return {ready:()=>maps.every(m=>m.image),update(t,day,env){
  ball.visible=env!==0;u.time.value=t;u.day.value=day;u.destination.value=env
 }}
}
