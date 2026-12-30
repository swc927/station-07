import assert from 'node:assert/strict'
import {startStockStream} from '../neon/stock-stream.js'

// Deterministic clock and transport. No account, credentials or network.
let now = 1820000000000, count = 0
const timers = new Map(), sockets = []
Date.now = () => now
globalThis.setTimeout = (fn, ms) => { timers.set(++count, {fn, at: now + ms}); return count }
globalThis.clearTimeout = id => timers.delete(id)
function advance(ms) {
  const end = now + ms
  for (;;) {
    const [id, job] = [...timers].sort((a, b) => a[1].at - b[1].at)[0] || []
    if (!job || job.at > end) break
    now = job.at
    timers.delete(id)
    job.fn()
  }
  now = end
}

const status = s => ({ev: 'status', status: s})
const trade = (p, q = 1, sym = 'AAPL', t = now) => ({ev: 'T', sym, t, p, q})
globalThis.WebSocket = class {
  constructor(url) {
    this.url = url
    this.sent = []
    sockets.push(this)
  }
  send(data) { this.sent.push(JSON.parse(data)) }
  emit(...events) { this.onmessage({data: JSON.stringify(events)}) }
  close() { this.closed = true }
  authenticate(params, key = 'fixture') {
    assert.equal(this.url, 'wss://socket.massive.com/stocks')
    assert.deepEqual(this.sent, [])
    this.emit(status('connected'))
    assert.deepEqual(this.sent, [{action: 'auth', params: key}])
    this.emit(status('auth_success'))
    assert.deepEqual(this.sent[1], {action: 'subscribe', params})
  }
}
function watch(ticker, key = 'fixture') {
  const events = [], quotes = []
  const stop = startStockStream(ticker, key, q => quotes.push(q), (state, detail) => {
    assert(!detail.includes('fixture'))
    events.push(state)
  })
  return {events, quotes, stop}
}

for (const args of [['AAPL', ''], ['*'], ['T.AAPL,T.AMD']]) {
  assert.deepEqual(watch(...args).events, ['error'])
}
assert.equal(sockets.length, 0)
const a = watch(' aapl '), b = watch('NVDA')
assert.equal(sockets.length, 1)
const ws = sockets[0]
ws.emit(trade(999))
ws.authenticate('T.AAPL,T.NVDA')
assert.deepEqual(b.events, ['connecting', 'waiting'])
ws.emit(trade(50), trade(20, 1, 'NVDA'), trade(51, 2), trade(54, 4), trade(52, 3))
assert.deepEqual(a.quotes, [{price: 50, change: 0, time: now, open: true}])
assert.equal(b.quotes[0].price, 20)
ws.emit(trade(0, 5), trade(30, 7, 'AAPL', now - 1), trade(2, 8, 'AAPL', now + 999999))
advance(249)
assert.equal(a.quotes.length, 1)
advance(1)
assert.equal(a.quotes[1].change, 8)
b.stop()
assert.deepEqual(ws.sent.at(-1), {action: 'unsubscribe', params: 'T.NVDA'})
const c = watch('AAPL')
assert.equal(ws.sent.length, 3)
ws.emit(trade(60), trade(66, 2))
assert.equal(c.quotes[0].change, 0)
a.stop()
a.stop()
advance(250)
assert.equal(a.quotes.length, 2)
assert.equal(c.quotes[1].change, 10)
assert.equal(ws.sent.length, 3)
const d = watch('MSFT')
assert.deepEqual(ws.sent.at(-1), {action: 'subscribe', params: 'T.MSFT'})
console.log('PASS Massive shared socket, per-screen baselines, latest trade throttling and selective unsubscribe')

ws.emit(trade(10, 1, 'MSFT', now - 90001), trade(70), trade(71, 2))
assert.equal(d.quotes.length, 0)
ws.onerror()
assert(ws.closed && !ws.onclose && !ws.onmessage)
assert.equal(c.events.at(-1), 'retrying')
d.stop()
advance(5000)
assert.equal(c.quotes.length, 2)
const ws2 = sockets.at(-1)
ws2.authenticate('T.AAPL')
ws2.emit(trade(63))
assert.equal(c.quotes.at(-1).change, 5)
const f = watch('AMD', 'fixture2')
const ws3 = sockets.at(-1)
ws3.authenticate('T.AMD', 'fixture2')
ws3.emit({...status('error'), message: 'fixture2'})
assert.equal(f.events.at(-1), 'error')
assert(ws3.closed && !ws2.closed)
c.stop()
assert(ws2.closed)
assert.equal(timers.size, 0)
console.log('PASS Massive reconnect, stale trade suppression, isolated sessions and timer cleanup')

const g = watch('MSFT')
advance(15000)
assert.equal(g.events.at(-1), 'retrying')
g.stop()
assert.equal(timers.size, 0)
const h = watch('MSFT')
const ws4 = sockets.at(-1)
ws4.emit(status('connected'), {...status('auth_failed'), message: 'fixture'})
assert.equal(h.events.at(-1), 'error')
assert.equal(ws4.sent.length, 1)
assert(ws4.closed)
assert.equal(timers.size, 0)
console.log('PASS Massive validation, timeout, auth refusal and sanitized errors')
