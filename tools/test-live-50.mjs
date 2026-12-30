// Optional online check. Use a clean browser and public market data only.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {liveLayout} from '../neon/market-list.js'
import {launch} from './browser.mjs'

const base=process.argv[2]?new URL(process.argv[2]):pathToFileURL('dist/Horizon-Mission/index.html')
const expected=new Set(liveLayout.map(([,symbol])=>symbol+'/USD'))
assert.equal(expected.size,50)
const browser=await launch()
try{
 const page=await browser.newPage({viewport:{width:1440,height:810},serviceWorkers:'block'})
 const errors=[],sockets=[],quotes=new Set(),charts=new Set()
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
    if(message.channel==='ticker'&&item.last>0&&Date.parse(item.timestamp)>0){
     quotes.add(item.symbol)
     if(message.type==='update')updates++
    }
    if(message.channel==='trade'&&message.type==='snapshot'&&item.price>0)charts.add(item.symbol)
   }
  })
 })
 await page.goto(base.href,{waitUntil:'commit'})
 const room=await (await page.waitForSelector('#room')).contentFrame()
 await room.waitForSelector('body[data-room=neon][data-ready]',{state:'attached',timeout:95000})
 const rows=state=>room.locator('#markets [data-slot][data-state='+state+']')
 assert.equal(await rows('off').count(),50)
 assert.equal(sockets.length,0)
 consent=true
 await room.click('#connectAll')
 for(let i=0;i<180&&(charts.size<50||quotes.size<50||!updates);i++)await page.waitForTimeout(250)
 assert.deepEqual(quotes,expected)
 assert.deepEqual(charts,expected)
 assert(updates>0,'No ticker updates after the snapshots')
 await rows('quote').nth(49).waitFor({state:'attached',timeout:5000})
 assert.equal(sockets.length,1)
 console.log('PASS 50 distinct live USD pairs, 50 trade histories and subsequent updates over one Kraken socket')
 await page.waitForTimeout(900)
 await room.click('#connectAll')
 await rows('off').nth(49).waitFor({state:'attached',timeout:5000})
 for(let i=0;i<50&&!sockets[0].isClosed();i++)await page.waitForTimeout(100)
 assert(sockets[0].isClosed())
 assert(requests<=20,'Unexpected message burst')
 assert.deepEqual(errors,[])
 console.log('PASS no provider rejections in',requests,'outgoing messages')
 console.log('PASS opt-in and full disconnect without an API key')
}finally{await browser.close()}
