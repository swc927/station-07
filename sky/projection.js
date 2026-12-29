import * as T from 'three'

const {PI,cos,sin,pow,sqrt,abs}=Math, tau=2*PI
const V=T.Vector3
function child(parent){
 const g=new T.Group();parent.add(g);return g
}
function add(parent,geometry,mat){
 const obj=new T.Mesh(geometry,mat)
 obj.frustumCulled=false
 parent.add(obj);return obj
}
const finish=`
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
`
const shared=`
 uniform float clock, bass, scan, resolution;
 const float tau=6.2831853;
 const vec3 gold=vec3(1.58,.545,.052);
 const vec3 honey=vec3(1.17,.425,.035);
 const vec3 starlight=vec3(1.99,1.38,.632);
 const vec3 lilac=vec3(.81,.29,2.36);
 const vec3 iris=vec3(.16,.021,.68);
 const vec3 ink=vec3(.046,.005,.126);
 float pulse(float y){return 1.-smoothstep(.012,.16,abs(y-scan));}
`
const motion=`
 vec3 bend(vec3 p,float kind,float u,float v){
  if(kind==1.){
   float r=abs(p.x)*.5, aft=.89-p.z;
   float beat=clock*1.85-r*2.35-aft*.77;
   p.y+=r*r*(.44+.69*sin(beat)+.08*bass)+.049*sin(clock*2.05-aft*2.52);
   p.x*=1.-.145*r*r*pow(max(0.,.5+.5*sin(beat)),2.);
   p.z+=.16*r*r*sin(beat+.64);
  }
  if(kind==2.){
   float r=max(0.,-p.z-.66);
   p.y+=.049*sin(clock*2.05-(.89-p.z)*2.52)+r*.204*sin(r*4.6-clock*2.26);
   p.x+=r*.211*sin(r*3.14-clock*1.75);
  }
  if(kind==3.){
   float spread=.224*sin(clock*1.35-u*1.23)-.105*bass-.053*pulse(p.y+1.28);
   float s=sin(spread),c=cos(spread),r=length(p.xz);
   p.xz*=c+p.y*s/max(.001,r);
   p.y=p.y*c-r*s;
  }
  return p;
 }
`
/* A surface atlas in which each patch selects its pigmentation and deformation.
   Positions remain in local metres to preserve the scale of the scanning beam. */
