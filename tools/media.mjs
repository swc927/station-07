import {readFile} from 'node:fs/promises'
import {spawnSync} from 'node:child_process'
function packetIndex(file,data){
 const p=spawnSync('ffprobe',['-v','error','-show_entries','packet=pts_time,pos,size,flags','-of','json',file],{encoding:'utf8'})
 if(p.status!==0)throw Error('Cannot index '+file)
 const packets=JSON.parse(p.stdout).packets.map(v=>[Math.round(24*Number(v.pts_time)),+v.pos,+v.size,v.flags.includes('K')])
 const offset=data.indexOf('avcC')+4
 if(offset<8||data[offset]!==1)throw Error('Missing AVC configuration')
 const length=data.readUInt32BE(offset-8)-8,codec='avc1.'+data.subarray(offset+1,offset+4).toString('hex')
 return {packets,offset,length,codec}
}
export async function recordings(film=false){
 const index={}
 const table={}
 for(const key of ['hk-day','hk-night','ny-day','ny-night','iss','orion']){
  const data=await readFile('assets/motion/'+key+'.mp4')
  if(film)index[key]=packetIndex('assets/motion/'+key+'.mp4',data)
  table[key]=data.toString('base64')
 }
 // The parent retains compressed bytes. Only the active view needs a decoder.
 return (film?'window.trackIndex='+JSON.stringify(index)+';':'')+'const filmData='+JSON.stringify(table)+';function recording(key){return filmData[key]}'
}
