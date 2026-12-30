// The legacy film export owns slots 0–7. Append new videos before the local file.
export const firstFilm=8
export const recordings=[
 {name:'charlotte',title:'Charlotte',caption:'Night · Drone montage',seconds:219,subject:0,day:0,bias:-.084,gain:1,fov:51},
 {name:'manhattan',title:'Manhattan',caption:'Day · Drone montage',seconds:301,subject:1,day:1,bias:.088,gain:.8,fov:51},
 {name:'earth',title:'Earth from ISS',caption:'One continuous shot',seconds:900,subject:2,day:0,bias:.119,gain:.42,fov:48},
 {name:'helene',title:'Hurricane Helene',caption:'ISS · Multiple cameras',seconds:618,subject:2,day:0,bias:-.135,gain:.91,fov:50},
 {name:'falcon',title:'Falcon Heavy',caption:'SpaceX · GOES-U',seconds:174,subject:0,day:1,bias:-.125,gain:.77,fov:59},
 {name:'mission',title:'To orbit',caption:'Launch & landings',seconds:617,subject:0,day:1,bias:-.115,gain:.87,fov:59}
]
export const localView=firstFilm+recordings.length
export const launchView=firstFilm+recordings.findIndex(clip=>clip.name==='falcon')
export const missionView=firstFilm+recordings.findIndex(clip=>clip.name==='mission')
export const chapters=[
 [21,'Liftoff'],[172,'Booster separation'],[267,'Second stage'],
 [423,'Entry burn'],[502,'Twin landings'],[532,'First orbit']
]
export function nextView(index){
 if(index===localView)return firstFilm
 if(index>=firstFilm)return firstFilm+(index-firstFilm+1)%recordings.length
 return Math.floor(index/4)*4+(index+1)%4
}
