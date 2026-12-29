import * as THREE from 'three';

// Made with Natural Earth. Public domain, ne_110m_land.geojson, sampled on 232
// equal latitude parallels with longitude counts proportional to cos(latitude).
// https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_110m_land.geojson
// Each row is [span count, skip, run, ...]. Two bytes encode numbers >=128.
const landRows = `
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
fAIBBTEuAQMEBil8AQEGLQIBLgQBAwQseAECBisCATAHAikBBXMCAQUrNwIBKgQBcQEBBSomARMoBQJwCgEGKSQDEiQCAgUCbQoCBiclAhIkAgEE
BGsJAwcjAgEkAxAkAwICB2QMAwkLAhgkAhAlAgECBwEGAQFWDwQIDQEVIgYNJwMHAgECBVQOBQgOAhIgCAsoAggCAQIEVA0FCQ8BAgEOHgoKJwMH
AgEDA1MMBQgPAgEBDRwLCicBCgQFUAsECQ8DCh4KBwEDJwEGAgIDBU8MAggMBQodCwYCAi0IBFMBAgQCCggBAQoDIAsFEAEfCQIBA1EEBAEBBwkt
CgUOAx4IAlUCAQEGBgksCQQOBB0IAlYBBgkJKwUBAwEEAgoEHQcCVQEHAQEHBgEDKgsCAQEIBR0GAlsHCygCAwQFBwcKAw8GAVgLAwEDAwEoAQED
BwcHCQUOBgEGAQEBTQkBBAEtBgMBAQYHCAUOBgEGAksMAAUCAQEpBQMBAgQKBgECAQ8KAgICDgE3CAADBSkFBAUKGA4BAQEMATUMAAIFGQMDAgUB
AgIBAQQGChcMAgECCwEzCwYaAgEFAwECAwMIDBQKBwEDAwECATENCAsBBwIGAQIBAgIBAwQGDRQHDAECAgErAQMICAYOBgIDAggGDBYDEAIBJQwA
AQgCDwYDAgEIBw0VAQoBBBsBCAIBCAEIFgIBBQIDAQcHDR4CBRgFBAsVAgEDAQEBAgMDAQEIDR0BBQMCEgQCChUDAwEBBAECAQEIDBwCCA4CAgQC
BRQCCAENDBsBCggHFgIEBgcNGQIJCAkCAQEJFAIBAQEBAgEBAgcMGQIICAcDCBIBAgECAQEBAQIDDxoBCQUEEQEIAwMOIwEGEgECAgIDAQ4JAxQB
BhEBAQECBAINBwMUAQUUBQILBgIBARABBRICAQ4IAgQBCQEBERACEAUBBgIQBAIEARUCAAAAAAAAAAA=`;
const {sin, cos, PI, pow, sqrt, exp, abs} = Math;
const tau = 2*PI, rEarth = .317, originY = .46;
const V = THREE.Vector3;
const ice = [.035, .78, 1.14], white = [.68, 1.7, 2.0], red = [2.75, .055, .095];

function polar(a, y, r) {
  return new V(r * sin(a), y, r * cos(a));
}
function globe(lon, lat, r=rEarth) {
  return polar(lon, r*sin(lat), r*cos(lat));
}
function visitLand(callback) {
  const rows = atob(landRows);
  let i=0;
  const read = () => {
    const v = rows.charCodeAt(i++);
    return v < 128 ? v : (v-128)*128+rows.charCodeAt(i++);
  };
  for(let j=0; j<232; j++) {
    const lat = (j+.5)*PI/232-PI/2, n=Math.round(464*cos(lat));
    let k=0;
    for(let spans=read(); spans>0; spans--) {
      k+=read();
      const len=read();
      for(let m=0;m<len;m++) callback((k+m+.5)*tau/n-PI,lat,m===0 || m===len-1);
      k+=len;
    }
  }
}

