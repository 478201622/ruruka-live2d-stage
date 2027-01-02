// A frozen render state can be inspected independently of the race clock,
// gesture timing, the walking path and the camera that the player came from.
import {coords,clamp,wrap,dist,rad,angle} from './sim.js'
import {onGround,lensAt,poseWeight} from './grounds.js'
import {photoSchool} from './fishing/sky-school.js'
import {formats,outputSize,readSettings} from './capture.js'
export {formats}
export class Finder{
 constructor(sky,base,time,where,format){
   this.sky=sky;this.base=base;this.time=time;this.where=where||'月读夜景'
   this.format=format||((innerWidth/innerHeight)<.84?'4:5':'16:9')
   this.grid=false;this.minimal=false;this.live=false;this.drift=0
   this.reset()
 }
 get sceneTime(){return this.time+this.drift}
 tick(dt=0){
   if(this.live)this.drift+=dt
   if(this.spin){
     this.yaw=wrap(this.yaw+12*dt)
     this.original=false
   }
 }
 reset(){
   this.subjectPivot=null
   this.spin=false
   const {hero:h,cam,walk}=this.base
   // Decompose the live camera relative to the pilot, including the
   // off-centre aim in the running, flight and planning cameras.
   const [x,y,z]=h.p.map((n,i)=>n-cam.p[i])
   const u=cam.yaw*rad,s=Math.sin(u),c=Math.cos(u),p=cam.pitch*rad
   const along=x*s+y*c
   this.yaw=cam.yaw;this.pitch=-cam.pitch
   this.range=Math.max(.3,along*Math.cos(p)+z*Math.sin(p))
   this.fov=cam.fov
   this.raise=this.range*Math.sin(p)-z
   this.shift=y*s-x*c;this.along=this.range*Math.cos(p)-along
   this.roll=cam.roll||0;this.ev=0;this.original=true
   this.pose='now';this.p=.52;this.facing=false;this.landscape=false
   this.bodyYaw=0;this.eyes=false
   this.focusAt=0;this.stop=0;this.bloom=.9;this.route=false
   this.moment=walk?.event?.age??0
 }
 pair(){
   const {cam,hero}=this.base
   // Set the initial pose once. The body dial and camera orbit remain
   // independent and closing the finder restores the original walk.
   this.bodyYaw=wrap(angle(hero.p,cam.p)-hero.yaw)
   this.facing=true;this.eyes=true;this.pose='wave'
 }
 orbit(dx,dy){
   this.spin=false
   this.yaw=wrap(this.yaw+dx);this.pitch=clamp(this.pitch+dy,-47,86);this.focusAt=0;this.original=false
 }
 dolly(v){
   this.range=clamp(this.range*v,.56,Math.max(this.base.overview?60:16,this.range));this.original=false
   this.focusAt=0
 }
 preset(id){
   const walk=this.base.walk
   if(id==='reset'){this.reset();return}
   this.subjectPivot=null
   this.landscape=false
   this.roll=this.shift=this.along=this.focusAt=0;this.original=false
    const tall=this.format==='9:16'
    if(id==='back'){
      // Frame the veil and the two gold-edged ribbons. Do not turn the
      // frozen pose when the camera moves out to the returning folds.
      this.yaw=wrap(this.base.hero.yaw+this.bodyYaw)
      this.pitch=walk?6:10
      this.raise=walk?.242:.285;this.range=walk?2.19:2.78
      this.fov=walk?27:32
      if(tall)this.range*=1.55
      else if(this.format==='4:5')this.range*=1.21
      this.facing=false
      return
    }
    this.pitch=id==='wide'?8:3
    this.fov=id==='wide'?42:id==='bust'?32:23
    this.raise=walk?(id==='wide'?.0:id==='bust'?.276:.432):(id==='wide'?.046:id==='bust'?.35:.48)
    this.range=(id==='wide'?3.68:id==='bust'?1.83:1.195)*(tall?1.22:1)
    this.yaw=wrap(this.base.hero.yaw+this.bodyYaw+180)
 }
 frame(){
   const {base,pose,p,sky}=this
   const walk=base.walk?{...base.walk}:null
   const source=base.hero
   let hero=source
   const target=coords(this.subjectPivot||source.p,this.yaw,this.along,0,this.raise)
   const cam=this.original?{...base.cam,roll:this.roll,fov:this.fov}:
     lensAt(base.board?.city??sky.city,target,this.yaw,this.pitch,this.range,this.fov,this.shift,this.roll)
   // Keep every lens operation camera-only. A body adjustment is local
   // to this photograph, relative to the exact heading at the shutter.
   const yaw=this.bodyYaw?wrap(source.yaw+this.bodyYaw):source.yaw
   if(this.bodyYaw)hero={...source,yaw}
   if(walk){
     if(walk.event)walk.event={...walk.event,age:this.moment}
     if(base.stance){
       if(this.bodyYaw&&walk.roof?.standOnly)hero=onGround(sky.city,walk.p,yaw,walk.gait)
       if(pose!=='now'){
         const action=pose==='stand'?null:{id:pose,p,weight:poseWeight(p)}
         hero={...hero,gait:{...source.gait,action,loop:true}}
       }
     }else if(pose!=='now'&&!base.seat){
       const action=pose==='stand'?null:{id:pose,p,weight:poseWeight(p)}
       hero=onGround(sky.city,walk.p,yaw,{time:.35,action,loop:true,roof:walk.roof})
      }else if(this.bodyYaw&&!base.seat&&!base.climb){
        // Turn each planted foot onto the slope under its new position.
        // Keep the frozen walking phase, gesture, and blink intact.
        hero=onGround(sky.city,walk.p,yaw,walk.gait)
      }
   }
   // Bias automatic focus toward the facial plane on the near side
   // of the head instead of the centre of the neck joint.
   const d=dist(cam.p,coords(target,this.yaw,0,this.shift))
   const focus=this.focusAt||Math.max(.16,d-(this.landscape?0:.112))
   const photo={facing:this.facing,eyes:this.eyes,bodyYaw:this.bodyYaw,landscape:this.landscape,ev:this.ev,bloom:this.bloom,stop:this.stop,
     focus,route:this.route,drift:this.drift,poseTime:this.time}
   if(this.shared)photo.light=this.shared.light
   if(base.stance&&pose!=='now')photo.action=pose==='stand'?null:{id:pose,p,weight:poseWeight(p)}
   const shot={...base,hero,cam,walk,photo}
   if(base.shoal)shot.shoal=photoSchool(base.shoal,this.drift)
   if(base.seat&&this.bodyYaw)shot.seat={...base.seat,yaw}
   // Keep the timer, player pose and flight path paused. Live captures
   // may run the finale's fireworks, wings and lanterns independently.
   if(base.adventure?.phase==='done'){
     const a=base.adventure
     shot.adventure={...a,time:a.time+this.drift,age:a.age+this.drift}
   }
   return shot
 }
 layout(canvas,box,side){
   const w0=innerWidth,h0=innerHeight
   const tall=w0<=700&&h0>w0,small=h0<=530,thin=w0<=930
   const gap=this.minimal?0:thin?9:19
   const panel=this.minimal?0:tall?0:side.offsetWidth+gap
   const top=this.minimal?0:small?47:64
   const bar=this.minimal?0:(small?58:80)+(tall?side.offsetHeight+gap:0)
   const [rw,rh]=formats[this.format],k=Math.min((w0-gap*2-panel)/rw,(h0-top-bar)/rh)
   const width=Math.max(10,Math.floor(rw*k)),height=Math.max(10,Math.floor(rh*k))
   const left=Math.round((w0-panel-width)*.5),y=Math.round(top+(h0-top-bar-height)*.5)
   const css={left:left+'px',top:y+'px',width:width+'px',height:height+'px'}
   Object.assign(canvas.style,css);Object.assign(box.style,css)
   this.sky.resize()
 }
 snap(resolution=readSettings().photo){
   const frame=this.frame()
   return this.sky.still(frame,this.sceneTime,...outputSize(this.format,resolution))
 }
}
