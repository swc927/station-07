import * as T from 'three'
import night from '../assets/harbour-night.jpg'
import morning from '../assets/harbour-day.jpg'
import {pi,mesh,group,plane} from './kit.js'
import {foreground} from './foreground.js'
import {movies} from './movies.js'
import {universe} from './universe.js'

// The far harbour subtends about 135 degrees. Keep camera translation for nearby roofs.
export function city(parent,manual){
 const movie=movies(parent,manual)
 const scene=group(parent),rain=group(scene),roofs=foreground(scene),space=universe(parent)
 const tex=[night,morning].map(url=>{
  const t=new T.TextureLoader().load(url)
  t.wrapS=T.MirroredRepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
 })
 const u={night:{value:tex[0]},dawn:{value:tex[1]},time:{value:0},day:{value:0}}
 const sky=new T.ShaderMaterial({uniforms:u,side:T.BackSide,depthWrite:false,
 vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`
 varying vec3 v;uniform sampler2D night,dawn;uniform float time,day;
 // Fit across 216 corresponding patches in the two Lugard Road photographs.
 vec2 registered(vec2 st){
  float u=st.x-.5,v=st.y-.5;
  return st+(vec2(-11.36,6.18)+u*vec2(-1.39,-10.92)+v*vec2(-.65,1.65)
    +u*u*vec2(47.62,-5.13)+v*v*vec2(.57,3.72)+u*v*vec2(7.40,30.46))/vec2(3840.,1277.);
 }
 float inlet(vec2 uv,vec2 center,vec2 span){return 1.-smoothstep(.64,1.,length((uv-center)/span));}
 void main(){
  vec3 d=normalize(v);
  float a=atan(d.x,-d.z)-.12;
  float h=atan(d.y,length(d.xz));
  float outer=smoothstep(.97,1.90,abs(a));
  vec2 st=vec2(.5+a/(2.38+outer*.49),.51+h*1.265+outer*.14);
  float water=inlet(st,vec2(.685,.675),vec2(.072,.103))+inlet(st,vec2(.35,.579),vec2(.109,.041))
             +inlet(st,vec2(.164,.499),vec2(.075,.124));
  float ripples=sin(st.y*595.+sin(time*1.2+st.x*57.)+time*.61)+sin(st.y*1597.-time*1.51+st.x*84.);
  st.x+=.00055*ripples*water;
  vec3 n=texture2D(night,st,-.32).rgb;
  vec3 m=texture2D(dawn,registered(st),-.32).rgb;
  // Retain the warm window lights while letting the harbour go blue in shadow.
  float lamps=smoothstep(.17,.88,max(n.r,n.g));
  n=n*(vec3(.44,.58,.91)+lamps*vec3(1.08,.87,.61));
  m=m*vec3(1.43,1.22,1.08)+vec3(.024,.017,.011);
  vec3 c=mix(n,m,day);
  float sky=smoothstep(.908,1.004,st.y);
  vec3 top=mix(vec3(.056,.077,.16),vec3(1.22,1.25,1.36),day);
  top=mix(top,mix(vec3(.0022,.007,.028),vec3(.16,.42,.92),day),smoothstep(.93,1.66,st.y));
  c=mix(c,top,sky);
  c=mix(c,mix(vec3(.006,.013,.032),vec3(.13,.16,.22),day),1.-smoothstep(.01,.115,st.y));
  c+=vec3(.36,.181,.052)*day*exp(-length((st-vec2(.229,1.06))*vec2(8.,4.5)));
  gl_FragColor=vec4(c,1.);
 }`})
 const sphere=mesh(scene,new T.SphereGeometry(510,112,56),sky,0,1.43,0);sphere.renderOrder=-15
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
  gl_FragColor=vec4(.4,.68,.89,alpha*(.41-day*.40));
 }`})
 for(let j=-5;j<=5;j++){
  const g=group(rain,0,0,0,j*pi/8)
  plane(g,glass,0,3.80,-8.715,3.48,6.44)
 }
 return {movie,ready:()=>tex.every(t=>t.image)&&space.ready(),update(t,day,env,outside){
  const playing=movie.update(env,day,outside)
  const fallback=env<4?env:env===7?2:(env===6||env===10||env===11)?1:0
  scene.visible=fallback===0
  sphere.visible=!playing
  roofs.group.visible=env<4
  rain.visible=!outside
  space.update(t,day,playing?0:fallback)
  if(scene.visible){
   u.time.value=t;u.day.value=day
   roofs.update(t,day)
  }
 }}
}
