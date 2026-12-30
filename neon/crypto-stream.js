// One public Kraken socket per loaded room. Two rows watching the same pair
// receive the same trade, but have independent UI history and lifetimes.
const pairs = new Map()
const ending = {ticker: new Set(), trade: new Set()}
let starts, stops
let socket, timer, batch, connected = false, serial = 0, failures = 0, due = 0

function reset() {
  clearTimeout(timer)
  clearTimeout(batch)
  clearTimeout(starts)
  clearTimeout(stops)
  ending.ticker.clear()
  ending.trade.clear()
  batch = starts = stops = null
  connected = false
  for (const pair of pairs.values()) {
    clearTimeout(pair.pending)
    clearTimeout(pair.loading)
    pair.loading = pair.quote = pair.history = pair.id = null
    pair.attempts = 0
  }
  if (socket) {
    socket.onopen = socket.onmessage = socket.onerror = socket.onclose = null
    socket.close()
    socket = null
  }
}
function resume() {
  if (socket || !pairs.size) return
  clearTimeout(timer)
  if (!document.hidden) timer = setTimeout(connect, Math.max(0, due - Date.now()))
}
function retry(reason) {
  reset()
  const seconds = Math.min(300, 5 * 2 ** Math.min(failures++, 6))
  due = Date.now() + seconds * 1000
  for (const pair of pairs.values()) {
    for (const v of pair.viewers) v.onStatus('retrying', reason + ' Retrying in ' + seconds + 's.')
  }
  resume()
}
function watch() {
  clearTimeout(timer)
  timer = setTimeout(() => retry('Kraken timed out.'), 20000)
}

function remove(pair, subscribed = true) {
  if (pairs.get(pair.symbol) !== pair) return
  clearTimeout(pair.pending)
  clearTimeout(pair.loading)
  pairs.delete(pair.symbol)
  if (!pairs.size) {
    reset()
    document.removeEventListener('visibilitychange', resume)
    failures = due = 0
  } else if (connected && subscribed && pair.id) {
    unsubscribe('ticker', pair)
    if (pair.loading) unsubscribe('trade', pair)
  }
}
function fail(pair, reason, subscribed) {
  remove(pair, subscribed)
  for (const v of pair.viewers) v.onStatus('error', reason)
  pair.viewers.clear()
}
function send(method, channel, symbol, id = ++serial) {
  const params = {channel, symbol}
  if (method === 'subscribe') params.snapshot = true
  try { socket.send(JSON.stringify({method, params, req_id: id})) }
  catch { retry('Kraken disconnected.') }
}
// Keep Connect all and Disconnect all within the public message rate.
// Flush pending removals before re-adding the same symbol.
function flushStops() {
  clearTimeout(stops)
  stops = null
  for (const [channel, symbols] of Object.entries(ending)) {
    if (connected && symbols.size) send('unsubscribe', channel, [...symbols])
    symbols.clear()
  }
}
function unsubscribe(channel, pair) {
  ending[channel].add(pair.symbol)
  stops ??= setTimeout(flushStops, 180)
}
function subscribe() {
  starts = null
  flushStops()
  if (!connected) return
  const names = [], id = ++serial
  for (const pair of pairs.values()) {
    if (pair.id) continue
    pair.id = id
    names.push(pair.symbol)
    pair.pending = setTimeout(() => fail(pair, 'No Kraken quote for ' + pair.symbol + '.'), 25000)
  }
  if (names.length) send('subscribe', 'ticker', names, id)
}

