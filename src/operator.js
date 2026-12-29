// The operator is built in millimetres inside one metre-scaled container.
// Each solid is baked once per moving part and surface finish.
import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const PI = Math.PI
const vec = v => new T.Vector3(...v)
const X = [0, 0, PI / 2]
const rubber = 0x141922, coal = 0x252c36, gun = 0x3c4959, edge = 0x657381
const steel = 0x99a5b4, ink = 0x070a0f, red = 0xff0619, oxide = 0x8b1729

function grain() {
  const n = 256, data = new Uint8Array(n * n * 4)
  let seed = 93411
  const rand = () => ((seed = (Math.imul(seed,1664525) + 1013904223) >>> 0) / 4294967296)
  for (let i = 0; i < n*n; i++) {
    const weave = ((i % n + (i >> 8)) % 4 < 2 ? -8 : 8)
    const v = rand() < .008 ? 42 : 135 + (rand() + rand()) * 52 + weave
    data.set([v,v,v,255],4*i)
  }
  // Sparse hairline scuffs catch the strip lighting on broad surfaces.
  for(let i=0;i<230;i++) {
    const x = rand()*n, y = rand()*n, a = rand()*Math.PI
    const len = rand()*rand()*29+1
    for (let j=0;j<len;j++) {
      const k = ((x+Math.cos(a)*j)&255) + n*((y+Math.sin(a)*j)&255)
      const val = rand()<.2 ? 212 : 78
      data.set([val,val,val,255],4*k)
    }
  }
  const texture = new T.DataTexture(data,n,n,T.RGBAFormat)
  texture.wrapS = texture.wrapT = T.RepeatWrapping
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.repeat.set(1.5,1)
  texture.needsUpdate = true
  return texture
}

