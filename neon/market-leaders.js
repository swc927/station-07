import {number} from './market-list.js'
import {price,percent} from './market-art.js'

// Rank only fresh, comparable 24-hour changes on this visitor's screens.
// Repeated watchlist symbols contribute once. Ties keep the earlier screen.
export function rankMarkets(screens,describe){
 const unique=new Map()
 for(const [index,slots] of screens.entries())for(const slot of slots){
  const q=describe(slot)
  if(q.status!=='LIVE'||q.provider!=='Kraken'||q.period!=='24H'||!q.quote?.open||
     !Number.isFinite(q.quote.change)||!Number.isFinite(q.quote.price)||q.quote.price<=0)continue
  const old=unique.get(q.symbol)
  if(!old||q.quote.time>old.quote.time)unique.set(q.symbol,{...q,index})
 }
 const rows=[...unique.values()]
 const change=q=>q.quote.change
 const top=(filter,score)=>rows.filter(filter).sort((a,b)=>score(b)-score(a)||a.index-b.index).slice(0,10)
 return {
  total:rows.length,up:rows.filter(q=>change(q)>0).length,down:rows.filter(q=>change(q)<0).length,
  gainers:top(q=>change(q)>0,change),losers:top(q=>change(q)<0,q=>-change(q)),
  movers:top(q=>change(q)!==0,q=>Math.abs(change(q)))
 }
}

export function installLeaders(screens,describe,{straighten,read,showWall,connect,beacons}){
 const $=id=>document.getElementById(id),dialog=$('leaders')
 const leaders=['gainers','losers','movers']
 const hints={gainers:'No gains yet',losers:'No declines yet',movers:'No price changes yet'}
 const saved=new Map()
 function updateList(parent,rows,small){
  const keep=[]
  for(const q of rows){
   const id=parent.id+'-'+q.symbol
   let item=saved.get(id)
   if(!item){
    item=document.createElement('button')
    item.className='leaderRow'
    for(const tag of ['small','strong','span','b'])item.append(document.createElement(tag))
    item.onclick=()=>{
     dialog.close()
     read(Number(item.dataset.screen)-1)
    }
    saved.set(id,item)
   }
   const gain=q.quote.change>0
   const fields=[small?(gain?'Top gainer':'Top loser'):'#'+number(q.index),q.symbol,price(q.quote.price),percent(q.quote.change)]
   fields.forEach((v,i)=>{if(item.children[i].textContent!==v)item.children[i].textContent=v})
   item.dataset.sign=gain?'up':'down'
   item.dataset.screen=q.index+1
   item.title='Zoom to screen '+number(q.index)+' · '+q.name+' · '+q.market
   item.setAttribute('aria-label',item.title+' · '+fields[2]+' · '+fields[3])
   keep.push(item)
  }
  for(const node of [...parent.children])if(!keep.includes(node))node.remove()
  for(const [i,node] of keep.entries())if(parent.children[i]!==node)parent.insertBefore(node,parent.children[i]||null)
  if(!small&&keep.length===0)parent.dataset.message=hints[parent.id]
 }
 let timer
 function refresh(){
  clearTimeout(timer);timer=null
  const data=rankMarkets(screens,describe)
  const first=[data.gainers[0],data.losers[0]].filter(Boolean)
  beacons.show(first,screens.some(slots=>slots.some(q=>q.stop||q.trial)))
  updateList($('leadersNow'),first,true)
  $('leadersNow').hidden=first.length===0
  if(dialog.open){
   $('rising').textContent=data.up+' rising'
   $('falling').textContent=data.down+' falling'
   $('ranked').textContent=data.total+' quoted'
   $('leadersHint').textContent=data.total?
    'Your active Kraken USD pairs • 24h change • Select a row to zoom':
    'Connect live markets to see the 24-hour rankings for your screens.'
   for(const key of leaders)updateList($(key),data[key],false)
  }
  for(const [id,node] of saved)if(!node.isConnected)saved.delete(id)
 }
 function open(){
  straighten()
  dialog.showModal()
  dialog.scrollTop=0
  refresh()
 }
 $('hud').append($('leaderDock'))
 $('leadersButton').onclick=$('wallLeaders').onclick=open
 $('leadersConnect').onclick=connect
 $('wallShortcut').onclick=()=>showWall(true,0)
 return {
  update(){timer??=setTimeout(refresh,600)},
  refresh
 }
}
