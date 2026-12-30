import {projectScreen} from './project-screen.js'

// Keep the provider's display and links intact. The room never reads widget data
// or runs its scripts in the same origin as the private market controls.
const width=396,height=width*476/1120
const exchanges={SPY:'AMEX',JPM:'NYSE',V:'NYSE',DIS:'NYSE',KO:'NYSE'}
export function publicSymbol(symbol,preset){
 return preset?(exchanges[symbol]||'NASDAQ')+':'+symbol:symbol
}

function widget(symbol,split){
 const type=split?'single-quote':'mini-symbol-overview'
 const config={symbol,width:'100%',height:split?101:105,colorTheme:'dark',isTransparent:false,
  utm_medium:'widget_new',utm_campaign:type}
 if(!split)config.dateRange='1D'
 return tradingFrame(symbol,type,config,'market quote')
}
function tradingFrame(symbol,type,config,title){
 // Do not include local paths, query strings, keys or user input beyond the ticker.
 if(parent.location.protocol==='https:')config.utm_source=parent.location.hostname
 const frame=document.createElement('iframe')
 frame.title=symbol+' · TradingView '+title
 frame.referrerPolicy='strict-origin'
 frame.sandbox='allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox'
 frame.src='https://www.tradingview-widget.com/embed-widget/'+type+'/?locale=en#'+encodeURIComponent(JSON.stringify(config))
 return frame
}

export function publicScreen(panel,canvas){
 const preview=document.createElement('div'),layer=document.createElement('div')
 preview.className='marketFace'
 layer.className='quoteLayer'
 layer.hidden=true
 panel.prepend(preview)
 preview.append(canvas,layer)
 const frames=[]
 let scale=1,inPanel=true
 const resize=new ResizeObserver(([entry])=>{
  if(!entry.contentRect.width)return
  scale=entry.contentRect.width/width
  if(inPanel)layer.style.transform='scale('+scale+')'
 })
 resize.observe(preview)
 function sync(slots){
  const split=slots.length>1
  for(let i=0;i<2;i++){
   const symbol=slots[i]?.publicTicker
   const id=symbol&&symbol+(split?'/split':'/full')
   const top=28+i*70,rowHeight=split?70:140
   if(symbol){
    // Paint runs before every sync. Reopen only rows with provider widgets.
    const scale=canvas.width/width
    canvas.getContext('2d').clearRect(0,top*scale,canvas.width,rowHeight*scale)
   }
   if(id===frames[i]?.id)continue
   frames[i]?.frame.remove()
   frames[i]=null
   if(!id)continue
   const frame=widget(symbol,split)
   frame.style.top=top+'px'
   frame.height=split?rowHeight:105
   if(!split)frame.className='fullChart'
   layer.append(frame)
   frames[i]={id,frame}
  }
  const any=frames.some(Boolean)
  panel.querySelector('.tvCredit').hidden=!any
  if(!any)layer.hidden=true
  else if(inPanel)layer.hidden=false
 }
 function position(camera,face,showPanel){
  if(!frames.some(Boolean))return
  if(inPanel!==showPanel){
   inPanel=showPanel
   // Projected frames cannot take movement keys. Their links and controls
   // become interactive again when the screen editor opens.
   layer.inert=!inPanel
   const parent=inPanel?preview:document.body
   const before=inPanel?null:document.getElementById('world')
   // A state-preserving move keeps the existing provider connection alive in Chrome.
   if(parent.moveBefore)parent.moveBefore(layer,before)
   else parent.insertBefore(layer,before)
   if(inPanel){
    layer.removeAttribute('style')
    layer.style.transform='scale('+scale+')'
    layer.hidden=false
   }
  }
  if(!inPanel){
   if(face)projectScreen(layer,face,camera,width,height)
   else layer.hidden=true
  }
 }
 return {sync,position}
}

// Only a connected public row can open provider-owned chart and analysis frames.
export function analysisFrame(symbol,analysis){
 const type=analysis?'technical-analysis':'advanced-chart'
 const config={symbol,width:'100%',height:'100%',colorTheme:'dark',isTransparent:false,
  utm_medium:'widget_new',utm_campaign:type,...(analysis?
   {interval:'1D',showIntervalTabs:true,displayMode:'single'}:
   {autosize:true,interval:'D',timezone:'Etc/UTC',theme:'dark',style:'1',allow_symbol_change:false,
    hide_side_toolbar:true,hide_top_toolbar:false,save_image:false})}
 return tradingFrame(symbol,type,config,analysis?'technical analysis':'chart')
}
