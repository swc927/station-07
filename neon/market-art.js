import {number} from './market-list.js'
const money=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'})
const medium=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:6})
const fraction=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumSignificantDigits:7,minimumFractionDigits:2})
export const price=value=>(value>=0.01?value>=10?money:medium:fraction).format(value)
export const percent=value=>(value>0?'+':'')+value.toFixed(2)+'%'
export const asOf=ms=>new Date(ms).toISOString().replace('T',' · ').slice(0,21)+' UTC'

export function paint(map,index,items,detail=true){
 const c=map.image.getContext('2d')
 const item=items[0]
 const live=items.find(row=>row.status==='LIVE'||row.status==='OPEN')
 const windowOpen=items.some(row=>row.status==='DELAYED'||row.status==='PUBLIC')
 const tint=live?(live.quote.change<0?3:2):item.status==='STALE'?4:
  item.stocks||item.market.includes('tokens')?1:0
 map.userData.glass=windowOpen?-1:tint
 // A new price briefly lifts the digits. A history refill, a new selection
 // or a repeat of the same price should never look like a new trade.
 const fresh=!windowOpen&&items.length===1&&live?.status==='LIVE'
 const tick=map.userData.tick
 if(!fresh)delete map.userData.tick
 else if(tick?.symbol!==live.symbol||tick.value!==live.quote.price){
  map.userData.tick={symbol:live.symbol,value:live.quote.price,at:tick?.symbol===live.symbol?performance.now():-Infinity}
 }
 c.clearRect(0,0,map.image.width,map.image.height)
 c.save()
 c.scale(map.image.width/1120,map.image.height/476)
 draw(map,index,items,detail)
 c.restore()
 map.needsUpdate=true
}
function draw(map,index,items,detail){
 const {name,symbol,status,quote,samples,stocks,provider,period,tint:accent,market}=items[0]
 const screen=number(index),unit=stocks||provider==='Kraken'?'USD  /  '+period:'TRADINGVIEW  /  PUBLIC'
 const glass=map.userData.glass>=0
 const light=['#66eaff','#c9a4ff','#49ffd4','#ff70ae','#ffbf65'][map.userData.glass]||accent
 const c=map.image.getContext('2d'),white='#effaff'
 const text=(s,x,y,size,color,align='left',font='Space',max=1120)=>{
  c.font=size+'px '+font+', sans-serif';c.fillStyle=color;c.textAlign=align;c.fillText(s,x,y,max)
 }
 // Draw one sharply defined value over a coloured penumbra. Motion is
 // handled by the 3D layer, never by interpolating or inventing prices.
 const digits=(s,x,y,size,color,max,align='left')=>{
  c.save()
  c.shadowColor=light+'83';c.shadowBlur=10
  text(s,x,y,size,color,align,'Space',max)
  c.restore()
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
   c.save()
   c.lineWidth=stroke||(h>150?10:8);c.lineJoin='round';c.strokeStyle=accent
   c.shadowColor=accent;c.shadowBlur=8;c.stroke()
   c.restore()
   c.lineTo(left+w,base+h+12);c.lineTo(left,base+h+12);c.closePath();c.fillStyle=area;c.fill()
   dot(left+w,y,16,accent+'45');dot(left+w,y,9,white)
  }
  return dt>0
 }
 const indicator=(status,tint)=>status==='LIVE'||status==='OPEN'?'#75f9bc':status==='ERROR'||status==='STALE'?'#ff8797':tint
 // At overview size a face has room for two lines. Restore the full
 // instrument, provider and timestamp when zoomed or in the editor.
 if(!detail&&items.length===1&&glass){
  const fresh=status==='LIVE'||status==='OPEN'
  const ink=status==='ERROR'?'#ff91a6':light
  if(quote){
   text(symbol,46,181,symbol.length>6?141:154,white,'left','Space',489)
   text(fresh?percent(quote.change):status,1074,175,142,ink,'right','Space',502)
   const value=price(quote.price)
   const wide=value.length>9
   digits(value,43,386,159,fresh?'#efffff':'#c4d1e6',wide?800:712)
   const width=wide?172:259
   plot(samples,ink,1068-width,242,width,137,18)
  }else{
   // The conspicuous digits on an idle display are its screen ID.
   // Leave prices and graphs empty until the visitor connects.
   text(symbol,48,193,166,white,'left','Space',654)
   text(status==='OFFLINE'?market.toUpperCase():status,52,365,111,ink,'left','Space',673)
   bar(750,111,4,246,ink+'87')
   digits(screen,1075,305,201,ink,295,'right')
  }
  return
 }
 if(items.length===2){
  if(!glass)bar(0,0,1120,476,'#071525')
  bar(0,0,1120,6,'#98c7de')
  text(screen+'   /   MARKETS',32,57,37,white)
  text(items.some(row=>row.status==='DELAYED')?'TRADINGVIEW · DELAYED':items.some(row=>row.status==='PUBLIC')?'TRADINGVIEW':' ',1084,57,35,'#b3dceb','right','Mono')
  items.forEach(({symbol,period,provider,status,stocks,samples,quote,tint,market},n)=>{
   const y=76+200*n
   if(!glass)bar(0,y,1120,198,market==='Crypto'?'#201c28':'#0b2338')
   else bar(0,y,1120,2,tint+'85')
   bar(0,y,9,198,tint)
   text(status,35,y+128,39,indicator(status,tint),'left','Mono')
   text(provider.toUpperCase(),35,y+174,32,'#b3dceb','left','Mono')
   if(quote){
    text(symbol,34,y+79,symbol.length>6?55:76,tint,'left','Space',264)
    digits(price(quote.price),322,y+84,86,white,447)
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
 if(!glass){c.fillStyle=grad;c.fillRect(0,0,1120,476)}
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
  digits(value,29,274,value.length>11?101:128,white,585)
  text(percent(quote.change),35,364,69,quote.change<0?'#ff7088':'#6ffaba','left','Space',360)
  text(period,607,362,44,'#c7dfef','right','Mono')
  const chart=plot(samples,light,643,112,431,202)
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
  digits(symbol,36,221,symbol.length>7?94:135,white,657)
  text(name,43,293,52,accent,'left','Space',657)
  text(unit,43,361,40,'#b9d4e9','left','Mono')
 }
 map.needsUpdate=true
}
