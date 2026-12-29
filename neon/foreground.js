// Local roofs, curtain walls and antennae. Distances and floor heights are in metres.
import * as T from 'three'
import {group as node,mesh,metal,box,cyl,bake,random,pi,tau,drawMap} from './kit.js'

// Cast a ray from the observer into a room behind each curtain wall.
// One pixel shader handles the walls, suspended ceiling, blinds and window frame.
function glazing(){
 return new T.ShaderMaterial({
 uniforms:{day:{value:0}},
 vertexShader:`
 attribute vec4 inf;
 varying vec4 office;
 varying vec3 ray,wall,at;
 void main(){
  vec4 world=modelMatrix*vec4(position,1.);
  at=world.xyz;
  vec3 n=normalize(mat3(modelMatrix)*normal);
  vec3 sight=world.xyz-cameraPosition;
  ray=vec3(dot(sight,vec3(n.z,0.,-n.x)),sight.y,-dot(sight,n));
  wall=n;office=vec4(uv*inf.xy,inf.zw);
  gl_Position=projectionMatrix*viewMatrix*world;
 }`,
 fragmentShader:`
 varying vec4 office;
 varying vec3 ray,wall,at;
 uniform float day;
 float hash(vec2 p){
  vec3 v=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
  v+=dot(v,v.yzx+33.33);
  return fract((v.x+v.y)*v.z);
 }
 void main(){
  vec2 p=office.xy,g=floor(p),q=fract(p);
  vec2 dx=max(fwidth(p),vec2(0.0001));
  float id=floor(office.z+.5);
  float slim=office.w;
  float side=dot(wall,normalize(vec3(-.74,.0,-.67)));
  vec2 key=g+vec2(id*11.,id*7.);
  float w=hash(key),stripe=hash(vec2(g.y+id,21.5));
  float sector=hash(vec2(floor(p.x/4.+stripe),p.y-q.y)+id);
  float shade=hash(vec2(g.x+id,419.));
  float lit=step(.73+.12*(stripe-.5),sector)*step(.14,w);
  lit=max(lit,step(.966,w));
  float pad=.13-.044*slim+.071*step(.8,stripe);
  float y=q.y;
  float tint=hash(g+id*57.);
  // Blinds can be drawn to a different height at each desk.
  float blind=step(1.-pad-(w-.5)*.83,q.y);
  float slat=.12*sin(q.y*154.)*(1.-smoothstep(.002,.025,dx.y));
  vec3 v=vec3(ray.x/1.72,ray.y/3.55,max(ray.z,.001));
  vec2 d=mix(-q,1.-q,step(vec2(0.),v.xy));
  vec2 t=abs(d/max(abs(v.xy),vec2(.0001)));
  float depth=1.35/v.z;
  float hit=min(min(t.x+.38/v.z,t.y),depth);
  vec3 b=vec3(q,0.)+v*hit;
  float ceiling=smoothstep(.988,1.,b.y);
  float ceilingLight=ceiling*step(.21,fract(b.x*1.5+id))*step(.72,fract(b.z*2.7));
  float trim=.17*step(.86,fract(b.z*2.9));
  float desks=step(.27+.18*w,b.y)+.25;
  float floorLight=mix(.33,.81,ceiling);
  float rear=step(depth,hit);
  float interior=(floorLight-trim+ceilingLight*2.8+rear*.12)*min(1.,desks);
  // Deep partitions, mullions, desk screens and suspended strips seen at changing angles.
  vec2 proj=vec2(q.x+1.75*v.x/v.z,q.y+.92*v.y/v.z);
  float lampBand=step(.94,y+pad)*(1.-blind)*step(.24,fract(proj.x*.79+stripe));
  float blindShadows=.19+.40*hash(g+110.);
  float partitions=step(.044,fract((proj.x+g.x)*.56+sector));
  float deskMask=step(.13,proj.y)*step(proj.y,.26+.11*tint)*step(.26+w*.46,fract(proj.x+.52*w));
  float monitors=step(.67,fract(proj.x+w))*step(.28,proj.y)*step(proj.y,.392+shade*.08);
  monitors*=step(.38,w);
  float workZone=(1.-.82*deskMask)*(1.-.93*monitors)*(.27+.73*partitions);
  interior=mix((interior+lampBand*1.8)*workZone,blindShadows+slat*.59,blind);
  interior*=.7+.3*smoothstep(.0,.18,min(q.x,1.-q.x));
  vec3 lamp=mix(vec3(1.,.59,.27),vec3(.59,.83,1.),smoothstep(.33,.7,stripe+sector*.22));
  vec3 light=lamp*lit*(.17+w*.87)*interior;
  // A glass panel is not exactly planar. Small changes in normal break reflections at seams.
  vec3 n=normalize(wall+vec3(tint-.5,(shade-.5)*.3,w-.5)*.037);
  vec3 r=reflect(normalize(at-cameraPosition),n);
  float sun=max(0.,dot(r,normalize(vec3(-.72,.32,-.67))));
  float haze=smoothstep(-.44,.15,r.y+.027*tint);
  float bearing=atan(r.x,r.z)*5.;
  float row=floor(bearing*4.);
  float h=hash(vec2(row,1.3))*.5-.28;
  float skyline=smoothstep(h-.007,h+.007,r.y);
  vec2 paneUV=vec2(bearing*39.,r.y*113.);
  vec2 uv=fract(paneUV);
  float curtain=hash(floor(paneUV));
  float paneLight=smoothstep(.11,.24,uv.x)*(1.-smoothstep(.74,.93,uv.x))*smoothstep(.13,.27,uv.y)*(1.-smoothstep(.54,.84,uv.y));
  float spark=paneLight*step(.733,curtain)*(1.-skyline);
  float steel=step(.94,fract(bearing*5.4));
  vec3 reflected=mix(vec3(.01,.02,.035),vec3(.17,.25,.31),day)*(.22+.78*haze)*(.52+skyline*.48);
  vec3 cityLight=mix(vec3(.088,.056,.038),vec3(.06,.082,.126),step(.87,curtain));
  reflected*=mix(.44+.68*hash(vec2(row,7.))+.26*paneLight+.23*steel,1.,skyline);
  reflected+=cityLight*spark*(1.-day*.71);
  reflected+=vec3(.001,.006,.016)*(.41+.59*haze)*(1.-day);
  reflected+=day*vec3(1.,.61,.38)*(.44*pow(sun,13.)+6.*pow(sun,244.));
  float fresnel=pow(1.-clamp(dot(normalize(cameraPosition-at),wall),0.,1.),4.);
  vec3 glass=reflected*(.51+.27*w+.17*shade+fresnel);
  glass+=light*mix(1.49,.17,day);
  glass+=day*(.078+.16*side)*vec3(.92,.71,.54)*max(0.,blind*.43+slat*.42);
  vec2 edge=min(q,1.-q);
  float pane=smoothstep(pad-dx.y*.5,pad+dx.y*.5,edge.y);
  float xBorder=mix(.05,.023,slim);
  float bar=smoothstep(xBorder-dx.x*.45,xBorder+dx.x*.45,edge.x);
  vec3 frame=mix(vec3(.008,.015,.024),vec3(.109,.122,.148)+max(0.,side)*vec3(.31,.20,.09),day);
  vec3 col=mix(frame*(.57+.24*shade+.125*tint),glass,bar*pane);
  col*=.54+.46*smoothstep(.013,.046,edge.y);
  float bevel=1.-smoothstep(.004,.004+dx.x,abs(q.x-xBorder));
  col+=bevel*frame*.56;
  vec3 atmosphere=mix(vec3(.02,.039,.061),vec3(.39,.401,.446),day);
  float fog=clamp((length(at-cameraPosition)-23.)*.00155,0.,.25);
  gl_FragColor=vec4(mix(max(col,vec3(.001)),atmosphere,fog),1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`
 })
}

