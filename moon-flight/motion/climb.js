// A route has a ground approach, zero or more landings, and optionally
// a moving deck. All positions exchanged with the controller are soles.
import {angle,blend,clamp,coords,dist,flat,mix,smooth,wrap} from '../sim.js'
import {climbCamera} from './climb-camera.js'
import {poseFrame} from './climb-pose.js'
export {adventureLens} from './climb-camera.js'

const {abs,PI,sin,max,min}=Math
const names={ladder:'攀上横档',ledge:'翻过檐角',roof:'跃到屋脊',branch:'跃上樱枝'}
const heading=(a,b,u)=>wrap(a+wrap(b-a)*u)
const within=(p,q,r)=>!!p&&!!q&&flat(p,q)<=r&&abs(p[2]-q[2])<.8
const copyDeck=({p,yaw})=>({p:[...p],yaw})

function journey(a,b,kind){
 const h=abs(b[2]-a[2]),d=flat(a,b)
 if(kind==='ladder')return .41+h/1.94
 if(kind==='ledge')return .63+max(d*.14,h*.31)
 if(kind==='board')return clamp(.62+d*.09,.84,1.12)
 return .52+.129*d+.116*h
}

// The vault clears the lip before advancing across it. The reverse
// trajectory does the opposite, clearing the platform before descending.
function cross(a,b,u,kind){
 if(kind==='ladder')return blend(a,b,u)
 const h=b[2]-a[2]
 const over=kind==='ledge'&&abs(h)>.33
 const s=over?smooth(h>0?(u-.34)/.66:u/.66):u
 const q=blend(a,b,s)
 const v=over?smooth(h>0?u/.53:(u-.47)/.53):s
 const peak=kind==='board'?1.12:over?.44:kind==='branch'?.76:kind==='ledge'?.72:.67
 q[2]=mix(a[2],b[2],v)+4*u*(1-u)*peak
 return q
}