function atlas(parent,uni){
 const points=[],idx=[],ids=[],params=[]
 function sheet(f,n,m,kind,dye){
  const start=points.length/3
  for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){
   const u=i/n,v=j/m,P=f(u,v)
   points.push(P.x,P.y,P.z);ids.push(kind,dye);params.push(u,v)
   if(i*j){
    const d=start+j*(n+1)+i,a=d-n-2,b=d-n-1,c=d-1
    idx.push(a,b,c,c,b,d)
   }
  }
 }
 function oval(x,y,z,rx,ry,rz,dye,kind=1,n=28){
  sheet((a,b)=>new V(x+rx*sin(a*tau)*sin(b*PI),y+ry*cos(b*PI),z+rz*cos(a*tau)*sin(b*PI)),n,16,kind,dye)
 }
 function cord(f,r,dye=3,kind=1,n=40,sides=6){
  const path=Array.from({length:n+1},(_,i)=>{
   const u=i/n,p=f(u),dir=f(u+.0001).sub(f(u-.0001)).normalize()
   const a=new V(0,1,0).cross(dir).normalize()
   const b=dir.clone().cross(a).normalize()
   return {p,a,b,w:typeof r==='number'?r:r(u)}
  })
  sheet((u,v)=>{
   const {p,a,b,w}=path[Math.round(u*n)]
   return p.clone().addScaledVector(a,cos(v*tau)*w).addScaledVector(b,sin(v*tau)*w)
  },n,sides,kind,dye)
 }
 function build(){
  const g=new T.BufferGeometry()
  g.setIndex(idx)
  for(const [name,list,n] of [['position',points,3],['uv',params,2],['code',ids,2]])g.setAttribute(name,new T.Float32BufferAttribute(list,n))
  const material=new T.ShaderMaterial({uniforms:uni,side:T.DoubleSide,
   vertexShader:shared+motion+`
    attribute vec2 code;
    varying vec3 coord,eye;
    varying vec2 st;
    varying float dye,y;
    void main(){
     st=uv;dye=code.y;coord=position;
     vec3 p=bend(position,code.x,st.x,st.y);
     vec4 w=modelMatrix*vec4(p,1.);
     y=w.y-.58;
     vec4 q=viewMatrix*w;
     eye=q.xyz;
     gl_Position=projectionMatrix*q;
    }`,
   fragmentShader:shared+`
    varying vec3 coord,eye;
    varying vec2 st;
    varying float dye,y;
    float stroke(float x,float width){
     float d=max(.0001,fwidth(x)*.5);
     return 1.-smoothstep(width-d,width+d,abs(x));
    }
    float loopLine(float x,float width){
     return stroke(fract(x+.5)-.5,width);
    }
    void main(){
     vec3 normal=normalize(cross(dFdx(eye),dFdy(eye)));
     float facing=abs(dot(normal,-normalize(eye)));
     float glint=pow(max(0.,1.-facing),2.5);
     float sheen=max(0.,dot(normal,normalize(vec3(.48,.79,.35))));
     float shine=pow(max(0.,dot(normal,normalize(vec3(-.36,.49,.79)))),32.);
     float u=st.x,v=st.y,r=abs(coord.x)*.5;
     vec3 paint=mix(ink,iris,.23+.44*sheen);
     if(dye<.5){
      float a=tau*v, f=abs(sin(a)), h=cos(a)*.5+.5;
      float span=sin(r*7.+h*5.-clock*1.1);
      float gradient=.5+.39*span+.11*sin(10.*h+3.*r+clock);
      paint=mix(vec3(.021,.005,.125),vec3(.167,.008,.472),gradient);
      paint=mix(paint,vec3(.443,.053,1.07),.29*r+.11*(1.-h));
      float wave=h+.115*sin(5.*r+.45)+.037*sin(15.*r);
      float band=stroke(wave-.51,.039)+stroke(wave-.57,.005);
      paint+=vec3(.228,.08,.77)*band*smoothstep(.08,.22,r);
      float ribs=r*28.-pow(max(0.,1.-h),1.46)*sin(r*3.)*5.;
      paint+=lilac*.09*loopLine(ribs,.053)*smoothstep(.16,.43,r);
      float vein=r-(.035+.17*pow(h,2.)+.024*sin(h*7.));
      paint+=lilac*.59*stroke(vein,.014);
      paint+=gold*.88*stroke(vein+.022,.004);
      paint+=honey*stroke(f-.31,.064)*smoothstep(.14,.31,r);
      paint+=gold*.82*stroke(f-.205,.023);
      paint+=honey*.98*stroke(f,.126);
      paint+=lilac*stroke(r-.017,.004);
      vec2 cell=vec2((r+.042*sin(h*6.))*47.,h*18.);
      float rnd=fract(sin(dot(floor(cell),vec2(7.11,53.58)))*927.73);
      vec2 delta=fract(cell)-.5;
      float spots=stroke(length(delta),.095+.103*rnd);
      paint+=mix(lilac,starlight,rnd)*spots*step(.5,rnd)*smoothstep(.035,.25,r)*.83;
      paint+=gold*.68*stroke(r,.005)*(.6+.4*sin(h*32.+clock*2.));
     }else if(dye<1.5){
      // Opaque jewel edges contrast against the sunlit windows.
      paint=mix(vec3(.068,.017,.019),gold,.036+.497*sheen+.181*glint);
      paint+=starlight*(.35*stroke(v-.44,.054)+shine);
     }else if(dye<2.5)paint=vec3(.009,.001,.026)+vec3(.15,.017,.3)*sheen;
     else if(dye<3.5)paint=gold*(1.32+.23*sin(clock*2.7+u*16.));
     else if(dye<4.5)paint=lilac*(1.+.3*sin(clock*1.9-u*14.));
     else if(dye<5.5)paint=mix(ink,iris,.5+.4*sin(u*14.+clock))+lilac*stroke(v-.5,.18);
     else if(dye<6.5){
      float petal=abs(v-.5)*2.;
      paint=mix(vec3(.024,.006,.083),vec3(.23,.012,.765),u+.12*sheen);
      paint+=vec3(.296,.036,.103)*pow(u,2.);
      paint+=lilac*(.041+.035*sin(petal*13.+u*5.));
      paint+=lilac*.197*loopLine(petal*5.-u*1.39,.036)*u;
      paint+=gold*.78*stroke(petal-.91,.017);
      paint+=gold*stroke(petal,.036)*(.64+.29*sin(u*18.-clock));
      paint+=starlight*stroke(petal-1.,.03);
     }else if(dye<7.5){
      paint=gold*(.76+.34*sin(6.5*coord.x+clock+sin(36.*coord.y)));
      paint+=starlight*stroke(facing,.24)+honey*.55*loopLine(coord.y*37.+clock,.11);
     }
     paint*=.91+.21*sheen+.09*sin(y*226.+clock*3.);
     paint+=lilac*(.097*glint+.013*sheen)+starlight*shine*.231;
     paint+=.294*gold*stroke(glint-1.,.38);
     paint+=pulse(y)*(gold*.452+lilac*.235);
     gl_FragColor=vec4(min(paint*.80,vec3(2.35,1.6,2.1)),1.);
     ${finish}
    }`})
  return add(parent,g,material)
 }
 return {sheet,oval,cord,build}
}