// Fetch the latest 50 trades once per pair, only for chart viewers.
// Updates continue on the ticker channel even if history is unavailable.
function queueHistory(pair, delay = 100) {
  if (pair.history || pair.loading || batch != null) return
  batch = setTimeout(() => {
    batch = null
    const symbols = []
    for (const p of pairs.values()) {
      if (!p.quote || p.loading || p.history || ![...p.viewers].some(v => v.onHistory)) continue
      symbols.push(p.symbol)
      p.attempts = (p.attempts || 0) + 1
      p.loading = setTimeout(() => finishHistory(p, []), 6500)
    }
    if (symbols.length) {
      flushStops()
      if (connected) send('subscribe', 'trade', symbols)
    }
  }, delay)
}
function finishHistory(pair, samples) {
  clearTimeout(pair.loading)
  pair.loading = null
  unsubscribe('trade', pair)
  // A missing snapshot should never interrupt quotes or trigger a retry loop.
  if (!samples.length && pair.attempts < 2) return queueHistory(pair, 2200)
  pair.history = samples.sort((a, b) => a.time - b.time).slice(-50)
  if (pair.history.length) {
    for (const v of pair.viewers) v.onHistory?.(pair.history)
  }
}
function snapshot(data) {
  const history = new Map()
  for (const trade of data) {
    const pair = pairs.get(trade?.symbol)
    if (!pair?.loading) continue
    const price = Number(trade.price), time = Date.parse(trade.timestamp)
    if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(time) || time <= 0) continue
    if (!history.has(pair)) history.set(pair, [])
    history.get(pair).push({price, time})
  }
  for (const [pair, samples] of history) finishHistory(pair, samples)
}

function connect() {
  if (!pairs.size || document.hidden) return
  try { socket = new WebSocket('wss://ws.kraken.com/v2') }
  catch {
    for (const pair of pairs.values()) fail(pair, 'This browser blocked the Kraken connection.')
    return
  }
  watch()
  socket.onopen = () => {
    connected = true
    subscribe()
  }
  socket.onerror = socket.onclose = () => retry('Kraken disconnected.')
  socket.onmessage = event => {
    let message
    try { message = JSON.parse(event.data) } catch { return retry('Unreadable Kraken response.') }
    watch() // Heartbeats prove connectivity, never the freshness of a trade.
    if (message?.success === false && message.method !== 'unsubscribe') {
      if (message.result?.channel === 'trade') return
      // Kraken may return a rejection per symbol in the same request.
      // An ambiguous failure must never disable a neighbouring instrument.
      const members = [...pairs.values()].filter(p => message.req_id == null || p.id === message.req_id)
      const pair = message.result?.symbol
        ? members.find(p => p.symbol === message.result.symbol)
        : members.length === 1 && members[0]
      // After a quote arrives, an untagged failure cannot be that ticker's
      // subscription refusal. Optional history may be unavailable instead.
      if (pair && !pair.quote) fail(pair, 'Kraken could not subscribe to ' + pair.symbol + '.', false)
      return
    }
    if (!Array.isArray(message?.data)) return
    if (message.channel === 'trade' && message.type === 'snapshot') return snapshot(message.data)
    if (message.channel !== 'ticker') return
    for (const tick of message.data) {
      const pair = pairs.get(tick?.symbol)
      if (!pair) continue
      const price = Number(tick.last), change = Number(tick.change_pct), time = Date.parse(tick.timestamp)
      if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(change) ||
          !String(tick.change_pct ?? '').trim() || !Number.isFinite(time) || time <= 0) {
        fail(pair, 'Incomplete quote. Check the selected market.')
        continue
      }
      if (pair.quote && time < pair.quote.time) continue
      clearTimeout(pair.pending)
      failures = 0
      if (!pair.quote && [...pair.viewers].some(v => v.onHistory)) queueHistory(pair)
      pair.quote = {price, change, time, open: true}
      for (const v of pair.viewers) v.onQuote(pair.quote)
    }
  }
}

export function startCryptoStream(ticker, onQuote, onStatus, onHistory) {
  const symbol = ticker + '/USD'
  const viewer = {onQuote, onStatus, onHistory}
  const pair = pairs.get(symbol) || {symbol, viewers: new Set()}
  pair.viewers.add(viewer)
  onStatus('connecting', 'Connecting to Kraken…')
  if (!pairs.has(symbol)) {
    pairs.set(symbol, pair)
    if (pairs.size === 1) {
      document.addEventListener('visibilitychange', resume)
      resume()
    } else if (connected) starts ??= setTimeout(subscribe, 120)
  } else if (pair.quote) {
    onQuote(pair.quote)
    if (pair.history?.length) onHistory?.(pair.history)
    else if (onHistory) queueHistory(pair)
  }

  return () => {
    if (pair.viewers.delete(viewer) && !pair.viewers.size) remove(pair)
  }
}
