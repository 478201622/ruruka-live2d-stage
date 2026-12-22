import {distance as dist} from './water3d-path.js'
import {jets,kits,heading,wrap,aim,trajectory,clamp} from './water3d-guns.js'
import {beginTrial,tickTrial,orderBot} from './water3d-stages.js'
import {equip,strideFactor,screenHit,tickItems} from './water3d-items.js'
import {followPath} from './water3d-wayfinding.js'
export {kits,heading,wrap,dist}
export const names=['你','铃音','小满','阿澄']
export const dt=1/60,shield=1.73,refill=1.22,body=.338
const {max,min,sin,cos,atan2,hypot,sqrt,abs,PI}=Math
const resetTime=(a,keys)=>{for(const k of keys)a[k]=max(0,a[k]-dt)}
const xy=a=>({x:a.x,y:a.y})
export function lineup(kit=0,ally=0,rival=1){
 const spare=[0,1,2,3].filter(k=>k!==kit)
 return names.map((name,id)=>{
  const team=id===0||id===ally?0:ally||id===rival?1:null
  const pick=spare.includes(id)?id:spare[0]
  if(id)spare.splice(spare.indexOf(pick),1)
  return {name,id,kit:id?pick:kit,team}
 })
}
function figure(area,role,at){
 const a={...role,...area.position(xy(at)),name:at.name||role.name,
  yaw:at.yaw??(role.id?PI:0),vx:0,vy:0,steps:0,motion:0,points:0,
  dash:0,rest:0,dashX:0,dashY:0,cool:0,water:kits[role.kit].tank,guard:0,flank:0,
  side:1,kick:0,shotCount:0,think:0,route:null,fill:null,fills:0,soak:0,
  lock:null,pitch:0,raise:0,look:0,stride:0,timeout:0,stuck:0,foot:0}
 if(!area.nav.valid(a,true))throw Error(role.name+' 的起点不在步行区')
 return a
}
export function roam(area,player=area.spec.entry,companions=area.spec.companions){
 const players=lineup(0,1).map((r,i)=>figure(area,{...r,team:null},i?companions[i-1]:player))
 return {area,players,shots:[],tick:0,time:0,events:[],roam:true,winner:null}
}
export function nearby(s){
 const p=s.players[0]
 if(!s.area.nav.valid(p))return []
 return s.players.slice(1).filter(a=>dist(a,p)<3.72&&visible(s,p,a))
  .sort((a,b)=>dist(p,a)-dist(p,b))
}
export function match(area,{kit=0,ally=0,rival=1,from,opening=true,stage=null,tool=null}={}){
 const cast=lineup(kit,ally,rival)
 const start=from?.players||[{x:81.28,y:30.3},...area.spec.companions]
 const players=cast.filter(r=>r.team!==null).map(r=>{
  const at=start.find(a=>a.id===r.id)||start[r.id]
  const a=figure(area,r,at)
  if(!area.nav.valid(a))throw Error('请走进活动区域')
  a.cool=a.id?(opening?1.84:.66)+a.id*.13:0
  a.breakAway=opening&&a.id?1.7:0
  return a
 })
 const s={area,players,kit,ally,rival,tool,goal:ally?12:8,score:[0,0],winner:null,
  shots:[],events:[],tick:0,time:from?.time||0,focus:players.find(a=>a.team).id,manual:0}
 if(stage)beginTrial(s,stage)
 equip(s,stage)
 return s
}
export function visible(s,a,b){
 return !s.area.surface.cast({...a,z:a.z+1.18},{...b,z:b.z+1.05},s.time)
}
export function status(s,a,b){
 if(!visible(s,a,b))return '掩体后'
 if(dist(a,b)>kits[a.kit].range+body)return '靠近些'
 return b.guard>0?'保护中':'已锁定'
}
const enemies=(s,a)=>s.players.filter(b=>a.team!==b.team)
function choose(s,a){
 const price=b=>dist(a,b)+(visible(s,a,b)?0:9)+(b.guard>.3?4.5:0)
   -(a.id&&b.id===(a.id===1?0:s.ally)?1.5:0)
 const options=enemies(s,a)
 return options.length>1&&price(options[1])<price(options[0])?options[1]:options[0]
}
export function focus(s){
 // The person stopping the lamp is also the one the objective asks for.
 // Retain explicit Q selection until the player's manual lock expires.
 const guard=s.trial?.stopper,p=s.players[0]
 if(guard&&s.manual<=s.tick&&guard.guard<.01&&dist(p,guard)<kits[p.kit].range&&visible(s,p,guard))return guard
 return s.players.find(b=>b.id===s.focus)||choose(s,s.players[0])
}
export function switchFocus(s,id){
 const targets=enemies(s,s.players[0])
 s.focus=(targets.find(p=>p.id===id)||targets[(targets.indexOf(focus(s))+1)%targets.length]).id
 s.manual=s.tick+180
}
function turn(a,yaw,speed=12){
 a.yaw+=clamp(wrap(yaw-a.yaw),-speed*dt,speed*dt)
}
function move(s,a,x,y){
 const pace=!s.roam&&!a.dash?strideFactor(a):1
 s.area.nav.move(a,pace*x*dt,pace*y*dt,s.roam)
}
function faceMove(s,a,theta,speed){
 turn(a,theta)
 move(s,a,sin(theta)*speed,cos(theta)*speed)
}
function feet(s,a,old){
 a.vx=(a.x-old.x)/dt;a.vy=(a.y-old.y)/dt
 const speed=hypot(a.vx,a.vy)
 const angle=wrap(atan2(a.vx,a.vy)-a.yaw)
 let stride=angle
 if(stride>PI/2)stride-=PI
 if(stride< -PI/2)stride+=PI
 if(speed>.08)a.stride+=clamp(stride-a.stride,-.135,.135)
 a.steps+=min(5.2,speed)*dt/(1.24+.92*clamp((speed-1.57)/1.68))*(cos(angle)<-.1?-1:1)
 a.motion+=(min(1,speed/1.4)-a.motion)*.22
 a.foot+=min(5.2,speed)*dt
 if(a.foot>.91){
  a.foot-=.91
  if(!a.id||dist(a,s.players[0])<5){
   const patch=s.area.surface.cast({...a,z:a.z+.24},{...a,z:a.z-.27},s.time)
   const material=patch?.tag===744?'grass':patch?.material||'stone'
   s.events.push({type:'step',id:a.id,material})
  }
 }
}
export function walk(s,input){
 const {x,y}=input,p=s.players[0],len=hypot(x,y),before=xy(p)
 s.events=[];s.tick++;s.time+=dt
 p.rest=max(0,p.rest-dt);p.dash=max(0,p.dash-dt)
 if(input.dash&&!p.rest&&len>.1){p.rest=1.8;p.dash=.21}
 if(len>.03){
  const speed=p.dash?9:len>.58?3.36:1.62
  faceMove(s,p,atan2(x,y),speed*min(1,len*1.7))
 }
 for(const a of s.players.slice(1)){
  const d=dist(a,p)
  if(d<6)turn(a,heading(a,p),2.66)
  if(d<body*2+.12)move(s,p,sin(heading(a,p))*3.9,cos(heading(a,p))*3.9)
 }
 feet(s,p,before)
}

