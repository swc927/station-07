import assert from 'node:assert/strict'
import {setImmediate as turn} from 'node:timers/promises'
import {startFeed} from '../neon/feeds.js'
import {catalog,coins,layout,liveLayout} from '../neon/market-list.js'

for(const preset of [layout,liveLayout]){
 assert.equal(preset.length,100)
 assert.equal(new Set(preset.map(([,symbol])=>symbol)).size,100)
}
for(const [kind,symbol] of liveLayout){
 assert(catalog[kind].kraken)
 if(kind==='crypto')assert(Object.hasOwn(coins,symbol))
 else assert.equal(catalog[kind].tickers[symbol][0],symbol+'/USD')
}
console.log('PASS 100 distinct instruments per preset, Live pairs match the USD stream')
const timers=new Map()
let now=0,count=0
Date.now=()=>now
globalThis.setTimeout=(fn,ms)=>{timers.set(++count,{fn,at:now+ms});return count}
globalThis.clearTimeout=id=>timers.delete(id)
globalThis.document=Object.assign(new EventTarget(),{hidden:false})
const visibility=h=>{document.hidden=h;document.dispatchEvent(new Event('visibilitychange'))}
const tick=async ms=>{
 const end=now+ms
 let guard=0
 for(;;){
  const [i,t]=[...timers].sort((a,b)=>a[1].at-b[1].at)[0]||[]
  if(!t||t.at>end)break
  assert(++guard<250,'timer loop');now=t.at;timers.delete(i);t.fn();await turn()
 }
 now=end;await turn()
}
let calls,quotes,status,answer
function run(kind='stocks',sym='AAPL',key='sample-placeholder'){
 assert(!timers.size);calls=0;quotes=[];status=[]
 globalThis.fetch=(url,o)=>{calls++;assert(!url.includes(key));return answer(o)}
 return startFeed(kind,sym,key,q=>quotes.push(q),(s,m)=>status.push({s,m}))
}
const sample={symbol:'AAPL',currency:'USD',percent_change:'-0.36',close:'42.1',is_market_open:true,last_quote_at:1820000000}
function response(status=200,json=sample){answer=()=>Promise.resolve({ok:status<300,status,json:()=>json})}
response()
let stop=run()
await tick(0);assert.deepEqual(quotes[0],{price:42.1,change:-.36,time:1820000000000,open:true})
await tick(59999);assert.equal(calls,1);response(200,{...sample,is_market_open:false});await tick(1);assert.equal(calls,2)
await tick(299999);assert.equal(calls,2);await tick(1);assert.equal(calls,3)
visibility(true);await tick(800000);assert.equal(calls,3);visibility(false);await tick(0);assert.equal(calls,4);visibility(true);visibility(false);await tick(1);assert.equal(calls,4)
stop();stop();assert.equal(timers.size,0)
console.log('PASS stock numeric payload, 60s/300s cadence, hidden tabs, resume and cleanup')
for(const code of [401,403,429,404,400]){
 for(const mode of ['body','http']){
  response(mode==='http'?code:200,{code,status:'error'})
  stop=run();await tick(3600000);assert.equal(status.at(-1).s,'error');assert.equal(calls,1);assert.equal(quotes.length,0);stop()
 }
}
response(200,null);stop=run();await tick(300000);assert.equal(calls,1);assert.equal(status.at(-1).s,'error');stop()
for(const args of [['stocks','AAPL',''],['stocks','A&P'],['bogus','BTC'],['crypto','ETH/USD'],['xstocks','AAPLX']]){
 stop=run(...args);await tick(60);assert.equal(calls,0);assert.equal(status.at(-1).s,'error');stop()
}
console.log('PASS provider errors, key required, invalid input, empty quote and no repeated requests')
response(502);stop=run();await tick(0);assert.equal(status.at(-1).s,'retrying');response();await tick(60000);assert.equal(quotes.length,1);stop()
let current
answer=({signal})=>new Promise((resolve,reject)=>{current=signal;signal.addEventListener('abort',()=>reject(signal.reason))})
stop=run();await tick(15000);assert(current.aborted);assert.equal(status.at(-1).s,'retrying');await tick(60000);assert(!current.aborted);stop();await turn();assert(current.aborted);assert.equal(timers.size,0)
console.log('PASS network retry, timeout and abort')
let ws,opened=0
globalThis.WebSocket=class{
 constructor(){ws=this;this.sent=[];opened++}
 send(v){this.sent.push(this.req=JSON.parse(v))}
 reply(data){this.onmessage({data:JSON.stringify(data)})}
 close(){this.closed=true}
}
stop=run('crypto','DOGE');await tick(0);ws.onopen();assert.deepEqual(ws.req.params.symbol,['DOGE/USD'])
ws.onmessage({data:JSON.stringify({channel:'ticker',data:[{symbol:'DOGE/USD',last:1.12,change_pct:-3.99,timestamp:'2026-02-01T00:10:00.000Z'}]})})
assert.equal(quotes.length,1);await tick(19000);ws.onmessage({data:'{"channel":"heartbeat"}'});await tick(19999);assert(!ws.closed);await tick(1);assert(ws.closed);assert.equal(status.at(-1).s,'retrying')
await tick(5000);assert(!ws.closed);ws.onmessage({data:'{"success":false}'});assert.equal(status.at(-1).s,'error');assert(ws.closed);stop();assert.equal(timers.size,0)
console.log('PASS Kraken subscription, timestamps, heartbeats, timeout, reconnect and rejection')
// Connect 100 pairs in the same turn, with two independent rows per pair.
const names=Array.from({length:100},(_,i)=>i?'ASSET'+i:'AAPLx')
function watch(name){
 const row={quotes:[],history:[],states:[]}
 row.stop=startFeed(name.endsWith('x')?'xstocks':'crypto',name,'',q=>row.quotes.push(q),
  state=>row.states.push(state),data=>row.history.push(data))
 return row
}
const before=opened
const rows=names.map(watch),copies=names.map(watch)
await tick(0);ws.onopen()
assert.equal(opened,before+1)
assert.equal(ws.sent.length,1)
assert.deepEqual(ws.req.params.symbol,names.map(s=>s+'/USD'))
const timestamp='2026-02-02T00:10:00.000Z'
const data=names.map((s,i)=>({symbol:s+'/USD',last:i+1,change_pct:i,timestamp}))
ws.reply({channel:'ticker',data})
assert.deepEqual(rows.map(r=>r.quotes[0].price),data.map(t=>t.last))
assert.deepEqual(copies.map(r=>r.quotes),rows.map(r=>r.quotes))
await tick(100)
assert.equal(ws.req.params.channel,'trade')
assert.equal(ws.req.params.snapshot,true)
assert.deepEqual(ws.req.params.symbol,data.map(t=>t.symbol))
const past=Array.from({length:55},(_,i)=>({timestamp:new Date(Date.parse(timestamp)-i*1000).toISOString(),
 symbol:'AAPLx/USD',price:100-i}))
