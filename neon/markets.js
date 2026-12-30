import {installLens} from './market-lens.js'
import {installLeaders} from './market-leaders.js'
import {catalog,coins,layout,liveLayout,number} from './market-list.js'
import {installPreferences,validTicker} from './market-preferences.js'
import {startFeed} from './feeds.js'
import {publicScreen,publicSymbol} from './public-quotes.js'
import {startStockStream} from './stock-stream.js'
import {paint,price,percent,asOf} from './market-art.js'

const choices={
 crypto:coins,
 stocks:{AAPL:'Apple',NVDA:'Nvidia',MSFT:'Microsoft',TSLA:'Tesla',GOOGL:'Alphabet',AMZN:'Amazon',META:'Meta',AMD:'AMD',PLTR:'Palantir',NFLX:'Netflix',AVGO:'Broadcom',COIN:'Coinbase',INTC:'Intel',JPM:'JPMorgan Chase',V:'Visa',COST:'Costco',WMT:'Walmart',DIS:'Disney',KO:'Coca-Cola',SPY:'S&P 500 ETF',QQQ:'Nasdaq 100 ETF'}
}
for(const [kind,market] of Object.entries(catalog)){
 if(market.tickers)choices[kind]=Object.fromEntries(Object.entries(market.tickers).map(([key,[,name]])=>[key,name]))
}
const providers={public:'TradingView',twelve:'Twelve Data',massive:'Massive',kraken:'Kraken'}
const $=id=>document.getElementById(id)
const symbolOf=q=>q.symbol==='custom'?q.typed.trim().toUpperCase():q.symbol
const source=q=>catalog[q.kind].kraken?'kraken':q.provider
const staleAfter=q=>source(q)==='twelve'?180000:90000
const fresh=(kind,symbol)=>({kind,symbol,typed:'',provider:'public',status:'off',samples:[]})
function view(q){
 const {kind,quote,samples,trial,status}=q,stocks=kind==='stocks',symbol=symbolOf(q)
 const feed=source(q),stream=feed==='massive',market=catalog[kind]
 const mode=status==='quote'?
  trial?'SAMPLE':!quote.open?'CLOSED':Date.now()-quote.time>=staleAfter(q)?'STALE':stream||!stocks?'LIVE':'OPEN':
  {public:stocks||market.delayed?'DELAYED':'PUBLIC',off:'OFFLINE',connecting:'LINKING',waiting:'WAITING',error:'ERROR',retrying:'RETRYING'}[status]
 const period=stream?'SESSION':stocks?'DAY':'24H'
 const name=choices[kind][symbol]||(stocks?'US stock':'Crypto')
 return {name,market:market.label,tint:market.tint,symbol:symbol||'TICKER',period,provider:providers[feed],status:mode,quote,samples,stocks}
}

