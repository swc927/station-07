// The radar and terrain are simulated. The spectrum reads the audio analyser during playback.
import { CanvasTexture, SRGBColorSpace } from 'three';

const W = 1024, H = 640, TAU = 2 * Math.PI, { sin, cos, floor, exp } = Math;
const red = '#ff194f', hot = '#ff657e', dark = '#a4294b', cyan = '#40f4ff',
  ice = '#e4f4ff', grey = '#9baabd', slate = '#516375', line = '#344252', base = '#080c14';
const modes = ['ORBITAL', 'SPECTRUM', 'TOPOGRAPHY'];
const headings = ['RADAR SCOPE', 'SPECTRUM', 'SURFACE MODEL'];
const two = n => String(floor(n)).padStart(2,'0');
const stamp = t => [t / 3600, t / 60 % 60, t % 60].map(two).join('·');
const bell = v => exp(-v*v);
function surface() {
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  return canvas.getContext('2d', {alpha:false});
}
function label(c, value, x, y, size = 16, ink = grey, align = 'left', wide = false) {
  c.fillStyle = ink;
  c.font = wide ? 'bold ' + size + 'px Arial, sans-serif' : 'bold ' + size + 'px "Courier New", monospace';
  c.textAlign = align;
  c.fillText(value, x, y);
}
function bar(c, x, y, w, h, ink) {
  c.fillStyle = ink;
  c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}
function stroke(c, ink, size = 1) {
  c.lineWidth = size;
  c.strokeStyle = ink;
  c.stroke();
}
function segment(c, x, y, x1, y1, ink = line, size = 1) {
  c.beginPath(); c.moveTo(x,y); c.lineTo(x1,y1); stroke(c,ink,size);
}
function ring(c, x, y, radius, ink, size = 1, start = 0, end = TAU, ccw = false) {
  c.beginPath(); c.arc(x,y,radius,start,end,ccw); stroke(c,ink,size);
}
function dot(c,x,y,r,ink=red) {
  c.fillStyle = ink;
  c.beginPath(); c.arc(x,y,r,0,TAU); c.fill();
}
function reticle(c,x,y,r,ink) {
  c.beginPath();
  for (const i of [-1,1]) for (const j of [-1,1]) {
    c.moveTo(x+i*r*.4,y+j*r); c.lineTo(x+i*r,y+j*r); c.lineTo(x+i*r,y+j*r*.4);
  }
  stroke(c,ink,2);
}
function grid(c,x,y,w,h,nx,ny) {
  for(let i=0;i<=nx;i++) bar(c,x+w*i/nx,y,1,h, i%4 ? '#1c2735' : line);
  for(let i=0;i<=ny;i++) bar(c,x,y+h*i/ny,w,1,i%2 ? '#1c2735' : line);
  for(let i=0;i<=nx;i+=2) for(let j=0;j<=ny;j+=2) {
    const a=x+w*i/nx, b=y+h*j/ny;
    bar(c,a-3,b,7,1,slate); bar(c,a,b-3,1,7,slate);
  }
}
function meter(c,x,y,w,amount,ink=red,n=32) {
  for(let i=0;i<n;i++)
    bar(c,x+i*w/n,y,w/n-2,11,i/n < amount ? ink : '#28313c');
}
function trace(c,x,y,w,height,phase,ink) {
  c.beginPath();
  for(let i=0; i<=w;i+=2) {
    const a=i*.095+phase;
    const v=sin(a)*.48 + sin(2.2*a)*.28 + cos(5.63*a)*.10 + cos(.25*a)*.14;
    c.lineTo(x+i,y-v*height*(.6+.4*sin(.52*a)));
  }
  stroke(c,ink,2);
}
function cachedFrame(c,idx) {
  const wash = c.createLinearGradient(0,0,0,H);
  wash.addColorStop(0,'#161722'); wash.addColorStop(.38,base); wash.addColorStop(1,'#0b1019');
  bar(c,0,0,W,H,wash);
  bar(c,0,0,170,6,red); bar(c,172,0,852,3,dark);
  c.save(); c.translate(34,20); c.transform(1,0,-.27,1,0,0);
  for(let i=0;i<3;i++) bar(c,i*15,0,10,30,red);
  c.restore();
  label(c,'0'+(idx+1),91,48,34,hot);
  label(c,headings[idx],156,47,35,ice,'left',true);
  bar(c,26,66,972,2,dark); bar(c,26,601,972,2,line);
  if(idx!==1) label(c,'SIM',27,628,18,hot);
  for(let i=0;i<36;i++) bar(c,98+i*6,616,1+i*i%5,11,i%5 ? slate : dark);
  for(let i=0;i<38;i++) bar(c,385+i*10,616,7,i%5 ? 4:10,line);
  [scopeGrid, signalGrid, meshGrid][idx](c);
}
function status(c,t,mode,p) {
  label(c, modes[mode], 717, 44, 21, cyan, 'right');
  const active = p>=0;
  dot(c,765,36,6,active ? cyan : red);
  label(c, active ? 'SCAN  '+String((100*p).toFixed(0)).padStart(3,'0')+'%' : 'TRACKING',791,44,22,active ? cyan : hot);
  if(active) bar(c,26,65,972*p,4,cyan);
  else bar(c,26+((t*.16)%1)*894,65,78,4,red);
  label(c,'T+ '+stamp(t),998,629,20,grey,'right');
}

