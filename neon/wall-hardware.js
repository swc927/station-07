import {group,box,cyl,plane,bake,metal,glow,pi} from './kit.js'

// Each rear service bay holds two columns. Keep the original hardware units
// and scale the casing and the individual, pickable faces together.
const radius=7.85,level=3.3,turn=pi/16
const sx=(2*radius*Math.tan(turn/2)-.01)/3.14,sy=.56

export function wallCamera(cam,bank){
 const angle=bank?(3-bank)*2*turn:0
 cam.position.set(0,level,bank?0:-5.5)
 cam.rotation.set(0,pi+angle,0,'YXZ')
 // Omit the forward screens and projector without clipping the end bays.
 cam.near=bank?4.4:9.25
 const controls=innerWidth<=660?208:innerHeight<=540?94:124
 const usable=Math.max(.38,1-controls/innerHeight)
 const half=bank?Math.max(.27/usable,.213/cam.aspect):Math.max(.218/usable,.69/cam.aspect)
 cam.fov=2*Math.atan(half)*180/pi
 cam.updateProjectionMatrix()
}

export function marketWall(scene,screens){
 const wall=group(scene),shell=group(wall),wallFaces=[]
 wall.visible=false
 const steel=metal(0x566e83,.33,.64),edge=metal(0x8aaaba,.29,.74)
 const casework=metal(0x1a3041,.43,.52),rubber=metal(0x050c16,.64,.19)
 const ice=glow(0x58defb,1.56),amber=glow(0xffa354,1.53),signal=glow(0xf33868,1.41)
 const width=2.99,height=width*476/1120
 for(let col=0;col<10;col++){
  const a=(4.5-col)*turn,x=Math.sin(a)*radius,z=Math.cos(a)*radius
  const bank=group(shell,x,level,z,pi+a)
  bank.scale.set(sx,sy,sx)
  // Recessed carrier, twin suspension posts and stainless end clamps.
  box(bank,rubber,0,0,-.137,3.14,7.09,.104)
  for(const side of [-1,1]){
   const post=side*1.16
   box(bank,casework,post,.52/sy,-.224,.19,7.64/sy,.095)
   box(bank,steel,post,.52/sy,-.168,.093,7.64/sy,.031)
   box(bank,rubber,post,.52/sy,-.146,.037,7.64/sy,.014)
   box(bank,edge,side*1.549,0,-.057,.017,7.03,.051)
   for(const sign of [-1,1]){
    const y=sign*3.57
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
   const y=sign*3.568
   box(bank,steel,0,y,-.075,3.075,.148,.06,.015)
   box(bank,rubber,0,y,-.038,1.955,.108,.018)
   box(bank,sign>0?ice:amber,0,y,-.018,1.106,.023,.013)
  }
  for(let row=0;row<5;row++){
   // Number pairs left to right, top to bottom within each ten-screen bay.
   const index=Math.floor(col/2)*10+row*2+col%2,y=(2-row)*1.4
   box(bank,casework,0,y,-.084,3.096,1.378,.115,.037)
   box(bank,steel,0,y,-.034,3.077,1.35,.041,.017)
   box(bank,rubber,0,y,-.015,3.04,1.317,.024,.011)
   for(const side of [-1,1]){
    box(bank,edge,side*1.533,y,-.008,.032,.737,.026)
    box(bank,rubber,side*1.533,y,.007,.035,.519,.012)
    box(bank,side===(col%2?1:-1)?amber:ice,side*1.533,y,.016,.012,.37,.006)
    for(const end of [-1,1]){
     cyl(bank,edge,side*1.527,y+end*.519,.002,.015,.015,pi/2,6)
     box(bank,casework,side*1.24,y+end*.678,-.014,.433,.038,.021)
    }
   }
   // Keep each plane outside the static mesh merge. Picking and CSS
   // projection use its original size and world transform.
   wallFaces[index]=plane(wall,screens[index].material,x,level+y*sy,z,width*sx,height*sy,0,pi+a)
  }
 }
 bake(shell)
 return {wall,wallFaces}
}
