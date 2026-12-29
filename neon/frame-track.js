import {VideoFrameTexture} from 'three'

// Export advances in exact frame steps. Decode one keyframe group at a time so
// rendering speed cannot change the motion or cause two frames to share a seek.
export function frameTrack(name,bytes){
 const {packets,offset,length,codec}=window.trackIndex[name]
 const texture=new VideoFrameTexture(),frames=new Map()
 let failure=null
 const decoder=new VideoDecoder({
  output(frame){frames.set(Math.round(frame.timestamp*24/1e6),frame)},
  error(e){failure=e}
 })
 decoder.configure({codec,description:bytes.subarray(offset,offset+length),hardwareAcceleration:'prefer-software'})
 function clear(){for(const frame of frames.values())frame.close();frames.clear()}
 async function seek(t){
  const n=Math.round(t*24)%packets.length
  if(!frames.has(n)){
   clear()
   let first=packets.findIndex(p=>p[0]===n)
   while(first>0&&!packets[first][3])first--
   for(let i=first;i<packets.length;i++){
    const [index,pos,size,key]=packets[i]
    if(i>first&&key)break
    decoder.decode(new EncodedVideoChunk({type:key?'key':'delta',timestamp:Math.round(index*1e6/24),data:bytes.subarray(pos,pos+size)}))
   }
   await decoder.flush()
   if(failure)throw failure
   if(!frames.has(n))throw new Error('Missing '+name+' frame '+n)
  }
  texture.setFrame(frames.get(n))
 }
 return {texture,seek,release(){decoder.close();clear();texture.dispose()}}
}
