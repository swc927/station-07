import * as T from 'three'
import {group,box,cyl,plane,bake,metal,glow,drawMap,pi} from './kit.js'

// Five banks follow the rear service bays. The two bridge positions share
// their source textures with the first two panels in the gallery.
export function marketWall(scene,maps){
 const wall=group(scene),shell=group(wall),wallFaces=[]
 wall.visible=false
 const steel=metal(0x566e83,.33,.64),edge=metal(0x8aaaba,.29,.74)
 const casework=metal(0x1a3041,.43,.52),rubber=metal(0x050c16,.64,.19)
 const ice=glow(0x58defb,1.56),amber=glow(0xffa354,1.53),signal=glow(0xf33868,1.41)
 const width=2.99,height=width*476/1120,radius=7.85
 while(maps.length<20)maps.push(drawMap(1120,476,()=>{}))
 for(let col=0;col<5;col++){
  const a=(2-col)*pi/8,x=Math.sin(a)*radius,z=Math.cos(a)*radius
  const bank=group(shell,x,3.3,z,pi+a)
  // Recessed carrier, twin suspension posts and stainless end clamps.
  box(bank,rubber,0,0,-.137,3.14,5.69,.104)
  for(const side of [-1,1]){
   const post=side*1.16
   box(bank,casework,post,.52,-.224,.19,7.64,.095)
   box(bank,steel,post,.52,-.168,.093,7.64,.031)
   box(bank,rubber,post,.52,-.146,.037,7.64,.014)
   box(bank,edge,side*1.549,0,-.057,.017,5.63,.051)
   for(const sign of [-1,1]){
    const y=sign*2.87
    box(bank,casework,post,y,-.114,.325,.384,.165,.028)
    box(bank,steel,post,y,-.027,.257,.256,.04,.016)
    box(bank,rubber,post,y,.001,.138,.186,.033)
    box(bank,sign>0?ice:signal,post,y,.021,.034,.118,.008)
    for(let i=0;i<6;i++){
     const slot=box(bank,steel,side*(.66+i*.041),y,-.014,.021,.087,.043)
     slot.rotation.z=-side*.43
    }
   }
  }
  for(const sign of [-1,1]){
   const y=sign*2.868
   box(bank,steel,0,y,-.075,3.075,.148,.06,.015)
   box(bank,rubber,0,y,-.038,1.955,.108,.018)
   box(bank,sign>0?ice:amber,0,y,-.018,1.106,.023,.013)
  }
  for(let row=0;row<4;row++){
   const index=5*row+col,y=(1.5-row)*1.4
   box(bank,casework,0,y,-.084,3.096,1.378,.115,.037)
   box(bank,steel,0,y,-.034,3.077,1.35,.041,.017)
   box(bank,rubber,0,y,-.015,3.04,1.317,.024,.011)
   for(const side of [-1,1]){
    box(bank,edge,side*1.533,y,-.008,.032,.737,.026)
    box(bank,rubber,side*1.533,y,.007,.035,.519,.012)
    box(bank,index===0?amber:ice,side*1.533,y,.016,.012,.37,.006)
    for(const end of [-1,1]){
     cyl(bank,edge,side*1.527,y+end*.519,.002,.015,.015,pi/2,6)
     box(bank,casework,side*1.24,y+end*.678,-.014,.433,.038,.021)
    }
   }
   // Keep each plane outside the static mesh merge. Picking and CSS
   // projection use its original size and world transform.
   const material=new T.MeshBasicMaterial({map:maps[index],color:new T.Color(1.52,1.54,1.58)})
   wallFaces[index]=plane(wall,material,x,3.3+y,z,width,height,0,pi+a)
  }
 }
 bake(shell)
 return {wall,wallFaces}
}
