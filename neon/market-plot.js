import {price,asOf} from './market-art.js'

// Horizontal position means observation number. Time gaps between trades vary.
export function marketPlot(canvas,tip,buttons){
 const c=canvas.getContext('2d')
 let data=null,cursor=null,bounds=null
 const enabled={ema:true,sma:true}
 const tones={ema:'#ffc36e',sma:'#bc9cff',price:'#61f6ff'}
 const resize=new ResizeObserver(draw)
 resize.observe(canvas)
 function draw(){
  if(!data)return
  const {points,low,high}=data
  const w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  const dpr=Math.min(devicePixelRatio,2)
  if(canvas.width!==Math.round(w*dpr)||canvas.height!==Math.round(h*dpr)){
   canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
  }
  c.setTransform(dpr,0,0,dpr,0,0)
  c.clearRect(0,0,w,h)
  const last=points.length-1,small=w<490
  const bottom=h-25,top=15,start=7
  c.font=(small?10:12)+'px Mono, monospace'
  c.textBaseline='middle'
  const digits=high>low?Math.max(2,Math.min(10,Math.ceil(-Math.log10((high-low)/5)))):2
  const axis=new Intl.NumberFormat('en-US',{minimumFractionDigits:digits,maximumFractionDigits:digits})
  const fmt=n=>axis.format(n)
  const padding=last<0?10:Math.ceil(Math.max(c.measureText(fmt(high)).width,c.measureText(fmt(low)).width))+20
  const end=w-padding-8
  const x=i=>start+(end-start)*i/Math.max(1,last)
  bounds={start,end,last}
  const delta=high-low||1
  const mid=low+delta*.5
  const y=value=>high===low?(top+bottom)/2:top+(bottom-top)*(.5+(mid-value)/delta)
  const stroke=(a,b,d,e)=>{c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.stroke()}
  const rows=bottom<150?3:5
  c.lineWidth=1;c.strokeStyle='#70daff27'
  c.fillStyle='#9bbad0';c.textAlign='right'
  const tag=last>=0?y(points[last].price):0
  for(let i=0;i<rows;i++){
   const fraction=i/(rows-1),height=top+(bottom-top)*fraction
   stroke(0,height,end+5,height)
   if(last>0&&high!==low&&Math.abs(height-tag)>19)c.fillText(fmt(high-delta*fraction),w-5,height)
  }
  c.setLineDash([2,4])
  for(let i=0;i<=8;i++)stroke(x(0)+(end-start)*i/8,0,x(0)+(end-start)*i/8,bottom)
  c.setLineDash([])
  tip.hidden=true
  if(last<1)return
  c.textAlign='left'
  const time=i=>new Date(points[i].time).toISOString().slice(11,19)
  c.fillText(time(0),start,h-8)
  if(!small){
   c.textAlign='center'
   c.fillText(time(Math.floor(last/2)),x(Math.floor(last/2)),h-8)
  }
  c.textAlign='right';c.fillText(time(last)+' UTC',end,h-8)
  c.save();c.lineJoin='round';c.lineCap='round'
  for(const kind of ['price','sma','ema']){
   if(enabled[kind]===false)continue
   const line=new Path2D()
   for(let i=0;i<=last;i++){
    const val=points[i][kind]
    if(val!=null)line.lineTo(x(i),y(val))
   }
   c.strokeStyle=tones[kind]
   if(kind==='price'){
    const fill=new Path2D(line),gradient=c.createLinearGradient(0,top,0,bottom)
    gradient.addColorStop(0,'#16dae651');gradient.addColorStop(1,'#08bcca04')
    fill.lineTo(end,bottom);fill.lineTo(start,bottom);fill.closePath()
    c.fillStyle=gradient;c.fill(fill)
    c.shadowColor='#13caff';c.shadowBlur=7;c.lineWidth=2.3
   }else{c.shadowBlur=0;c.lineWidth=1.65}
   c.stroke(line)
  }
  c.restore()
  c.strokeStyle='#62f7ff80';c.setLineDash([3,5]);stroke(start,tag,end+9,tag);c.setLineDash([])
  c.fillStyle=tones.price
  c.beginPath();c.arc(end,tag,4,0,Math.PI*2);c.fill()
  c.fillRect(w-padding,tag-10,padding,20)
  c.fillStyle='#06162b';c.textAlign='center';c.fillText(fmt(points[last].price),w-padding/2,tag)
  if(cursor!==null){
   const i=Math.max(0,Math.min(last,Math.round(cursor*last))),p=points[i]
   c.strokeStyle='#f5ffff99';stroke(x(i),0,x(i),bottom)
   c.beginPath();c.fillStyle='#fff';c.arc(x(i),y(p.price),4,0,Math.PI*2);c.fill()
   tip.textContent=price(p.price)+'\n'+asOf(p.time)
   tip.hidden=false
   tip.style.left=Math.max(0,Math.min(w-tip.offsetWidth,x(i)+(x(i)>w/2?-tip.offsetWidth-11:11)))+'px'
  }
 }
 canvas.onpointermove=canvas.onpointerdown=e=>{
  if(!bounds||bounds.last<1)return
  const {start,end}=bounds
  const rect=canvas.getBoundingClientRect()
  cursor=((e.clientX-rect.left)*canvas.clientWidth/rect.width-start)/(end-start)
  draw()
 }
 canvas.onpointerleave=canvas.onpointercancel=()=>{cursor=null;draw()}
 for(const b of buttons)b.onclick=()=>{
  const k=b.dataset.curve
  enabled[k]=!enabled[k];b.setAttribute('aria-pressed',enabled[k]);draw()
 }
 return {
  update(snapshot){data=snapshot;draw()},
  clear(){data=bounds=cursor=null;tip.hidden=true;c.clearRect(0,0,canvas.width,canvas.height)}
 }
}
