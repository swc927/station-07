import { analyserBands } from './fft.js'
import track from '../assets/score.mp3'

export function player($,icon,notice){
 const audio=new Audio(track)
 audio.loop=true;audio.volume=.62
 const bars=$('wave').getContext('2d')
 const bins=new Uint8Array(128)
 let context,analyser,read
 function refresh(){
  const title=audio.paused?'Play music':'Pause music'
  $('play').innerHTML=icon(audio.paused?'play':'pause')
  $('play').setAttribute('aria-pressed',String(!audio.paused))
  $('play').title=title+' (Space)';$('play').setAttribute('aria-label',title)
 }
 audio.addEventListener('play',refresh);audio.addEventListener('pause',refresh)
 async function toggle(){
  try{
   if(!audio.paused){audio.pause();return}
   if(!context){
    context=new AudioContext()
    analyser=context.createAnalyser();read=analyserBands(analyser,context.sampleRate)
    context.createMediaElementSource(audio).connect(analyser).connect(context.destination)
   }
   if(context.state==='suspended')await context.resume()
   await audio.play()
  }catch{notice('Audio unavailable · try Chrome or Safari');refresh()}
 }
 function refreshVolume(){
  const silent=audio.muted||audio.volume===0
  $('mute').innerHTML=icon(silent?'quiet':'sound')
  $('mute').title=silent?'Unmute':'Mute';$('mute').setAttribute('aria-label',$('mute').title)
 }
 $('vol').oninput=()=>{audio.volume=+$('vol').value/100;audio.muted=false;refreshVolume()}
 $('mute').onclick=()=>{if(audio.volume===0){audio.muted=false;audio.volume=.62;$('vol').value=62}else audio.muted=!audio.muted;refreshVolume()}
 $('play').onclick=toggle
 function spectrum(){
  if(analyser&&!audio.paused)read(bins)
  else bins.fill(0)
  bars.clearRect(0,0,138,54)
  for(let i=0;i<23;i++){
   const h=audio.paused?4+Math.pow(Math.sin(.47*i+.35),2)*Math.abs(Math.cos(i*1.2))*28:Math.min(53,4+bins[Math.floor(i*i*.15)]*.21)
   bars.fillStyle=audio.paused?'#b6c5d488':'#ff4056'
   bars.fillRect(i*6,27-h/2,3,h)
  }
  return bins
 }
 return {toggle,spectrum,start:()=>{if(audio.paused)toggle()},time:()=>audio.currentTime}
}
