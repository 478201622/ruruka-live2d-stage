// On the ferry gallery the east facade faces the shooting range. The
// confectioner is on the way back to the goldfish bowl, south of the alley.
import {angle,clamp,coords,rad,tilt} from '../sim.js'

const counters=[
 // key, sign, centre, heading into the cabinet, half-width, height, aim
 ['fortune','おみくじ処',-17.57,55.82,90,1.29,2.79,1.45],
 ['capsule','星軌ガチャ',-17.57,52.76,90,1.02,2.81,1.38],
 ['snack','甘味屋台・月見亭',-26.32,43.45,270,1.51,2.81,1.21]
]
export function marketSites(city){
 const sites={}
 for(const [key,name,x,y,yaw,width,height,h] of counters){
   const origin=[x,y,city.height(x,y)]
   const toWorld=(u,z,d=0)=>coords(origin,yaw,d,u,z)
   const p=toWorld(-.76,0,-2.23),aim=toWorld(0,h,-.35)
   p[2]=city.height(...p)
   sites[key]={key,id:'town.'+key,name,p,aim,facing:(angle(p,aim)+360)%360,
     yaw,pitch:-4,range:3.15,r:1.52,origin,toWorld,width,height,depth:.704}
 }
 return sites
}

// The models and the screen hints share one set of local resting positions.
const sweets=['mint_cone','sakura_taiyaki','candied_apple','seasalt_dango','osmanthus_jelly','star_shaved_ice']
const samples={
 snack:sweets.map((id,i)=>({id,x:(i-2.5)*.444,y:-.391,z:[1.161,1.1,1.177,1.144,1.092,1.147][i],r:.213})),
 fortune:[{id:'fortune',x:-.165,y:-.348,z:1.297,r:.32}],
 capsule:[{id:'capsule',x:.311,y:-.562,z:.815,r:.259}]
}
export function marketSamples(site){
 return (samples[site?.key]||[]).map(({id,x,y,z,r})=>({id,p:site.toWorld(x,z,y),r}))
}
export function counterLayout(key){return samples[key]}

// Frame the glass, paper and food on the left two thirds of the street,
// leaving the near shoulder in the foreground and room for the order slip.
export function marketCamera(site,aspect=16/9){
 const {toWorld}=site
 const ratio=clamp(aspect,.45,3)
 const side=site.width*.32*clamp((ratio-.75)/.45,0,1)
 // A small lateral offset clears the staff from the chute. A higher angle
 // at the sweets counter keeps all six samples above the guest's head.
 const machine=site.key==='capsule',food=site.key==='snack'
 const p=toWorld(machine?.622:food?.457:.341,food?2.981:2.126,-4.96)
 const focus=toWorld(side+.08,machine?1.355:1.436,0)
 const fov=Math.max(machine?37.271:35.2,Math.atan(Math.max(2.04,site.width*1.68)/(4.28*ratio))*2/rad)
 return {p,yaw:angle(p,focus),pitch:tilt(p,focus),roll:0,fov}
}

// Intersect the actual counter from any walking view, including its sides.
// u,v are normalised screen coordinates. An earlier city hit hides the stall.
export function marketHit(site,view,u,v,depth=Infinity){
 if(!site||!view||!(u>=0&&u<=1&&v>=0&&v<=1))return false
 const dx=(2*u-1)*view.invl[0],dy=(1-2*v)*view.invl[1]
 const ray=view.F.map((a,i)=>a+dx*view.R[i]+dy*view.U[i])
 // Axis-aligned in world space; both facades run north to south.
 const half=[site.depth,site.width,site.height*.5]
 let near=.04,far=depth+.04
 for(let i=0;i<3;i++){
   const delta=site.origin[i]+(i===2?half[i]:0)-view.eye[i]
   if(Math.abs(ray[i])<1e-7){
     if(Math.abs(delta)>half[i])return false
     continue
   }
   const a=(delta-half[i])/ray[i],b=(delta+half[i])/ray[i]
   near=Math.max(near,Math.min(a,b))
   far=Math.min(far,Math.max(a,b))
   if(near>far)return false
 }
 return near<=far
}
