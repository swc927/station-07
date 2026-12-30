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
   const {channel,symbol}=params
   const timestamp=new Date(Date.now()-(channel==='trade'?500:0)).toISOString()
   socket.send(JSON.stringify({channel,type:'snapshot',data:symbol.map((symbol,i)=>channel==='ticker'?
    {symbol,last:130+i,change_pct:1.25,timestamp}:{symbol,price:125+i,timestamp})}))
  })
 })
 await page.goto(base.href,{waitUntil:'commit'})
 const room=await (await page.waitForSelector('#room')).contentFrame()
 const find=s=>room.locator(s),click=s=>find(s).click()
 await room.waitForSelector('body[data-room=neon][data-ready]',{state:'attached',timeout:95000})
 await click('#marketButton')
 await click('#mixedPreset')
 const nav='.screenNav button[data-screen]'
 assert.equal(await find(nav).count(),100)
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
 // Exercise all 200 rows. Give each group corner widgets to measure the
 // physical rack without running 100 separate browser frames at once.
 await find('#markets article').evaluateAll(panels=>panels.forEach((panel,i)=>{
  if(i===18||i===19)return
  panel.querySelector('.addTicker').click()
  if(i>=20){
   const corner=[0,1,3,16,18,19].includes(i%20)
   panel.querySelector(corner?'[data-kind=stocks]':'[data-kind=crypto]').click()
  }
 }))
 assert.equal(await find('#markets [data-slot]:not([hidden])').count(),200)
 const symbols=await find('#markets article').evaluateAll(panels=>
  panels.map(panel=>panel.querySelector('[data-slot="0"] span').textContent))
 assert(symbols.every(Boolean))
 // Keep editor order for later measurements. Opening an editor moves the layer.
 const ordered=await room.evaluateHandle(()=>[...document.querySelectorAll('#markets article .quoteLayer')])
 await click('#viewWall')
 await find('body.watching').waitFor({state:'attached'})
 assert.equal(await find('.quoteLayer iframe').count(),0)
 assert.deepEqual(errors,[])
 assert.equal(sockets.size+embeds,0)
 console.log('PASS 100 screens, independent commodity, fund, forex and crypto choices, no contact before Connect')

 consent=true
 await click('#wallConnect')
 await room.waitForFunction(()=>{
  const panels=[...document.querySelectorAll('#markets article')]
  return panels.length===100&&panels.every(p=>p.querySelector('[data-slot][data-state=public],[data-slot][data-state=quote]'))&&
   document.querySelectorAll('#markets [data-slot][data-state=quote],#markets [data-slot][data-state=public]').length===199
 },null,{timeout:50000})
 await find('#screen19 [data-slot="1"][data-state=off]').waitFor({state:'attached'})
 await find('#screen20 [data-slot="0"][data-state=public]').waitFor({state:'attached'})
 await find('#screen20 [data-slot="1"][data-state=quote]').waitFor({state:'attached'})
 const widgets=await find('#markets [data-slot][data-state=public]').count()
 assert.equal(widgets,44)
 assert.equal(sockets.size,1)
 const layers=find('body > .quoteLayer iframe:visible')
 await layers.nth(widgets-1).waitFor()
 assert.equal(await layers.count(),widgets)
 assert(embeds>=widgets)
 assert.deepEqual(errors,[])
 if(process.env.WALL_SHOT==='1')await page.screenshot({path:'dist/market-wall-fixture.jpg',quality:94})
 console.log('PASS 199 simulated feeds on 100 wall screens, one shared Kraken socket and one private row skipped')

 // All projected faces must be parallel, aligned and equally sized. The
 // actual centres of the four corner widgets define the pick grid.
 async function grid(bank,columns,rows){
  const first=bank?(bank-1)*20:0,last=first+columns*rows-1
  await room.waitForFunction(({ordered,first,last})=>{
   const a=ordered[first],b=ordered[last]
   if(a.hidden||b.hidden||!a.querySelector('iframe')||!b.querySelector('iframe'))return false
   const r=a.getBoundingClientRect(),s=b.getBoundingClientRect()
   return Math.abs(r.left+s.right-innerWidth)<2&&Math.abs(r.top+s.bottom-innerHeight)<2
    &&r.top>document.querySelector('.wallBar').getBoundingClientRect().bottom
    &&s.bottom<document.querySelector('.wallBar:last-child').getBoundingClientRect().top
  },{ordered,first,last},{timeout:7500})
  const rects=await room.evaluate(ordered=>ordered.map(el=>{
   if(el.hidden||!el.querySelector('iframe'))return null
   const {x,y,width,height}=el.getBoundingClientRect()
   return {x:x+width/2,y:y+height/2,width,height}
  }),ordered)
  const a=rects[first],b=rects[last]
  const dx=(b.x-a.x)/(columns-1),dy=(b.y-a.y)/(rows-1)
  assert(dx>a.width&&dy>a.height)
  assert(a.x>=a.width/2&&a.y>=a.height/2)
  const points=[]
  for(let row=0;row<rows;row++)for(let col=0;col<columns;col++){
   const i=bank?first+row*columns+col:columns===5?col*20+row:Math.floor(col/2)*20+row*2+col%2
   const x=a.x+dx*col,y=a.y+dy*row,r=rects[i]
   if(r){
    assert(Math.abs(r.width-a.width)<1&&Math.abs(r.height-a.height)<1,'Oblique screen '+(i+1))
    assert(Math.abs(r.x-x)<1&&Math.abs(r.y-y)<1,'Misaligned screen '+(i+1))
   }
   points.push({x,y,n:i+1})
  }
  return points
 }
 async function pick({x,y,n},bank=0,closeOnly=false){
  await page.mouse.click(x,y)
  const lens=find('#marketLens[open]')
  await lens.waitFor({timeout:4000}).catch(()=>assert.fail('Missed wall screen '+n))
  assert.equal(await lens.getAttribute('data-screen'),String(n))
  assert.equal((await lens.locator('#lensSymbol').textContent()).trim(),symbols[n-1])
  if(closeOnly){
   await click('#lensClose')
  }else{
   if(n===1||n===100)await click('#lensEdit')
   else await find('#lensEdit').evaluate(button=>button.click())
   await find('#markets[open]').waitFor({timeout:4000})
   assert.equal(await find('.screenNav [aria-pressed=true]').getAttribute('data-screen'),String(n))
   await click('#markets .disc')
  }
  assert.equal(await find('#marketLens[open],#markets[open]').count(),0)
  assert.equal(await find('body.watching .wallBank [aria-pressed=true]').getAttribute('data-bank'),String(bank))
 }
 const all=await grid(0,10,10)
 for(const point of all)await pick(point)
 console.log('PASS all 100 wall picks open the matching hologram, first split ticker and editor')

 // A focused group must fit between the toolbars in both orientations.
 for(const [width,height] of [[390,844],[844,390],[1440,900]]){
  await page.setViewportSize({width,height})
  await room.waitForFunction(w=>innerWidth===w,width)
  await click('[data-bank="0"]')
  if(width<height){
   const portrait=await grid(0,5,20)
   await pick(portrait[99])
  }
  for(let bank=1;bank<=5;bank++){
   await click('[data-bank="'+bank+'"]')
   const group=await grid(bank,width>height?4:2,width>height?5:10)
   if(bank===1||bank===5)await pick(group[bank===1?0:19],bank)
   if(bank===5)await pick(group[19],bank,true)
  }
 }
 await ordered.dispose()
 console.log('PASS every 20-screen group fits on desktop, portrait and landscape')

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
