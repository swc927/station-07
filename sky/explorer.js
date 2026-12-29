// The Aerie field botanist. Local forward is -Z. Feet are on y=0.
// Rigid pieces share material batches inside individual moving joints.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
const {sin,cos,sqrt,acos,atan2,PI,abs,min,max}=Math
const V=T.Vector3,Q=T.Quaternion,A=new V(0,1,0),tau=PI*2,clamp=x=>max(0,min(1,x)),mix=(a,b,k)=>a+(b-a)*k
const gold=0xf3b75c, old=0xb47631, pale=0xffefc5, porcelain=0xfff3dd, smoke=0x303044, ink=0x261835
const plum=0x572c77, violet=0x9361b0, mauve=0x623979, leather=0x793c2b,honey=0xff9909,rust=0xd3500c
const px=[PI/2,0,0],pz=[0,0,PI/2]
function fiber() {
 const n=128,d=new Uint8Array(n*n)
 let seed=311
 for(let i=0;i<d.length;i++) {
  seed=Math.imul(seed,1664525)+1013904223|0
  d[i]=85+(seed>>>26)+((i+(i>>7))%4<2?17:-15)
 }
 const map=new T.DataTexture(d,n,n,T.RedFormat)
 map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter
 map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true
 map.repeat.set(3,2);map.needsUpdate=true
 return map
}