// Group intricate line work into a single draw call per moving assembly.
function pen() {
  const positions=[], colors=[];
  function segment(p,q,color,energy=1) {
    positions.push(p.x,p.y,p.z,q.x,q.y,q.z);
    for (let k=0; k<2; k++) colors.push(color[0]*energy,color[1]*energy,color[2]*energy);
  }
  function path(fn, steps, color, energy=1) {
    let p=fn(0);
    for(let i=1; i<=steps; i++){
      const q=fn(i/steps);
      segment(p,q,color,energy); p=q;
    }
  }
  function arc(radius, height, color, energy=1, start=0, end=tau) {
    path(u=>polar(start+u*(end-start),height,radius),Math.ceil(32*(end-start)),color,energy);
  }
  function finish(parent,attenuate=false) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions,3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors,3));
    const material = attenuate ? new THREE.ShaderMaterial({
      ...blend, vertexColors:true,
      vertexShader:`varying vec3 signal;
        void main(){
          vec4 eye=modelViewMatrix*vec4(position,1.);
          float facing=dot(normalize(normalMatrix*position),normalize(-eye.xyz));
          signal=color*mix(.055,1.,smoothstep(-.28,.24,facing));
          gl_Position=projectionMatrix*eye;
        }`,
      fragmentShader:`varying vec3 signal; void main(){
        gl_FragColor=vec4(signal,1.);
        ${finishGLSL}
      }`
    }) : new THREE.LineBasicMaterial({...blend,vertexColors:true});
    const result = new THREE.LineSegments(geo,material);
    result.renderOrder=5; parent.add(result);
    return result;
  }
  return {segment,path,arc,finish};
}

const uniformsGLSL = `
  uniform float time, scan, bass, pixels;
  uniform sampler2D bands;
  const vec3 ice=vec3(.025,.8,1.18), hot=vec3(2.9,.045,.095);
  const float tau=6.2831853;
  float sweep(float y) {
    return 1.-smoothstep(.003,.046,abs(y - scan));
  }
`;
const finishGLSL = `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`;
const blend = {
  transparent:true, depthWrite:false, blending:THREE.AdditiveBlending, toneMapped:false
};

function dots(parent, uniforms, records, move) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(records.flatMap(v=>v.slice(0,3)),3));
  geometry.setAttribute('info', new THREE.Float32BufferAttribute(records.flatMap(v=>v.slice(3,6)),3));
  const mat = new THREE.ShaderMaterial({
    ...blend, uniforms,
    vertexShader: uniformsGLSL+`
      attribute vec3 info;
      varying vec3 tint;
      varying float halo;
      void main(){
        vec3 p=position;
        tint=ice;
        float size=.004;
        halo=0.;
        ${move}
        vec4 eye=modelViewMatrix*vec4(p,1.);
        float px=size*3.58*pixels*projectionMatrix[1][1]/max(-eye.z,.001);
        tint*=min(1.,px*px*.277);
        gl_PointSize=clamp(px,1.9,64.);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying vec3 tint;
      varying float halo;
      void main(){
        float r=length(gl_PointCoord-vec2(.5))*2.;
        float light=mix(1.-smoothstep(.4,1.,r),
            1.-smoothstep(.12,.3,r)+.4*exp(-r*3.)*(1.-smoothstep(.6,1.,r)),halo);
        gl_FragColor=vec4(tint,light*.61);
        ${finishGLSL}
      }`
  });
  const obj = new THREE.Points(geometry, mat);
  obj.renderOrder=6; obj.frustumCulled=false;
  parent.add(obj);
  return obj;
}

