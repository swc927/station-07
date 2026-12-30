import {number} from './market-list.js'
const money=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'})
const medium=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:6})
const fraction=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumSignificantDigits:7,minimumFractionDigits:2})
export const price=value=>(value>=0.01?value>=10?money:medium:fraction).format(value)
export const percent=value=>(value>0?'+':'')+value.toFixed(2)+'%'
export const asOf=ms=>new Date(ms).toISOString().replace('T',' · ').slice(0,21)+' UTC'

export function paint(map,index,items,detail=true){
 const c=map.image.getContext('2d')
 c.save()
 c.scale(map.image.width/1120,map.image.height/476)
 draw(map,index,items,detail)
 c.restore()
 map.needsUpdate=true
}
function draw(map,index,items,detail){
 const {name,symbol,status,quote,samples,stocks,provider,period,tint:accent,market}=items[0]
 const screen=number(index),unit=stocks||provider==='Kraken'?'USD  /  '+period:'TRADINGVIEW  /  PUBLIC'
 const c=map.image.getContext('2d'),white='#effaff'
 const text=(s,x,y,size,color,align='left',font='Space',max=1120)=>{
  c.font=size+'px '+font+', sans-serif';c.fillStyle=color;c.textAlign=align;c.fillText(s,x,y,max)
 }
 const bar=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const dot=(x,y,r,color)=>{c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fillStyle=color;c.fill()}
 function plot(samples,accent,left,base,w,h,stroke){
  const quote=samples.at(-1)
  const data=samples.map(q=>q.price)
  const top=Math.max(...data),low=Math.min(...data),t0=samples[0].time,dt=quote.time-t0
  if(dt>0){
   const area=c.createLinearGradient(0,base,0,base+h+12)
   area.addColorStop(0,accent+'66');area.addColorStop(1,accent+'08')
   c.beginPath()
   let y
   for(const q of samples){
    const x=left+w*(q.time-t0)/dt
    y=base+h*(top>low?(top-q.price)/(top-low):.5)
    c.lineTo(x,y)
   }
   c.lineWidth=stroke||(h>150?10:8);c.lineJoin='round';c.strokeStyle=accent;c.stroke()
   c.lineTo(left+w,base+h+12);c.lineTo(left,base+h+12);c.closePath();c.fillStyle=area;c.fill()
   dot(left+w,y,16,accent+'45');dot(left+w,y,9,white)
  }
  return dt>0
 }
 const indicator=(status,tint)=>status==='LIVE'||status==='OPEN'?'#75f9bc':status==='ERROR'||status==='STALE'?'#ff8797':tint
 // At overview size a face has room for two lines. Restore the full
 // instrument, provider and timestamp when zoomed or in the editor.
 if(!detail&&items.length===1&&provider==='Kraken'){
  const fresh=status==='LIVE',up=quote?.change>=0
  const ink=!fresh?indicator(status,accent):up?'#63ffd0':'#ff798e'
  const gain=up?'#042c2b':'#331423'
  bar(0,0,1120,476,!fresh?'#091b2b':'#041021')
  if(fresh){
   const fill=c.createLinearGradient(0,0,1120,0)
   fill.addColorStop(0,gain);fill.addColorStop(1,'#071426')
   c.fillStyle=fill;c.fillRect(0,0,1120,476)
  }
  bar(0,0,16,476,ink)
  text(symbol,49,183,symbol.length>6?138:159,white,'left','Space',483)
  if(quote){
   text(fresh?percent(quote.change):status,1072,174,136,ink,'right','Space',491)
   const value=price(quote.price)
   text(value,48,397,151,fresh?white:'#b7cad8','left','Space',value.length>9?775:689)
   const width=value.length>9?174:265
   c.save()
   if(!plot(samples,ink,1073-width,252,width,142,16))text('·',1060,365,160,ink,'right')
   c.restore()
  }else{
   text(screen,1075,164,115,'#86a7be','right','Mono',295)
   text(status==='OFFLINE'?market.toUpperCase():status,54,379,115,ink,'left','Space',975)
  }
  return
 }
 if(items.length===2){
  bar(0,0,1120,476,'#071525')
  bar(0,0,1120,6,'#98c7de')
  text(screen+'   /   MARKETS',32,57,37,white)
  text(items.some(row=>row.status==='DELAYED')?'TRADINGVIEW · DELAYED':items.some(row=>row.status==='PUBLIC')?'TRADINGVIEW':' ',1084,57,35,'#b3dceb','right','Mono')
  items.forEach(({symbol,period,provider,status,stocks,samples,quote,tint,market},n)=>{
   const y=76+200*n
   bar(0,y,1120,198,market==='Crypto'?'#201c28':'#0b2338')
   bar(0,y,9,198,tint)
   text(status,35,y+128,39,indicator(status,tint),'left','Mono')
   text(provider.toUpperCase(),35,y+174,32,'#b3dceb','left','Mono')
   if(quote){
    text(symbol,34,y+79,symbol.length>6?55:76,tint,'left','Space',264)
    text(price(quote.price),322,y+84,86,white,'left','Space',447)
    text(percent(quote.change)+'  '+period,325,y+143,49,quote.change<0?'#ff8797':'#75f9bc','left','Space',440)
    text(asOf(quote.time),1085,y+179,31,'#b3dceb','right','Mono')
    plot(samples,tint,805,y+26,265,99)
   }else{
    text(symbol,34,y+79,78,tint,'left','Space',668)
    text(market.toUpperCase(),1085,y+70,41,white,'right','Mono',345)
    text('SELECT TO MANAGE  ›',1085,y+174,32,'#b3dceb','right','Mono')
   }
  })
  map.needsUpdate=true
  return
 }
 const grad=c.createLinearGradient(0,0,1120,476)
 grad.addColorStop(0,market==='Crypto'?'#2f1d25':'#0c2941');grad.addColorStop(.66,'#041223');grad.addColorStop(1,'#0c2332')
 c.fillStyle=grad;c.fillRect(0,0,1120,476)
 for(let x=0;x<1120;x+=40)bar(x,80,1,318,'#87aac124')
 for(let y=80;y<=398;y+=40)bar(0,y,1120,1,'#87aac124')
 bar(0,0,1120,5,accent);bar(25,23,8,38,accent)
 text(screen+'   /   '+market.toUpperCase(),56,58,44,white,'left','Space',563)
 const signal=indicator(status,accent)
 if(status==='PUBLIC'||status==='DELAYED'){
  text('TRADINGVIEW · '+status,1080,56,36,signal,'right','Mono',480)
 }else text(status,1080,57,42,signal,'right','Mono')
 if(status==='LIVE'||status==='OPEN')dot(1080-c.measureText(status).width-28,42,10,signal)
 bar(0,79,1120,2,accent+'61')
 bar(0,399,1120,2,accent+'61')
 text(provider.toUpperCase(),33,452,38,accent,'left','Mono')
 text(quote?asOf(quote.time):'SELECT TO MANAGE  ›',1081,452,35,'#b3dceb','right','Mono')
 if(quote){
  text(symbol+' / USD',35,154,symbol.length>6?50:70,accent,'left','Space',577)
  const value=price(quote.price)
  text(value,30,273,value.length>11?97:121,white,'left','Space',585)
  text(percent(quote.change),35,364,69,quote.change<0?'#ff7088':'#6ffaba','left','Space',360)
  text(period,607,362,44,'#c7dfef','right','Mono')
  const chart=plot(samples,accent,643,112,431,202)
  if(!chart)text(!quote.open?'MARKET CLOSED':'FIRST QUOTE',858,234,43,'#b3dceb','center','Mono')
  text(chart&&provider==='Kraken'?'RECENT TRADES':chart?'RECENT SAMPLES':unit,858,370,34,accent,'center','Mono')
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
  }else{
   const badge=market==='Forex'?symbol.slice(0,3):market==='Index CFDs'?'CFD':market.endsWith('ETFs')?'ETF':market==='Commodities'?({GOLD:'Au',SILVER:'Ag',NATGASUSD:'Gas'}[symbol]||'Oil'):symbol
   text(badge,cx,cy+22,badge.length>3?48:66,accent,'center','Space',162)
  }
  text(symbol,36,221,symbol.length>7?94:135,white,'left','Space',657)
  text(name,43,293,52,accent,'left','Space',657)
  text(unit,43,361,40,'#b9d4e9','left','Mono')
 }
 map.needsUpdate=true
}
