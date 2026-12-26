// NPC motion only. Action presets choose a route. Strides choose how to walk it.
import {clamp,rad,smooth,wrap} from './sim.js'
export const strides={
 natural:{name:'自然',length:1,lift:.041,arm:1,sway:1,turn:1},
 quiet:{name:'轻缓',length:.83,lift:.024,arm:.67,sway:.71,turn:.83},
 spring:{name:'轻快',length:.94,lift:.056,arm:1.24,sway:1.25,turn:1.16}
}
export function strideName(name='natural'){
 if(typeof name!=='string'||!Object.hasOwn(strides,name))throw Error('请检查旅人的步态模板')
 return name
}

// Feet store contact points in world space (without the art's neutral stance).
// While a shoe is planted its position must not depend on time or on the camera.
const plant=(f,x,y,z)=>Object.assign(f,{x,y,z,planted:true,lift:0,roll:0,gather:0})
const approach=(a,b,max)=>a+clamp(wrap(b-a),-max,max)
const mix=(a,b,t)=>a+(b-a)*t
export class Steps{
 constructor(actor){
   this.actor=actor
   const {x,y,z,size,behavior,rhythm:r}=actor
   r.style=strides[strideName(actor.stride)]
   r.feet=[plant({},x,y,z),plant({},x,y,z)]
   r.length=Math.min(size*clamp(.081+.154*behavior.speed,.12,.262),.22+.41*behavior.speed)*r.style.length
   r.head=r.chest=r.hips=0
   r.weight=r.bounce=r.pivot=r.orient=0
   this.linger=0
   this.side=0;this.started=false;this.turning=false
 }
 // Lead with the eyes. On a reversal keep the anchor still and take two
 // small adjusting steps, instead of translating through a 180 degree snap.
 steer(dx,dy,dt){
   const r=this.actor.rhythm,yaw=Math.atan2(dx,dy)/rad
   if(!this.started){
     r.head=r.chest=r.hips=yaw
     this.started=true
   }
   const delta=Math.abs(wrap(yaw-r.hips)),rate=dt*r.style.turn
   if(delta>68&&!this.turning){
     this.turning=true
     this.pivots=2
   }
   r.head=approach(r.head,yaw,rate*545)
   r.chest=approach(r.chest,yaw,rate*372)
   r.hips=approach(r.hips,yaw,rate*257)
   if(delta<10&&!this.pivots&&!this.settle)this.turning=false
   return !this.turning
 }
 move(distance,gap,ground){
   const {x,y,z,size,rhythm:r}=this.actor
   const {length,dx,dy}=r
   if(this.settle)this.side=r.feet.indexOf(this.settle.f)
   this.settle=null
   // Small figures can finish several footsteps during one slow frame.
   // Consume the whole displacement and interpolate crossings on that line.
   let remaining=distance
   while(remaining>1e-9){
     if(!this.swing){
       const foot=r.feet[this.side]
       this.swing={foot,start:{...foot},span:this.moving?length:length*.5,travel:0}
       this.moving=true
     }
     const {foot,start,span}=this.swing
     const advance=Math.min(remaining,span-this.swing.travel)
     remaining-=advance
     const traveled=this.swing.travel+=advance
     const u=clamp(traveled/span,0,1)
     const beyond=gap-distance+remaining-(span-traveled)
     const lead=Math.min(gap-distance,span-traveled+length*.5-remaining)
     const tx=x+dx*lead,ty=y+dy*lead,tz=ground(tx,ty)
     // Double support at each end. A curved path can retarget the free foot.
     // The landing, not an animation timer, changes which leg bears weight.
     const v=clamp((u-.036)/.92,0,1),t=smooth(v)
     const arc=Math.sin(Math.PI*v),narrow=smooth(beyond/(.48*length))
     const peak=size*r.style.lift*clamp(Math.hypot(tx-start.x,ty-start.y)/length,.39,1)
     if(v>0){
       foot.planted=false
       foot.gather=mix(start.gather,narrow,t)
       foot.x=mix(start.x,tx,t);foot.y=mix(start.y,ty,t);foot.z=mix(start.z,tz,t)
       foot.lift=Math.min(size*r.style.lift,start.lift*(1-t)+arc**1.55*peak)
       foot.roll=arc*Math.cos(v*Math.PI)
     }
     if(u>=1-1e-8){
       plant(foot,tx,ty,tz);foot.gather=narrow
       this.side=1-this.side;this.swing=null
     }
   }
   r.phase+=distance*Math.PI/length
 }
 stop(dt){
   const {x,y,z,size,rhythm:r}=this.actor
   const {feet}=r
   this.swing=null;this.moving=false
   if(!this.settle){
     let f=feet.find(k=>!k.planted)||feet.find(k=>k.gather>0||Math.hypot(k.x-x,k.y-y)>.00001)
     if(!f&&this.pivots){
       f=feet[this.side];this.pivots--
     }
     // A 3D turn changes the toe line as well as the centres of the shoes.
     // Replant one at a time after listening turns, keeping the other fixed.
     if(!f&&this.actor.body3D&&!this.actor.floating){
       f=feet.find(k=>Number.isFinite(k.bearing)&&Math.abs(wrap(k.bearing/rad-r.hips))>=17)
     }
     if(!f)return
     this.settle={f,start:{...f},elapsed:0}
     f.planted=false
   }
   const {f,start}=this.settle
   const u=clamp((this.settle.elapsed+=dt)*r.style.turn/(this.turning?.262:.191),0,1)
   const t=smooth(u)
   f.x=mix(start.x,x,t);f.y=mix(start.y,y,t);f.z=mix(start.z,z,t)
   f.lift=mix(start.lift,0,t)+(1-u)*u*4*Math.max(0,size*r.style.lift*.54-start.lift)
   f.roll=start.roll*(1-t);f.gather=start.gather*(1-t)
   if(u>=1){
     plant(f,x,y,z)
     this.side=1-feet.indexOf(f)
     this.settle=null
   }
 }
 step(dt,distance,gap,ground,hold){
   const {size,rhythm:r}=this.actor
   if(gap<=.012){this.turning=false;this.pivots=0}
   if(distance>0)this.move(distance,gap,ground)
   else this.stop(dt)
   const [a,b]=r.feet,peak=size*r.style.lift
   r.weight=(b.lift-a.lift)/peak
   r.bounce=(b.lift+a.lift)/peak
   r.pivot=mix(r.pivot,this.turning?1:0,1-Math.exp(-10*dt))
   // Sustain the last orientation for the brief pause before a reversal.
   // A conversation immediately lets the idle look and the cue take over.
   this.linger=hold?0:(distance||this.turning) ? .46 : Math.max(0,this.linger-dt)
   r.orient=mix(r.orient,this.linger>0?1:0,1-Math.exp(-(hold?14:8)*dt))
 }
}

