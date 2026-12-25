import {angle,clamp,dist,flat,smooth} from '../sim.js'
import {chaseGuide} from './chase-guide.js'
import {clearSight} from '../revel/visibility.js'
import {setpieceRewards} from './chase-book.js'
import {makePath,pointAt,nearestAlong,worldPoint} from './chase-path.js'
import {chaseTool,hitChase,hitRadius,shotIndices} from './chase-hits.js'

export {chaseGuide,chaseSteer} from './chase-guide.js'
export {setpieceRewards,emptySetpieces,checkSetpieces,settleSetpiece,goldCrane} from './chase-book.js'
export {makePath,pointAt,nearestAlong} from './chase-path.js'
export {hitRadius,teaRange} from './chase-hits.js'

const hz=120,bridgeRing=2
const routes={hat:2,crane:6,whale:5}
const targetCount={owl:3,koi:4,whale:3,tea:3}
const speeds={hat:6.65,crane:9.1,whale:5.65}
export const ringRadius=Object.freeze({hat:2.3,crane:2.55,whale:2.75})
export const catchRadius=Object.freeze({hat:2.2,crane:2.6})
const above=p=>[p[0],p[1],p[2]+1.29]
const near=(p,q,xy,h)=>flat(p,q)<=xy&&Math.abs(p[2]-q[2])<=h
const nextPhase=id=>({owl:'lamp',koi:'board',whale:'fog'})[id]||'launch'
const invalid=id=>{throw Error('冒险路线坐标不完整 · '+id)}

// An active run is local to one outing. All clocks advance only through
// tickChase. The caller may keep rendering a still or close a menu at any time.
export function createChase(id,site,{city={},speed=speeds[id],deck}={}){
 const {start,end,climb=[],rings=[],targets=[],route=[]}=site||{}
 if(!Object.hasOwn(setpieceRewards,id)||!worldPoint(start)||!worldPoint(end)||
    !Array.isArray(climb)||!climb.every(s=>worldPoint(s?.p))||
    !Array.isArray(rings)||rings.length!==(routes[id]||0)||!rings.every(worldPoint)||
    !Array.isArray(targets)||targets.length!==(targetCount[id]||0)||!targets.every(worldPoint))invalid(id)
 const run={id,site,city,deck,time:0,ms:0,ticks:0,elapsed:0,p:start.slice(),air:false,
   phase:climb.length?'climb':nextPhase(id),step:0,climb,ring:0,rings:[],hits:[],
   targets:targets.map(p=>p.slice()),nextRing:rings.length?0:-1,bridge:false,
   s:0,playerS:0,progress:0,target:null,halo:null,targetYaw:0,speed:0,
   boost:0,boostEnd:0,stun:0,slowEnd:0,multiplier:1,
   waiting:false,catchable:false,caught:false,trail:false,lock:null}
 if(routes[id]){
   if(!Number.isFinite(speed)||speed<=0)invalid(id)
   const path=makePath(route)
   run.path=path
   run.baseSpeed=speed
   run.gates=[]
   for(const p of rings){
     const last=run.gates.at(-1)??0
     const q=nearestAlong(path,p,last)
     if(q.d>ringRadius[id]||q.s<=last)invalid(id)
     run.gates.push(q.s)
   }
   const first=run.gates[0]
   run.s=id==='whale'?0:Math.min(id==='hat'?5.5:8.5,first*.82)
   run.target=[]
   if(id==='crane')run.halo=[]
   moveTarget(run)
 }
 if(id==='koi')moveFloat(run)
 return run
}

function moveTarget(run){
 const {path,s,target}=run
 run.progress=s/path.length
 pointAt(path,s,target)
 const front=pointAt(path,s+1.12,run.halo||run.ahead)
 if(!run.halo)run.ahead=front
 const nose=flat(front,target)
 if(nose>.001)run.targetYaw=angle(target,front)
}

function moveFloat(run){
 const {targets,site,time}=run
 if(run.deck&&(run.phase==='board'||run.phase==='launch'))run.platform=run.deck(site,time)
 for(let i=0;i<3;i++){
   const a=time*.93+i*2.09,p=targets[i],q=site.targets[i]
   p[0]=q[0]+Math.sin(a)*.39
   p[1]=q[1]+Math.cos(a)*.34
   p[2]=q[2]+Math.sin(1.52*a)*.32
 }
}

function climbRadius(run){
 const last=run.step?run.climb[run.step-1].p:run.site.start
 return clamp(dist(last,run.climb[run.step].p)*.74,.58,1.8)
}

function climbOne(run){
 run.step++
 if(run.step===run.climb.length){
   run.phase=nextPhase(run.id)
   if(run.phase==='board')moveFloat(run)
 }
}

function finish(run){
 run.phase='done'
 run.speed=run.boost=run.stun=0
 run.waiting=run.trail=false
 run.multiplier=1
 run.ms=Math.max(1,Math.round(run.time*1000))
}

