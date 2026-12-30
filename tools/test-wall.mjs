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
   if(method!=='subscribe'||params.channel!=='ticker')return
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
 await click('#mixedPreset')
 const nav='.screenNav button[data-screen]'
 assert.equal(await find(nav).count(),50)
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
 // Give every screen one projected widget to measure, even on crypto screens.
 for(let n=1;n<=50;n++){
  if(n===19||n===20)continue
  await selectScreen(n)
  await click('#markets article[data-selected=true] .addTicker')
 }
 assert.equal(await find('#markets [data-slot]:not([hidden])').count(),100)
 // Keep editor order for later measurements. Opening an editor moves the layer.
 const ordered=await room.evaluateHandle(()=>[...document.querySelectorAll('#markets article .quoteLayer')])
 await click('#viewWall')
 await find('body.watching').waitFor({state:'attached'})
 assert.equal(await find('.quoteLayer iframe').count(),0)
 assert.deepEqual(errors,[])
 assert.equal(sockets.size+embeds,0)
 console.log('PASS 50 screens, independent commodity, fund, forex and crypto choices, no contact before Connect')

 consent=true
 await click('#wallConnect')
 await room.waitForFunction(()=>{
  const panels=[...document.querySelectorAll('#markets article')]
  return panels.length===50&&panels.every(p=>p.querySelector('[data-slot][data-state=public],[data-slot][data-state=quote]'))&&
   document.querySelectorAll('#markets [data-slot][data-state=quote],#markets [data-slot][data-state=public]').length===99
 },null,{timeout:50000})
 await find('#screen19 [data-slot="1"][data-state=off]').waitFor({state:'attached'})
 await find('#screen20 [data-slot="0"][data-state=public]').waitFor({state:'attached'})
 await find('#screen20 [data-slot="1"][data-state=quote]').waitFor({state:'attached'})
 const widgets=await find('#markets [data-slot][data-state=public]').count()
 assert.equal(widgets,50)
 assert.equal(sockets.size,1)
 const layers=find('body > .quoteLayer iframe:visible')
 await layers.nth(widgets-1).waitFor()
 assert.equal(await layers.count(),widgets)
 assert(embeds>=widgets)
 assert.deepEqual(errors,[])
 if(process.env.WALL_SHOT==='1')await page.screenshot({path:'dist/market-wall-fixture.jpg',quality:94})
 console.log('PASS 99 simulated feeds on 50 wall screens, one shared Kraken socket and one private row skipped')

 // Every column contains five faces. Check the actual meshes using the
 // projected widget geometry, including the two outermost columns.
 const panes=find('body > .quoteLayer:visible:has(iframe)')
 const points=await panes.evaluateAll(nodes=>nodes.map(node=>{
  const r=node.getBoundingClientRect()
  return {x:r.left+r.width/2,y:r.top+r.height/2,title:node.querySelector('iframe').title}
 }).sort((a,b)=>a.x-b.x))
 assert.equal(points.length,50)
 for(let col=0;col<10;col++){
  const column=points.slice(col*5,col*5+5).sort((a,b)=>a.y-b.y)
  for(const [row,{x,y,title}] of column.entries()){
   const n=Math.floor(col/2)*10+row*2+col%2+1
   await page.mouse.click(x,y)
   await find('#markets[open]').waitFor({timeout:4000}).catch(()=>assert.fail('Missed wall screen '+n))
   assert.equal(await find('.screenNav [aria-pressed=true]').getAttribute('data-screen'),String(n))
   const frame=find('#markets article[data-selected=true] iframe')
   await frame.waitFor()
   assert.equal(await frame.getAttribute('title'),title)
   await click('#markets .disc')
   await panes.nth(49).waitFor()
  }
 }
 console.log('PASS all 50 wall centres open the matching screen and ticker')

 // A focused group must centre its ten screens in portrait as well as landscape.
 for(const [width,height] of [[390,844],[844,390],[1440,900]]){
  await page.setViewportSize({width,height})
  for(let bank=1;bank<=5;bank++){
   await click('[data-bank="'+bank+'"]')
   await room.waitForFunction(({bank,width,ordered})=>{
    const group=ordered.slice((bank-1)*10,bank*10)
    if(innerWidth!==width||group.length!==10||group.some(layer=>layer.hidden))return false
    const rects=group.map(layer=>layer.getBoundingClientRect())
    return rects.every(r=>r.width>0&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight)&&
     Math.abs(rects[0].left+rects[1].right-innerWidth)<2
   },{bank,width,ordered},{timeout:4000})
  }
 }
 await ordered.dispose()
 console.log('PASS every ten-screen group fits on desktop, portrait and landscape')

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
