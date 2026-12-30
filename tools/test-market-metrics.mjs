import assert from 'node:assert/strict'
import {metrics} from '../neon/market-metrics.js'

const from = prices => metrics(prices.map((price, i) => ({time: (i + 1) ** 2, price})))
const close = (value, expected) => assert(Number.isFinite(value) && Math.abs(value - expected) < 1e-10,
  'Expected ' + expected + ', got ' + value)
const cold = {sma: null, ema: null, rsi: null}
assert.deepEqual(metrics([]), {points: [], low: null, high: null, ...cold, change: null})
assert.equal(from([12]).change, null)
const samples = Object.freeze([
  {time: 22, price: 6}, {time: 1, price: 8}, {time: 22, price: 5},
  {time: 1, price: NaN}, {time: 0, price: 100}, {time: NaN, price: 100},
  {time: 2, price: Infinity}, {time: 3, price: 0}, {time: 4, price: -10}, null
].map(Object.freeze))
assert.deepEqual(metrics(samples), {
  points: [{time: 1, price: 8, ...cold}, {time: 22, price: 5, ...cold}],
  low: 5, high: 8, ...cold, change: -37.5
})
console.log('PASS observation order, duplicate replacement, gaps and invalid readings')

const ramp = Array.from({length: 20}, (_, i) => i + 1)
const result = from([...ramp, 100])
for (const [key, count] of [['ema', 9], ['rsi', 15], ['sma', 20]]) {
  assert(result.points.slice(0, count - 1).every(p => p[key] === null))
  assert.equal(result[key], result.points.at(-1)[key])
}
assert.equal(result.points[8].ema, 5)
assert.equal(result.points[14].rsi, 100)
assert.equal(result.points[19].sma, 10.5)
assert.equal(result.points[19].ema, 16)
close(result.ema, 32.8)
close(result.sma, 15.45)
assert.equal(result.change, 9900)
assert.equal(from(ramp.slice().reverse()).rsi, 0)
assert.equal(from(ramp.map(() => 13)).rsi, 50)

// Seven pairs of +2 and -1, followed by +4 and -3. The gain/loss
// ratios progress from 2:1 to 34:13 and then 442:253.
const mixed = from([100,102,101,103,102,104,103,105,104,106,105,107,106,108,107,111,108])
close(mixed.points[14].rsi, 100 * 2 / 3)
close(mixed.points[15].rsi, 100 * 34 / 47)
close(mixed.rsi, 100 * 442 / 695)
console.log('PASS EMA 9 seed and update, rolling SMA 20, Wilder RSI 14 and signed change')
