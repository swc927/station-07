// Each room screen and its larger wall view share one ticker canvas.
import * as T from 'three'
import {group,metal,glow,box,cyl,wire,bake,plane,drawMap,pi} from './kit.js'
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
 const casing=metal(0x172332),steel=metal(0x537389),rim=metal(0x8399a8),rubber=metal(0x070f19,.58,.2)
 const maps=layout.map(()=>drawMap(1120,476,()=>{})),screens=[]
 // Five wide displays above each desk and two ten-high columns on each wing.
 // Keep the central projector and the two instrument faces clear at Home.
 const mounts=[
  {x:3.89,z:-1.10,angle:.43,width:2.78,height:.865,base:2.65},
  {x:7.50,z:-2.64,angle:1.215,width:2.065,height:.658,base:.14},
  {x:7.98,z:-.70,angle:1.31,width:1.45,height:.599,base:.21}
 ]
 const ten=start=>Array.from({length:10},(_,i)=>start+i)
 for(const side of [-1,1]){
  const trim=glow(side<0?0xffab47:0x26dfff,1.85)
  const columns=side<0?[[0,6,7,8,9],ten(10),ten(30)]:[[1,2,3,4,5],ten(20),ten(40)]
  for(const [col,indices] of columns.entries()){
   const {x,z,angle,width,height,base}=mounts[col],step=height+.09
   const stand=group(shell,side*x,0,z,-side*angle)
   const rail=width*.31
   for(const sign of [-1,1]){
    const x=sign*rail
    box(stand,steel,x,(7.65+base)/2,-.22,.082,7.65-base,.11)
    box(stand,rubber,x,(7.65+base)/2,-.164,.032,7.65-base,.016)
    box(stand,casing,x,7.13,-.22,.174,.56,.191,.015)
    box(stand,trim,x,7.11,-.119,.021,.327,.01)
    wire(stand,rubber,[[x,7.14,-.22],[x+sign*.16,6.9,-.24],[x+sign*.21,6.6,-.27],[x,6.31,-.18]],.018)
   }
   for(const [row,index] of indices.entries()){
    const frame=group(stand,0,base+step*(row+.5),0)
    box(frame,casing,0,0,-.089,width+.094,height+.084,.146,.031)
    box(frame,steel,0,0,-.035,width+.068,height+.061,.048,.019)
    box(frame,rubber,0,0,-.015,width+.036,height+.038,.027,.011)
    for(const sign of [-1,1]){
     const edge=sign*(width/2+.036)
     box(frame,casing,edge,0,-.017,.039,height*.8,.072,.008)
     box(frame,trim,edge,.048,.022,.012,.38,.006)
     for(const y of [-height*.36,height*.36])cyl(frame,rim,edge,y,.022,.011,.009,pi/2,8)
     box(frame,trim,sign*rail,-height/2-.023,-.009,.29,.009,.01)
     box(frame,steel,sign*rail,0,-.178,.153,.373,.117,.012)
     for(let i=0;i<10;i++)box(frame,rubber,sign*(.195+i*.042),.18,-.166,.017,.29,.015)
    }
    const face=plane(frame,monitor(maps[index]),0,0,0,width,height)
    root.attach(face)
    screens[index]=face
   }
  }
 }
 bake(shell)
 const {wall,wallFaces}=marketWall(scene,screens)
 return {root,screens,maps,wall,wallFaces}
}
