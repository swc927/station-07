// Test the actual room. Only the player's own origin is allowed on the network.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {launch} from './browser.mjs'

const base=process.argv[2]?new URL(process.argv[2]):pathToFileURL('dist/Horizon-Mission/index.html')
const browser=await launch()
try{
 const page=await browser.newPage({viewport:{width:1440,height:900},serviceWorkers:'block'})
 const errors=[],sockets=new Set()
 let consent=false,embeds=0
 page.on('pageerror',e=>errors.push(e.name))
 await page.route(/^https?:/,route=>{
  const request=route.request(),url=new URL(request.url())
  if(url.origin===base.origin)return route.continue()
  if(!consent||url.origin!=='https://www.tradingview-widget.com'||!url.pathname.startsWith('/embed-widget/')||request.headers().authorization){
   errors.push('Unexpected HTTP request')
   return route.abort()
  }
  embeds++
  return route.fulfill({contentType:'text/html',body:'<body style="background:#12263d;color:white">Widget fixture</body>'})
 })
 await page.routeWebSocket(/.*/,socket=>{
  if(!consent||socket.url()!=='wss://ws.kraken.com/v2'){
   errors.push('Unexpected socket')
   return socket.close()
  }
  sockets.add(socket)
  const heartbeat=setInterval(()=>socket.send('{"channel":"heartbeat"}'),3000)
  heartbeat.unref()
  socket.onClose(()=>{clearInterval(heartbeat);sockets.delete(socket)})
  socket.onMessage(message=>{
   const {method,params}=JSON.parse(message)
   if(method!=='subscribe')return
   for(const symbol of params.symbol)socket.send(JSON.stringify({
    channel:'ticker',data:[{symbol,last:130,change_pct:1.25,timestamp:new Date().toISOString()}]
   }))
  })
 })
 await page.goto(base.href,{waitUntil:'commit'})
 const room=await (await page.waitForSelector('#room')).contentFrame()
 const find=s=>room.locator(s),click=s=>find(s).click()
 await room.waitForSelector('body[data-room=neon][data-ready]',{state:'attached',timeout:95000})
 await click('#marketButton')
 const nav='.screenNav button[data-screen]'
 assert.equal(await find(nav).count(),20)
 const selectScreen=n=>click(nav+'[data-screen="'+n+'"]')
 const choose=async(n,kind)=>{
  await selectScreen(n)
  const panel=find('#screen'+n)
  await panel.locator('.moreMarkets').selectOption(kind)
  assert(await panel.locator('.key').isHidden())
  const symbol=await panel.locator('.symbol').inputValue()
  assert(symbol&&symbol!=='custom')
  return symbol
 }
 await choose(18,'commodities')
 await choose(19,'funds')
 // This additional row must stay disconnected during a public connection.
 await click('#screen19 .addTicker')
 await click('#screen19 [data-kind=stocks]')
 await find('#screen19 .provider').selectOption('massive')
 const pair=await choose(20,'forex')
 await click('#screen20 .addTicker')
 await click('#screen20 [data-kind=crypto]')
 await find('#screen20 .symbol').selectOption('ETH')
 await click('#screen20 [data-slot="0"]')
 assert.equal(await find('#screen20 .symbol').inputValue(),pair)
 await click('#viewWall')
 await find('body.watching').waitFor({state:'attached'})
 assert.equal(await find('.quoteLayer iframe').count(),0)
 assert.deepEqual(errors,[])
 assert.equal(sockets.size+embeds,0)
 console.log('PASS 20 screens, independent commodity, fund, forex and crypto choices, no contact before Connect')

 consent=true
 await click('#wallConnect')
 await room.waitForFunction(()=>{
  const panels=[...document.querySelectorAll('#markets article')]
  return panels.length===20&&panels.every(p=>p.querySelector('[data-slot][data-state=public],[data-slot][data-state=quote]'))&&
   document.querySelectorAll('#markets [data-slot][data-state=quote],#markets [data-slot][data-state=public]').length===21
 },null,{timeout:35000})
 await find('#screen19 [data-slot="1"][data-state=off]').waitFor({state:'attached'})
 await find('#screen20 [data-slot="0"][data-state=public]').waitFor({state:'attached'})
 await find('#screen20 [data-slot="1"][data-state=quote]').waitFor({state:'attached'})
 const widgets=await find('#markets [data-slot][data-state=public]').count()
 assert(widgets>0&&sockets.size>0)
 const layers=find('body > .quoteLayer iframe:visible')
 await layers.nth(widgets-1).waitFor()
 assert.equal(await layers.count(),widgets)
 assert(embeds>=widgets)
 assert.deepEqual(errors,[])
 if(process.env.WALL_SHOT==='1')await page.screenshot({path:'dist/market-wall-fixture.jpg',quality:94})
 console.log('PASS public rows across all 20 screens including split ticker, private row skipped')

 // The projected widget should line up with a clickable mesh on the wall.
 const target=await layers.evaluateAll(frames=>frames.map(frame=>{
  const r=frame.getBoundingClientRect()
  const x=r.left+r.width/2,y=r.top+r.height/2
  return {x,y,title:frame.title,distance:Math.hypot(x-innerWidth/2,y-innerHeight/2)}
 }).sort((a,b)=>a.distance-b.distance)[0])
 await page.mouse.click(target.x,target.y)
 const selected=find('#markets[open] article[data-selected=true] iframe')
 await selected.first().waitFor()
 assert((await selected.evaluateAll(frames=>frames.map(f=>f.title))).includes(target.title))
 await click('#markets .disc')
 await layers.nth(widgets-1).waitFor()
 console.log('PASS wall pick opens the corresponding screen editor')

 await click('#wallDisconnect')
 await room.waitForFunction(()=>!document.querySelector('.quoteLayer iframe,#markets [data-slot][data-state=quote],#markets [data-slot][data-state=public]'))
 await click('#leaveWall')
 await find('body.watching').waitFor({state:'detached'})
 await find('#marketButton').waitFor()
 assert.equal(sockets.size,0)
 consent=false
 await page.keyboard.press('j')
 await find('body.watching').waitFor({state:'attached'})
 await page.keyboard.press('j')
 await find('body.watching').waitFor({state:'detached'})
 await click('#marketButton')
 await selectScreen(20)
 await click('#screen20 [data-slot="0"]')
 assert.equal(await find('#screen20 .symbol').inputValue(),pair)
 await click('#screen20 [data-slot="1"]')
 assert.equal(await find('#screen20 .symbol').inputValue(),'ETH')
 await click('#markets .disc')
 assert.deepEqual(errors,[])
 console.log('PASS disconnect, wall shortcut, return and retained selections without reconnection')
}finally{await browser.close()}
