// Exercise the real room with deterministic provider replies. Never contact a price service.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {launch} from './browser.mjs'

const base=process.argv[2]?new URL(process.argv[2]):pathToFileURL('dist/Horizon-Mission/index.html')
const browser=await launch()
try{
 const page=await browser.newPage({viewport:{width:1440,height:850}})
 const embeds=[]
 const fixture='picker-test-only',stocks=[],pairs=new Map(),errors=[]
 page.on('pageerror',e=>errors.push(e.name))
 await page.route(/^https?:/,route=>{
  const request=route.request(),url=new URL(request.url())
  assert(!url.href.includes(fixture))
  if(url.origin===base.origin)return route.continue()
  if(url.origin==='https://www.tradingview-widget.com'){
   assert(!request.headers().authorization)
   embeds.push(url.pathname)
   return route.fulfill({contentType:'text/html',body:'<p>Widget fixture</p>'})
  }
  assert.equal(url.origin+url.pathname,'https://api.twelvedata.com/quote')
  assert.equal(request.headers().authorization,'apikey '+fixture)
  const symbol=url.searchParams.get('symbol')
  stocks.push(symbol)
  return route.fulfill({json:{symbol,currency:'USD',close:symbol==='NVDA'?193:248,
   last_quote_at:Math.floor(Date.now()/1000),is_market_open:true,percent_change:1.2}})
 })
 const trade=(symbol,last,ms=Date.now())=>pairs.get(symbol).send(JSON.stringify({
  channel:'ticker',data:[{symbol,last,change_pct:-0.5,timestamp:new Date(ms).toISOString()}]
 }))
 let streams=0,kraken=0
 await page.routeWebSocket(/.*/,socket=>{
  if(socket.url()==='wss://socket.massive.com/stocks'){
   streams++
   const reply=event=>socket.send(JSON.stringify([event]))
   socket.onMessage(data=>{
    const {action,params}=JSON.parse(data)
    if(action==='auth'){
     assert.equal(params,fixture)
     reply({ev:'status',status:'auth_success'})
    }else if(action==='subscribe'){
     assert.match(params,/^T\.(AAPL|IBM)$/)
     reply({ev:'T',sym:params.slice(2),t:Date.now(),p:175})
    }
   })
   socket.onClose(()=>streams--)
   reply({ev:'status',status:'connected'})
   return
  }
  assert.equal(socket.url(),'wss://ws.kraken.com/v2')
  kraken++
  socket.onClose(()=>{
   kraken--
   for(const [pair,ws] of pairs)if(ws===socket)pairs.delete(pair)
  })
  socket.onMessage(message=>{
   const {method,params}=JSON.parse(message)
   if(params.channel!=='ticker')return
   for(const pair of params.symbol){
    if(method==='unsubscribe'){pairs.delete(pair);continue}
    assert.equal(method,'subscribe')
    pairs.set(pair,socket)
    trade(pair,pair==='BTC/USD'?63500:2830,Date.now()-10000)
   }
  })
 })
 await page.goto(base.href,{waitUntil:'commit'})
 const room=await (await page.waitForSelector('#room')).contentFrame()
 await room.waitForSelector('body[data-ready]',{state:'attached',timeout:95000})
 await room.click('#marketButton')
 await room.click('#mixedPreset')
 const left=room.locator('#leftScreen'),right=room.locator('#rightScreen')
 const click=(screen,selector)=>screen.locator(selector).click()
 const pick=async(screen,kind,symbol)=>{
  await click(screen,'button[data-kind='+kind+']')
  await screen.locator('select.symbol').selectOption(symbol)
  await screen.locator('output[data-state=off]').waitFor()
 }
 const quote=async(screen,symbol)=>{
  const output=screen.locator('output[data-state=quote]')
  await output.waitFor({timeout:8000})
  assert.match(await output.textContent(),new RegExp(symbol+'.*UTC'))
 }
 const connect=async(screen,symbol)=>{
  await click(screen,'.connect')
  await quote(screen,symbol)
 }
 await pick(left,'stocks','NVDA')
 await pick(right,'stocks','TSLA')
 assert.equal(stocks.length+pairs.size,0)
 assert.equal(embeds.length,0)
 const iframe=screen=>screen.locator('.quoteLayer iframe')
 const ticker=async frame=>JSON.parse(decodeURIComponent(new URL(await frame.getAttribute('src')).hash.slice(1))).symbol
 for(const panel of [left,right]){
  assert.equal(await panel.locator('.provider').inputValue(),'public')
  assert(await panel.locator('.key').isHidden())
  await click(panel,'.connect')
  await panel.locator('output[data-state=public]').waitFor()
  await iframe(panel).waitFor()
  assert.match(await panel.locator('output').innerText(),/Delayed/)
 }
 assert.equal(await ticker(iframe(left)),'NASDAQ:NVDA')
 assert.equal(await ticker(iframe(right)),'NASDAQ:TSLA')
 await click(right,'.addTicker')
 await pick(right,'stocks','custom')
 await right.locator('.custom').fill('nyse:ibm')
 await click(right,'.connect')
 assert.equal(await iframe(right).count(),2)
 assert.equal(await ticker(iframe(right).nth(1)),'NYSE:IBM')
 assert.match(await iframe(right).first().getAttribute('src'),/single-quote/)
 await room.click('#markets .disc')
 await room.waitForSelector('body > .quoteLayer:not([hidden]) iframe')
 assert.equal(await room.locator('body > .quoteLayer iframe').count(),3)
 await room.click('#windowView')
 await room.waitForSelector('body > .quoteLayer[hidden] iframe',{state:'attached'})
 await room.click('#windowView')
 await room.click('#marketButton')
 await iframe(left).waitFor()
 await click(right,'.removeTicker')
 assert.match(await iframe(right).getAttribute('src'),/mini-symbol-overview/)
 await left.locator('.provider').selectOption('twelve')
 assert.equal(await iframe(left).count(),0)
 await room.click('#endFeeds')
 assert.equal(await room.locator('iframe').count(),0)
 assert(embeds.length>=2)
 console.log('PASS public stock widgets, no keys, custom exchange, room placement, Look out and teardown')
 await left.locator('input.key').fill(fixture)
 await connect(left,'NVDA')
 assert.equal(await left.locator('input.key').inputValue(),'')
 // A key in use by Twelve Data must never follow the visitor to a different provider.
 await right.locator('select.provider').selectOption('massive')
 await click(right,'.connect')
 assert(await right.locator('input.key').evaluate(el=>el===document.activeElement&&!el.value))
 await right.locator('select.provider').selectOption('twelve')
 await connect(right,'TSLA')
 assert.deepEqual(stocks,['NVDA','TSLA'])
 console.log('PASS independent stock symbols, explicit connection and shared session header')

 for(const [screen,symbol] of [[left,'ETH'],[right,'BTC']]){
  await click(screen,'.addTicker')
  await pick(screen,'crypto',symbol)
  await connect(screen,symbol)
 }
 assert.deepEqual([...pairs.keys()],['ETH/USD','BTC/USD'])
 assert.equal(kraken,1)
 await click(left,'[data-slot="0"]')
 await click(right,'[data-slot="0"]')
 await quote(left,'NVDA')
 await quote(right,'TSLA')
 // A background trade should repaint exactly one monitor, even while editing another ticker.
 const pixels=screen=>screen.locator('canvas').evaluate(c=>c.toDataURL())
 const beforeLeft=await pixels(left),beforeRight=await pixels(right)
 trade('ETH/USD',2841)
 await room.waitForFunction(old=>document.querySelector('#leftScreen canvas').toDataURL()!==old,beforeLeft,{timeout:5000})
 assert(await pixels(right)===beforeRight)
 await left.locator('select.symbol').selectOption('AAPL')
 await left.locator('output[data-state=off]').waitFor()
 assert.equal(stocks.length,2)
 await quote(right,'TSLA')
 await connect(left,'AAPL')
 await click(left,'[data-slot="1"]')
 await quote(left,'ETH')
 assert.match(await left.locator('output').textContent(),/2,?841/)
 await click(left,'.removeTicker')
 await quote(left,'AAPL')
 await click(right,'[data-slot="1"]')
 await quote(right,'BTC')
 // Selective removals share a short unsubscribe window. Wait for the wire event.
 for(let i=0;i<40&&pairs.has('ETH/USD');i++)await page.waitForTimeout(50)
 assert.deepEqual([...pairs.keys()],['BTC/USD'])
 console.log('PASS two mixed screens, hidden editor updates, symbol changes and isolated removal')

 await room.click('#endFeeds')
 await room.waitForSelector('#endFeeds[hidden]',{state:'attached'})
 assert.equal(await room.locator('#markets output[data-state=off]').count(),100)
 for(let i=0;i<40&&kraken;i++)await page.waitForTimeout(50)
 assert.equal(pairs.size+kraken,0)
 await click(left,'.connect')
 assert(await left.locator('input.key').evaluate(el=>el===document.activeElement&&!el.value))
 assert.deepEqual(stocks,['NVDA','TSLA','AAPL'])
 assert(!await room.evaluate(value=>[localStorage,sessionStorage].some(store=>JSON.stringify(store).includes(value)),fixture))
 console.log('PASS disconnect releases shared socket and requires a fresh stock key')

 await left.locator('select.provider').selectOption('massive')
 await left.locator('.key').fill(fixture)
 await connect(left,'AAPL')
 await pick(right,'stocks','custom')
 await right.locator('select.provider').selectOption('massive')
 await right.locator('input.custom').fill('ibm')
 await connect(right,'IBM')
 assert.equal(streams,1)
 assert.equal(await right.locator('[data-slot="1"]').getAttribute('data-mode'),'LIVE')
 await click(left,'.connect')
 await quote(right,'IBM')
 await room.click('#endFeeds')
 await room.waitForSelector('#endFeeds[hidden]',{state:'attached'})
 assert.equal(streams,0)
 assert.deepEqual(errors,[])
 console.log('PASS two live stock subscriptions on a single mock Massive connection')
}finally{await browser.close()}
