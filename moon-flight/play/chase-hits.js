import {clamp,dist} from '../sim.js'
import {clearSight} from '../revel/visibility.js'
import {worldPoint} from './chase-path.js'

export const hitRadius=Object.freeze({lamp:1.18,fog:1.64,shadows:1.39,fuse:1.64,stars:1.55,halo:1.78})
export const teaRange=9.5

// Score the miss distance on the finite beam. Distinct fog bubbles can
// overlap from the bridge steps. Favour the centre under the reticle and
// break exact ties by depth. Real walls still stop the beam.
function strike(city,from,end,p,radius,range){
 const x=end[0]-from[0],y=end[1]-from[1],z=end[2]-from[2]
 const length=Math.hypot(x,y,z)
 if(length<.04||dist(from,p)>range+radius)return Infinity
 const t=((p[0]-from[0])*x+(p[1]-from[1])*y+(p[2]-from[2])*z)/(length*length)
 if(t<=0)return Infinity
 const u=clamp(t,0,Math.min(1,range/length))
 const q=[from[0]+u*x,from[1]+u*y,from[2]+u*z]
 const miss=dist(q,p)
 if(miss>radius||!clearSight(city,from,q)||!clearSight(city,q,p))return Infinity
 return miss+u*length*1e-6
}

export function shotIndices(run){
 const {phase,id,hits}=run
 let candidates
 if(phase==='lamp')candidates=[0,1]
 else if(phase==='fog')candidates=id==='owl'?[2]:[0,1,2]
 else if(phase==='shadows')candidates=[0,1,2]
 else if(phase==='fuse')candidates=[3]
 else if(phase==='stars')candidates=[hits.length]
 else return []
 return candidates.filter(i=>!hits.includes(i))
}

export function chaseTool(phase){
 return phase==='fog'||phase==='shadows'?'rain':'shine'
}

export function hitChase(run,event){
 const {tool,p}=event,{phase,id,air,city,targets}=run
 const from=event.from??[run.p[0],run.p[1],run.p[2]+(air?.12:1.16)]
 if(!worldPoint(from)||!worldPoint(p))return false
 const water=tool==='water'
 if(phase==='chase'&&id==='crane'){
   if(!air||tool!=='shine'&&!water)return false
   // The white wand has a long wind-up. Remember the illuminated halo at
   // cast time without earning anything. Test the final beam again on impact.
   const touches=point=>strike(city,from,p,point,hitRadius.halo,water?24:42)<Infinity
   const hit=touches(run.halo)||touches(run.target)
   if(event.type==='aim'){
     run.lock=!water&&hit?{p:run.halo.slice(),time:run.time}:null
     return !!run.lock
   }
   const lock=run.lock
   run.lock=null
   if(!hit&&!(lock&&!water&&run.time-lock.time<=3.4&&touches(lock.p)))return false
   run.stun=Math.max(run.stun,water?.85:2.5)
   run.slowEnd=run.time+run.stun
   return true
 }
 if(event.type!=='shot'||tool!==chaseTool(phase)&&!(phase==='shadows'&&water))return false
 if((phase==='shadows'||phase==='fuse'||phase==='stars')&&!air)return false
 let first=Infinity,index=-1
 for(const i of shotIndices(run)){
   const aim=targets[i]
   if(phase==='stars'&&dist(run.p,aim)>teaRange)continue
   const d=strike(city,from,p,aim,hitRadius[phase],water?24:56)
   if(d<first){first=d;index=i}
 }
 if(index<0)return false
 run.hits.push(index)
 if(phase==='lamp'&&run.hits.length===2)run.phase='fog'
 if(phase==='fog'&&run.hits.length===3)run.phase=id==='owl'?'done':'launch'
 if(phase==='shadows'&&run.hits.length===3)run.phase='fuse'
 if(phase==='fuse')run.phase='done'
 if(phase==='stars'&&run.hits.length===3)run.phase='return'
 return true
}
