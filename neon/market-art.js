const money=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'})
const fraction=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:6})
export const price=value=>(value>=10?money:fraction).format(value)
export const percent=value=>(value>0?'+':'')+value.toFixed(2)+'%'
export const asOf=ms=>new Date(ms).toISOString().replace('T',' · ').slice(0,21)+' UTC'

export function paint(map,{name,symbol,unit,status,quote,samples,stocks}){
 const c=map.image.getContext('2d'),accent=stocks?'#6feaff':'#ffbf65',white='#effaff'
 const text=(s,x,y,size,color,align='left',font='Space')=>{
  c.font=size+'px '+font+', sans-serif';c.fillStyle=color;c.textAlign=align;c.fillText(s,x,y)
 }
 const bar=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const grad=c.createLinearGradient(0,0,1120,476)
 grad.addColorStop(0,stocks?'#0c2941':'#2f1d25');grad.addColorStop(.66,'#041223');grad.addColorStop(1,'#0c2332')
 c.fillStyle=grad;c.fillRect(0,0,1120,476)
 for(let x=0;x<1120;x+=40)bar(x,80,1,318,'#87aac124')
 for(let y=80;y<=398;y+=40)bar(0,y,1120,1,'#87aac124')
 bar(0,0,1120,5,accent);bar(25,23,8,38,accent)
 text(stocks?'04   /   US STOCKS':'03   /   CRYPTO',56,58,40,white)
 text(status,1080,57,35,status==='LIVE'||status==='OPEN'?'#75f9bc':accent,'right','Mono')
 bar(0,79,1120,2,accent+'61')
 bar(0,399,1120,2,accent+'61')
 text(stocks?'TWELVE DATA':'KRAKEN',33,452,34,accent,'left','Mono')
 text(quote?asOf(quote.time):'SELECT TO MANAGE  ›',1081,452,32,'#b3dceb','right','Mono')
 if(quote){
  text(symbol+' / USD',35,153,symbol.length>6?44:57,accent)
  text(price(quote.price),33,263,price(quote.price).length>11?67:86,white)
  text(percent(quote.change),35,353,48,quote.change<0?'#ff7088':'#6ffaba')
  text(stocks?'DAY':'24H',366,352,34,'#a9bed5','left','Mono')
  const data=samples.map(q=>q.price),w=445,h=175
  const top=Math.max(...data),low=Math.min(...data),t0=samples[0].time,dt=quote.time-t0
  if(dt>0){
   c.beginPath()
   for(const q of samples){
    const x=624+w*(q.time-t0)/dt,y=134+h*(top>low?(top-q.price)/(top-low):.5)
    c.lineTo(x,y)
   }
   c.lineWidth=8;c.lineJoin='round';c.strokeStyle=accent;c.stroke()
   c.lineTo(624+w,321);c.lineTo(624,321);c.closePath();c.fillStyle=accent+'22';c.fill()
  }else text(!quote.open?'MARKET CLOSED':'FIRST QUOTE',845,234,36,'#9bb8cc','center','Mono')
  text(dt>0?'RECENT SAMPLES':unit,846,369,29,accent,'center','Mono')
 }else{
  // The standby graphic is an instrument dial. No invented price history.
  const cx=887,cy=239
  for(let i=0;i<64;i++){
   c.save();c.translate(cx,cy);c.rotate(i*Math.PI/32)
   bar(-2,-149,i%4?3:7,i%4?8:20,accent);c.restore()
  }
  for(const r of [88,108,124]){
   c.beginPath();c.arc(cx,cy,r,0,Math.PI*2);c.lineWidth=r===108?7:2;c.strokeStyle=accent;c.stroke()
  }
  if(stocks){
   for(const [x,y,h] of [[-41,21,40],[0,-8,64],[41,-30,38]]){
    bar(cx+x-3,cy+y-h/2-22,6,h+44,accent)
    bar(cx+x-12,cy+y-h/2,24,h,accent)
   }
  }else if(symbol==='BTC'){
   c.save();c.translate(cx,cy);c.rotate(.19)
   for(const x of [-21,3])bar(x,-68,10,134,accent)
   text('B',-3,47,139,accent,'center','Arial');c.restore()
  }else text(symbol,cx,cy+22,symbol.length>3?48:66,accent,'center')
  text(symbol.slice(0,9),36,223,symbol.length>7?83:116,white)
  text(name,43,288,43,accent)
  text(unit,43,361,34,'#b9d4e9','left','Mono')
 }
 map.needsUpdate=true
}