// Channel one. Compass headings run clockwise with north at twelve o'clock.
const cx = 305, cy = 334, radius = 204;
function scopeGrid(c) {
  const glow=c.createRadialGradient(cx,cy,0,cx,cy,235);
  glow.addColorStop(0,'#140c18'); glow.addColorStop(.8,'#2a0c18'); glow.addColorStop(1,'#100f19');
  dot(c,cx,cy,235,glow);
  for(let i=1;i<=8;i++) ring(c,cx,cy,i*radius/8,i%2 ? '#3b1b28' : '#883043',1.5);
  ring(c,cx,cy,214,dark,2); ring(c,cx,cy,232,line,2);
  for(let i=0;i<180;i++) {
    const a=i*TAU/180, vx=sin(a),vy=-cos(a);
    const spoke = (r,s,k,w) => segment(c,cx+r*vx,cy+r*vy,cx+s*vx,cy+s*vy,k,w);
    if(i%15===0) {
      spoke(0,radius,i%45===0 ? '#9f3443' : '#532235',1.5);
      label(c,String(i*2).padStart(3,'0'),cx+249*vx,cy+249*vy+6,16,i%45 ? grey:ice,'center');
    }
    spoke(215, i%5 ? 221:228,i%5 ? dark:hot,2);
  }
  for(let i=0;i<4;i++) {
    const a=i*TAU/4;
    ring(c,cx,cy,207,red,6,a+.07,a+.72);
    ring(c,cx,cy,234,red,3,a+.79,a+1.45);
  }
  dot(c,cx,cy,5,ice);
  for(let i=1;i<=3;i++) label(c,String(i*25),cx+4,cy-i*51-5,13,grey);
  label(c,'AZ',26,99,18,ice); label(c,'100 KM',26,124,15,hot);
  label(c,'RX / 01',26,580,16,grey);
  bar(c,592,86,1,492,line);
  label(c,'TARGET',625,111,18,grey);
  label(c,'BEARING',626,177,16,grey);
  label(c,'RANGE  / KM',626,284,16,grey);
  label(c,'SPEED  / M·S⁻¹',821,284,16,grey);
  bar(c,626,350,366,1,line);
  label(c,'RETURN',626,385,17,grey);
  label(c,'QUALITY',626,447,17,grey);
  label(c,'DOPPLER',626,517,17,grey);
  grid(c,626,530,364,48,16,2);
}
function scope(c,t,mode,p,amp) {
  const turn=(p>=0?p*TAU:t*.86)%TAU;
  const sweep=turn-Math.PI/2;
  c.save(); c.translate(cx,cy); c.rotate(sweep);
  const gradient=c.createLinearGradient(0,-170,0,0);
  gradient.addColorStop(0,'#ff072300'); gradient.addColorStop(.68,'#ff072330'); gradient.addColorStop(1,'#ff153c9a');
  c.fillStyle=gradient;
  c.beginPath(); c.moveTo(0,0); c.arc(0,0,radius,-1.02,0); c.closePath(); c.fill();
  segment(c,0,0,radius,0,hot,4); segment(c,0,0,radius,0,ice,1.5); c.restore();
  const focus=(floor(t/12)+mode*3)%14;
  let bearing=0,range=0,speed=0;
  for(let i=0;i<14;i++) {
    const phase=i*2.4+.85+mode*.72, rate=(.007+(i%5)*.001)*(i%2?1:-1);
    const a=(phase+t*rate)%TAU;
    const d=(.59+.32*sin(phase*1.47+t*.007))*radius;
    const x=cx+sin(a)*d, y=cy-cos(a)*d;
    const vivid=exp(-((turn-a+TAU*2)%TAU)*1.5);
    const k=i===focus ? cyan : i%5 ? red : ice;
    ring(c,cx,cy,d,i===focus?'#51dcf58a':'#ff263f66',2,a-Math.PI/2-rate*19,a-Math.PI/2,rate<0);
    dot(c,x,y,10+vivid*13,k+'30'); dot(c,x,y,4+2*vivid,k);
    if(i===focus) {
      range=d/radius*100; bearing=(a*360/TAU+360)%360; speed=Math.abs(rate)*range*1000;
      reticle(c,x,y,17+2*sin(t*3),cyan);
      const side=x>cx?-1:1;
      segment(c,x+side*14,y-14,x+side*37,y-37,cyan,2);
      segment(c,x+side*37,y-37,x+side*93,y-37,cyan,2);
      label(c,'T-'+two(i+1),x+side*65,y-42,18,ice,'center');
    } else if(i%3===0) label(c,two(i+1),x+10,y-7,15,hot);
  }
  label(c,'T-'+two(focus+1),989,114,31,cyan,'right');
  label(c,bearing.toFixed(2)+'°',621,243,69,hot);
  label(c,range.toFixed(2),624,327,36,ice); label(c,speed.toFixed(1),819,327,36,ice);
  const returnLevel=.5+.23*sin(.83*t+mode)+.13*amp;
  const quality=.9+.052*sin(1.94*t);
  label(c,(returnLevel*100).toFixed(1)+'%',991,385,21,hot,'right');
  label(c,(quality*100).toFixed(1)+'%',991,447,21,cyan,'right');
  meter(c,626,397,368,returnLevel); meter(c,626,459,368,quality,cyan);
  trace(c,626,554,364,26,t*3,red);
}