// Project actual contacts onto the billboard. Positive y is up. All offsets
// are fractions of the figure's visible height, independent of texture size.
export function walkPose(i,cam){
 const r=i.rhythm
 if(!r?.feet)return
 const energy=Math.max(r.orient,r.amount,r.pivot,r.bounce)
 if(energy<.002&&r.feet.every(f=>f.planted))return
 const a=(i.yaw??cam.yaw)*rad,c=Math.cos(a),s=Math.sin(a)
 const facing=Math.sin(r.hips*rad-a),chest=Math.sin(r.chest*rad-a),head=Math.sin(r.head*rad-a)
 const ex=cam.p[0]-i.x,ey=cam.p[1]-i.y,ez=cam.p[2]-i.z
 const distance=-(ex*s+ey*c),side=ex*c-ey*s
 const [l,h]=r.feet
 const reach=((l.x-h.x)*r.dx+(l.y-h.y)*r.dy)/r.length
 const swing=clamp(reach,-1,1)*r.style.arm
 const legs=r.feet.map((f,k)=>{
   const dx=(f.x-i.x)/i.size,dy=(f.y-i.y)/i.size
   const depth=dx*s+dy*c
   const sign=k?-1:1
   // Intersect the eye-to-shoe ray with the upright model plane. At a
   // grazing angle (fixed yaw), limit projection rather than invert a limb.
   const x=dx*c-dy*s,y=(f.z+f.lift-i.z)/i.size
   const den=distance+depth*i.size,scale=Math.abs(den)>.6?depth/den:0
   return {x:clamp(x+scale*(side-x*i.size),-.23,.23),
     y:clamp(y+scale*(ez-y*i.size),-.085,.15),depth,
     lift:f.lift/i.size,gather:f.gather*(.15+.69*Math.abs(facing)),roll:f.roll*facing,arm:-sign*swing*facing,forward:-sign*swing}
 })
 return {legs,energy,head,chest,facing,weight:r.weight*r.style.sway,
   rise:(r.bounce*.013-r.amount*.008)*r.style.sway,turn:(head-facing)*r.pivot}
}