function makeProjector(parent, uniforms, rnd) {
  const disk=pen();
  for (const [r,c,k] of [[.041,white,1.6],[.054,ice,1.25],[.085,ice,.45],[.095,white,.8],[.155,ice,.44],[.196,ice,.7],[.237,ice,.36],[.247,ice,1.1]])
    disk.arc(r,.007,c,k);
  for(let j=0;j<180;j++){
    const a=tau*j/180;
    disk.segment(polar(a,.008,.216),polar(a,.008,j%5?.225:.235),j%30?ice:red,j%5?.6:1.3);
    if(j%3===0) disk.segment(polar(a,.008,.069),polar(a,.008,.076),ice);
  }
  disk.finish(parent);
  const gimbal=pen();
  for(let j=0; j<8; j++) {
    const a=tau*j/8;
    for(let k=0;k<5;k++) gimbal.arc(.17+.0017*k,.012,ice,.9,a,a+.51);
    gimbal.arc(.186,.012,j%2?white:red,.95,a+.45,a+.69);
    for(let k=0;k<9;k++) gimbal.arc(.122+.002*k,.011,ice,.75,a+.62,a+.73);
  }
  const rotary=gimbal.finish(parent);
  // Soft caustic on the glass with a concentrated laser source in the middle.
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(.5,.5),new THREE.ShaderMaterial({
    ...blend, uniforms,
    vertexShader:`varying vec2 st;
      void main() { st=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader:uniformsGLSL+`
      varying vec2 st;
      void main(){
        float r=length(st-.5)*2.;
        float l=exp(-7.*r)*2.+exp(-200.*r*r)*2.+(1.-smoothstep(.52,1.,r))*.095;
        gl_FragColor=vec4((ice+vec3(.25,.2,.2))*l*(1.+bass),1.);
        ${finishGLSL}
      }`
  }));
  pool.rotation.x=-PI/2; pool.position.y=.006;
  parent.add(pool);
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(.315,.045,.435,96,1,true),
    new THREE.ShaderMaterial({
      ...blend, uniforms, side:THREE.DoubleSide,
      vertexShader:`varying vec2 st;
        void main(){st=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:uniformsGLSL+`
        varying vec2 st;
        void main(){
          float a=st.x*tau, y=st.y;
          float streaks=pow(.5+.5*sin(73.*a+5.*sin(21.*a+time*.5)),14.);
          float power=(.14+streaks*.25+.1*cos(8.*a+time))*(1.-y)*(1.-y);
          gl_FragColor=vec4(ice,power*(.84+.28*bass));
          ${finishGLSL}
        }`
    }));
  cone.position.y=.223; cone.material.forceSinglePass=true;
  parent.add(cone);
  const dust = Array.from({length:1250},()=>[rnd(),rnd(),rnd(),rnd(),rnd(),rnd()]);
  dots(parent,uniforms,dust,`
    float phase=fract(p.x+time*(.032+p.z*.14));
    float a=tau*p.y+time*(.15+info.z*.27);
    float radius=(.02+.34*smoothstep(0.,.6,phase))*sqrt(info.x);
    p=vec3(sin(a)*radius,phase*.85,cos(a)*radius);
    size=.001+info.y*.004;
    tint*=.82*(1.-phase)*(.7+.3*sin(7.*time+info.z*32.))+sweep(p.y-.46);
  `);
  return t=>{rotary.rotation.y=t*.23;};
}

