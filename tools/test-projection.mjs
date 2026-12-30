import assert from 'node:assert/strict'
import {Mesh,PlaneGeometry,PerspectiveCamera,Vector3,Vector4} from 'three'
import {projectScreen} from '../neon/project-screen.js'

const camera=new PerspectiveCamera(48,1,.042,750)
const face=new Mesh(new PlaneGeometry(3.18,1.3515))
const element={style:{},hidden:false}
function check(visible,width=1120,height=476){
 face.updateMatrixWorld()
 camera.updateMatrixWorld()
 assert.equal(projectScreen(element,face,camera,width,height),visible)
 assert.equal(element.hidden, !visible)
 if(!visible)return
 const m=element.style.transform.slice(9,-1).split(',').map(Number)
 assert.equal(m.length,16)
 for(const [u,v] of [[0,0],[0,1],[1,0],[1,1],[.5,.5],[.2,.8]]){
  const point=new Vector3((u-.5)*3.18,(.5-v)*1.3515,0).applyMatrix4(face.matrixWorld).project(camera)
  const css=new Vector4(u*width,v*height,0,1).applyMatrix4({elements:m})
  assert(Math.abs(css.x/css.w-(point.x+1)*innerWidth/2)<1e-6)
  assert(Math.abs(css.y/css.w-(1-point.y)*innerHeight/2)<1e-6)
 }
}
for(const [width,height] of [[1440,810],[390,844]]){
 globalThis.innerWidth=width;globalThis.innerHeight=height
 camera.aspect=width/height;camera.updateProjectionMatrix()
 face.position.set(.5,.2,-6);face.rotation.set(.17,-.372,.05)
 check(true)
 check(true,560,238)
 face.position.set(0,0,6);check(false)
 face.position.set(0,0,-800);check(false)
 face.position.set(0,0,-.2);check(false)
 face.rotation.set(0,0,0);face.position.set(0,0,-.1);check(false)
 // A nearer widget covers a farther one within a transparent screen opening.
 face.position.set(0,0,-5);check(true)
 const front=Number(element.style.zIndex)
 face.position.z=-8;check(true)
 assert(front<0&&front>Number(element.style.zIndex))
 face.position.set(100,0,-5);check(false)
 face.rotation.y=Math.PI;face.position.set(0,0,-6);check(false)
 face.rotation.y=0;check(true)
}
console.log('PASS monitor projection, oblique perspective, clipping, back faces and viewport changes')
