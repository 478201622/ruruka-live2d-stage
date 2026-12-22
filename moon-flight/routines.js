// All distances and speeds are in metres and seconds. Persist only this small
// description. Thinking, walking and looking never edit the world record.
import {clamp,coords,flat,random,rad,smooth} from './sim.js'
import {Steps} from './stride.js'
import {inRoom,pos} from './npc.js'
export const modes={
 still:['静候','留在原地，看看四周，听到脚步就抬眼。',1.6,.65],
 greet:['迎客','靠近时迎上几步，告别后回到原位。',1.1,.74],
 wander:['漫步','在落点附近走走停停，偶尔换个方向。',1.8,.58],
 patrol:['巡看','沿通畅的路往返，到两端停下观察。',2.4,.85],
 escort:['同行','跟在身旁走一小段，走远后自行折返。',4,1.2]
}
export function preset(mode){
 const [,,radius,speed]=modes[mode]
 return {mode,radius,speed}
}
export function behavior(data){
 if(data===undefined)return preset('still')
 const {mode,radius,speed}=data||{}
 if(typeof mode!=='string'||!Object.hasOwn(modes,mode)||!Number.isFinite(radius)||radius<.5||radius>5||
   !Number.isFinite(speed)||speed<.3||speed>1.6)throw Error('请检查角色的行动模板、范围和速度')
 return {mode,radius,speed}
}

