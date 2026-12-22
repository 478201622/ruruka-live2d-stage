import {stages} from './splash-stages.js'
import {initQuest,beginStep,resolveQuest,shielded,mobility,decoy,intent} from './splash-quest.js'

// A fixed-step local match. State lives for this round only. No writes to
// the walking, flight or album saves. Actor 0 is always the human player.
export const guests=[
 {name:'你',likes:[0,1,2,3]},
 {name:'铃音',likes:[1,3,0,2],hello:'我在灯下等你！'},
 {name:'小满',likes:[2,0,3,1],hello:'算我一个！'},
 {name:'阿澄',likes:[3,0,2,1],hello:'我也来！'}
]
export const kits=[
 {name:'薄荷双枪',tag:'双枪',bonus:'连发更快',tank:22,range:518,speed:705,r:8,delay:.32,fan:[0]},
 {name:'流星长枪',tag:'长枪',bonus:'射程更远',tank:9,range:940,speed:940,r:8,delay:.85,fan:[0]},
 {name:'金鱼花洒',tag:'花洒',bonus:'一次三束',tank:11,range:505,speed:699,r:9,delay:.65,fan:[-.19,0,.19]},
 {name:'鲸鱼水炮',tag:'水炮',bonus:'水团更大',tank:10,range:675,speed:720,r:21,delay:.70,fan:[0]}
]
export const targetScore=ally=>ally?12:8
export function lineUp(kit=0,ally=0){
 const used=new Set([kit])
 return guests.map((g,id)=>{
  const team=id===0?0:ally?(id===ally?0:1):id===1?1:null
  const weapon=!id?kit:team===null?null:g.likes.find(k=>!used.has(k))
  if(weapon!==null)used.add(weapon)
  return {id,kit:weapon,team}
 })
}
export function match(kit=0,ally=0,seed=17,arena=0){
 if(!boards[arena])throw new RangeError('Unknown arena')
 const crew=lineUp(kit,ally).filter(a=>a.team!==null)
 const counts=[0,0]
 const players=crew.map(a=>{
  const side=a.team,n=counts[side]++
  return {...a,arena,x:side?770:230,y:ally?(n?320:240):280,
   vx:0,vy:0,look:side?Math.PI:0,score:0,hit:0,hurt:0,smile:0,kick:0,
   water:kits[a.kit].tank,filling:-1,fill:0,pressed:false,refills:0,
   cool:a.id ? .48+.095*a.id : 0,steps:0,lock:null,route:[],think:0}
 })
 return {players,arena,goal:targetScore(ally),signal:null,teamwork:0,seed:seed>>>0,goals:[0,0],winner:null,shots:[],events:[],tick:0}
}
export function chapterStart(index,options={}){
 if(!stages[index])throw new RangeError('Unknown stage')
 const {kit=0,ally=2,seed=149+index*17}=options
 const g=match(kit,index<2?0:ally||2,seed,venues.length+index)
 initQuest(g,index,options)
 return g
}
export const field={w:1000,h:560}
export const radius=21
export const actionDt=1/60
export const shieldTime=1.74
// Coordinates are the actor's footprint on the board. Art, aim, navigation
// and droplets all use these same solid footprints.
const solids=rows=>rows.map(([x,y,w,h,kind])=>({x,y,w,h,kind}))
export const venues=[
 {name:'花灯街',hint:'花台和木箱能挡水',cover:solids([
  [225,100,128,75,'petals'],[647,100,128,75,'crate'],
  [225,385,128,75,'crate'],[647,385,128,75,'petals'],
  [454,166,92,62,'barrel'],[454,332,92,62,'barrel']
 ])},
 {name:'荷花池',hint:'绕过中央的荷花池',cover:solids([
  [115,90,132,74,'petals'],[753,396,132,74,'petals'],
  [129,389,109,78,'crate'],[762,93,109,78,'crate'],
  [312,141,72,91,'barrel'],[616,328,72,91,'barrel'],[452,218,96,124,'lotus']
 ])},
 {name:'金鱼湾',hint:'中路开阔，留意远射',cover:solids([
  [101,167,74,82,'buoy'],[825,311,74,82,'buoy'],
  [304,72,90,110,'crate'],[606,378,90,110,'crate'],
  [160,389,113,70,'buoy'],[727,101,113,70,'buoy'],
  [452,365,84,72,'barrel'],[464,123,84,72,'barrel']
 ])}
]
export const boards=venues.concat(stages)
export const cover=venues[0].cover
const solidsFor=p=>boards[p.arena??0].cover
const {min,max,hypot,atan2,cos,sin,abs}=Math
const limit=(n,low,high)=>max(low,min(n,high))
const dist=(p,q)=>hypot(q.x-p.x,q.y-p.y)
function inside(p,b,r){
 return p.x>b.x-r&&p.x<b.x+b.w+r&&p.y>b.y-r&&p.y<b.y+b.h+r
}
export const walkable=p=>p.x>=radius&&p.x<=field.w-radius&&p.y>=radius&&p.y<=field.h-radius&&!solidsFor(p).some(b=>inside(p,b,radius))
// Swept segment vs expanded boxes. Tangency at a walkable corner is OK.
function fence(p,q,r,blocks=solidsFor(p)){
 const dx=q.x-p.x,dy=q.y-p.y
 let first=Infinity
 for(const b of blocks){
  let lo=0,hi=1
  if(abs(dx)<1e-8){
   if(p.x<=b.x-r||p.x>=b.x+b.w+r)continue
  }else{
   const u=(b.x-r-p.x)/dx,v=(b.x+b.w+r-p.x)/dx
   lo=max(lo,min(u,v));hi=min(hi,max(u,v))
  }
  if(hi<=lo)continue
  if(abs(dy)<1e-8){
   if(p.y<=b.y-r||p.y>=b.y+b.h+r)continue
  }else{
   const u=(b.y-r-p.y)/dy,v=(b.y+b.h+r-p.y)/dy
   lo=max(lo,min(u,v));hi=min(hi,max(u,v))
  }
  if(hi>lo)first=min(first,lo)
 }
 return first
}
export function clearShot(p,q,r=kits[p.kit].r){return fence(p,q,r)>1}
export function traceWater(p,to){
 const k=kits[p.kit]
 const ratio=min(1,k.range/max(dist(p,to),.00001))
 const x=(to.x-p.x)*ratio,y=(to.y-p.y)*ratio
 const stop=fence(p,{x:p.x+x,y:p.y+y},k.r)
 const f=min(1,stop)
 return {end:{x:p.x+x*f,y:p.y+y*f},blocked:stop<=1}
}
function move(p,dx,dy){
 const blocks=solidsFor(p)
 p.x=limit(p.x+dx,radius,field.w-radius)
 for(const b of blocks)if(inside(p,b,radius))p.x=dx>0?b.x-radius:b.x+b.w+radius
 p.y=limit(p.y+dy,radius,field.h-radius)
 for(const b of blocks)if(inside(p,b,radius))p.y=dy>0?b.y-radius:b.y+b.h+radius
}
function travel(g,a,c){
 const x=c.x||0,y=c.y||0,len=max(1,hypot(x,y))
 const speed=a.id===0?204:a.id===1?141:a.id===2?155:149
 const k=speed*mobility(g,a)/len*(a.hurt>shieldTime-.18 ? .72 : 1),px=a.x,py=a.y
 move(a,k*x*actionDt,k*y*actionDt)
 a.vx=(a.x-px)/actionDt;a.vy=(a.y-py)/actionDt
 a.steps+=hypot(a.x-px,a.y-py)
}
function separate(players){
 for(let i=1;i<players.length;i++)for(let j=0;j<i;j++){
  const a=players[i],b=players[j],d=dist(a,b)
  if(a.bound||b.bound||d>=radius*2)continue
  const amount=(radius*2-d)*.5
  const x=d?(a.x-b.x)/d*amount:amount,y=d?(a.y-b.y)/d*amount:0
  move(a,x,y);move(b,-x,-y)
 }
}
// Targeting favors clear lines, respects
// the selected opponent, and never redirects a blocked manual shot.
export function sight(g,a,mark=-1){
 const k=kits[a.kit]
 let best=null,weight=Infinity
 for(const b of g.players){
  if(a.team===b.team||b.bound)continue
  const d=dist(a,b),clear=clearShot(a,b),near=d<k.range+radius+k.r
  // Spread NPC shots when both opponents are exposed. A player call wins.
  const share=a.id!==0||g.signal?.on===b.id
  const covered=share&&g.players.some(f=>f.team===a.team&&f.id!==a.id&&f.lock?.on===b.id)
  const defending=g.quest?.stalled&&a.team===0?intent(g,b):null
  const onGoal=defending&&['抢灯','拦车'].includes(defending.kind)&&dist(b,defending.point)<=105
  const v=(onGoal&&clear&&near&&!b.hurt?-540:0)+(covered?480:0)+(b.id===mark?-10000:0)+(clear?0:1800)+(near?0:950)+(b.hurt>.42?670:0)+d
  if(v<weight){best={b,d,clear,near};weight=v}
 }
 if(!best)return null
 const {b,d,clear}=best
 const lead=clear ? .45*min(.53,d/k.speed) : 0
 let aim={x:b.x+b.vx*lead,y:b.y+b.vy*lead}
 if(clear&&!clearShot(a,aim))aim={x:b.x,y:b.y}
 const angle=atan2(aim.y-a.y,aim.x-a.x)
 return {...best,angle,...traceWater(a,aim)}
}
function spray(g,a,angle){
 const k=kits[a.kit]
 a.kick=1;a.cool=k.delay;a.water--
 if(!a.water){a.route=[];a.think=0}
 const surge=!a.id&&!!g.quest?.effects.surge
 if(surge)delete g.quest.effects.surge
 const speed=surge?k.speed*1.38:k.speed
 for(const s of surge?[-.24,-.12,0,.12,.24]:k.fan){
  const vx=cos(angle+s)*speed,vy=sin(angle+s)*speed
  const called=g.signal?.friend===a.id ? g.signal.at : -1
  g.shots.push({by:a.id,team:a.team,arena:g.arena,called,x:a.x,y:a.y,vx,vy,r:k.r,left:k.range})
 }
 g.events.push({type:'spray',by:a.id,team:a.team,x:a.x,y:a.y})
}
function strike(g,s,b,point){
 if(b.hurt>0||shielded(g,b)){
  g.events.push({type:'bounce',...point,team:s.team,by:s.by,on:b.id,
   nx:point.x-b.x,ny:point.y-b.y})
  return
 }
 const a=g.players[s.by]
 b.hurt=shieldTime;b.hit++;b.think=0;a.smile=.54;a.score++;g.goals[a.team]++
 const together=!!g.signal&&s.called===g.signal.at&&b.id===g.signal.on&&a.id===g.signal.friend
 if(together){g.teamwork++;g.signal=null}
 g.events.push({type:'hit',x:b.x,y:b.y,by:s.by,on:b.id,team:a.team,together})
 if(!g.quest&&g.goals[a.team]===g.goal){
  g.signal=null;g.winner=a.team
  g.events.push({type:'finish',team:a.team,by:a.id})
 }
}
function droplets(g){
 const live=[]
 for(const s of g.shots){
  const speed=hypot(s.vx,s.vy),d=min(s.left,speed*actionDt)
  const ux=s.vx/speed,uy=s.vy/speed,q={x:s.x+ux*d,y:s.y+uy*d}
  let stop=fence(s,q,s.r)*d,target=null
  for(const a of g.players){
   if(s.team===a.team||a.bound)continue
   const dx=a.x-s.x,dy=a.y-s.y,l=dx*ux+dy*uy,across=dx*uy-dy*ux
   const rr=(radius+s.r)**2-across**2
   if(rr<0)continue
   const root=Math.sqrt(rr),t=max(0,l-root)
   if(l+root>=0&&t<=d&&t<stop){stop=t;target=a}
  }
  if(target)strike(g,s,target,{x:s.x+ux*stop,y:s.y+uy*stop})
  else if(stop<=d)g.events.push({type:'block',x:s.x+ux*stop,y:s.y+uy*stop,team:s.team,by:s.by})
  else{
   s.x=q.x;s.y=q.y;s.left-=d
   if(s.left>0&&q.x>=0&&q.y>=0&&q.x<=field.w&&q.y<=field.h)live.push(s)
   else g.events.push({type:'fall',x:s.x,y:s.y,team:s.team})
  }
  if(g.winner!==null)break
 }
 g.shots=g.winner===null?live:[]
}
// A call is a short-lived request, not a bonus. The partner still has to
// find a lane and land a real droplet. Do not credit shots already in flight.
function callPartner(g,id){
 if(g.signal&&g.tick>=g.signal.until)g.signal=null
 if(!Number.isInteger(id)||g.signal?.on===id||g.players[id]?.team!==1)return
 const friend=g.players.find(a=>a.id&&a.team===0)
 if(!friend||friend.bound)return
 const target=g.players[id],p=g.players[0]
 const sign=(friend.y-p.y)*(target.x-p.x)-(friend.x-p.x)*(target.y-p.y)
 g.signal={friend:friend.id,on:id,at:g.tick,until:g.tick+240,side:sign<0?-1:1}
 // Keep an already announced shot. The next approach follows the call.
 friend.think=0
 g.events.push({type:'call',friend:friend.id,on:id})
}
// Commands are indexed by guest id. An explicit idle command lets local
// input recordings retain control of a seat for every simulation tick.
export function advance(g,commands=[]){
 g.events.length=0
 if(g.winner!==null)return
 g.tick++
 if(g.quest)beginStep(g,commands[0]||{},clearShot)
 callPartner(g,commands[0]?.call)
 const input=g.players.map(a=>commands[a.id]??(a.id?bot(g,a):{}))
 for(const a of g.players){
  for(const name of ['cool','hurt','smile'])a[name]=max(0,a[name]-actionDt)
  a.kick=max(0,a.kick-.14)
  travel(g,a,input[a.id])
 }
 separate(g.players)
 for(const a of g.players){
  const c=input[a.id]
  if(a.bound||drawWater(g,a,c))continue
  const target=sight(g,a,c.mark)
  if(!target)continue
  a.look=c.angle??target.angle
  if(c.fire&&a.water>0&&!a.cool&&!shielded(g,a))spray(g,a,a.look)
 }
 droplets(g)
 if(g.quest)resolveQuest(g)
}
// Precompute one immutable set of routes per pier. The caller only supplies
// start and end points. Switching a preview cannot change an ongoing round.
function navigation(blocks,arena){
 const corners=blocks.flatMap(b=>[b.x-radius-4,b.x+b.w+radius+4].flatMap(x=>
  [b.y-radius-4,b.y+b.h+radius+4].map(y=>({x,y}))))
 const canWalk=(p,q)=>fence(p,q,radius-.0001,blocks)>1
 const cost=corners.map(p=>corners.map(q=>p===q?0:canWalk(p,q)?dist(p,q):Infinity))
 const hops=cost.map(row=>row.map((_,i)=>i))
 for(let k=0;k<corners.length;k++)for(let i=0;i<corners.length;i++)for(let j=0;j<corners.length;j++){
  const d=cost[i][k]+cost[k][j]
  if(d<cost[i][j]){cost[i][j]=d;hops[i][j]=hops[i][k]}
 }
 function destination(raw){
  const p={x:limit(raw.x,radius,field.w-radius),y:limit(raw.y,radius,field.h-radius)}
  for(const b of blocks)if(inside(p,b,radius)){
   const opts=[{x:b.x-radius,y:p.y},{x:b.x+b.w+radius,y:p.y},
    {x:p.x,y:b.y-radius},{x:p.x,y:b.y+b.h+radius}]
   return opts.sort((a,b)=>dist(a,p)-dist(b,p))[0]
  }
  return p
 }
 function routeTo(a,point){
  const to=destination(point)
  if(canWalk(a,to))return [to]
  let length=Infinity,first=-1,last=-1
  const ends=corners.map(p=>canWalk(p,to)?dist(p,to):Infinity)
  for(const [i,p] of corners.entries())if(canWalk(a,p)){
   const d=dist(p,a)
   for(let j=0;j<corners.length;j++){
    const len=d+cost[i][j]+ends[j]
    if(len<length){length=len;first=i;last=j}
   }
  }
  if(first===-1)return []
  const path=[corners[first]]
  while(first!==last){first=hops[first][last];path.push(corners[first])}
  return [...path,to]
 }
 const spots=[...corners]
 for(let y=51;y<540;y+=77)for(let x=69;x<970;x+=86){
  if(walkable({x,y,arena}))spots.push({x,y})
 }
 return {routeTo,canWalk,spots}
}
const charts=boards.map((v,i)=>navigation(v.cover,i))
export function routeTo(a,point){return charts[a.arena??0].routeTo(a,point)}
export function follow(a,route){
 while(route.length&&dist(a,route[0])<3.6)route.shift()
 if(!route.length)return {x:0,y:0}
 const b=route[0],d=dist(a,b)
 return {x:(b.x-a.x)/d,y:(b.y-a.y)/d}
}
// Only visible, reachable water counts. A wooden crate, life ring or the
// water behind the perimeter rail never becomes a refill point.
export const fillTicks=48
export const sources=boards.map(({cover},arena)=>cover.filter(b=>b.kind==='barrel'||b.kind==='lotus').map((b,id)=>{
 const cx=b.x+b.w/2,cy=b.y+b.h/2
 const stand=[]
 for(const side of [-1,1]){
  stand.push({x:cx+side*(b.w/2+radius+8),y:cy,arena})
  stand.push({x:cx,y:cy+side*(b.h/2+radius+8),arena})
 }
 return {...b,id,cx,cy,name:b.kind==='barrel'?'水桶':'荷花池',stand:stand.filter(walkable),
  walls:cover.filter(other=>other!==b)}
}))
function waterEdge(a,w){
 const x=a.x-w.cx,y=a.y-w.cy,rx=w.w/2-5,ry=w.h/2-5
 if(w.kind==='barrel'){
  const scale=max(1,hypot(x/rx,y/ry))
  return {x:w.cx+x/scale,y:w.cy+y/scale}
 }
 return {x:w.cx+limit(x,-rx,rx),y:w.cy+limit(y,-ry,ry)}
}
export function nearWater(a){
 let best=-1,reach=radius+25
 for(const w of sources[a.arena??0]){
  const edge=waterEdge(a,w),d=dist(a,edge)
  if(d<=reach&&fence(a,edge,0,w.walls)>1){reach=d;best=w.id}
 }
 return best
}
// Pick a reachable lip of the requested source. The same route finder used
// for combat steers a player click and a thirsty NPC around obstacles.
export function waterRoute(a,requested=-1,players=[]){
 const here=nearWater(a)
 if(here>=0&&(requested<0||requested===here))return {id:here,path:[]}
 let best=Infinity,choice={id:-1,path:[]}
 for(const w of sources[a.arena??0]){
  if(requested>=0&&requested!==w.id)continue
  for(const p of w.stand){
   const path=routeTo(a,p)
   if(!path.length)continue
   let cost=0,at=a
   for(const step of path){cost+=dist(at,step);at=step}
   for(const b of players)if(b.id!==a.id&&dist(b,p)<radius*2+10)cost+=132
   if(cost<best){best=cost;choice={id:w.id,path}}
  }
 }
 return choice
}
export function stopFilling(a){
 a.filling=-1;a.fill=0
}
function drawWater(g,a,c){
 const request=!!c.refill&&!a.pressed
 a.pressed=!!c.refill
 if(c.fire||c.x||c.y){
  if(a.filling!==-1)stopFilling(a)
  return false
 }
 if(!request&&a.filling===-1)return false
 const id=nearWater(a),k=kits[a.kit]
 if(a.filling===-1){
  if(id<0||a.water>=k.tank)return false
  a.filling=id;a.fill=0;a.lock=null;a.route=[];a.think=0
  g.events.push({type:'draw',by:a.id,source:id})
 }else if(a.filling!==id){
  stopFilling(a)
  return false
 }
 const w=sources[g.arena][id]
 a.look=atan2(w.cy-a.y,w.cx-a.x)
 if(++a.fill>=fillTicks){
  a.water=k.tank;a.refills++
  stopFilling(a)
  g.events.push({type:'refill',by:a.id,source:id})
 }
 return true
}
function fetchWater(g,a){
 a.lock=null
 if(a.filling!==-1)return {}
 if(nearWater(a)>=0)return {refill:!a.pressed}
 // Replan if another guest has occupied the spot since the last check.
 a.think-=actionDt
 if(!a.route.length||a.think<=0){
  a.route=waterRoute(a,-1,g.players).path
  a.think=.64
 }
 return follow(a,a.route)
}
function random(g){
 g.seed=(Math.imul(g.seed,1664525)+1013904223)>>>0
 return g.seed/4294967296
}
function reposition(g,a,target){
 const {spots,canWalk}=charts[g.arena]
 const kit=kits[a.kit],other=target.b
 const ally=g.players.find(q=>q.id!==a.id&&q.team===a.team)
 const preference=[265,515,237,435][a.kit],range=min(kit.range*.86,preference)
 const relay=g.signal?.friend===a.id?g.signal:null
 const hide=a.hurt>.67
 const angle=atan2(other.y-a.y,other.x-a.x)
 let best=null,score=-Infinity
 for(const q of spots){
  const travel=dist(a,q)
  if(travel<65)continue
  const d=dist(q,other),can=clearShot(other,q,kit.r)&&d<kit.range
  const side=abs((q.x-a.x)*sin(angle)-(q.y-a.y)*cos(angle))
  const bonus=hide?(!clearShot(other,q)?438:0):can?340:0
  const spread=ally?min(310,dist(q,ally))*.85:0
  // Seek a crossfire angle on the far side of the captain's line.
  let flank=0
  if(relay&&can&&!hide){
   const across=((q.y-ally.y)*(other.x-ally.x)-(q.x-ally.x)*(other.y-ally.y))/max(1,dist(other,ally))
   flank=min(205,abs(across))*.92+(across*relay.side>0?80:0)
  }
  const val=bonus+spread+flank+min(side,156)*.53-abs(d-range)*.63-travel*.55
   -(canWalk(a,q)?0:66)+random(g)*98
  if(val>score){score=val;best=q}
 }
 a.route=best?routeTo(a,best):[]
 a.think=hide ? .94 : .76+random(g)*.58
}
// Dodge an incoming stream when there is still room to get clear.
function evade(g,a,walk){
 for(const s of g.shots){
  if(s.team===a.team||a.hurt>.45)continue
  const v=hypot(s.vx,s.vy),dx=s.vx/v,dy=s.vy/v
  const along=(a.x-s.x)*dx+(a.y-s.y)*dy,side=(a.y-s.y)*dx-(a.x-s.x)*dy
  if(along<26||along>v*.45||along>s.left||abs(side)>s.r+radius+6||!clearShot(s,a,s.r))continue
  const direction=abs(side)>4?Math.sign(side):(walk.y*dx-walk.x*dy>0?1:-1)
  for(const sign of [direction,-direction]){
   const x=-dy*sign,y=dx*sign,q={x:a.x+x*46,y:a.y+y*46,arena:g.arena}
   if(walkable(q)&&charts[g.arena].canWalk(a,q))return {x,y}
  }
 }
 return walk
}
// Chapter roles change with the active lantern or cart. Route to a
// visible landmark instead of following an invisible global waypoint.
function pursue(a,order){
 if(dist(a,order.point)<=order.range){a.route=[];a.think=0;return {x:0,y:0}}
 if(a.think<=0||!a.route.length){
  a.route=routeTo(a,order.point);a.think=.34
 }
 return follow(a,a.route)
}
function bot(g,a){
 if(a.bound)return {}
 if(!a.water||a.filling!==-1)return fetchWater(g,a)
 const wanted=g.signal?.friend===a.id?g.signal.on:-1
 const chase=sight(g,a,wanted)
 const order=intent(g,a),bait=decoy(g,a)
 const lesson=order?.kind==='瞄箱'
 if(lesson&&dist(a,order.point)>order.range){a.think-=actionDt;return pursue(a,order)}
 if(order?.kind==='试枪')return {}
 if(!chase)return {}
 // Keep flanking the marked rival, even when only the other opponent is
 // exposed. A stream into a planter or a fresh bubble would waste the turn.
 const fallback=wanted>0&&(!chase.clear||!chase.near||chase.b.hurt>.74)
 const t=fallback?sight(g,a):chase
 if(a.lock){
  const m=a.lock
  if(!m.lesson&&!clearShot(a,m)){
   a.lock=null;a.think=0
   return follow(a,a.route)
  }
  m.left-=actionDt
  const drift=order?{x:0,y:0}:evade(g,a,follow(a,a.route))
  const cmd={x:drift.x*.74,y:drift.y*.74,mark:m.on,angle:atan2(m.y-a.y,m.x-a.x),fire:m.left<=0}
  if(cmd.fire)a.lock=null
  return cmd
 }
 a.think-=actionDt
 if((lesson||bait)&&a.cool<=.28){
  const point=bait||stages[1].points[0]
  if(lesson||clearShot(a,point)){
   const duration=lesson?.72:.5
   a.lock={x:point.x,y:point.y,on:lesson?0:-1,lesson,left:duration,duration}
   return {}
  }
 }
 if(!order&&(a.think<=0||!a.route.length))reposition(g,a,chase)
 const walk=order?pursue(a,order):evade(g,a,follow(a,a.route))
 if(lesson||bait)return walk
 // The last part of recharging can overlap the warning. The shortest
 // warning is still longer than this overlap, and spray checks cooldown.
 if(a.cool<=.42&&t.clear&&t.near&&t.b.hurt<.76&&a.hurt<1.45){
  // Readable commitment: the beam stops tracking once an NPC takes aim.
  // A late sidestep or a crate protects the player, even at close range.
  const warning=g.quest?.tide ? .38 : g.quest?.index<2 ? .61 : .44
  const duration=warning+random(g)*.12
  const lead=.45+random(g)*.33
  const predicted={x:t.b.x+t.b.vx*lead,y:t.b.y+t.b.vy*lead}
  const p=clearShot(a,predicted)?predicted:t.b
  a.lock={on:t.b.id,x:p.x,y:p.y,left:duration,duration}
  return {mark:t.b.id}
 }
 return {...walk,mark:t.b.id}
}
