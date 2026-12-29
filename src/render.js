import * as T from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import {softBox} from './kit.js'
import {createRoom} from './room.js'
import {createDesk,projector} from './desk.js'
import {createOperator} from './operator.js'
import {createHologram} from './holo.js'
import {createTelemetry} from './telemetry.js'

export function createStage(canvas){
 const renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',alpha:false})
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(32,1,.025,86)
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1
 softBox(renderer,scene)
 const room=createRoom(scene,renderer)
 const telemetry=createTelemetry(),desk=createDesk(scene,telemetry.textures)
 const operator=createOperator(),holo=createHologram()
 holo.group.scale.setScalar(.84);holo.group.position.set(...projector);scene.add(operator.group,holo.group)
 const hit=new T.Mesh(new T.SphereGeometry(.29,20,12),new T.MeshBasicMaterial({visible:false}))
 hit.position.set(projector[0],projector[1]+.39,projector[2]);scene.add(hit)
 const helmet=new T.Mesh(new T.SphereGeometry(.174,16,10),hit.material)
 helmet.position.set(0,1.393,-.155)
 const torso=new T.Mesh(new T.BoxGeometry(.479,.902,.474),hit.material)
 torso.position.set(0,.815,-.012)
 scene.add(helmet,torso)
 const rt=new T.WebGLRenderTarget(8,8,{type:T.HalfFloatType,samples:innerWidth<760?0:4})
 const composer=new EffectComposer(renderer,rt)
 const bloom=new UnrealBloomPass(new T.Vector2(1,1),.205,.36,.69)
 const grade=new OutputPass()
 grade.material.fragmentShader=grade.material.fragmentShader.replace('#ifdef SRGB_TRANSFER',`
  vec2 xy=vUv-.5;
  gl_FragColor.rgb=mix(gl_FragColor.rgb,gl_FragColor.rgb*vec3(.12,.065,.04),.75*dot(xy,xy));
  gl_FragColor.rgb=mix(vec3(dot(gl_FragColor.rgb,vec3(.24,.69,.07))),gl_FragColor.rgb,1.13);
  #ifdef SRGB_TRANSFER`).replace('sRGBTransferOETF( gl_FragColor );',`sRGBTransferOETF( gl_FragColor );
  gl_FragColor.rgb+=.012*(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5);`)
 composer.addPass(new RenderPass(scene,camera));composer.addPass(bloom);composer.addPass(grade)
 function resize(scale=1){
  const w=innerWidth,h=innerHeight
  const ratio=Math.min(devicePixelRatio,1.6,Math.sqrt(2400000/(w*h)))*scale
  camera.aspect=w/h;camera.updateProjectionMatrix()
  renderer.setPixelRatio(ratio);renderer.setSize(w,h,false)
  composer.setPixelRatio(ratio);composer.setSize(w,h)
  bloom.setSize(Math.floor(w*ratio*.67),Math.floor(h*ratio*.67))
 }
 resize()
 function render(t,bands,mode=0,progress=-1,blur=1){
  room.update(t,blur);operator.update(t);desk.update(t,bands)
  telemetry.update(t,bands,mode,progress);holo.update(t,bands,mode,progress)
  composer.render()
 }
 const ray=new T.Raycaster()
 function pick(x,y){
  ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera)
  const list=[...desk.screens,hit,helmet,torso]
  const object=ray.intersectObjects(list,false)[0]?.object
  return Math.min(4,list.indexOf(object))
 }
 return {camera,render,resize,pick,panels:telemetry.textures.map(t=>t.image)}
}