// The movement controller sends landed feet only after completing a real
// climb, jump or sit. In-flight approach to the next ledge is also valid.
export function actChase(run,event){
 if(!run||run.phase==='done'||!event)return false
 const {type,index,p}=event
 if(type==='aim'||type==='shot'){
   if(!hitChase(run,event))return false
   if(run.phase==='done')finish(run)
   return true
 }
 if(!worldPoint(p))return false
 if(type==='climb'&&run.phase==='climb'){
   if(index!==run.step||!near(p,run.climb[index].p,.84,.57))return false
   climbOne(run)
 }else if(type==='board'&&run.phase==='board'){
   const deck=run.deck?.(run.site,run.time)?.p
   if(deck&&!near(p,deck,2.45,.95))return false
   run.boarded=p.slice()
   run.phase='launch'
 }else if(type==='sit'&&run.phase==='sit'){
   if(!near(p,run.site.end,1.9,1.1))return false
   finish(run)
 }else return false
 resetChasePosition(run,p)
 return true
}

export function resetChasePosition(run,p,air=false){
 if(run.phase==='done'||!worldPoint(p))return run
 run.p=p.slice();run.air=air
 if(run.path)run.playerS=nearestAlong(run.path,p).s
 run.lock=null
 return run
}

export function chaseEvent(run,seq){
 if(run?.phase!=='done'||!Number.isSafeInteger(seq)||seq<0)return null
 return {type:'purse',op:'setpiece',seq,id:run.id,ms:run.ms}
}

// Strongest near the player. Past the soft leash the target curves toward
// rest and waits. At the end of the route even a slow flyer can close in.
export function chasePace(gap){
 return (1.09-.09*smooth((gap-1.5)/5))*(1-smooth((gap-8)/14))
}

function cross(run,i){
 const {id,p,site,rings,city}=run
 const center=site.rings[i]
 if(rings.includes(i)||dist(p,center)>ringRadius[id]||!clearSight(city,p,center))return false
 rings.push(i)
 run.ring=rings.length
 if(id!=='whale'){
   run.boost=1.7
   run.boostEnd=run.time+run.boost
   run.multiplier=1.35
 }
 if(id==='crane'&&i===bridgeRing)run.bridge=true
 return true
}

function chase(run){
 const {p,path,id,gates}=run
 // Compare progress along the same reach, not just straight-line distance.
 // A player who has overtaken the bird should never have to double back to
 // release its leash. The nearby projection also disambiguates hairpins.
 let near=nearestAlong(path,p,run.playerS-4,run.playerS+5)
 if(near.d>4&&run.ticks%12===0)near=nearestAlong(path,p)
 run.playerS=near.s
 const lead=near.d<6?run.s-near.s:0
 const gap=Math.max(dist(p,run.target),lead*.93)
 if(gap>=19.5)run.waiting=true
 if(gap<=14||lead<0)run.waiting=false
 const normal=run.baseSpeed*chasePace(gap)
 const pace=lead<0?Math.max(normal,Math.min(22,run.baseSpeed*1.09-lead*2.35)):normal
 run.speed=run.waiting?0:pace*(run.stun>0?.23:1)
 run.s=Math.min(path.length,run.s+run.speed/hz)
 if(run.s===path.length)run.speed=0
 moveTarget(run)
 if(id==='hat'){
   if(run.nextRing>=0&&cross(run,run.nextRing))run.nextRing=run.ring<gates.length?run.ring:-1
   run.catchable=run.ring===gates.length
 }else{
   // The third ring marks the physical underpass. Missing an optional boost
   // never sends a player back up the river to collect it.
   for(let i=0;i<gates.length;i++)cross(run,i)
   run.trail=near.d<=1.8&&near.s<=run.s&&run.s-near.s<=10
   if(run.trail&&!run.boost)run.multiplier=1.12
   run.nextRing=gates.findIndex((s,i)=>!run.rings.includes(i)&&
     (i===bridgeRing||s>near.s+.25&&(run.bridge?i>bridgeRing:i<bridgeRing)))
   run.catchable=run.bridge&&(run.progress>=.78||run.stun>0&&run.s>=gates[bridgeRing])
   if(run.catchable&&(gap<10||run.stun>0))run.nextRing=-1
 }
 if(run.catchable&&dist(p,run.target)<=catchRadius[id]&&clearSight(run.city,p,run.target)){
   run.caught=true
   finish(run)
 }
}

