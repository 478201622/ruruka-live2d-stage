import {cardMotion,deviceMotion,mixCues,stuntMotion} from './flight.js'
import {aim,angle,blend,clamp,coords,dist,makeBoard,trace,focus,initial,mix,position,smooth,tilt,wrap} from './sim.js'
import {camera} from './sky.js'
const turn=(a,b,t)=>a+wrap(b-a)*t
const steep=(r,d)=>tilt(position(r,d-.47),position(r,d+1.22))
const heading=(r,d)=>angle(position(r,d-.52),position(r,d+1))
const curveAt=(r,d)=>clamp(wrap(heading(r,Math.min(r.total,d+1.6))-heading(r,Math.max(0,d-1.6)))*.009,-.39,.39)
const lookAt=(r,d)=>mix(tilt(r.before.p,r.after.p),steep(r,d),.43)
const swing=(v,from,to)=>smooth((v-from)/(to-from))
// The route samples remain authoritative. This only animates the rider.
const power={feather:.14,rise:.34,tide:.66,comet:.97,curl:.54,lotus:.37}
// Look at the closest bell pulled by this magnet. Local +X is on the
// character's left in world space. A magnet without a catch still has an arc.
export function accents(board,q,d){
 const p=d/Math.max(q.total,.0001),cue=cardMotion(q.move.card,p),m=q.mechanism
 // Keep the timing on the original card. The unarmed version adds a
 // counter-bank on Crescent and a short kick just beyond the vault apex.
 if(q.total>12&&!q.blocked){
   if(q.move.card==='curl')Object.assign(cue,stuntMotion('slip',p,q.move.side||1))
   if(q.move.card==='lotus')Object.assign(cue,stuntMotion('kick',p))
 }
 if(!m)return cue
 let side=1
 if(m.id==='magnet'){
   const hit=q.events.filter(e=>e.magnetic&&Math.abs(e.d-m.d)<.001)
      .map(e=>board.bells[e.id].p).sort((a,b)=>dist(a,m.p)-dist(b,m.p))[0]
   if(hit)side=wrap(angle(m.p,hit)-heading(q,m.d))>0?-1:1
 }
 return Object.assign(cue,deviceMotion(m.id,d-m.d,side))
}
// Open the kicking side to the chase camera. Only the model pivots. The
// camera, trail and simulated heading continue along the card's curve.
export function kickYaw(f){
 const {hero:h,route:q}=f
 if(!f.travel||f.trial||h.grip!=='free'||q.move.card!=='lotus'||q.blocked||q.total<=12)return 0
 const u=f.elapsed/q.total
 const pivot=swing(u,.17,.545)*(1-swing(u,.59,.934))
 // Ease the turn on cards whose device action overlaps the kick.
 const room=q.mechanism?.d
 const scale=room===undefined?1:.35+.65*swing(Math.abs((room+1)/q.total-.55),.06,.33)
 return 44*pivot*scale*h.flight
}
export function propulsion(q,d){
 const m=q.mechanism
 let force=power[q.move.card]??.38
 if(m?.id==='boost')force=mix(force,1,swing(d,m.d-.56,m.d+1.45))
 if(m?.id==='spring')force+=.27*swing(d,m.d-.82,m.d+.6)*(1-swing(d,m.d+.6,m.d+3.85))
 return clamp(force,0,1)
}
const floatAt=t=>.038*Math.sin(t*2.2)
const restAt=t=>({lean:.013,bank:.026*Math.sin(t*1.9),turn:-.05,flight:.036})
const restLook=r=>r.total<2.8?clamp(r.move.pitch*.66,-25,22):tilt(r.before.p,r.after.p)
export function stillFrame(race,overview=false,t=0){
 const {r,base:s,board,target,done}=race
 const yaw=done?s.yaw:r.move.yaw
 const p=[...s.p]
 p[2]+=floatAt(t)
 const look=done&&r.total>=2.8?0:restLook(r)
 const hero={p,yaw:yaw+145,...restAt(t)}
 const f={hero,board,overview,route:r,plan:done?[]:race.plans,travel:false,elapsed:0,
    heading:yaw,look,pops:[],reached:s.reached,found:s.found,focus:target,finished:done}
 f.cam=camera(board.city,f)
 return f
}
export class Movie{
 constructor(board,steps,repeat){
   this.board=board;this.steps=[...steps];this.repeat=repeat
   this.start=[];this.finish=[]
   this.time=0;this.paused=false;this.speed=1;this.active=-1
   this.pops=[];this.consumed=new Set()
   let t=.51
   steps.forEach((r,j)=>{
     this.start.push(t)
     t+=r.duration
     this.finish.push(t)
     if(steps[j+1])t+=steps[j+1].linked?.06:.27
   })
   const final=steps.at(-1).after
   this.end=t+(final.status==='won'?1.94:.83)
   // Match the default heading selected by Race.resetPlan, without
   // selecting a card or changing the player's target during playback.
   if(!repeat){
     this.arrival=final.status==='plan'?aim(board,final).yaw:final.yaw
     this.returnLook=final.status==='plan'?tilt(final.p,focus(board,final).p):0
   }
 }
 // Pure sampling lets the follow camera see an approaching roof without
 // consuming future bells, playing audio, or altering the replay clock.
 sample(time,arrival){
   const board=this.board
   let j=0
   while(this.start[j+1]!==undefined&&this.start[j+1]<=time)j++
   const q=this.steps[j],prev=this.steps[j-1],next=this.steps[j+1]
   const rel=time-this.start[j],remaining=this.finish[j]-time
   const v=clamp(rel/q.duration,0,1)
   // Gentle takeoff and landing. Do not slow down between two linked cards.
   const d=q.total*(v-.104*Math.sin(v*Math.PI*2)*((prev?.linked||q.linked) ? .12 : 1)*(next?.linked ? .17 : 1))
   const p=position(q,d)
   const rise=swing(time,.015,.61)
   const land=next?0:swing(-remaining,-.12,.6)
   const weight=rise*(1-land)
   let y=heading(q,d),pitch=steep(q,d)
   let curve=curveAt(q,d)
   let drive=propulsion(q,d),eyes=-curve*.38,cues=accents(board,q,d)
   let camY=turn(q.move.yaw,y,.42),look=lookAt(q,d)
   const departing=prev&&rel<.32
   const arriving=next&&remaining<.41
   if(departing||arriving){
     const left=departing?prev:q,right=departing?q:next
     const gap=right.linked?.06:.27
     const t=swing(departing?rel:-remaining-gap,-.41-gap,.32)
     const a=departing?left.total:d,b=departing?d:0
     const y0=heading(left,left.total),y1=heading(right,0)
     const delta=wrap(y1-y0),bend=clamp(delta*.009,-.39,.39)
     // Anchor the shortest arc at the join, then keep each moving tangent
     // until its contribution fades out. A curl can turn 35° in this window.
     const da=wrap(heading(left,a)-y0),db=wrap(heading(right,b)-y1)
     y=y0+mix(da,delta+db,t)
     const ca=turn(left.move.yaw,y0,.42),cb=turn(right.move.yaw,y1,.42)
     camY=ca+mix(.42*da,wrap(cb-ca)+.42*db,t)
     look=mix(lookAt(left,a),lookAt(right,b),t)
     drive=mix(propulsion(left,a),propulsion(right,b),t)
     cues=mixCues(accents(board,left,a),accents(board,right,b),t)
     pitch=mix(steep(left,a),steep(right,b),t)
     const local=mix(curveAt(left,a),curveAt(right,b),t)
     curve=mix(local,bend,Math.sin(Math.PI*t))
     eyes=-.38*mix(local,bend,Math.sin(Math.PI*Math.pow(t,.74)))
   }
   const win=q.after.status==='won'
   // When planning a linked pair the last card is being previewed.
   // Keep that facing on the cut back to the true departure point.
   let face=turn(q.move.yaw+145,y,rise)
   if(arrival!=null&&rise<1){
     const preview=next?.linked?next:q
     const start=heading(q,0),cam=turn(q.move.yaw,start,.42)
     face=start+mix(wrap(preview.move.yaw+145-start),wrap(y-start),rise)
     camY=cam+mix(wrap(preview.move.yaw-cam),wrap(camY-cam),swing(time,0,.56))
   }
   if(land&&arrival!=null){
     // Hold the choice of turning direction across the +/-180 degree seam.
     const end=heading(q,q.total)
     face=end+mix(wrap(face-end),wrap(arrival+145-end),land)
     camY=turn(camY,arrival,swing(-remaining,-.075,.78))
   }else face=turn(face,q.move.yaw+145,land)
   const bank=weight*(curve+Math.sin(time*3.46)*.047)
   const after=-remaining
   cues.depart=swing(time,.02,.26)*(1-swing(time,.26,.68))
   cues.brake=next?0:swing(after,-.35,.075)*(1-swing(after,.075,.56))
   cues.cheer=win&&!next?swing(after,.08,.72)*(1-swing(after,1.08,1.85)):0
   const hero={p,cues,yaw:face,flight:weight,poseTime:time,drive,
     lean:weight*clamp(.366+.343*drive-pitch*.008,.09,.8),
     bank,turn:weight*eyes,mouth:cues.cheer>.3}
   const frame={hero,board,overview:false,route:q,travel:true,elapsed:d,trailFrom:prev,heading:camY,look,
      speed:weight*(.28+.72*drive)}
   return {j,v,win,frame}
 }
 // Film time controls card actions. In live play breathing, blinking and
 // the loose hand continue on the same clock as the planning view.
 hover(f,time,clock){
   const h=f.hero
   h.poseTime=clock
   const u=1-swing(time,0,.49)+swing(time-this.finish.at(-1),.02,.65)
   if(!u)return
   // position() can return the actual start or end array of the route.
   h.p=[...h.p]
   h.p[2]+=u*floatAt(clock)
   const rest=restAt(clock)
   for(const k of Object.keys(rest))h[k]+=rest[k]*u
   h.drive=mix(h.drive,.43,u)
   for(const k of Object.keys(h.cues)){
     if(k!=='depart'&&k!=='brake'&&k!=='cheer')h.cues[k]*=1-u
   }
 }
 lens(f,time){
   const city=this.board.city,cam=camera(city,f)
   if(this.repeat)return cam
   const after=time-this.finish.at(-1)
   if(time>=.49&&after<=.075)return cam
   const preview=this.steps[1]?.linked?this.steps[1]:f.route
   const look=after>0?this.returnLook:restLook(preview)
   const plan=camera(city,{...f,travel:false,speed:0,look})
   return easeView(cam,plan,after>0?(after-.075)/.69:1-time/.49)
 }
 sightLimit(time){
   if(this.width!==innerWidth||this.height!==innerHeight){
     this.width=innerWidth;this.height=innerHeight
     this.rays=[]
   }
   const hz=60
   let limit=Infinity
   for(let k=Math.ceil(time*hz);k<=Math.min(this.end,time+.52)*hz;k++){
     const t=k/hz
     if(this.rays[k]===undefined){
       const {frame}=this.sample(t,this.arrival),eye=this.lens(frame,t).p
       const [x,y,z]=frame.hero.p
       this.rays[k]=dist([x,y,z+.18],eye)
     }
     limit=Math.min(limit,this.rays[k]+7.8*(t-time))
   }
   return limit
 }
 read(dt,clock,notify){
   if(!this.paused)this.time+=dt*this.speed
   const time=this.time,{j,v,win,frame:f}=this.sample(time,this.arrival)
   if(!this.repeat){
     if(!this.paused||this.clock==null)this.clock=clock
     this.hover(f,time,this.clock)
   }
   const {board,route:q,elapsed:d}=f,p=f.hero.p
   if(this.active!==j){this.active=j;notify('start',q,j)}
   const found=[...q.before.found]
   let score=q.before.score,reached=q.before.reached
   q.events.forEach((e,i)=>{
     if(e.d>d+1e-5)return
     const key=j+'/'+i
     if(e.kind==='bell')found.push(e.id)
     if(e.kind==='stop')reached=e.id+1
     score+=e.value||0
     if(this.consumed.has(key))return
     this.consumed.add(key)
     const pos=e.kind==='bell'?board.bells[e.id].p:position(q,e.d)
     this.pops.push({t:clock,kind:e.kind,id:e.id??i,p:pos})
     notify('event',q,e,found.length)
   })
   if(v===1){
     score=q.after.score
     const key='end'+j
     if(!this.consumed.has(key)){
       this.consumed.add(key)
       if(win)this.pops.push({t:clock,kind:'goal',id:j,p:board.gate.p})
       notify('end',q,j)
     }
   }
   Object.assign(f,{plan:[q],focus:null,reached,found,score,pops:this.pops,progress:clamp(time/this.end,0,1)})
   f.cam=this.lens(f,time)
   // Only shorten the already collision-tested ray. Limit pull-in before
   // an obstacle and extension afterwards, regardless of playback rate.
   const base=[p[0],p[1],p[2]+.18]
   const full=dist(base,f.cam.p)
   const retreat=this.sight===undefined?Infinity:this.sight+dt*this.speed*(this.paused?0:4.45)
   const safe=Math.min(full,this.sightLimit(time),retreat)
   if(safe<full-1e-6){
     const before=f.cam.p
     f.cam.p=blend(base,before,safe/full)
     const diff=wrap(angle(f.cam.p,p)-angle(before,p))
     f.cam.yaw+=diff
     f.cam.pitch+=tilt(f.cam.p,p)-tilt(before,p)
   }
   this.sight=dist(base,f.cam.p)
   return f
 }
 get over(){return this.time>=this.end}
}
export function easeView(a,b,x){
 if(!a||x>=1)return b
 const t=smooth(x)
 return {p:blend(a.p,b.p,t),yaw:turn(a.yaw,b.yaw,t),pitch:mix(a.pitch,b.pitch,t),roll:mix(a.roll,b.roll,t),fov:mix(a.fov,b.fov,t)}
}

