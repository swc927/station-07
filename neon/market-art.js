import {number} from './market-list.js'
const money=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'})
const medium=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:6})
const fraction=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumSignificantDigits:7,minimumFractionDigits:2})
export const price=value=>(value>=0.01?value>=10?money:medium:fraction).format(value)
export const percent=value=>(value>0?'+':'')+value.toFixed(2)+'%'
export const asOf=ms=>new Date(ms).toISOString().replace('T',' · ').slice(0,21)+' UTC'

export function paint(map,index,items){
 const {name,symbol,status,quote,samples,stocks,provider,period,tint:accent,market}=items[0]
 const screen=number(index),unit=stocks||market==='Crypto'?'USD  /  '+period:'TRADINGVIEW  /  PUBLIC'
 const c=map.image.getContext('2d'),white='#effaff'
 const text=(s,x,y,size,color,align='left',font='Space',max=1120)=>{
  c.font=size+'px '+font+', sans-serif';c.fillStyle=color;c.textAlign=align;c.fillText(s,x,y,max)
 }
 const bar=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 function plot(samples,accent,left,base,w,h){
  const quote=samples.at(-1)
  const data=samples.map(q=>q.price)
  const top=Math.max(...data),low=Math.min(...data),t0=samples[0].time,dt=quote.time-t0
  if(dt>0){
   c.beginPath()
   for(const q of samples){
    const x=left+w*(q.time-t0)/dt,y=base+h*(top>low?(top-q.price)/(top-low):.5)
    c.lineTo(x,y)
   }
   c.lineWidth=8;c.lineJoin='round';c.strokeStyle=accent;c.stroke()
   c.lineTo(left+w,base+h+12);c.lineTo(left,base+h+12);c.closePath();c.fillStyle=accent+'22';c.fill()
  }
  return dt>0
 }
 const indicator=(status,tint)=>status==='LIVE'||status==='OPEN'?'#75f9bc':status==='ERROR'||status==='STALE'?'#ff8797':tint
 if(items.length===2){
  bar(0,0,1120,476,'#071525')
  bar(0,0,1120,6,'#98c7de')
  text(screen+'   /   MARKETS',32,57,37,white)
  text(items.some(row=>row.status==='DELAYED')?'TRADINGVIEW · DELAYED':items.some(row=>row.status==='PUBLIC')?'TRADINGVIEW':' ',1084,57,35,'#b3dceb','right','Mono')
  items.forEach(({symbol,period,provider,status,stocks,samples,quote,tint,market},n)=>{
   const y=76+200*n
   bar(0,y,1120,198,market==='Crypto'?'#201c28':'#0b2338')
   bar(0,y,9,198,tint)
   text(symbol,34,y+74,63,tint,'left','Space',295)
   text(quote?price(quote.price):'—',355,y+74,63,white,'left','Space',422)
   text(status,1085,y+59,36,indicator(status,tint),'right','Mono')
   if(quote){
    text(percent(quote.change)+'  '+period,35,y+133,37,quote.change<0?'#ff8797':'#75f9bc','left','Mono',476)
    text(asOf(quote.time),1085,y+176,31,'#b3dceb','right','Mono')
    plot(samples,tint,821,y+79,254,51)
   }else{
    text(market.toUpperCase(),35,y+130,34,'#b3dceb','left','Mono')
    text('SELECT TO MANAGE  ›',1085,y+167,32,'#b3dceb','right','Mono')
   }
   text(provider.toUpperCase(),35,y+176,31,tint,'left','Mono')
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
 text(screen+'   /   '+market.toUpperCase(),56,58,40,white)
 text(status,1080,57,35,indicator(status,accent),'right','Mono')
 bar(0,79,1120,2,accent+'61')
 bar(0,399,1120,2,accent+'61')
 text(provider.toUpperCase(),33,452,34,accent,'left','Mono')
 text(quote?asOf(quote.time):'SELECT TO MANAGE  ›',1081,452,32,'#b3dceb','right','Mono')
 if(quote){
  text(symbol+' / USD',35,153,symbol.length>6?44:57,accent,'left','Space',555)
  text(price(quote.price),33,263,price(quote.price).length>11?67:86,white,'left','Space',555)
  text(percent(quote.change),35,353,48,quote.change<0?'#ff7088':'#6ffaba','left','Space',285)
  text(period,347,352,34,'#a9bed5','left','Mono')
  const chart=plot(samples,accent,624,134,445,175)
  if(!chart)text(!quote.open?'MARKET CLOSED':'FIRST QUOTE',845,234,36,'#9bb8cc','center','Mono')
  text(chart?'RECENT SAMPLES':unit,846,369,29,accent,'center','Mono')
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
  text(symbol,36,223,symbol.length>7?83:116,white,'left','Space',620)
  text(name,43,288,43,accent,'left','Space',657)
  text(unit,43,361,34,'#b9d4e9','left','Mono')
 }
 map.needsUpdate=true
}