// Lower bins are narrower. Display group indices on the horizontal axis.
const sx=65, sy=128, width=683, height=242;
function signalGrid(c) {
  label(c,'FFT    /    dB',29,103,19,grey);
  label(c,'128 BANDS    ·    PEAK HOLD',751,103,17,grey,'right');
  grid(c,sx,sy,width,height,16,8);
  for(let i=0;i<=4;i++) label(c,-12-i*19,48,sy+height*i/4+6,16,grey,'right');
  for(let i=0;i<=8;i++) label(c,String(i*16),sx+i*width/8,397,16,grey,'center');
  bar(c,782,88,1,490,line);
  label(c,'LEVEL  / dB',810,229,18,grey);
  label(c,'MEAN  / %',810,348,18,grey);
  bar(c,26,421,972,1,line);
  grid(c,36,477,718,98,16,4);
  label(c,'BAND MAX',810,458,17,grey);
}
function signal(c,t,mode,p,bands,on,live,held,dt) {
  const u=t*.84+mode*3;
  let max=-1, peak=0, total=0;
  for(let i=0;i<128;i++) {
    const v=on ? bands[i]/255 :
      .074+.64*bell((i-40-20*sin(u*.7))/6.4)+.36*bell((i-93-9*cos(u)) / 8)
      +.11*sin(i*.25+t*2.35)**2+.09*cos(i*2.64+t*3.92)**2;
    live[i]=v;
    held[i]=Math.max(v,held[i]-dt*.24);
    total+=v;
    if(v>max){max=v;peak=i;}
  }
  const px=sx+width*(peak+.5)/128,py=sy+height*(1-max);
  c.save(); c.beginPath(); c.rect(sx,sy,width,height); c.clip();
  const fill=c.createLinearGradient(0,sy,0,sy+height);
  fill.addColorStop(0,'#33d7f6d0'); fill.addColorStop(.6,'#16bccb79'); fill.addColorStop(1,'#20a3e908');
  c.beginPath();
  for(let i=0;i<128;i++) c.lineTo(sx+(i+.5)*width/128,sy+height*(1-live[i]));
  stroke(c,'#00afd380',8); stroke(c,cyan,3.5);
  c.lineTo(sx+width,sy+height); c.lineTo(sx,sy+height); c.closePath(); c.fillStyle=fill; c.fill();
  c.beginPath();
  for(let i=0;i<128;i++) c.lineTo(sx+(i+.5)*width/128,sy+height*(1-held[i]));
  stroke(c,hot,2);
  c.setLineDash([5,5]); segment(c,sx,py,sx+width,py,cyan,1.5);
  segment(c,px,sy,px,sy+height,cyan,1.5); c.setLineDash([]);
  dot(c,px,py,13,'#51dcf580'); dot(c,px,py,5,ice);
  if(p>=0) {
    const x=sx+width*p;
    bar(c,x-17,sy,17,height,'#51dcf540'); bar(c,x,sy,3,height,cyan);
  }
  c.restore();
  const hz=on&&bands.peakHz;
  label(c,hz?'PEAK  /  Hz':'PEAK  /  BAND',810,109,18,grey);
  label(c,hz?String(hz):String(peak).padStart(3,'0'),806,167,hz>9999?52:59,cyan);
  label(c,(-88+76*max).toFixed(1),806,284,47,ice);
  label(c,(total/1.28).toFixed(1),806,394,36,hot);
  meter(c,810,181,184,max,cyan,20);
  meter(c,810,299,184,total/128,red,20);
  label(c,on?'AUDIO FFT   /   MUSIC':'TEST GENERATOR',32,458,20,on?cyan:hot);
  label(c,'BAND INTENSITY',754,458,17,grey,'right');
  for(let i=0;i<128;i++) {
    const x=37+i*5.6,h=2+live[i]*91;
    bar(c,x,575-h,4,h,i%4 ? cyan:ice);
    if(held[i]>.1) bar(c,x,567-held[i]*91,4,3,hot);
  }
  label(c,(max*100).toFixed(0)+'%',806,531,60,hot);
  meter(c,810,563,184,max,red,20);
  label(c,on?'LIVE':'TEST',27,628,18,on?cyan:hot);
}