function manta(root,uni){
 const body=child(root)
 const {sheet,oval,cord,build}=atlas(body,uni)
 const surface=(x,a)=>{
  const r=abs(x),s=1-r*r
  const nose=.758-.29*r-.22*r*r-.57*pow(r,5)
  const tail=-.97+.49*r+.42*sin(r*PI)*r+.158*pow(r,4)
  const thickness=.29*Math.exp(-x*x*20)+.09*(1.-r)+.031
  return new V(2.067*x,thickness*sin(a)*sqrt(Math.max(0,s))+.067*s*cos(a)-.108*r*sin(PI*r),
    tail+(nose-tail)*(.5+.5*cos(a)))
 }
 sheet((u,v)=>surface(2*u-1,v*tau),156,66,1,0)
 // Pearl-leading edge, engraved dorsal markings and sensory horns.
 for(const side of [-1,1]){
  cord(t=>surface(side*(.12+.88*t),0),t=>.014-.007*t,3,1,72)
  cord(t=>surface(side*t,PI),.006,4,1,64)
  oval(side*.378,.081,.552,.111,.082,.131,1)
  oval(side*.414,.088,.604,.081,.068,.118,2)
  oval(side*.443,.092,.669,.061,.049,.061,3)
  oval(side*.458,.094,.693,.045,.039,.044,2)
  oval(side*.482,.114,.719,.013,.012,.013,4)
  const horn=t=>new V(side*(.263+.177*sin(t*PI*.87)+.081*t),-.01-.104*sin(t*PI)+.169*t*t,.65+.54*t)
  cord(horn,t=>.011+.099*(1-t),5,1,48,12)
  cord(t=>horn(t).add(new V(0,.11-.097*t,0)),.009,3)
  cord(t=>horn(t).add(new V(side*(.11-.097*t),0,0)),.005,4)
  for(let i=0;i<5;i++){
   const x=.1+i*.024
   cord(t=>surface(side*(.039+.126*t),tau-(1.12+.192*i-.26*sin(PI*t))).add(new V(0,-.004,0)),.007,3)
   cord(t=>surface(side*(x+.237*t+.14*t*t),.87+.39*t+.096*i).add(new V(0,.005,0)),.004,4)
  }
  // Finlet near the root of the tail.
  sheet((u,v)=>new V(side*(.013+.066*v),.048+.122*(1-u)+.224*sin(PI*u)*v,-.41-.542*u),24,4,1,5)
 }
 const lip=t=>new V(.55*(t-.5),.025-.042*sin(PI*t),.738+.041*sin(PI*t))
 cord(lip,t=>.015+.04*sin(t*PI),2,1,32,12)
 cord(t=>lip(t).add(new V(0,-.016-.04*sin(PI*t),.004)),.009,3)
 // Flexible tail with twin silk-like edges. The slight permanent curve keeps it
 // legible from above even in the middle of its propulsive stroke.
 const spine=t=>new V(-1.64*t*t,.01-.768*sin(PI*t*.829)-.471*t,-.73-1.87*t+.525*t*t)
 cord(spine,t=>.012+.071*pow(1-t,3),5,2,76,10)
 for(const side of [-1,1]){
  const ribbon=(t,v)=>spine(t).add(new V(side*(.06*(1-t)+.112*pow(sin(PI*t),2))*v,.085*v*sin(t*13.),0))
  sheet(ribbon,72,5,2,5)
  cord(t=>ribbon(t,1),.007,3,2,72)
 }
 build()
 return t=>{
  body.position.y=1.66+.155*sin(t*1.85-.57)
  body.rotation.order='YXZ';body.rotation.set(.399+.114*sin(t*1.85+.31),-.37+.175*sin(t*.61),.084*cos(t*.92))
 }
}

