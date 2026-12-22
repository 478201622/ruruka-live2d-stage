// The pilot owns displacement and collisions. Solve support in map metres
// before heel-to-toe roll. Keep body and steps as snapshots for the camera.
import {coords,rad,smooth,wrap,mix,clamp} from './sim.js'
import {stairFit,stairFoot,stairEntry,stepClearance,onStage} from './stairs.js'
import {restPitch,contactOffset,travelTargets} from './gait.js'

export const brakeRate=22
const rest=travelTargets(0,0,0,0).map(k=>({...k,rest:k}))
const world=(p,yaw,k)=>coords(p,yaw,k.forward,-k.lateral)
function local(p,yaw,point){
 const dx=point[0]-p[0],dy=point[1]-p[1]
 const c=Math.cos(yaw*rad),s=Math.sin(yaw*rad)
 return {lateral:s*dy-c*dx,forward:s*dx+c*dy}
}

// As the hips coast past a planted foot, let the heel come up. Holding
// a flat ankle here forces an abrupt drop of the pelvis at full reach.
function toeOff(forward,pitch,t){
 const roll=.93*smooth((-forward-.105)/.38)
 return pitch+Math.max(0,restPitch+roll-pitch)*smooth(t/.085)
}

export class Footwork{
 constructor(p,yaw){
   this.steps=rest
   this.body={phase:0,amount:0,run:0}
   this.arms={amount:0,run:0}
   this.p=p
   this.yaw=yaw
 }
 // Release pressure on the support leg only after the other foot has
 // taken the weight. The character can resume movement during either step.
 settle(p,yaw,dt){
   if(!this.brake){
     const [a,b]=this.steps
     // In flight, catch the weight on the leading foot. Replanting a
     // trailing leg while the hips coast would put it out of reach.
     const sameSupport=(a.lift>0)===(b.lift>0)
     const lead=sameSupport?Number(a.forward>b.forward):Number(b.lift>0)
     const fit=stairFit(this.p,this.yaw)
     this.brake={age:0,lead,body:this.body,start:this.steps.map((k,i)=>{
       const a={...k,point:world(this.p,this.yaw,k)}
       if(fit){
         // Sum the remaining displacement under the Pilot's exponential
         // braking, so the selected tread does not change late in the step.
         const end=p.map((x,j)=>x+(x-this.p[j])/Math.expm1(brakeRate*dt))
         const foot=k.contact||stairFoot(fit,k,k.lift)
         a.support={point:world(this.p,this.yaw,foot),height:this.p[2]+foot.floor,
           end:world(end,yaw,rest[i])}
       }
       return a
     })}
   }
   const stop=this.brake
   stop.age+=dt
   const t=stop.age
   const {run,amount,phase}=stop.body
   const w=1-smooth((t-.046)/.29)
   const cushion=Math.sin(Math.PI*clamp(t/.30,0,1))**2
   this.body={phase,run:run*w,amount:amount*w,sink:(stop.body.sink||0)*w+(9+15*run)*amount*cushion}
   this.steps=stop.start.map((a,i)=>{
     const target=rest[i]
     if(a.landed)return {...target,...local(p,yaw,a.landed)}
     const waiting=i!==stop.lead
     const start=waiting?.137:0
     const duration=waiting?.19:a.support&&onStage(p)?.218:.15
     if(t>=start+duration-1e-7){
       a.landed=a.support?.end||world(p,yaw,target)
       return {...target,...local(p,yaw,a.landed)}
     }
     const u=clamp((t-start)/duration,0,1),s=smooth(u)
     const from=local(p,yaw,a.point)
     // An airborne leg can recover while the hips coast. Only a loaded
     // sole should keep retreating by the full remaining distance.
     if(!waiting&&!a.support)from.forward=mix(from.forward,a.forward,smooth(a.lift/.006))
     const gap=Math.hypot(from.lateral-target.lateral,from.forward-target.forward)
     const step=Math.min(.064,gap*.35)*Math.sin(Math.PI*u)**2
     const pitch=waiting?toeOff(from.forward,a.pitch,t):a.pitch
     const pause=a.support&&{u,to:{...local(p,yaw,a.support.end),rest:target},
       from:{...local(p,yaw,a.support.point),floor:a.support.height-p[2]}}
     return {...target,pause,lateral:mix(from.lateral,target.lateral,s),
       forward:mix(from.forward,target.forward,s),
       lift:mix(a.lift,0,a.support?smooth(u):smooth(t/(waiting?.076:.15)))+step,
       pitch:mix(pitch,target.pitch,s)}
   })
 }
 // During a reversal plant the inside heel first, then step out into
 // the new heading. Both contacts are short, clear of the other boot.
 pivot(w,dt){
   const q=this.corner
   q.age+=dt
   const {land,push,duration,lateral,forward}=q
   // Round to the closest simulation step. Never carry a heel
   // along with the body for a frame after it has already landed.
   const t=q.age+dt/2>=duration?duration:q.age
   const exit=q.sign<0?0:.5
   const transfer=smooth(t/duration)
   const delta=(exit-q.body.phase+1.5)%1-.5
   this.body={phase:(q.body.phase+transfer*delta+1)%1,
     amount:mix(q.body.amount,w.amount,transfer),
     run:mix(q.body.run,w.run,transfer),
     sink:(q.body.sink||0)*(1-transfer)+q.sink*Math.sin(Math.PI*transfer)}
   const out=travelTargets(exit,w.amount,w.run,0)
   // Finish a stair turn over the support, before reaching for
   // another step. A full rear stride would span several risers.
   if(w.stairs)for(const k of out)k.forward=clamp(k.forward,-.067,.086)
   this.steps=q.start.map((a,i)=>{
     const last=this.steps[i],inside=a.side!==q.sign
     const target=out[i]
     if(!inside){
       const u=clamp(t/duration,0,1)
       return {...target,lateral:mix(a.lateral,target.lateral,transfer),
         forward:mix(a.forward,target.forward,transfer),
         lift:a.lift*(1-transfer)+.062*Math.sin(Math.PI*u)**2,
         pitch:mix(a.pitch,target.pitch,transfer)}
     }
     if(t+dt/2<land){
       const s=smooth(t/land)
       return {...rest[i],lateral:mix(a.lateral,lateral*a.side,s),
         forward:mix(a.forward,forward,s),pitch:mix(a.pitch,-.421,s),
         lift:a.lift*(1-s)+.037*Math.sin(Math.PI*t/land)**2}
     }
     if(!q.planted){
       q.planted=true
       return {...rest[i],lateral:lateral*a.side,forward,pitch:-.421}
     }
     if(!q.release&&t-dt/2<push){
       const pitch=land?last.pitch:toeOff(last.forward,a.pitch,t)
       const held=this.hold(w,last,pitch)
       if(held.lateral*a.side>.042)return {...last,...held,pitch,
         lift:land?0:a.lift*(1-smooth(t/.064))}
     }
     // Let go one step sooner if the turn would cross the other boot.
     q.release??={from:last,at:t-dt}
     const {from,at}=q.release,u=smooth((t-at)/(duration-at))
     return {...target,lateral:mix(from.lateral,target.lateral,u),
       forward:mix(from.forward,target.forward,u),pitch:mix(from.pitch,target.pitch,u),
       lift:target.lift*u+.034*Math.sin(Math.PI*u)}
   })
   if(t===duration){
     w.phase=exit
     if(w.stairs&&w.grade>0)w.phase+=stairEntry(w.p[1],w.run>.5)
     this.corner=null
   }
 }
 // Measured contact offsets along the boot. At neutral pitch the load
 // passes from the heel to the forefoot.
 hold(w,last,pitch){
   const d=contactOffset(pitch)
   const point=coords(this.p,this.yaw,last.forward+d,-last.lateral)
   const v=local(w.p,w.yaw,point)
   v.forward-=d
   return v
 }
 stride(w,dt){
   const {phase,amount,run,pivot,action}=w
   this.body={phase,amount,run}
   const targets=travelTargets(phase,amount*(1-(action?.weight||0)),run,amount?0:pivot,this.steps,w.grade)
   this.steps=targets.map((k,i)=>{
     const last=this.steps[i]
     if(!amount||action)return !amount&&w.stairs?{...k,rest:rest[i]}:k
     if(k.u===0&&last.u>0)return last.goal?{...k,forward:local(w.p,w.yaw,last.goal).forward}:k
     // During a turn the heel may still be aimed at the adjacent tread.
     // Delay selecting its destination until halfway through the swing.
     if(w.stairs&&k.u>0&&(w.stairPlan||k.u>.46)){
       const plan=w.stairPlan
       const entry=plan&&!last.length&&last.u?smooth((last.u-.37)/.52):0
       const lead=plan?mix(plan.lead,k.forward,entry)+(1-k.t)*plan.length:k.forward+k.landing
       k.length=plan?.length
       const replan=k.length!==last.length&&last.u<.5
       k.goal=(!replan&&last.goal)||world(w.p,w.yaw,{lateral:k.lateral,forward:lead})
       k.landing=local(w.p,w.yaw,k.goal).forward-k.forward
     }
     const held=this.hold(w,last,k.pitch)
     // A gradual turn can carry a planted boot across the centre line
     // or too far outside the hip. Take a short step to regain balance.
     const width=held.lateral*k.side
     // Once the short step ends, resume the swing on this tick. Missing
     // the departure point for even one frame can snap onto the next tread.
     if(last.cut?last.cut.age+dt<.116:!k.u&&(width<.038||width>.174)){
       const start=last.cut?.start||last,age=(last.cut?.age||0)+dt
       const u=age/.116,s=smooth(u)
       return {...k,cut:{start,age},lateral:mix(start.lateral,k.lateral,s),
         forward:mix(start.forward,k.forward,s),
         lift:mix(start.lift,k.lift,s)+.038*Math.sin(Math.PI*u)**2}
     }
     if(!k.u)return {...k,...held}
     // Keep the last point on the tread while lifting off. In a full
     // swing the sole can travel across several different stair heights.
     k.entry=last.takeoff?last.entry:k.u>.109?k.u:0
     k.takeoff=last.takeoff||world(this.p,this.yaw,last)
     if(k.takeoff)k.depart=local(w.p,w.yaw,k.takeoff)
     // Remove any stride error during swing, before planting the heel.
     const correction=last.u?last.correction:[held.lateral-k.lateral,held.forward-k.forward]
     if(!correction||k.u>=.65)return k
     const weight=1-smooth(k.u/.65)
     return {...k,correction,landing:k.landing-weight*correction[1],lateral:k.lateral+weight*correction[0],
       forward:k.forward+weight*correction[1]}
   })
 }
 // A rotating foot can straddle a riser. Transfer its support in map
 // space instead of rounding to a new tread on a single tick.
 turnOnSteps(w,dt,prior,turning){
   const fit=stairFit(w.p,w.yaw),before=stairFit(this.p,this.yaw)
   this.transfer=false
   if(!fit||!before)return
   this.steps=this.steps.map((k,i)=>{
     const last=prior[i]
     const a=last.contact||stairFoot(before,last,last.lift)
     const b=stairFoot(fit,k,k.lift)
     const from=local(w.p,w.yaw,world(this.p,this.yaw,a))
     const height=this.p[2]-w.p[2]+a.floor+last.lift
     const dz=b.floor+k.lift-height
     const gap=Math.hypot(from.lateral-b.lateral,from.forward-b.forward)
     const s=Math.min(1,dt*(turning?4.1:8.5)/Math.max(.0001,gap))
     // Limit vertical transfer while the hips travel over the inside foot.
     const rise=dt*(turning?3.5:4.1)
     // A slow downhill turn or stop loads the lower foot last. Spread
     // that weight transfer out, even if the other foot is already still.
     const drop=onStage(w.p)||w.run>.5?rise:dt*1.93
     if(s===1&&dz<=rise&&dz>=-drop)return k.contact?{...k,contact:null}:k
     this.transfer=true
     // Lift vertically before crossing an uphill edge. In the other
     // direction finish clearing the nosing before releasing the heel.
     let top=height+clamp(dz,-drop,rise)
     const move=u=>({lateral:mix(from.lateral,b.lateral,u),forward:mix(from.forward,b.forward,u)})
     let pos=move(s)
     for(let n=0;n<5;n++){
       const floor=stepClearance(w.p,w.yaw,pos.lateral,pos.forward)
       if(floor<=height+rise){top=Math.max(top,floor);break}
       if(n<4){pos=move(s*(3-n)/4);continue}
       // A pivot can sweep the toe over an edge even at the old
       // position. Keep the sole on the low side until it clears it.
       const d=onStage(w.p)?.006:-.006
       for(let j=0;j<8;j++){
         pos.forward+=d*Math.cos(w.yaw*rad)
         pos.lateral+=d*Math.sin(w.yaw*rad)
         const limit=stepClearance(w.p,w.yaw,pos.lateral,pos.forward)
         if(limit<=height+rise){top=Math.max(top,limit);break}
       }
     }
     // When braking downhill the toe can still be in the air after its
     // nominal swing ends. Keep that clearance above the chosen tread.
     const lift=this.brake?Math.max(k.lift,top-b.floor):k.lift
     return {...k,lift,contact:{...pos,floor:top-lift}}
   })
 }
 advance(w,dt,stopping,change){
   const prior=this.steps
   const {p,yaw}=w
   const turning=Math.abs(wrap(yaw-this.yaw))>dt*45
   if(!this.corner&&Math.abs(change)>40&&!stopping){
     const tight=smooth((Math.abs(change)-94)/78)
     // A sharper reversal needs a longer transfer and a heel farther
     // back. During a slow walk, reduce the time between contacts.
     const slow=1-smooth((this.body.run-.18)/.52)
     const duration=mix(.27,.35,tight)-.05*slow
     this.corner={age:0,sink:mix(8,18,tight),sign:Math.sign(change),body:this.body,start:this.steps,
       land:mix(mix(.115,.12,tight),.082,slow),push:mix(mix(.166,.218,tight),duration-.062,slow),
       duration,forward:mix(.052,-.068,tight)-.047*slow,lateral:mix(.122,.09,tight)+.017*slow}
   }
   if(!stopping&&!this.corner&&this.brake&&this.body.amount>.001){
     // Resume from the current support rather than snapping to the phase
     // the controller reached while coasting to a stop.
     const [a,b]=this.steps
     const support=a.forward-a.lift>b.forward-b.lift?a:b
     this.corner={age:0,sign:-support.side,body:this.body,start:this.steps,
       planted:true,land:0,push:.086,duration:.22,sink:0}
   }
   if(this.corner&&!stopping){
     this.brake=null
     this.pivot(w,dt)
   }else if(stopping&&!turning&&(this.brake||this.body.amount>.001)){
     this.corner=null
     if(!this.brake||this.brake.age<.336||w.amount)this.settle(p,yaw,dt)
   }else{
     this.brake=null
     this.corner=null
     this.stride(w,dt)
   }
   const transfer=turning||!!this.corner||this.steps.some(k=>k.cut)
   if(w.stairs&&(transfer||this.transfer||this.brake?.age<.336))this.turnOnSteps(w,dt,prior,transfer)
   else this.transfer=false
   // The elbows take a little longer to fold than the feet take to
   // accelerate. Filter only the pose weights, keeping the same foot phase.
   const amount=this.body.amount*(1-(w.action?.weight||0))
   this.arms={amount:mix(this.arms.amount,amount,1-Math.exp(-dt*24)),
     run:mix(this.arms.run,this.body.run,1-Math.exp(-dt*12))}
   this.p=p
   this.yaw=yaw
 }
}
