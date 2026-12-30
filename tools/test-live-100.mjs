// Optional online check. Use a clean browser and public market data only.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {liveLayout} from '../neon/market-list.js'
import {launch} from './browser.mjs'

const player=process.argv[2]||'dist/Horizon-Mission/index.html'
const base=/^(https?|file):/i.test(player)?new URL(player):pathToFileURL(player)
const expected=new Set(liveLayout.map(([,symbol])=>symbol+'/USD'))
assert.equal(expected.size,100)
const browser=await launch()
try{
 const page=await browser.newPage({viewport:{width:1440,height:810},serviceWorkers:'block'})
 const errors=[],sockets=[],quotes=new Set(),charts=new Set(),firstTimes=new Map()
 let updates=0,requests=0,consent=false
 page.on('pageerror',e=>errors.push(e.name))
 page.on('request',r=>{
  if(/^https?:/.test(r.url())&&new URL(r.url()).origin!==base.origin)errors.push('unexpected HTTP origin')
 })
 page.on('websocket',ws=>{
  if(!consent||ws.url()!=='wss://ws.kraken.com/v2')errors.push('unexpected socket')
  sockets.push(ws)
  ws.on('framesent',()=>requests++)
  ws.on('framereceived',frame=>{
   const message=JSON.parse(frame.payload)
   if(message.success===false)errors.push('Provider rejected '+message.method)
   if(!Array.isArray(message.data))return
   for(const item of message.data){
    if(message.channel==='ticker'&&item.last>0&&Date.parse(item.timestamp)>0&&Number.isFinite(item.change_pct)){
     if(message.type==='update'&&quotes.has(item.symbol))updates++
     quotes.add(item.symbol)
    }
    if(message.channel==='trade'&&message.type==='snapshot'&&item.price>0&&Date.parse(item.timestamp)>0){
     // A line needs more than one distinct timestamp.
     const time=Date.parse(item.timestamp)
     if(!firstTimes.has(item.symbol))firstTimes.set(item.symbol,time)
     else if(firstTimes.get(item.symbol)!==time)charts.add(item.symbol)
    }
   }
  })
 })
 await page.goto(base.href,{waitUntil:'commit'})
 const room=await (await page.waitForSelector('#room')).contentFrame()
 await room.waitForSelector('body[data-room=neon][data-ready]',{state:'attached',timeout:95000})
 const rows=state=>room.locator('#markets [data-slot][data-state='+state+']')
 const selections=await room.locator('#markets article .symbol').evaluateAll(nodes=>nodes.map(n=>n.value+'/USD'))
 assert.deepEqual(selections,[...expected])
 assert.equal(await rows('off').count(),100)
 assert.equal(sockets.length,0)
 consent=true
 await room.click('#connectAll')
 for(let i=0;i<180&&(charts.size<100||quotes.size<100||!updates);i++)await page.waitForTimeout(250)
 assert.deepEqual(quotes,expected)
 assert.deepEqual(charts,expected)
 assert(updates>0,'No ticker updates after the snapshots')
 await rows('quote').nth(99).waitFor({state:'attached',timeout:5000})
 assert.equal(sockets.length,1)
 console.log('PASS 100 distinct live USD pairs, 100 trade histories and subsequent updates over one Kraken socket')
 // Direct navigation leaves the 100 assignments, subscriptions and wall in place.
 await page.mouse.click(87,106)
 await room.waitForSelector('#marketLens[open][data-screen="1"]')
 const lens=await room.evaluate(async()=>{
  const $=id=>document.getElementById(id),rows=[]
  for(let n=0;n<100;n++){
   const text=id=>$(id).textContent
   rows.push({screen:Number($('marketLens').dataset.screen),symbol:text('lensSymbol'),
    status:text('lensStatus'),priced:text('lensPrice').startsWith('$'),
    readings:parseInt(text('lensCount')),ready:text('lensSMA').startsWith('$')})
   $('lensNext').click()
   if(n%10===9)await new Promise(done=>requestAnimationFrame(done))
  }
  return rows
 })
 for(const [i,row] of lens.entries()){
  assert.equal(row.screen,i+1)
  assert.equal(row.symbol,liveLayout[i][1])
  assert(['LIVE','STALE'].includes(row.status)&&row.priced&&row.readings>=2,'Missing chart on screen '+row.screen)
  assert.equal(row.ready,row.readings>=20)
 }
 console.log('PASS 100 holograms with matching charts,',lens.filter(q=>q.status==='LIVE').length,
  'fresh and',lens.filter(q=>q.ready).length,'with at least 20 readings')
 assert.equal(sockets.length,1)
 await room.click('#lensClose')
 await room.click('#connectAll')
 await rows('off').nth(99).waitFor({state:'attached',timeout:5000})
 for(let i=0;i<50&&!sockets[0].isClosed();i++)await page.waitForTimeout(100)
 assert(sockets[0].isClosed())
 assert(requests<=20,'Unexpected message burst')
 assert.deepEqual(errors,[])
 console.log('PASS no provider rejections in',requests,'outgoing messages')
 console.log('PASS opt-in and full disconnect without an API key')
}finally{await browser.close()}
