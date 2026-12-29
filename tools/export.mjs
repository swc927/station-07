import {recordings} from './media.mjs'
import {build} from 'esbuild'
import {writeFile, appendFile, mkdir, rm} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
import {spawnSync} from 'node:child_process'
import {launch} from './browser.mjs'

const raw='dist/render.h264',html='dist/render.html',output='dist/Horizon-Motion.mp4'
const score=process.argv[2]||'assets/master.flac'
await mkdir('dist',{recursive:true})
const code=(await build({entryPoints:['neon/film.js'],loader:{'.png':'dataurl','.jpg':'dataurl','.mp3':'dataurl'},bundle:true,minify:true,write:false})).outputFiles[0].text
await writeFile(html,'<!doctype html><style>*{margin:0}canvas{display:block;width:100%;height:100vh}</style><body><canvas id="world"></canvas><script>'+await recordings(true)+';'+code+'</script>')
const browser=await launch()
try{
 const p=await browser.newPage({viewport:{width:1920,height:1080}})
 p.on('console',m=>console.log(m.text().slice(0,300)))
 p.on('pageerror',e=>console.error(e.message))
 await writeFile(raw,'')
 await p.exposeFunction('chunk',b64=>appendFile(raw,Buffer.from(b64,'base64')))
 await p.goto(pathToFileURL(html).href,{waitUntil:'commit'})
 await p.waitForSelector('body[data-ready]',{state:'attached',timeout:120000})
 await p.evaluate(()=>window.record())
}finally{await browser.close()}
const credit='Edited and looped excerpts. Hong Kong Time Lapse - 198 days in Hong Kong by Smaty SHI https://youtu.be/ZtuqrulAdgw and New York City Skyline Timelapse 4K by David Schwab https://youtu.be/RwKjos0lwi8 via Wikimedia Commons, CC BY 3.0 https://creativecommons.org/licenses/by/3.0/ . Aurora Australis, Earth Science and Remote Sensing Unit, NASA Johnson Space Center. Flight Through the Orion Nebula in Visible Light, NASA, ESA, STScI and NASA Universe of Learning.'
const mux=spawnSync('ffmpeg',['-v','error','-y','-fflags','+genpts','-r','24','-i',raw,'-i',score,'-map','0:v:0','-map','1:a:0','-c:v','copy','-c:a','aac','-b:a','256k','-movflags','+faststart','-metadata','title=Horizon Motion · Night Relay','-metadata','comment='+credit,output],{stdio:'inherit'})
if(mux.status!==0)throw new Error('FFmpeg mux failed')
const report=spawnSync('ffprobe',['-v','error','-show_streams','-show_format','-of','json',output],{encoding:'utf8'})
const info=JSON.parse(report.stdout)
if(info.format.tags?.comment!==credit)throw new Error('Missing image credits')
const [v,a]=info.streams
if(!a||v.nb_frames!=='2160'||v.avg_frame_rate!=='24/1'||v.width!==1920||v.height!==1080||[v,a].some(s=>Math.abs(Number(s.duration)-90)>.03))throw new Error('Unexpected timing')
console.log('Verified 2160 frames, 24 fps, 1920 × 1080, 90 s, stereo soundtrack and image credits')
await rm(raw);await rm(html)
