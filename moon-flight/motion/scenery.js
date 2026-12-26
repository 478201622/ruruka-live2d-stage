// A viewing target is a point in the live town, never a screen-space
// orbit. Only a deliberate pick reads back scene depth.
import {add,blend,dist,flat,clamp} from '../sim.js'
import {shows} from '../revel/program.js'
import {clearSight} from '../revel/visibility.js'
import {rooftops} from '../rooftops.js'

const up=[0,0,1]
const sights=[
 {id:'torii',name:'海上鸟居',p:[0,-72.01,8.2],radius:12},
 ...shows.map(s=>({id:s.id,name:s.act,p:add(s.p,up,clamp(s.aim||1.28,.8,3.4)),
    radius:s.large?7.5:4.9,show:true})),
 ...rooftops.filter(r=>!['torii','apron','bridge'].includes(r.id)).map(r=>({
    id:r.id,p:r.p,name:r.name,radius:r.id==='hat'?8:6.8})),
]
function sightRay(v,u,t){
 const dx=(u*2-1)*v.invl[0],dy=(1-t*2)*v.invl[1]
 return v.F.map((n,i)=>n+dx*v.R[i]+dy*v.U[i])
}

export function selectView(sky,from,uv=null){
 const v=sky.view
 if(!v)return null
 const [u,t]=uv||[.5,.43]
 const ray=sightRay(v,u,t)
 const depth=uv?sky.distanceAt(u,t):Infinity
 let subject=null,best=Infinity
 for(const s of sights){
   const d=flat(s.p,from)
   if(d<1.2||d>76)continue
   const z=v.F.reduce((a,b,i)=>a+b*(s.p[i]-v.eye[i]),0)
   if(z<1||z>depth+Math.min(5,s.radius*.62))continue
   const miss=dist(add(v.eye,ray,z),s.p)
   const halo=uv?Math.min(s.radius*.53,Math.max(s.show&&s.radius>7?2.55:1.2,z*.057)):z*.34
   if(miss>halo)continue
   // The gate spans a wider angle than its centre. On the approach it
   // must win over a small stage seen through it on the opposite shore.
   const aim=(miss-(uv?0:s.id==='torii'?5:s.show?1.2:1))/z+d*.0023
   if(aim>=best)continue
   const front=blend(s.p,v.eye,Math.min(.4,(s.show?.52:2.2)/z))
   if(!clearSight(sky.city,v.eye,front))continue
   best=aim;subject=s
 }
 if(subject)return subject
 // Outside a named show the exact visible roof, tree, lantern or water
 // pixel can serve as the centre. Empty sky and the pilot are not targets.
 const q=add(v.eye,ray,uv?depth:sky.distanceAt(u,t))
 const d=flat(q,from)
 if(!q.every(Number.isFinite)||d<1.3||d>76||q[2]<-.16||q[2]>60)return null
 return {name:sky.locationTitle(q)||'眼前风景',p:q,radius:clamp(.54*d,4.3,8)}
}

// Intersect the water plane before checking the discrete bank and depth.
// The existing town effect dispatches the fish and wakes nearby lamps.
export function skimTap(sky,p,u,t){
 const v=sky.view
 if(!v)return false
 const ray=sightRay(v,u,t)
 if(ray[2]>=-.015)return false
 const depth=(.04-v.eye[2])/ray[2]
 const q=add(v.eye,ray,depth)
 if(depth<=0||dist(q,p)>26||depth>sky.distanceAt(u,t)+.17)return false
 return sky.town.tapWater(q)
}