// A small local steering loop. A destination must be reachable both from the
// current position and from home. This always leaves a direct way back.
function seedFor(id){
 let seed=701
 for(const ch of id)seed=(seed*31+ch.charCodeAt(0))>>>0
 return seed
}
const ease=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt))
export class Routine{
 constructor(city,item,{rehearsal=false,across=null}={}){
   this.city=city;this.rehearsal=rehearsal;this.across=across
   this.home=pos(item)
   this.actor={...item,behavior:behavior(item.behavior)}
   this.lift=item.z-city.height(item.x,item.y)
   this.range=Math.min(this.actor.behavior.radius,item.role==='keeper'?1.3:5)
   this.rand=random(seedFor(item.id))
   this.age=0;this.wait=.55+1.65*this.rand()
   if(rehearsal)this.wait=.32
   this.heading=item.yaw??Math.floor(this.rand()*8)*45
   this.target=null;this.speed=0
   this.side=seedFor(item.id)%2?1:-1
   this.gazeAt=0;this.glance=0;this.following=false
   this.actor.rhythm={offset:this.rand()*6,phase:this.rand()*6,dx:0,dy:0,amount:0,attention:0,scan:0}
   this.steps=new Steps(this.actor)
 }
 safe(p){
   const {city,home,actor:i}=this
   if(flat(home,p)>this.range+.001||!city.line(home,p)||!city.line(pos(i),p))return false
   const h=city.height(...p)
   return h>0&&Math.abs(h+this.lift-home[2])<.8&&
     (i.role!=='keeper'||inRoom({x:p[0],y:p[1],z:h+this.lift}))
 }
 reach(yaw,distance){
   for(let r=distance;r>.28;r-=.22){
     const p=coords(this.home,yaw,r)
     if(this.safe(p))return p
   }
 }
 goal(player,d,seen,dt){
   const {home,actor:i,range}=this,{mode}=i.behavior
   if(mode==='still')return null
   if(mode==='greet'||mode==='escort'){
     const limit=mode==='greet'?5.7:(this.followRange??range+2.1),dist=flat(home,player)
     if(!seen||dist>limit)this.following=false
     else if(dist<(this.following?limit:Math.min(limit-.5,4.65)))this.following=true
     if(!this.following)return home
     if(d<1.36||dist<1.58)return null
     const yaw=Math.atan2(player[0]-home[0],player[1]-home[1])/rad
     if(mode==='escort'){
       // Leave a clear lane for the player. Keep the same side until a
       // railing or a bend forces a change, then trail in single file.
       const along=dist-1.12,side=.96,scale=Math.min(1,range/Math.hypot(along,side))
       for(const sign of [this.side,-this.side]){
         const q=coords(home,yaw,along*scale,side*scale*sign)
         if(this.safe(q)){this.side=sign;return q}
       }
     }
     return this.reach(yaw,Math.min(range,dist-1.56))||home
   }
   if(seen&&d<2.42&&!this.rehearsal)return null
   if((this.wait-=dt)>0)return null
   if(this.target)return this.target
   if(flat(pos(i),home)>.09){
     this.target=home
     return home
   }
   const patrol=mode==='patrol'
   const start=patrol?(this.across??this.heading):this.rand()*360
   const radius=range*(patrol?1:.52+.48*this.rand())
   for(let j=0;j<8;j++){
     const yaw=start+[0,45,-45,90,-90,135,-135,180][j]
     const q=this.reach(yaw,radius)
     if(q&&flat(home,q)>=Math.min(.58,range*.75)){
       if(patrol)this.heading=(yaw+180)%360
       // Keep this destination while the actor pivots before moving.
       this.target=q
       return q
     }
   }
   this.wait=1.8
   return null
 }
 step(dt,player,hold=false,neighbors=[]){
   if(dt<=0)return
   const i=this.actor,r=i.rhythm,at=pos(i)
   const d=flat(at,player),seen=d<8&&Math.abs(player[2]-i.z)<1.2&&this.city.line(at,player)
   this.age+=dt
   if(this.age>this.gazeAt){
     this.gazeAt=this.age+1.65+3.25*this.rand()
     this.glance=(this.rand()-.5)*1.3
   }
   r.scan=ease(r.scan,this.glance,2.8,dt)
   r.attention=ease(r.attention,hold?1:seen?smooth((6.6-d)/3):0,hold?10:3.2,dt)
   this.advance(dt,player,hold,neighbors,at,d,seen)
 }
 advance(dt,player,hold,neighbors,at,d,seen){
   const i=this.actor,r=i.rhythm
   const q=hold?null:this.goal(player,d,seen,dt)
   const gap=q?flat(q,at):0
   const speed=i.behavior.speed
   const dx=gap?(q[0]-i.x)/gap:0,dy=gap?(q[1]-i.y)/gap:0
   let traveled=0
   if(gap>.012&&this.steps.steer(dx,dy,dt)){
     // Brake before the endpoint, and give a player or a passer-by space.
     const forward=Math.min(ease(this.speed,speed,5.5,dt),Math.sqrt(2.7*gap))
     const step=Math.min(gap,forward*dt)
     const next=[i.x+dx*step,i.y+dy*step]
     const blocked=(p,limit)=>flat(next,p)<limit&&flat(next,p)<flat(at,p)
     if(this.safe(next)&&!(seen&&blocked(player,1.06))&&
       !neighbors.some(o=>o.id!==i.id&&Math.abs(o.z-i.z)<1&&blocked(pos(o),.79))){
       this.target=q;this.speed=forward
       i.x=next[0];i.y=next[1];i.z=this.city.height(...next)+this.lift
       traveled=step
       r.dx=dx;r.dy=dy
     }else{
       this.speed=0;this.target=null;this.wait=.8
     }
   }else{
     if(q&&gap<=.012&&this.target&&['wander','patrol'].includes(i.behavior.mode)){
       this.wait=this.across!==null?.42:1.2+this.rand()*(i.behavior.mode==='wander'?3.4:1.6)
       this.target=null
     }
     this.speed=0
   }
   r.amount=ease(r.amount,this.speed/speed,9,dt)
   this.steps.step(dt,traveled,gap,(x,y)=>this.city.height(x,y)+this.lift,hold)
 }
}
export function attitude(i,player,yaw){
 const r=i.rhythm
 if(!r||!player)return 0
 const a=yaw*rad
 const sight=clamp(((player[0]-i.x)*Math.cos(a)-(player[1]-i.y)*Math.sin(a))*.47,-1,1)
 const traveling=Math.max(r.orient,r.pivot,r.amount)
 const idle=sight*r.attention+r.scan*(1-r.attention)
 const look=Math.sin(r.head*rad-a)
 return idle*(1-traveling)+traveling*(look*(1.24-.42*r.attention)+.42*sight*r.attention)
}
export function gait(face,r,p){
 if(!r)return face
 if(p){
   const swing=p.legs[0].forward
   face.bodyX+=p.chest*p.energy*5.5+swing*1.7
   face.bodyZ+=p.weight*2.4-p.turn*1.6
   face.bodyY+=p.rise*165-p.energy*1.6
   face.x+=p.turn*5+p.head*p.energy*10.5
   face.z+=p.weight*1.18-p.turn*2
   face.y+=p.rise*134
 }
 face.smile+=r.attention*.1*(1-face.smile)
 return face
}
