// Each room screen and its larger wall view share one ticker canvas.
import * as T from 'three'
import {group,metal,glow,box,cyl,wire,bake,plane,drawMap,pi} from './kit.js'
import {floatGlass} from './float-glass.js'
import {quoteBeacons} from './quote-beacons.js'
import {marketWall} from './wall-hardware.js'
import {layout} from './market-list.js'

// The market canvas marks widget openings with transparent pixels. Tag them
// in the half-float target so depth-tested equipment still covers the iframe.
// A negative sentinel survives the additive bloom pass and antialiased edges.
function monitor(map){
 const material=new T.MeshBasicMaterial({map,color:new T.Color(1.52,1.54,1.58)})
 material.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   bool widget=diffuseColor.a<.5;
   #include <opaque_fragment>
   if(widget)gl_FragColor.a=-4.;
  `)
 }
 return material
}

export function overhead(scene){
 const root=group(scene),shell=group(root)
 const casing=metal(0x172332),steel=metal(0x233953),rim=metal(0x8399a8),rubber=metal(0x070f19,.58,.2)
 // Two parallel five-by-ten banks face the Home camera. Their lower edges
 // clear both instrument desks. Number left to right across the central gap.
 const maps=layout.map(()=>drawMap(840,357,()=>{})),screens=[]
 const dx=1.13,dy=.374,width=dx-.038,height=dy-.032
 const cols=5,rows=10
 for(const side of [-1,1]){
  const trim=glow(side<0?0x55f5ff:0xab67ff,1.75)
  const bank=group(shell,side*(2.22+dx*cols/2),2.50,.647)
  bank.rotation.x=.154
  const w=dx*cols,h=dy*rows
  // Recessed carrier, perforated metal edge and illuminated corner clamps.
  box(bank,casing,0,h/2,-.139,w+.084,h+.096,.18,.032)
  for(const sign of [-1,1]){
   const y=sign<0?-.036:h+.036
   box(bank,steel,0,y,-.071,w+.09,.058,.116,.013)
   box(bank,trim,0,y,-.008,w-.47,.009,.009)
   box(bank,steel,sign*(w/2+.034),h/2,-.074,.05,h,.09)
   for(const end of [-1,1]){
    const x=end*(w/2-.08)
    box(bank,rubber,x,y,-.005,.24,.063,.026,.009)
    box(bank,trim,x,y,.01,.174,.016,.009)
    cyl(bank,rim,x+end*.10,y,.009,.01,.012,pi/2,8)
   }
  }
  for(let i=0;i<cols;i++){
   const x=(i-2)*dx
   for(const sign of [-1,1]){
    const rx=x+sign*.33
    box(bank,steel,rx,h/2+.68,-.287,.059,h+1.36,.114)
    box(bank,rubber,rx,h+.42,-.219,.028,.89,.016)
    box(bank,trim,rx,h+.16,-.21,.012,.23,.012)
    box(bank,casing,rx,h+.49,-.28,.129,.3,.192,.014)
    wire(bank,rubber,[[rx,h+.45,-.28],[rx-sign*.12,h+.38,-.29],[rx-sign*.13,h-.13,-.3]],.013)
   }
   for(let r=0;r<rows;r++){
    const index=r*10+(side<0?0:5)+i
    const frame=group(bank,x,h-(r+.5)*dy,0)
    box(frame,steel,0,0,-.051,dx-.006,dy-.004,.074,.008)
    box(frame,rubber,0,0,-.021,dx-.013,dy-.009,.038,.006)
    box(frame,trim,-dx/2+.012,0,.001,.006,.05,.004)
    const face=plane(frame,monitor(maps[index]),0,0,0,width,height)
    root.attach(face)
    screens[index]=face
   }
  }
 }
 bake(shell)
 const {wall,wallFaces}=marketWall(scene,screens)
 const light=floatGlass(screens,wallFaces),beacons=quoteBeacons(root,screens.length)
 return {root,screens,maps,wall,wallFaces,light,beacons}
}
