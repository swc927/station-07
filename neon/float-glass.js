import * as T from 'three'

// The opaque carrier stays on the pick plane. Its etched grid and light
// source are behind the glyphs, so the two layers separate in a side view.
function glass(ink,clock){
 return new T.ShaderMaterial({
  uniforms:{ink:{value:new T.Color(ink)},clock},
  vertexShader:`
   varying vec2 st;
   void main(){
    st=uv;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
  fragmentShader:`
   varying vec2 st;
   uniform vec3 ink;
   uniform float clock;
   void main(){
    vec2 p=st*vec2(2.4,1.);
    vec2 edge=min(st,1.-st)*vec2(2.4,1.);
    float rim=max(0.,min(edge.x,edge.y));
    float lateral=(st.x-.5)*(st.x-.5);
    float aa=max(fwidth(p.y),.002);
    vec2 mesh=abs(fract(p*8.+.5)-.5);
    float grid=(1.-smoothstep(.012,.012+aa*6.,min(mesh.x,mesh.y)))*clamp(.006/aa,.1,1.);
    float shaft=exp(-5.*st.y)*(.5+.5*cos(70.*st.x))*.014;
    float beam=exp(-7.*st.y-8.*lateral);
    float track=fract(clock*.14)*1.4-.2;
    float sweep=exp(-60.*abs(st.x-track));
    float border=1.-smoothstep(.003,.004+aa,rim);
    float bracket=1.-smoothstep(.102,.108+aa,edge.x+edge.y);
    float emitter=exp(-160.*rim)*exp(-19.*lateral)*(1.-st.y);
    vec3 dark=vec3(.0018,.004,.013);
    vec3 light=ink*(.011+.025*exp(-3.*edge.x)+grid*.024+shaft+beam*.145
      +border*(.11+.79*bracket+.65*sweep)+emitter*.98+sweep*.021);
    gl_FragColor=vec4(dark+light,1.);
   }`
 })
}

export function floatGlass(screens,wallFaces){
 const time={value:0}
 const beds=['#42ccff','#9b7afe','#19ffb6','#ff408e','#ffaf32'].map(color=>glass(color,time))
 const motion=matchMedia('(prefers-reduced-motion: reduce)')
 const layers=screens.map((screen,i)=>{
  const original=screen.material,map=original.map
  const text=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,color:new T.Color(1.32,1.42,1.47)})
  const faces=[screen,wallFaces[i]]
  const labels=faces.map(face=>{
   const label=new T.Mesh(face.geometry,text)
   label.visible=false
   label.renderOrder=2
   face.add(label)
   return label
  })
  let previous
  return (t,wall,still,now)=>{
   const style=map.userData.glass
   if(previous!==style){
    previous=style
    for(let j=0;j<2;j++){
     faces[j].material=beds[style]||original
     labels[j].visible=!!beds[style]
    }
   }
   // Keep a widget's exact cutout, depth and branding completely untouched.
   if(!beds[style])return
   const label=labels[wall?1:0]
   const phase=1.48*t+.31*(i%10)+.19*Math.floor(i/10)
   const wave=still?0:Math.sin(phase)
   const elapsed=(now-map.userData.tick?.at)/780
   const lift=!still&&elapsed>=0&&elapsed<1?Math.sin(Math.PI*elapsed)**2:0
   label.position.set(0,.0046*wave+.008*lift,.027+.004*wave+.007*lift)
   text.color.setRGB(1.32+lift*.45,1.42+lift*.45,1.47+lift*.45)
  }
 })
 return (t,wall)=>{
  const still=motion.matches
  time.value=still?0:t
  const now=performance.now()
  for(const update of layers)update(t,wall,still,now)
 }
}
