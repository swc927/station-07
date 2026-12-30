import {startFeed} from './feeds.js'
import {paint,price,percent,asOf} from './market-art.js'

const choices={
 crypto:{BTC:'Bitcoin',ETH:'Ethereum',SOL:'Solana',XRP:'XRP',DOGE:'Dogecoin',ADA:'Cardano',LTC:'Litecoin'},
 stocks:{AAPL:'Apple',NVDA:'Nvidia',MSFT:'Microsoft',TSLA:'Tesla',GOOGL:'Alphabet',AMZN:'Amazon',META:'Meta',AMD:'AMD',PLTR:'Palantir',NFLX:'Netflix',AVGO:'Broadcom',COIN:'Coinbase'}
}
const $=id=>document.getElementById(id)
export function installMarkets({maps,root},straighten){
 const dialog=$('markets'),button=$('marketButton'),key=$('stockKey'),clear=$('endFeeds')
 $('roomTools').append(button)
 const channels=[]
 function indicators(){
  const active=channels.some(q=>q.running())
  clear.hidden=!active&&!channels.some(q=>q.hasData())
  button.dataset.active=active
 }
 for(const [i,kind] of ['crypto','stocks'].entries()){
  const panel=$(kind),select=panel.querySelector('select'),toggle=panel.querySelector('.connect')
  const output=panel.querySelector('output'),preview=panel.querySelector('.preview')
  const stocks=kind==='stocks',unit=stocks?'USD  /  DAY':'USD  /  24H',label=toggle.textContent
  const map=maps[i]
  const names=choices[kind],custom=$('customTicker')
  for(const [s,n] of Object.entries(names))select.add(new Option(s+' · '+n,s))
  if(stocks)select.add(new Option('Other US ticker…','custom'))
  const display=map.image
  display.setAttribute('aria-hidden','true');panel.prepend(display)
  let stop=null,quote=null,samples=[],status,detail,expiry,trial=false
  function render(){
   const other=select.value==='custom'
   const symbol=other?custom.value.trim().toUpperCase()||'USD':select.value
   const mode=status==='quote'?
    trial?'SAMPLE':!quote.open?'CLOSED':Date.now()-quote.time>(stocks?180000:90000)?'STALE':stocks?'OPEN':'LIVE':
    {off:'OFFLINE',connecting:'LINKING',error:'ERROR',retrying:'RETRYING'}[status]
   const description=quote?symbol+'  '+price(quote.price)+'  '+percent(quote.change)+'  ·  '+asOf(quote.time):''
   output.dataset.state=status
   output.textContent=detail+(description?' '+description:'')
   output.setAttribute('aria-label',mode+' '+output.textContent)
   paint(map,{name:other?'US stock':names[symbol],symbol,unit,status:mode,quote,samples,stocks})
   toggle.textContent=stop?'Disconnect':label
   toggle.dataset.running=!!stop
   select.disabled=!!stop
   if(stocks){
    $('customLabel').hidden=!other||!!stop
    panel.querySelector('.stockKey').hidden=preview.hidden=!!stop
    preview.textContent=trial?'Clear sample':'Try one Apple quote without a key'
   }
   indicators()
  }
  function disconnect(){
   stop?.();stop=null;quote=null;samples=[];trial=false;clearTimeout(expiry)
   if(stocks)key.value=''
   status='off';detail=stocks?'Choose a stock and enter your key, or try a single AAPL sample.':'Choose a pair and connect to start the live chart.'
   render()
  }
  function connect(sample){
   const value=stocks?key.value.trim():''
   const ticker=select.value==='custom'?custom.value.trim().toUpperCase():select.value
   if(stocks&&!sample&&!/^[A-Z]{1,6}(?:[.-][A-Z])?$/.test(ticker)){
    custom.focus();detail='Enter a US ticker such as INTC.';render();return
   }
   if(stocks&&!sample&&!value){key.focus();detail='Enter your Twelve Data key to connect.';render();return}
   disconnect()
   trial=sample
   if(sample)select.value='AAPL'
   function onStatus(state,reason){
    status=state;detail=reason
    if(trial&&state==='retrying'){stop?.();status='error';detail='Apple sample unavailable. Try again later.'}
    if(status==='error'){stop=null;trial=false;quote=null;samples=[];clearTimeout(expiry)}
    render()
   }
   function onQuote(q){
    if(quote&&q.time<quote.time)return
    if(quote&&q.time===quote.time)samples.pop()
    samples.push(q);if(samples.length>100)samples.shift()
    quote=q;status='quote'
    detail=trial?(q.open?'Sample · market open.':'Sample · market closed.'):!q.open?'Market closed. Last quote.':stocks?'US market open.':'Kraken trade.'
    if(trial){stop?.();stop=null}
    clearTimeout(expiry)
    if(!trial&&q.open)expiry=setTimeout(render,Math.max(1,q.time+(stocks?180001:90001)-Date.now()))
    render()
   }
   // Twelve Data's documented public demo selector is restricted here to one AAPL request.
   const cancel=startFeed(kind,sample?'AAPL':ticker,sample?'demo':value,onQuote,onStatus)
   if(status!=='error')stop=cancel
   render()
  }
  toggle.onclick=()=>stop?disconnect():connect(false)
  select.onchange=disconnect
  if(stocks){
   custom.oninput=render
   preview.onclick=()=>trial?disconnect():connect(true)
   key.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();connect(false)}}
  }
  channels.push({disconnect,panel,running:()=>!!stop,hasData:()=>!!quote})
  disconnect()
 }
 function open(index){
  straighten()
  channels.forEach(({panel},i)=>panel.dataset.selected=index===i)
  dialog.showModal();dialog.scrollTop=0
  if(index===1&&innerWidth<=700)dialog.scrollTop=channels[1].panel.offsetTop-8
 }
 button.onclick=()=>open()
 clear.onclick=()=>channels.forEach(c=>c.disconnect())
 $('showPanels').onclick=e=>{
  root.visible=!root.visible
  e.currentTarget.setAttribute('aria-pressed',root.visible)
  e.currentTarget.textContent=(root.visible?'Hide':'Show')+' overhead screens'
 }
 dialog.addEventListener('close',()=>key.value='')
 addEventListener('pagehide',()=>clear.click())
 return open
}