ws.reply({channel:'trade',type:'update',data:past})
ws.reply({channel:'trade',type:'snapshot',data:[{...past[0],symbol:'UNKNOWN/USD'}]})
assert(!rows[0].history.length)
ws.reply({channel:'trade',type:'snapshot',data:[...past,{...past[0],price:-1}]})
assert.equal(rows[0].history[0].length,50)
assert.equal(rows[0].history[0][0].price,51)
assert.equal(rows[0].history[0].at(-1).time,Date.parse(timestamp))
assert.deepEqual(rows[0].history,copies[0].history)
assert.equal(rows[0].quotes.length,1)
await tick(180)
assert.equal(ws.req.method,'unsubscribe')
assert.equal(ws.req.params.channel,'trade')
assert.deepEqual(ws.req.params.symbol,['AAPLx/USD'])
const late=watch('AAPLx')
assert.deepEqual(late.history,rows[0].history)
assert.deepEqual(late.quotes,rows[0].quotes)
late.stop()
console.log('PASS 100 pairs and 200 rows on one socket, independent routing, batched history, sorted snapshots and late joins')

const bad=watch('UNKNOWN'),other=watch('EUR')
await tick(120)
assert.deepEqual(ws.req.params.symbol,['UNKNOWN/USD','EUR/USD'])
ws.reply({method:'subscribe',success:false,req_id:ws.req.req_id,result:{symbol:'UNKNOWN/USD'}})
assert.deepEqual(other.states,['connecting'])
other.stop()
assert.equal(bad.states.at(-1),'error')
assert(!ws.closed)
rows[1].stop();copies[1].stop()
await tick(180)
assert.equal(ws.req.method,'unsubscribe')
ws.reply({channel:'ticker',data:data.slice(0,2)})
assert.equal(rows[1].quotes.length,1)
assert.equal(rows[0].quotes.length,2)
await tick(10000) // Missing optional history cannot stop prices.
assert(!rows[2].history.length)
assert(!rows[2].states.includes('error'))
const historyRequests=()=>ws.sent.filter(r=>r.method==='subscribe'&&r.params.channel==='trade')
assert.equal(historyRequests().length,2)
assert.deepEqual(historyRequests()[1].params.symbol,names.slice(2).map(s=>s+'/USD'))
ws.reply({channel:'trade',type:'snapshot',data:[{...past[0],symbol:'ASSET2/USD'}]})
assert.equal(rows[2].history.length,1)
await tick(6000)
assert.equal(historyRequests().length,2)
assert(ws.sent.length<=10,'Unexpected message burst')
console.log('PASS batched startup and cleanup, one recovery request for missing histories only')
visibility(true);ws.onerror();await tick(9000)
assert(ws.closed)
visibility(false);await tick(0);ws.onopen()
assert.equal(ws.sent.length,1)
assert.equal(ws.req.params.symbol.length,99)
assert(!ws.req.params.symbol.includes('ASSET1/USD'))
for(const r of [...copies,...rows,bad])r.stop()
assert(ws.closed)
assert.equal(timers.size,0)
console.log('PASS isolated rejection, history timeout, selective unsubscribe, visible reconnect and release of all timers')

const solo=watch('EUR')
await tick(0);ws.onopen()
ws.reply({channel:'ticker',data:[{...data[0],symbol:'EUR/USD'}]})
await tick(100)
assert.equal(ws.req.params.channel,'trade')
ws.reply({success:false,method:'subscribe',req_id:ws.req.req_id})
ws.reply({success:false,method:'subscribe'})
ws.reply({channel:'ticker',data:[{...data[0],symbol:'EUR/USD',last:2}]})
assert.equal(solo.quotes.at(-1).price,2)
assert(!solo.states.includes('error'))
solo.stop()
assert(ws.closed)
assert.equal(timers.size,0)
console.log('PASS optional trade snapshot failures leave live ticker updates intact')
