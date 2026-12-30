import {metrics} from './market-metrics.js'
import {marketPlot} from './market-plot.js'
import {price,percent,asOf} from './market-art.js'
import {number} from './market-list.js'
import {analysisFrame} from './public-quotes.js'

const $=id=>document.getElementById(id)
const set=(id,text)=>{const el=$(id);if(el.textContent!==text)el.textContent=text}
const money=value=>value==null?'—':price(value)

export function installLens({screens,view,straighten,read,selectPanel,edit,toggle}){
 const dialog=$('marketLens'),widgets=$('lensWidgets'),space=dialog.querySelector('.lensSpace')
 const tabs=[...$('lensSlots').children]
 const plot=marketPlot($('lensPlot'),$('lensTip'),dialog.querySelectorAll('button[data-curve]'))
 const start=$('lensStart'),stop=$('lensToggle'),needle=$('lensNeedle')
 let index=0,slot=0,embedded=null
 function embed(symbol){
  if(symbol===embedded)return
  embedded=symbol
  widgets.replaceChildren()
  widgets.hidden=!symbol
  $('lensLink').hidden=!symbol
  space.hidden=!!symbol
  if(symbol){
   plot.clear()
   widgets.append(analysisFrame(symbol,false),analysisFrame(symbol,true))
  }
 }
 function refresh(i){
  if(i!==index||!dialog.open)return
  const rows=screens[i],q=rows[slot],info=view(q)
  const {symbol,provider,market,name,quote,status,period}=info
  const paid=q.kind==='stocks'&&q.provider!=='public'
  const running=!!(q.stop||q.queued||q.trial)
  const source=q.publicTicker
  const showPrice=quote&&['LIVE','OPEN','STALE','CLOSED','SAMPLE'].includes(status)
  set('lensID',number(i))
  set('lensSymbol',symbol)
  set('lensUnit',provider==='TradingView'?'':' / USD')
  set('lensName',name+' · '+market)
  set('lensPrice',showPrice?price(quote.price):'')
  set('lensChange',showPrice?percent(quote.change):'')
  $('lensChange').className=showPrice?(quote.change<0?'fall':'lift'):''
  set('lensPeriod',showPrice?period:'')
  set('lensStatus',status)
  $('lensStatus').dataset.mode=status
  set('lensSource',source?source:provider)
  set('lensTime',showPrice?asOf(quote.time):source?'Timing and coverage vary by venue':'')
  stop.hidden=!running
  set('lensToggle',q.queued?'Cancel':q.trial?'Clear sample':'Disconnect')
  $('lensSlots').hidden=rows.length===1
  for(const [n,row] of rows.entries()){
   tabs[n].textContent=view(row).symbol
   tabs[n].setAttribute('aria-pressed',n===slot)
  }
  embed(source||null)
  if(source)return
  const stats=metrics(showPrice?info.samples:[])
  const {points,rsi,ema,sma,change}=stats
  const size=points.length
  set('lensCount',size+' reading'+(size===1?'':'s'))
  set('lensEMA',money(ema));set('lensSMA',money(sma))
  set('lensRSI',rsi==null?'—':rsi.toFixed(1))
  needle.style.display=rsi==null?'none':''
  if(rsi!=null)needle.setAttribute('transform','rotate('+rsi*1.8+' 95 95)')
  const difference=sma==null?0:quote.price-sma
  const relation=sma==null||Math.abs(difference)<sma*1e-12?'At':difference>0?'Above':'Below'
  set('lensTrend',sma==null?
   (size?'Building indicators · '+size+' of 20':'EMA starts at 9 readings, RSI at 15 and SMA at 20.'):
   relation+' SMA 20 · '+percent(change)+' across '+size+' readings')
  $('lensPlot').setAttribute('aria-label',size>1?'Price by reading, low '+price(stats.low)+', high '+price(stats.high):'Waiting for price history')
  plot.update(stats)
  $('lensHint').hidden=size>1
  start.hidden=running
  const needsEditor=paid||q.symbol==='custom'&&!q.typed.trim()
  set('lensStart',needsEditor?'Set up feed':(status==='ERROR'?'Retry ':'Connect ')+symbol)
  set('lensMessage',status==='ERROR'?q.detail||'Quote unavailable.':
   q.trial?'A sample quote has no trade history.':
   q.queued?'Waiting in the connection queue…':
   status==='CLOSED'?'Market closed. Waiting for another reading.':
   status==='RETRYING'?q.detail:
   size?'The chart needs two readings at different times.':
   running?'Waiting for '+provider+' prices…':
   needsEditor?'Open the editor to configure this source.':
   provider==='TradingView'?'Open the TradingView chart and technical analysis. Quotes may be delayed.':
   'Connect this market to see its live chart and indicators.')
  start.onclick=needsEditor?editSelected:()=>toggle(index,slot)
 }
 function show(i,n=0){
  straighten()
  index=i;slot=n
  selectPanel(index)
  plot.clear()
  dialog.dataset.screen=String(i+1)
  dialog.dataset.slot=String(slot)
  if(!dialog.open)dialog.showModal()
  refresh(index)
  dialog.querySelector('.lensBody').scrollTop=0
 }
 function shift(n){show((index+n+screens.length)%screens.length)}
 function editSelected(){dialog.close();edit(index,slot)}
 function zoom(){dialog.close();read(index)}
 tabs.forEach((tab,n)=>tab.onclick=()=>show(index,n))
 $('lensEdit').onclick=editSelected
 $('lensZoom').onclick=zoom
 $('lensPrev').onclick=()=>shift(-1)
 $('lensNext').onclick=()=>shift(1)
 stop.onclick=()=>toggle(index,slot)
 dialog.addEventListener('keydown',event=>{
  if(event.altKey||event.metaKey||event.ctrlKey)return
  const action={arrowleft:()=>shift(-1),arrowright:()=>shift(1),k:editSelected,z:zoom,i:()=>dialog.close()}[event.key.toLowerCase()]
  if(action){event.preventDefault();event.stopPropagation();if(!event.repeat)action()}
 })
 dialog.addEventListener('close',()=>{
  if(dialog.open)return
  embed(null);plot.clear()
 })
 return {show,refresh}
}
