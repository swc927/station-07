// Armoured operator. Local forward is -Z. Feet are on y=0.
// Rigid pieces share material batches inside individual moving joints.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
const {sin,cos,sqrt,acos,atan2,PI,abs,min,max}=Math
const V=T.Vector3,Q=T.Quaternion,A=new V(0,1,0),tau=PI*2,clamp=x=>max(0,min(1,x)),mix=(a,b,k)=>a+(b-a)*k

const steel=0xa8b5c2, gun=0x455165, pale=0xe5f4ff, shellDark=0x323d4b, smoke=0x262c34, ink=0x0e131c
const coal=0x212938, seam=0x566275, rubber=0x19202d, web=0x2c3341
const scarlet=0xd31c48, white=0xdee3e1, ice=[.023,2.7,3.9], red=[4.3,.006,.141]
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
 const group=new T.Group();group.name='Relay | Operator 09'
 const suit=new T.MeshStandardMaterial({vertexColors:true,metalness:.10,roughness:.62,bumpMap:fiber(),bumpScale:.00052})
 const shell=new T.MeshStandardMaterial({vertexColors:true,metalness:.38,roughness:.36,bumpMap:fiber(),bumpScale:.00019})
 const alloy=new T.MeshStandardMaterial({vertexColors:true,metalness:.54,roughness:.29})
 const glow=new T.MeshBasicMaterial({vertexColors:true})
 const batches=new Map()
 const m4=new T.Matrix4(),m3=new T.Matrix3(),p=new V(),c=new T.Color()
 function joint(parent,name,x,y,z){
  const node=new T.Group();node.name=name;parent.add(node);node.position.set(x,y,z);return node
 }
 let node
 // Bake hardware, straps and fasteners into a few material batches per joint.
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
 form(suit,coal,[[-.044,.163,.119],[.008,.182,.133],[.057,.164,.117],[.112,.139,.1]])
 form(suit,web,[[.02,.184,.132],[.087,.174,.134]],26,.92)
 for(const y of [.028,.08])band(alloy,steel,0,y,0,.184,.003,.76)
 box(alloy,steel,0,.055,-.14,.105,.071,.018,.006)
 box(shell,ink,0,.055,-.151,.065,.046,.012,.004)
 box(alloy,steel,0,.055,-.159,.024,.024,.005,0,[0,0,.785])
 for(const side of [-1,1]){
  box(suit,web,.178*side,.009,.031,.071,.15,.107,.016,[.04,0,.09*side])
  box(shell,gun,.213*side,.045,.033,.017,.045,.111,.007)
  box(alloy,steel,.224*side,.037,.03,.008,.027,.034)
  box(suit,web,.119*side,.039,-.111,.078,.09,.039,.01,[0,-side*.48,0])
  box(alloy,steel,.126*side,.05,-.131,.031,.014,.008,0,[0,-side*.48,0])
  for(let k=0;k<2;k++)box(alloy,steel,side*(.048+.057*k),.056,.138-k*.017,.023,.06,.012)
 }
 const chest=node=joint(hips,'Thorax',0,.068,0)
 form(suit,ink,[[-.007,.14,.12],[.1,.126,.09],[.184,.144,.094],[.316,.184,.126],[.389,.131,.095]],20)
 for(let j=0;j<3;j++)form(suit,j===0?rubber:coal,[[.012+j*.04,.151+j*.004,.121],[.051+j*.04,.146+j*.004,.115]])
 form(shell,shellDark,[[.11,.159,.122],[.14,.164,.115],[.234,.186,.142,-.006],[.294,.203,.134],[.334,.193,.113],[.379,.124,.093],[.386,.081,.075]],24,.91)
 band(alloy,steel,0,.136,0,.162,.006,.729)
 for(const side of [-1,1]){
  const s=side
  cord(suit,web,[[s*.14,.135,.057],[s*.147,.29,.083],[s*.135,.369,.022],[s*.144,.34,-.08],[s*.124,.254,-.124],[s*.126,.139,-.083]],.023,22)
  box(alloy,steel,s*.127,.226,-.137,.052,.064,.015,.005,[.2,-s*.36,.02])
  box(suit,web,s*.13,.235,-.143,.032,.045,.012,0,[.2,-s*.36,.02])
  box(alloy,steel,s*.131,.233,-.15,.042,.009,.011,0,[.2,-s*.36,.02])
  cord(alloy,steel,[[s*.022,.163,-.135],[s*.081,.177,-.129],[s*.112,.193,-.121]],.0035)
 }
 // Chest socket, optical coupler and folded vents.
 box(shell,gun,0,.243,-.136,.174,.156,.051,.017)
 box(shell,ink,0,.24,-.164,.148,.137,.024,.009)
 rod(alloy,gun,0,.259,-.178,.043,.011,px,1,12)
 rod(glow,red,0,.259,-.185,.033,.006,px,1,22)
 rod(shell,ink,0,.259,-.188,.028,.007,px,1,22)
 rod(alloy,steel,0,.259,-.193,.018,.006,px,1,7)
 rod(glow,ice,0,.259,-.197,.01,.003,px,1,18)
 for(let j=0;j<3;j++)box(shell,gun,0,.186+.011*j,-.179,.095,.006,.009,0,[.34,0,0])
 for(const s of [-1,1]){
  for(let j=0;j<3;j++)box(glow,j===2?ice:red,.055*s,.242+j*.017,-.178,.008,.009,.007)
  for(let j=0;j<4;j++)box(shell,gun,.076*s,.04+j*.021,-.108,.091,.012,.028,0,[-.2,-s*.38,0])
  box(shell,gun,.121*s,.301,-.124,.057,.066,.027,.009,[.25,-s*.48,.05])
  for(let j=0;j<4;j++)box(shell,ink,.127*s,.285+j*.012,-.141+j*.003,.045,.007,.006,0,[.25,-s*.48,0])
  for(let j=0;j<2;j++)rod(alloy,steel,.066*s,.183+j*.113,-.177,.004,.005,px,1,6)
 }
 // Side-strapped power cells flank a liquid-cooled dorsal spine.
 box(suit,ink,0,.2,.128,.334,.331,.111,.03)
 box(shell,gun,0,.193,.159,.319,.335,.096,.031)
 box(shell,ink,0,.204,.176,.307,.302,.102,.025)
 box(alloy,shellDark,0,.22,.191,.223,.292,.117,.016)
 box(shell,ink,0,.191,.238,.173,.322,.068,.015)
 for(const s of [-1,1]){
  box(alloy,steel,s*.085,.21,.255,.013,.257,.028,.005)
  box(shell,s>0?gun:white,.132*s,.223,.212,.089,.255,.105,.014)
  box(shell,ink,.134*s,.225,.257,.071,.24,.026,.006)
  box(alloy,gun,.134*s,.254,.273,.059,.104,.011,.004)
  for(let i=0;i<8;i++)box(shell,ink,.134*s,.215+i*.011,.279,.047,.006,.004,0,[.29,0,0])
  for(let i=0;i<3;i++)box(glow,i===0?ice:red,s*(.116+.017*i),.321,.274,.01,.011,.007)
  for(let i=0;i<5;i++)box(alloy,i<2?scarlet:steel,.131*s,.127+.013*i,.273,.046,.007,.008,0,[0,0,s*.22])
  box(shell,ink,.133*s,.104,.231,.081,.085,.077,.012)
  rod(alloy,steel,.135*s,.064,.233,.029,.021)
  rod(shell,ink,.135*s,.045,.233,.023,.022)
  cord(suit,ink,[[s*.135,.044,.233],[s*.131,.01,.224],[s*.098,-.008,.195],[s*.071,-.005,.131]],.014)
  cord(shell,scarlet,[[s*.143,.044,.233],[s*.14,.009,.224],[s*.105,-.017,.195],[s*.081,-.015,.131]],.005)
  cord(alloy,gun,[[s*.092,.359,.183],[s*.151,.359,.233],[s*.182,.315,.252],[s*.185,.175,.233],[s*.161,.097,.233]],.009)
  cord(suit,ink,[[s*.097,.359,.19],[s*.154,.359,.243],[s*.176,.318,.258],[s*.177,.173,.252],[s*.156,.111,.236]],.006)
  for(let j=0;j<4;j++)rod(alloy,steel,.134*s,.206+j*.021,.17,.046,.01,undefined,1,12)
  for(const y of [.068,.198,.34])rod(alloy,pale,s*.086,y,.27,.006,.009,px,1,6)
 }
 // Vertical telemetry bars below the collar, framed with alternating metal fins.
 box(shell,gun,0,.144,.273,.137,.214,.041,.013)
 box(shell,ink,0,.146,.291,.113,.194,.026,.009)
 for(let j=0;j<7;j++){
  const y=.073+j*.024,w=.051+.029*sin(.45*j)
  box(alloy,gun,0,y,.303,w+.026,.019,.018,.004)
  box(glow,ice,0,y,.314,w,.011,.004)
  for(const s of [-1,1])box(shell,j===6?scarlet:steel,s*.058,y,.304,.015,.012,.008)
 }
 for(const s of [-1,1]){
  box(shell,coal,s*.06,.145,.309,.019,.169,.012,.004)
  for(const y of [.076,.209])rod(alloy,steel,s*.059,y,.316,.005,.004,px,1,6)
 }
 box(shell,shellDark,0,.302,.247,.163,.109,.066,.016)
 box(shell,ink,0,.302,.275,.139,.084,.021,.007)
 box(glow,red,0,.354,.277,.093,.006,.009)
 // Milled unit numerals 09. The right digit has a square bowl and angled tail.
 for(const [x,y,w,h] of [
  [-.027,.325,.032,.009],[-.027,.28,.032,.009],[-.043,.303,.009,.051],[-.011,.303,.009,.051],
  [.023,.325,.032,.009],[.023,.303,.032,.009],[.007,.314,.009,.029],[.039,.311,.009,.034],[.021,.28,.029,.009]
 ])box(alloy,white,x,y,.287,w,h,.005)
 box(alloy,white,.035,.289,.287,.009,.023,.005,0,[0,0,-.41])
 for(let i=0;i<3;i++)box(glow,red,.056,.312-i*.012,.287,.006,.006,.003)
 // Armored neck ring, trapezius guards and electrical insulation.
 rod(suit,ink,0,.409,0,.095,.142)
 for(let i=0;i<6;i++)rod(shell,i===1?gun:rubber,0,.388+.012*i,0,.103,.009)
 form(shell,coal,[[.337,.187,.125],[.357,.167,.141],[.391,.149,.133],[.412,.134,.122],[.412,.096,.098]],24,.86)
 band(alloy,gun,0,.409,0,.132,.007,.927)
 for(const s of [-1,1]){
  box(shell,gun,s*.188,.347,.004,.055,.06,.147,.014,[0,0,s*.12])
  for(let i=0;i<3;i++)box(glow,red,s*.188,.379,.029-.031*i,.027,.004,.013)
  for(let i=0;i<3;i++)cord(suit,ink,[[s*(.037+i*.012),.447,.038],[s*(.053+i*.012),.419,.089],[s*(.064+i*.012),.356,.162]],.006)
 }
 const head=node=joint(chest,'Helmet',0,.59,-.017)
 const lens=new T.MeshStandardMaterial({vertexColors:true,metalness:.68,roughness:.15})
 // The helmet shares the original Operator 07 milled components. Detail is dimensioned in mm.
 const mount=joint(head,'Sensor package',0,0,0)
 mount.scale.setScalar(.00091)
 node=mount
 const addPart=add,putBox=box,addTube=cord
 function helmet(){
  const X=pz,metal=shell,fabric=suit,edge=0x66778a,red=0xff0441,oxide=0x8b1729
  const rad=(col,k=1)=>new T.Color(col).multiplyScalar(k).toArray()
  function add(geo,col,m=metal,loc=[0,0,0],rot=[0,0,0],scale,power=1){addPart(m,rad(col,power),geo,...loc,scale,rot)}
  function box(col,loc,size,r=0,rot=[0,0,0],m=metal,power=1){putBox(m,rad(col,power),...loc,...size,r,rot)}
  function lamp(loc,size,power=4,rot=[0,0,0],col=red){box(col,loc,size,0,rot,glow,power)}
  function disk(col,loc,r,h,rot=X,m=metal,n=22,power=1){rod(m,rad(col,power),...loc,r,h,rot,1,Math.max(6,Math.floor(n*.72)))}
  function tube(col,points,r,m=metal,power=1,steps=12){addTube(m,rad(col,power),points,r,steps)}
  function rim(c,loc,r,g,rot=[0,PI/2,0],mat=metal,power=1,start=0,len=2*PI) {
    const arc = new T.TorusGeometry(r,g,6,Math.max(8,Math.round(len*7)),len)
    arc.rotateZ(start)
    add(arc,c,mat,loc,rot,undefined,power)
  }
  // Horizontal elliptical sections (height, width radius, depth radius,
  // centre offset). A cut sector forms a single wraparound visor or shell.
  function skin(c,rows,mat=metal,a0=-PI,a1=PI,n=40,power=1) {
    const points=[],coords=[],indices=[]
    for (let j=0;j<rows.length;j++) {
      const [y,xr,zr,z=0] = rows[j]
      for (let i=0;i<=n;i++) {
        const a=a0+(a1-a0)*i/n
        points.push(xr*Math.sin(a),y,z-zr*Math.cos(a))
        coords.push(i/n,j/(rows.length-1))
        if (i<n && j<rows.length-1) {
          const k=j*(n+1)+i
          indices.push(k,k+n+1,k+1,k+1,k+n+1,k+n+2)
        }
      }
    }
    const mesh = new T.BufferGeometry()
    mesh.setAttribute('position',new T.Float32BufferAttribute(points,3))
    mesh.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
    mesh.setIndex(indices)
    mesh.computeVertexNormals()
    add(mesh,c,mat,undefined,undefined,undefined,power)
  }

  skin(rubber,[
    [-170,1,1,-53],[-165,62,87,-45],[-141,85,121,-28],[-103,110,145,-16],
    [-75,123,164,-5],[-27,134,169],[12,140,165,2],[58,132,152,3],
    [110,94,116,0],[145,48,64,4],[155,1,1]
  ],fabric)
  // Tapered jaw, double visor gasket, bevelled forehead and return plates.
  skin(gun,[[-165,60,90,-46],[-160,72,97,-46],[-151,79,106,-44],[-147,76,103,-44]])
  skin(coal,[[-149,76,105,-44],[-145,87,115,-42],[-119,99,136,-29],[-84,128,162,-14],[-80,125,159,-13]])
  skin(ink,[[-86,128,158,-14],[-79,135,168,-11],[-62,140,177,-9],[12,145,182,-5],[22,143,178,-3]],lens,-1.22,1.22)
  skin(edge,[[-85,124,154,-14],[-82,134,166,-15],[-79,135,169,-14],[-77,127,156,-12]],metal,-1.21,1.21)
  skin(gun,[[15,139,176,-6],[19,149,187,-3],[24,149,187,-3],[28,139,176,-2]],metal,-1.47,1.47)
  skin(0x46101b,[[-76,135,174,-11],[-68,141,179,-9],[5,146,184,-6],[11,143,180,-7]],lens,-1.12,1.12)
  skin(red,[[7,146,185,-6],[9,146,185,-6]],glow,-1.06,1.06,40,2.4)
  // Apertures are actual facets on the curved lens, with a dimmer outer
  // halo. Their spacing stays readable both in profile and from the desk.
  for(let col=-20;col<=20;col++) {
    const a = col*.0515, sn=Math.sin(a), cs=Math.cos(a)
    for(let row=0;row<8;row++) {
      if (Math.abs(col)===20 && (row===0 || row===7)) continue
      const pos = [(148-.64*row)*sn,-1-row*9.5,-6-.4*row-(186-.64*row)*cs]
      const rot = [-.097,-a,0,'YXZ']
      const energy = Math.abs(col)===20 || row===7 ? 1.8 : 3.4
      lamp(pos,[6.3,7,1.6],.79,rot,0xff0049)
      lamp([pos[0]+sn,pos[1],pos[2]-cs],[4.2,4.8,2],energy,rot,0xff0c4b)
    }
  }
  const cap = [[26,144,170,0],[29,149,184,-3],[39,149,183,-2],[62,145,172],[88,133,156,3],[110,117,136,5],[131,97,110,6],[147,74,81,8],[158,44,47,9],[162,2,2,9]]
  skin(0x101721,cap)
  const panel = cap.map(([y,x,z,d])=>[y+1.7,x*1.023,z*1.024,d])
  skin(gun,panel,metal,-.856,.856,30)
  skin(coal,panel,metal,.879,2.40,14)
  skin(coal,panel,metal,-2.40,-.879,14)
  skin(edge,panel,metal,2.42,2*PI-2.42,14)
  skin(gun,[[-72,119,152,4],[-68,139,166,6],[-34,149,175,5],[9,151,182,2],[22,150,183],[25,144,175]],metal,1.11,2*PI-1.11,30)
  skin(edge,[[-65,136,163,6],[-61,144,171,6],[-56,144,172,6],[-53,139,167,6]],metal,1.64,2*PI-1.64)
  skin(red,[[-48,145,175,4],[-44,145,176,4]],glow,1.74,2*PI-1.74,22,2.3)

  for (const s of [-1,1]) {
    const side = x=>s*x
    // Trunnion housing with concentric milled faces, bearing and fasteners.
    for(const [x,r,h,c,mat] of [[136,81,21,rubber,fabric],[145,74,15,gun],[150,69,13,ink],[155,64,9,edge],[159,61,8,coal],[163,47,3,rubber],[165,30,4,gun],[168,22,4,ink,lens],[171,14,5,gun],[174,8,4,rubber,lens]]) {
      disk(c,[side(x),-1,25],r,h,X,mat,48)
    }
    rim(edge,[side(166),-1,25],44,1)
    rim(red,[side(166),-1,25],51,1.65,undefined,glow,3,1.89,1.08)
    disk(red,[side(177),-1,25],3,2,X,glow,12,5)
    for(let i=0;i<9;i++) {
      const a=i*PI/4.5
      const y=-1+55*Math.sin(a),z=25+55*Math.cos(a)
      disk(ink,[side(164),y,z],4.4,2,X,metal,12)
      disk(steel,[side(165),y,z],2.5,2,X,metal,6)
    }
    for(let i=0;i<8;i++) {
      const a=.15+i*.09
      box(edge,[side(165),-1-37*Math.sin(a),25-37*Math.cos(a)],[2,1.2,7],0,[-a,0,0])
    }
    // Crown lock, interrupted piping, and cheek rail.
    tube(gun,[[side(153),43,63],[side(150),79,72],[side(126),113,73],[side(91),139,65],[side(76),144,54]],11)
    tube(ink,[[side(154),45,54],[side(150),79,60],[side(126),113,61],[side(88),142,48]],4)
    box(coal,[side(137),80,58],[34,66,36],5,[.02,0,s*.48])
    for (let j=-1;j<=1;j++) box(edge,[side(154-5*j),89+9*j,58],[4,3,27],0,[.02,0,s*.48])
    for(const [x,y,z] of [[154,66,58],[122,100,-38],[122,78,-75],[121,-85,-63],[112,-99,-74]]) {
      disk(rubber,[side(x-4),y,z],6.6,13,X,metal,16)
      disk(edge,[side(x+3),y,z],3.8,3,X,metal,6)
    }
    tube(rubber,[[side(132),-48,74],[side(139),-78,34],[side(122),-98,-38],[side(97),-133,-91]],10,fabric)
    tube(edge,[[side(146),-51,78],[side(146),-72,40],[side(125),-93,-36],[side(104),-129,-93]],3.8)
    box(gun,[side(117),-88,-31],[21,30,48],6,[-.34,s*.18,-s*.38])
    for(let j=0;j<5;j++) box(ink,[side(121+j*2),-99+j*3,-49+j*9],[4,20,4],0,[-.34,s*.18,-s*.38])
    box(coal,[side(77),-116,-113],[27,40,52],10,[.21,s*.65,-s*.34])
    const port = [0,s*.73,PI/2,'YXZ']
    disk(ink,[side(89),-116,-126],16,12,port)
    disk(steel,[side(94),-116,-131],12,4,port)
    disk(oxide,[side(96),-116,-133],10,3,port)
    disk(red,[side(98),-116,-135],6,4,port,glow,18,5)
    for(let i=0;i<4;i++) box(ink,[side(32+9*i),-115,-161+i*4],[4,26,7],1,[.35,-s*.42,0])
  }
  for (const s of [-1,1]) {
    tube(ink,[[s*134,39,85],[s*126,58,82],[s*101,107,88],[s*75,130,74]],4)
    tube(coal,[[s*139,51,65],[s*138,77,55],[s*119,105,54],[s*93,129,55]],14)
    tube(ink,[[s*104,-128,-93],[s*98,-132,-96],[s*91,-131,-99]],4)
    // Straight edge at each side of the LED glass.
    tube(gun,[[s*125,-79,-87],[s*129,-64,-88],[s*133,-9,-90],[s*134,15,-90]],3)
  }
  box(ink,[0,-113,-163],[50,36,17],6,[.27,0,0])
  for(let i=-1;i<=1;i++) box(gun,[0,-113+i*8,-173+i*2],[40,3,5],0,[.27,0,0])
  box(rubber,[0,-151,-142],[92,18,27],6,[.21,0,0])
  box(gun,[0,18,176],[97,76,27],10)
  for(let i=0;i<6;i++) box(ink,[0,-5+i*9,190],[74,5,3])
  lamp([0,50,191],[69,3,2],2)


  // Stepped rear optics and a pair of swept radio blades with visible status lights.
  for(const s of [-1,1]){
   box(ink,[s*59,16,172],[21,61,21],4,[0,s*.26,0])
   for(let j=0;j<3;j++)lamp([s*60,2+j*13,184],[8,7,5],2.8,undefined,0x1fd9ff)
   tube(ink,[[s*110,37,121],[s*94,90,109],[s*61,134,93],[s*30,155,65]],6)
   tube(edge,[[s*116,37,121],[s*99,90,109],[s*65,134,93],[s*35,155,65]],2)
   box(coal,[s*140,26,91],[28,50,39],5,[.28,0,0])
   box(gun,[s*143,89,108],[16,113,22],3,[.27,0,-s*.045])
   box(ink,[s*143,111,113],[19,43,24],3,[.27,0,-s*.045])
   box(white,[s*145,150,126],[13,29,17],2,[.27,0,-s*.045])
   lamp([s*145,169,131],[11,10,14],3,[.27,0,-s*.045])
  }
 }
 helmet()
 const sides=[]
 for(const s of [-1,1]){
  const shoulder=node=joint(chest,'Shoulder',s*.229,.305,0)
  oval(suit,ink,0,-.026,0,.072,.074,.078)
  form(suit,coal,[[-.272,.055,.057],[-.236,.066,.061],[-.216,.064,.068],[-.169,.076,.076],[-.138,.072,.074],[-.037,.069,.072]],14)
  form(shell,white,[[-.101,.072,.086],[-.089,.083,.095],[-.035,.093,.103],[.008,.09,.089],[.041,.07,.065],[.063,.043,.039],[.072,.002,.002]],18)
  band(glow,red,0,-.09,0,.084,.0038,1.14)
  box(shell,ink,0,-.035,.092,.116,.078,.032,.009)
  box(shell,gun,0,-.034,.11,.107,.061,.009,.004)
  for(let j=0;j<5;j++)box(shell,ink,0,-.05+.008*j,.115,.077,.005,.003)
  box(glow,red,0,-.007,.115,.074,.007,.004)
  for(const a of [-1,1])for(const b of [-1,1])rod(alloy,pale,.046*a,-.034+b*.021,.117,.0035,.004,px,1,6)
  for(const b of [-1,1])cord(suit,ink,[[s*.021,.06,b*.044],[s*.061,.044,b*.046],[s*.092,.013,b*.044],[s*.097,-.032,b*.043]],.006)
  rod(alloy,steel,s*.087,-.028,0,.05,.017,pz)
  rod(shell,coal,s*.099,-.028,0,.042,.011,pz)
  rod(glow,red,s*.105,-.028,0,.031,.004,pz)
  rod(shell,smoke,s*.108,-.028,0,.026,.004,pz)
  box(alloy,steel,s*.112,-.028,0,.006,.026,.026,0,[.785,0,0])
  rod(suit,web,0,-.162,0,.084,.038,undefined,1,24)
  box(alloy,steel,s*.085,-.16,0,.009,.026,.053)
  for(const y of [-.177,-.147])band(suit,gun,0,y,0,.084,.0017)
  for(let j=-2;j<=2;j++){
   const ang=j*.49
   rod(alloy,steel,s*.089*cos(ang),-.067,.096*sin(ang),.004,.008,new Q().setFromUnitVectors(A,new V(s*cos(ang),0,sin(ang))),1,8)
  }
  for(let j=0;j<3;j++)band(suit,rubber,0,-.216-.017*j,0,.064-.003*j,.006)
  const elbow=node=joint(shoulder,'Elbow',0,-.31,0)
  oval(suit,ink,0,.001,0,.058,.064,.056)
  rod(suit,ink,0,.028,0,.061,.036)
  oval(alloy,gun,0,-.013,.047,.053,.065,.031)
  form(shell,shellDark,[[-.22,.043,.04],[-.182,.051,.051],[-.095,.072,.069],[-.038,.068,.068],[-.023,.054,.055]],14)
  for(const y of [-.06,-.187])band(alloy,steel,0,y,0,y===-.06?.07:.051,.005)
  rod(shell,ink,0,-.21,0,.053,.043,undefined,.96)
  rod(alloy,steel,0,-.233,0,.053,.019)
  box(shell,coal,s*.061,-.131,0,.024,.095,.068,.008)
  box(alloy,steel,s*.074,-.128,0,.009,.081,.049)
  for(let j=0;j<3;j++)box(glow,ice,s*.08,-.105-.022*j,0,.005,.009,.028)
  for(let j=0;j<3;j++)box(shell,gun,0,-.056-j*.021,.067-j*.002,.065,.014,.014,0,[-.15,0,0])
  rod(alloy,steel,s*.06,0,0,.048,.016,pz)
  rod(shell,ink,s*.07,0,0,.042,.009,pz)
  rod(alloy,gun,s*.075,0,0,.032,.005,pz)
  rod(glow,red,s*.078,0,0,.013,.006,pz)
  const hand=node=joint(elbow,'Hand',0,-.245,0)
  oval(suit,ink,0,-.034,0,.037,.063,.052)
  box(suit,coal,s*.025,-.043,0,.022,.067,.081,.009)
  for(let k=0;k<4;k++){
   const h=k===3?.031:.041
   oval(suit,smoke,-s*.002,-.068-h*.63,k*.022-.035,.013,h,.012,[0,0,-s*.22])
   oval(suit,ink,-s*.018,-.08-h*1.04,k*.022-.035,.013,.027,.012,[0,0,-s*.62])
  }
  oval(suit,ink,-s*.019,-.048,-.049,.019,.044,.017,[-.38,0,-s*.23])
  const thigh=node=joint(hips,'Thigh',s*.095,0,0)
  form(suit,coal,[[-.402,.064,.067],[-.362,.073,.069],[-.278,.083,.085],[-.191,.093,.098,-.003],[-.109,.094,.101],[-.035,.094,.099],[.029,.075,.085]],18,.9)
  for(const y of [-.278,-.312,-.345])band(suit,rubber,0,y,0,.083+(y+.278)*.12,.005)
  cord(suit,seam,[[s*.093,-.055,.038],[s*.091,-.18,.038],[s*.078,-.279,.03],[s*.066,-.354,.02]],.004)
  for(const y of [-.155,-.253]){
   const r=y===-.155?.109:.101
   form(suit,web,[[y-.018,r-.011,r,-.002],[y+.018,r-.008,r+.002,-.002]],20,.9)
   for(const k of [-1,1])band(suit,gun,0,y+k*.012,-.002,r-.009,.0015,1.12)
  }
  box(shell,shellDark,s*.102,-.207,0,.049,.166,.125,.021,[0,0,-s*.1])
  box(alloy,steel,s*.128,-.208,0,.008,.115,.091,.003,[0,0,-s*.1])
  box(shell,coal,s*.132,-.208,0,.008,.105,.077,.003,[0,0,-s*.1])
  for(let j=0;j<3;j++)box(alloy,pale,s*.135,-.173-j*.019,0,.012,.005,.049)
  for(let j=0;j<3;j++)box(shell,j===1?steel:gun,0,-.123-j*.038,.105,.11,.019,.014,.005)
  box(shell,gun,s*.023,-.203,-.088,.125,.174,.038,.018,[.092,-s*.303,0])
  box(shell,coal,s*.028,-.201,-.104,.105,.143,.021,.008,[.092,-s*.303,0])
  for(let j=0;j<3;j++)box(alloy,j===1?steel:gun,s*.03,-.202-j*.016,-.117-j*.001,.069,.007,.008,0,[.092,-s*.303,0])
  box(shell,ink,0,-.26,.09,.109,.035,.012,.004)
  box(glow,red,0,-.26,.097,.067,.006,.004)
  const knee=node=joint(thigh,'Knee',0,-.435,0)
  oval(suit,ink,0,0,0,.064,.071,.066)
  rod(suit,ink,0,.017,0,.071,.046)
  oval(shell,shellDark,0,-.013,-.054,.075,.081,.05)
  box(shell,gun,0,-.01,-.085,.104,.109,.043,.016)
  box(shell,ink,0,-.01,-.104,.086,.084,.012,.005)
  box(glow,red,0,.02,-.111,.056,.007,.005)
  for(let j=0;j<3;j++)box(shell,gun,0,-.035+j*.016,-.111,.064,.009,.008,0,[.25,0,0])
  rod(alloy,steel,s*.071,0,-.003,.032,.012,pz)
  rod(shell,coal,s*.079,0,-.003,.021,.01,pz)
  form(suit,coal,[[-.41,.065,.068],[-.339,.064,.073],[-.21,.069,.087,.015],[-.14,.078,.089,.02],[-.079,.067,.072],[-.031,.067,.062]],16)
  form(shell,shellDark,[[-.313,.066,.076],[-.281,.071,.081],[-.178,.081,.092,.012],[-.103,.085,.095,.012],[-.094,.074,.082,.009]],16,.86)
  band(alloy,steel,0,-.113,.013,.087,.006,1.111)
  band(alloy,gun,0,-.293,0,.071,.006,1.125)
  box(suit,web,0,-.192,.096,.052,.17,.019,.008,[.114,0,0])
  box(alloy,steel,0,-.152,.112,.041,.032,.009)
  for(let j=0;j<3;j++)band(suit,ink,0,-.33-j*.023,0,.066,.009,1.1)
  for(const k of [-1,1]){
   rod(alloy,gun,k*.039,-.188,.098,.012,.163)
   rod(shell,ink,k*.039,-.208,.098,.014,.084)
   rod(alloy,steel,k*.039,-.215,.098,.015,.013)
  }
  box(shell,ink,0,-.185,.108,.039,.141,.023,.006)
  for(let j=0;j<4;j++)box(glow,j===0?ice:red,0,-.139-j*.026,.121,.014,.018,.005)
  box(shell,gun,0,-.19,-.08,.071,.167,.02,.008)
  box(shell,ink,0,-.184,-.091,.049,.127,.011,.004)
  for(let j=0;j<6;j++)box(shell,j===5?steel:gun,0,-.139-.018*j,-.098,.033,.009,.006,0,[-.22,0,0])
  box(shell,white,s*.075,-.162,0,.027,.132,.094,.01,[.21,0,0])
  for(let i=0;i<4;i++)box(shell,ink,s*.089,-.133-i*.017,.004,.004,.007,.045,0,[.21,0,0])
  const ankle=node=joint(knee,'Ankle',0,-.405,0)
  // Trapezoid tread, rising toe and rounded heel.
  form(suit,ink,[[-.101,.001,.001,-.06],[-.101,.073,.139,-.06],[-.085,.078,.149,-.067],[-.066,.078,.149,-.067]],16,.62)
  form(suit,web,[[-.069,.078,.146,-.064],[-.055,.077,.143,-.063],[-.032,.073,.117,-.06],[.005,.063,.094,-.027],[.027,.061,.078,-.006]],18,.6)
  form(shell,shellDark,[[-.062,.079,.076,-.143],[-.039,.078,.074,-.143],[-.019,.074,.061,-.143],[-.005,.064,.057,-.138],[.002,.042,.04,-.132],[.005,.002,.002,-.129]],18,.69)
  for(let i=0;i<3;i++)box(alloy,steel,0,.021+i*.009,-.105+i*.018,.111,.008,.011,.002,[-.4,0,0])
  box(suit,ink,0,.008,-.095,.095,.022,.069,.009,[-.48,0,0])
  form(shell,coal,[[-.057,.079,.103,-.013],[-.023,.082,.096,-.009],[.029,.076,.082],[.054,.073,.077]],14,.74)
  band(alloy,steel,0,.043,0,.077,.006,1.085)
  box(alloy,steel,0,-.02,.083,.103,.039,.014,.005)
  box(shell,ink,0,-.019,.09,.082,.025,.005)
  for(const k of [-1,1])box(glow,red,k*.018,-.019,.096,.023,.011,.003)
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

 }
 update(0)
 return {group,update}
}
