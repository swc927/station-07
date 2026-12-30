import assert from 'node:assert/strict'
import {setImmediate as turn} from 'node:timers/promises'
import {startFeed} from '../neon/feeds.js'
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
  assert(++guard<60,'timer loop');now=t.at;timers.delete(i);t.fn();await turn()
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
for(const args of [['stocks','AAPL',''],['stocks','A&P'],['bogus','BTC']]){
 stop=run(...args);await tick(60);assert.equal(calls,0);assert.equal(status.at(-1).s,'error');stop()
}
console.log('PASS provider errors, key required, invalid input, empty quote and no repeated requests')
response(502);stop=run();await tick(0);assert.equal(status.at(-1).s,'retrying');response();await tick(60000);assert.equal(quotes.length,1);stop()
let current
answer=({signal})=>new Promise((resolve,reject)=>{current=signal;signal.addEventListener('abort',()=>reject(signal.reason))})
stop=run();await tick(15000);assert(current.aborted);assert.equal(status.at(-1).s,'retrying');await tick(60000);assert(!current.aborted);stop();await turn();assert(current.aborted);assert.equal(timers.size,0)
console.log('PASS network retry, timeout and abort')
let ws
globalThis.WebSocket=class{constructor(){ws=this}send(v){this.req=JSON.parse(v)}close(){this.closed=true}}
stop=run('crypto','DOGE');await tick(0);ws.onopen();assert.deepEqual(ws.req.params.symbol,['DOGE/USD'])
ws.onmessage({data:JSON.stringify({channel:'ticker',data:[{symbol:'DOGE/USD',last:1.12,change_pct:-3.99,timestamp:'2026-02-01T00:10:00.000Z'}]})})
assert.equal(quotes.length,1);await tick(19000);ws.onmessage({data:'{"channel":"heartbeat"}'});await tick(19999);assert(!ws.closed);await tick(1);assert(ws.closed);assert.equal(status.at(-1).s,'retrying')
await tick(5000);assert(!ws.closed);ws.onmessage({data:'{"success":false}'});assert.equal(status.at(-1).s,'error');assert(ws.closed);stop();assert.equal(timers.size,0)
console.log('PASS Kraken subscription, timestamps, heartbeats, timeout, reconnect and rejection')
