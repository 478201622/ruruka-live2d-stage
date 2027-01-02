import {clamp,coords,dist,flat} from '../sim.js'
import {rooftops} from '../rooftops.js'
import {roll,distribution,species} from './catalog.js'
import {pick} from './sites.js'

export const reach=2.6,limit=18
export const inBand=z=>z>=12&&z<=56
const {sin,cos}=Math
const schoolSite=p=>{
 let id='sky',range=14
 for(const r of rooftops){
   const d=flat(p,r.p)
   if(d<range){range=d;id=r.id}
 }
 return id
}
// Set world coordinates once. The shoal never rotates with the camera.
// Fewer fish may spawn near tall structures. Don't make a catch through a wall.
export function shoals(origin,yaw,rules,seed,free=()=>true,whaleTrail=false){
 if(!inBand(origin[2]))return []
 const result=[]
 let whaleSeen=false
 for(let group=0;group<3;group++){
   const bearing=yaw+[0,26,-28][group]
   const center=coords(origin,bearing,[4.18,9.62,15.23][group],0,[0,1.35,-1.12][group])
   for(let j=0;j<5;j++){
     const index=j+group*5,bits=Math.floor(roll(seed,index+1)*4294967296)
     const side=[-1.21,1.25,-2.68,2.68,1.94][j],offset=j===0?0:roll(bits,1)*1.26
     const base=coords(center,bearing,offset,side,[.37,-.41,-.32,.56,1.16][j])
     base[2]=clamp(base[2],12.37,55.63)
     if(!free(base)||!free(coords(base,bearing,0,.66))||!free(coords(base,bearing,0,-.66)))continue
     const source={...rules,site:schoolSite(base),mode:'net',bait:'dango',z:base[2]}
     const choices=distribution(source)
     // The first guided sighting is still a moving fish. No access to the
     // whale unless this height and tonight's weather both allow it.
     const lead=whaleTrail&&index===0&&choices.find(c=>c.id==='s_glass_whale')
     let kind=(lead||pick(choices,roll(bits,3))).kind
     if(kind==='s_glass_whale'){
       if(whaleSeen)kind=choices.find(c=>c.kind!=='s_glass_whale').kind
       whaleSeen=true
     }
     const hue=species[kind].color
     const pigment=[1,3,5].map(i=>parseInt(hue.slice(i,i+2),16)/255)
     result.push({index,group,base,yaw:bearing,lead:!!lead,phase:roll(bits,2)*6.28,seed:bits,source,kind,pigment,
       length:(kind==='s_glass_whale'?1.55:.76)+roll(bits,7)*.29})
   }
 }
 return result
}
export function drift(pond,t){
 return pond.map(q=>{
   const a=t*.61+q.phase,b=t*.94+q.phase
   // The guided whale rocks gently in a sideways current. It remains
   // visible long enough to line up the net, even on an unsteady approach.
   const p=q.lead?coords(q.base,q.yaw,.24*cos(a),-.21+.27*sin(a),.15*sin(b)):
     coords(q.base,q.yaw,.46*cos(a),.59*sin(a),.28*sin(b))
   if(q.kind==='s_glass_whale')p[2]=Math.max(40.01,p[2])
   if(q.kind==='s_paper_minnow')p[2]=Math.min(28,p[2])
   if(q.kind==='s_cloud_puff')p[2]=clamp(p[2],28,45)
   const turn=q.lead?Math.PI*.5+.26*sin(a):Math.atan2(.59*cos(a),-.46*sin(a))
   const angle=q.yaw*Math.PI/180+turn
   return {...q,p,angle,pitch:(q.lead?.115:.29)*cos(b)}
 })
}
// The finder owns a separate clock. Keep the net arc and the caught fish
// at the chosen instant while surrounding fish swim in live-scene mode.
export function photoSchool(shoal,elapsed){
 const time=shoal.time+elapsed
 if(!elapsed)return {...shoal,lock:null}
 const fish=drift(shoal.fish,time)
 if(shoal.pull)fish[fish.length-1]=shoal.fish.at(-1)
 return {...shoal,fish,time,lock:null}
}
export function closest(school,p,towards=()=>true){
 let best=null
 for(const fish of school){
   const range=dist(fish.p,p)
   if((!best||range<best.range)&&towards(fish.p))best={fish,range}
 }
 return best
}
export function lockOn(school,p){
 const goal=closest(school,p)
 return goal?.range<=reach?goal:null
}
