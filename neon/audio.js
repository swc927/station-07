import {analyserBands} from './fft.js'
import track from '../assets/score.mp3'

export function createPlayer(button,slider,icons,notify){
 const audio=new Audio(track),bands=new Uint8Array(128)
 audio.loop=true
 let ctx,read,gain
 function update(){
  button.querySelector('i').innerHTML=audio.paused?icons.play:icons.pause
  button.ariaLabel=audio.paused?'Play Night Relay':'Pause Night Relay'
  button.title=button.ariaLabel+' (M)'
  button.setAttribute('aria-pressed',!audio.paused)
 }
 function volume(){if(gain)gain.gain.setTargetAtTime(slider.value/100,ctx.currentTime,.018)}
 slider.oninput=volume
 audio.onplay=audio.onpause=update;update()
 async function toggle(){
  if(!audio.paused){audio.pause();return}
  try{
   if(!ctx){
    ctx=new AudioContext()
    const fft=ctx.createAnalyser()
    read=analyserBands(fft,ctx.sampleRate)
    gain=ctx.createGain();volume()
    ctx.createMediaElementSource(audio).connect(fft).connect(gain).connect(ctx.destination)
   }
   if(ctx.state==='suspended')await ctx.resume()
   await audio.play()
  }catch{notify('Audio unavailable. Try opening Relay 09 in Chrome.')}
 }
 button.onclick=toggle
 return {toggle,read(){
  if(read&&!audio.paused)read(bands)
  else {bands.fill(0);bands.peakHz=0}
  return bands
 }}
}
