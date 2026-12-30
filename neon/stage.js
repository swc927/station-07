import * as T from 'three'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js'
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js'
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js'
import {chamber} from './chamber.js'
import {lensProjector} from './lens-projector.js'
import {overhead} from './displays.js'
import {instruments} from './instruments.js'
import {createExplorer} from './explorer.js'
import {createHologram} from './holo.js'
import {group,mesh,shade,ring,star,gold,beam,V,pi} from './kit.js'
import {sites,clamp,blend} from './motion.js'

export function createStage(canvas,manual=false){
 const renderer=new T.WebGLRenderer({canvas,alpha:!manual,powerPreference:'high-performance'})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.907
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(48,1,.042,750)
 const hall=chamber(scene,renderer,manual),panels=instruments(scene),hero=createExplorer(),hologram=createHologram()
 scene.add(hero.group,hologram.group)
 hero.group.traverse(o=>{if(o.isMesh&&!o.material.transparent){o.castShadow=true;o.receiveShadow=true}})
 hologram.group.position.y=.588;hologram.group.scale.setScalar(3.11)
 const markets=manual?null:overhead(scene)
 const project=manual?null:lensProjector(renderer)
 const contact=shade(scene,0,0,.89,.767,.49)
 const target=group(scene);ring(target,beam,0,.023,0,.343,.012);ring(target,gold,0,.031,0,.292,.009)
 const pin=mesh(target,new T.OctahedronGeometry(.052),star,0,.19,0);pin.scale.y=1.74
 const rt=new T.WebGLRenderTarget(8,8,{type:T.HalfFloatType,samples:innerWidth<760?0:4})
 const composer=new EffectComposer(renderer,rt)
 const bloom=new UnrealBloomPass(new T.Vector2(1,1),.262,.38,.86)
 const tone=new OutputPass()
 tone.material.fragmentShader=tone.material.fragmentShader.replace('#ifdef SRGB_TRANSFER',`
 // Expose public widgets behind the canvas only on visible monitor pixels.
 if(gl_FragColor.a<0.){gl_FragColor=vec4(0.);return;}
 gl_FragColor.a=1.;
 vec2 pos=vUv-.5;
 gl_FragColor.rgb*=1.-dot(pos,pos)*.438;
 gl_FragColor.rgb=mix(vec3(dot(gl_FragColor.rgb,vec3(.25,.65,.10))),gl_FragColor.rgb,1.124);
 #ifdef SRGB_TRANSFER`)
 composer.addPass(new RenderPass(scene,camera));composer.addPass(bloom);composer.addPass(tone)
 function resize(){
  const w=innerWidth,h=innerHeight
  const ratio=Math.min(devicePixelRatio,1.66,Math.sqrt(2340000/(w*h)))
  camera.aspect=w/h;camera.updateProjectionMatrix()
  renderer.setPixelRatio(ratio);renderer.setSize(w,h,false)
  composer.setPixelRatio(ratio);composer.setSize(w,h)
  bloom.setSize(Math.floor(w*ratio*.55),Math.floor(h*ratio*.55))
 }
 resize()
 const ray=new T.Raycaster(),ground=new T.Plane(new V(0,1,0),0),center=new T.Sphere(new V(0,1.99,0),1.16)
 function pick(x,y){
  ray.setFromCamera(new T.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),camera)
  if(markets?.wall.visible){
   const hit=ray.intersectObjects(markets.wallFaces,false)[0]
   return hit?{id:3+markets.wallFaces.indexOf(hit.object)}:null
  }
  const beacon=markets?.root.visible&&markets.beacons.pick(ray)
  if(beacon)return beacon
  const screens=markets?.root.visible?panels.screens.concat(markets.screens):panels.screens
  const hit=ray.intersectObjects(screens,false)[0]
  const point=ray.ray.intersectPlane(ground,new V())
  const core=ray.ray.intersectSphere(center,new V())
  if(hit&&(!core||hit.distance<camera.position.distanceTo(core)))return {id:screens.indexOf(hit.object)+1}
  if(core)return {id:0}
  if(point&&point.length()<=8.08){
   const id=sites.findIndex(o=>Math.hypot(point.x-o.x,point.z-o.z)<o.r-.09)
   return {id,x:point.x,z:point.z}
  }
 }
 const interior=scene.children.filter(o=>!o.isLight&&o!==hall.exterior)
 function render(t,p,bins,mode=0,scan=-1,mark=null,first=false,day=0,env=0,outside=false,reading=false){
  hall.update(t,day,env,outside)
  bloom.strength = markets?.wall.visible ? .012 : reading ? .023 : outside ? .064 : markets?.root.visible ? .105-.022*day : .177-.055*day
  if(outside){
   const visible=interior.filter(o=>o.visible)
   for(const o of visible)o.visible=false
   composer.render();project?.(t)
   for(const o of visible)o.visible=true
   return
  }
  const wallMode=!!markets?.wall.visible
  if(markets){
   markets.light(t,wallMode)
   markets.beacons.update(t,camera,!wallMode&&!reading&&markets.root.visible)
  }
  contact.visible=!wallMode
  hero.group.visible=!first&&!wallMode;hero.group.position.set(p.x,p.y,p.z);hero.group.rotation.y=p.angle
  contact.position.set(p.x,.014,p.z);contact.material.opacity=.56-p.y*.372
  hero.update(t,p);hologram.update(t,bins,mode,scan)
  panels.update(t,mode,bins,scan,day)
  target.visible=!!mark
  if(mark){target.position.set(mark.x,0,mark.z);pin.position.y=.19+.044*Math.sin(t*6);pin.rotation.y=t*2.69}
  composer.render();project?.(t)
 }
 return {camera,render,markets,movie:hall.movie,pick,resize,ready:hall.ready,images:panels.images}
}
export function pose(cam,x,y,z,a,b,c,fov){
 cam.position.set(x,y,z);cam.lookAt(a,b,c);cam.fov=fov;cam.updateProjectionMatrix()
}
