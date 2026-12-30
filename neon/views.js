import {recordings,firstFilm,localView,missionView} from './recordings.js'
// Indices 0–7 are also used by the original film exporter.
const catalog=[
 ['Victoria Harbour','harbour','Hong Kong · Panorama'],
 ['Earth orbit','orbit','Satellite imagery'],
 ['Carina Nebula','carina','Webb · Cosmic Cliffs'],
 ['Milky Way','galaxy','360° panorama'],
 ['Hong Kong','hk-night','City time-lapse','8s'],
 ['New York','ny-day','City time-lapse','20–22s'],
 ['ISS aurora','iss','Orbital time-lapse','38s'],
 ['Orion Nebula','orion','Simulated flight','35s'],
 ...recordings.map(({title,name,caption,seconds})=>[title,name,caption,clock(seconds)]),
 ['My video']
]
export const viewName=i=>catalog[i][0]
const byId=id=>document.getElementById(id)
export function installChooser(select,onFile,stop){
 const dialog=byId('viewList')
 for(const [index,[label,key,caption,duration]] of catalog.slice(0,localView).entries()){
  const button=document.createElement('button'),pic=new Image()
  button.dataset.env=index
  pic.src='views/'+key+'.jpg';pic.alt=''
  const title=document.createElement('b'),detail=document.createElement('small')
  title.textContent=label;detail.textContent=caption
  button.append(pic,title,detail)
  if(duration){
   const length=document.createElement('span')
   length.textContent=duration;button.append(length)
  }
  const grid=byId(index>=firstFilm?'longGrid':index>=4?'motionGrid':'originalGrid')
  if(index===missionView){button.className='featured';grid.prepend(button)}
  else grid.append(button)
 }
 byId('myVideo').dataset.env=localView
 dialog.querySelectorAll('[data-env]').forEach(button=>button.onclick=()=>{
  select(+button.dataset.env);dialog.close()
 })
 byId('chooseView').onclick=()=>{
  stop();dialog.showModal();dialog.scrollTop=0
 }
 const input=byId('myFile')
 byId('pickFile').onclick=()=>input.click()
 input.onchange=()=>{
  const file=input.files[0]
  input.value=''
  if(!file)return
  onFile(file)
  const local=byId('myVideo')
  local.hidden=false;local.textContent=file.name
  select(localView);dialog.close()
 }
}
export function clock(seconds){
 const total=Math.floor(seconds)
 return Math.floor(total/60)+':'+String(total%60).padStart(2,'0')
}
