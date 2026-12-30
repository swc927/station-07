// Massive permits one stock connection per subscription. Each screen owns
// its own first trade and repaint timer, even when watching the same ticker.
const streams = new Map()
const waiting = 'Waiting for the next trade. Quiet or closed markets may have none.'

export function startStockStream(symbol, suppliedKey, onQuote, onStatus) {
  const ticker = String(symbol || '').trim().toUpperCase()
  const key = String(suppliedKey || '').trim()
  if (!key || !/^[A-Z]{1,6}(?:[.-][A-Z])?$/.test(ticker)) {
    onStatus('error', key ? 'Enter a valid US ticker.' : 'Enter your Massive key.')
    return () => {}
  }
  if (!streams.has(key)) streams.set(key, createStream(key))
  return streams.get(key).watch(ticker, onQuote, onStatus)
}

function createStream(key) {
  const viewers = new Set()
  let socket, timer, failures = 0, phase = 'idle'

  function reset() {
    clearTimeout(timer)
    for (const v of viewers) {
      clearTimeout(v.timer)
      v.timer = null
    }
    if (socket) {
      socket.onclose = socket.onerror = socket.onmessage = null
      socket.close()
      socket = null
    }
    phase = 'idle'
  }
  function dispose() {
    reset()
    streams.delete(key)
    key = ''
    viewers.clear()
  }
  function fail(reason) {
    const active = [...viewers]
    dispose()
    for (const v of active) v.onStatus('error', reason)
  }
  function retry() {
    reset()
    const seconds = Math.min(300, 5 * 2 ** Math.min(failures++, 6))
    phase = 'retrying'
    timer = setTimeout(connect, seconds * 1000)
    for (const v of viewers) v.onStatus('retrying', 'Massive disconnected. Retrying in ' + seconds + 's.')
  }
  function send(action, params) {
    try { socket.send(JSON.stringify({action, params})) }
    catch { retry() }
  }
  function connect() {
    phase = 'connecting'
    for (const v of viewers) v.onStatus('connecting', 'Connecting to Massive…')
    try { socket = new WebSocket('wss://socket.massive.com/stocks') }
    catch { return fail('This browser blocked the Massive connection.') }
    timer = setTimeout(retry, 15000)
    socket.onclose = socket.onerror = retry
    socket.onmessage = ({data}) => {
      let events
      try { events = JSON.parse(data) } catch { return retry() }
      if (!Array.isArray(events)) return retry()
      for (const event of events) {
        if (!socket) return
        if (event?.ev === 'status') {
          if (event.status === 'connected' && phase === 'connecting') {
            phase = 'auth'
            send('auth', key)
          } else if (event.status === 'auth_success' && phase === 'auth') {
            clearTimeout(timer)
            phase = 'ready'
            const channels = new Set([...viewers].map(v => 'T.' + v.ticker))
            send('subscribe', [...channels].join(','))
            if (socket) for (const v of viewers) v.onStatus('waiting', waiting)
          } else if (event.status === 'max_connections') {
            return fail('Massive connection limit reached. Close another stock stream and reconnect.')
          } else if (['auth_failed', 'error', 'not_authorized'].includes(event.status)) {
            return fail('Massive rejected this request. Check your key and real-time US stock trades plan.')
          }
        } else if (phase === 'ready' && event?.ev === 'T') {
          for (const v of viewers) if (v.ticker === event.sym) trade(v, event)
        }
      }
    }
  }

  function trade(v, {p, t, q}) {
    const now = Date.now()
    if (!Number.isFinite(p) || p <= 0 || !Number.isSafeInteger(t) || t <= 0 ||
        t < now - 90000 || t > now + 60000 || t < v.time || (t === v.time && !(q > v.sequence))) return
    failures = 0
    v.base ??= p
    v.time = t
    v.sequence = q ?? 0
    v.price = p
    if (v.timer != null) return
    const render = () => {
      v.timer = null
      v.next = Date.now() + 250
      v.onQuote({price: v.price, change: (v.price - v.base) / v.base * 100, time: v.time, open: true})
    }
    if (now >= v.next) render()
    else v.timer = setTimeout(render, v.next - now)
  }

  const watching = ticker => [...viewers].some(v => v.ticker === ticker)
  function watch(ticker, onQuote, onStatus) {
    const first = !watching(ticker)
    const v = {ticker, onQuote, onStatus, time: 0, next: 0}
    viewers.add(v)
    if (phase === 'idle') connect()
    else if (phase === 'ready') {
      onStatus('waiting', waiting)
      if (first) send('subscribe', 'T.' + ticker)
    } else if (phase === 'retrying') onStatus('retrying', 'Waiting to reconnect to Massive…')
    else onStatus('connecting', 'Connecting to Massive…')

    return () => {
      if (!viewers.delete(v)) return
      clearTimeout(v.timer)
      if (!viewers.size) dispose()
      else if (phase === 'ready' && !watching(ticker)) send('unsubscribe', 'T.' + ticker)
    }
  }
  return {watch}
}
