// Fresh browser storage, no provider requests. Exercise save and restore in the player.
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {launch} from './browser.mjs'
import {layout,liveLayout} from '../neon/market-list.js'

const player=process.argv[2]||'dist/Horizon-Mission/index.html'
const base=/^https?:/.test(player)?new URL(player):pathToFileURL(player)
const storageKey='station-07.horizon.markets.v1'
const browser=await launch()
try{
 const page=await browser.newPage({viewport:{width:1440,height:850},serviceWorkers:'block'})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.name))
 await page.route(/^https?:/,route=>{
  if(new URL(route.request().url()).origin===base.origin)return route.continue()
  errors.push('Unexpected network request')
  return route.abort()
 })
 await page.routeWebSocket(/.*/,socket=>{errors.push('Unexpected socket');return socket.close()})
 let room
 const find=s=>room.locator(s),click=s=>find(s).click()
 const stored=()=>room.evaluate(key=>JSON.parse(localStorage.getItem(key)),storageKey)
 async function load(){
  await page.goto(base.href,{waitUntil:'commit'})
  room=await (await page.waitForSelector('#room')).contentFrame()
  await room.waitForSelector('body[data-room=neon][data-ready]',{state:'attached',timeout:95000})
  await click('#marketButton')
 }
 await load()
 assert.equal(await stored(),null)
 assert(await find('#forgetLayout').isHidden())
 await find('#leftScreen .symbol').selectOption('custom')
 await find('#leftScreen .custom').fill('algo')
 await click('#leftScreen .addTicker')
 await find('#leftScreen .symbol').selectOption('custom')
 await find('#leftScreen .custom').fill('nyse:ibm')
 await click('#rightScreen [data-kind=stocks]')
 await find('#rightScreen .symbol').selectOption('NVDA')
 await find('#rightScreen .provider').selectOption('massive')
 await find('#rightScreen .key').fill('fixture-only')
 await click('.screenNav [data-screen="20"]')
 await find('#screen20 .moreMarkets').selectOption('forex')
 await find('#screen20 .symbol').selectOption('USDSGD')
 assert.equal(await stored(),null)
 await click('#saveLayout')
 const expected=liveLayout.map(([kind,symbol])=>[{kind,symbol,provider:'public'}])
 expected[0]=[{kind:'crypto',symbol:'custom',provider:'public',typed:'ALGO'},
  {kind:'stocks',symbol:'custom',provider:'public',typed:'NYSE:IBM'}]
 expected[1]=[{kind:'stocks',symbol:'NVDA',provider:'massive'}]
 expected[19]=[{kind:'forex',symbol:'USDSGD',provider:'public'}]
 assert.deepEqual(await stored(),expected)
 await click('.screenNav [data-screen="1"]')
 await find('#leftScreen .custom').fill('bad ticker!')
 assert(await find('#saveLayout').isDisabled())
 assert.deepEqual(await stored(),expected)
 console.log('PASS explicit save of 100 screen choices, split tickers and providers, no secrets or feed state')

 await load()
 assert.equal(await find('#markets [data-slot][data-state=off]').count(),101)
 assert.equal(await find('#leftScreen .custom').inputValue(),'ALGO')
 await click('#leftScreen [data-slot="1"]')
 assert.equal(await find('#leftScreen .custom').inputValue(),'NYSE:IBM')
 assert.equal(await find('#rightScreen .provider').inputValue(),'massive')
 assert.equal(await find('#rightScreen .key').inputValue(),'')
 assert.equal(await find('#screen20 .symbol').inputValue(),'USDSGD')
 await click('#mixedPreset')
 assert.equal(await find('#rightScreen .symbol').inputValue(),'AAPL')
 await click('#undoPreset')
 assert.equal(await find('#leftScreen .custom').inputValue(),'ALGO')
 await click('#leftScreen [data-slot="1"]')
 await click('#forgetLayout')
 assert.equal(await stored(),null)
 assert.equal(await find('#leftScreen .custom').inputValue(),'NYSE:IBM')
 console.log('PASS offline restoration and removal of the saved copy without changing current choices')

 const legacy=layout.slice(0,20).map(([kind,symbol])=>[{kind,symbol,provider:'public'}])
 legacy[0].push({kind:'stocks',provider:'public',symbol:'AMZN'})
 legacy[19][0].symbol='SPY'
 await room.evaluate(([key,value])=>localStorage.setItem(key,JSON.stringify(value)),[storageKey,legacy])
 await load()
 assert.equal(await find('#markets [data-slot][data-state=off]').count(),101)
 assert.equal(await find('#screen20 .symbol').inputValue(),'SPY')
 assert.equal(await find('#screen50 .symbol').inputValue(),layout[49][1])
 assert.equal(await find('#screen100 .symbol').inputValue(),layout[99][1])
 assert.deepEqual(await stored(),legacy)
 await click('#saveLayout')
 assert.deepEqual((await stored()).slice(0,20),legacy)
 assert.equal((await stored()).length,100)
 console.log('PASS legacy 20-screen layout retained, extended to 100 and saved only on request')

 // A visitor may already have typed an asset that became a new preset.
 const recent=liveLayout.slice(0,50).map(([kind,symbol])=>[{kind,symbol,provider:'public'}])
 const nextCoin=liveLayout.slice(50).find(([kind])=>kind==='crypto')[1]
 recent[49].push({kind:'crypto',symbol:'custom',typed:nextCoin,provider:'public'})
 await room.evaluate(([key,value])=>localStorage.setItem(key,JSON.stringify(value)),[storageKey,recent])
 await load()
 assert.equal(await find('#markets [data-slot][data-state=off]').count(),101)
 assert.equal(await find('#screen50 .symbol').inputValue(),recent[49][0].symbol)
 assert.equal(await find('#screen51 .symbol').inputValue(),liveLayout[50][1])
 assert.deepEqual(await stored(),recent)
 await click('#saveLayout')
 const extended=await stored()
 assert.equal(extended.length,100)
 assert.deepEqual(extended.slice(0,50),recent)
 assert.equal(new Set(extended.flat().map(q=>q.typed||q.symbol)).size,101)
 console.log('PASS legacy 50-screen layout retained, new assignments avoid existing custom tickers')

 expected[19][0].kind='unknown'
 await room.evaluate(([key,value])=>localStorage.setItem(key,JSON.stringify(value)),[storageKey,expected])
 await load()
 assert.equal(await find('#leftScreen .symbol').inputValue(),'BTC')
 assert.equal(await find('#screen20 .symbol').inputValue(),liveLayout[19][1])
 await room.evaluate(()=>Storage.prototype.setItem=()=>{throw new Error('Storage unavailable')})
 await click('#saveLayout')
 assert.match(await find('#layoutStatus').textContent(),/Could not save/)
 assert.deepEqual(errors,[])
 console.log('PASS invalid saved selections, denied write and no external connections before opt-in')
}finally{await browser.close()}
