import {Matrix4} from 'three'

const local=new Matrix4(),clip=new Matrix4(),viewport=new Matrix4()
let viewportWidth,viewportHeight
function resize(){
 viewportWidth=innerWidth
 viewportHeight=innerHeight
}
if(typeof window!=='undefined'){
 resize()
 window.addEventListener('resize',resize)
}

// Run after Three has updated camera and face matrices. The element and canvas
// share the viewport, so use CSS pixels independent of the drawing buffer's DPR.
export function projectScreen(element,face,camera,width=1120,height=476){
 const {width:w,height:h}=face.geometry.parameters
 const halfX=(viewportWidth??innerWidth)/2,halfY=(viewportHeight??innerHeight)/2
 local.set(w/width,0,0,-w/2, 0,-h/height,0,h/2, 0,0,1,0, 0,0,0,1)
 clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
     .multiply(face.matrixWorld).multiply(local)
 // Map homogeneous clip x/y to CSS pixels. Preserve w for the browser's
 // perspective divide, even when the player views a monitor from the side.
 viewport.set(halfX,0,0,halfX, 0,-halfY,0,halfY, 0,0,1,0, 0,0,0,1).multiply(clip)
 const m=viewport.elements
 let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
 for(let i=0;i<4;i++){
  const u=(i&1)*width,v=(i>>1)*height
  const depth=m[3]*u+m[7]*v+m[15]
  if(depth<=camera.near||depth>=camera.far){element.hidden=true;return false}
  const x=(m[0]*u+m[4]*v+m[12])/depth,y=(m[1]*u+m[5]*v+m[13])/depth
  left=Math.min(left,x);right=Math.max(right,x)
  top=Math.min(top,y);bottom=Math.max(bottom,y)
 }
 // CSS axes point right and down. A non-positive projected area is edge-on
 // or rear-facing. Bound extremely close projections before rasterization.
 const area=(m[0]*m[15]-m[3]*m[12])*(m[5]*m[15]-m[7]*m[13])-
            (m[1]*m[15]-m[3]*m[13])*(m[4]*m[15]-m[7]*m[12])
 if(!(area>0&&right>0&&left<2*halfX&&bottom>0&&top<2*halfY&&
      right-left<6*halfX&&bottom-top<6*halfY)){
  element.hidden=true
  return false
 }
 const style=element.style
 if(!style.transformOrigin||style.width!==width+'px'||style.height!==height+'px'||style.position!=='fixed'){
  Object.assign(style,{position:'fixed',left:'0',top:'0',width:width+'px',height:height+'px',transformOrigin:'0 0'})
 }
 // Where two stacks overlap, the nearer widget must fill the WebGL opening.
 // Negative layers keep every widget below the transparent room canvas.
 style.zIndex=-Math.round(100*(m[15]+(m[3]*width+m[7]*height)/2))
 // Keep DOM content flat at z=0, with no depth interaction with other UI.
 m[2]=m[6]=m[14]=m[8]=m[9]=m[11]=0
 m[10]=1
 style.transform='matrix3d('+m.join(',')+')'
 if(element.hidden)element.hidden=false
 return true
}
