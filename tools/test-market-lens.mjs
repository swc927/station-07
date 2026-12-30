// Simulated ticker, trade history and public widgets. Never forward provider traffic.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {launch} from './browser.mjs'
import {price} from '../neon/market-art.js'

const input=process.argv[2]||'dist/Horizon-Mission/index.html'
const base=/^https?:/.test(input)?new URL(input):pathToFileURL(input)
const browser=await launch()
try{
 const page=await browser.newPage({viewport:{width:1440,height:810},serviceWorkers:'block',hasTouch:true})
 const errors=[],subscriptions=[],symbol='BTC/USD'
 let connect=false,widgets=false,ws,closed=false
 page.on('pageerror',e=>errors.push(e.name))
 await page.route(/^https?:/,route=>{
  const req=route.request(),url=new URL(req.url())
  if(url.origin===base.origin)return route.continue()
  if(widgets&&url.origin==='https://www.tradingview-widget.com'&&
     url.pathname.startsWith('/embed-widget/')&&!req.headers().authorization){
   return route.fulfill({contentType:'text/html',body:'<body>Simulated public widget</body>'})
  }
  errors.push('Unexpected provider request')
  return route.abort()
 })
 function tick(last,time,type){
  ws.send(JSON.stringify({channel:'ticker',type,data:[{
   symbol,last,change_pct:1.5,timestamp:new Date(time).toISOString()
  }]}))
 }
 await page.routeWebSocket(/.*/,socket=>{
  if(!connect||ws||socket.url()!=='wss://ws.kraken.com/v2'){
   errors.push('Unexpected socket')
   return socket.close()
  }
  ws=socket
  const pulse=setInterval(()=>socket.send('{"channel":"heartbeat"}'),3000)
  pulse.unref()
  socket.onClose(()=>{closed=true;clearInterval(pulse)})
  const first=Date.now()-120000
  socket.onMessage(raw=>{
   const {method,params}=JSON.parse(raw)
   if(method!=='subscribe')return
   subscriptions.push([params.channel,...params.symbol])
   if(params.channel==='ticker')tick(120,first,'snapshot')
   if(params.channel==='trade'){
    const data=Array.from({length:20},(_,i)=>({
     symbol,price:100+i,timestamp:new Date(first-(20-i)*1000).toISOString()
    }))
    socket.send(JSON.stringify({channel:'trade',type:'snapshot',data}))
   }
  })
 })
 await page.goto(base.href,{waitUntil:'commit'})
 const room=await (await page.waitForSelector('#room')).contentFrame()
 await room.waitForSelector('body[data-room=neon][data-ready]',{state:'attached',timeout:95000})
 const find=s=>room.locator(s),click=s=>find(s).click()
 const lens=find('#marketLens[open]')
 async function pick(){
  await page.mouse.click(87,106)
  await lens.waitFor({timeout:5000})
  assert.equal(await lens.getAttribute('data-screen'),'1')
  assert.equal(await find('#lensSymbol').textContent(),'BTC')
 }
 const fields=['lensPrice','lensEMA','lensSMA','lensRSI','lensCount']
 const read=ids=>room.evaluate(ids=>ids.map(id=>document.getElementById(id).textContent),ids)
 async function expectQuote(status,last,ema,sma,rsi,count){
  const ids=['lensStatus',...fields],values=[status,price(last),price(ema),price(sma),rsi,count+' readings']
  await room.waitForFunction(({ids,values})=>ids.every((id,i)=>
   document.getElementById(id).textContent===values[i]),{ids,values},{timeout:8000})
   .catch(async()=>assert.deepEqual(await read(ids),values))
 }
 const plot=()=>find('#lensPlot').evaluate(async canvas=>{
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  return canvas.toDataURL()
 })
 await pick()
 await find('#lensStart').waitFor()
 const empty=await read(fields)
 assert.deepEqual(empty,['','—','—','—','0 readings'])
 assert.deepEqual(errors,[])
 assert(!ws)
 connect=true
 await click('#lensStart')
 // Prices 100 through 120 gain one per observation. The next trade loses
 // six, yielding Wilder RSI 100 * 13 / (13 + 6) after the initial rise.
 await expectQuote('STALE',120,116,110.5,'100.0',21)
 assert.deepEqual(subscriptions,[['ticker',symbol],['trade',symbol]])
 const before=await plot()
 tick(114,Date.now(),'update')
 await expectQuote('LIVE',114,115.6,111.15,'68.4',22)
 assert(await find('#lensPlot').isVisible())
 const updated=await plot()
 assert(before!==updated,'A new price must redraw the plot')
 for(const name of ['ema','sma']){
  const button=find('#marketLens button[data-curve="'+name+'"]')
  await button.click()
  assert.equal(await button.getAttribute('aria-pressed'),'false')
  assert(updated!==await plot(),'Hiding '+name+' must remove its curve')
  await button.click()
  assert.equal(await button.getAttribute('aria-pressed'),'true')
 }
 await find('#lensPlot').hover({position:{x:7,y:30}})
 await find('#lensTip').waitFor()
 assert.match(await find('#lensTip').textContent(),/^\$100\.00\n.*UTC$/)
 console.log('PASS one opt-in ticker, history, stale to live transition, EMA 9, SMA 20, RSI 14, chart redraw, curve toggles and cursor')

 // Reopen at a phone size, check that touch and keyboard share the same row.
 await page.setViewportSize({width:390,height:844})
 await page.emulateMedia({reducedMotion:'reduce'})
 await find('#lensClose').tap()
 await page.keyboard.press('i')
 await expectQuote('LIVE',114,115.6,111.15,'68.4',22)
 for(const [width,height] of [[390,844],[320,568],[844,390],[768,1024]]){
  await page.setViewportSize({width,height})
  await room.waitForFunction(w=>innerWidth===w&&document.querySelector('#lensPlot').clientWidth>160,width)
  assert(await find('#marketLens .lensBody').evaluate(el=>el.scrollWidth<=el.clientWidth+1))
 }
 await find('#lensPrev').tap()
 assert.equal(await lens.getAttribute('data-screen'),'100')
 await page.keyboard.press('ArrowRight')
 await expectQuote('LIVE',114,115.6,111.15,'68.4',22)
 await page.setViewportSize({width:1440,height:810})
 console.log('PASS emulated touch, reduced motion, screen 100 wraparound and keyboard return')
 await click('#lensNext')
 assert.equal(await lens.getAttribute('data-screen'),'2')
 assert.equal(await find('#lensSymbol').textContent(),'ETH')
 assert.deepEqual(await read(fields),empty)
 await click('#lensPrev')
 await expectQuote('LIVE',114,115.6,111.15,'68.4',22)
 await click('#lensToggle')
 connect=false
 await find('#lensStart').waitFor()
 assert.deepEqual(await read(fields),empty)
 await page.keyboard.press('Escape')
 await lens.waitFor({state:'detached'})
 assert(closed)
 assert.deepEqual(subscriptions,[['ticker',symbol],['trade',symbol]])
 assert.deepEqual(errors,[])
 console.log('PASS next and previous screen isolation, disconnect, cleared history and Escape')

 await pick()
 await click('#lensEdit')
 await find('#markets[open] #leftScreen[data-selected=true]').waitFor()
 assert.equal(await lens.count(),0)
 await click('#leftScreen .addTicker')
 await click('#markets .disc')
 await pick()
 await click('#lensSlots button:nth-child(2)')
 assert.equal(await find('#lensSymbol').textContent(),'AAPL')
 assert.equal(await find('iframe').count(),0)
 assert.deepEqual(errors,[])
 widgets=true
 await click('#lensStart')
 const frames=find('#lensWidgets iframe')
 await frames.nth(1).waitFor({state:'attached',timeout:5000})
 assert.equal(await frames.count(),2)
 assert(await find('#lensLink').isVisible())
 assert.match(await find('#lensLink').textContent(),/TradingView/)
 for(const frame of await frames.all()){
  assert.match(await frame.getAttribute('title'),/TradingView/)
  assert.match(decodeURIComponent(await frame.getAttribute('src')),/AAPL/)
 }
 await click('#lensSlots button:first-child')
 assert.equal(await find('#lensSymbol').textContent(),'BTC')
 assert.equal(await frames.count(),0)
 await click('#lensZoom')
 await find('body.reading').waitFor({state:'attached'})
 assert.equal(await find('#readSelect').inputValue(),'1')
 assert.equal(await lens.count(),0)
 await click('#leaveRead')
 await click('#marketButton')
 await click('#endFeeds')
 await click('#markets .disc')
 assert.equal(await find('.quoteLayer iframe').count(),0)
 assert.deepEqual(errors,[])
 console.log('PASS edit and Zoom on screen 01, split stock widget attribution and cleanup')
}finally{await browser.close()}
