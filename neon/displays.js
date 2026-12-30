// The same canvases drive the overhead monitors and the close-up market controls.
import * as T from 'three'
import {group,metal,glow,box,cyl,wire,bake,plane,drawMap} from './kit.js'
import {marketWall} from './wall-hardware.js'

export function overhead(scene){
 const root=group(scene),shell=group(root)
 const casing=metal(0x172332),steel=metal(0x537389),rim=metal(0x8399a8),rubber=metal(0x070f19,.58,.2)
 const maps=[],screens=[]
 for(const side of [-1,1]){
  const trim=glow(side<0?0xffab47:0x26dfff,1.85)
  const support=group(shell,side*4.77,side<0?3.41:3.61,-2.02,-side*.372)
  for(const sign of [-1,1]){
   const x=sign*1.06
   box(support,steel,x,1.82,-.24,.073,3.84,.106)
   box(support,rubber,x,1.59,-.18,.024,3.26,.022)
   box(support,casing,x,.95,-.234,.162,.88,.189,.018)
   box(support,trim,x,.947,-.13,.021,.404,.01)
   box(support,steel,x,0,-.14,.2,.31,.31,.032)
   wire(support,rubber,[[x,1.44,-.23],[x+.16*sign,.93,-.36],[x+.35*sign,.49,-.32],[x,.14,-.16]],.016)
  }
  const frame=group(support)
  frame.rotation.x=.17
  box(frame,casing,0,0,-.018,3.32,1.488,.118,.055)
  box(frame,steel,0,0,.024,3.26,1.45,.069,.029)
  box(frame,rubber,0,0,.056,3.236,1.418,.038,.019)
  for(const sign of [-1,1]){
   box(frame,casing,1.624*sign,0,.06,.075,.95,.061,.013)
   box(frame,trim,1.623*sign,.05,.094,.016,.55,.007)
   for(const y of [-.422,.422])cyl(frame,rim,1.624*sign,y,.094,.019,.01,Math.PI/2,8)
   box(frame,trim,sign*1.19,-.718,.06,.51,.012,.012)
   box(frame,steel,sign*.63,.08,-.095,.156,1.25,.092,.014)
   for(let i=0;i<12;i++)box(frame,rubber,sign*(.77+i*.056),.27,-.082,.02,.44,.026)
  }
  const map=drawMap(1120,476,()=>{})
  const face=plane(frame,new T.MeshBasicMaterial({map,color:new T.Color(1.52,1.54,1.58)}),0,0,.078,3.18,1.3515)
  root.attach(face)
  maps.push(map);screens.push(face)
 }
 bake(shell)
 const {wall,wallFaces}=marketWall(scene,maps)
 return {root,screens,maps,wall,wallFaces}
}
