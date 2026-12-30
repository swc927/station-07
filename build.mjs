import {recordings as longFilms} from './neon/recordings.js'
import {recordings} from './tools/media.mjs'
import {build} from 'esbuild'
import {createReadStream} from 'node:fs'
import {copyFile, mkdir, readFile, readdir, unlink, writeFile} from 'node:fs/promises'
const online=process.argv.includes('--web')
const output=online?'dist/site':'dist/Horizon-Mission',views=output+'/views'
const assetType=online?'file':'dataurl'
await mkdir(views,{recursive:true})
const fonts={
 neon:[['Orbitron','orbitron',800],['Space','space-grotesk',600],['Mono','ibm-plex-mono',400]],
 sky:[['Cinzel','cinzel',600],['Manrope','manrope',600],['Cormorant','cormorant-garamond',600]]
}
fonts.src=fonts.classic=fonts.neon
const list=[['neon','Horizon Mission','Flight deck','motion.jpg','neon.html'],['classic','Relay 09','Orbital observatory','relay.jpg','neon.html'],['src','Station 07','Signal studio','poster.jpg','page.html'],['sky','Aerie','Sky garden','aerie.jpg','aerie.html']]
const choices=await Promise.all(list.map(async ([key,name,desc,jpg])=>{
 if(online){
  await copyFile('assets/'+jpg,views+'/'+jpg)
  return [key,name,desc,'views/'+jpg]
 }
 return [key,name,desc,'data:image/jpeg;base64,'+(await readFile('assets/'+jpg)).toString('base64')]
}))
const tools=(await readFile('switcher.html','utf8')).replace('ROOM_OPTIONS',()=>JSON.stringify(choices))
const rooms={},pool=[],tokens=new Map()
function intern(asset){
 if(asset.length<280)return asset
 if(!tokens.has(asset))tokens.set(asset,pool.push(asset)-1)
 return '__BYTES_'+tokens.get(asset)+'__'
}
for(const [i,[dir,name,desc,jpg,template]] of list.entries()){
 const result=await build({entryPoints:[dir+'/main.js'],platform:'browser',target:'es2021',format:'iife',bundle:true,write:false,minify:true,legalComments:'inline',outdir:output,assetNames:'media/[name]',loader:{'.jpg':assetType,'.png':assetType,'.mp3':assetType}})
 if(online){
  await mkdir(output+'/media',{recursive:true})
  for(const file of result.outputFiles)if(!file.path.endsWith('.js'))await writeFile(file.path,file.contents)
 }
 const code=result.outputFiles.find(file=>file.path.endsWith('.js')).text.replace(/<\/script/gi,'<\\/script')
 let faces='',licenses=await readFile('node_modules/three/LICENSE','utf8')
 for(const [family,font,weight] of fonts[dir]){
  const folder='node_modules/@fontsource/'+font
  const data=await readFile(folder+'/files/'+font+'-latin-'+weight+'-normal.woff2')
  faces+='@font-face{font-family:'+family+';src:url(data:font/woff2;base64,'+data.toString('base64')+') format("woff2");font-display:swap}'
  licenses+='\n'+await readFile(folder+'/LICENSE','utf8')
 }
 // Let scripts resolve media in the parent, keeping large maps out of the iframe markup.
 const scripts=(tools+'<script>'+code+'</script>').replace(/"data:[\w./+-]+;base64,[A-Za-z0-9+/]+=*"/g,str=>{
  const token=intern(str.slice(1,-1)),id=token.match(/^__BYTES_(\d+)__$/)
  return id?'parent.roomAsset('+id[1]+')':str
 })
 const markets=dir==='neon'?await readFile('neon/markets.html','utf8')+await readFile('neon/market-lens.html','utf8'):''
 const html=(await readFile(dir+'/'+template,'utf8')).replace('<!--MARKETS-->',()=>markets).replace('POSTER',()=>choices[i][3]).replace('/*FONTS*/',()=>faces)
 .replace('<body>','<body data-room="'+dir+'">').replace('<dl>','<dl><dt>Morning / night</dt><dd>T</dd>')
 .replace('<!--LICENSES-->',()=>'<!--'+licenses+'-->').replace('<!--BUNDLE-->',()=>scripts)
 rooms[dir]=html.replace(/data:[\w./+-]+;base64,[A-Za-z0-9+/]+=*/g,intern)
}
const films=longFilms.map(clip=>clip.name)
const filmParts={}
if(online){
 // Let the browser make byte-range requests directly to the selected MP4.
 for(const dir of ['motion','realtime']){
  for(const file of await readdir('assets/'+dir)){
   if(!file.endsWith('.mp4'))continue
   await copyFile('assets/'+dir+'/'+file,views+'/'+file)
   filmParts[file.slice(0,-4)]='views/'+file
  }
 }
 await writeFile(output+'/.nojekyll','')
}
// Each 4.5 MiB of MP4 becomes a 6 MiB local script. Leave the original movies embedded.
for(const file of await readdir(views)){
 if(films.some(name=>file.startsWith(name+'-'))&&/^[a-z]+-\d+\.js$/.test(file))await unlink(views+'/'+file)
}
for(const name of online?[]:films){
 const sizes=filmParts[name]=[]
 for await(const chunk of createReadStream('assets/realtime/'+name+'.mp4',{highWaterMark:4608*1024})){
  const file=views+'/'+name+'-'+sizes.length+'.js'
  await writeFile(file,"document.currentScript.accept('"+chunk.toString('base64')+"')\n")
  sizes.push(chunk.length)
 }
 if(!sizes.length)throw Error('Empty recording: '+name)
}
for(const file of await readdir('assets/thumbs')){
 if(file.endsWith('.jpg'))await copyFile('assets/thumbs/'+file,views+'/'+file)
}
await copyFile('CREDITS.md',output+'/CREDITS.md')
const shell=await readFile('collection.html','utf8')
const library=online?'window.movieSource=name=>filmParts[name]':await recordings()
const html=shell.replace('/*DATA*/',()=>library+';const filmParts='+JSON.stringify(filmParts)+',pool='+JSON.stringify(pool)+',rooms='+JSON.stringify(rooms).replaceAll('<','\\u003c'))
await writeFile(output+'/index.html',html)
console.log('Horizon Mission · four rooms · '+(Buffer.byteLength(html)/1048576).toFixed(2)+' MiB entry page · '+(online?Object.keys(filmParts).length+' streaming videos':Object.values(filmParts).flat().length+' video parts'))
