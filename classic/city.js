import * as T from 'three'
import night from '../assets/towers.png'
import morning from '../assets/dawn.png'
import outer from '../assets/skyline.png'
import {pi,tau,random,mesh,group,plane,box,cyl,glow,metal,bake} from '../neon/kit.js'

// Project distant skyline in bearing space. Independent geometry supplies window rain and nearby traffic.
export function city(scene){
 const tex=[night,morning,outer].map(url=>{
  const t=new T.TextureLoader().load(url)
  t.wrapS=T.MirroredRepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
 })
 const u={sides:{value:tex[2]},night:{value:tex[0]},dawn:{value:tex[1]},time:{value:0},day:{value:0}}
 const sky=new T.ShaderMaterial({uniforms:u,side:T.BackSide,depthWrite:false,
 vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
 varying vec3 v;uniform sampler2D night,dawn,sides;uniform float time,day;
 void main(){
  vec3 d=normalize(v);
  float a=atan(d.x,-d.z)-.105;
  float h=atan(d.y,length(d.xz));
  float x=clamp(a,-1.04,1.04)/2.08;
  if(abs(a)>1.04)x+=sign(a)*(abs(a)-1.04)/3.85;
  vec2 st=vec2(.5+x,.532+h*1.31);
  float lod=.96+smoothstep(.68,1.6,abs(a))*.65;
  vec3 n=textureLod(night,st,lod).rgb;
  vec3 m=textureLod(dawn,st,lod).rgb;
  // Fade to a second district before the signs would repeat in the side windows.
  float side=smoothstep(1.07,1.39,abs(a));
  vec3 farCity=textureLod(sides,vec2(.5+a*.166,.475+h),.82).rgb;
  n=mix(n,farCity*vec3(.95,.84,1.15),side);
  vec3 dayCity=textureLod(dawn,vec2(.5+a*.081,.484+h*.89),.95).rgb;
  m=mix(m,dayCity,side);
  float neon=smoothstep(.23,.7,n.r-n.g)*(.72+.22*sin(time*2.15+a*23.));
  n=n*vec3(.54,.56,.68)+vec3(.92,.01,.15)*neon;
  vec3 c=mix(n,m*1.31,day);
  vec3 top=mix(vec3(.017,.021,.09),vec3(.24,.53,.95),day);
  vec3 canyon=mix(vec3(.004,.009,.036),vec3(.19,.22,.32),day);
  c=mix(c,top,smoothstep(.89,1.21,st.y));
  c=mix(c,canyon,1.-smoothstep(-.28,.1,st.y));
  gl_FragColor=vec4(c,1.);
 }`})
 const sphere=mesh(scene,new T.SphereGeometry(86,100,48),sky,0,1.43,0);sphere.renderOrder=-15
 const glass=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:u,
 vertexShader:`varying vec2 v;void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`uniform float time,day;varying vec2 v;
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
  gl_FragColor=vec4(.4,.68,.89,alpha*(.74-day*.68));
 }`})
 for(let j=-5;j<=5;j++){
  const g=group(scene,0,0,0,j*pi/8)
  plane(g,glass,0,2.63,-8.715,3.48,4.48)
 }
 const fleet=[]
 const rng=random(821)
 const hull=metal(0x354054,.4,.57),dark=metal(0x121523,.33,.43),tail=glow(0xff0f36,4),lamp=glow(0xb3f6ff,5)
 for(let k=0;k<4;k++){
  const lane=group(scene,0,0,0,(k%2?1:-1)*(.2+k*.36))
  const cars=group(lane)
  for(let j=0;j<18;j++){
   const g=group(cars,j*14+(j%3)*1.1,rng()*.28,-rng()*.52)
   box(g,hull,0,0,0,1.63,.24,.52,.09)
   box(g,dark,.09,.148,0,.96,.161,.42,.075)
   for(let m of [-1,1]){
    box(g,tail,-.8,0,m*.172,.09,.08,.108)
    box(g,lamp,.782,.014,m*.185,.109,.047,.11)
    box(g,dark,-.306,-.038,m*.263,.73,.136,.113,.044)
   }
   box(g,tail,-.913,-.014,0,.23,.014,.42)
  }
  bake(cars);fleet.push(cars)
 }
 return {ready:()=>tex.every(t=>t.image),update(t,day){
  u.time.value=t;u.day.value=day
  fleet.forEach((o,k)=>{
   o.position.set((t*(3.5+k*.7)+12*k)%42-147,[5.64,1.31,8.35,-2.13][k],-26-k*3.5)
   // The six craft are replaced as a group beyond the glass.
  })
 }}
}
