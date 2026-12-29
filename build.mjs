import {build} from 'esbuild'
import {mkdir, readFile, writeFile} from 'node:fs/promises'
const result=await build({entryPoints:['src/main.js'],platform:'browser',target:'es2021',format:'iife',bundle:true,write:false,minify:true,legalComments:'inline',loader:{'.png':'dataurl','.mp3':'dataurl'}})
const script=result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
const fonts=[["Orbitron","orbitron",800],["Space","space-grotesk",600],["Mono","ibm-plex-mono",400]]
let faces='',licenses=await readFile("node_modules/three/LICENSE","utf8")
for(const [family,font,weight] of fonts){
 const dir='node_modules/@fontsource/'+font
 const data=await readFile(dir+'/files/'+font+'-latin-'+weight+'-normal.woff2')
 faces+='@font-face{font-family:'+family+';src:url(data:font/woff2;base64,'+data.toString('base64')+') format("woff2");font-display:swap}'
 licenses+='\n'+await readFile(dir+'/LICENSE','utf8')
}
const poster=await readFile('assets/poster.jpg')
const html=(await readFile('src/page.html','utf8')).replace('POSTER',()=>'data:image/jpeg;base64,'+poster.toString('base64')).replace('/*FONTS*/',()=>faces).replace('<!--LICENSES-->',()=>'<!--'+licenses+'-->').replace('<!--BUNDLE-->',()=>'<script>'+script+'</script>')
await mkdir('dist',{recursive:true})
await writeFile('dist/Station-07.html',html)
console.log('Station 07 · bundled', (Buffer.byteLength(html)/1048576).toFixed(2),'MiB')
