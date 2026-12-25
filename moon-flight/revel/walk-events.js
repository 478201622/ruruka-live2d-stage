import {add,blend,coords,flat,dist,angle,wrap,smooth} from '../sim.js'
import {project} from '../sky.js'
import {streetLens} from './street-lens.js'
import {glintHit,clearSight} from './sight.js'
import {sites} from './spots.js'
import {Tideplay} from './tideplay.js'
import {tickKoi} from './koi-visit.js'
import {alcoveScript} from './audio/alcove.js'
import {Pavement} from './pavement.js'
import {Processions} from './processions.js'

// Short sound scores share the prop's local clock. Each tuple is seconds
// since activation, library voice, and (optionally) a note or variation.
const play={
  pinwheel:[[0,'paper'],[.46,'wind'],[1.31,'bell',1],[1.58,'bell',3],[3.18,'wind'],[4.36,'paper']],
  wagasa:[[0,'paper'],[.48,'paper'],[1.08,'wind'],[2.11,'bell',3],[3.17,'kite'],[4.43,'paper']],
  candy:[[0,'wood'],[.47,'bell',3],[1.24,'candy'],[2.04,'candy'],[3.12,'bell',4],[4.25,'clink']],
  kite:[[0,'wood'],[.48,'kite'],[1.54,'wind'],[2.81,'birds'],[4.19,'kite']],
  magic:[[0,'bell',1],[.64,'paper'],[1.45,'wood'],[1.86,'magic'],[3.1,'birds'],[4.42,'paper']],
  bubble:[[0,'bell',2],[.66,'wind'],[1.52,'bubble'],[2.4,'water'],[2.94,'bubble'],[3.43,'bubble'],[4.06,'magic']],
  cat:[[0,'cat'],[.72,'bell',2],[1.28,'purr'],[3.68,'cat']],
  rabbit:[[0,'clink'],[.28,'wood'],[.73,'candy'],[1.37,'bell',4],[3.76,'clink']],
  starfall:[[0,'drone'],[.57,'wind'],[1.18,'bell',1],[1.52,'bell',2],[1.86,'bell',4],[3.32,'wind']],
  fanlight:[[0,'paper'],[.36,'wind'],[1.2,'bell',2],[1.43,'bell',4],[4.5,'paper']],
  crane:[[0,'paper'],[.64,'birds'],[1.14,'wind'],[2.69,'birds'],[4,'paper']],
  fish:[[0,'water'],[.42,'bell',1],[1.08,'water'],[2.21,'bubble'],[3.82,'water']],
  lantern:[[0,'wood'],[.34,'wind'],[1.19,'bell',0],[1.63,'bell',1],[2.13,'bell',2],[2.66,'bell',4]],
  snow:[[0,'snow'],[1.08,'bell',3],[2.07,'wind'],[3.35,'snow']],
  stars:[[0,'drone'],[.74,'magic'],[1.72,'bell',2],[2.48,'bell',3],[3.52,'bell',4]],
  shadow:[[0,'paper'],[.19,'wood'],[1.2,'wood'],[2.4,'clink'],[3.6,'wood'],[4.8,'clink'],[5.6,'paper']],
  warbler:[[0,'wood'],[.43,'clink'],[.9,'warbler',4],[1.2,'warbler',2],[1.5,'warbler',3],
    [2.1,'warbler',1],[2.4,'warbler',2],[2.7,'warbler',4],[3,'warbler',5],
    [3.6,'warbler',3],[3.9,'warbler',1],[4.2,'warbler',2],[4.8,'warbler',0],[5.4,'wood']],
  flower:[[0,'paper'],[.54,'starlit',0],[.8,'starlit',1],[1.07,'starlit',3],[1.37,'starlit',6],[2.15,'wind'],[3.42,'birds'],[4.19,'starlit',5],[4.68,'starlit',2],[5.47,'paper']],
  music:[[0,'box']]
}
export const soundScript=(kind,variation,repeat)=>play[kind]||alcoveScript(kind,variation,repeat)