// Channel three. Animated height field and scrolling, time-stamped samples.
function meshGrid(c) {
  label(c,'FIELD   /   3D',29,103,17,grey);
  grid(c,30,118,639,257,16,8);
  bar(c,700,87,1,291,line);
  label(c,'FIELD PEAK',726,110,18,grey);
  label(c,'GRID  /  64 × 32',726,212,17,grey);
  label(c,'Δ  PROFILE',726,292,16,grey);
  grid(c,727,306,268,68,12,2);
  bar(c,26,395,972,2,dark);
  for(const [title,x] of [['TIME',32],['CHANNEL',206],['SAMPLE',405],['NORM',549],['STATE',765],['Δ',904]]) {
    label(c,title,x,424,17,grey);
  }
}
const cols=64,rows=32;
function mesh(c,t,mode,p,amp,points) {
  const u=t*.52+mode*3;
  let high=0, px=0, py=0;
  const scanRow=floor((p>=0?p:(t*.17)%1)*rows);
  const dx1=sin(u*.85)*.085+.4, dx2=cos(.79*u)*.08+.69;
  const step=479/cols, stride=cols+1;
  for(let j=0;j<=rows;j++) {
    const z=j/rows, dx=56+z*112, dy=221+z*139, row=stride*j;
    const A=(.79+.12*amp)*bell((z-.47)/.29), B=.57*bell((z-.34-.08*sin(u))/.21);
    const C=.24*bell((z-.72-.06*cos(u))/.14), D=.06*cos(z*19+u);
    for(let i=0;i<=cols;i++) {
      const v=i/cols;
      const h=A*bell((v-dx1)/.156) + B*bell((v-dx2)/.12) + C*bell((v-.19)/.14)
        +D*sin(v*21+t) + .027*cos(v*39+u*2+z*33);
      const x=dx+v*479, y=dy-h*173;
      points[row+i]=y;
      if(h>high){ high=h; px=x; py=y; }
    }
    // Project each strip of adjacent samples, from the back to the front.
    if(j===0) continue;
    const selected=scanRow===j;
    c.beginPath();
    for(let i=0;i<=cols;i++) c.lineTo(dx+i*step,points[row+i]);
    for(let i=cols;i>=0;i--) c.lineTo(dx-3.5+i*step,points[row-stride+i]);
    c.closePath();
    c.fillStyle=selected?'#0d525e':'#280d1a';
    c.fill();
    c.beginPath();
    for(let i=0;i<=cols;i+=2) {
      c.moveTo(dx+i*step,points[row+i]);
      c.lineTo(dx-3.5+i*step,points[row-stride+i]);
    }
    stroke(c,selected?ice:'#fc234f95',1);
    c.beginPath();
    for(let i=0;i<=cols;i++) c.lineTo(dx+i*step,points[row+i]);
    stroke(c,selected?cyan:j%4 ? red : hot,selected ? 3 : 1.8);
  }
  reticle(c,px,py,11,ice); dot(c,px,py,3,ice);
  segment(c,px+10,py,px+71,py,ice);
  label(c,'MAX',px+77,py+5,15,ice);
  label(c,['ELEVATION','RESPONSE','CONTOURS'][mode],666,103,16,cyan,'right');
  label(c,high.toFixed(3),723,179,66,hot);
  meter(c,727,229,269,high);
  trace(c,727,340,268,41,t*2.2,cyan);
  trace(c,727,345,268,26,t*2.3+2,red);
  for(let i=0;i<6;i++) {
    const n=floor(t*3)-i, a=.66+.3*sin(n*.51+mode), y=452+i*26;
    if(i===0) bar(c,26,y-18,972,24,'#411323');
    label(c,stamp(Math.max(0,n)/3),32,y,17,i?grey:ice);
    label(c,['AZIMUTH','DENSITY','PHASE','VECTOR','ENERGY','RADIUS'][(n+mode+6)%6],206,y,17,i%3 ? hot : cyan);
    label(c,String((n+2048)%100000).padStart(5,'0'),405,y,17,ice);
    label(c,a.toFixed(3),549,y,17,ice);
    meter(c,626,y-12,102,a,i%3?red:cyan,14);
    label(c,a>.8?'PEAK':'NOMINAL',765,y,17,a>.8?hot:grey);
    label(c,(.1*sin(n)).toFixed(3),896,y,17,grey);
  }
}

