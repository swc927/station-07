import {group,box,cyl,plane,bake,metal,glow,pi} from './kit.js'

// Physical dimensions in metres. The mesh and its metal surround always
// use the same grid, including when a 20-screen section fills a wide view.
const pitch=1.2,rise=.535,width=1.156,height=.49,level=3.68,depth=3.3,distance=7
function slot(index,columns,rows){
 const local=index%20
 const groupWidth=columns===10?2:columns===5?1:columns
 const col=columns>=5?Math.floor(index/20)*groupWidth+local%groupWidth:local%columns
 const row=Math.floor(local/groupWidth)
 return [(col-(columns-1)/2)*pitch,((rows-1)/2-row)*rise]
}

export function wallCamera(cam,bank,{wall,wallFaces}){
 const wide=innerWidth>innerHeight
 const columns=bank?(wide?4:2):(wide?10:5)
 const rows=(bank?20:100)/columns
 const {racks,margin}=wall.userData
 if(wall.userData.bank!==bank||wall.userData.columns!==columns){
  wall.userData.bank=bank
  wall.userData.columns=columns
  for(const [count,rack] of racks)rack.visible=count===columns
  wallFaces.forEach((face,i)=>{
   // Park inactive planes behind the lens. Three's raycaster and the CSS
   // widget projector still process invisible meshes in their input lists.
   const shown=!bank||Math.floor(i/20)===bank-1
   face.visible=shown
   face.position.set(...slot(i,columns,rows),shown?0:distance+1)
  })
 }
 const pad=Math.min(margin,innerHeight*.35)
 const usable=(innerHeight-2*pad)/innerHeight
 const spanX=columns*pitch+.09,spanY=rows*rise+.12
 // Keep the camera normal to the wall. Allow minor vertical adjustment
 // to fill common displays, without skewing the outermost prices.
 const scaleY=Math.max(.91,Math.min(1.14,spanX*usable/(spanY*cam.aspect)))
 const size=columns===5?.5:1
 wall.scale.set(size,size*scaleY,size)
 const span=size*Math.max(spanY*scaleY/usable,spanX/(cam.aspect*.986))
 cam.position.set(0,level,depth-distance)
 cam.rotation.set(0,pi,0,'YXZ')
 cam.near=distance-.12
 cam.fov=2*Math.atan(span/(2*distance))*180/pi
 cam.updateProjectionMatrix()
}

export function marketWall(scene,screens){
 const wall=group(scene,0,level,depth,pi)
 wall.visible=false
 const racks=new Map()
 wall.userData={racks,margin:68}
 // A wrapping toolbar, a phone notch or a disconnect button can change
 // the available height without a window resize.
 const bars=[...document.querySelectorAll('#wallControls > .wallBar')]
 const observer=new ResizeObserver(()=>{
  if(!wall.visible)return
  const [top,bottom]=bars.map(bar=>bar.getBoundingClientRect())
  wall.userData.margin=Math.max(top.bottom,innerHeight-bottom.top)+9
 })
 bars.forEach(bar=>observer.observe(bar))
 const steel=metal(0x526e86,.31,.65),edge=metal(0x9ab0c2,.33,.73)
 const casing=metal(0x1b334c,.45,.53),rubber=metal(0x050d18,.61,.17)
 const ice=glow(0x5be9fe,1.8),amber=glow(0xffac59,1.45)
 // Four carrier sizes share just one set of 100 faces, textures and hit targets.
 for(const columns of [10,5,4,2]){
  const rows=(columns>=5?100:20)/columns
  const rack=group(wall),w=columns*pitch,h=rows*rise
  racks.set(columns,rack)
  box(rack,rubber,0,0,-.078,w+.088,h+.114,.094,.032)
  for(const sign of [-1,1]){
   const x=sign*(w/2+.022),y=sign*(h/2+.027)
   box(rack,steel,0,y,-.037,w+.072,.049,.058,.01)
   box(rack,casing,0,y,-.007,w-.027,.03,.008)
   box(rack,steel,x,0,-.037,.052,h,.064,.011)
   box(rack,sign<0?amber:ice,x,0,-.003,.009,h-.08,.009)
  }
  for(let col=0;col<columns;col++){
   const x=(col-(columns-1)/2)*pitch
   const light=col%2?ice:amber
   for(const sign of [-1,1]){
    const y=sign*(h/2+.027)
    box(rack,steel,x,y,-.187,.083,1.64,.092)
    box(rack,rubber,x,y,-.133,.036,1.63,.019)
    box(rack,light,x,y,-.002,.36,.008,.008)
    for(const side of [-1,1]){
     box(rack,edge,x+side*.39,y,-.008,.114,.029,.021)
     cyl(rack,rubber,x+side*.39,y,.004,.008,.006,pi/2,8)
    }
   }
  }
  for(let i=0;i<columns*rows;i++){
   const [x,y]=slot(i,columns,rows)
   box(rack,steel,x,y,-.03,pitch-.006,rise-.006,.049)
   box(rack,rubber,x,y,-.01,width+.026,height+.026,.017)
   for(const side of [-1,1]){
    const post=x+side*(width/2+.014)
    box(rack,casing,post,y,-.005,.011,.294,.011)
    box(rack,i%2?ice:amber,post,y,.001,.006,.102,.003)
   }
  }
  bake(rack)
  rack.visible=columns===10
 }
 const wallFaces=screens.map((screen,i)=>plane(wall,screen.material,...slot(i,10,10),0,width,height))
 return {wall,wallFaces}
}