// A private, legal two-card flight for inspecting the unarmed moves. The
// entry point does not draw cards from, or write back to, the live Race.
export class StuntTrial extends Movie{
 constructor(city){
   const board=makeBoard(city,0,9)
   const begin={card:'curl',yaw:180,pitch:4,side:1,device:null,at:.43}
   const first=trace(board,initial(board),begin)
   const next=trace(board,first.after,{...begin,card:'lotus'},true)
   super(board,[first,next],true)
   this.trial=true
   this.speed=.5
 }
 read(dt){
   if(!this.paused)this.time=Math.min(this.end,this.time+dt*this.speed)
   const {frame:f,j}=this.sample(this.time)
   this.active=j
   Object.assign(f,{trial:true,plan:[],found:[],pops:[],progress:this.time/this.end})
   f.hero.grip='free'
   f.cam=this.view(f.hero)
   return f
 }
 view(h,ratio=innerWidth/innerHeight){
   const t=this.time,p=h.p
   const bank=swing(t,.51,2.39),kick=swing(t,2.16,4.23),settle=swing(t,4.98,6.69)
   const az=215-70*bank+103*kick+61*settle
   const target=coords(p,az,0,0,-.17+.17*h.flight)
   const wide=clamp(.93/ratio,1,2.35)
   const eye=coords(target,az,(3.99-.24*bank+.29*kick+.44*settle)*wide,0,.43-.24*bank+.12*kick-.21*settle)
   return {p:eye,yaw:angle(eye,target),pitch:tilt(eye,target),fov:36,roll:-h.bank*4}
 }
}
