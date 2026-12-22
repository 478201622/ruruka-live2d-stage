import {Stroll,freeCell,lensAt} from '../grounds.js'
import {angle,coords,clamp,mix,smooth,flat,tilt,rad,wrap} from '../sim.js'
import {dragonPose} from './dragon-motion.js'
import {caravanPose,cruiseSettings,cruiseLens} from './caravan-route.js'
import {streetLens} from './street-lens.js'
import {seatAt} from './program.js'

export const cameraNames={track:'运镜',front:'正面',close:'近景',wide:'全景',orbit:'自由',walk:'漫步'}
const presets=['track','front','close','wide']
// World-space width from the centre to the outermost detail worth seeing.
// Moving back preserves the click targets on a tall, narrow phone screen.
const halfWidth={bells:2.126,fountain:8.27,dragon:10.77,hanabi:14.9,whale:5.19,poi:2.65,umbrella:2.44}
const {sin,cos,exp}=Math

export class Audience{
  constructor(world,stage){
    this.world=world
    this.city=world.city
    this.trip=new Stroll(world)
    this.firstPerson=false
    this.seat(stage)
  }
  seat(stage){
    this.stage=stage
    const xy=seatAt(stage)
    const valid=freeCell(this.city,...xy)?xy:this.city.nearest(xy[0],xy[1],4.5)
    const dest=valid||this.city.nearest(stage.p[0],stage.p[1],16)
    if(!dest)throw Error(stage.place+'旁没有可用的落脚点')
    this.trip.place(dest,angle(dest,stage.p))
    this.pick('track',true)
  }
  pick(id,jump=false){
    if(this.walking!== (id==='walk'))jump=true
    if(id!=='walk')this.trip.stop()
    this.mode=id
    this.live=jump?null:this.live
    this.adjust=null
    if(id==='walk')this.trip.resetView()
  }
  get walking(){return this.mode==='walk'}
  cycle(){
    this.pick(presets[(presets.indexOf(this.mode)+1)%presets.length])
  }
  orbit(){
    if(this.mode==='orbit')return
    this.adjust={...(this.live||this.preset({time:0,playing:false},false))}
    this.mode='orbit'
  }
  turn(dx,dy){
    if(this.walking)this.trip.turnView(dx,dy)
    else{
      this.orbit()
      this.adjust.yaw=wrap(this.adjust.yaw+dx)
      if(this.stage.id==='screen'){
        const d=wrap(this.adjust.yaw-this.stage.yaw)
        this.adjust.yaw=this.stage.yaw+clamp(d,-38,38)
      }
      this.adjust.elev=clamp(this.adjust.elev+dy,this.stage.id==='skywrite'?-28:this.stage.id==='caravan'?-13:this.stage.large?-22:-6,64)
    }
  }
  zoom(k){
    if(this.walking)this.trip.range=clamp(this.trip.range*k,1.35,8)
    else{
      this.orbit()
      this.adjust.fov=clamp(this.adjust.fov*k,15,73)
    }
  }
  // All venue cameras share a physical pivot and focal height. A user
  // taking the lens during an automated shot inherits that exact angle.
  preset(clock,calm){
    if(this.adjust)return this.adjust
    if(this.stage.id==='caravan')return cruiseSettings(this.mode,clock,calm)
    const s=this.stage,{span,yaw}=s
    const {beat:b=0,playing}=clock
    const t=playing?clock.age:0
    let dist=span,elev=s.elev??6.6,fov=s.fov||40,aim=s.aim||1.035,off=0,shift=0
    if(this.mode==='close'){
      dist=span*(s.large?.88:.71);fov=s.large?34:25.8;elev=s.elev??4;aim=s.close||1.35
    }else if(this.mode==='wide'){
      dist=span*1.1;fov=(s.fov||40)+11;elev=(s.elev??6.6)+3.4;aim=aim*1.18+.08
    }else if(this.mode==='track'&&!calm&&playing){
      const push=smooth((b-1)/7)*(1-smooth((b-13)/6))
      const arc=smooth((b-18)/7)*(1-smooth((b-33)/8))
      const finish=smooth((b-35)/6)*(1-smooth((b-45)/3))
      off=sin(t*.37)*5.6*push-arc*10.5*cos((b-24)*.244)
      elev+=arc*3.7-push*2.3+finish*1.5
      dist*=1-push*.123-arc*.042+finish*.089
      aim+=push*.12+finish*.32
      shift=.085*arc
      fov+=-push*5.5+finish*7.5
    }
    if(s.id==='skywrite'){
      off*=.31
      aim=s.aim;shift=0
      if(this.mode==='track'){
        dist=span+.19*(dist-span)
        fov=s.fov+.46*(fov-s.fov)
        elev=s.elev+.42*(elev-s.elev)
      }else if(this.mode==='wide'){
        dist=31.07;fov=45.1;elev=-23.7
      }else if(this.mode==='close'){
        dist=27.81;fov=31.3;elev=-22.6
      }
    }else if(s.id==='hanabi'){
      // Keep the shoreline visible under the rising shells, even on the tight shot.
      off*=.32
      elev=Math.min(-3,elev)
      if(this.mode==='track'){fov=s.fov+(fov-s.fov)*.38;dist=span+(dist-span)*.39}
    }else if(s.id==='dragon'){
      off*=.32
      if(this.mode==='track'){
        aim=s.aim+(aim-s.aim)*.32
        elev=-19.2+.23*(elev+19.2)
        fov=s.fov+.24*(fov-s.fov)
        dist=span+.21*(dist-span)
      }else if(this.mode==='wide'){aim=7.48;elev=-17.11}
      else if(this.mode==='close'){
        // A stationary camera tracks the face with its lens. Carry the
        // measured pivot into orbit if the audience grabs the shot.
        const {head,pearl}=dragonPose({...clock,calm})
        shift=calm?0:mix(head.p[0],pearl.p[0],.37)*.917
        aim=calm?7.14:mix(head.p[2],pearl.p[2],.27)
        const span=calm?16.51:13.98,z=2.49-aim
        const ground=Math.hypot(shift,span)
        off=Math.atan2(shift,span)/rad
        dist=Math.hypot(ground,z)
        elev=Math.atan2(z,ground)/rad
        fov=calm?45.4:28.32
      }
    }else if(s.id==='fountain'){
      off*=.38
      if(this.mode==='track'){
        dist=span+.22*(dist-span)
        fov=s.fov+.26*(fov-s.fov)
        elev=s.elev+(elev-s.elev)*.41
        if(!calm)aim+=.42*smooth((b-33)/7)
      }
    }else if(s.id==='whale'&&this.mode==='track'&&!calm){
      const leap=smooth((b-36)/4)*(1-smooth((b-43)/4))
      aim+=.6*leap+.26*smooth(b/3)*(1-smooth((b-7)/6))
      fov=s.fov+(fov-s.fov)*.42
      dist=s.span+(dist-s.span)*.55
      shift-=.58*sin(b*.33)*smooth(b/3)*(1-smooth((b-45)/3))
    }else if(s.id==='umbrella'){
      if(this.mode==='track')fov=41.8+(fov-40)*.35
      off*=.65
      elev=Math.min(2.1,elev*.19);aim=Math.min(aim,1.48)
    }else if(s.id==='koto'){
      if(this.mode==='track')off+=9.6;else if(this.mode==='close')off+=19
      elev+=this.mode==='close'?13.65:6
    }else if(s.id==='bells'&&this.mode==='track'){
      fov=41.4+(fov-40)*.29
      dist=s.span+(dist-s.span)*.31
      off*=.5;elev=Math.min(7.5,elev)
    }else if(s.id==='boats'){
      dist=Math.min(dist,7.36);elev=Math.max(10.5,elev);off*=.27
      if(this.mode==='track'){
        fov=44.35+(fov-40)*.38;dist=7.31+(dist-7.31)*.26
        aim=1.16+(aim-s.aim)*.39
      }else if(this.mode==='close')aim=1.15
    }else if(s.id==='screen'){
      // Keep the entrance valance above the character, even in wide mode.
      off*=.31;dist=Math.min(dist,4.71)
      elev=Math.min(elev,3.16);aim=Math.min(aim,1.17)
      if(this.mode==='close'){aim=1.49;fov=27}
    }else if(s.id==='lion'&&this.mode==='track'){
      fov=40.7+(fov-40)*.22;dist=s.span+(dist-s.span)*.28
      aim=s.aim+(aim-s.aim)*.42
    }else if(s.id==='orrery'&&this.mode==='track'){
      dist=s.span+(dist-s.span)*.51
      fov=42+(fov-40)*.45
    }
    // The sakura canopy overhangs the rear sightline at five metres.
    // Pull the lens inside its branches and recover the width optically.
    if(this.stage.id==='fan'&&dist>4.79){
      fov=Math.atan(Math.tan(fov*rad*.5)*dist/4.79)*2/rad
      dist=4.79
      elev=Math.min(elev,7.35)
      aim=Math.min(aim,1.16)
    }
    return {yaw:yaw+off,elev,dist,fov,aim,shift}
  }
  walkAt(s){
    this.trip.place(s.seat,angle(s.seat,s.p))
    this.pick('walk',true)
    this.firstPerson=true
    this.trip.pitch=s.kind==='carousel'?8:s.kind==='glade'?4:s.kind==='skywheel'?11:s.floor?27.3:s.stall?5.71:s.actor?9.3:s.rail?1.73:16.7
  }
  walkFrame(ratio,watch,calm,watchClock){
    const trip=this.trip,frame=trip.frame(ratio)
    const portrait=clamp((1.05-ratio)*1.8,0,1)
    // Ease the shoulder aside at a venue. A nearby railing can otherwise
    // fill the frame, or the visitor can completely hide a compact lantern.
    const s0=this.stage
    const atSeat=smooth((2.15-flat(trip.p,seatAt(s0)))/1.49)
    const face=atSeat*smooth((56-Math.abs(wrap(trip.viewYaw-angle(trip.p,s0.p))))/32)
      *smooth((25-Math.max(0,trip.pitch-9.6))/14)
    const overhead=s0.id==='skywrite'||s0.id==='dragon'
    if(watch){
      const s=watch,kind=s.kind,sky=kind==='starfall',lantern=kind==='lantern'
      const fish=kind==='fish',crane=kind==='crane'
      if(kind==='skywheel'||kind==='glade'||kind==='carousel'){
        const [aim,elev,distance,fov]=streetLens(kind,watchClock,calm)
        const cam=lensAt(this.city,coords(s.p,s.yaw,0,0,aim),s.yaw,elev,distance,fov)
        const k=Math.max(.36,Math.min(1,cam.span/distance))
        const width=kind==='skywheel'? Math.min(2.93,1.09+.38*(distance-3.6)):kind==='carousel'?1.03:1.82
        cam.fov=Math.min(95,2*Math.atan(Math.max(Math.tan(fov*rad*.5)/k,width/(cam.span*Math.max(.33,ratio))))/rad)
        frame.cam=cam;frame.hideVisitor=true
        return frame
      }
      const magic=kind==='magic',narrow=s.id==='wagasa2'
      const distance=s.floor?5.51:sky?4.17:narrow?2.82:s.stall?4.67:s.actor?4.33:lantern&&s.variation===3?5.11:s.animal?3.19:crane?3.9:3.59
      const aim=s.floor?.21:kind==='flower'?1.258:s.atelier?1.21:sky?2.11:narrow?1.38:s.stall?1.78:s.actor?1.427:lantern?(s.rail?.89:s.variation===3?1.93:1.15):s.animal?1.12:crane?1.32:fish?1.23:1.106
      const elev=s.floor?39.7:s.atelier?3:sky?-11.7:narrow?2.1:s.stall?2.2:s.actor?3:lantern?-4:fish?16.3:s.animal?7.71:7.28
      const fov=s.floor?60.1:sky?57:narrow?64.7:s.stall?51.32:s.actor?(magic?43.8:47.3):lantern?49.3:fish?47.1:s.animal?45.48:44.32
      const q=coords(s.p,s.yaw,s.floor?-.61:0,0,aim)
      const cam=lensAt(this.city,q,s.yaw+(s.rail?16:0),elev,s.rail?2.96:distance,fov)
      const ratioScale=Math.max(.48,Math.min(1,cam.span/distance))
      cam.fov=Math.min(91,2*Math.atan(Math.tan(fov*rad*.5)*(1+portrait*(s.animal?.62:.54))/ratioScale)/rad)
      frame.cam=cam;frame.hideVisitor=true
    }else if(this.firstPerson){
      frame.cam={p:[trip.p[0],trip.p[1],trip.height+1.57],yaw:trip.viewYaw,pitch:-trip.pitch,
        fov:54+portrait*14,roll:0}
      frame.cam.pitch+=face*(overhead?30:s0.large&&s0.id!=='caravan'?11.51:3.44)
      frame.hideVisitor=true
    }else{
      const aim=[trip.p[0],trip.p[1],trip.height+1.095]
      const trim={fan:1.03,flute:1.16,boats:1.08,screen:.92,skywrite:1.1}[s0.id]||0
      const reverse=s0.id==='flute'||s0.id==='boats'
      const side=reverse?-1:1
      const shoulder=(s0.id==='flute'?1.54:s0.id==='boats'?1.38:1.47)-.86*portrait
      const offset=mix(.83-.48*portrait,side*shoulder,face)
      const range=Math.max(1.35,trip.range+trip.run*.29-trim*face)
      frame.cam=lensAt(this.city,aim,trip.viewYaw,trip.pitch,range,47.7+portrait*13+face*(overhead?12:3.36),offset)
      // A railing may pull the eye up to the shoulder. Keep the player's
      // viewing direction as the camera shortens, without a sideways whip.
      frame.cam.pitch=-trip.pitch+face*(overhead?22.92:s0.large&&s0.id!=='caravan'?8.5:3.85)
      frame.cam.yaw=trip.viewYaw-face*side*(portrait?3.37:5)
      if(frame.cam.span<2.31)frame.hideVisitor=true
    }
    return frame
  }
  frame(clock,dt,ratio,calm,watch=null,watchClock){
    if(this.walking)return this.walkFrame(ratio,watch,calm,watchClock)
    const s=this.stage,next={...this.preset(clock,calm)}
    const portrait=clamp((1.02-ratio)*1.8,0,1)
    const field=1+portrait*(this.mode==='close'?.47:.59)
    if(portrait&&halfWidth[s.id]&&this.mode!=='close'&&this.mode!=='orbit'){
      const h=halfWidth[s.id]*(this.mode==='wide'?1.14:1)
      const angle=Math.min(87,next.fov*field)
      const distance=h/(Math.tan(angle*rad*.5)*Math.max(.34,ratio))
      if(distance>next.dist){
        const lift=next.dist*sin(next.elev*rad)
        next.elev=Math.asin(lift/distance)/rad
        next.dist=distance
      }
    }
    const resize=this.ratio!==ratio
    this.ratio=ratio
    const k=calm||!this.live||this.mode==='orbit'||resize?1:1-exp(-11*dt)
    const q={...next}
    if(k<1)for(const name in q){
      const a=this.live[name]
      q[name]=name==='yaw'?a+wrap(q[name]-a)*k:mix(a,q[name],k)
    }
    this.live=q
    if(s.id==='caravan'){
      const fish=caravanPose({...clock,calm})
      return {cam:cruiseLens(fish,q,ratio,this.mode==='orbit'?this.city:null),fish}
    }
    const target=coords(s.p,s.yaw,s.offset||0,q.shift,q.aim)
    const r=q.dist*cos(q.elev*rad)
    const end=coords(target,q.yaw,-r,0,q.dist*sin(q.elev*rad))
    end[2]=Math.max(.27,end[2])
    // The site survey covers the authored shots. When the user orbits,
    // slide in front of columns instead of jumping through their timber.
    let eye=end
    if(this.mode==='orbit'){
      for(let j=6;j<=42;j++){
        const v=target.map((x,i)=>mix(x,end[i],j/42))
        if(!this.city.airFree(...v)){
          eye=target.map((x,i)=>mix(x,end[i],Math.max(.27,(j-1.3)/42)))
          break
        }
      }
    }
    const crop=flat(eye,target)/Math.max(.1,r)
    const angleScale=crop<.995?1/Math.max(.52,crop):1
    const full=Math.atan(Math.tan(q.fov*rad*.5)*angleScale)*2/rad
    let fov=Math.min(87,full*field)
    if(s.id==='skywrite'&&this.mode!=='orbit'){
      const h=this.mode==='close'?10.6:this.mode==='wide'?14.4:13.28
      fov=Math.min(98,Math.max(fov,2*Math.atan(h/Math.max(5,q.dist*ratio))/rad))
    }
    const cam={p:eye,yaw:angle(eye,target),pitch:tilt(eye,target),fov,roll:0}
    return {cam}
  }
  tick(dt,input){
    // The planner and mover both use the same footprints from lanes.js.
    return this.walking?this.trip.tick(dt,input):''
  }
  ground(x,y){
    const v=this.world.view
    if(!v)return null
    const u=x/innerWidth,t=y/innerHeight,d=this.world.distanceAt(u,t)
    if(!Number.isFinite(d)||d>82)return null
    const vx=(2*u-1)*v.invl[0],vy=(1-2*t)*v.invl[1]
    return v.eye.map((a,i)=>a+d*(v.F[i]+vx*v.R[i]+vy*v.U[i]))
  }
}