export function createOperator() {
  const group = new T.Group()
  group.name = 'Operator 07'
  const model = new T.Group()
  model.scale.setScalar(.001)
  group.add(model)
  const noise = grain()
  const metal = new T.MeshStandardMaterial({vertexColors:true, metalness:.54, roughness:.57, roughnessMap:noise, map:noise, bumpMap:noise, bumpScale:.00035})
  const fabric = new T.MeshStandardMaterial({vertexColors:true, metalness:.08, roughness:.93, roughnessMap:noise, map:noise, bumpMap:noise, bumpScale:.0007})
  const lens = new T.MeshStandardMaterial({vertexColors:true, metalness:.64, roughness:.19})
  const glow = new T.MeshBasicMaterial({vertexColors:true})
  const batches = new Map()
  const cube = new T.BoxGeometry()
  // Unit boxes share topology. Resize each bevel from the cached normals.
  const bevels = [1,2].map(steps=>new RoundedBoxGeometry(2,2,2,steps,.5))
  const disks = new Map(), spheres = new Map()
  for(const geo of bevels) geo.signs = geo.attributes.position.array.map(Math.sign)
  const colour = new T.Color(), M = new T.Matrix4(), N = new T.Matrix3()
  const p = new T.Vector3()
  let frame = model

  function part(parent,origin,angles,name) {
    const child = new T.Group()
    child.name = name
    child.position.set(...origin)
    child.rotation.set(...angles)
    parent.add(child)
    return child
  }
  function add(geo,c,mat=metal,loc=[0,0,0],rot=[0,0,0],scale=[1,1,1],power=1) {
    if (!batches.has(frame)) batches.set(frame,new Map())
    const list = batches.get(frame)
    if (!list.has(mat)) list.set(mat,{pos:[],norm:[],uv:[],color:[],indices:[]})
    const {pos,norm,uv,color,indices} = list.get(mat)
    const {position,normal,uv:coords} = geo.attributes
    const start = pos.length/3
    const q = rot.isQuaternion ? rot : new T.Quaternion().setFromEuler(new T.Euler(...rot))
    M.compose(vec(loc),q,vec(scale))
    N.getNormalMatrix(M)
    colour.setHex(c).multiplyScalar(power)
    for (let i=0;i<position.count;i++) {
      p.fromBufferAttribute(position,i).applyMatrix4(M)
      pos.push(p.x,p.y,p.z)
      p.fromBufferAttribute(normal,i).applyNormalMatrix(N)
      norm.push(p.x,p.y,p.z)
      uv.push(coords.getX(i),coords.getY(i))
      color.push(colour.r,colour.g,colour.b)
    }
    if (geo.index) {
      for (const i of geo.index.array) indices.push(start+i)
    } else {
      for(let i=0;i<position.count;i++) indices.push(start+i)
    }
  }
  function box(c,loc,size,r=0,rot=[0,0,0],mat=metal,power=1) {
    if (!r) return add(cube,c,mat,loc,rot,size,power)
    const shape = bevels[r>=18?1:0]
    const {normal,position} = shape.attributes
    const radius = Math.min(...size.map(v=>v/2),r)
    for (let j=0;j<position.array.length;j++) {
      const d=normal.array[j]
      position.array[j] = shape.signs[j] * (size[j%3]*.5-radius) + d*radius
    }
    add(shape,c,mat,loc,rot,undefined,power)
  }
  function lamp(loc,size,power=4,rot=[0,0,0],c=red) {
    box(c,loc,size,0,rot,glow,power)
  }
  function disk(c,loc,r,h,rot=X,mat=metal,segments=28,power=1) {
    if (!disks.has(segments)) disks.set(segments,new T.CylinderGeometry(1,1,1,segments))
    add(disks.get(segments),c,mat,loc,rot,[r,h,r],power)
  }
  function ball(c,loc,r,mat=metal,segments=24) {
    if (!spheres.has(segments)) spheres.set(segments,new T.SphereGeometry(1,segments,Math.ceil(segments*.6)))
    add(spheres.get(segments),c,mat,loc,undefined,r)
  }
  function tube(c,points,r,mat=metal,power=1,steps=14) {
    const line = new T.CatmullRomCurve3(points.map(vec))
    add(new T.TubeGeometry(line,steps,r,7),c,mat,undefined,undefined,undefined,power)
  }
  function link(c,a,b,r1,r2=r1,mat=metal,n=16) {
    const d = vec(b).sub(vec(a))
    const mid = vec(a).lerp(vec(b),.5)
    const quat = new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.clone().normalize())
    add(new T.CylinderGeometry(r2,r1,d.length(),n),c,mat,mid.toArray(),quat)
  }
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

  // One pivot under the jaw keeps the head coupled to the vertebrae.
  const head = part(model,[0,1274,-120],[-.24,.08,0],'Gimbal')
  frame = part(head,[0,114,0],[0,0,0],'Helmet')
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
      lamp(pos,[6.3,7,1.6],.79,rot,0xff0010)
      lamp([pos[0]+sn,pos[1],pos[2]-cs],[4.2,4.8,2],energy,rot,0xff120e)
    }
  }
  const cap = [[26,144,170,0],[29,149,184,-3],[39,149,183,-2],[62,145,172],[88,133,156,3],[110,117,136,5],[131,97,110,6],[147,74,81,8],[158,44,47,9],[162,2,2,9]]
  skin(0x101721,cap)
  const panel = cap.map(([y,x,z,d])=>[y+1.7,x*1.023,z*1.024,d])
  skin(gun,panel,metal,-.856,.856,30)
  skin(coal,panel,metal,.879,2.40,14)
  skin(coal,panel,metal,-2.40,-.879,14)
  skin(gun,panel,metal,2.42,2*PI-2.42,14)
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

  frame = model
  const neck = [0,1115,-66], pivot = [0,1280,-120]
  link(rubber,neck,pivot,92,84,fabric)
  for(let i=0;i<9;i++) {
    const x = i/9
    link(i%3===1?gun:coal,vec(neck).lerp(vec(pivot),x).toArray(),vec(neck).lerp(vec(pivot),x+.057).toArray(),97-i,98-i,metal,30)
  }
  // Flexible torso under segmented ceramic plating.
  skin(coal,[[431,88,111],[482,158,147],[560,172,152],[635,151,129],[732,144,133,-12],[854,185,161,-35],[970,211,174,-54],[1080,212,152,-66],[1145,163,125,-70],[1171,86,96,-71]],fabric)
  for(let i=0;i<5;i++) {
    const y=598+i*51,w=156+Math.abs(i-1)*9,d=139+i*7,z=-i*6
    skin(i===0?gun:coal,[[y,w-9,d-9,z],[y+8,w,d,z],[y+41,w+2,d,z],[y+45,w-4,d-5,z]])
    skin(rubber,[[y+44,w,d,z],[y+51,w,d,z]],fabric)
  }
  skin(gun,[[828,168,146,-30],[840,186,163,-38],[901,207,173,-41],[1021,219,178,-52],[1097,213,155,-63],[1147,158,131,-67],[1152,136,120,-69]],metal,-1.03,1.03)
  skin(rubber,[[1108,146,131,-64],[1136,161,132,-68],[1170,141,122,-73],[1192,128,117,-76],[1196,109,98,-78]],fabric)
  skin(gun,[[1177,135,121,-72],[1184,137,124,-72],[1193,128,118,-74]])
  skin(ink,[[574,160,155],[581,184,160],[639,174,145],[648,155,136]])
  box(coal,[0,613,-154],[109,62,30],8)
  box(edge,[0,613,-170],[78,46,5],3)
  box(rubber,[0,613,-173],[53,32,5],3)
  box(coal,[0,982,-221],[126,196,61],13,[-.09,0,0])
  box(ink,[0,980,-251],[103,165,20],6,[-.09,0,0])
  for(let j=0;j<6;j++) box(j===4?edge:gun,[0,937+j*12,-257-j],[83,7,9],1,[-.09,0,0])
  lamp([0,1043,-269],[66,5,4],2.8)
  for (let j=-1;j<=1;j++) lamp([j*17,1025,-267],[9,4,4],4)
  const fingers = [], wrists = []
  for(const s of [-1,1]) {
    const x=v=>v*s
    for(let j=0;j<3;j++) tube(j===1?coal:ink,[[x(49+j*13),1281,-53],[x(69+j*10),1220,-5],[x(78+j*10),1160,-11]],5,fabric)
    tube(ink,[[x(90),831,-174],[x(119),928,-205],[x(129),1078,-193],[x(148),1150,-100],[x(145),1139,5],[x(135),1075,86],[x(127),895,103]],26,fabric)
    tube(edge,[[x(117),912,-209],[x(134),1074,-214],[x(155),1163,-102],[x(152),1151,11],[x(135),1078,110]],3)
    box(coal,[x(123),979,-206],[65,132,36],9,[-.09,-s*.33,0])
    box(gun,[x(132),999,-225],[44,70,17],5,[-.09,-s*.33,0])
    for(let j=0;j<5;j++) box(ink,[x(136),976+j*11,-232-j],[36,5,6],0,[-.09,-s*.33,0])
    lamp([x(131),935,-223],[22,6,6],2,[-.09,-s*.33,0])
    box(gun,[x(188),1070,-64],[108,118,169],22)
    // Each upper limb lies on its own axis, so the layered shell edges
    // and fasteners stay concentric as the upper arm slopes to the elbow.
    frame = part(model,[x(243),1075,-70],[.388,0,s*.145],'Upper arm')
    ball(rubber,[0,0,0],[101,108,113],fabric)
    disk(ink,[x(44),0,0],97,78,X,metal,36)
    disk(gun,[x(82),0,0],86,21,X,metal,36)
    disk(coal,[x(94),0,0],75,17,X,metal,36)
    link(rubber,[0,8,0],[0,-294,0],87,69,fabric)
    skin(gun,[[-66,98,114],[-59,109,122],[0,111,121],[40,104,112],[67,90,101],[95,63,85],[106,40,60],[110,12,24]],metal,s>0?-.2:-3.34,s>0?3.34:.2,28)
    skin(coal,[[-65,101,115],[-60,114,127],[-50,113,128],[-48,108,120]],metal,s>0?-.26:-3.4,s>0?3.4:.26,25)
    // An inset latch, two cable glands and sprung shoulder restraints.
    for (const b of [-1,1]) {
      box(ink,[x(85),-7,b*74],[19,52,36],6,[0,-s*b*.63,0])
      box(gun,[x(94),-7,b*80],[7,35,24],3,[0,-s*b*.63,0])
      disk(rubber,[x(96),-7,b*82],8,8,[0,-s*b*.63,PI/2,'YXZ'],metal,12)
    }
    tube(ink,[[x(20),93,-52],[x(65),77,-42],[x(94),49,-31],[x(111),26,-25]],8,fabric)
    tube(gun,[[x(20),93,-52],[x(65),80,-52],[x(94),49,-41],[x(111),26,-35]],3)
    tube(ink,[[x(12),93,56],[x(64),77,48],[x(94),49,39],[x(111),26,32]],8,fabric)
    box(coal,[x(79),67,5],[23,26,92],6,[0,0,s*.73])
    for (let j=0;j<4;j++) box(edge,[x(86),75,j*8-8],[8,7,4],0,[0,0,s*.73])
    box(rubber,[x(108),0,0],[16,75,130],7)
    box(gun,[x(118),0,0],[7,64,118],3)
    box(ink,[x(122),0,0],[3,58,112])
    // Unit mark 07, repeated on both sides and inset into the pauldron.
    for(const [y,z,h,w] of [[15,-16,5,21],[-15,-16,5,21],[0,-26,32,5],[0,-6,32,5],[15,14,5,21]]) {
      box(steel,[x(125),y,x(-z)],[2,h,w])
    }
    box(steel,[x(125),0,x(-16)],[2,34,5],0,[-s*.38,0,0])
    for(let i=0;i<3;i++) lamp([x(125),-11+i*11,x(41)],[3,5,6],4.2)
    for(const a of [-1,1]) for(const b of [-1,1]) disk(edge,[x(124),a*24,b*51],2.7,3,X,metal,6)
    for(const [y,r,h,c] of [[-71,93,10,ink],[-99,95,40,coal],[-119,91,8,edge],[-149,87,47,rubber],[-171,86,11,gun],[-206,84,58,coal],[-236,79,11,ink]]) {
      disk(c,[0,y,0],r,h,[0,0,0],c===rubber?fabric:metal,27)
    }
    box(gun,[x(90),-112,-8],[26,65,99],9)
    box(ink,[x(103),-112,-8],[9,51,87],4)
    for(let i=0;i<4;i++) lamp([x(109),-102,-35+i*14],[4,7,8],i===3?1.5:4)
    for(let i=0;i<6;i++) box(edge,[x(109),-121,-35+i*9],[4,14,4])
    for(let i=0;i<4;i++) {
      box(ink,[x(87-i),-142-i*6,0],[5,3,53])
    }
    box(ink,[x(81),-204,6],[25,60,74],7)
    for(let j=0;j<2;j++) {
      disk(gun,[x(95),-205,11-j*21],9,4,X,metal,12)
      disk(red,[x(98),-205,11-j*21],5.3,4,X,glow,9,3.3)
    }
    for(const side of [-1,1]) {
      for (const [y,z,xx] of [[-111,45,93],[-216,30,95],[-191,30,95]]) {
        disk(edge,[x(xx),y,6+z*side],2.7,2,X,metal,6)
      }
    }
    tube(ink,[[x(54),-87,-79],[x(65),-184,-62],[x(59),-230,-57],[x(49),-294,-65]],7,fabric)
    frame=model
    const elbow = [x(284),804,-181], wrist = [x(137),838,-457]
    ball(rubber,elbow,[77,77,75],fabric)
    disk(gun,[x(337),804,-181],65,29)
    disk(ink,[x(354),804,-181],51,11)
    disk(edge,[x(361),804,-181],41,7)
    disk(coal,[x(366),804,-181],34,7)
    disk(rubber,[x(371),804,-181],16,6,X,metal,8)
    rim(red,[x(371),804,-181],26,1.4,undefined,glow,2.8,2.2,1.6)
    link(rubber,elbow,wrist,67,43,fabric)
    const lerp = t=>vec(elbow).lerp(vec(wrist),t).toArray()
    for(const [a,b,r1,r2,c] of [[.12,.18,68,70,gun],[.185,.27,69,67,coal],[.28,.68,70,57,gun],[.68,.72,56,56,edge],[.74,.82,54,51,coal],[.85,.97,50,49,rubber],[.96,1,50,49,gun]]) {
      link(c,lerp(a),lerp(b),r1,r2,metal,25)
    }
    const forearmRot = [.11,s*.49,0,'YXZ']
    box(coal,[x(218),880,-311],[84,25,122],10,forearmRot)
    box(ink,[x(218),891,-311],[63,8,96],3,forearmRot)
    for(let i=0;i<6;i++) {
      const z=39-i*14
      box(i===4 ? oxide : gun,[x(218+z*.47),896-z*.11,-311+z*.88],[49,5,8],1,forearmRot)
    }
    box(ink,[x(271),824,-342],[23,59,94],8,forearmRot)
    for(let i=0;i<3;i++) lamp([x(284+i*6),824,-354+i*11],[4,7,6],3,forearmRot)
    for(let i=0;i<3;i++) {
      const z=17+i*11
      box(gun,[x(271+z*.47),824-z*.11,-342+z*.88],[8,39,7],2,forearmRot)
    }
    tube(ink,[[x(337),846,-190],[x(310),855,-271],[x(224),869,-401],[x(165),855,-461]],6,fabric)
    const hand = part(model,wrist,[0,s*.21,0],'Hand')
    frame=hand
    wrists.push(hand)
    ball(ink,[0,0,0],[46,36,41],fabric)
    box(rubber,[0,6,-45],[108,46,101],20,[-.08,0,0],fabric)
    box(gun,[0,22,-39],[87,26,75],10,[.07,0,0])
    box(coal,[0,36,-39],[64,8,49],4,[.07,0,0])
    for(let i=-1;i<=1;i++) box(edge,[i*11,41,-39],[4,2,25],0,[.07,0,0])
    for(let i=0;i<4;i++) {
      const fx=x(-36+i*24), length=[83,91,82,65][i]
      frame=hand
      ball(gun,[fx,13,-83],[14,16,16],metal,12)
      frame = part(hand,[fx,13,-83],[0,s*(1.5-i)*.055,0],'Digit')
      const joint = [0,6,-length*.49], tip = [0,-29,-length*.95]
      link(coal,[0,0,0],joint,12,10)
      link(ink,joint,tip,11,9)
      box(gun,[0,10,-length*.23],[18,12,length*.37],4,[.14,0,0])
      ball(gun,joint,[11,11,11],metal,10)
      box(gun,[0,-6,-length*.79],[17,14,length*.45],4,[-Math.atan(34/(length*.46)),0,0])
      ball(coal,tip,[9,10,11],metal,10)
      fingers.push({frame,i:i+(s>0?4:0)})
    }
    frame=hand
    link(coal,[x(-38),0,-18],[x(-69),-7,-68],18,13)
    ball(gun,[x(-69),-7,-68],[15,15,15],metal,12)
    link(rubber,[x(-69),-7,-68],[x(-73),-10,-109],14,12,fabric)
    box(gun,[x(-72),1,-91],[22,14,32],5)
    frame=model
  }

  for(const s of [-1,1]) {
    // Seated leg, shin guard and weighted boot.
    const x = a=>s*a
    link(coal,[x(91),511,8],[x(158),489,-404],103,86,fabric,28)
    link(rubber,[x(107),505,-118],[x(137),493,-290],105,97,metal,24)
    link(gun,[x(116),505,-164],[x(120),504,-184],106,105,metal,24)
    ball(rubber,[x(158),487,-401],[87,85,88],fabric)
    disk(gun,[x(230),487,-401],69,35)
    disk(ink,[x(249),487,-401],50,14)
    disk(edge,[x(255),487,-401],31,9)
    box(gun,[x(158),483,-461],[135,145,77],25)
    link(coal,[x(158),471,-401],[x(182),93,-465],77,54,fabric,22)
    link(gun,[x(164),406,-414],[x(178),173,-454],81,62,metal,24)
    for(let i=0;i<4;i++) disk(rubber,[x(183),114+i*15,-465+i*2],61,11,[.14,0,0])
    box(ink,[x(187),27,-521],[154,53,266],16,[0,s*.13,0],fabric)
    box(coal,[x(187),70,-521],[147,78,251],24,[0,s*.13,0])
    box(gun,[x(187),92,-607],[144,44,78],14,[.13,s*.13,0])
  }

  frame = part(model,[0,0,0],[0,0,0],'Flight chair')
  box(ink,[0,382,-29],[524,87,553],30)
  box(coal,[0,422,-43],[522,80,549],35,undefined,fabric)
  box(rubber,[0,323,13],[302,74,321],21)
  for(const [y,r,h,c] of [[286,66,74,gun],[200,37,120,steel],[136,59,74,coal],[90,76,50,gun]]) {
    disk(c,[0,y,28],r,h,[0,0,0])
  }
  for(let j=0;j<5;j++) {
    const a=2*PI*j/5
    const at=(d,y)=>[Math.sin(a)*d,y,Math.cos(a)*d+28]
    link(gun,at(41,103),at(320,71),31,22,metal,8)
    link(coal,at(44,111),at(313,78),23,20,metal,8)
    disk(rubber,at(314,35),35,55,[0,a,PI/2,'YXZ'],fabric,16)
    disk(gun,at(314,35),18,59,[0,a,PI/2,'YXZ'],metal,16)
    disk(ink,at(314,73),19,42,[0,0,0],metal,12)
  }
  box(gun,[0,819,215],[380,752,82],31,[.073,0,0])
  box(ink,[0,835,178],[416,720,88],36,[.079,0,0])
  box(rubber,[0,845,165],[365,671,88],32,[.079,0,0],fabric)
  box(coal,[0,834,248],[226,680,71],28,[.073,0,0])
  for(let j=0;j<7;j++) box(gun,[0,566+75*j,268+j*6],[168,41,22],9,[.073,0,0])
  lamp([0,1090,303],[129,6,4],3.2)
  for(const s of [-1,1]) {
    const x=d=>s*d
    const profile=[[x(176),368,122],[x(213),474,161],[x(210),725,181],[x(237),968,207],[x(224),1138,196],[x(158),1215,220],[x(127),1411,240],[x(121),1472,211]]
    tube(gun,profile,22,metal,1,32)
    tube(rubber,profile.map(([x,y,z])=>[x,y,z-22]),23,fabric,1,32)
    tube(red,profile.map(([x,y,z])=>[x+s*21,y,z-13]),3.9,glow,2.6,32)
    box(coal,[x(191),796,127],[88,588,135],36,[.08,0,-s*.042],fabric)
    box(ink,[x(198),1079,142],[81,165,137],22,[.12,0,s*.29])
    box(rubber,[x(246),450,-46],[75,124,463],26,undefined,fabric)
    box(gun,[x(267),381,-26],[56,92,377],15)
    lamp([x(296),383,8],[4,7,166],2)
    for(const z of [-156,112]) disk(ink,[x(297),383,z],14,3)
    box(ink,[x(289),524,-84],[53,262,95],16,[.21,0,0])
    box(gun,[x(291),589,-72],[62,119,73],10,[.21,0,0])
    box(coal,[x(292),687,-123],[114,56,326],23)
    box(rubber,[x(292),713,-123],[113,27,321],13,undefined,fabric)
    box(coal,[x(103),1318,238],[37,301,36],12,[.13,0,0])
  }
  box(gun,[0,1385,228],[284,264,70],33,[.14,0,0])
  box(ink,[0,1384,194],[313,239,85],39,[.14,0,0])
  box(oxide,[0,1381,151],[302,214,58],28,[.14,0,0])
  box(red,[0,1381,142],[298,211,54],27,[.14,0,0],glow,1.7)
  box(rubber,[0,1381,119],[313,228,54],26,[.14,0,0],fabric)
  box(coal,[0,1382,104],[276,200,61],30,[.14,0,0],fabric)
  box(ink,[0,1386,260],[218,133,34],15,[.14,0,0])
  for(const s of [-1,1]) {
    box(gun,[s*143,1381,176],[27,107,59],11,[.14,0,0])
    for (const y of [1351,1411]) disk(ink,[s*157,y,175+(y-1381)*.14],7,4)
    disk(gun,[s*202,1144,196],37,58)
    disk(ink,[s*233,1144,196],28,8)
    disk(edge,[s*237,1144,196],19,6)
    disk(rubber,[s*241,1144,196],12,3,X,metal,6)
    disk(red,[s*244,1144,196],4,4,X,glow,10,3)
  }
  for(let j=0;j<6;j++) box(gun,[0,1340+18*j,272+2.5*j],[169,7,9],2,[.14,0,0])

  for(const [parent,materials] of batches) {
    for(const [mat,b] of materials) {
      const geo = new T.BufferGeometry()
      geo.setAttribute('position',new T.Float32BufferAttribute(b.pos,3))
      geo.setAttribute('normal',new T.Float32BufferAttribute(b.norm,3))
      geo.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2))
      geo.setAttribute('color',new T.Float32BufferAttribute(b.color,3))
      geo.setIndex(b.indices)
      geo.computeBoundingSphere()
      const mesh = new T.Mesh(geo,mat)
      mesh.castShadow = mesh.receiveShadow = mat!==glow
      parent.add(mesh)
    }
  }
  batches.clear()

  function update(t) {
    const scan = Math.sin(t*.43)*.16 + Math.sin(t*1.27)*.035
    head.rotation.y = -.248 + scan
    head.rotation.x = -.19 - .055*Math.sin(t*.91) - .089*Math.pow(Math.max(0,Math.cos(t*.76)),6)
    head.rotation.z = .029*Math.sin(t*.72)
    wrists.forEach((w,i)=>{
      w.rotation.x = .026 + .009*Math.sin(5*t+2*i) + .012*Math.sin(7.3*t+3*i)
      w.rotation.y = (i===0?-1:1)*.21 + .054*Math.sin(1.54*t+i)
    })
    for (const {frame,i} of fingers) {
      const pulse = Math.max(0, Math.sin(t*(6.2+.53*i)+i*2.7))
      frame.rotation.x = .146 - .157*Math.pow(pulse,5)
    }
  }
  update(0)
  return {group,update}
}