function makeEarth(parent,uniforms,rnd) {
  const body=new THREE.Group();
  body.rotation.z=-.155; parent.add(body);
  const earth=new THREE.Group(); body.add(earth);
  // A partially transmissive core dims the background. Fresnel marks the limb.
  const shell=new THREE.Mesh(new THREE.SphereGeometry(.3158,80,56),new THREE.ShaderMaterial({
    ...blend, uniforms, blending:THREE.NormalBlending,
    vertexShader:`varying vec3 norm,view; varying float y;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        norm=normalMatrix*normal; view=-p.xyz; y=position.y;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:uniformsGLSL+`
      varying vec3 norm,view; varying float y;
      void main(){
        float edge=1.-max(0.,dot(normalize(norm),normalize(view)));
        float rim=pow(edge,3.);
        vec3 c=vec3(.002,.022,.052)+ice*(.013+rim*.82+pow(edge,8.)*1.6+sweep(y)*.4);
        gl_FragColor=vec4(c,.83+.16*rim);
        ${finishGLSL}
      }`
  }));
  shell.renderOrder=4; parent.add(shell);
  const land=[];
  visitLand((lon,lat,coast)=>{
    const v=globe(lon,lat);
    land.push([v.x,v.y,v.z,rnd(),coast?1:0,rnd()]);
  });
  dots(earth,uniforms,land,`
    vec3 n=normalize(normalMatrix*p);
    vec3 eyeDir=normalize(-(modelViewMatrix*vec4(p,1.)).xyz);
    float facing=dot(n,eyeDir);
    float visibility=smoothstep(-.05,.32,facing);
    float y=dot(normalize(vec3(modelMatrix[0].y,modelMatrix[1].y,modelMatrix[2].y)),p);
    float beam=sweep(y);
    float row=smoothstep(.68,1.,cos(p.y*28.-time*1.2));
    size=.00435+.00085*info.z+.001*info.y;
    tint=(ice+vec3(.27,.22,.22)*info.y+vec3(.2,.2,.3)*row)
      *(.5+info.x*.8+beam*3.+.09*sin(info.z*45.+time*3.))*visibility;
  `);
  const grid=pen();
  for(let j=0;j<12;j++) {
    grid.path(f=>globe(j*PI/6,PI*(f-.5)),90,ice,.125);
  }
  for(let j=-5;j<=5;j++) grid.arc(cos(j*PI/12)*rEarth,sin(j*PI/12)*rEarth,ice,j===0?.3:.12);
  for(let i=0;i<180;i++) {
    const a=tau*i/180;
    grid.segment(globe(a,0,.323),globe(a,0,i%5?.327:.335),ice,i%5?.35:.7);
  }
  grid.finish(earth,true);

  // Illustrative relay network. Arc heights are artistic, not orbital data.
  const hubs=[[104,1],[140,36],[78,23],[55,25],[2,49],[31,30],[18,-34],[116,40],
    [151,-34],[37,56],[-74,41],[-122,37],[-46,-23],[-100,20],[-157,21],[174,-37]];
  const pins=hubs.map(([a,b])=>globe(a*PI/180,b*PI/180,.321));
  const routes=[[0,1],[0,2],[0,3],[0,7],[0,8],[1,7],[1,8],[1,14],[2,3],[2,7],
    [3,6],[3,4],[3,5],[4,5],[4,9],[4,10],[5,6],[7,9],[10,11],[10,13],[11,14],
    [10,12],[6,12],[8,15],[14,15]];
  const paths=pen();
  const packets=pins.map(v=>[v.x,v.y,v.z,rnd(),1,0]);
  const arcs=[];
  for(const [idx,[a,b]] of routes.entries()) {
    const A=pins[a],B=pins[b];
    const h=.012+.157*A.distanceTo(B);
    const sample=u=>A.clone().lerp(B,u).setLength(.321+h*4*u*(1-u));
    arcs.push(sample);
    paths.path(sample,52,idx%4===2?red:ice,idx%4===2?.62:.54);
    packets.push([0,0,0,rnd(),0,idx%4===2?1:0]);
  }
  paths.finish(earth,true);
  const packetLayer=dots(earth,uniforms,packets,`
    halo=1.;
    vec3 norm=normalize(normalMatrix*p);
    float visible=smoothstep(-.3,.17,dot(norm,normalize(-(modelViewMatrix*vec4(p,1.)).xyz)));
    tint=(info.y>0. || info.z>0.?hot:vec3(.72,1.8,2.9))*visible;
    size=info.y>0.?.043+.009*cos(time*4.+info.x*18.):.022;
  `);
  // Offset orbits with moving white tracking markers.
  const orbit=pen(), satellites=[];
  for(let i=0;i<2;i++){
    const r=i===0?.396:.366;
    const rotation=new THREE.Euler(i===0?.35:-.48,.24,i===0?.18:-.42);
    const sample=t=>polar(t*tau,0,r).applyEuler(rotation);
    orbit.path(sample,200,ice,.45);
    orbit.path(t=>sample(t*.16+.4*i),40,white,.9);
    satellites.push(sample);
  }
  const orbital=orbit.finish(parent,true);
  const trackers=dots(parent,uniforms,[[0,0,0,0,0,0],[0,0,0,0,0,0]],`
    size=.034; halo=1.; tint=vec3(.7,1.8,2.4);
  `);
  return t=>{
    earth.rotation.y=-.95+t*.071;
    const attr=packetLayer.geometry.attributes.position;
    arcs.forEach((fn,i)=>{
      const v=fn((t*(.16+.029*(i%5))+i*.379)%1);
      attr.setXYZ(i+pins.length,v.x,v.y,v.z);
    });
    attr.needsUpdate=true;
    orbital.rotation.y=t*.16;
    trackers.rotation.y=t*.16;
    const s=trackers.geometry.attributes.position;
    satellites.forEach((fn,i)=>{const v=fn(t*(i?-.07:.093)+i*.32); s.setXYZ(i,v.x,v.y,v.z);});
    s.needsUpdate=true;
  };
}

function makeSpectrum(parent, uniforms) {
  const lines=44, steps=292, attr=[],idx=[];
  for (let i=0;i<lines;i++) for (let j=0;j<=steps;j++) {
    const k=attr.length/3;
    attr.push(j/steps,i/(lines-1),0);
    if(j>0) idx.push(k-1,k);
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(attr,3)); geo.setIndex(idx);
  const layer=new THREE.LineSegments(geo, new THREE.ShaderMaterial({
    ...blend,uniforms,blending:THREE.NormalBlending,vertexShader:uniformsGLSL+`
      varying vec3 hue;
      void main(){
        float p=tau*position.x, q=position.y, k=2.*q-1.;
        float a=p+.36*sin(p*3.+time);
        float f=abs(1.-2.*position.x);
        float bin=texture2D(bands, vec2(.005+f*f*.795,.5)).r;
        float swell=.073*sin(a*3.+time)+.045*sin(5.*p-time*.76);
        float flow=p*2.+time*.96+k*1.86;
        float y=swell+.095*sin(flow)*(.86+.15*cos(time+4.*p))+.051*k+bin*.108*k;
        float r=.238+.091*cos(flow)+.025*cos(6.*p+time*1.5)+.048*bin;
        vec3 v=vec3(sin(p)*r,y,cos(p)*r);
        hue=mix(ice,hot,smoothstep(.44,.78,k))*(.24+.67*pow(abs(k),4.)+.39*bin+sweep(y));
        if(position.y<.01 || position.y>.99) hue*=3.;
        // Reduce additive buildup when the whole ribbon covers very few pixels.
        vec4 eye=modelViewMatrix*vec4(v,1.);
        hue*=clamp(.0045*pixels*projectionMatrix[1][1]/max(.01,-eye.z),.18,1.);
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`varying vec3 hue; void main(){
      gl_FragColor=vec4(hue,.81);
      ${finishGLSL}
    }`
  }));
  layer.frustumCulled=false; layer.renderOrder=5; parent.add(layer);
  const bars=Array.from({length:128*19},(_,i)=>[Math.floor(i/19)/128,(i%19)/18,0,0,0,0]);
  dots(parent,uniforms,bars,`
    float angle=tau*position.x;
    float f=abs(1.-2.*position.x);
    float bin=texture2D(bands,vec2(.005+.84*f*f,.5)).r;
    float y=-.045+position.y*(.094+.22*bin+.09*pow(.5+.5*sin(angle*6.+time*2.),2.));
    angle=mod(angle+time*.1,tau);
    p=vec3(.084*sin(angle),y,.084*cos(angle));
    size=.0035;
    tint=position.y>.99?hot:ice*(.5+bin);
  `);
  return t=>{parent.rotation.y=t*.18;};
}

function makeTerrain(parent, uniforms, rnd) {
  const geo=new THREE.PlaneGeometry(.82,.82,136,136);
  geo.rotateX(-PI/2);
  const pos=geo.attributes.position;
  const field=Float32Array.from({length:128*128},rnd);
  function noise(x,z) {
    const i=Math.floor(x),j=Math.floor(z);
    const a=x-i,b=z-j;
    const pick=(i,j)=>field[128*(i&127)+(j&127)];
    return (pick(i,j)*(1-a)+pick(i+1,j)*a)*(1-b)+(pick(i,j+1)*(1-a)+pick(i+1,j+1)*a)*b;
  }
  let peak=new V(0,-1,0);
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i), z=pos.getZ(i);
    const d=sqrt(x*x+z*z);
    let ridges=0;
    for(let octave=0;octave<5;octave++) {
      const k=2**octave;
      ridges+=pow(1-abs(2*noise(9.8*k*x+4.23,9.8*k*z+6.73)-1),1.7)/k;
    }
    const h=.1+.22*exp(-20*d*d)+.13*exp(-34*(x+.68*z)**2);
    const y=-.226+h*(.5+.37*ridges)*Math.min(1,Math.max(.0,9*(.413-d)));
    if(y>peak.y) peak.set(x,y,z);
    pos.setY(i,y);
  }
  geo.computeVertexNormals();
  const relief=new THREE.Mesh(geo,new THREE.ShaderMaterial({
    ...blend, uniforms, side:THREE.DoubleSide, blending:THREE.NormalBlending,
    vertexShader:`varying vec3 pt,norm; void main(){
      pt=position; norm=normal;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:uniformsGLSL+`
      varying vec3 pt,norm;
      float grid(float x){
        float w=max(fwidth(x),.001);
        return 1.-smoothstep(.0,w*.86,abs(fract(x+.5)-.5));
      }
      void main(){
        float d=length(pt.xz);
        if(d>.41) discard;
        float l=clamp(dot(normalize(norm),normalize(vec3(.65,.72,-.24))),.1,1.);
        float b=sweep(pt.y);
        float arc=abs(d-.408*fract(time*.25));
        float sc=(1.-smoothstep(.002,.016,arc))*.62;
        float ch=grid(pt.y*60.);
        float axes=grid(pt.x*24.)+grid(pt.z*24.);
        float shadow=smoothstep(-.22,.2,pt.y);
        vec3 tint=mix(ice,hot,smoothstep(.113,.159,pt.y));
        vec3 c=tint*(.02+.34*l*l+ch*.93+.17*axes+b+.9*sc)*(.36+.85*shadow);
        gl_FragColor=vec4(c,.84+.16*ch);
        ${finishGLSL}
      }`
  }));
  relief.material.forceSinglePass=true;
  relief.renderOrder=4; parent.add(relief);
  const rail=pen();
  rail.arc(.41,-.224,ice,.87);
  rail.arc(.41,-.248,ice,.42);
  for(let i=0;i<90;i++) rail.segment(polar(i*tau/90,-.224,.41),polar(i*tau/90,-.247,.41),ice,.27);
  rail.segment(peak,peak.clone().setY(.293),red,.8);
  rail.finish(parent);
  dots(parent,uniforms,[[peak.x,peak.y,peak.z,0,0,0],[peak.x,.293,peak.z,0,0,0]],`
    halo=1.; tint=hot; size=.042+.012*cos(4.*time);
  `);
  return t=>{parent.rotation.y=-.22+t*.105;};
}

function annotation(parent) {
  const canvas=document.createElement('canvas'); canvas.width=512; canvas.height=96;
  const ctx=canvas.getContext('2d');
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  const tag=new THREE.Sprite(new THREE.SpriteMaterial({...blend,map:texture}));
  tag.scale.set(.316,.05925,1); tag.position.y=.85; tag.renderOrder=8;
  parent.add(tag);
  let last='';
  return (mode,p)=>{
    const msg=p>=0?'SWEEP / '+Math.round(p*100).toString().padStart(3,'0')+'%':['ORBITAL  /  01','SPECTRUM  /  02','TOPOGRAPHY / 03'][mode];
    if(msg===last) return;
    last=msg; ctx.clearRect(0,0,512,96);
    ctx.fillStyle='#a2eeff'; ctx.font='bold 32px monospace'; ctx.textAlign='center';
    ctx.fillText(msg,256,47);
    ctx.fillStyle='#56caec';
    for(let j=0;j<37;j++) ctx.fillRect(76+j*10,67,2,j%6===0?14:6);
    ctx.fillStyle='#ff263b'; ctx.fillRect(76+(p>=0?p*360:180),66,5,16);
    texture.needsUpdate=true;
  };
}

/** The group's origin sits at the centre of the projector surface in metres. */
export function createHologram() {
  let seed=716;
  function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0; return seed/4294967296;}
  const group=new THREE.Group(); group.name='Projection';
  const data=new Uint8Array(128);
  const fft=new THREE.DataTexture(data,128,1,THREE.RedFormat);
  fft.minFilter=fft.magFilter=THREE.LinearFilter; fft.needsUpdate=true;
  const u={
    time:{value:0}, scan:{value:-2}, bass:{value:0},
    bands:{value:fft}, pixels:{value:540}
  };
  const base=makeProjector(group,u,rnd);
  const modes=[makeEarth,makeSpectrum,makeTerrain].map(make=>{
    const layer=new THREE.Group(); group.add(layer);
    layer.position.y=originY;
    return {layer,tick:make(layer,u,rnd)};
  });
  const label=annotation(group);
  const scanPen=pen();
  scanPen.arc(.427,0,white,1.6); scanPen.arc(.411,0,ice,.86);
  const sweep=scanPen.finish(group);
  const disc=new THREE.Mesh(new THREE.CircleGeometry(.425,96),new THREE.MeshBasicMaterial({
    ...blend,side:THREE.DoubleSide,color:0x60eaff,opacity:.15
  }));
  disc.rotation.x=PI/2; disc.renderOrder=5; sweep.add(disc);
  const screen=new THREE.Vector4();
  group.traverse(o=>{
    if(o.material?.uniforms===u) o.onBeforeRender=r=>{u.pixels.value=r.getCurrentViewport(screen).w*.5;};
  });
  function update(t,bands,mode=0,progress=-1) {
    u.time.value=t;
    const impulses=bands?(bands[1]+bands[2]+bands[3]+bands[4])/1020:0;
    u.bass.value+=(impulses-u.bass.value)*.24;
    if(mode===1){
      if(bands) data.set(bands.subarray(0,128)); else data.fill(0);
      fft.needsUpdate=true;
    }
    base(t); label(mode,progress);
    sweep.visible=progress>=0;
    u.scan.value=sweep.visible?-.355+progress*.71:-2;
    sweep.position.y=originY+u.scan.value;
    for(let i=0;i<modes.length;i++){
      modes[i].layer.visible=mode===i;
      if(mode===i) modes[i].tick(t);
    }
  }
  update(0);
  return {group,update};
}