export function installMarkets({maps,root,screens:faces,wall,wallFaces,beacons},straighten,showWall,readScreen){
 const dialog=$('markets'),button=$('marketButton'),clear=$('endFeeds')
 const panels=[...dialog.querySelectorAll('article')],switches=[...dialog.querySelectorAll('.switchScreens button')]
 const selector=$('readSelect'),quick=[$('connectAll'),$('readConnect')]
 $('roomTools').append($('marketActions'))
 const screens=liveLayout.map(([kind,symbol])=>[fresh(kind,symbol)])
 const updatePreferences=installPreferences(screens,choices,fresh,$)
 const editors=[],nav=[]
 const leaders=installLeaders(screens,view,{straighten,read,showWall,connect:connectFree,beacons})
 let editingAll=true
 let selected=0
 const lens=installLens({screens,view,straighten,read,selectPanel,
  edit(i,slot){editors[i].edit(screens[i][slot]);open(i)},
  toggle(i,slot){
   const q=screens[i][slot]
   if(q.stop||q.queued||q.trial){
    reset(q);editors[i].render();indicators();leaders.refresh()
   }else if(eligible(q))editors[i].connect(false,q)
  }
 })
 for(let i=0;i<screens.length;i++){
  if(!panels[i]){
   const panel=document.createElement('article')
   panel.id='screen'+number(i)
   panel.setAttribute('aria-label','Screen '+number(i))
   dialog.querySelector('.panels').append(panel)
   panels.push(panel)
  }
  const b=document.createElement('button')
  b.dataset.screen=i+1
  b.textContent=number(i)
  b.setAttribute('aria-controls',panels[i].id)
  b.onclick=()=>selectPanel(i)
  nav.push(b)
  selector.add(new Option('',String(i+1)))
  dialog.querySelector('.screenNav').append(b)
 }
 const eligible=q=>!q.stop&&!q.trial&&!q.queued&&['kraken','public'].includes(source(q))&&symbolOf(q)
 function summary(i){
  const rows=screens[i],names=rows.map(q=>symbolOf(q)||'Custom').join(' + ')
  nav[i].title='Screen '+number(i)+' · '+names
  nav[i].setAttribute('aria-label',nav[i].title)
  const option=selector.options[i]
  if(option.text!==nav[i].title)option.text=nav[i].title
  nav[i].dataset.active=rows.some(q=>q.stop)
  nav[i].dataset.error=rows.some(q=>q.status==='error')
 }
 // Only an active connection can lend its credential to another ticker on the same provider.
 const activeKey=q=>screens.flat().find(t=>t.stop&&t.key&&source(t)===source(q))?.key
 function indicators(){
  if(editingAll)return
  updatePreferences()
  const matches=preset=>screens.every(([first,second],i)=>!second&&first.kind===preset[i][0]&&first.symbol===preset[i][1]&&first.provider==='public')
  $('mixedPreset').setAttribute('aria-pressed',matches(layout))
  $('livePreset').setAttribute('aria-pressed',matches(liveLayout))
  const rows=screens.flat(),active=rows.filter(q=>q.stop).length,queued=rows.filter(q=>q.queued).length
  clear.hidden=$('wallDisconnect').hidden=!active&&!queued&&!rows.some(q=>q.quote)
  button.dataset.active=active>0
  $('wallCount').textContent=active+' / '+rows.length+' enabled'
  const bulk=$('wallConnect'),roomButton=$('roomConnect')
  bulk.disabled=!!queued||!rows.some(eligible)
  bulk.textContent=queued?'Connecting '+queued+'…':'Connect all'
  const stop=!!queued||bulk.disabled&&active>0
  for(const action of quick){
   action.dataset.stop=stop
   action.disabled=!stop&&bulk.disabled
   action.textContent=queued?'Stop · '+active+'/'+rows.length:stop?'Disconnect all':'Connect all'
   action.title=stop?$('wallCount').textContent+' · Stop all feeds':
    'Start all key-free Kraken and TradingView feeds. US stocks and ETFs are delayed.'
  }
  bulk.hidden=!queued&&!rows.some(eligible)
  $('leadersConnect').hidden=bulk.hidden
  $('leadersConnect').textContent=bulk.textContent
  $('leadersConnect').disabled=bulk.disabled
  roomButton.disabled=bulk.disabled
  roomButton.textContent=bulk.textContent
  roomButton.hidden=bulk.hidden
  $('roomCount').textContent=$('wallCount').textContent
  editors.forEach(editor=>{if(!editor.key.hidden)editor.keyHint()})
 }
 function reset(q){
  clearTimeout(q.queued);q.queued=null
  q.stop?.()
  clearTimeout(q.expiry)
  clearTimeout(q.redraw)
  Object.assign(q,{publicTicker:null,redraw:null,quote:null,samples:[],stop:null,trial:false,key:'',detail:'',status:'off'})
 }
 function selectPanel(index){
  selected=index
  const pair=index-index%2
  panels.forEach((panel,i)=>{
   const paired=i===pair||i===pair+1
   panel.hidden=!paired
   panel.dataset.selected=i===index
   nav[i].setAttribute('aria-pressed',i===index)
   nav[i].dataset.paired=paired
   if(!paired)return
   const tab=switches[i%2]
   tab.textContent='Screen '+number(i)
   tab.setAttribute('aria-controls',panel.id)
   tab.setAttribute('aria-pressed',i===index)
   tab.onclick=()=>selectPanel(i)
  })
 }
 for(const [i,panel] of panels.entries()){
  const slots=screens[i],map=maps[i]
  const display=map.image
  display.setAttribute('aria-hidden','true')
  panel.append($('tickerControls').content.cloneNode(true))
  const quotes=publicScreen(panel,display)
  const find=s=>panel.querySelector(s)
  const select=find('.symbol'),custom=find('.custom'),key=find('.key'),provider=find('.provider')
  const output=find('output'),toggle=find('.connect'),preview=find('.preview')
  const stockFields=find('.stockFields'),links=find('.links'),add=find('.addTicker'),remove=find('.removeTicker')
  const tabs=[...panel.querySelectorAll('[data-slot]')],kinds=[...panel.querySelectorAll('[data-kind]')]
  const more=find('.moreMarkets')
  for(const [kind,market] of Object.entries(catalog)){
   if(market.tickers)more.add(new Option(market.label,kind))
  }
  let current=slots[0],detailed=false
  function keyHint(){
   key.placeholder=activeKey(current)?'Use connected key':'Personal API key'
  }
  function render(){
   const q=current,feed=source(q),stocks=q.kind==='stocks'
   const rows=slots.map(view),info=rows[slots.indexOf(q)]
   const providerName=providers[feed],running=!!q.stop
   for(const [n,t] of slots.entries()){
    const label=symbolOf(t)||'Custom'
    const tab=tabs[n]
    if(tab.textContent!==label)tab.firstElementChild.textContent=label
    tab.dataset.state=t.status
    tab.dataset.mode=rows[n].status
    tab.title=label+' · '+rows[n].status
   }
   summary(i)
   paint(map,i,rows,detailed)
   leaders.update()
   quotes.sync(slots)
   lens.refresh(i)
   toggle.textContent=running?'Disconnect':q.trial?'Clear sample':'Connect '+(symbolOf(q)||'ticker')
   toggle.dataset.running=running
   stockFields.hidden=!stocks
   key.hidden=!stocks||running||q.trial||feed==='public'
   stockFields.dataset.solo=key.hidden
   links.hidden=key.hidden
   preview.hidden=feed!=='twelve'
   const hints={
    public:'Delayed US stock quotes and daily change. No account or API key required.',
    kraken:'Live Kraken trades in USD. Change over 24 hours. No key needed.',
    twelve:'US quotes every minute when open, every 5 minutes when closed. Selected venues. Daily change.',
    massive:'Live US trades require a real-time Massive plan. Change since the first trade you receive.'
   }
   const market=catalog[q.kind]
   const detail=q.detail||(market.tickers&&!market.kraken?
    (market.delayed?'Delayed ETF prices. ':market.label+' · Timing varies by venue. ')+'TradingView, no key needed.':hints[feed])
   const note=['xstocks','xfunds'].includes(q.kind)?'Token price. Shares and ETFs trade separately. ':''
   const description=q.quote?' '+info.symbol+'  '+price(q.quote.price)+'  '+percent(q.quote.change)+'  ·  '+asOf(q.quote.time):''
   output.dataset.state=q.status
   output.textContent=note+(info.status==='STALE'?'Stale quote. ':detail)+description
   output.setAttribute('aria-label',info.status+' '+output.textContent)
   key.setAttribute('aria-label',providerName+' API key')
  }
  function edit(q){
   current=q
   key.value=''
   panel.dataset.market=q.kind
   const extended=!!catalog[q.kind].tickers
   more.value=extended?q.kind:''
   more.dataset.active=extended
   panel.style.setProperty('--tint',catalog[q.kind].tint)
   kinds.forEach(b=>b.setAttribute('aria-pressed',b.dataset.kind===q.kind))
   tabs.forEach((b,n)=>{
    b.hidden=!slots[n]
    b.setAttribute('aria-pressed',slots[n]===q)
   })
   add.hidden=slots.length===2
   remove.hidden=!add.hidden
   select.replaceChildren()
   for(const [s,name] of Object.entries(choices[q.kind]))select.add(new Option(s+' · '+name,s))
   if(!extended)select.add(new Option(q.kind==='stocks'?'Other US ticker…':'Other USD pair…','custom'))
   select.value=q.symbol
   custom.value=q.typed
   custom.hidden=q.symbol!=='custom'
   custom.maxLength=source(q)==='public'?16:12
   custom.placeholder=source(q)==='public'?'US ticker, e.g. IBM or NYSE:IBM':q.kind==='stocks'?'US ticker, e.g. IBM':'Kraken symbol, e.g. ALGO'
   provider.value=q.provider
   find('.links a').textContent=q.provider==='massive'?'Massive plans ↗':'Get a Twelve Data key ↗'
   find('.links a').href=q.provider==='massive'?'https://massive.com/stocks':'https://twelvedata.com/register'
   render()
   indicators()
  }
  function change(patch){
   reset(current)
   Object.assign(current,patch)
   edit(current)
  }
  function connect(sample=false,q=current){
   clearTimeout(q.queued);q.queued=null
   const stocks=q.kind==='stocks',symbol=sample?'AAPL':symbolOf(q)
   const free=source(q)==='public'
   const preset=catalog[q.kind].tickers?.[symbol]
   if(!preset&&!validTicker(q.kind,q.provider,symbol)){
    q.detail=stocks?'Enter a US ticker such as IBM.':'Enter a Kraken symbol such as ALGO, without /USD.'
    if(q===current&&dialog.open)custom.focus()
    render();indicators();return
   }
   if(free){
    reset(q)
    if(q===current)key.value=''
    if(!navigator.onLine){
     q.status='error';q.detail='Connect to the internet to load TradingView.'
    }else{
     q.publicTicker=preset?.[0]||publicSymbol(symbol,Object.hasOwn(choices.stocks,symbol))
     q.status='public'
     const delayed=stocks||catalog[q.kind].delayed
     q.detail=delayed?'Delayed quote for '+q.publicTicker+'. If unavailable, check the ticker or choose another source.':
      q.publicTicker+' · TradingView. Timing varies by venue. Check the widget for availability.'
     q.stop=()=>{q.publicTicker=null}
    }
    render();indicators();return
   }
   const value=stocks&&!sample?key.value.trim()||activeKey(q):''
   if(source(q)==='twelve'&&value==='demo'){
    key.value=''
    if(symbol==='AAPL')return connect(true)
    q.detail='The public sample is for AAPL only. Enter a personal key for other stocks.'
    key.focus();render();return
   }
   if(stocks&&!sample&&!value){
    q.detail='Enter your '+providers[source(q)]+' API key to connect.'
    key.focus();render();return
   }
   reset(q)
   if(current===q)key.value=''
   if(sample){q.symbol=select.value='AAPL';q.typed=custom.value='';custom.hidden=true}
   q.trial=sample
   q.key=value
   function onStatus(state,reason){
    if(sample&&state==='retrying'){state='error';reason='Apple sample unavailable. Try again later.'}
    if(state==='error')reset(q)
    q.status=state;q.detail=reason
    render();indicators()
   }
   // Keep every chart sample, but limit texture uploads during bursts of trades.
   let nextPaint=0
   function redraw(){
    q.redraw=null
    nextPaint=performance.now()+150
    render()
   }
   function onQuote(quote){
    if(q.quote&&quote.time<q.quote.time)return
    if(quote.time===q.quote?.time)q.samples.pop()
    q.samples.push(quote);if(q.samples.length>100)q.samples.shift()
    q.quote=quote;q.status='quote'
    q.detail=sample?(quote.open?'Sample · market open.':'Sample · market closed.'):
     !quote.open?'Market closed. Last quote.':!stocks?'Kraken trade.':q.provider==='massive'?'Trade · session change.':'US market open. Minute quote.'
    if(sample){q.stop?.();q.stop=null}
    clearTimeout(q.expiry)
    if(!sample&&quote.open)q.expiry=setTimeout(render,Math.max(1,quote.time+staleAfter(q)-Date.now()+1))
    if(!q.redraw){
     const delay=nextPaint-performance.now()
     if(delay<=0)redraw()
     else q.redraw=setTimeout(redraw,delay)
    }
    if(sample)indicators()
   }
   function onHistory(trades){
    // Initial prints fill the chart without changing the quote or its age.
    const first=q.samples[0]?.time??Infinity
    q.samples=trades.filter(t=>t.time<first).concat(q.samples).slice(-100)
    if(!q.redraw)redraw()
   }
   const kind=stocks?'stocks':['xstocks','xfunds'].includes(q.kind)?'xstocks':'crypto'
   const stop=source(q)==='massive'?startStockStream(symbol,value,onQuote,onStatus):
    startFeed(kind,symbol,sample?'demo':value,onQuote,onStatus,onHistory)
   if(q.status!=='error')q.stop=stop
   render();indicators()
  }
  function choose(kind){
   if(!kind||kind===current.kind)return
   const [first,next]=Object.keys(choices[kind])
   change(fresh(kind,slots.some(t=>symbolOf(t)===first)?next:first))
  }
  kinds.forEach(b=>b.onclick=()=>choose(b.dataset.kind))
  more.onchange=()=>choose(more.value)
  tabs.forEach((b,n)=>b.onclick=()=>edit(slots[n]))
  add.onclick=()=>{
   const second=source(current)==='kraken'?fresh('stocks','AAPL'):fresh('crypto','BTC')
   slots.push(second);edit(second);tabs[1].focus()
  }
  remove.onclick=()=>{reset(slots.pop());edit(slots[0]);tabs[0].focus()}
  select.onchange=()=>{
   change({symbol:select.value,typed:''})
   if(!custom.hidden)custom.focus()
  }
  provider.onchange=()=>change({provider:provider.value})
  custom.oninput=()=>{
   reset(current);current.typed=custom.value
   render();indicators()
  }
  toggle.onclick=()=>current.stop||current.trial?change({}):connect()
  preview.onclick=()=>connect(true)
  for(const input of [key,custom])input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();toggle.click()}}
  panel.onfocusin=()=>selectPanel(i)
  editors.push({keyHint,render,key,connect,edit,position:quotes.position,refresh:()=>edit(slots[0]),
   detail(value){if(detailed!==value){detailed=value;render()}}})
  edit(current)
 }
 editingAll=false
 indicators()
 selectPanel(0)
 function open(index=selected){
  straighten()
  selectPanel(index)
  $('viewWall').textContent=wall.visible?'Back to wall':'Wall view'
  dialog.showModal();dialog.scrollTop=0
 }
 button.onclick=()=>open()
 function clearKeys(){editors.forEach(e=>e.key.value='')}
 function disconnectAll(){
  screens.flat().forEach(reset)
  clearKeys()
  editors.forEach(e=>e.render())
  leaders.refresh()
  indicators()
 }
 clear.onclick=$('wallDisconnect').onclick=disconnectAll
 $('wallEdit').onclick=()=>open()
 $('leaveWall').onclick=()=>showWall(false)
 $('viewWall').onclick=()=>{
  dialog.close()
  if(!wall.visible)showWall(true)
 }
 // Presets are previews until explicitly saved. Keep a one-step undo of
 // choices, including unsaved split rows. Never retain a key or stream.
 let previous
 function apply(rows){
  screens.flat().forEach(reset)
  rows.forEach((list,i)=>screens[i].splice(0,screens[i].length,...list))
  editingAll=true
  editors.forEach(editor=>editor.refresh())
  editingAll=false
  indicators()
  leaders.refresh()
  selectPanel(selected)
  $('undoPreset').hidden=!previous
 }
 function preset(items){
  previous=screens.map(list=>list.map(({kind,symbol,provider,typed})=>({...fresh(kind,symbol),provider,typed})))
  apply(items.map(([kind,symbol])=>[fresh(kind,symbol)]))
 }
 $('livePreset').onclick=()=>preset(liveLayout)
 $('mixedPreset').onclick=()=>preset(layout)
 $('undoPreset').onclick=()=>{
  const rows=previous
  previous=null
  apply(rows)
 }
 function connectFree(){
  // Spread widget starts over time. A change or disconnect cancels its pending row.
  let widgets=0,pairs=0
  screens.forEach((slots,i)=>slots.forEach(q=>{
   if(!eligible(q))return
   // Kraken subscriptions share one socket. Only embedded widgets need
   // a long stagger to keep browser startup work spread out.
   const delay=source(q)==='public'?260*widgets++:Math.floor(pairs++/10)*80
   q.queued=setTimeout(()=>{
    q.queued=null
    if(eligible(q))editors[i].connect(false,q)
    indicators()
   },delay)
  }))
  indicators()
 }
 function showScreens(){
  if(!root.visible)$('showPanels').click()
 }
 for(const action of quick)action.onclick=()=>{
  if(action.dataset.stop==='true')return disconnectAll()
  showScreens()
  connectFree()
 }
 function read(i=selected){
  if(dialog.open)dialog.close()
  showScreens()
  selectPanel(i)
  selector.selectedIndex=i
  readScreen(i)
 }
 const shift=n=>read((selector.selectedIndex+n+screens.length)%screens.length)
 $('zoomScreen').onclick=$('zoomSelected').onclick=()=>read()
 $('readEdit').onclick=()=>open(selector.selectedIndex)
 $('readPrev').onclick=()=>shift(-1)
 $('readNext').onclick=()=>shift(1)
 $('leaveRead').onclick=()=>readScreen(-1)
 selector.onchange=()=>read(selector.selectedIndex)
 $('wallConnect').onclick=connectFree
 $('roomConnect').onclick=()=>{
  dialog.close()
  if(!wall.visible)showScreens()
  connectFree()
 }
 $('showPanels').onclick=e=>{
  if(root.visible)readScreen(-1)
  root.visible=!root.visible
  document.body.classList.toggle('noMonitors',!root.visible)
  e.currentTarget.setAttribute('aria-pressed',root.visible)
  e.currentTarget.textContent=(root.visible?'Hide':'Show')+' room screens'
 }
 dialog.addEventListener('close',clearKeys)
 addEventListener('pagehide',disconnectAll)
 function position(camera,outside){
  const reading=document.body.classList.contains('reading')?selector.selectedIndex:-1
  const editing=dialog.open
  editors.forEach((editor,i)=>{
   editor.detail(editing?!panels[i].hidden:reading===i)
   const face=wall.visible?wallFaces[i]:root.visible&&!outside?faces[i]:null
   // Keep other banks in place, especially on browsers that reload moved frames.
   editor.position(camera,dialog.open?null:face,dialog.open&&!panels[i].hidden)
  })
 }
 function inspect(i=document.body.classList.contains('reading')&&!dialog.open?selector.selectedIndex:selected){
  if(dialog.open)dialog.close()
  lens.show(i)
 }
 $('analyseScreen').onclick=$('readChart').onclick=()=>inspect()
 return {open,position,read,inspect,shift,label:i=>nav[i].title}
}
