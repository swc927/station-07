// Each period is one recorded observation. Never fill gaps with synthetic trades.
export function metrics(samples = []) {
  const unique = new Map()
  for (const sample of samples) {
    const {time, price} = sample || {}
    if (Number.isFinite(time) && time > 0 && Number.isFinite(price) && price > 0) {
      unique.set(time, price)
    }
  }
  const points = []
  let low = null, high = null, sma = null, ema = null, rsi = null
  let sum = 0, gain = 0, loss = 0
  for (const [time, price] of [...unique].sort((a, b) => a[0] - b[0])) {
    const i = points.length
    low = i ? Math.min(low, price) : price
    high = i ? Math.max(high, price) : price
    sum += price
    if (i >= 20) sum -= points[i - 20].price
    if (i >= 19) sma = sum / 20
    if (i === 8) ema = sum / 9
    else if (i > 8) ema += (price - ema) * (2 / 10)

    // Wilder's RSI starts with 14 price differences, then smooths each side.
    if (i) {
      const delta = price - points[i - 1].price
      const up = Math.max(delta, 0), down = Math.max(-delta, 0)
      if (i <= 14) {
        gain += up / 14
        loss += down / 14
      } else {
        gain = (13 * gain + up) / 14
        loss = (13 * loss + down) / 14
      }
      if (i >= 14) rsi = gain + loss ? gain / (gain + loss) * 100 : 50
    }
    points.push({time, price, sma, ema, rsi})
  }
  const change = points.length < 2 ? null :
    (points.at(-1).price - points[0].price) / points[0].price * 100
  return {points, low, high, sma, ema, rsi, change}
}
