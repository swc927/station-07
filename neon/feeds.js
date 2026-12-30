// Prices in USD, changes in signed percentage points, timestamps in epoch milliseconds.
export function startFeed(kind, symbol, suppliedKey, onQuote, onStatus) {
  const stocks = kind === 'stocks'
  const ticker = String(symbol || '').trim().toUpperCase()
  const pair = ticker + '/USD'
  let key = stocks ? String(suppliedKey || '').trim() : ''
  let stopped = false, socket, request, alarm, wake, due = 0, failures = 0

  function disconnect() {
    clearTimeout(alarm)
    if (socket) {
      socket.onmessage = socket.onopen = socket.onclose = socket.onerror = null
      socket.close()
      socket = null
    }
  }
  function stop() {
    stopped = true
    key = ''
    clearTimeout(wake)
    document.removeEventListener('visibilitychange', resume)
    request?.abort()
    disconnect()
  }
  function fail(detail) {
    if (stopped) return
    stop()
    onStatus('error', detail)
  }
  function resume() {
    clearTimeout(wake)
    if (stopped || document.hidden || request || socket) return
    wake = setTimeout(stocks ? poll : connect, Math.max(0, due - Date.now()))
  }
  function retry(reason) {
    if (stopped) return
    disconnect()
    const seconds = Math.min(300, (stocks ? 60 : 5) * 2 ** Math.min(failures++, 6))
    due = Date.now() + seconds * 1000
    onStatus('retrying', reason + ' Retrying in ' + seconds + 's.')
    resume()
  }
  function publish(price, change, time, open) {
    if (stopped) return
    if (!(Number(price) > 0) || !Number.isFinite(Number(price)) || change == null ||
        !String(change).trim() || !Number.isFinite(Number(change)) ||
        !Number.isFinite(time) || time <= 0 || typeof open !== 'boolean') {
      return fail('Incomplete quote. Check the selected market.')
    }
    failures = 0
    onQuote({price: Number(price), change: Number(change), time, open})
  }

  async function poll() {
    if (stopped || document.hidden) return
    request = new AbortController()
    alarm = setTimeout(() => request.abort(), 15000)
    let response, data, networkError
    try {
      response = await fetch('https://api.twelvedata.com/quote?symbol=' + encodeURIComponent(ticker), {
        headers: {Authorization: 'apikey ' + key}, signal: request.signal,
        cache: 'no-store', credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error'
      })
      if (response.ok) data = await response.json()
    } catch {
      networkError = request.signal.aborted ? 'Quote timed out.' : 'Cannot reach Twelve Data.'
    } finally {
      clearTimeout(alarm)
      request = null
    }
    if (stopped) return
    if (networkError) return retry(networkError)
    if (response.ok && !data) return fail('Twelve Data returned no quote.')
    const code = response.ok ? Number(data.code || 200) : response.status
    if (code === 401) return fail('Twelve Data rejected the API key.')
    if (code === 403) return fail('Twelve Data access denied. Check your plan and key.')
    if (code === 429) return fail('Twelve Data quota reached. Reconnect after it resets.')
    if (code >= 500 || code === 408) return retry('Twelve Data is unavailable.')
    if (code !== 200 || data.status === 'error' || data.symbol !== ticker || data.currency !== 'USD')
      return fail('No USD quote for this symbol. Check the ticker and data plan.')
    due = Date.now() + (data.is_market_open ? 60000 : 300000)
    publish(data.close, data.percent_change, Number(data.last_quote_at) * 1000, data.is_market_open)
    resume()
  }

  function connect() {
    if (stopped || document.hidden) return
    try { socket = new WebSocket('wss://ws.kraken.com/v2') }
    catch { return fail('This browser blocked the Kraken connection.') }
    let received = false
    function watch() {
      clearTimeout(alarm)
      alarm = setTimeout(() => retry('Kraken timed out.'), 20000)
    }
    watch()
    socket.onopen = () => socket.send(JSON.stringify({
      method: 'subscribe', params: {channel: 'ticker', symbol: [pair], snapshot: true}
    }))
    socket.onclose = socket.onerror = () => retry('Kraken disconnected.')
    socket.onmessage = event => {
      let message
      try { message = JSON.parse(event.data) } catch { return retry('Unreadable Kraken response.') }
      if (message?.success === false) return fail('Kraken could not subscribe to ' + pair + '.')
      if (message?.channel !== 'ticker') {
        if (received) watch() // A heartbeat is not a new trade.
        return
      }
      const tick = message.data?.find?.(q => q.symbol === pair)
      if (!tick) return
      received = true
      watch()
      publish(tick.last, tick.change_pct, Date.parse(tick.timestamp), true)
    }
  }

  if (!stocks && kind !== 'crypto') fail('Unsupported market.')
  else if (!(stocks ? /^[A-Z]{1,6}(?:[.-][A-Z])?$/ : /^[A-Z0-9]{1,12}$/).test(ticker)) fail('Invalid ticker.')
  else if (stocks && !key) fail('Enter your Twelve Data key.')
  else {
    document.addEventListener('visibilitychange', resume)
    onStatus('connecting', stocks ? 'Connecting to Twelve Data…' : 'Connecting to Kraken…')
    resume()
  }
  return stop
}
