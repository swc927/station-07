// Native touch at both edges of the market wall, before any connection.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {launch} from './browser.mjs'

const input=process.argv[2]||'dist/Horizon-Mission/index.html'
const base=/^https?:/.test(input)?new URL(input):pathToFileURL(input)
const browser=await launch()
try{
 const page=await browser.newPage({viewport:{width:390,height:765},hasTouch:true,isMobile:true,serviceWorkers:'block'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.name))
 await page.route(/^https?:/,route=>{
  if(new URL(route.request().url()).origin===base.origin)return route.continue()
  errors.push('Unexpected provider request')
  return route.abort()
 })
 await page.routeWebSocket(/.*/,socket=>{
  errors.push('Unexpected socket')
  return socket.close()
 })
 await page.goto(base.href,{waitUntil:'commit'})
 const room=await (await page.waitForSelector('#room')).contentFrame()
 await room.waitForSelector('body[data-room=neon][data-ready]',{state:'attached',timeout:95000})
 const lens=room.locator('#marketLens[open]')
 for(const [x,y,id,symbol] of [[14,299,'1','BTC'],[375,382,'100','APT']]){
  await page.touchscreen.tap(x,y)
  // A compatibility click after pointerup used to dismiss the opening dialog.
  await page.waitForTimeout(500)
  assert(await lens.isVisible(),'Tap on screen '+id+' must leave the hologram open')
  assert.equal(await lens.getAttribute('data-screen'),id)
  assert.equal(await room.locator('#lensSymbol').textContent(),symbol)
  if(id==='1')await page.touchscreen.tap(195,15)
  else await room.locator('#lensClose').tap()
  await lens.waitFor({state:'hidden',timeout:3000})
 }
 assert.equal(await room.locator('#markets [data-slot][data-state=off]').count(),100)
 assert.deepEqual(errors,[])
 console.log('PASS phone taps on BTC and APT, backdrop and Close, no provider traffic')
}finally{await browser.close()}
