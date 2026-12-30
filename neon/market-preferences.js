import {number,layout,liveLayout} from './market-list.js'

const storageKey='station-07.horizon.markets.v1'

export function validTicker(kind,provider,symbol){
 if(kind==='crypto')return /^[A-Z0-9]{1,12}$/.test(symbol)
 if(kind!=='stocks')return false
 return provider==='public'?/^(?:(?:NASDAQ|NYSE|AMEX):)?[A-Z]{1,6}(?:[.-][A-Z])?$/.test(symbol):
  /^[A-Z]{1,6}(?:[.-][A-Z])?$/.test(symbol)
}

export function installPreferences(screens,choices,fresh,$){
 const save=$('saveLayout'),forget=$('forgetLayout'),status=$('layoutStatus')
 // Whitelist the same fields in both directions. No feed state or credentials.
 function encode(layout){
  if(!Array.isArray(layout)||layout.length!==screens.length)return null
  const rows=[]
  for(const [i,slots] of layout.entries()){
   if(!Array.isArray(slots)||slots.length<1||slots.length>2)return null
   const screen=[]
   for(const slot of slots){
    const {kind,symbol,provider,typed}=slot||{}
    if(typeof kind!=='string'||!Object.hasOwn(choices,kind)||typeof symbol!=='string')return null
    if(provider!=='public'&&!(kind==='stocks'&&['twelve','massive'].includes(provider)))return null
    const choice={kind,symbol,provider}
    if(symbol==='custom'){
     choice.typed=typeof typed==='string'?typed.trim().toUpperCase():''
     if(!validTicker(kind,provider,choice.typed))return {error:'Check ticker on screen '+number(i)}
    }else if(!Object.hasOwn(choices[kind],symbol))return null
    screen.push(choice)
   }
   rows.push(screen)
  }
  return {rows,json:JSON.stringify(rows)}
 }
 let hasCopy=false,notice='Saves on this device'
 try{
  const saved=localStorage.getItem(storageKey)
  hasCopy=saved!==null
  if(hasCopy){
   const stored=JSON.parse(saved)
   // Extend 7.5 and 7.6 in memory. Keep both slots and reuse only unassigned
   // symbols, starting with the original preset order for the new screens.
   if(Array.isArray(stored)&&[20,50].includes(stored.length)){
    const used=new Set(stored.flat().map(q=>q?.symbol==='custom'?
     String(q.typed).trim().toUpperCase().split(':').pop():q?.symbol))
    const pool=[...layout.slice(stored.length),...liveLayout,
     ...Object.entries(choices).flatMap(([kind,symbols])=>Object.keys(symbols).map(symbol=>[kind,symbol]))]
    for(const [kind,symbol] of pool){
     if(stored.length===screens.length)break
     if(!used.has(symbol)){
      stored.push([fresh(kind,symbol)])
      used.add(symbol)
     }
    }
   }
   const restored=encode(stored)
   if(!restored?.rows)throw new Error('Invalid layout')
   restored.rows.forEach((slots,i)=>screens[i]=slots.map(row=>Object.assign(fresh(row.kind,row.symbol),row)))
   notice='Saved on this device'
  }
 }catch{
  if(!hasCopy){
   save.disabled=forget.hidden=true
   status.textContent='Device storage unavailable'
   return ()=>{}
  }
  notice='Saved layout unreadable'
 }
 let baseline=encode(screens).json,last
 function update(){
  const current=encode(screens)
  const state=current?.error||current?.json
  if(last===state)return
  last=state
  forget.hidden=!hasCopy
  save.disabled=!current?.json
  status.textContent=current?.error||(current?.json===baseline?notice:'Unsaved changes')
 }
 save.onclick=()=>{
  const current=encode(screens)
  if(!current?.json)return update()
  try{
   localStorage.setItem(storageKey,current.json)
   hasCopy=true
   baseline=current.json
   notice='Saved on this device'
   last=null
   update()
  }catch{status.textContent='Could not save on this device'}
 }
 forget.onclick=()=>{
  try{
   localStorage.removeItem(storageKey)
   hasCopy=false
   baseline=encode(screens)?.json
   notice='Saved copy removed'
   last=null
   update()
  }catch{status.textContent='Could not remove saved copy'}
 }
 return update
}