function lotus(root,uni){
 const pivot=child(root),{sheet,cord,oval,build}=atlas(pivot,uni)
 for(let k=0;k<4;k++){
  const count=[11,10,8,6][k]
  for(let n=0;n<count;n++){
   const a=n*tau/count+k*.39,b=[.86,1.21,1.61,2.01][k]
   const petal=(u,v)=>{
    const w=(v*2-1),q=w*w
    const r=.047+u*(1.44-.287*k)
    const spread=pow(Math.max(0,sin(PI*u)),.83)*(.406-.061*k)*w
    const y=(1.-cos(u*b))*1.07+.12*q*sin(u*PI)+.121*sin(PI*u*2)-.019*k
    return new V(r*sin(a)+spread*cos(a),y,r*cos(a)-spread*sin(a))
   }
   sheet(petal,24,12,3,6)
  }
 }
 for(let i=0;i<29;i++){
  const a=i*2.4,r=.12+.256*i/29
  const f=u=>new V(r*sin(a)*u,.21+u*(1.27-r),r*cos(a)*u)
  cord(f,.009,1,0,10,5)
  const e=f(1)
  oval(e.x,e.y,e.z,.032,.056,.032,3,0,8)
 }
 oval(0,1.207,0,.194,.194,.194,7,0)
 build()
 return t=>{pivot.position.y=.917+.1*sin(t);pivot.rotation.y=t*.21;pivot.rotation.z=.121*sin(t*.73)}
}