// A refill is a single transaction. A held key never starts a second one.
// Shots and impacts are resolved before the last frame of the transaction.
export function cancelDraw(s,a=s.players[0]){
 if(!a.fill)return
 a.fill=null
 s.events.push({type:'cancel',id:a.id})
}
export function pauseMatch(s){
 if(s.winner!==null||s.paused)return
 s.paused=true
 s.trail=null
 for(const a of s.players)cancelDraw(s,a)
}
function draw(s,a){
 if(a.fill||a.lock||a.dash||a.water>=kits[a.kit].tank)return false
 const w=s.area.waterAt(a,s.time)
 if(!w)return false
 a.fill={w,at:xy(a),elapsed:0,duration:a.ladle?.7:refill}
 a.ladle=0
 a.aimYaw=null;a.pitch=0;a.route=a.goal=null
 s.events.push({type:'draw',id:a.id,...xy(w),z:w.z})
 return true
}
function finishDraw(s,a){
 const f=a.fill
 if(!f)return
 if(dist(a,f.at)>.06||!s.area.canDraw(a,f.w,s.time)){cancelDraw(s,a);return}
 turn(a,heading(a,f.w),9)
 const was=Math.floor(f.elapsed*4)
 f.elapsed+=dt
 const index=Math.floor(f.elapsed*4)
 if(index>was)s.events.push({type:'gulp',id:a.id,index})
 if(f.elapsed+1e-9<f.duration)return
 a.water=kits[a.kit].tank;a.fills++
 a.fill=null;a.cool=max(a.cool,.22)
 s.events.push({type:'full',id:a.id,w:f.w,...xy(f.w),z:f.w.z})
}
function trace(s,a,b){
 const h=s.area.surface.cast(a,b,s.time)
 if(!s.screens.length)return h
 const w=screenHit(s,a,b)
 return w&&(!h||w.t<h.t)?w:h
}
function muzzleHit(s,a,p){
 return trace(s,{...a,z:a.z+1.18},p.start)
}
function splash(s,p,h){
 const {wall,...hit}=h
 if(wall)wall.hp--
 s.events.push({type:'splash',id:p.id,team:p.team,kit:p.kit,...hit})
}
export function warning(s,a){
 if(!a.lock)return []
 return jets(a).map(p=>{
  const blocked=muzzleHit(s,a,p)
  if(blocked)return [{...a,z:a.z+1.18},blocked]
  const points=[p.start]
  for(let d=.65;d<p.range+.65;d+=.65){
   const to=trajectory(p,min(d,p.range))
   const h=trace(s,points.at(-1),to)
   points.push(h||to)
   if(h)break
  }
  return points
 })
}
function fire(s,a){
 if(a.water<=0||a.fill||a.cool)return
 const streams=jets(a)
 if(a.primed){for(const p of streams)p.froth=true;a.primed=0}
 a.water--;a.kick=.156;a.shotCount++
 a.cool=kits[a.kit].delay+(a.id?.08:0)
 s.events.push({type:'fire',id:a.id,kit:a.kit,origin:streams[0].start,hand:streams[0].hand})
 for(const p of streams){
  if(s.trial)p.from={...xy(a),z:a.z}
  const hit=muzzleHit(s,a,p)
  if(hit)splash(s,p,hit)
  else s.shots.push(p)
 }
}
function impact(s,p,b,q){
 const attacker=s.players.find(a=>a.id===p.id)
 if(b.guard>0){splash(s,p,{...q,material:'bubble'});return}
 cancelDraw(s,b)
 b.guard=shield;b.soak=.32;b.boost=0
 if(p.froth&&!b.dash)b.snare=2.6
 if(b.id){
  b.flank=.78+.14*((s.tick+b.id)%3)
  b.side=(s.score[p.team]+b.id)%2?1:-1
  b.lock=null;b.route=null
 }
 attacker.points++
 s.events.push({type:'hit',...q,id:p.id,kit:p.kit,team:p.team,victim:b.id,material:'body',from:p.from})
 if(++s.score[p.team]>=s.goal&&!s.trial)s.winner=p.team
}
function stepJet(s,p){
 const k=kits[p.kit],len=min(k.speed*dt,p.range-p.travel)
 const q=trajectory(p,p.travel+len),h=trace(s,p,q)
 let hit=h?.t??Infinity,victim=null
 for(const b of s.players){
  if(b.team===p.team)continue
  const x=b.x-p.x,y=b.y-p.y,along=x*p.dx+y*p.dy,side=x*p.dy-y*p.dx
  const disc=((b.guard?.6:body)+k.r)**2-side**2
  if(disc<0||along+sqrt(disc)<0)continue
  const t=max(0,(along-sqrt(disc))/len)
  const z=p.z+(q.z-p.z)*t-b.z
  if(t<=1&&t<hit&&z>-.01&&z<1.78+k.r){
   // A large splash at a corner must not score through the tree itself.
   const pt=trajectory(p,p.travel+t*len)
   if(!s.area.surface.cast(pt,{x:b.x,y:b.y,z:b.z+z},s.time)){
    hit=t;victim=b
   }
  }
 }
 p.travel+=len*min(1,hit);p.age+=dt
 Object.assign(p,trajectory(p,p.travel))
 if(victim){impact(s,p,victim,xyzHit(p));return false}
 if(h){splash(s,p,h);return false}
 if(p.travel>=p.range-1e-6){
  splash(s,p,{...xyzHit(p),material:'mist'});return false
 }
 return true
}
const xyzHit=({x,y,z})=>({x,y,z})

