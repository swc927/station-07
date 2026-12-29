// Dense low-frequency resolution, then progressively wider groups of FFT samples.
// Display the strongest non-DC frequency in Hz. Label rates use the active audio context.
export function analyserBands(analyser,sampleRate){
 analyser.fftSize=2048
 analyser.minDecibels=-88
 analyser.maxDecibels=-12
 analyser.smoothingTimeConstant=.62
 const raw=new Float32Array(analyser.frequencyBinCount)
 const edges=Array.from({length:129},(_,i)=>Math.round(1+127*i/128+896*(i/128)**3))
 return (out=new Uint8Array(128))=>{
  analyser.getFloatFrequencyData(raw)
  let max=-Infinity,peak=1
  for(let i=0;i<128;i++){
   let top=-Infinity
   for(let j=edges[i];j<edges[i+1];j++){
    const level=raw[j]
    if(level>max){max=level;peak=j}
    top=Math.max(level,top)
   }
   out[i]=Math.round(255*Math.max(0,Math.min(1,(top+88)/76)))
  }
  out.peakHz=Math.round(peak*sampleRate/analyser.fftSize)
  return out
 }
}