function orrery(root,uni){
 const pivot=child(root)
 const {sheet,cord,oval,build}=atlas(pivot,uni)
 function loop(r,y,a,b,w,dye){
  const m=new T.Euler(a,0,b)
  cord(t=>new V(r*cos(t*tau),y,r*sin(t*tau)).applyEuler(m),w,dye,0,128)
 }
 loop(1.249,0,.19,.18,.052,1)
 loop(1.301,0,.19,.18,.006,3)
 loop(1.225,0,.19,.18,.006,3)
 loop(1.282,0,PI/2,0,.041,1)
 loop(1.255,0,PI/2,0,.005,3)
 loop(1.336,0,PI/2,-.47,.004,4)
 loop(1.119,0,0,-.81,.037,1)
 loop(1.086,0,0,-.81,.007,3)
 loop(.48,0,1.1,.27,.009,3)
 loop(.542,0,.22,1.31,.018,1)
 loop(.476,0,1.25,.93,.013,4)
 oval(0,0,0,.322,.322,.322,7,0,52)
 for(let i=0;i<114;i++){
  const a=i*tau/114,r=1.29,delta=i%6===0?.1:.051
  sheet((u,v)=>new V((r+v*delta)*cos(a+.009*u),(r+v*delta)*sin(a+.009*u),.002),1,1,0,i%6===0?3:1)
 }
 for(let s of [-1,1]){
  oval(0,s*1.29,0,.095,.095,.095,1,0)
  oval(0,s*1.386,0,.043,.063,.043,3,0)
 }
 build()
 const orbiters=[]
 for(let i=0;i<5;i++){
  const ring=child(pivot),planet=child(ring),r=.57+i*.266,b=[.086,.114,.075,.155,.092][i]
  ring.rotation.x=.31*sin(5*i); ring.rotation.z=.4*cos(7*i)
  const map=atlas(planet,uni)
  map.cord(t=>new V(r*cos(t*tau),0,r*sin(t*tau)),.005,i%2?3:4,0,120,4)
  map.oval(r,0,0,b,b,b,i===1?7:5,0)
  if(i===3)for(let j=1;j<4;j++)map.cord(t=>new V(r+b*(1.29+j*.22)*cos(t*tau),.089*sin(t*tau),b*(1.29+j*.22)*sin(t*tau)),.009,j%2?3:1,0,60)
  map.build();orbiters.push(planet)
 }
 return t=>{
  pivot.position.y=1.68+.051*sin(t)
  pivot.rotation.set(.13*sin(t*.7),.225*t,.24*cos(t*.63))
  orbiters.forEach((o,i)=>o.rotation.y=i*4.31+t*(.83-i*.147))
 }
}

