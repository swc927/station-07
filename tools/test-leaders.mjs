// Run with the offline collection or pass an explicit player path/URL.
// Simulated trades only. No requests reach a market provider.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {launch} from './browser.mjs'
import {rankMarkets} from '../neon/market-leaders.js'
import {liveLayout} from '../neon/market-list.js'

const item=(symbol,change,time=1)=>({
 provider:'Kraken',period:'24H',status:'LIVE',symbol,quote:{time,change,price:1,open:true}
})
const choices=[
 [item('LO',-18),item('HI',15)], [item('LO',1,0)], [item('HI',16,2)], [item('FLAT',0)],
 [{...item('OLD',99),status:'STALE'}],[{...item('US',88),period:'SESSION'}],
 [{...item('SAMPLE',77),status:'SAMPLE'}],[{...item('ALT',66),provider:'TradingView'}],
 [item('BAD',NaN)],[item('TIE',16)]
]
const ranks=rankMarkets(choices,q=>q)
assert.deepEqual([ranks.total,ranks.up,ranks.down],[4,2,1])
assert.deepEqual(ranks.gainers.map(q=>q.index),[2,9])
assert.deepEqual(ranks.losers.map(q=>q.index),[0])
assert.deepEqual(ranks.movers.map(q=>q.symbol),['LO','HI','TIE'])
console.log('PASS signed gainers and losers, absolute movers, tie order, splits, repeated symbols, stale and incomparable data')

const input=process.argv[2]||'dist/Horizon-Mission/index.html'
const base=/^https?:/.test(input)?new URL(input):pathToFileURL(input)
const browser=await launch()
try{
 const page=await browser.newPage({viewport:{width:1440,height:810},serviceWorkers:'block'})
 const errors=[],symbols=liveLayout.map(([,s])=>s+'/USD')
 let consent=false,connections=0,ws,closed=false
 page.on('pageerror',e=>errors.push(e.name))
 await page.route(/^https?:/,route=>{
  if(new URL(route.request().url()).origin===base.origin)return route.continue()
  errors.push('HTTP');return route.abort()
 })
 function quote(index,change){
  const timestamp=new Date(Date.now()-(index===2?180000:0)).toISOString()
  return {symbol:symbols[index],last:index+12,change_pct:change,timestamp}
 }
 await page.routeWebSocket(/.*/,socket=>{
  if(!consent||socket.url()!=='wss://ws.kraken.com/v2'){errors.push('socket');return socket.close()}
  ws=socket;connections++
  const pulse=setInterval(()=>socket.send('{"channel":"heartbeat"}'),2500)
  pulse.unref()
  socket.onClose(()=>{closed=true;clearInterval(pulse)})
  socket.onMessage(raw=>{
   const {method,params}=JSON.parse(raw)
   if(method!=='subscribe')return
   const data=params.symbol.map(s=>{
    const i=symbols.indexOf(s)
    return quote(i,[-14,13,95][i]??(i-50)/10)
   })
   if(params.channel==='ticker')socket.send(JSON.stringify({channel:'ticker',type:'snapshot',data}))
   else socket.send(JSON.stringify({channel:'trade',type:'snapshot',data:data.map(q=>({
    symbol:q.symbol,price:1,timestamp:new Date(Date.now()-300000).toISOString()
   }))}))
  })
 })
 await page.goto(base.href,{waitUntil:'commit'})
 const r=await (await page.waitForSelector('#room')).contentFrame()
 await r.waitForSelector('body[data-room=neon][data-ready]',{state:'attached',timeout:95000})
 const find=s=>r.locator(s),click=s=>find(s).click()
 const leader=(group,n)=>find('#'+group+' button:first-child[data-screen="'+n+'"]').waitFor({timeout:10000})
 await click('#leadersButton')
 assert.equal(await find('#leaders .leaderRow').count(),0)
 assert.equal(connections,0)
 consent=true
 await click('#leadersConnect')
 await leader('gainers',2)
 await leader('losers',1)
 await leader('movers',1)
 await r.waitForFunction(()=>document.querySelector('#ranked').textContent==='99 quoted')
 assert.equal(await find('#leaders .leaderRow').count(),30)
 assert.equal(await find('#leaders [data-screen="3"]').count(),0)
 assert.equal(await find('#gainers button:first-child b').innerText(),'+13.00%')
 assert.equal(await find('#movers button:first-child b').innerText(),'-14.00%')
 ws.send(JSON.stringify({channel:'ticker',type:'update',data:[quote(99,21)]}))
 await leader('gainers',100)
 await leader('movers',100)
 await click('#movers button:first-child')
 assert.equal(await find('#readSelect').inputValue(),'100')
 assert.match(await find('#readSelect option:checked').innerText(),new RegExp('100.*'+liveLayout[99][1]))
 await click('#leaveRead')
 assert.equal(await find('#leadersNow button:first-child').getAttribute('data-screen'),'100')
 // The two projections are in the walking scene, outside the dialog.
 for(const [x,n] of [[631,100],[809,1]]){
  await find('body.projecting').waitFor({state:'attached'})
  await page.mouse.click(x,242)
  await find('body.reading').waitFor({state:'attached',timeout:5000})
  assert.equal(await find('#readSelect').inputValue(),String(n))
  await click('#leaveRead')
  await page.emulateMedia({reducedMotion:'reduce'})
 }
 console.log('PASS floating gainer and loser open matching 3D screens with normal and reduced motion')
 await page.setViewportSize({width:390,height:844})
 await click('#wallShortcut')
 await find('[data-bank="0"][aria-pressed=true]').waitFor()
 await click('#wallLeaders')
 await leader('gainers',100)
 assert(await find('#leaders').evaluate(d=>d.scrollWidth<=d.clientWidth+1))
 await click('#leaders .disc')
 await click('#wallDisconnect')
 await click('#leaveWall')
 await find('#leadersNow').waitFor({state:'hidden'})
 await page.keyboard.press('l')
 await find('#leaders[open]').waitFor()
 assert.equal(await find('#leaders .leaderRow').count(),0)
 assert.equal(connections,1)
 assert(closed)
 assert.deepEqual(errors,[])
 console.log('PASS 100 opt-in fixtures, ranked updates, jumping to screen 100, mobile All 100, disconnect and cleared rankings')
}finally{await browser.close()}