const wishes={
  lamp:['提灯客','点盏灯','bell',0,'bell',3],shade:['执伞客','转纸伞','wind',0,'bell',4],
  fan:['持扇客','折纸鹤','paper',0,'birds',0],bag:['花糖客','分花糖','candy',0,'clink',0],
  wand:['追星客','画星星','magic',0,'bell',4],sleeve:['游人','挥挥手','magic',0,'bell',4]
}
const greetSpec=v=>wishes[v.prop]||wishes.sleeve
const actor=v=>{
  const [name,verb]=greetSpec(v)
  return {kind:'guest',name,verb,p:v.p,height:v.scale*1.75,visitor:v,tone:'#f8daac'}
}

// The promenade keeps no achievements or progress, just the short current
// replies, a cinema-style view of the last tap, and a transient walk target.
export class FestivalWalk{
  constructor(city){
    this.city=city
    this.spots=sites(city)
    this.parades=new Processions(city,this.spots)
    this.pavement=new Pavement(this.spots)
    this.tide=new Tideplay(city)
    this.visits=new Map()
    this.greetings=new Map()
    this.people=[]
    this.time=0
    this.target=null
    this.watch=null
    this.callers=[]
    this.cues=[]
    this.counter=0
  }
  cancel(foot){
    this.visits.clear();this.greetings.clear();this.people=[]
    this.pavement.clear(foot)
    this.tide.clear()
    this.parades.clear()
    this.target=null
    this.watch=null
    this.callers.length=0
    this.cues.length=0
  }
  read(s){
    const q=this.visits.get(s)
    const active=!!q&&(q.age<6||q.ink?.until>this.time)
    return {time:this.time,active,age:active?q.age:6,serial:q?.serial||0,previousAge:active?q.previousAge:undefined,...(active&&q.partner?{partner:q.partner}:{}),...(active&&q.entrance?{entrance:q.entrance}:{}),...(active&&q.ink?{ink:q.ink}:{})}
  }
  fire(s,sound){
    if(!s)return
    const old=this.read(s)
    const q={age:0,start:this.time,serial:old.serial+1,previousAge:old.active?old.age:undefined}
    if(s.kind==='skywheel'&&old.active&&s===this.watch)q.entrance=streetLens(s.kind,old,false)
    this.visits.set(s,q)
    this.watch=s
    this.target=null
    if(s.floor)this.pavement.begin(s,sound)
    this.playSounds(s,-1,0,sound)
  }
  rehearsal(s){
    const manual=this.read(s)
    // Leave a quiet interval after any personal gesture. Buskers and
    // wind-driven displays keep their own independent rehearsal cycles.
    if(this.time-(this.visits.get(s)?.start??-Infinity)<13||this.watch)return manual
    if(!s.actor&&!s.stall&&!s.atelier&&s.kind!=='crane'&&s.kind!=='lantern'&&!s.device)return manual
    const period=(s.kind==='skywheel'?29.6:s.actor?14.3:s.device?18.5:s.stall?22.1:36.7)+(s.seed%11)*.61
    const time=this.time+period*((s.seed*.1731)%1)
    const age=time%period
    return age<5.7?{time:this.time,age,serial:Math.floor(time/period),active:true,ambient:true}:manual
  }
  // Only one passing rehearsal reaches the listener. Read its visual clock
  // directly so turning a corner never restarts a song or queues past notes.
  hearRehearsal(p,dt,sound){
    if(!(dt>0&&dt<.18)||this.watch||this.greetings.size||this.pavement.recent.size||
       this.cues.some(q=>q.age<2.34)||this.callers.length)return
    let best=12,selected,age
    for(const s of this.spots){
      const d=flat(p,s.p)
      if(d>=12||Math.abs(p[2]-s.p[2])>2.2)continue
      const state=this.rehearsal(s)
      if(!state.active)continue
      if(!state.ambient){if(d<8.5)return;continue}
      if(d>=best||s.kind!=='skywheel'&&d>=8.72)continue
      const ear=add(p,[0,0,1.48])
      if(!clearSight(this.city,ear,add(s.p,[0,0,s.rail?.86:1.41])))continue
      best=d;selected=s;age=state.age
    }
    if(!selected)return
    // Fireworks carry beyond the soft music of their launch mechanism.
    for(const [t,kind,key=0,volume=1] of soundScript(selected.kind,selected.variation,false)){
      if(t<=age-dt||t>age)continue
      const radius=kind==='pocketRocket'?12:8.72
      const gain=.328*volume*smooth((radius-best)/(radius-2.61))
      if(gain>.008)sound(kind,key,selected,gain)
    }
  }
  playSounds(s,a,b,sound){
    if(!sound)return
    const repeated=this.visits.get(s)?.previousAge<2.2
    for(const [t,name,key=0,volume=1] of soundScript(s.kind,s.variation,repeated)){
      if(t>a&&t<=b&&b-t<.39){
        sound(name,s.kind==='music'?(s.variation-1)%2:key,s,volume)
        if(name==='warbler'&&this.visits.get(s)?.previousAge<2&&[1.2,1.5,2.4,2.7,3.9,4.2].includes(t))sound(name,key+2,s,.54)
      }
    }
  }
  cue(w,kind,aim=null){
    const p=coords(w.p,w.viewYaw,kind==='sky'?4.81:2.84)
    // Ground effects sit on the new ground, even on a flight of stairs.
    const h=this.city.height(...p)
    if(h>0&&Math.abs(h-p[2])<1.9)p[2]=h+.072
    const previous=this.cues.filter(q=>q.age<4).slice(-2)
    const secret=new Set([kind,...previous.map(q=>q.kind)]).size===3
    let rocket=null
    if(kind==='sky'&&aim){
      const [a,b]=this.cues.filter(q=>q.rocket&&q.age<3).slice(-2)
      const butterfly=!!(b&&aim.side&&a.rocket.side===aim.side&&b.rocket.side===-aim.side)
      rocket={...aim,butterfly}
    }
    this.cues.push({spot:{p,yaw:w.viewYaw,id:'walk'},kind,secret,rocket,age:0,seed:++this.counter})
    if(this.cues.length>6)this.cues.shift()
  }
  water(p,sound){
    const before=this.tide.serial
    const {repeat}=this.tide.tap(p)
    if(before===this.tide.serial)return false
    this.city.tideLamps?.ripple?.(p[0],p[1],this.time,repeat?1.35:.87)
    sound?.('water',0,{p},.64)
    if(repeat)sound?.('bell',3,{p},.72)
    return true
  }
  footfalls(dt,trip,sound){
    const count=this.tide.tick(dt,trip)
    const wake=(p,age,power)=>this.city.tideLamps?.ripple?.(p[0],p[1],this.time-age,power)
    if(count){
      for(const step of this.tide.steps.slice(-count)){
        wake(step.p,step.age,.81)
        if(step.age<.19)sound?.('water',0,step,.125)
      }
    }
    for(const tap of this.tide.taps)for(const jump of tap.jumps){
      const age=tap.age-jump.start-jump.span
      if(age<0||age>=dt||age>.28)continue
      wake(jump.target,age,.9)
      sound?.('water',0,{p:jump.target},.41)
    }
  }
  tick(dt,sound,trip=null,heldPad=null){
    if(!Number.isFinite(dt)||dt<=0)return
    this.time+=dt
    if(trip)this.parades.update(this.time,trip)
    if(trip)this.footfalls(dt,trip,sound)
    this.pavement.tick(dt,sound)
    if(this.callers.length)tickKoi(this,dt,sound)
    for(const [s,q] of this.visits){
      if(q.age>=6&&s!==this.watch)continue
      const age=q.age
      q.age=Math.min(age+dt,6)
      this.playSounds(s,age,q.age,sound)
      if(q.ink&&heldPad===s)q.ink.until=this.time+3.55
      if(q.age>=6&&s===this.watch&&heldPad!==s&&!(q.ink?.until>this.time))this.watch=null
    }
    for(const [id,e] of this.greetings){
      const age=e.age
      e.age+=dt
      if(age<.66&&e.age>=.66&&e.age<1.02&&sound){
        const [,,,,key,n]=greetSpec(e)
        sound(key,n,e)
      }
      if(e.age>2.7)this.greetings.delete(id)
    }
    for(const q of this.cues)q.age+=dt
    while(this.cues[0]?.age>5.2)this.cues.shift()
  }
  reachable(p,s){
    if(Math.abs(p[2]-s.p[2])>1.93)return false
    if(s.rail||this.city.line(p,s.p))return true
    // Only allow a tap across a low rail, never across the wall of a shop.
    for(let j=1;j<12;j++){
      const q=blend(p,s.p,j/12);q[2]+=1.18
      if(!this.city.airFree(...q))return false
    }
    return true
  }
  nearest(p,range=5.27){
    let found=null
    for(const s of this.spots){
      const d=flat(s.p,p)
      if(d>=range||!this.reachable(p,s))continue
      range=d;found=s
    }
    return found
  }
  // A moving lion can lean into the very next tap. Keep only a quick
  // repeat at the original point, while the same person remains under it.
  repeatingWave(v,x,y){
    const e=this.greetings.get(v.id)
    return !!(e?.point&&e.age<.63&&!e.repeat&&v.watching&&
      this.parades.relay.called?.steps[0].id===v.id&&
      Math.hypot(e.point[0]-x,e.point[1]-y)<21)
  }
  greet(v,sound,point){
    const old=this.greetings.get(v.id)
    const e={age:0,serial:++this.counter,prop:v.prop,p:v.p,seed:v.seed,repeat:!!old&&old.age<1.92}
    if(v.watching&&this.parades.relay.invite(v,this.people,e.repeat)&&point)e.point=point
    this.greetings.delete(v.id)
    this.greetings.set(v.id,e)
    if(this.greetings.size>6)this.greetings.delete(this.greetings.keys().next().value)
    const [,,key,n]=greetSpec(v)
    if(sound)sound(key,n,e)
    return e
  }
  companion(w){
    let best=5,who=null
    for(const v of this.people){
      const range=flat(w.p,v.p)
      if(range>4.16||v.d>8.7)continue
      const turn=Math.abs(wrap(angle(w.p,v.p)-w.viewYaw))
      const d=range+turn*.035
      if(turn>36||d>best||!this.reachable(w.p,v))continue
      best=d;who=v
    }
    return who?actor(who):null
  }
  hit(view,player,x,y,frame={}){
    let chosen=null,distance=Infinity
    const reachable=frame.reachable||((p,s)=>this.reachable(p,s))
    for(const s of this.spots){
      if(flat(player,s.p)>10||Math.abs(player[2]-s.p[2])>(frame.maxHeight??1.81))continue
      const b=project(view,s.p),a=project(view,add(s.p,[0,0,s.height]))
      if(!a||!b)continue
      const h=Math.abs(a.y-b.y)
      // At a steep angle a foot nearly behind the camera can project
      // thousands of pixels away. Bound the hit width at the far end of
      // the prop, so an off-screen stall cannot intercept the centre.
      const extent=1.45*s.height*innerHeight/(2*view.invl[1]*Math.max(a.d,b.d))
      const w=Math.max(21,Math.min(h,extent)*(s.stall?.42:s.actor?.29:.43))
      const outside=x<Math.min(a.x,b.x)-w||x>Math.max(a.x,b.x)+w||y<a.y-18||y>b.y+7
      // The raised light is an explicit target. A visitor walking past the
      // stand should not steal the tap when their projected bounds overlap.
      if(!this.watch&&!s.floor&&!frame.clean&&!frame.photo&&!this.read(s).active&&
         glintHit(this.city,view,s,x,y,this.time,frame.calm)&&reachable(player,s))return s
      if(outside)continue
      const d=dist(view.eye,s.p)
      if(d<distance&&reachable(player,s)){distance=d;chosen=s}
    }
    if(!this.watch)for(const v of this.people){
      // The opposite curb may be beyond the usual greeting distance.
      // Only a person in the performance gets the extra reach.
      const waving=v.watching&&this.parades.teams.some(m=>m.id===v.watching)
      if(v.d>=distance||v.d>(waving?14.8:12)||flat(player,v.p)>(waving?13.6:8.2))continue
      const top=project(view,add(v.p,[0,0,v.scale*1.74]))
      const foot=project(view,v.p)
      if(!top||!foot||y<top.y-5||y>foot.y-(foot.y-top.y)*.13)continue
      const w=Math.max(14,(foot.y-top.y)*.17)
      const u=(foot.y-y)/Math.max(1,foot.y-top.y)
      if(Math.abs(x-(foot.x+(top.x-foot.x)*u))>w)continue
      // Exchanging a wave across an open railing only requires a line
      // of sight. Check the actual height of the tap, not a footpath.
      if(waving?!clearSight(this.city,view.eye,add(v.p,[0,0,u*v.scale*1.74])):!reachable(player,actor(v)))continue
      chosen=actor(v);distance=v.d
    }
    return chosen
  }
}
