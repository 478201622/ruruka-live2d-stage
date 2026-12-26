// Free flight deliberately has no Race, deal, objective, charge or score.
// Integrate the same card curves against the live world's collision volume.
import {add,sub,blend,angle,wrap,coords,dist,norm,clear,tilt,courses,clamp,smooth,mix} from './sim.js'
import {cardMotion,stuntMotion} from './flight.js'
import {lensAt} from './walkview.js'
import {cruise,glidePoint,fitArc,viewPoint} from './motion/cruise.js'
import {groundPivot} from './gait.js'
import {PoseTrack} from './motion/postures.js'
import {rooftopAt,probeRoof} from './rooftops.js'
import {nearbyLanding,landingCell} from './motion/nearby-landing.js'
import {passage} from './motion/passage.js'
const {hypot,max,min,abs,ceil,exp,sin}=Math
const zero=()=>[0,0,0]
const chase=(n,m,rate,dt)=>mix(n,m,1-exp(-dt*rate))
const stand=(city,x,y)=>city.height(x,y)+groundPivot+.222
const path=(city,p,q)=>{
 // Angled descents can graze a corner of a 12.5 cm voxel.
 const n=ceil(dist(p,q)/(p[0]===q[0]&&p[1]===q[1]?.066:.018))
 for(let j=1;j<=n;j++)if(!clear(city,blend(p,q,j/n)))return false
 return true
}
export class FreeFlight{
 constructor(city){
   this.city=city
   this.time=0;this.side=1
   this.motion=new PoseTrack(this,true)
   this.home()
 }
 home(){
   this.place(courses[0].origin,courses[0].yaw)
   this.event=null
 }
 place(p,yaw){
   this.motion.reset()
   this.p=p.slice();this.yaw=yaw;this.face=yaw;this.pitch=10;this.range=4.9
   this.watchFrom=null
   this.amount=0;this.bank=0;this.rise=0;this.speed=0;this.last='feather'
   this.wings=1;this.rideView=0;this.viewShift=0
   this.blockedUntil=0;this.event=null;this.arrived=null
   this.passageUntil=0
   this.stop()
   this.track=[this.p];this.lengths=[0];this.total=0
 }
 stop(){
   this.v=zero();this.action=null;this.landing=null;this.ascent=null
   this.lookout=null;this.obstructed=false
 }
 orbit(dx,dy){
   this.yaw=wrap(this.yaw+dx)
   this.pitch=clamp(this.pitch+dy,-46,74)
 }
 use(card,side=this.side,subject=null){
   if(!Object.hasOwn(cruise,card))return false
   const around=card==='curl'&&subject?fitArc(this.city,this.p,subject,side<0?-1:1):null
   if(subject&&!around)return false
   this.motion.release()
   this.stop()
   this.blockedUntil=0
   const move={card,yaw:this.yaw,pitch:0,side:side<0?-1:1,at:.5}
   this.action={move,p:this.p.slice(),time:0,duration:around?.duration??cruise[card].duration,around}
   if(around)this.lookout=subject
   this.last=card
   return true
 }
 rest(subject=this.lookout){
   if(!this.motion.set('hover_sit'))return false
   // PoseTrack brakes first. Retain just the subject, never the old arc.
   this.lookout=subject
   return true
 }
 // A landing needs a walkable cell AND an unobstructed segment through
 // the air. A roof over a valid street must not let B tunnel through.
 target(details=false,nearby=true){
   const {city,p}=this
   if(!clear(city,p)){
     const safe=nearby?nearbyLanding(city,p):null
     return details?safe:safe?.end||null
   }
   const result=(q,roof=null)=>details?{end:q,roof}:q
   const at=(x,y)=>{
     if(!landingCell(city,x,y))return
     const q=[x,y,stand(city,x,y)]
     if(p[2]<q[2]-.36||!path(city,p,q)||!clear(city,q))return
     return q
   }
   const down=at(p[0],p[1])
   // A couple of surveyed terraces share their level with the original
   // walking mesh. Keep their roof-edge controls even at those exact cells.
   if(down&&!rooftopAt(p[0],p[1],city.height(p[0],p[1])))return result(down)
   const roof=probeRoof(city,p)
   if(roof){
     const [x,y,z]=roof.p,q=[x,y,z+groundPivot+.222]
     if(p[2]>=q[2]-.36&&clear(city,q)&&path(city,p,q)&&
       (roof.site||path(city,q,add(q,[0,0,2.9]))))return result(q,roof)
   }
   if(down)return result(down)
   // Preview only a direct landing. The ground search is reserved for B.
   if(!nearby)return null
   const safe=nearbyLanding(city,p)
   return details?safe:safe?.end||null
 }
 land(){
   if(this.landing)return true
   const target=this.target(true)
   if(!target)return false
   const {end,roof}=target
   this.motion.release()
   this.stop()
   this.blockedUntil=0
   const reach=hypot(end[0]-this.p[0],end[1]-this.p[1]),span=dist(this.p,end)
   // Coast across low water before touching down instead of diving into the quay.
   const lift=reach>.45?min(5,reach*.23+max(0,end[2]-this.p[2])*.35):0
   this.landing={start:this.p.slice(),end,roof,reach,lift,span,time:0,
     duration:clamp(.33+span*.081,.43,4.8),pitch:this.pitch,range:this.range}
   return true
 }
 takeoff(w){
   const {city}=this,yaw=w.viewYaw
   const start=[w.p[0],w.p[1],w.p[2]+groundPivot+.224]
   // Launch under a low eave when there is just enough room to hover.
   if(clear(city,start)){
     this.place(start,yaw)
     this.face=w.yaw;this.range=w.range;this.pitch=w.pitch
     let end=start
     for(let i=1;i<=36;i++){
       const q=add(start,[0,0,.08*i])
       if(!clear(city,q))break
       end=q
     }
     this.wings=0
     this.ascent={start,end,time:0,duration:.72}
     return true
   }
   return false
 }
 step(delta,slide,skim=false){
   const n=max(1,ceil(norm(delta)/.066)),d=delta.map(v=>v/n)
   let clearWay=true
   for(let i=0;i<n;i++){
     const q=add(this.p,d)
     if(clear(this.city,q)){this.p=q;continue}
     // The low card may skim a bridge deck. Hold altitude only while
     // the horizontal segment is clear, never stepping through a wall.
     if(skim&&d[2]<0){
       q[2]=this.p[2]
       if(clear(this.city,q)){this.p=q;continue}
     }
     if(!slide)return false
     clearWay=false
     for(const k of [2,0,1]){
       if(!d[k])continue
       const along=this.p.slice();along[k]+=d[k]
       if(clear(this.city,along))this.p=along
       else this.v[k]=d[k]=0
     }
   }
   return clearWay
 }
 advance(dt,{forward=0,side=0,up=0,fast=false,turn=0,boost=1,daily=false,updraft=false}){
   this.time+=dt
   const moving=!!(forward||side||up)
   if(moving&&this.action?.around)this.stop()
   const rising=this.motion.tick(dt,moving)
   if(!this.action?.around&&this.motion.id!=='hover_sit')this.lookout=null
   const watching=this.selecting||!!this.action?.around||this.motion.id==='hover_sit'
   this.viewShift=chase(this.viewShift,watching?1:0,6.5,dt)
   if(rising&&!this.action&&!this.landing)forward=side=up=0
   this.rideView=chase(this.rideView,daily?1:0,10,dt)
   if(this.rideView<.00001)this.rideView=0
   if(turn)this.orbit(turn*98*dt,0)
   const before=this.p
   let ok=true,crossed=false
   if(this.ascent&&(up||forward||side))this.ascent=null
   const a=this.action,b=this.landing||this.ascent
   if(b){
     b.time+=dt
     const point=t=>{
       const u=smooth(t),p=blend(b.start,b.end,u)
       if(b.lift)p[2]=min(62,p[2]+4*b.lift*u*(1-u))
       return p
     }
     const t=clamp(b.time/b.duration,0,1)
     ok=this.step(sub(point(t),this.p),false)
     if(!ok&&this.landing){
       const hit=passage(this.city,point,t,1.5*(b.span+4*b.lift))
       if(!hit){
         // A moving obstacle may have taken the selected spot since B.
         this.landing=null
         this.land()
         return
       }
       this.p=hit.p
       b.time=b.duration*hit.t
       ok=crossed=true
     }
     const v=smooth(b.time/b.duration)
     if(this.landing){
       this.range=mix(b.range,3.8,v);this.pitch=mix(b.pitch,9.6,v)
     }
     if(v===1&&ok){
       if(this.landing)this.arrived={p:b.end.slice(0,2),yaw:this.face,viewYaw:this.yaw,roof:b.roof}
       this.stop()
     }
   }else if(a?.around){
     a.time=Math.min(a.duration,a.time+dt)
     const target=this.lookout.p
     const prev=angle(this.p,target)
     ok=this.step(sub(viewPoint(a,a.time),this.p),false)
     const focus=angle(this.p,target)
     this.yaw=wrap(focus+wrap(this.yaw-prev)*exp(-5.8*dt))
     this.pitch=chase(this.pitch,clamp(-tilt(this.p,target),-29,46),5.8,dt)
     // Use the last clear substep on contact. The landing probe and the
     // original walking grid remain untouched while resting in the air.
     if(!ok||a.time===a.duration){
       this.rest()
       this.obstructed=!ok
       ok=true
     }
   }else if(a){
     const u=clamp(a.time/a.duration,0,1)
     a.time+=dt
     const v=clamp(a.time/a.duration,0,1)
     const sample=t=>glidePoint(a,.25*t+.75*smooth(t))
     const origin=sample(u)
     const theta=(this.yaw-a.move.yaw)*Math.PI/180,c=Math.cos(theta),s=sin(theta)
     const offset=t=>{
       const [x,y,z]=sub(sample(t),origin)
       const h=before[2]+z+(t-u)*a.duration*up*4.6
       return [x*c+y*s,y*c-x*s,clamp(h,.94,62)-before[2]]
     }
     const id=a.move.card
     ok=this.step(offset(v),false,id==='tide')
     if(!ok&&id!=='curl'){
       const hit=passage(this.city,t=>add(before,offset(t)),v,cruise[id].range*1.8,this.yaw)
       if(hit){
         this.p=hit.p
         a.time=a.duration*hit.t
         ok=crossed=true
       }
     }
     if(a.time>=a.duration)this.action=null
   }else{
     const mag=max(1,hypot(side,forward)),speed=(fast?15:7.6)*boost/mag
     const desired=coords(zero(),this.yaw,forward*speed,side*speed,up*(fast?9:5.1)*(up>0&&updraft?1.08:1))
     const d=zero()
     for(let k=0;k<3;k++){
       const rate=desired[k]?8.3:13.6,prev=this.v[k]
       this.v[k]=chase(prev,desired[k],rate,dt)
       d[k]=desired[k]*dt+(prev-this.v[k])/rate
       if(abs(this.v[k])<.0001)this.v[k]=0
     }
     if(norm(d)>.000001)ok=this.step(d,true)
   }
   if(!ok){
     this.blockedUntil=this.time+1.1
     if(a||b)this.stop()
   }
   // Deployment continues if manual steering interrupts a takeoff.
   this.wings=this.arrived?0:this.landing?min(this.wings,(this.landing.duration-this.landing.time)/.32):min(1,this.wings+dt/.42)
   if(crossed)this.passageUntil=this.time+.52
   const delta=sub(this.p,before),speed=min(crossed?32:Infinity,norm(delta)/dt),xy=hypot(delta[0],delta[1])
   this.speed=chase(this.speed,speed,10,dt)
   const heading=this.lookout&&this.motion.id==='hover_sit'?angle(this.p,this.lookout.p):
     !b&&xy>.0003?angle(before,this.p):this.face
   const turnBy=wrap(heading-this.face)
   if(turnBy)this.face=wrap(this.face+turnBy*(1-exp(-10*dt)))
   this.bank=chase(this.bank,clamp(turnBy*.012,-.38,.38),7,dt)
   this.amount=chase(this.amount,smooth(speed/4.7),speed>1?9:6,dt)
   this.rise=chase(this.rise,crossed?clamp(delta[2]/dt,-9,9):delta[2]/dt,8,dt)
   if(this.event){
     this.event.age+=dt
     if(this.event.age>9.8)this.event=null
   }
 }
 tick(dt,input={}){
   const n=ceil(dt*60)
   for(let i=0;i<n&&!this.arrived;i++)this.advance(dt/n,input)
   const last=this.track.at(-1),span=dist(this.p,last)
   if(span>.044){
     this.total+=span
     this.track.push(this.p);this.lengths.push(this.total)
     while(this.track.length>2&&this.total-this.lengths[1]>6){
       this.track.shift();this.lengths.shift()
     }
   }
 }
 frame(grip,ratio,armed=false){
   const {time:t,action:a,face,amount,bank,yaw}=this
   const u=a?a.time/a.duration:0
   const cues=a&&!a.around?cardMotion(a.move.card,u):{}
   if(a?.move.card==='curl'&&!a.around)Object.assign(cues,stuntMotion('slip',u,a.move.side))
   if(a?.move.card==='lotus')Object.assign(cues,stuntMotion('kick',u))
   const lift=.039*(1-amount)*sin(t*2.1)
   const p=add(this.p,[0,0,lift])
   const drive=clamp(this.speed/14,.06,1)
   const hero={p,grip,cues,rise:this.rise,unfold:smooth(this.wings),yaw:face,flight:.03+.97*amount,drive,poseTime:t,
     lean:amount*clamp(.31+.37*drive-.022*this.rise,.08,.79),
     bank:bank+.014*sin(t*1.81),turn:clamp(wrap(yaw-face)/62,-.42,.42)}
   const wide=this.rideView*(armed?.63:1)*hero.unfold
   const sit=this.motion.weights.hover_sit||0
   const target=add(p,[0,0,.045-.08*amount-.355*wide*(1-sit)])
   const fov=(ratio<.8?52:44)+drive*7
   const inset=armed?1.06:this.chiming?1.2:this.watchFrom?smooth(1-dist(p,this.watchFrom)/3):0
   const sideView=this.viewShift*clamp((ratio-.54)*1.46,.35,1.55)
   const cam=lensAt(this.city,target,yaw,min(76,this.pitch+7*wide*(1-sit)),this.range+.46*drive+1.03*wide+.35*this.viewShift,
     fov,Math.max(inset,sideView),-bank*4,true)
   const trail={samples:this.track,lengths:this.lengths,total:this.total,after:{p},move:{card:this.last}}
   return {free:true,hero,cam,stance:this.motion.sample(),event:this.event&&{...this.event},travel:this.total>.46&&amount>.04,
     route:trail,elapsed:this.total,plan:[],pops:[]}
 }
}