export function foreground(scene){
 const group=node(scene), buildings=node(group),fixtures=node(group)
 const glass=glazing(),rnd=random(7163)
 const iron=metal(0x303a41,.59,.41),silver=metal(0x929da2,.45,.56),zinc=metal(0x59676f,.68,.37)
 const asphalt=metal(0x252e38,.82,.06),shadow=metal(0x080f19,.91,.1),rubber=metal(0x121b24,.81,.28)
 const insulator=metal(0x916f58,.55,.43),white=metal(0xb8b7aa,.58,.26)
 white.side=T.DoubleSide
 const bulbs=[0,1,2].map(()=>new T.MeshBasicMaterial({color:0xff2415}))
 const gradient=drawMap(96,96,c=>{
  const g=c.createRadialGradient(48,48,0,48,48,48)
  g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.17,'rgba(255,60,24,.64)')
  g.addColorStop(.4,'rgba(255,32,14,.2)');g.addColorStop(1,'rgba(255,16,10,0)')
  c.fillStyle=g;c.fillRect(0,0,96,96)
 })
 const flares=bulbs.map(()=>new T.SpriteMaterial({map:gradient,transparent:true,depthWrite:false,blending:T.AdditiveBlending}))
 function lamp(g,x,y,z,i){
  if(y<1.5)cyl(g,zinc,x,y/2,z,.072,y,0,6)
  cyl(g,rubber,x,y,z,.146,.14,0,8)
  cyl(g,bulbs[i],x,y+.13,z,.105,.147,0,10)
  const s=new T.Sprite(flares[i]);s.position.set(x,y+.16,z);s.scale.setScalar(1.74);g.add(s)
 }
 const Y=new T.Vector3(0,1,0)
 function pipe(g,m,r,from,to){
  const a=new T.Vector3(...from),b=new T.Vector3(...to),dir=b.clone().sub(a)
  const obj=cyl(g,m,0,0,0,r,dir.length(),0,6)
  obj.quaternion.setFromUnitVectors(Y,dir.normalize())
  obj.position.lerpVectors(a,b,.5)
 }
 function wire(g,coords,r=.032){
  const points=coords.map(v=>new T.Vector3(...v))
  mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(points),12,r,4),rubber,0,0,0)
 }
 function cabinet(g,x,z,w,h,d){
  // Built-up metal seams and rainwater outlets.
  if(w>6){
   const n=Math.floor(w/1.2)
   for(let k=-n;k<=n;k+=2)box(g,zinc,x+(w-.25)*k/(2*n),h+.41,z,.046,.043,d+.14)
   for(const side of [-1,1]){
    cyl(g,iron,x+side*(w/2-.05),h/2+.16,z+d/2+.19,.073,h+.23,0,8)
    box(g,silver,x+side*(w/2-.05),h+.33,z+d/2+.12,.15,.115,.29)
    for(let k=0;k<3;k++)cyl(g,silver,x+side*(w/2-.05),.31+k*h*.44,z+d/2+.19,.088,.09,0,8)
   }
  }
  box(g,asphalt,x,.05,z,w+.36,.10,d+.35)
  box(g,iron,x,.192,z,w,.31,d)
  box(g,zinc,x,h/2+.264,z,w,h,d)
  box(g,iron,x,h+.273,z,w+.16,.16,d+.14)
  box(g,silver,x,h+.366,z,w+.19,.048,d+.17)
  for(const side of [-1,1]){
   const face=node(g,x,h/2+.31,z+side*.501*d,side<0?pi:0)
   box(face,rubber,0,0,.022,w-.32,h*.72,.056)
   const n=Math.ceil(h*3.8)
   for(let i=0;i<n;i++)box(face,iron,0,h*.344-(i+.42)*h*.69/n,.09,w-.36,.062,.11)
   for(let i=-1;i<=1;i++)box(face,zinc,i*w*.31,0,.105,.061,h*.79,.11)
  }
 }
 function ac(g,x,z){
  cabinet(g,x,z,3.84,1.43,1.71)
  for(const m of [-1,1]){
   const f=node(g,x+.894*m,1.849,z)
   cyl(f,zinc,0,0,0,.709,.217,0,18)
   cyl(f,rubber,0,.111,0,.628,.018,0,18)
   cyl(f,iron,0,.182,0,.182,.13,0,12)
   for(let i=0;i<6;i++){
    const p=node(f,0,0,0,tau*i/6)
    box(p,zinc,.369,.16,0,.455,.039,.163).rotation.y=.46
    box(p,iron,.346,.252,0,.688,.03,.025)
   }
   mesh(f,new T.TorusGeometry(.651,.036,4,20),silver,0,.24,0,pi/2)
  }
 }
 function mast(g,x,z,h,id){
  const p=node(g,x,0,z)
  box(p,iron,0,.37,0,1.83,.74,1.83)
  box(p,zinc,0,.78,0,1.94,.16,1.94)
  const n=Math.ceil(h/1.74)
  const point=(i,j)=>[Math.sin(i*tau/3)*(.8-.48*j/n),.84+j*h/n,Math.cos(i*tau/3)*(.8-.48*j/n)]
  for(let i=0;i<3;i++){
   pipe(p,zinc,.083,point(i,0),point(i,n))
   for(let j=0;j<n;j++){
    pipe(p,j%2?silver:iron,.041,point(i,j),point(i+1,j+1))
    pipe(p,iron,.033,point(i,j+1),point(i+1,j+1))
   }
   const f=node(p,0,h-.722,0,tau*i/3)
   for(let k of [-1,1])box(f,zinc,0,k*.757,.37,.111,.119,.809)
   box(f,white,0,0,.806,.374,2.09,.174)
   box(f,silver,.472,0,.681,.202,1.862,.192)
   wire(f,[[0,-.97,.78],[.08,-1.4,.75],[.16,-1.1,.31],[.21,-h+1.8,.16]])
  }
  cyl(p,iron,0,h+.87,0,.065,1.82,0,8)
  lamp(p,0,h+1.81,0,id)
  wire(p,[[-.39,h-.82,0],[-.47,h*.55,.097],[-.52,.93,.32],[-1.05,.3,.39],[-1.4,.29,.38]],.055)
 }
 function dish(g,x,z,k){
  const q=node(g,x,0,z,k)
  box(q,iron,0,.15,0,1.86,.28,1.6)
  cyl(q,silver,0,1.25,0,.125,2.36,0,8)
  pipe(q,zinc,.08,[0,.36,.54],[0,1.35,0])
  const a=node(q,0,2.27,.132);a.rotation.x=-.46
  const shape=new T.SphereGeometry(2.08,18,5,0,tau,pi-.61,.61)
  mesh(a,shape,white,0,0,2.08,pi/2)
  mesh(a,new T.TorusGeometry(1.191,.034,4,26),zinc,0,0,.379)
  for(let i=0;i<3;i++)pipe(a,zinc,.039,[Math.sin(i*tau/3)*1.15,Math.cos(i*tau/3)*1.15,.373],[0,0,1.59])
  cyl(a,rubber,0,0,1.59,.125,.37,pi/2,8)
 }
 function tower(x,z,y,w,d,yaw,style,handler){
  const floor=3.73,levels=Math.ceil((y+125)/floor),height=levels*floor,glassTop=-.81
  const body=node(buildings,x,y,z,yaw)
  const g=node(fixtures,x,y,z,yaw)
  // Matrix and UV scale stay local to each facade when batching geometry.
  for(let i=0;i<4;i++){
   const b=i%2?d:w,depth=i%2?w:d
   const face=node(body,0,0,0,i*pi/2),steel=node(g,0,0,0,i*pi/2)
   const geo=new T.PlaneGeometry(b,height)
   const cols=Math.round(b/(style?1.64:1.92)),inf=[],id=Math.floor(rnd()*182)
   for(let k=0;k<4;k++)inf.push(cols,levels,id,style)
   geo.setAttribute('inf',new T.Float32BufferAttribute(inf,4))
   mesh(face,geo,glass,0,glassTop-height*.5,depth*.5)
   for(let k=0;k<=cols;k+=style?2:3){
    box(steel,style?iron:zinc,(k/cols-.5)*b,glassTop-height*.5,depth*.5,.126,height,.231)
   }
   for(let j=0;j<levels;j+=style?7:4)box(steel,iron,0,glassTop-j*floor,depth*.5,b+.08,.25,.27)
   box(steel,iron,0,-.29,depth*.5,b,.26,.097)
   box(steel,asphalt,0,.3,depth*.5,b,.51,.33)
   box(steel,zinc,0,.58,depth*.5,b+.36,.089,.41)
   if(i===2)continue
   let steps=Math.floor(b/2.8)
   for(let j=0;j<=steps;j++)box(steel,zinc,(j/steps-.5)*(b-.45),.912,depth*.5-.12,.048,.762,.048)
   for(let j=0;j<2;j++)box(steel,zinc,0,1.277-j*.363,depth*.5-.12,b-.35,.048,.056)
  }
  box(g,iron,0,-.42,0,w+.037,.873,d+.037)
  box(g,asphalt,0,.003,0,w,.081,d)
  for(let i=-1;i<=1;i++)box(g,iron,0,.082,i*d*.28,w-.23,.078,.113)
  for(let i of [-1,1]){
   for(let j of [-1,1])box(g,iron,i*w*.5,glassTop-height*.5,j*d*.5,.32,height,.367)
  }
  // Shielded trunking just inside the parapet.
  const track=node(g,0,.16,d*.5-1.18)
  for(let k=0;k<3;k++){
   const z=k*.168
   pipe(track,k===1?zinc:iron,.061,[-w*.445,.012,z],[w*.445,.012,z])
  }
  for(let j=-3;j<=3;j++)box(track,iron,j*w*.14,0,.161,.123,.238,.626)
  handler(g)
 }
 tower(-51,-40,1.4,21.1,20.4,.547,0,g=>{
  cabinet(g,-.4,-2.59,11.82,3.53,8.26)
  ac(g,-5.65,4.46);ac(g,-1.3,4.46);ac(g,3.03,4.46)
  mast(g,-7.16,-3.9,10.72,1);dish(g,5.7,.22,-.578)
  for(let i=0;i<4;i++){
   const z=6.41+i*.32
   pipe(g,i===1?insulator:zinc,.116,[-8.92,.48,z],[5.6,.48,z])
   pipe(g,iron,.113,[5.6,.5,z],[5.6,.05,z])
   pipe(g,iron,.113,[-8.92,.5,z],[-8.92,.05,z])
  }
  lamp(g,9.49,1.29,9.7,0)
 })
 tower(57,-24,32.3,24.61,26.43,-.811,1,g=>{
  cabinet(g,1,0,16,4.1,15);mast(g,-9,1,9.43,2)
  for(let i=-1;i<=1;i++)ac(g,6.62*i,10)
  lamp(g,-12.09,1.31,12.94,1)
 })
 tower(46.17,-71,-10.73,24.9,19.8,-.38,0,g=>{
  cabinet(g,-2,-1,12.7,3.2,10.8);cabinet(g,6.92,4,4.56,2.3,5.89)
  mast(g,8.9,-2.3,9.16,2);dish(g,-5.27,6.43,1.26);ac(g,.5,6.21)
 })
 tower(-13.51,-48.83,-13.85,20.5,18,.332,1,g=>{
  cabinet(g,-4.4,-2.56,6.41,3.09,8.75);ac(g,-5.7,4.36);ac(g,-1.32,4.36)
  dish(g,6.15,4.69,-.89);mast(g,2.41,-1.86,4.14,0)
  for(let i=0;i<3;i++){
   cyl(g,zinc,6.99,1.568,-1.2-i*2.27,.855,2.75,0,12)
   cyl(g,silver,6.99,2.98,-1.2-i*2.27,.886,.106,0,12)
  }
 })
 tower(6.34,-31,-20.13,16.12,13.74,-.31,0,g=>{
  cabinet(g,-2.5,-1,7.64,3.12,6.18);ac(g,3.71,.64);ac(g,3.71,3.67);dish(g,-4.24,4.32,.276)
 })
 tower(-78,12,-8.29,25,16.9,.323,1,g=>{
  cabinet(g,-4.71,0,12,3.8,10);mast(g,6.89,-3.18,13.12,1);ac(g,6.35,3.118)
 })
 tower(87,30,-16.17,18.7,24,.116,0,g=>{
  cabinet(g,1,-1.83,12,4.67,14.6);dish(g,-5.71,7.92,-1.64)
 })
 // Only opaque objects enter the mesh batches. The beacon halos retain camera-facing orientation.
 group.updateMatrixWorld(true)
 const sprites=[];fixtures.traverse(o=>{if(o.isSprite)sprites.push(o)})
 for(const s of sprites)group.attach(s)
 bake(buildings);bake(fixtures)
 return {group,update(t,day){
  glass.uniforms.day.value=day
  for(let i=0;i<bulbs.length;i++){
   const phase=t*(.51+i*.029)+i*.29
   const v=.07+Math.exp(-((phase%1-.5)**2)*204)
   bulbs[i].color.setRGB(9.8*v,.061*v,.023*v)
   flares[i].opacity=v*(1.-.53*day)
  }
 }}
}