export function createExplorer(){
 const group=new T.Group();group.name='Aerie | Field botanist'
 const suit=new T.MeshStandardMaterial({vertexColors:true,metalness:.10,roughness:.62,bumpMap:fiber(),bumpScale:.00052})
 const shell=new T.MeshStandardMaterial({vertexColors:true,metalness:.33,roughness:.28})
 const brass=new T.MeshStandardMaterial({vertexColors:true,metalness:.79,roughness:.235})
 const glow=new T.MeshBasicMaterial({vertexColors:true})
 const batches=new Map()
 const m4=new T.Matrix4(),m3=new T.Matrix3(),p=new V(),c=new T.Color()
 function joint(parent,name,x,y,z){
  const node=new T.Group();node.name=name;parent.add(node);node.position.set(x,y,z);return node
 }
 let node
 // Per-part bake keeps field gear, straps and fasteners affordable.
 function add(mat,col,geo,x,y,z,s=[1,1,1],rot=[0,0,0]){
  if(!batches.has(node))batches.set(node,new Map())
  const b=batches.get(node)
  if(!b.has(mat))b.set(mat,{pos:[],normal:[],color:[],uv:[],idx:[]})
  const d=b.get(mat),offset=d.pos.length/3,attrs=geo.attributes
  const q=rot.isQuaternion?rot:new Q().setFromEuler(new T.Euler(...rot))
  m4.compose(new V(x,y,z),q,new V(...s));m3.getNormalMatrix(m4)
  if(typeof col==='number')c.setHex(col);else c.setRGB(...col)
  for(let i=0;i<attrs.position.count;i++){
   p.fromBufferAttribute(attrs.position,i).applyMatrix4(m4)
   d.pos.push(p.x,p.y,p.z)
   p.fromBufferAttribute(attrs.normal,i).applyNormalMatrix(m3)
   d.normal.push(p.x,p.y,p.z);d.color.push(c.r,c.g,c.b)
   d.uv.push(attrs.uv.getX(i),attrs.uv.getY(i))
  }
  if(geo.index)for(let i=0;i<geo.index.count;i++)d.idx.push(offset+geo.index.getX(i))
  else for(let i=0;i<attrs.position.count;i++)d.idx.push(offset+i)
 }
 const smooth=new T.SphereGeometry(1,20,13),bead=new T.SphereGeometry(1,9,6),cube=new T.BoxGeometry()
 function oval(mat,col,x,y,z,w,h,d,rot,geo=bead){add(mat,col,geo,x,y,z,[w,h,d],rot)}
 function box(mat,col,x,y,z,w,h,d,r=0,rot){
  const geo=r?new RoundedBoxGeometry(w,h,d,1,min(r,w/2,h/2,d/2)):cube
  add(mat,col,geo,x,y,z,r?undefined:[w,h,d],rot)
 }
 function rod(mat,col,x,y,z,r,h,rot,ratio=1,n=16){
  add(mat,col,new T.CylinderGeometry(r,r*ratio,h,n),x,y,z,undefined,rot)
 }
 function band(mat,col,x,y,z,r,t,ratio=1,angle=0){
  add(mat,col,new T.TorusGeometry(r,t,6,24),x,y,z,[1,ratio,1],[PI/2,0,angle])
 }
 function cord(mat,col,points,r=.006,n=14){
  add(mat,col,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a=>new V(...a))),n,r,6),0,0,0)
 }
 // Cross sections [height, half-width, half-depth, optional Z offset].
 function form(mat,col,sections,n=18,power=1){
  const pos=[],uv=[],idx=[]
  const shaped=f=>Math.sign(f)*abs(f)**power
  for(let j=0;j<sections.length;j++){
   const [y,w,d,z=0]=sections[j]
   for(let i=0;i<=n;i++){
    const a=tau*(i%n)/n
    pos.push(w*shaped(sin(a)),y,z+d*shaped(cos(a)));uv.push(i/n,j/(sections.length-1))
    if(j&&i){
     const k=j*(n+1)+i
     idx.push(k-n-2,k-n-1,k-1,k-n-1,k,k-1)
    }
   }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals()
  const normals=geo.attributes.normal
  for(let j=0;j<sections.length;j++){
   const i=j*(n+1),v=new V().fromBufferAttribute(normals,i).add(new V().fromBufferAttribute(normals,i+n)).normalize()
   normals.setXYZ(i,v.x,v.y,v.z);normals.setXYZ(i+n,v.x,v.y,v.z)
  }
  add(mat,col,geo,0,0,0)
 }
 const hips=node=joint(group,'Hips',0,.917,0)
 oval(suit,ink,0,.015,0,.174,.129,.127,undefined,smooth)
 form(suit,plum,[[-.044,.163,.119],[.008,.182,.133],[.057,.164,.117],[.112,.139,.1]])
 form(suit,leather,[[.02,.184,.132],[.087,.174,.134]],26,.92)
 for(const y of [.028,.08])band(brass,gold,0,y,0,.184,.003,.76)
 box(brass,gold,0,.055,-.14,.105,.071,.018,.006)
 box(shell,ink,0,.055,-.151,.065,.046,.012,.004)
 box(brass,gold,0,.055,-.159,.024,.024,.005,0,[0,0,.785])
 for(const side of [-1,1]){
  box(suit,leather,.178*side,.009,.031,.071,.15,.107,.016,[.04,0,.09*side])
  box(shell,old,.213*side,.045,.033,.017,.045,.111,.007)
  box(brass,gold,.224*side,.037,.03,.008,.027,.034)
  box(suit,leather,.119*side,.039,-.111,.078,.09,.039,.01,[0,-side*.48,0])
  box(brass,gold,.126*side,.05,-.131,.031,.014,.008,0,[0,-side*.48,0])
  for(let k=0;k<2;k++)box(brass,gold,side*(.048+.057*k),.056,.138-k*.017,.023,.06,.012)
 }
 const chest=node=joint(hips,'Thorax',0,.068,0)
 form(suit,ink,[[-.007,.14,.12],[.1,.126,.09],[.184,.144,.094],[.316,.184,.126],[.389,.131,.095]],20)
 for(let j=0;j<3;j++)form(suit,j===0?mauve:plum,[[.012+j*.04,.151+j*.004,.121],[.051+j*.04,.146+j*.004,.115]])
 form(shell,porcelain,[[.11,.159,.122],[.14,.164,.115],[.234,.186,.142,-.006],[.294,.203,.134],[.334,.193,.113],[.379,.124,.093],[.386,.081,.075]],24,.91)
 band(brass,gold,0,.136,0,.162,.006,.729)
 for(const side of [-1,1]){
  const s=side
  cord(suit,leather,[[s*.14,.135,.057],[s*.147,.29,.083],[s*.135,.369,.022],[s*.144,.34,-.08],[s*.124,.254,-.124],[s*.126,.139,-.083]],.023,22)
  box(brass,gold,s*.127,.226,-.137,.052,.064,.015,.005,[.2,-s*.36,.02])
  box(suit,leather,s*.13,.235,-.143,.032,.045,.012,0,[.2,-s*.36,.02])
  box(brass,gold,s*.131,.233,-.15,.042,.009,.011,0,[.2,-s*.36,.02])
  cord(brass,gold,[[s*.022,.163,-.135],[s*.081,.177,-.129],[s*.112,.193,-.121]],.0035)
 }
 for(let j=0;j<16;j++){
  const a=tau*j/16
  box(brass,gold,.062*sin(a),.233+.062*cos(a),-.165,.004,.01,.006,0,[0,0,-a])
 }
 rod(brass,gold,0,.233,-.154,.065,.018,px,1,32)
 rod(shell,plum,0,.233,-.165,.054,.01,px,1,32)
 box(brass,gold,0,.233,-.174,.046,.046,.008,.003,[0,0,.785])
 box(glow,[.75,2.4,1.4],0,.233,-.181,.025,.025,.007,0,[0,0,.785])
 // Portable greenhouse with protective rails, ceramic shell and a lit seed.
 box(suit,ink,0,.19,.136,.329,.359,.128,.035)
 box(brass,old,0,.179,.181,.331,.324,.099,.031)
 box(shell,porcelain,0,.202,.202,.322,.309,.108,.031)
 box(shell,plum,0,.201,.252,.225,.281,.063,.028)
 box(brass,gold,0,.199,.279,.167,.269,.031,.015)
 box(shell,ink,0,.199,.294,.145,.254,.025,.012)
 for(const s of [-1,1]){
  rod(brass,old,s*.143,.193,.224,.044,.209)
  rod(shell,plum,s*.143,.199,.228,.043,.137)
  for(let j=0;j<3;j++)rod(brass,gold,s*.143,.16+j*.035,.228,.044,.007)
  for(const y of [.086,.294])rod(brass,gold,s*.143,y,.224,.045,.026)
  rod(glow,[.8,2.3,1.4],s*.143,.064,.224,.034,.017)
  rod(shell,ink,s*.143,.048,.224,.035,.024,undefined,.8)
  cord(brass,gold,[[s*.113,.077,.272],[s*.106,.088,.295],[s*.106,.308,.295],[s*.104,.331,.266]],.007)
  for(const y of [.092,.289])rod(brass,pale,s*.104,y,.297,.01,.008,px,1,8)
 }
 rod(glow,[.11,1.5,.93],0,.201,.305,.051,.154,undefined,1,24)
 for(const y of [.119,.282]){
  rod(brass,gold,0,y,.307,.063,.027,undefined,1,24)
  rod(shell,ink,0,y+(y<.2?-.024:.024),.304,.05,.021)
 }
 for(const s of [-1,1]){
  oval(shell,0x0b7a6d,.018*s,.202+s*.015,.353,.013,.039,.009,[0,0,-s*.56])
  rod(brass,gold,.049*s,.202,.334,.004,.17)
 }
 box(brass,gold,0,.178,.361,.005,.043,.006)
 for(let j=0;j<4;j++)box(shell,ink,0,.052+j*.01,.251,.086,.005,.021)
 for(let k=0;k<6;k++){
  const y=.144+k*.022
  box(brass,pale,-.037,y,.346,k%2?.009:.015,.002,.007)
  box(brass,pale,.037,y,.346,k%2?.009:.015,.002,.007)
 }
 for(const s of [-1,1]){
  cord(suit,leather,[[s*.122,.052,.238],[s*.168,.069,.252],[s*.187,.097,.222],[s*.189,.214,.195],[s*.188,.29,.21],[s*.165,.334,.209],[s*.102,.349,.205]],.009,24)
  for(let i=0;i<5;i++)box(shell,i<4?old:plum,s*.143,.111+i*.013,.272,.026,.003,.003)
  for(let i=0;i<4;i++)rod(brass,pale,s*.113,.112+i*.052,.29,.004,.007,px,1,8)
 }
 // Layered neck seal and woven saffron scarf.
 rod(suit,ink,0,.395,0,.098,.118)
 for(let k=0;k<4;k++){
  add(suit,[rust,honey,0xffb913,0xeb6a00][k],new T.TorusGeometry(.133-.004*k,.038,9,30),0,.377+k*.024,-.01,[1.13,1,1],[1.36+.14*k,.06,-.07])
 }
 oval(suit,honey,-.103,.408,.111,.069,.053,.05)
 const head=node=joint(chest,'Helmet',0,.595,-.022)
 // Sun-glass, pearl ceramic and brass fittings.
 oval(shell,porcelain,0,0,.013,.174,.186,.173,undefined,new T.SphereGeometry(1,32,23))
 for(const [r,y,z,col,m] of [[.167,.006,-.047,gold,brass],[.165,.006,-.056,ink,shell],[.164,.006,-.062,gold,brass]]){
  add(m,col,new T.TorusGeometry(r,.009,8,42),0,y,z,[1,1.024,1])
 }
 const visorMat=new T.MeshStandardMaterial({metalness:.79,roughness:.124,vertexColors:true,envMapIntensity:1.25})
 const visorGeo=new T.SphereGeometry(1,42,26,0,tau,0,PI*.502)
 const clr=[],vcolor=new T.Color()
 const grad=[0x311431,0x79304e,0xe97630,0xffd77d,0xf5b13e,0xa35530]
 for(let i=0;i<visorGeo.attributes.position.count;i++){
  const a=clamp((visorGeo.attributes.position.getZ(i)+1)/2)*4.999
  vcolor.set(grad[a|0]).lerp(new T.Color(grad[(a|0)+1]),a%1);clr.push(vcolor.r,vcolor.g,vcolor.b)
 }
 visorGeo.setAttribute('color',new T.Float32BufferAttribute(clr,3))
 const visor=new T.Mesh(visorGeo,visorMat);visor.rotation.x=-PI/2;visor.scale.set(.161,.154,.165);visor.position.set(0,.006,-.064)
 visor.castShadow=visor.receiveShadow=true;head.add(visor)
 cord(brass,gold,[[0,.168,-.038],[0,.19,.015],[0,.15,.112],[0,.054,.182],[0,-.04,.187],[0,-.106,.158]],.009,18)
 for(const s of [-1,1]){
  cord(shell,plum,[[s*.156,.006,.044],[s*.117,-.021,.147],[s*.031,-.031,.189],[0,-.033,.194]],.018)
  cord(brass,gold,[[s*.15,.036,.057],[s*.11,.008,.148],[s*.03,-.003,.189],[0,-.005,.194]],.004)
  for(const [x,r,d,m,col] of [[.163,.081,.031,suit,ink],[.18,.075,.024,brass,gold],[.195,.067,.013,shell,plum],[.203,.043,.014,brass,gold],[.211,.034,.009,shell,porcelain],[.218,.017,.006,brass,old]])rod(m,col,s*x,0,.024,r,d,pz,1,22)
  for(let j=0;j<12;j++){
   const ang=j*PI/6
   rod(brass,gold,s*.205,.053*cos(ang),.024+.053*sin(ang),.003,.006,pz,1,8)
  }
  for(let j=0;j<4;j++){
   const start=new V(s*(.182+j*.001),.043,.019+j*.013)
   const end=new V(s*(.252+.007*j),.226-.044*j,.073+j*.044)
   const mid=start.clone().lerp(end,.5),q=new Q().setFromUnitVectors(A,end.clone().sub(start).normalize())
   oval(brass,gold,mid.x,mid.y,mid.z,.011,end.distanceTo(start)*.54,.022,q)
   oval(shell,j%2?porcelain:0xffd785,mid.x+s*.005,mid.y,mid.z,.009,end.distanceTo(start)*.47,.018,q)
  }
 }
 rod(brass,gold,0,-.017,.195,.035,.013,px)
 rod(shell,plum,0,-.017,.205,.026,.01,px)
 box(glow,[1.8,1.17,.25],0,-.017,.213,.019,.019,.004,0,[0,0,.785])
 const sides=[]
 for(const s of [-1,1]){
  const shoulder=node=joint(chest,'Shoulder',s*.216,.307,0)
  oval(suit,ink,0,-.026,0,.072,.074,.078)
  form(suit,plum,[[-.272,.055,.057],[-.236,.066,.061],[-.216,.064,.068],[-.169,.076,.076],[-.138,.072,.074],[-.037,.069,.072]],14)
  form(shell,porcelain,[[-.101,.072,.086],[-.089,.083,.095],[-.035,.093,.103],[.008,.09,.089],[.041,.07,.065],[.063,.043,.039],[.072,.002,.002]],18)
  band(brass,gold,0,-.092,0,.079,.006,1.14)
  rod(brass,gold,s*.087,-.028,0,.038,.009,pz)
  rod(shell,plum,s*.093,-.028,0,.028,.007,pz)
  box(brass,gold,s*.099,-.028,0,.006,.026,.026,0,[.785,0,0])
  rod(suit,leather,0,-.162,0,.084,.038,undefined,1,24)
  box(brass,gold,s*.085,-.16,0,.009,.026,.053)
  for(const y of [-.177,-.147])band(suit,old,0,y,0,.084,.0017)
  for(let j=-2;j<=2;j++){
   const ang=j*.49
   rod(brass,gold,s*.089*cos(ang),-.067,.096*sin(ang),.004,.008,new Q().setFromUnitVectors(A,new V(s*cos(ang),0,sin(ang))),1,8)
  }
  for(let j=0;j<3;j++)band(suit,mauve,0,-.216-.017*j,0,.064-.003*j,.006)
  const elbow=node=joint(shoulder,'Elbow',0,-.31,0)
  oval(suit,ink,0,.001,0,.058,.064,.056)
  rod(suit,ink,0,.028,0,.061,.036)
  oval(brass,old,0,-.013,.047,.053,.065,.031)
  form(shell,porcelain,[[-.22,.043,.04],[-.182,.051,.051],[-.095,.072,.069],[-.038,.068,.068],[-.023,.054,.055]],14)
  for(const y of [-.06,-.187])band(brass,gold,0,y,0,y===-.06?.07:.051,.005)
  rod(shell,ink,0,-.21,0,.053,.043,undefined,.96)
  rod(brass,gold,0,-.233,0,.053,.019)
  box(shell,plum,s*.061,-.131,0,.024,.095,.068,.008)
  box(brass,gold,s*.074,-.128,0,.009,.081,.049)
  for(let j=0;j<3;j++)box(glow,[.65,2.3,1.65],s*.08,-.105-.022*j,0,.005,.009,.028)
  const hand=node=joint(elbow,'Hand',0,-.245,0)
  oval(suit,ink,0,-.034,0,.037,.063,.052)
  box(suit,plum,s*.025,-.043,0,.022,.067,.081,.009)
  for(let k=0;k<4;k++){
   const h=k===3?.031:.041
   oval(suit,smoke,-s*.002,-.068-h*.63,k*.022-.035,.013,h,.012,[0,0,-s*.22])
   oval(suit,ink,-s*.018,-.08-h*1.04,k*.022-.035,.013,.027,.012,[0,0,-s*.62])
  }
  oval(suit,ink,-s*.019,-.048,-.049,.019,.044,.017,[-.38,0,-s*.23])
  const thigh=node=joint(hips,'Thigh',s*.095,0,0)
  form(suit,plum,[[-.402,.064,.067],[-.362,.073,.069],[-.278,.083,.085],[-.191,.093,.098,-.003],[-.109,.094,.101],[-.035,.094,.099],[.029,.075,.085]],18,.9)
  for(const y of [-.278,-.312,-.345])band(suit,mauve,0,y,0,.083+(y+.278)*.12,.005)
  cord(suit,violet,[[s*.093,-.055,.038],[s*.091,-.18,.038],[s*.078,-.279,.03],[s*.066,-.354,.02]],.004)
  for(const y of [-.155,-.253]){
   const r=y===-.155?.109:.101
   form(suit,leather,[[y-.018,r-.011,r,-.002],[y+.018,r-.008,r+.002,-.002]],20,.9)
   for(const k of [-1,1])band(suit,old,0,y+k*.012,-.002,r-.009,.0015,1.12)
  }
  box(shell,porcelain,s*.102,-.207,0,.049,.166,.125,.021,[0,0,-s*.1])
  box(brass,gold,s*.128,-.208,0,.008,.115,.091,.003,[0,0,-s*.1])
  box(shell,plum,s*.132,-.208,0,.008,.105,.077,.003,[0,0,-s*.1])
  for(let j=0;j<3;j++)box(brass,pale,s*.135,-.173-j*.019,0,.012,.005,.049)
  const knee=node=joint(thigh,'Knee',0,-.435,0)
  oval(suit,ink,0,0,0,.064,.071,.066)
  rod(suit,ink,0,.017,0,.071,.046)
  oval(shell,porcelain,0,-.013,-.054,.075,.081,.05)
  rod(brass,gold,s*.071,0,-.003,.032,.012,pz)
  rod(shell,plum,s*.079,0,-.003,.021,.01,pz)
  form(suit,plum,[[-.41,.065,.068],[-.339,.064,.073],[-.21,.069,.087,.015],[-.14,.078,.089,.02],[-.079,.067,.072],[-.031,.067,.062]],16)
  form(shell,porcelain,[[-.313,.066,.076],[-.281,.071,.081],[-.178,.081,.092,.012],[-.103,.085,.095,.012],[-.094,.074,.082,.009]],16,.86)
  band(brass,gold,0,-.113,.013,.087,.006,1.111)
  band(brass,old,0,-.293,0,.071,.006,1.125)
  box(suit,leather,0,-.192,.096,.052,.17,.019,.008,[.114,0,0])
  box(brass,gold,0,-.152,.112,.041,.032,.009)
  for(let j=0;j<3;j++)band(suit,ink,0,-.33-j*.023,0,.066,.009,1.1)
  const ankle=node=joint(knee,'Ankle',0,-.405,0)
  // Trapezoid tread, rising toe and rounded heel.
  form(suit,ink,[[-.101,.001,.001,-.06],[-.101,.073,.139,-.06],[-.085,.078,.149,-.067],[-.066,.078,.149,-.067]],16,.62)
  form(suit,leather,[[-.069,.078,.146,-.064],[-.055,.077,.143,-.063],[-.032,.073,.117,-.06],[.005,.063,.094,-.027],[.027,.061,.078,-.006]],18,.6)
  form(shell,porcelain,[[-.062,.079,.076,-.143],[-.039,.078,.074,-.143],[-.019,.074,.061,-.143],[-.005,.064,.057,-.138],[.002,.042,.04,-.132],[.005,.002,.002,-.129]],18,.69)
  for(let i=0;i<3;i++)box(brass,gold,0,.021+i*.009,-.105+i*.018,.111,.008,.011,.002,[-.4,0,0])
  box(suit,ink,0,.008,-.095,.095,.022,.069,.009,[-.48,0,0])
  form(shell,plum,[[-.057,.079,.103,-.013],[-.023,.082,.096,-.009],[.029,.076,.082],[.054,.073,.077]],14,.74)
  band(brass,gold,0,.043,0,.077,.006,1.085)
  box(brass,gold,0,-.02,.083,.103,.039,.014,.005)
  box(shell,ink,0,-.019,.09,.082,.025,.005)
  for(const k of [-1,1])box(glow,[1.9,1.13,.21],k*.018,-.019,.096,.023,.011,.003)
  for(let j=0;j<6;j++)box(suit,smoke,0,-.094,.052-.042*j,.129,.018,.018)
  sides.push({s,thigh,knee,ankle,shoulder,elbow,hand})
 }
 for(const [part,finishes] of batches){
  for(const [mat,d] of finishes){
   const geo=new T.BufferGeometry()
   for(const [a,b,n] of [['position','pos',3],['normal','normal',3],['uv','uv',2],['color','color',3]])geo.setAttribute(a,new T.Float32BufferAttribute(d[b],n))
   geo.setIndex(d.idx)
   const mesh=new T.Mesh(geo,mat);mesh.castShadow=mesh.receiveShadow=true
   part.add(mesh)
  }
 }
 batches.clear()

 // Ruled silk strips. Different edge weights and wavelengths keep the two tails distinct.
 const silk=new T.MeshStandardMaterial({side:T.DoubleSide,vertexColors:true,roughness:.58,metalness:.08})
 function streamer(n){
  const geom=new T.BufferGeometry(),indices=[],colors=[],count=39
  const texture=[rust,0xffcc40,0xff9413,0xffb416,0xff8e06,0xffbd32,rust]
  for(let i=0;i<=count;i++)for(let j=0;j<7;j++){
   const k=i*7+j
   if(i>0&&j>0)indices.push(k-8,k-1,k,k-8,k,k-7)
   const col=(i===32||i===35||i===36)?0xffecb2:(i===33||i===37?0x823660:texture[j])
   c.setHex(col);colors.push(c.r,c.g,c.b)
  }
  const geoPos=new T.Float32BufferAttribute(new Float32Array(colors.length),3)
  geom.setAttribute('position',geoPos);geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));geom.setIndex(indices)
  const mesh=new T.Mesh(geom,silk);mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=true;chest.add(mesh)
  return (t,sprint,turn,flying)=>{
   const wind=sprint+.38*flying
   const q=t*(2.2+n*.63)
   for(let i=0;i<=count;i++){
    const k=i/count,u=k*(n?.77:1),wave=sin(9*u-q+n*1.3),sway=sin(6*u-q*.7+n)
    const x=-.103-.193*(1-Math.exp(-10*u))+(.087*wave-.16*turn-.149*n)*u
    const y=.414-.084*sin(u*3.5)-u*(.762-.43*wind)+.037*u*wave
    const z=.124+.18*(1-Math.exp(-7*u))+.17*u+.043*sway*u+(.427*wind+.065*n)*u
    for(let j=0;j<7;j++){
     const f=(j-3)/3,width=(n?.044:.071)*(.59+.49*sin(k*2.43))
     const a=.135*sway+n*.14+wind*.47,fold=(n?.006:.013)*cos(f*4.42+wave)
     const notch=clamp((k-.82)/.18)*abs(f)*.028
     geoPos.setXYZ(i*7+j,x+width*f*cos(a),y+width*f*sin(a)-notch,z+fold+notch*.44)
    }
   }
   geoPos.needsUpdate=true;geom.computeVertexNormals()
  }
 }
 const tails=[streamer(0),streamer(1)]
 let phase=0,previous=0
 function update(t,state={}){
  const {speed=0,distance=0,air=false,vy=0,action=0,turn=0}=state
  const run=clamp((speed-2.08)/2.65),move=clamp(speed/1.2),stride=mix(1.28,2.5,run)
  const travel=distance-previous
  previous=distance
  if(travel>=0)phase=(phase+travel/stride)%1
  const rise=clamp(vy*.18+.5),lean=max(-1,min(1,turn*.27))
  const strideWave=sin(phase*tau),walkBob=-cos(phase*2*tau+.14-run*1.9)
  let hipHeight=air?.895:mix(.915+.003*sin(2*t),mix(.884+.027*walkBob,.891+.058*walkBob,run),move)
  hips.position.set(.008*sin(t*1.15)*(1-move)+.012*strideWave*move,hipHeight,0)
  // Rotate chest rather than hip joints so the measured foot positions stay grounded.
  chest.rotation.set(-.019-.144*run-.029*move-.061*action-.04*Number(air),.14*strideWave*move+.035*sin(t*.87)+action*.17,.018*sin(t*1.12)-.083*lean)
  head.rotation.set(.012*cos(t*1.2)+.117*run-.08*action,-chest.rotation.y*.78+.125*sin(t*.57)*(1-move)+.23*lean,.02*sin(t*1.66)-chest.rotation.z*.41)
  for(const part of sides){
   const {s}=part
   const a=(phase+(s>0?.5:0))%1,stance=mix(.5,.29,run),swing=clamp((a-stance)/(1-stance))
   let y=0,z=0,footPitch=0,bend=0,angle=0
   if(air){
    angle=s>0?.68+.46*rise:-.26-.23*rise
    bend=s>0?-.68-.54*rise:-1.19+.27*rise
    footPitch=-.66+.22*rise
   }else{
    const stepLength=stance*stride
    if(a<stance){
     const left=a/stance
     z=(left-.5)*stepLength
     footPitch=.135*clamp(1-4*left)-.35*clamp((left-.77)/.23)
    }else{
     const ease=swing*swing*(3-2*swing)
     z=(.5-ease)*stepLength+.076*sin(swing*tau)
     footPitch=mix(-.35,.135,ease)-(.35+run*.48)*sin(PI*swing)
     y+=move*(.092+.23*run)*sin(swing*PI)
    }
    z*=move;footPitch*=move
    // Bottom envelope of tread, heel and rising toe, including foot pitch.
    const f=sin(footPitch),g=cos(footPitch)
    y+=max(.103*g-.167*f,.103*g+.061*f,.101*g-.199*f,.101*g+.079*f,.085*g-.216*f)
    hipHeight=min(hipHeight,y+sqrt(max(0,.83995**2-z*z)))
   }
   Object.assign(part,{y,z,footPitch,bend,angle})
  }
  hips.position.y=hipHeight
  for(const part of sides){
   const {s,thigh,knee,ankle,shoulder,elbow,hand,y,z,footPitch}=part
   const a=(phase+(s>0?.5:0))%1
   let {bend,angle}=part
   if(!air){
    const h=hipHeight-y,d=min(.839999,sqrt(h*h+z*z))
    bend=-acos((d*d-.435*.435-.405*.405)/(2*.435*.405))
    angle=atan2(-z,h)+acos((d*d+.435*.435-.405*.405)/(2*d*.435))
   }
   thigh.rotation.x=angle;knee.rotation.x=bend;ankle.rotation.x=footPitch-bend-angle
   const reach=s>0?clamp(action):0
   const arm=air?s*-.65:(.1+cos(a*tau+.42*run)*(.4+run*.39))*move
   shoulder.rotation.set(mix(-.12-arm-.053*sin(1.8*t+s),1.065,reach),.072*s,s*(.102+.07*run+.32*Number(air)+.18*reach))
   elbow.rotation.x=mix(.25+.83*run+.13*move+.38*Number(air),.47,reach)
   hand.rotation.x=reach*.09
  }
  tails.forEach(fn=>fn(t,.28*move+.63*run,lean,Number(air)))
 }
 update(0)
 return {group,update}
}
