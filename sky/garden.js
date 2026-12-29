import * as T from 'three'

// The bed follows the 8.1–9.75 m perimeter of the glasshouse. All foliage
// geometry, veins, flower forms and drift fields are generated locally.
const V = (x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const Y=V(0,1,0),tau=Math.PI*2,{sin,cos,pow,abs,PI}=Math
const dir=a=>V(cos(a),0,sin(a)),side=a=>V(sin(a),0,-cos(a))
const add=(v,w,s=1)=>v.clone().addScaledVector(w,s)
const C=hex=>new T.Color(hex)
const mix=(a,b,t)=>a.clone().lerp(b,t)
const size=512

function veins(){
 const canvas=document.createElement('canvas')
 canvas.width=size;canvas.height=size*2
 const c=canvas.getContext('2d')
 c.fillStyle='#fff';c.fillRect(0,0,size,size*2)
 const sheen=c.createLinearGradient(0,0,size,0)
 for(const [v,k] of [[0,'#fff'],[.18,'#dfe3d2'],[.41,'#e9eee2'],[.496,'#b7c6b7'],[.504,'#eaf0df'],[.72,'#fafcf8'],[.97,'#ebefde'],[1,'#fff']])sheen.addColorStop(v,k)
 c.fillStyle=sheen;c.fillRect(0,0,size,size*2-2)
 for(let i=-48;i<157;i++){
  const y=i*8+1.7*sin(i*122.13)
  for(const k of [-1,1]){
   c.beginPath()
   c.moveTo(256,y)
   c.bezierCurveTo(256+k*120,y-82,256+k*219,y-125,256+k*259,y-223)
   c.lineWidth=i%7===0?4:1.9;c.strokeStyle=i%7===0?'#4769516f':'#58805e38';c.stroke()
   c.translate(0,-2);c.lineWidth=i%7===0?2:1.2;c.strokeStyle='#ffffff91';c.stroke();c.translate(0,2)
  }
 }
 c.beginPath();c.moveTo(248,1022);c.lineTo(256,1);c.lineTo(266,1022);c.closePath()
 c.fillStyle='#fffdbb';c.fill()
 c.beginPath();c.moveTo(248,1022);c.lineTo(256,1);c.strokeStyle='#687639a9';c.lineWidth=3;c.stroke()
 c.fillStyle='#fff';c.fillRect(0,0,16,16)
 const map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
 return map
}

// Each sector has a single indexed mesh, even where multiple species overlap.
function patch(){
 const pos=[],col=[],uv=[],idx=[]
 function vertex(p,c,u=.013,v=.993){
  pos.push(p.x,p.y,p.z);col.push(c.r,c.g,c.b);uv.push(u,v)
  return pos.length/3-1
 }
 function join(i,s){
  idx.push(i,i+s,i+1,i+s,i+s+1,i+1)
 }
 function stalk(curve,n,r,base,tip){
  let normal=V(1,0,0)
  for(let k=0;k<=n;k++){
   const t=k/n,p=curve(t),axis=curve(t+.002).sub(p).normalize()
   normal.crossVectors(axis,normal).normalize()
   const b=V().crossVectors(axis,normal)
   const color=mix(base,tip,t)
   for(let j=0;j<4;j++){
    const a=j*PI/2,d=r*(1-.72*t)
    const i=vertex(add(add(p,normal,d*cos(a)),b,d*sin(a)),color)
    if(k<n){
     const z=j===3?i-3:i+1
     idx.push(i,z,i+4,z,z+4,i+4)
    }
   }
   normal=b.negate()
  }
 }
 // An arched spine and folded cross-section give each blade its own
 // silhouette. Main blades can tear at one edge like a wind-split banana leaf.
 function blade(curve,a,n,w,c0,c1,fold,twist,shape=.72,big=false,tear=-1){
  const columns=big?5:3
  for(let k=0;k<=n;k++){
   const t=k/n,p=curve(t)
   const axial=curve(t+.001).sub(p).normalize()
   const axis=side(a).applyAxisAngle(axial,twist*t)
   const normal=V().crossVectors(axial,axis).normalize()
   const width=w*(.007+pow(Math.max(0,sin(t*PI)),shape))*(1-.13*t)
   const color=mix(c0,c1,pow(t,.83))
   for(let j=0;j<columns;j++){
    const x=2*j/(columns-1)-1
    const f=abs(x)
    const b=add(p,axis,width*x*((tear===k&&x>.9)? .33:1))
    b.addScaledVector(normal,width*(fold*f-.18*x*x+.065*sin(12*t+x)*x*x))
    const i=vertex(b,color.clone().multiplyScalar(j===0?1.08:j===columns-1? .894:1),j/(columns-1),t)
    if(k<n&&j<columns-1)join(i,columns)
   }
  }
 }
 // Curved, cupped petal. A narrow base opens to a rounded rim.
 function petal(root,axis,du,dv,length,width,lift,base,tip){
  const v=vertex(root,base)
  const mid=mix(base,tip,.65)
  for(const x of [-1,0,1]){
   const pt=add(add(add(root,axis,.62*length),du,x*width),dv,lift*(.19+.48*abs(x)))
   vertex(pt,mid)
  }
  for(const x of [-1,0,1]){
   const pt=add(add(add(root,axis,(1-.15*abs(x))*length),du,.63*x*width),dv,lift)
   vertex(pt,tip)
  }
  idx.push(v,v+1,v+2,v,v+2,v+3)
  join(v+1,3);join(v+2,3)
 }
 function build(){
  // Keep the outer tips inside the glazing while letting the lowest
  // layer drape a little over the rim.
  for(let i=0;i<pos.length;i+=3){
   const R=Math.hypot(pos[i],pos[i+2]),minR=pos[i+1]>1.26?7.66:7.63
   const scale=Math.min(9.84,Math.max(minR,R))/R
   pos[i]*=scale;pos[i+2]*=scale
   // Hold the front and rear sightlines below 1.25 m.
   if(abs(pos[i])<(pos[i+2]<0?3.68:3.08))pos[i+1]=.44+(pos[i+1]-.44)*.93
   if(pos[i+1]>3.6)pos[i+1]=3.6+(pos[i+1]-3.6)*.68
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(idx);g.computeVertexNormals();return g
 }
 return {vertex,stalk,blade,petal,idx,build}
}

export function createGarden(){
 const group=new T.Group()
 group.name='Aerie • glasshouse planting'
 let seed=56892
 const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const r=(a,b)=>a+(b-a)*rnd(),any=arr=>arr[Math.floor(rnd()*arr.length)]
 const uTime={value:0}
 const material=new T.MeshStandardMaterial({map:veins(),vertexColors:true,roughness:.64,metalness:.01,side:T.DoubleSide})
 const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
 for(const mat of [material,depth]){
  mat.onBeforeCompile=shader=>{
   shader.uniforms.breeze=uTime
   shader.vertexShader='uniform float breeze;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    float flex=clamp((position.y-.46)*.023,0.,.11);
    transformed.x+=sin(position.z*1.7+breeze*1.24+position.y*1.4)*flex;
    transformed.z+=cos(position.x*1.32+breeze*.81+position.y*1.8)*flex*.65;`)
  }
 }
 const bottom=C(0x0d3226),stem=C(0x77a348),blush=C(0xb4d164)
 let b
 function tuft(root,h,a0,count,hero){
  const c0=C(any([0x0c4536,0x254e20,0x0f5843,0x174533]))
  const c1=C(any([0x65aa4e,0x70b57d,0x8db94d,0x50aa85,0x9ec159]))
  for(let j=0;j<count;j++){
   const t=j/(count-1),a=a0+j*2.399+r(-.36,.36)
   const D=dir(a),F=side(a)
   const height=h*(1-.55*t)*r(.82,1.125)
   const offset=Math.min((hero? .135+.472*t:.18+.78*t)*h,1.28)
   const stalkLen=hero? .365:.0
   const tilt=height*t*(hero?1.28:.84),curl=h*r(-.052,.052)
   function spine(s){
    return add(add(add(root,Y,s*height+tilt*s*(1-s)),D,offset*s*s),F,curl*sin(s*PI))
   }
   const base=mix(c0,stem,r(.04,.34)).multiplyScalar(.57+.35*(1-t))
   const tip=mix(c1,blush,r(0,.34)).multiplyScalar(.72+.36*(1-t))
   if(hero)b.stalk(q=>spine(q*stalkLen),3,.022,base,stem)
   b.blade(s=>spine(stalkLen+s*(1-stalkLen)),a,hero?12:5,
     Math.min(.37,h*(hero?r(.11,.16):r(.115,.19))),base,tip,r(.22,.47),r(-.51,.51),.73,hero,hero&&rnd()<.57?Math.floor(r(4,10)):-1)
  }
 }
 function fern(root,H){
  const offset=tau*rnd()
  const hue=C(any([0x539745,0x94c946,0x5caa79,0x7db283]))
  for(let j=0;j<5;j++){
   const a=offset+2.399*j
   const D=dir(a),S=side(a),spread=H*r(.53,.91)
   const curve=t=>add(add(root,D,spread*pow(t,1.35)),Y,H*(1.49*t-(.61+j*.132)*t*t))
   b.stalk(curve,6,.009,stem,hue)
   for(let p=0;p<10;p++){
    const t=.16+.082*p
    const len=.237*H*pow(sin(PI*t),.72)
    const tint=mix(hue,blush,t*.48)
    for(let side of [-1,1]){
     const o=curve(t+(side===1? .019:0))
     const end=add(add(o,S,len*side),D,len*(.48+.64*t))
     const mid=add(mix(o,end,.48),Y,.021*H)
     const i=b.vertex(o,tint)
     b.vertex(add(mid,D,.031*H),tint);b.vertex(add(mid,D,-.028*H),hue)
     b.vertex(add(end,Y,len*.08),mix(tint,blush,.36))
     b.idx.push(i,i+1,i+2,i+2,i+1,i+3)
    }
   }
  }
 }
 function flowerStem(root,h,a,type){
  const D=dir(a),drift=h*r(.2,.32)
  const curve=s=>add(add(root,Y,s*h),D,drift*s*s)
  b.stalk(curve,5,.011,bottom,stem)
  const low=type===0?C(0x642774):type===1?C(0xde6230):C(0xa34caa)
  const high=type===0?C(0xd590ff):type===1?C(0xffce25):C(0xfff8ea)
  if(type!==1){
   const n=type===0?13:6
   for(let i=0;i<n;i++){
    const t=i/n,ang=a+i*2.399
    const d=dir(ang),s=side(ang),up=add(Y,d,-.32).normalize(),out=add(d,Y,.32).normalize()
    const origin=curve(.598+.402*t),l=(type===0? .074:.115)*(1-.48*t)
    const p=add(origin,out,l*.65)
    for(let j=0;j<5;j++){
     const f=j*tau/5+.31
     const axis=add(up.clone().multiplyScalar(cos(f)),s,sin(f))
     const w=V().crossVectors(axis,out)
     b.petal(p,axis,w,out,l,l*.48,l*.59,low,mix(high,C(0xffefd2),t*.31))
    }
    // Stem to calyx, plus the golden pistil at the centre of the cup.
    const tip=add(p,out,l*.55)
    for(const f of [up,s]){
     const k=b.vertex(add(origin,f,-.003),stem)
     b.vertex(add(origin,f,.003),stem)
     b.vertex(add(p,f,-.005),low);b.vertex(add(p,f,.005),low)
     b.vertex(add(tip,f,l*.084),C(0xffcd38))
     b.vertex(add(tip,f,-l*.084),C(0xffcd38))
     b.idx.push(k,k+1,k+2,k+1,k+2,k+3,k+2,k+3,k+4,k+4,k+2,k+5)
    }
   }
  }else{
   for(let j=0;j<5;j++){
    const f=a+j*2.376,d=dir(f),s=side(f),o=curve(.745+.062*j)
    const l=.29-.025*j
    for(let i=0;i<3;i++){
     const ax=add(d,Y,.19+.86*i).normalize()
     b.petal(o,ax,s,Y,l*(1-.08*i),l*(i===0? .279:.168),l*.145,i===0?C(0x264932):low,i===0?C(0xf88020):high)
    }
   }
  }
 }
 // Dense, low ground cover spills over the front lip of the bed. A few
 // broad purple leaves and blades of grass break up the green rhythm.
 function rosette(root,a,h,spread,c0,c1){
  for(let j=0;j<7;j++){
   const d=a+j*2.399,s=dir(d),bent=side(d),t=j/7,l=h*(1-.76*t)
   const length=spread*(.38+.75*t),w=r(.071,.124)
   b.blade(t=>add(add(add(root,Y,l*t+h*.22*sin(PI*t)),s,length*t),bent,.025*sin(t*PI)),d,5,w,c0,c1,r(.25,.46),r(-.42,.42),.79)
  }
 }
 function grass(root,height,c0,c1){
  const a=rnd()*tau
  for(let j=0;j<9;j++){
   const d=dir(a+j*2.4),s=side(a+j*2.4)
   const base=add(root,d,r(.015,.085)),h=r(.46,1)*height
   const mid=add(add(base,d,h*.18),Y,h*.65),tip=add(add(base,d,h*r(.39,.87)),Y,h)
   const k=b.vertex(add(base,s,-.021),c0)
   b.vertex(add(base,s,.021),c0)
   b.vertex(add(mid,s,-.025),mix(c0,c1,.61))
   b.vertex(add(mid,s,.025),mix(c0,c1,.61))
   b.vertex(tip,c1)
   b.idx.push(k,k+1,k+2,k+2,k+1,k+3,k+2,k+3,k+4)
  }
 }
 // Fan palms arch above the smaller tufts. The pinnae roll over
 // towards the distal end, exposing their lighter underside.
 function palm(pt,a,h){
  const bright=C(0x8dca6d),shade=C(0x185f49)
  for(let j=0;j<6;j++){
   const theta=a+j*2.399,axis=dir(theta),wing=side(theta)
   const height=h*(.86-.117*j),splay=.55+.13*j
   const curve=t=>add(add(pt,axis,splay*pow(t,1.6)),Y,height*t+.237*h*sin(t*PI)+h*.31*t)
   b.stalk(curve,10,.022,shade,blush)
   for(let i=0;i<14;i++){
    const s=.47+i*.0375,w=.35*pow(sin((s-.396)*PI/.609),.69)
    const color=mix(shade,bright,.3+.53*s)
    for(const sign of [-1,1]){
     const o=curve(s+.007*sign),along=add(wing.clone().multiplyScalar(sign*w),axis,w*.48)
     const m=add(add(o,along,.52),Y,.046)
     const end=add(add(o,along),Y,w*(-.27+.17*sin(i*1.2+j)))
     const index=b.vertex(o,shade)
     b.vertex(add(m,axis,.043),color)
     b.vertex(add(m,axis,-.043),color)
     b.vertex(add(end,axis,-.015),bright);b.vertex(add(end,axis,.012),color)
     b.idx.push(index,index+1,index+2,index+1,index+2,index+3,index+3,index+4,index+1)
    }
   }
  }
 }
 const sectors=10
 for(let j=0;j<sectors;j++){
  b=patch()
  const at=(s,d)=>dir(tau*(j+s)/sectors).multiplyScalar(d).setY(.444)
  const rise=p=>T.MathUtils.smoothstep(abs(p.x),p.z>0?3.43:3.97,5.4)
  for(let q=0;q<3;q++){
   const u=(q+r(.15,.85))/3,pt=at(u,r(8.84,9.05))
   const extra=rise(pt)
   if(extra>.04)tuft(pt,.61+extra*(q===1?r(2.45,2.88):r(1.32,2.33)),r(0,tau),9,true)
  }
  for(let q=0;q<8;q++){
   const pt=at((q+r(.03,.97))/8,r(8.33,9.15))
   tuft(pt,.55+rise(pt)*r(.39,.94),r(0,tau),8,false)
  }
  for(let q=0;q<5;q++){
   const pt=at((q+r(.13,.88))/5,r(8.33,8.68))
   fern(pt,.56+rise(pt)*r(.24,.62))
  }

  for(let q=0;q<3;q++){
   const u=(q+r(.21,.79))/3
   const type=(q+j)%3
   const h=type===1?1.28:type===0? .93:.79
   for(let k=0;k<3;k++){
    const pt=at(u+r(-.048,.048),r(8.29,8.53))
    flowerStem(pt,(.688+rise(pt)*h)*r(.78,1.01),r(0,tau),type)
   }
  }
  // Keep the distribution of large plants independent of the ground layer.
  const keepSeed=seed
  for(let q=0;q<38;q++){
   const back=q%2===1,pt=at((q+r(-.66,.66))/38,back?r(8.66,9.4):r(8.33,8.54))
   const royal=sin(pt.z*1.4+pt.x)>.57
   const c0=royal?C(0x32154a):C(0x0d3929)
   const c1=C(any(royal?[0x955dc3,0x8e487e,0xaa75a3,0x9b93cb]:[0x5eb273,0x91c681,0x73b26f,0x9db454,0x64954f,0x68bd95]))
   rosette(pt,r(0,tau),r(.27,.47)+rise(pt)*.134,r(.37,.51),c0,c1)
  }
  for(let q=0;q<76;q++){
   const pt=at(r(0,1),r(8.435,9.59))
   grass(pt,r(.195,.46)*(1+rise(pt)*.52),bottom,C(any([0xc6c689,0xb4ce5e,0x83aa36,0x6a986f,0x579e72])))
  }
  const canopy=at(.08,8.77)
  if(rise(canopy)>.97) palm(canopy,.3+j*1.31,2.2+.23*sin(j+2))
  seed=keepSeed
  const sector=new T.Mesh(b.build(),material)
  sector.name='Conservatory '+(j+1)
  sector.castShadow=true;sector.receiveShadow=true;sector.customDepthMaterial=depth
  group.add(sector)
 }
 const dust=[],gleam=[]
 for(let i=0;i<265;i++){
  const theta=r(0,tau),radius=r(2.9,9.55)
  dust.push(radius*cos(theta),r(.15,5.4),radius*sin(theta))
  gleam.push(rnd(),rnd())
 }
 const pollen=new T.BufferGeometry()
 pollen.setAttribute('position',new T.Float32BufferAttribute(dust,3))
 pollen.setAttribute('lightSeed',new T.Float32BufferAttribute(gleam,2))
 const shimmer=new T.ShaderMaterial({
  transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  uniforms:{time:uTime},
  vertexShader:`
   uniform float time;attribute vec2 lightSeed;varying float lightness;
   void main(){
    float a=time*.44+lightSeed.x*82.;
    vec3 p=position+vec3(sin(a),cos(a+position.z),sin(a+position.y))*.19;
    vec4 s=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*s;
    gl_PointSize=clamp((11.+20.*lightSeed.y)/max(.5,-s.z),1.,10.);
    lightness=(.32+.26*sin(2.*a))*smoothstep(.35,1.5,-s.z);
   }`,
  fragmentShader:`
   varying float lightness;
   void main(){
    vec2 p=gl_PointCoord-.5;
    gl_FragColor=vec4(2.2,1.6,.55,lightness*exp(-15.*dot(p,p)));
   }`
 })
 group.add(new T.Points(pollen,shimmer))
 return {group,update(t){uTime.value=t}}
}