export function createTelemetry() {
  const panels=[0,1,2].map(i => {
    const c=surface(), bg=surface();
    cachedFrame(bg,i);
    const texture=new CanvasTexture(c.canvas);
    texture.colorSpace=SRGBColorSpace;
    texture.anisotropy=4;
    return {c,bg,texture};
  });
  const points=new Float32Array((cols+1)*(rows+1));
  const live=new Float32Array(128),held=new Float32Array(128);
  let last=-1,lastAudio=-1,lastMode=-1,scanning=false,wasOn=false;
  function update(t,bands=null,mode=0,progress=-1) {
    // Phase-shift the three uploads across frames, but apply mode changes together.
    const on=!!bands?.peakHz;
    const force=on!==wasOn || t<last || mode!==lastMode || scanning!==(progress>=0);
    let sum=0;
    if(bands) for(let i=0;i<bands.length;i++) sum+=bands[i];
    const amp=bands?.length ? sum/(255*bands.length) : 0;
    for(let i=0;i<3;i++) {
      if(!force && floor(t*15+i/3)===floor(last*15+i/3)) continue;
      const {c,bg,texture}=panels[i];
      c.drawImage(bg.canvas,0,0);
      status(c,t,mode,progress);
      if(i===0) scope(c,t,mode,progress,amp);
      if(i===1) {
        if(wasOn!==on||t<lastAudio) held.fill(0);
        signal(c,t,mode,progress,bands,on,live,held,t-lastAudio);
        lastAudio=t;
        wasOn=on;
      }
      if(i===2) mesh(c,t,mode,progress,amp,points);
      texture.needsUpdate=true;
    }
    last=t; lastMode=mode; scanning=progress>=0;
  }
  update(0);
  return { textures:panels.map(p=>p.texture), update };
}
