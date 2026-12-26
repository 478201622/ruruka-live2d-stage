// The walking controller is the map's own Pilot. Adapt its eye position
// into a ground contact, then drive the skeleton from measured displacement.
import {groundPose,groundPivot,strideLength,walkSpeed,runSpeed,tilePlant} from './gait.js'
import {stairFit,stairPlan,stairApproach,onStage} from './stairs.js'
import {Footwork,brakeRate} from './footwork.js'
import {touchdown,landingTime} from './landing.js'
import {follow} from './walkview.js'
export {lensAt} from './walkview.js'
import {liveGestures as responses} from './gestures.js'
import {PoseTrack,stageFoot} from './motion/postures.js'
import {roofLedge} from './rooftops.js'
import {roofWalk} from './motion/roof-walk.js'
import {coords,angle,mix,clamp,smooth,flat,wrap,rad} from './sim.js'
const {sin,cos,min,max,exp,abs,atan2,hypot}=Math
const approach=(x,y,k,dt)=>mix(x,y,1-exp(-k*dt))
export {walkSpeed,runSpeed}
export const spots=[
 // Key, location, action, symbol, ground point, scenic heading, gesture, sound, memory.
 ['glow','表参道','放飞心愿灯','灯',[0,-20.6],180,'wave','launch','一盏暖灯越过了海上的鸟居。'],
 ['gate','海上鸟居','描一轮月弧','月',[0,-68.1],180,'point','magnet','月弧在鸟居下合拢，星子沿着弧线落下。'],
 ['fireworks','海上舞殿','合掌放花火','花',[0,-83.3],0,'clap','finish','掌声落下，花火照亮了舞殿。'],
 ['parasol','和伞参道','转动和伞','伞',[0,4.6],0,'peace','pair','和伞一转，金色纸屑从伞沿散开。'],
 ['wish','花灯街','系上愿笺','笺',[-.95,31],0,'promise','pin','把心愿留在了花灯下。'],
 ['chime','太鼓桥','轻敲风铃','铃',[46.3,29.82],-90,'point','bell','桥上的风穿过三只玻璃风铃。'],
 ['sakura','霞樱汀','摇落夜樱','樱',[76.04,37.28],34,'wave','spring','一阵晚风把花瓣吹到了肩上。'],
 ['river','月读川床','放一盏河灯','川',[57.77,-11.2],90,'promise','ready','河灯随水波漂向远处。']
].map(([id,name,verb,seal,p,yaw,gesture,sound,note],index)=>({id,name,verb,seal,p,yaw,gesture,sound,note,index}))
export const byID=id=>spots.find(s=>s.id===id)
export const freeCell=(city,x,y)=>(city.cell(x,y)>>10)>=9
export const floorAt=(city,x,y,z)=>{
 const h=city.height(x,y)
 return h>0&&abs(h-z)<.47?h:z
}
export function spotList(city){
 return spots.map(s=>{
   const [x,y]=s.p
   let p=[x,y]
   if(!freeCell(city,x,y)){
     // Several souvenir markers share their original coordinates with a stage.
     // Try standing to one side at the same level, clear of the performer's arms.
     const z=city.height(x,y)
     const side=[-1.54,1.54,-1.28,1.28].map(d=>coords([x,y,z],s.yaw,-.34,s.id==='sakura'?-d:d).slice(0,2))
     p=side.find(q=>freeCell(city,...q)&&abs(z-city.height(...q))<.39)||city.nearest(x,y,2)
   }
   return {...s,p:[...p,city.height(...p)]}
 })
}
// The shortest walk can brush a column. Move an interior bend toward
// the middle of the aisle only if both legs retain the extra clearance.
// Start, destination and narrow passages keep their original positions.
function roomAtBends(city,path){
 for(let i=1;i<path.length-1;i++){
   const a=path[i-1],b=path[i],c=path[i+1]
   const wide=p=>city.line(a,p,21)&&city.line(p,c,21)
   if(wide(b)||min(flat(a,b),flat(b,c))<1.5)continue
   const mid=city.nearest(b[0],b[1],.76,1,36)
   if(mid&&wide(mid))path[i]=mid
 }
}
export const poseWeight=p=>smooth(p*9)*smooth((1-p)*9)
export function onGround(city,p,yaw,params={}){
 const [x,y,h]=p
 const ground=(right,ahead)=>{
   const [u,v]=coords(p,yaw,ahead,-right)
   if(params.roof?.slope){
     const [dx,dy]=params.roof.slope
     return clamp(dx*(u-x)+dy*(v-y),-.123,.123)
   }
   if(params.roof)return params.roof.site?clamp(params.roof.site.surface(u,v)-h,-.123,.123):0
   const floor=floorAt(city,u,v,h)
   // The centre planks of the sea bridge sit 14 mm above navigation.
   if(v>-78.13&&v< -58.3&&abs(u)<2.6&&abs(floor-1.12)<.016)
     return floor-h+.016*smooth((-58.3-v)/.55)*smooth((2.6-abs(u))/.5)
   return floor-h
 }
 if(params.roof?.standOnly&&params.roof.slope)ground.plant=tilePlant(ground)
 return {p:[x,y,h+groundPivot+(params.landing?.air||0)],yaw,gait:params,grip:'free',size:1,flight:0,bank:0,
   recital:groundPose({...params,ground,fit:params.roof?null:stairFit(p,yaw)})}
}
export class Stroll{
 constructor(sky){
   this.sky=sky;this.city=sky.town?.paths||sky.city
   this.actor=sky.walker()
   this.motion=new PoseTrack(this)
   this.list=spotList(this.city)
   this.phase=this.time=this.amount=this.run=this.turn=this.pan=0
   this.place([0,-16],180)
 }
 place(xy,yaw,roof=null,viewYaw=yaw){
   this.motion.reset()
   this.roof=roof
   const city=this.city,[x,y]=roof?.p||(freeCell(city,...xy)?xy:city.nearest(xy[0],xy[1],6)||[0,-16])
   this.stop(true)
   const a=this.actor
   a.mode='walk';a.aboard=false
   a.p=[x,y,(roof?.z??city.height(x,y))+1.6]
   this.p=[x,y,a.p[2]-1.6]
   this.yaw=yaw;this.viewYaw=a.yaw=viewYaw
   this.range=3.8;this.pitch=9.6;this.distance=0;this.watchFrom=null
   this.height=this.p[2];this.facing=null
   this.turn=this.run=this.phase=this.amount=this.pivotPhase=this.pivot=0
   this.viewAssist=this.stairPlan=null
   this.action=this.event=null
   this.grade=0
   this.feet=new Footwork(this.p,yaw)
   // enter() can select a new course in the same tick it arms the landing.
   if(this.landing!==0)this.landing=null
 }
 land(){
   if(!this.action&&!this.destination&&this.feet.body.amount<.02)this.landing=0
 }
 findLedge(){return this.roof?.standOnly?null:roofLedge(this.city,this.p,this.yaw)}
 // Cancel steering without discarding a moving Pilot's braking distance.
 stop(reset=false){
   const a=this.actor,[vx,vy]=a.vel
   a.stop();this.destination=null;a.arrived=false
   if(!reset){a.vel[0]=vx;a.vel[1]=vy}
   this.stuck=0;this.left=0
 }
 nearby(limit=2.16){
   if(this.roof)return null
   let best=null
   for(const s of this.list){
     const d=flat(s.p,this.p)
     if(d<=limit&&abs(s.p[2]-this.p[2])<.84&&this.city.line(this.p,s.p)){
       best=s;limit=d
     }
   }
   return best
 }
 walkTo(xy,spot=null){
   if(this.roof)return false
   const [x,y]=xy,city=this.city
   const dest=freeCell(city,x,y)?[x,y]:city.nearest(x,y,.96)
   if(!dest||this.actor.aboard)return false
   const route=city.line(this.p,dest)?[this.p.slice(0,2),dest]:city.route(this.p.slice(0,2),dest)
   if(!route?.length||flat(route.at(-1),dest)>.14)return false
   this.stop()
   roomAtBends(city,route)
   const [vx,vy]=this.actor.vel
   if(!this.actor.startRoute(route,''))return false
   this.actor.vel[0]=vx;this.actor.vel[1]=vy
   this.actor.auto.free=true
   let length=0
   for(let i=1;i<route.length;i++)length+=flat(route[i-1],route[i])
   // Both directions frame the chimes and river lanterns. Follow the
   // final approach on these two bridges instead of crossing a pillar.
   let yaw=spot?.yaw
   if((spot?.id==='river'||spot?.id==='chime')&&route.length>1&&abs(wrap(angle(route.at(-2),dest)-yaw))>120)yaw=wrap(yaw+180)
   this.destination={point:dest,spot,yaw,jog:length>5.7}
   this.motion.release()
   this.releaseGesture();this.facing=null;this.pan=0
   return true
 }
 turnView(x,y){
   this.viewYaw=wrap(this.viewYaw+x)
   this.pitch=clamp(this.pitch+y,-21,62)
   this.pan=3.8
 }
 resetView(){
   this.viewYaw=this.yaw;this.pitch=9.6;this.range=3.8;this.pan=0;this.viewAssist=null
 }
 releaseGesture(){
   const a=this.action
   if(a&&a.released==null)a.released=this.time
 }
 gesture(id){
   const spec=responses.find(s=>s[0]===id)
   if(!spec)return
   this.stop()
   // A greeting is an upper-body action, even after a guided walk.
   // Cancel any outstanding arrival pivot without changing either heading.
   this.facing=null
   this.action={id,start:this.time,duration:spec[3],p:0,weight:0}
 }

