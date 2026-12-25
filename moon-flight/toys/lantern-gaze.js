// The player's upward camera tilt is the cue. Leave the walking direction
// and the horizontal head angle alone, even when the lens goes behind her.
import {smooth} from '../sim.js'
import {sheltered} from '../atmosphere/fx.js'

export function lanternGaze(city){
 let lit=false,lift=0
 function select(id){lit=id==='lantern_rain'}
 function prepare(f,step,busy=false){
   const {walk,free,photo,hero:h}=f,gait=h?.gait
   const occupied=busy||!h||!(walk||free)||f.seat||f.watchTank||f.trial||walk?.audition||
     gait?.action||gait?.loop||gait?.landing||photo?.landscape||(free&&h.cues&&Object.keys(h.cues).length)
   // The finder spreads the captured frame. Reuse this exact expression
   // through changing angles, reflections and all the samples of a still.
   if(photo){
     f.lanternLift=occupied?0:f.lanternLift??lift
     return
   }
   if(occupied)lift=0
   else if(step>0){
     const view=lit?smooth(((f.cam?.pitch||0)-5)/12):0
     const motion=free?h.flight:gait?.amount
     const target=view&&!sheltered(city,h.p)?view*(1-smooth(((motion||0)-.1)/.46)):0
     lift+=(target-lift)*(1-Math.exp(-(target>lift?3.6:5.8)*step))
     if(lift<.0001&&!target)lift=0
   }
   f.lanternLift=lift
 }
 function apply(f,options){
   const x=f.lanternLift,key=options.recital
   if(!x||!key?.pose?.Head||key.pose.Head.q)return
   const pose={...key.pose},warm=smooth((x-.16)/.84)
   const blink=key.blink||0
   // Look with the pupils first, then raise the chin by at most 4.8°.
   pose.Head={...pose.Head,x:(pose.Head.x||0)-.083*smooth(x)}
   const raise=(id,h,turn=0)=>{
     const q=pose[id],t=q?.t||[0,0,0]
     pose[id]={...q,z:(q?.z||0)+turn,t:[t[0],t[1]+h,t[2]]}
   }
   for(const s of [-1,1]){
     raise(s<0?'11_iris_L':'12_iris_R',.00168*x*(1-blink))
     raise(s<0?'15_brow_L':'16_brow_R',.00108*warm,-s*.029*warm)
   }
   options.recital={...key,pose,blink:blink+(1-blink)*.128*warm,smile:Math.max(key.smile||0,.67*warm)}
 }
 return {select,prepare,apply}
}