// Follow short, verified segments. When two people reach the same bank,
// choose an unoccupied approach, then make a new plan if a body blocks it.
function navigate(s,a,goal,speed,face=true){
 const nav=s.area.nav
 if(!a.route?.length||!nav.line(a,a.route[0])||a.stuck>.37){
  const others=s.players.filter(b=>b!==a&&dist(b,goal)>.3).map(b=>({...xy(b),r:.87}))
  a.route=nav.route(a,goal,others)
  a.stuck=0
 }
 if(!a.route?.length)return false
 while(a.route.length>1&&dist(a,a.route[0])<.055&&nav.line(a,a.route[1]))a.route.shift()
 const to=a.route[0],angle=heading(a,to)
 if(face)turn(a,angle)
 const v=min(speed,dist(a,to)/(dt*strideFactor(a)))
 move(s,a,sin(angle)*v,cos(angle)*v)
 if(dist(a,to)<.004)a.route.shift()
 return true
}
function thirsty(s,a,well=null){
 if((well==null||s.area.canDraw(a,s.area.wells[well],s.time))&&draw(s,a))return
 const others=s.players.filter(p=>p!==a)
 a.think-=dt
 if(!a.goal||a.think<=0||!a.route?.length||a.stuck>.4){
  const plan=s.area.guide(a,others,a.stuck>.3||a.goal&&dist(a,a.goal)<.12?a.goal:null,well)
  a.goal=plan?.goal;a.route=plan?.route;a.think=.78
 }
 if(a.goal)navigate(s,a,a.goal,3.11)
}
function strafe(s,a,dir,speed,forward){
 const theta=a.yaw,x=sin(theta),y=cos(theta)
 const ux=x*forward+y*dir*speed,uy=y*forward-x*dir*speed
 if(s.area.nav.line(a,{x:a.x+ux*.13,y:a.y+uy*.13}))move(s,a,ux,uy)
 else{
  a.side=-dir
  move(s,a,x*forward-y*dir*speed,y*forward+x*dir*speed)
 }
}
// Repeated shots from one water access give onlookers time to anticipate
// the next volley. Moving off the bank clears that read immediately.
function bankWatch(s,p){
 if(s.trial)return
 if(p.post&&dist(p,p.post)>1.35)p.post=null
 if(s.tick%12!==1)return
 if(!s.area.waterAt(p,s.time)){p.post=null;return}
 if(!p.post)p.post={...xy(p),since:s.tick,shots:p.shotCount}
 p.post.exposed=s.tick-p.post.since>=216&&p.shotCount-p.post.shots>=3
}
function burst(s,a,x,y){
 a.dashX=x;a.dashY=y
 a.dash=.205;a.rest=1.85;a.snare=0
 s.events.push({type:'dash',id:a.id})
}
// Leave a stationary shooter's incoming stream on the same cooldown as
// the player. Prefer crossing behind a tree or lantern and emerging with
// a clear return shot. Reject blocked, submerged or occupied approaches.
function sideExit(s,a,b){
 if(a.rest||a.guard>.27)return false
 const threat=s.shots.some(j=>{
  if(j.id!==b.id||j.travel<.94)return false
  const x=a.x-j.x,y=a.y-j.y
  const k=kits[j.kit],d=x*j.dx+y*j.dy
  return d>.65&&d<min(j.range-j.travel,.34*k.speed)&&d>k.speed*a.guard&&abs(x*j.dy-y*j.dx)<body+k.r+.18
 })
 if(!threat)return false
 const theta=heading(a,b)
 let score=-Infinity,best
 for(const side of [a.side,-a.side])for(const turn of [1.48,1.01,1.98]){
  const dx=sin(theta+side*turn),dy=cos(theta+side*turn)
  const at=d=>s.area.position({x:a.x+d*dx,y:a.y+d*dy})
  const end=at(2.18)
  if(!s.area.nav.line(a,end)||s.players.some(o=>o!==a&&dist(o,end)<1.03))continue
  const cost=(visible(s,end,b)?3:0)+(visible(s,at(1.14),b)?0:2)-.15*abs(dist(b,end)-6.4)
  if(cost>score){score=cost;best={dx,dy,side}}
 }
 if(!best)return false
 burst(s,a,best.dx,best.dy)
 if(!b.post.warned){
  b.post.warned=true
  s.events.push({type:'hint',id:b.id,msg:'对手绕侧 · 换个位置'})
 }
 a.side=-best.side;a.route=null;a.aimYaw=null
 return true
}
function bot(s,a){
 if(a.fill)return
 if(a.dash){move(s,a,a.dashX*10,a.dashY*10);return}
 const order=orderBot(s,a,dt)
 if(!a.water||order?.well!=null&&!a.lock){a.lock=null;thirsty(s,a,order?.well);return}
 a.goal=null
 if(a.lock){
  if((a.lock.left-=dt)<=0){fire(s,a);a.lock=null}
  return
 }
 if((a.think-=dt)<=0||!a.enemy){
  a.think=.23;a.enemy=choose(s,a);a.route=null
 }
 const b=a.enemy,d=dist(a,b),theta=heading(a,b),k=kits[a.kit]
 if(a.breakAway>0){
  // Set off on foot from the invitation, without relocating the player.
  a.breakAway-=dt
  const run=heading(s.players[0],a)+(a.id-2)*.45
  faceMove(s,a,run,2.78)
  return
 }
 turn(a,theta)
 const open=visible(s,a,b)
 const held=b.post?.exposed&&open
 if(held){
  if(a.guard<1.18)a.flank=0
  if(sideExit(s,a,b)){move(s,a,a.dashX*10,a.dashY*10);return}
 }
 if(a.flank>0){
  a.flank-=dt
  strafe(s,a,a.side,2.92,d>6?1.14:d<4?-1.53:0)
  return
 }
 if(order?.regroup){
  if(a.travelTo!==order.mark){a.route=null;a.travelTo=order.mark}
  if(navigate(s,a,order.mark,3.11,false))return
 }else a.travelTo=null
 const lead=held?.68+.045*a.id+d/k.speed:.72
 if(!a.cool&&open&&d<=k.range&&b.guard<lead&&abs(wrap(theta-a.yaw))<.12){
  const target=aim(a,b)
  a.yaw=theta;a.aimYaw=target.yaw;a.pitch=target.pitch
  if(!muzzleHit(s,a,jets(a)[0])){
   const delay=(a.team?.79:.67)+.045*a.id
   a.lock={left:delay,delay,to:b.id}
   if(!b.id)s.events.push({type:'alert',id:a.id})
   return
  }
 }
 a.aimYaw=null;a.pitch*=.78
 if(order?.mark&&navigate(s,a,order.mark,2.97,false))return
 // A longer rifle can watch a well from across the lane. Other weapons
 // need a closer angle. Do not abandon a clear shot to run at the bank.
 if(held&&k.range>kits[b.kit].range+2&&d<k.range*.88){
  const standoff=min(k.range*.74,kits[b.kit].range+1.8)
  strafe(s,a,a.side,1.83,d<standoff?-2.22:.24)
  return
 }
 if(!open||d>min(k.range*.79,7.6)){
  if(navigate(s,a,b,2.67,false))return
 }
 const dir=sin(s.tick*.031+a.id*2.16)>0?1:-1
 strafe(s,a,dir,1.56,d<3.61?-1.86:d>6.6?1.17:.12)
}
function human(s,a,input){
 const {x=0,y=0}=input,len=hypot(x,y),speed=3.36/max(1,len)
 const pressed=input.refill&&!s.held
 s.held=!!input.refill
 if(a.fill){
  if(len>.08||input.fire||input.dash||pressed||input.cancel)cancelDraw(s,a)
  else return
 }else if(pressed&&len<=.08&&!input.fire&&!input.dash&&draw(s,a))return
 if(input.dash&&!a.rest){
  burst(s,a,len?x/len:cos(a.yaw),len?y/len:-sin(a.yaw))
 }
 if(a.dash)move(s,a,a.dashX*10,a.dashY*10)
 else move(s,a,x*speed,y*speed)
 if(!a.water){
  if(input.fire&&!s.dry)s.events.push({type:'empty',id:0})
  s.dry=!!input.fire
  a.aimYaw=null;a.pitch*=.81
  if(len>.05)turn(a,atan2(x,y))
  return
 }
 s.dry=false
 if(!(s.manual>s.tick)&&s.tick%10===0&&s.ally){
  const old=focus(s),other=choose(s,a)
  if(!visible(s,a,old)||old.guard>.45||dist(a,other)+2.1<dist(a,old))s.focus=other.id
 }
 const target=focus(s),theta=heading(a,target)
 turn(a,theta,17)
 const k=kits[a.kit],lag=min(.42,dist(a,target)/k.speed)*.82
 const lead={x:target.x+target.vx*lag,y:target.y+target.vy*lag,z:target.z}
 const firing=abs(wrap(theta-a.yaw))<.22
 if(!firing){a.aimYaw=null;a.pitch*=.81;return}
 const shot=aim(a,visible(s,a,lead)?lead:target)
 a.aimYaw=shot.yaw;a.pitch=shot.pitch
 if(input.fire)fire(s,a)
}
function separate(s){
 for(const a of s.players)for(const b of s.players)if(a.id<b.id){
  const d=dist(a,b)
  if(d>.817)continue
  const theta=heading(a,b),dx=sin(theta),dy=cos(theta)
  const push=min((.817-d)/dt,5)
  const fixedA=a.fill||a.lock,fixedB=b.fill||b.lock
  const k=fixedA?0:fixedB?1:.5
  if(k)move(s,a,-dx*k*push,-dy*k*push)
  if(!fixedB)move(s,b,dx*(1-k)*push,dy*(1-k)*push)
 }
}
export function step(s,input={}){
 s.events=[]
 if(s.winner!==null||s.paused)return
 s.tick++;s.time+=dt
 const old=s.players.map(xy)
 for(const a of s.players)resetTime(a,['cool','guard','kick','dash','rest','soak'])
 tickItems(s,dt,input)
 human(s,s.players[0],followPath(s,input))
 bankWatch(s,s.players[0])
 for(const b of s.players.slice(1))bot(s,b)
 separate(s)
 const live=[]
 for(const p of s.shots){
  if(stepJet(s,p))live.push(p)
  if(s.winner!==null)break
 }
 s.shots=live
 s.players.forEach((a,i)=>{
  if(s.winner===null)finishDraw(s,a)
  a.stuck=dist(a,old[i])<.011&&!a.lock&&!a.fill?a.stuck+dt:0
  a.raise+=clamp((a.fill?1:0)-a.raise,-.093,.073)
  feet(s,a,old[i])
 })
 if(s.trial)tickTrial(s,dt)
}
