import {coords,flat,smooth} from '../sim.js'
import {tideSite,tideLocal,slopeEnd,tideRadius,sandHeight} from './tide-sites.js'
import {openTide,onTideBank,tideFootprint,tideRay} from './tide-paths.js'
import {tidalMoorings} from './tide-lamps.js'

// Ambient light comes from the existing harbour. This state only owns the
// temporary walk surface, brief splashes, and the shells still on the sand.
export function tideScene(paths,bay){
 let restore=null,remaining=[],picked=[],started=null,lastTime=null,lastFoot=null
 let ripples=[],lamps
 function set(next){
   if(!next?.active){
     if(restore){
       restore()
       lamps?.close();lamps=null
       restore=null
       remaining=[];picked=[];ripples=[]
       started=lastTime=lastFoot=null
     }
     return
   }
   const keys=new Set(next.taken||[])
   if(!restore){
     restore=openTide(paths)
     lamps=tidalMoorings(paths.tideLamps)
   }
   else if(lastTime!==null)for(const shell of remaining){
     if(keys.has(shell.id))picked.push({shell,at:lastTime})
   }
   remaining=tideSite.shells.filter(s=>!keys.has(s.id))
 }
 function footsteps(t,dt,w){
   if(!w?.p||w.actor?.aboard||!w.steps||!onTideBank(w.p)){
     lastFoot=null
     return
   }
   const prev=lastFoot
   lastFoot={p:w.p.slice(),lifted:w.steps.map(k=>k.u>0)}
   if(!prev||!w.amount||w.landing?.air)return
   const d=flat(prev.p,w.p)
   if(d<.0001||d>Math.min(1.97,dt*7+.1))return
   // A real foot plant supplies both timing and position. Standing, frozen
   // photos, teleports and a second reflection pass make no new waves.
   w.steps.forEach((k,i)=>{
     if(!prev.lifted[i]||k.u>0)return
     const [u,v]=tideLocal(coords(w.p,w.yaw,k.forward,-k.lateral))
     const r=tideRadius(u,v)
     if(r>.943||u<slopeEnd&&Math.abs(v)<1.21)return
     const h=sandHeight(u,v,r)
     ripples.push({u,v,h,at:t,side:k.side,run:w.run||0})
     if(ripples.length>16)ripples.shift()
   })
 }
 function sample(t,dt=0,w,calm=false){
   if(!restore)return null
   // The first visit can be a walk from the tea room. Start the retreat as
   // the headland comes into sight instead of spending it behind a wall.
   if(started===null&&(!w?.p||flat(tideSite.beach,w.p)<51))
     started=t-(w?.p&&tideFootprint(w.p)?3.6:0)
   if(dt>0){
     lastTime=t
     footsteps(t,dt,w)
     while(ripples.length&&t-ripples[0].at>1.429)ripples.shift()
     while(picked.length&&t-picked[0].at>1.131)picked.shift()
   }else if(lastTime===null)lastTime=t
   const age=started===null?0:Math.max(0,t-started)
   const open=calm?1:smooth(age/3.51)
   lamps?.draw(open)
   return {bay,time:t,age,open,shells:remaining,
     steps:ripples.map(q=>({...q,age:t-q.at})),picked:picked.map(q=>({shell:q.shell,age:t-q.at}))}
 }
 const blocked=p=>!!restore&&tideFootprint(p)&&((paths.cell(...p)>>10)<9||
   p[2]!=null&&p[2]<paths.height(...p)-.31)
 return {site:tideSite,set,sample,blocked,onBank:onTideBank,
   get active(){return !!restore},
   remaining:()=>remaining.slice(),
   hit:(origin,direction,maxDistance)=>restore?tideRay(paths,origin,direction,maxDistance):null}
}