 interact(spot,count=0,wish=''){
   this.gesture(spot.gesture)
   this.event={spot,from:this.p.slice(),yaw:this.viewYaw,age:0,count,wish,start:this.time}
   this.burst=0
 }
 tick(dt,input={}){
   // Keep steering, acceleration and final steps consistent on slow frames.
   const steps=max(1,Math.ceil(dt*60-1e-7))
   let report=''
   for(let i=0;i<steps;i++)report=this.advance(dt/steps,input)||report
   return report
 }
 advance(dt,{forward=0,side=0,sprint=false}){
   if(dt<=0)return ''
   this.time+=dt;this.pan=max(0,this.pan-dt)
   if(this.landing!=null){
     this.landing+=dt
     if(this.landing>=landingTime)this.landing=null
   }
   if(this.roof?.standOnly)forward=side=0
   const a=this.actor,here=this.p,manual=hypot(forward,side)>.08
   if(this.motion.active&&(this.sky.water?.active||this.sky.rod?.active))this.motion.reset()
   if(this.motion.tick(dt,manual))return ''
   const dest=this.destination
   if(manual){
     if(dest)this.stop()
     this.releaseGesture();this.facing=null
   }else forward=side=0
   const walking=!!a.auto
   // The stone stairs have a fixed 36 cm tread. Limit their cadence
   // independently so that faster street travel still lands on each step.
   const steps=this.roof?0:stairFit(here,this.yaw)?1:stairApproach(here,this.yaw)
   const stage=!this.roof&&onStage(here)
   const easy=mix(walkSpeed,stage?1.52:1.62,steps),fast=mix(runSpeed,stage?2.38:3.36,steps)
   let pace=sprint?fast:easy,bend=0
   if(manual&&this.sky.water?.active)pace*=mix(this.sky.water.gear.boost,1,steps)
   let aim=manual?wrap(this.viewYaw+atan2(side,forward)/rad):null
   if(walking){
     const {route}=a.auto
     // Pilot can advance a waypoint before applying speed this tick.
     // Aim at the same segment even when the old one ends near a wall.
     let i=a.auto.i
     while(i+1<route.length){
       const gap=flat(a.p,route[i])
       if(gap>.13||gap>.002&&!this.city.line(a.p,route[i+1]))break
       i++
     }
     const gap=flat(a.p,route[i])
     this.left=gap
     for(let j=i;j<route.length-1;j++)this.left+=flat(route[j],route[j+1])
     aim=angle(a.p,route[i])
     const jog=(dest.jog||sprint)?smooth((this.left-.65)/1.45):0
     pace=mix(easy,fast,jog)*mix(.24,1,smooth((this.left-.13)/.61))
     if(i+1<route.length&&gap<1.55){
       const corner=wrap(angle(route[i],route[i+1])-aim)
       const entry=smooth((1.55-gap)/1.42)
       // Brake before turning into a narrow aisle. Lead the pivot a
       // little while keeping the feet and collision path on this leg.
       pace=mix(pace,min(pace,1.24),entry*smooth((abs(corner)-14)/52))
       bend=corner*.38*entry
     }
   }
   // Rotate first on a reversal. The pilot still owns all ground collisions.
   if(aim!=null)pace*=1-.91*smooth((abs(wrap(aim-this.yaw))-34)/89)
   // Pilot eases manual input internally, but takes an automatic speed
   // literally. Feed it the same response for starts and retargeting.
   if(walking)pace=approach(hypot(a.vel[0],a.vel[1]),pace,17,dt)
   a.baseSpeed=pace/(walking?3.55:sprint?5.38:2.87)
   // The map's Pilot already applies decay at 17/s. Keep the stopping
   // distance under 20 cm even at the higher running speed.
   if(!walking&&!manual){
     const drag=exp(-(brakeRate-17)*dt)
     a.vel[0]*=drag;a.vel[1]*=drag
   }
   a.yaw=this.viewYaw
   if(this.roof)roofWalk(this,dt,forward,side,pace)
   else a.tick(dt,{forward,side,vertical:0,duck:false,sprint})
   const [x,y]=a.p,h=this.roof?this.roof.z:a.aboard?this.city.ferry.p[2]:this.city.height(x,y)
   this.p=[x,y,h];this.height=approach(this.height,h,12,dt)
   const stride=flat(here,this.p),speed=stride/max(dt,.00001)
   this.stuck=walking&&stride<dt*.047?this.stuck+dt:0
   let report=''
   if(walking&&(!a.auto||this.stuck>.69)){
     const s=dest?.spot
     if(this.stuck>.69)report='前面有阻挡，点一下附近的路面试试'
     else if(s){
       if(!this.pan&&abs(wrap(this.viewYaw-dest.yaw))<1.5)this.viewYaw=dest.yaw
       this.facing=dest.yaw
       report='抵达'+s.name+' · 可以'+s.verb+'了'
     }
     this.stop(true)
   }
   if(this.action||this.motion.holding||this.motion.action)this.facing=null
   let looking=walking&&!a.auto?this.facing:aim??this.facing
   if(speed>.05){
     // Residual velocity after key-up should not turn a half-finished pivot
     // back towards the previous heading.
     if(walking)looking=angle(here,this.p)+bend
     else if(aim!=null&&abs(wrap(aim-this.yaw))<33){
       // A wall can deflect motion far beyond the steering threshold.
       // Stay inside that threshold instead of alternating headings.
       looking=aim+clamp(wrap(angle(here,this.p)-aim),-30,30)
     }
     if(walking&&!this.pan){
       const goal=dest?.spot
       let guide=looking
       // Lock the side of the final camera arc, even on a 180° arrival.
       if(goal&&this.left<5){
         dest.arrivalYaw??=this.viewYaw
         guide=dest.arrivalYaw+wrap(dest.yaw-dest.arrivalYaw)*smooth((5-this.left)/4.44)
       }
       this.viewYaw=wrap(this.viewYaw+clamp(wrap(guide-this.viewYaw)*(1-exp(-7*dt)),-215*dt,215*dt))
     }
   }
   const change=looking==null?0:wrap(looking-this.yaw)
   const limit=(this.facing==null?530:400)*dt
   const rotation=clamp(change*(1-exp(-16*dt)),-limit,limit)
   if(rotation)this.yaw=wrap(this.yaw+rotation)
   this.turn=approach(this.turn,clamp(change/87,-1,1),8.3,dt)
   // The foot recovery can finish before residual speed decays to zero.
   // Restart a settled stance under the hips even on the very next tick.
   const starting=this.amount===0||this.feet.body.amount<=.001
   // Shorten the step on steep stairs. Keep the pilot speed and take
   // the extra steps in the gait, so the rear ankle stays within the rig.
   const [u,v]=coords(this.p,this.yaw,.34)
   const rise=this.roof?0:floorAt(this.city,u,v,h)-h
   this.stairs=!this.roof&&!!stairFit(this.p,this.yaw)
   const steep=this.stairs?abs(cos(this.yaw*rad)):smooth((abs(rise)-.075)/.09)
   this.grade=approach(this.grade,Math.sign(rise)*steep,18,dt)
   const reach=mix(1,mix((stage?.76:.72)/strideLength(0,true),(stage?1.02:1.44)/strideLength(1,true),this.run),this.stairs?steep:max(steps,steep))
   this.amount=approach(this.amount,clamp(speed/easy,0,1)*reach,speed>.08?21:18,dt)
   this.run=approach(this.run,clamp((speed-easy)/(fast-easy),0,1),14,dt)
   // The joystick shortens the swing. Use that same length for the phase,
   // including the transition between walking and running.
   const cycle=strideLength(this.run,true)*this.amount
   // From rest the support starts under the hips, partway into stance.
   if(starting&&stride>0)this.phase=.075
   const previous=this.stairPlan
   this.stairPlan=null
   const delta=min(1.86*dt/reach,stride/max(.001,cycle))
   if((this.stairs?steep>(stage?.84:.98):steps>.68)&&aim!=null){
     this.stairPlan=stairPlan(here[1],this.yaw,pace,this.phase,stride,starting,previous)
     this.phase=this.stairPlan.phase%1
   }else this.phase=(this.phase+delta)%1
   if(this.amount<.0015){
     this.amount=this.phase=0
     // Once both feet have settled, eliminate the exponential tail so
     // a frozen walk can be resumed without any additional displacement.
     if(!walking&&!manual)a.vel[0]=a.vel[1]=0
   }
   // Pivot in two short steps instead of spinning on both heels.
   if(abs(change)>1.5)this.pivotPhase=wrap(this.pivotPhase+rotation)
   else this.pivotPhase=0
   const lift=sin(this.pivotPhase*rad*2)*min(1,abs(rotation)/(dt*185))*(1-this.amount)
   this.pivot=approach(this.pivot,lift,36,dt)
   if(this.action){
     const b=this.action
     b.p=clamp((this.time-b.start)/b.duration,0,1);b.weight=poseWeight(b.p)
     if(b.released!=null)b.weight*=1-smooth((this.time-b.released)/.164)
     if(b.p===1||!b.weight&&b.released!=null)this.action=null
   }
   if(this.event){
     this.event.age=this.time-this.event.start
     if(this.event.age>9.8)this.event=null
   }
   // A rail can halt the pilot while a movement key is still down.
   const blocked=speed<.047&&abs(change)<1.5
   this.feet.advance(this,dt,aim==null||blocked,change)
   this.distance+=stride
   return report
 }
 follow(target,yaw,range,fov,shift){
   return follow(this,target,yaw,range,fov,shift)
 }
 frame(ratio){
   const {time,yaw,p,run,turn,action,viewYaw,event}=this
   let gait={time,...this.feet.body,armMotion:this.feet.arms,turn,action,pivot:this.pivot,travel:true,steps:this.feet.steps}
   if(this.landing!=null)gait=touchdown(gait,this.landing)
   if(this.roof)gait.roof=this.roof
   const stance=this.motion.sample()
   const hero=stageFoot(onGround(this.city,p,yaw,gait),stance)
   const height=this.height+1.035+run*.061+.36*(gait.landing?.air||0)
   const target=stance?.strength?[hero.p[0],hero.p[1],height+.71*(hero.p[2]-p[2]-groundPivot)]:[p[0],p[1],height]
   const inset=this.sky.water?.active?1:this.watchFrom?smooth(1-flat(p,this.watchFrom)/2.4):0
   const shift=ratio<.79 ? .06 : .22+.73*inset
   const range=this.range+run*.29
   const fov=ratio<.74?51:44
   const cam=this.follow(target,viewYaw,range,fov,shift)
   const route=this.actor.auto
   const path=route?[p,...route.route.slice(route.i)]:null
   const walk={p,path,event,spots:this.list,gait}
   if(this.roof)walk.roof=this.roof
   return {hero,walk,cam,stance}
 }
}
