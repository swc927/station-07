import assert from 'node:assert/strict'
import {launch} from './browser.mjs'

const base=new URL(process.argv[2]||'https://swc927.github.io/station-07/')
const browser=await launch()
try{
 const page=await browser.newPage({viewport:{width:1440,height:810}})
 const errors=[],media=new Set(),external=[]
 page.setDefaultTimeout(90000)
 page.on('pageerror',e=>errors.push(e.message.slice(0,150)))
 page.on('websocket',ws=>external.push(new URL(ws.url()).origin))
 page.on('request',req=>{
  const u=new URL(req.url())
  if(u.protocol.startsWith('http')&&u.origin!==base.origin)external.push(u.origin)
 })
 page.on('response',res=>{
  const u=new URL(res.url())
  if(res.status()>=400)errors.push([res.status(),u.pathname])
  if(u.pathname.endsWith('.mp4'))media.add(u.pathname.split('/').at(-1))
 })
 await page.goto(base.href,{waitUntil:'commit'})
 const f=await (await page.waitForSelector('#room')).contentFrame()
 const waitRoom=id=>f.waitForSelector('body[data-room="'+id+'"][data-ready]',{state:'attached'})
 const click=s=>f.locator(s).click()
 await waitRoom('neon')
 await f.waitForFunction(()=>document.body.dataset.footage==='playing'&&+document.querySelector('#timeline').value>1)
 assert.equal(await f.locator('#nowShowing').textContent(),'To orbit')
 assert.deepEqual([...media],['mission.mp4'])
 console.log('PASS launch in browser with only the selected recording requested')
 console.log('Seeking to the landing sequence')
 await click('#openChapters');await click('[data-cue="502"]')
 await f.waitForFunction(()=>+document.querySelector('#timeline').value>502.5)
 console.log('PASS playhead advanced after seeking')
 await click('#windowView')
 await click('#marketButton')
 assert.equal(await f.locator('#markets output[data-state=off]').count(),2)
 await click('#markets .disc')
 await click('#chooseView')
 assert.equal(await f.locator('#viewList .group button').count(),14)
 console.log('PASS market panel and thumbnails')
 await click('[data-env="6"]')
 await f.waitForFunction(()=>document.body.dataset.footage==='playing')
 assert(media.has('iss.mp4'))
 console.log('PASS chapter seek, opt-in market controls, gallery and legacy video')
 for(const room of ['classic','src','sky','neon']){
  await click('#chooseRoom');await click('#destinations button[data-room="'+room+'"]')
  await waitRoom(room)
  console.log('PASS room',room)
 }
 assert.deepEqual(external,[])
 assert.deepEqual(errors,[])
 console.log('PASS no third-party connections or page errors')
}finally{await browser.close()}