export function createClimb(site,{city,koiDeck}={}){
 const nodes=site.climb,first=site.start,n=nodes.length
 const deck=site.id==='koi'&&typeof koiDeck==='function'?t=>copyDeck(koiDeck(site,t)):null
 const anchor=i=>i<0?first:nodes[i].p
 const facing=i=>nodes[i]?.yaw??(i<0?site.yaw:angle(anchor(i-1),anchor(i)))
 let active=false,index=-1,p=first.slice(),yaw=site.yaw,clock=0,stage=null
 let aboard=false,chair=null,look=null,past=0
 const atEnd=()=>index===n-1
 const onLadder=()=>nodes[index]?.kind==='ladder'&&!atEnd()
 const startTime=t=>{if(Number.isFinite(t))clock=t}
 function reset(){
   active=aboard=false;index=-1;stage=chair=look=null;past=0
   p=first.slice();yaw=site.yaw
 }
 function resume(i,time){
   if(i==='board'?!deck:!Number.isInteger(i)||i< -1||i>=n)return false
   reset();startTime(time);active=true
   aboard=i==='board';index=aboard?n-1:i
   if(aboard)({p,yaw}=deck(clock))
   else {p=anchor(index).slice();yaw=facing(index)}
   return true
 }
 function landing(t){
   if(!deck||!atEnd()||aboard||stage||chair)return null
   // Predict the deck at touchdown. A fresh press at the edge of the
   // launch window must use the same clock as the rendered float.
   let span=.94,next
   for(let k=0;k<3;k++){
     next=deck(t+span)
     span=journey(p,next.p,'board')
   }
   next=deck(t+span)
   return {next,span,ready:flat(p,next.p)<=4.72}
 }
 function nearby(q){return !active&&!!n&&within(q,first,1.65)}
 function press(q,time){
   if(!n||stage||chair||aboard||(!active&&!nearby(q)))return false
   startTime(time)
   const board=landing(clock)
   if(atEnd()&&!board?.ready)return false
   const target=board?.next||nodes[index+1]
   const a=anchor(index),b=target.p,kind=board?'board':target.kind
   const dir=board?angle(a,b):facing(index+1)
   const start=active?p.slice():q.slice()
   const approach=dist(start,a)>.01?min(.78,.08+dist(start,a)/2.2):0
   const prep=.12+.21*abs(wrap(dir-yaw))/180
   const span=board?.span||journey(a,b,kind)
   const launch=board?0:approach+prep
   stage={start,a,b,kind,dir,from:yaw,hang:onLadder(),approach,launch,span,
     length:launch+span,elapsed:0,finish:board?.next.yaw??dir}
   active=true;p=start
   return true
 }
 function sit(q,time){
   if(!site.seat||stage||chair||!within(q,site.end,1.68)||!n)return false
   if(!active||!atEnd())resume(n-1,time)
   else startTime(time)
   chair={from:p.slice(),yaw,elapsed:0,length:1.44,time:0,stand:false}
   return true
 }
 function stand(){
   if(!chair||chair.stand)return false
   chair.stand=true
   return true
 }
 function sitTick(dt){
   const r=chair,old=r.elapsed
   r.elapsed=clamp(old+dt*(r.stand?-1.32:1),0,r.length)
   const u=r.elapsed/r.length
   if(!u&&r.stand){
     p=r.from;yaw=r.yaw;chair=null
     return {type:'stand',p:p.slice()}
   }
   const foot=coords(site.seat.p,site.seat.yaw,-.18)
   p=blend(r.from,foot,smooth(u/.57))
   yaw=heading(r.yaw,site.seat.yaw,smooth(u/.5))
   if(!r.stand)r.time+=max(0,old+dt-r.length)
   if(old<r.length&&u===1)return {type:'sit',p:site.seat.p.slice()}
   return null
 }
 function tick(dt,time){
   dt=Number.isFinite(dt)?max(0,dt):0
   startTime(Number.isFinite(time)?time:clock+dt)
   past+=dt
   if(!active)return null
   if(chair)return sitTick(dt)
   if(aboard){({p,yaw}=deck(clock));return null}
   if(!stage)return null
   const s=stage
   s.elapsed=min(s.length,s.elapsed+dt)
   const u=clamp((s.elapsed-s.launch)/s.span,0,1)
   const turn=s.kind==='board'?smooth(u/.26):smooth(s.elapsed/s.launch)
   yaw=heading(s.from,s.dir,turn)
   if(s.kind==='board')yaw=heading(yaw,s.finish,smooth((u-.64)/.36))
   const path=u-sin(2*PI*u)/(2*PI)*(s.kind==='ladder'?.66:.47)
   s.u=u;s.path=path
   p=s.elapsed<s.approach?blend(s.start,s.a,smooth(s.elapsed/s.approach)):cross(s.a,s.b,path,s.kind)
   if(s.elapsed<s.length)return null
   stage=null;past=0
   if(s.kind==='board'){
     aboard=true;({p,yaw}=deck(clock))
     return {type:'board',p:p.slice()}
   }
   index++;p=s.b.slice();yaw=s.dir
   return {type:'climb',index,p:p.slice()}
 }
 function takeoff(){
   if(!active)return null
   const out={p:p.slice(),yaw,index,aboard}
   reset()
   return out
 }
 function frame(f,skin,orbit){
   if(!active||!f.walk||f.trial||f.watchTank||f.walk.audition)return false
   const snap={p:p.slice(),yaw,clock,site,index,aboard,past,stage:stage&&{...stage},
     chair:chair&&{...chair},hang:onLadder()}
   if(deck&&atEnd()&&!aboard)snap.deck=deck(clock)
   if(f.climb&&f.seat)delete f.seat
   f.climb=snap
   f.walk={...f.walk,p:snap.p,path:null}
   poseFrame(f,skin)
   if(orbit!==false){
     const shot=climbCamera(city,snap,f.cam,orbit,look)
     look=shot.next;f.cam=shot.cam
   }
   return true
 }
 return {site,nearby,press,tick,resume,sit,stand,takeoff,cancel:reset,frame,
   get p(){return p.slice()},get yaw(){return yaw},get index(){return index},
   get active(){return active},get sitting(){return !!chair},get aboard(){return aboard},
   get busy(){return !!stage||!!chair&&(chair.stand||chair.elapsed<chair.length)},
   get canBoard(){return !!landing(clock)?.ready},
   get hint(){
     if(chair)return chair.stand?'起身':'欣赏夜色 · P 拍照'
     if(aboard)return '随花车前行 · B 起飞'
     if(stage)return stage.kind==='board'?'跃上花车':stage.kind==='ladder'&&stage.b[2]<stage.a[2]?'沿阶向下':names[stage.kind]
     if(atEnd())return deck?this.canBoard?'Space 跃上花车':'等待锦鲤花车靠近':'B 起飞'
     const step=nodes[index+1]
     const label=step.kind==='ladder'&&step.p[2]<anchor(index)[2]?'沿阶下降':names[step.kind]
     return 'E / Space '+label
   }}
}
