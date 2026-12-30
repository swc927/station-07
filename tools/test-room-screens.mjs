// Exercise the walkable room before opening the separate full-wall camera.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {launch} from './browser.mjs'

const player=process.argv[2]||'dist/Horizon-Mission/index.html'
const base=/^https?:\/\//.test(player)?new URL(player):pathToFileURL(player)
const browser=await launch()
try{
 const page=await browser.newPage({viewport:{width:1440,height:810},serviceWorkers:'block'})
 const errors=[]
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
  return route.fulfill({contentType:'text/html',body:'<body>Simulated widget</body>'})
 })
 await page.routeWebSocket(/.*/,socket=>{
  errors.push('Unexpected socket')
  return socket.close()
 })
 await page.goto(base.href,{waitUntil:'commit'})
 const room=await (await page.waitForSelector('#room')).contentFrame()
 const find=s=>room.locator(s),click=s=>find(s).click(),close=()=>click('#markets .disc')
 await room.waitForSelector('body[data-room=neon][data-ready]',{state:'attached',timeout:95000})
 await click('#marketButton')
 const panels=find('#markets article')
 const symbols=await panels.evaluateAll(nodes=>nodes.map(p=>p.querySelector('.symbol').value))
 assert.equal(symbols.length,50)
 assert.equal(new Set(symbols).size,50,'Every screen needs a different default ticker')
 assert(symbols.every(s=>s&&s!=='custom'))
 // Give every face a unique fixture ticker to measure its projection.
 // Use the real controls, with no network calls and no hooks in the player.
 const fixtures=await panels.evaluateAll(nodes=>nodes.map((panel,i)=>{
  panel.querySelector('[data-kind=stocks]').click()
  const select=panel.querySelector('.symbol'),custom=panel.querySelector('.custom')
  select.value='custom'
  select.dispatchEvent(new Event('change'))
  custom.value='QA'+String.fromCharCode(65+Math.floor(i/26),65+i%26)
  custom.dispatchEvent(new Event('input'))
  return custom.value
 }))
 await close()
 assert.deepEqual(errors,[])
 assert.equal(embeds,0)
 consent=true
 await click('#connectAll')
 const layers=find('body > .quoteLayer:visible:has(iframe)')
 async function inRoom(){
  await find('#marketButton').waitFor()
  await layers.nth(49).waitFor()
  assert.equal(await layers.count(),50)
  assert.equal(await find('body.reading,body.watching,body.observing,#markets[open]').count(),0)
 }
 await inRoom()
 for(let i=0;embeds<50&&i<30;i++)await page.waitForTimeout(100)
 assert.equal(embeds,50)
 console.log('PASS 50 distinct defaults and one-click Connect all in the walkable room')

 const targets=await layers.evaluateAll(nodes=>nodes.map(node=>{
  const r=node.getBoundingClientRect(),frame=node.querySelector('iframe')
  const {symbol}=JSON.parse(decodeURIComponent(new URL(frame.src).hash.slice(1)))
  return {x:r.x+r.width/2,y:r.y+r.height/2,symbol:symbol.split(':').pop(),title:frame.title}
 }))
 assert.deepEqual(new Set(targets.map(t=>t.symbol)),new Set(fixtures))
 for(const {x,y,symbol} of targets){
  const expected=String(fixtures.indexOf(symbol)+1)
  assert(x>0&&x<1440&&y>0&&y<810,'Offscreen centre for '+symbol)
  await page.mouse.click(x,y)
  await find('#markets[open]').waitFor({timeout:4000}).catch(()=>assert.fail('Missed screen '+expected+' ('+symbol+')'))
  assert.equal(await find('.screenNav [aria-pressed=true]').getAttribute('data-screen'),expected)
  assert.equal(await find('#markets article[data-selected=true] .custom').inputValue(),symbol)
  await close()
  await inRoom()
 }
 console.log('PASS all 50 3D screen centres open their matching editor and ticker')

 // Measure the actual projected widget for the chosen instrument. Changing
 // the selector alone cannot pass if the camera still faces another screen.
 const selector=find('#readSelect')
 async function checkZoom(n){
  const title=targets.find(target=>target.symbol===fixtures[n-1]).title
  const {width}=page.viewportSize()
  await room.waitForFunction(({title,width,n})=>{
   if(innerWidth!==width||!document.body.classList.contains('reading')||
      document.querySelector('body.watching,body.observing,#markets[open]')||
      Number(document.getElementById('readSelect').value)!==n)return false
   const layer=document.querySelector('body > .quoteLayer:not([hidden]):has(iframe[title="'+title+'"])')
   if(!layer)return false
   const r=layer.getBoundingClientRect()
   return r.width>=innerWidth*(width===1440 ? .6 : .5)&&r.left>=0&&r.right<=innerWidth&&
    r.top>=0&&r.bottom<=innerHeight&&Math.abs(r.left+r.width/2-innerWidth/2)<innerWidth*.05&&
    Math.abs(r.top+r.height/2-innerHeight/2)<innerHeight*.12
  },{title,width,n},{timeout:5000}).catch(()=>assert.fail('Zoom missed screen '+n+' ('+title+') at width '+width))
 }
 await click('#zoomScreen')
 await selector.waitFor()
 for(let n=1;n<=symbols.length;n++){
  await selector.selectOption(String(n))
  await checkZoom(n)
 }
 await find('#world').focus()
 await page.keyboard.press('ArrowLeft')
 await checkZoom(49)
 await page.keyboard.press('ArrowRight')
 await checkZoom(50)
 await click('#readEdit')
 assert.equal(await find('#markets[open] article[data-selected=true] .custom').inputValue(),fixtures[49])
 await click('.screenNav [data-screen="2"]')
 await click('#zoomSelected')
 await checkZoom(2)
 await page.keyboard.press('Escape')
 await inRoom()
 for(const [width,height] of [[390,844],[844,390]]){
  await page.setViewportSize({width,height})
  await click('#zoomScreen')
  await selector.selectOption('1')
  await checkZoom(1)
  await click('#leaveRead')
  await inRoom()
 }
 await page.setViewportSize({width:1440,height:810})
 await inRoom()
 await room.waitForFunction(({title,x})=>{
  const face=document.querySelector('body > .quoteLayer:not([hidden]):has(iframe[title="'+title+'"])')
  const r=face?.getBoundingClientRect()
  return r&&Math.abs(r.left+r.width/2-x)<1
 },targets[0],{timeout:5000})
 console.log('PASS 50 centred zoom views, arrows, editor, Escape and mobile return')

 // Movement must work with widgets still loaded. Confirm that the projected
 // screens move in the opposite direction and return with the home camera.
 const start=await layers.first().evaluate(node=>node.getBoundingClientRect().left)
 await page.keyboard.down('d')
 try{
  await room.waitForFunction(x=>{
   const layer=document.querySelector('body > .quoteLayer:not([hidden])')
   return layer&&layer.getBoundingClientRect().left<x-24
  },start,{timeout:5000})
 }finally{await page.keyboard.up('d')}
 await page.keyboard.press('Home')
 await inRoom()
 for(const [width,height] of [[390,844],[844,390],[1440,810]]){
  await page.setViewportSize({width,height})
  await room.waitForFunction(w=>{
   const panels=[...document.querySelectorAll('body > .quoteLayer:not([hidden])')]
   return innerWidth===w&&panels.length===50&&panels.every(el=>{
    const r=el.getBoundingClientRect()
    return r.width>0&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight
   })
  },width,{timeout:5000})
 }
 console.log('PASS walking, Home and 50 screens in portrait and landscape')
 for(const hidden of [true,false]){
  await click('#marketButton')
  await click('#showPanels')
  await close()
  if(hidden)await layers.first().waitFor({state:'hidden'})
  else await inRoom()
 }
 await page.keyboard.press('g')
 await find('body.observing').waitFor({state:'attached'})
 await layers.first().waitFor({state:'hidden'})
 await page.keyboard.press('g')
 await inRoom()
 await page.keyboard.press('j')
 await find('body.watching').waitFor({state:'attached'})
 await page.keyboard.press('j')
 await inRoom()
 await click('#marketButton')
 if(await room.evaluate(()=>!!document.body.moveBefore))assert.equal(embeds,50,'Widgets reloaded')
 // Reconnect one disconnected row through the original editor action.
 await click('.screenNav [data-screen="1"]')
 await click('#leftScreen .connect')
 assert.equal(await find('#markets [data-slot][data-state=public]').count(),49)
 await click('#roomConnect')
 await inRoom()
 assert.equal(await find('#markets [data-slot][data-state=public]').count(),50)
 await click('#marketButton')
 await click('#endFeeds')
 consent=false
 await close()
 assert.equal(await find('.quoteLayer iframe').count(),0)
 assert.equal(await find('#markets [data-slot][data-state=off]').count(),50)
 assert.deepEqual(errors,[])
 console.log('PASS room screen toggle, Look out, wall round trip, editor reconnect and disconnect')
}finally{await browser.close()}
