// Positions and look targets in metres, vertical field in degrees, then skyline defocus.
export const views=[
 [2.64,1.49,1.14,.477,1.154,-.699,32.8,.83],
 [.015,1.388,-.356,0,1.233,-1.17,71,.88],
 [1.74,1.406,.471,1.36,1.205,-.89,43,.92],
 [3.106,1.76,2.438,0,1.26,-.65,57,.0],
 [1.32,1.37,-.645,.019,1.243,-.208,38,.84]
]
// A phrase is four bars at 128 BPM. Matched cuts keep the camera out of the furniture.
export const shots=[
 [views[0],[2.41,1.404,1.36,.43,1.17,-.71,32.7,.72],0,3.4],
 [[1.57,1.402,-.366,0,1.25,-.22,36,.87],[1.23,1.33,-.648,.0,1.29,-.218,34,.8],0],
 [[.56,1.48,.37,.175,1.21,-1.12,53,.6],[.405,1.38,.32,.115,1.23,-1.15,49,.85],0,1.2],
 [[1.15,1.289,.25,1.36,1.235,-.89,47,.9],[1.9,1.485,.193,1.35,1.223,-.89,44,.81],0,2.25],
 [[.149,1.246,-.42,.017,1.236,-1.15,41,.85],[-.111,1.255,-.423,-.012,1.243,-1.15,41,.85],1],
 [[2.15,1.58,.187,1.356,1.17,-.89,38,.83],[1.31,1.58,.132,1.36,1.18,-.89,43,.92],1,1.65],
 [[.476,1.08,-.337,.021,.823,-.588,35,.82],[.422,.944,-.485,-.02,.825,-.62,33,.82],1],
 [[-2.87,1.68,-2.49,.065,1.25,-.56,53,.12],[-2.67,1.594,-1.4,.064,1.239,-.55,49,.21],1],
 [[2.14,1.49,.14,1.36,1.16,-.89,39,.68],[1.47,1.842,.158,1.365,1.12,-.89,38,.78],2,2.37],
 [[.563,1.321,-.332,.57,1.23,-1.111,49,.54],[.175,1.392,-.29,.12,1.243,-1.145,52,.72],2,1.46],
 [[2.92,1.777,2.361,-.39,1.52,-.7,55,.012],[2.58,1.62,2.051,-.107,1.32,-.97,48,.21],0],
 [[2.58,1.62,2.051,-.107,1.32,-.97,48,.21],views[0],0,1.65]
]
export const interpolate=(a,b,x)=>a.map((n,i)=>n+(b[i]-n)*x)
export function film(t){
 const u=(t%90)/7.5,i=Math.floor(u),f=u-i
 const [from,to,mode,start]=shots[i]
 const run=(f*7.5-start)/3.75
 return {pose:interpolate(from,to,.68*f+.32*f*f*(3-2*f)),mode,progress:run>=0&&run<=1?run:-1}
}
export function setPose(camera,pose,fit=true){
 const [x,y,z,a,b,c,f,blur]=pose
 camera.position.set(x,y,z);camera.lookAt(a,b,c)
 camera.fov=fit?Math.min(103,360/Math.PI*Math.atan(Math.tan(f*Math.PI/360)*Math.max(1,1.72/camera.aspect))):f
 camera.updateProjectionMatrix();return blur
}
export function step(p,dx,dz){
 const clamp=(v,min,max)=>Math.min(max,Math.max(min,v))
 const allowed=(x,z)=>!(Math.abs(x)<2.025&&z> -1.834&&z<-.21)&&!(Math.abs(x)<.532&&z>-.5&&z<.56)
 const x=clamp(p.x+dx,-3.83,3.45),z=clamp(p.z+dz,-3.19,2.755)
 if(allowed(x,p.z))p.x=x
 if(allowed(p.x,z))p.z=z
}