function emitter(root,uni){
 const ringRoot=child(root)
 const ink=new T.LineBasicMaterial({vertexColors:true})
 function circles(count){
  const verts=[],colors=[]
  const line=(a,b,col)=>{
   verts.push(a.x,a.y,a.z,b.x,b.y,b.z)
   colors.push(...col,...col)
  }
  const amber=[2.21,.918,.122],violet=[.66,.153,2.56]
  const pt=(r,a,y)=>new V(r*sin(a),y,r*cos(a))
  const arc=(r,y,start,len,col)=>{
   const n=Math.ceil(Math.abs(r*len)*44)+1
   for(let i=0;i<n;i++)line(pt(r,start+i/n*len,y),pt(r,start+(i+1)/n*len,y),col)
  }
  for(const [r,h,c] of [[1.29,.026,amber],[1.12,.038,violet],[.994,.024,amber],[.454,.05,violet],[.409,.09,amber],[.21,.111,amber]])arc(r,h,0,tau,c)
  for(let i=0;i<count;i++){
   const a=tau*i/count
   line(pt(1.16,a,.026),pt(i%4?1.197:1.251,a,.026),i%4?violet:amber)
   if(i%8===0){
    arc(.72,.049,a,.247,violet)
    arc(.884,.027,a-.12,.068,amber)
    for(const j of [-1,1])line(pt(.81,a,.039),pt(.88,a+.059*j,.039),amber)
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  ringRoot.add(new T.LineSegments(geo,ink))
 }
 circles(128)
 const rays=add(root,new T.CylinderGeometry(1.01,.196,1.65,80,1,true),new T.ShaderMaterial({
  uniforms:uni,transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`varying vec2 st;void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:shared+`
   varying vec2 st;
   void main(){
    float angle=st.x*tau;
    float rail=pow(max(0.,.5+.5*sin(angle*39.+clock*.77+sin(angle*7.-clock))),23.);
    float speck=.5+.5*sin(173.*angle+clock+sin(angle*66.));
    vec3 c=mix(lilac,gold,.52+.5*sin(9.*angle+clock*.72));
    float intensity=(.079+.047*speck+rail*.391)*pow(max(0.,1.-st.y),2.16)*(.94+bass*.33);
    gl_FragColor=vec4(c,intensity);
    ${finish}
   }`}))
 rays.position.y=.855
 const points=new T.BufferGeometry(),seeds=[]
 let seed=66233
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 for(let i=0;i<1750;i++)seeds.push(random(),random(),random())
 points.setAttribute('position',new T.Float32BufferAttribute(seeds,3))
 const stars=new T.Points(points,new T.ShaderMaterial({
  uniforms:uni,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:shared+`
   varying vec3 col;
   void main(){
    float h=fract(position.z+clock*(.098+.11*position.y));
    float y=.062+h*(1.2+1.56*position.y);
    float theta=tau*position.x+clock*.25+sin(clock*1.3+position.y*6.+h*3.)*.28;
    float r=.11+pow(position.y,1.8)+h*(.37+.77*position.y);
    vec3 p=vec3(r*sin(theta),y,r*cos(theta));
    vec4 eye=modelViewMatrix*vec4(p,1.);
    float px=(.004+.018*pow(position.x,9.))*resolution*projectionMatrix[1][1]/max(-eye.z,.01);
    float glint=.61+.39*sin(clock*4.3+position.x*362.+h*18.);
    col=mix(lilac,starlight,smoothstep(.27,.56,position.z))*(glint+pulse(y))*min(1.,px*.66)*smoothstep(0.,.12,h)*(1.-smoothstep(.59,1.,h));
    gl_PointSize=clamp(px,1.5,14.);
    gl_Position=projectionMatrix*eye;
   }`,
  fragmentShader:`
   varying vec3 col;
   void main(){
    vec2 st=abs(gl_PointCoord-.5)*2.;
    float alpha=1.-smoothstep(.08,1.,length(st));
    gl_FragColor=vec4(col,alpha);
    ${finish}
   }`
 }))
 stars.frustumCulled=false
 const viewport=new T.Vector4()
 stars.onBeforeRender=renderer=>uni.resolution.value=renderer.getCurrentViewport(viewport).w*.5
 root.add(stars)
 const gate=child(root)
 const rayMat=new T.MeshBasicMaterial({color:new T.Color(2.89,1.4,.37),transparent:true,opacity:.91,depthWrite:false})
 for(const r of [1.41,1.46,1.8])add(gate,new T.TorusGeometry(r,r===1.41?.012:.004,6,120),rayMat).rotation.x=PI/2
 const field=add(gate,new T.CircleGeometry(1.448,84),new T.MeshBasicMaterial({color:0xffb34a,transparent:true,opacity:.123,blending:T.AdditiveBlending,side:T.DoubleSide,depthWrite:false}))
 field.rotation.x=-PI/2
 return (t,scan)=>{
  gate.visible=scan>=0;gate.position.y=uni.scan.value
  ringRoot.rotation.y=t*.149
 }
}
export function createProjection(){
 const group=new T.Group()
 group.name='Aerie projection'
 const uni={clock:{value:0},bass:{value:0},scan:{value:-1},resolution:{value:450}}
 const base=emitter(group,uni)
 const modes=[manta,lotus,orrery].map(fn=>{
  const layer=child(group)
  return {layer,animate:fn(layer,uni)}
 })
 function update(t,mode=0,bands,scan=-1){
  uni.clock.value=t
  uni.scan.value=scan<0?-1:.087+scan*3.07
  const power=bands?(bands[1]+bands[2]+bands[3]+bands[5])/1020:0
  uni.bass.value+=.21*(power-uni.bass.value)
  base(t,scan)
  modes.forEach(({layer,animate},i)=>{
   layer.visible=i===mode
   if(i===mode)animate(t)
  })
 }
 update(0)
 return {group,update}
}