function escort(run){
 const {path,p,site}=run
 const gap=dist(p,run.target)
 if(gap>11.5)run.waiting=true
 else if(gap<6.25)run.waiting=false
 if(run.waiting){run.speed=0;return}
 if(run.nextRing>=0&&cross(run,run.nextRing)){
   run.nextRing=run.ring<run.gates.length?run.ring:-1
 }
 const limit=run.nextRing<0?path.length:run.gates[run.nextRing]
 const atDock=run.nextRing<0&&dist(p,site.end)<=4.1
 const near=nearestAlong(path,p,run.s,Math.min(limit,run.s+16))
 // Follow behind the pilot along the river, not across a bridge abutment.
 // When they pause by a gate the escort should catch up without overtaking.
 const desired=atDock?path.length:near.d>6?run.s:near.s-1.22
 run.speed=clamp((desired-run.s)*3.1,0,run.baseSpeed*(1+.54*smooth((gap-3)/6)))
 run.s=Math.min(path.length,run.s+run.speed/hz)
 moveTarget(run)
 if(atDock&&path.length-run.s<1.25&&clearSight(run.city,p,run.target))finish(run)
}

function takeoffPoint(run){
 return run.platform?.p||run.boarded||run.climb.at(-1)?.p||run.site.start
}

function step(run){
 const {id,air,p}=run
 if(id==='koi')moveFloat(run)
 run.stun=Math.max(0,run.slowEnd-run.time)
 run.boost=Math.max(0,run.boostEnd-run.time)
 run.multiplier=run.boost>0?1.35:1
 run.trail=false
 if(run.phase==='climb'&&air){
   const aim=above(run.climb[run.step].p)
   if(dist(p,aim)<=climbRadius(run)&&clearSight(run.city,p,aim)&&
      (!run.lastLedge||dist(p,run.lastLedge)>.46)){
     run.lastLedge=p.slice()
     climbOne(run)
   }
 }
 if(run.phase==='launch'&&air&&near(p,takeoffPoint(run),5.6,9.4)){
   run.phase=id==='whale'?'escort':id==='tea'?'stars':id==='koi'?'shadows':'chase'
 }
 if(run.phase==='return'||run.phase==='sit'){
   run.phase=near(p,run.site.end,3.8,4.7)?'sit':'return'
 }
 if(!air){run.speed=0;return}
 if(run.phase==='chase')chase(run)
 else if(run.phase==='escort')escort(run)
}

// Consume elapsed simulation seconds on a fixed grid; interpolate the actual
// controller samples, never take over its collision response or fly the hero.
// Supplying no frame pauses the run. An explicit rescue has no swept path.
export function tickChase(run,dt,{p,air=false}={}){
 if(run.phase==='done'||!worldPoint(p)||!Number.isFinite(dt)||dt<=0||dt>300)return run
 const prev=run.p.slice(),at=run.elapsed
 run.elapsed+=dt
 run.air=!!air
 const ticks=Math.floor(run.elapsed*hz+1e-8)
 const sweep=dist(prev,p)<=dt*36+.32
 if(!sweep&&run.path)run.playerS=nearestAlong(run.path,p).s
 for(;run.ticks<ticks&&run.phase!=='done';){
   run.time=++run.ticks/hz
   const u=sweep?clamp((run.time-at)/dt,0,1):1
   for(let k=0;k<3;k++)run.p[k]=prev[k]+u*(p[k]-prev[k])
   step(run)
 }
 if(run.phase!=='done'){
   for(let k=0;k<3;k++)run.p[k]=p[k]
   run.ms=Math.round(run.time*1000)
 }
 return run
}

export function chaseHint(run){
 const {id,phase,site,p,targets}=run
 const hint=(kind,p,radius,index=0,total=1,tool='')=>({kind,p,radius,index,total,tool,via:chaseGuide(run)})
 if(phase==='done')return null
 if(phase==='climb'){
   const q=run.climb[run.step].p
   return hint('climb',run.air?above(q):q,climbRadius(run),run.step,run.climb.length)
 }
 if(phase==='board')return hint('board',run.platform?.p||run.climb.at(-1)?.p||run.site.start,2.45)
 if(phase==='launch')return hint('launch',takeoffPoint(run),5.6)
 if(phase==='return'||phase==='sit')return hint(phase,site.end,phase==='sit'?1.9:3.8)
 if(phase==='chase'||phase==='escort'){
   if(!run.air)return hint('launch',p,5.6)
   if(phase==='escort'&&run.waiting)return hint('wait',run.target,6.25)
   const i=run.nextRing
   if(i>=0)return hint('ring',site.rings[i],ringRadius[id],i,site.rings.length)
   if(phase==='escort')return hint('end',site.end,4.1)
   return hint('catch',run.target,catchRadius[id])
 }
 if(!run.air&&['stars','shadows','fuse'].includes(phase))return hint('launch',p,5.6)
 const indices=shotIndices(run)
 const i=indices.reduce((a,b)=>dist(p,targets[a])<=dist(p,targets[b])?a:b)
 return hint('shot',targets[i],hitRadius[phase],i,targets.length,chaseTool(phase))
}
