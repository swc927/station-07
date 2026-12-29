import {frameTrack} from './frame-track.js'
import { analyserBands } from './fft.js'
import {createStage,pose} from './stage.js'
import {reel} from './reel.js'
import score from '../assets/score.mp3'
const canvas=document.getElementById('world')
const scene=createStage(canvas,frameTrack)
const fps=24,secs=90
async function start(){
 const ctx=new OfflineAudioContext(1,48000*secs,48000)
 const data=await ctx.decodeAudioData(await (await fetch(score)).arrayBuffer())
 const mix=ctx.createBufferSource();mix.buffer=data
 const bins=new Uint8Array(128),all=[],fft=ctx.createAnalyser()
 const read=analyserBands(fft,ctx.sampleRate)
 mix.connect(fft).connect(ctx.destination);mix.start()
 for(let n=0;n<secs*fps;n++)ctx.suspend(n/fps).then(()=>{all.push(read());ctx.resume()})
 await ctx.startRendering()
 console.log('FFT',all.length,Math.max(...all[22]))
 const feed=async(t,v)=>{
  const {shot,p,mode,scan,day,env,outside,tape}=reel(t)
  await scene.movie.cue(env,day,tape)
  pose(scene.camera,...shot)
  scene.render(t,p,v,mode,scan,null,false,day,env,outside)
 }
 while(!scene.ready())await new Promise(r=>requestAnimationFrame(r))
 await feed(0,bins)
 await new Promise(r=>setTimeout(r,350))

 window.record=async()=>{
  let chunks=[],error=null
  const config={codec:'avc1.640028',height:canvas.height,width:canvas.width,bitrate:19300000,framerate:fps,avc:{format:'annexb'},hardwareAcceleration:'prefer-hardware',latencyMode:'realtime'}
  const check=await VideoEncoder.isConfigSupported(config);console.log('Config',check.supported,canvas.width,canvas.height)
  if(!check.supported)config.hardwareAcceleration='no-preference'
  const encoder=new VideoEncoder({output:chunk=>{let b=new Uint8Array(chunk.byteLength);chunk.copyTo(b);chunks.push(b)},error:e=>{error=e}})
  encoder.configure(config)
  for(let n=0;n<secs*fps;n++){
   if(error)throw error
   if(encoder.encodeQueueSize>4)await new Promise(cb=>encoder.addEventListener('dequeue',cb,{once:true}))
   await feed(n/fps,all[n])
   const frame=new VideoFrame(canvas,{timestamp:Math.round(n*1e6/fps)})
   encoder.encode(frame,{keyFrame:n%(fps*2)===0});frame.close()
   if(n%48===47){
    await encoder.flush()
    const blob=new Blob(chunks)
    const b64=await new Promise(cb=>{let r=new FileReader;r.onload=()=>cb(r.result.split(',')[1]);r.readAsDataURL(blob)})
    await window.chunk(b64)
    chunks=[];if(!((n+1)%240))console.log('Rendered',n+1,'of',secs*fps)
   }
  }
  await encoder.flush();encoder.close()
 }
 document.body.dataset.ready=1
}
start().catch(e=>console.error(e.message,e.stack))
