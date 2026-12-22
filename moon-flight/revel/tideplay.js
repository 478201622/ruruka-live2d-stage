// A thin layer above the bay. All coordinates and velocities are in world
// metres. Only tick/tap advance the simulation, so photos can render it again.
import {angle,blend,coords,flat,mix,rad,smooth,wrap} from '../sim.js'
import {strideLength} from '../gait.js'

const {PI,sin,cos,max,min,abs,floor,hypot}=Math
const tau=2*PI,water=.04,surface=.059,gravity=9.81
const stepLife=1.26,waveLife=1.46
const foam=[1.35,2.24,2.52],silver=[.55,1.43,1.83],teal=[.03,.58,.84]
const moon=[2.78,1.98,.81],pool=[.006,.048,.093]
const amber=[2.41,.375,.031],turquoise=[.027,1.61,1.31],rose=[2.45,.28,.43]
const inks=[amber,turquoise,rose]
const onWater=p=>[p[0],p[1],surface]
// Use Pilot.wading's discrete floor. City.height interpolates onto the bank.
function wet(city,x,y){
  return y< -13&&(!city?.floor||city.floor(x,y)===water)
}
function shallow(city,p){
  return p&&Number.isFinite(p[0])&&Number.isFinite(p[1])&&abs(p[2]-water)<.095&&wet(city,p[0],p[1])
}

function touchdown(p,yaw,side,run,amount){
  // Match the rig's footTarget at stance phase 0 (units of 1.92 mm).
  const stance=.572-.219*run
  const along=mix(-side*13.7*.00192,stance*.5*strideLength(run),amount)
  const right=-side*(35-9*amount*(1+run))*.00192
  return onWater(coords(p,yaw,along,right))
}

function nearbyLamps(city,p){
  // Current already owns the drift buffer. Check moorings only on a tap,
  // allowing for the different sway envelopes of border and open-water lamps.
  const {dots,border}=city?.tideLamps||{},near=[]
  if(!dots)return near
  for(let i=0;i<dots.length;i+=4){
    const x=dots[i],y=dots[i+1]
    if(abs(x-p[0])>2.7||abs(y-p[1])>2.7)continue
    const margin=.11+.34*dots[i+2]+.29*(i<border*4?.419:1)
    near.push({x,y,r2:min(margin*margin,(p[0]-x)**2+(p[1]-y)**2)})
  }
  return near
}

function landing(city,p,yaw,length,lamps,other){
  // Look for an unobstructed jump over shallow water. Near a quay, turn
  // along the shore or shorten the leap instead of diving into the pier.
  let best=.2,q=null
  for(const offset of [0,30,-30,65,-65,100,-100,140,-140,180]){
    const dir=yaw+offset
    if(other&&abs(wrap(other.yaw-dir))<48)continue
    for(let i=1;i<=15;i++){
      const d=length*i/15,a=coords(p,dir,d)
      if(!wet(city,a[0],a[1]))break
      if(lamps.some(l=>(a[0]-l.x)**2+(a[1]-l.y)**2<l.r2))break
      if(d>best){q=a;best=d}
    }
    if(best>length-.08)break
  }
  return q
}

export class Tideplay{
  #city
  #prev
  constructor(city){this.#city=city;this.clear()}
  clear(){
    this.steps=[];this.taps=[]
    this.serial=0;this.#prev=null
  }
  tap(hit){
    if(!shallow(this.#city,hit))return {repeat:false}
    const p=onWater(hit),prior=this.taps.at(-1)
    const repeat=!!prior&&prior.age<1.15&&flat(p,prior.p)<1.65
    const seed=this.serial++,yaw=this.#prev?.viewYaw??0
    // Bias single jumps away from the walker's silhouette. Keep the chosen
    // course fixed in the world if the camera turns while the fish is aloft.
    const lateral=this.#prev?sin(rad*(angle(this.#prev.p,p)-yaw))*flat(this.#prev.p,p):0
    const sign=abs(lateral)>.2?Math.sign(lateral):seed%2?-1:1
    const jumps=[],lamps=nearbyLamps(this.#city,p)
    for(let i=0;i<(repeat?2:1);i++){
      const dir=yaw+sign*(i?-1:1)*(69+17*sin(3.72*seed+i))
      const target=landing(this.#city,p,dir,repeat?1.64:1.22,lamps,jumps[0])
      if(target)jumps.push({target,yaw:angle(p,target),start:.08+i*.12,span:repeat?.84:.6,
        color:inks[repeat?i:seed%3]})
    }
    this.taps.push({p,seed,age:0,repeat,jumps})
    if(this.taps.length>4)this.taps.shift()
    return {repeat}
  }
  tick(dt,trip){
    if(!Number.isFinite(dt)||dt<0)return 0
    for(const step of this.steps)step.age+=dt
    for(const tap of this.taps)tap.age+=dt
    while(this.steps[0]?.age>=stepLife)this.steps.shift()
    while(this.taps[0]?.age>=1.04+waveLife)this.taps.shift()
    const prev=this.#prev
    this.#city=trip?.city??this.#city
    if(!trip?.p){
      this.#prev=null
      return 0
    }
    const wading=!trip.actor?.aboard&&trip.actor?.wading!==false&&shallow(this.#city,trip.p)
    const {p,yaw=0,viewYaw=yaw,run=0,amount=1,distance}=trip
    const d=prev?flat(prev.p,p):0,delta=d/strideLength(run)
    const phase=trip.phase??((prev?.phase??0)+delta)%1
    this.#prev={p:[...p],phase,yaw,viewYaw,distance,amount,run,wading}
    if(!wading||!prev?.wading||d<.00001||d>min(2,3*dt+.08)||distance<prev.distance||!amount)return 0
    // Half-cycle boundaries correspond to opposite heels. Interpolate back
    // to the actual contact, even when a slow frame spans multiple steps.
    const end=phase+Math.round(prev.phase+delta-phase)
    if(end<=prev.phase||abs(end-prev.phase-delta)>.08)return 0
    let count=0
    for(let n=floor(2*prev.phase)+1;n<=2*end;n++){
      const f=(n*.5-prev.phase)/(end-prev.phase),side=n%2?1:-1
      const facing=prev.yaw+wrap(yaw-prev.yaw)*f
      const speed=mix(prev.run,run,f),weight=mix(prev.amount,amount,f)
      const foot=touchdown(blend(prev.p,p,f),facing,side,speed,weight)
      const age=dt*(1-f)
      if(age>=stepLife||!shallow(this.#city,foot))continue
      this.steps.push({p:foot,age,side,yaw:facing,run:speed,weight})
      if(this.steps.length>5)this.steps.shift()
      count++
    }
    return count
  }
}

// Bright lips and dark troughs. The wavefront lies on the surface, so
// foreshortening and occlusion match the harbour from any camera angle.
function crest(g,p,r,w,seed,k,n,tint,detail=false){
  if(k<.005||r<.01)return
  let last=null
  for(let i=0;i<=n;i++){
    const a=tau*i/n,x=cos(a),y=sin(a)
    const d=r*(1+.017*sin(4*a+seed)+.009*cos(7*a-seed)+.006*sin(11*a+seed))
    const shine=.52+.33*sin(3*a+seed)+.19*cos(a*8-2*seed)
    const h=w*(.32+.65*shine+.23*cos(seed+a*5))
    const point=(l,z)=>[p[0]+x*l,p[1]+y*l,surface+z]
    const out=point(d+h,.001)
    if(!wet(g.city,out[0],out[1])){last=null;continue}
    const lip=point(d,.004),inner=detail?point(max(0,d-1.4*h),.001):null
    if(last){
      if(detail)g.quad(last.inner,last.lip,lip,inner,pool,k*.78)
      g.quad(last.lip,last.out,out,lip,tint,k*(.08+.83*shine))
    }
    last={out,lip,inner}
  }
}

function ripple(g,p,age,seed,scale,big,tint,low){
  const u=age/(big?waveLife:stepLife)
  if(u<0||u>=1)return
  const k=(1-smooth(u))*(big?.69:.44),n=low?18:big?40:32
  const r=.073+scale*u*(1.25-.25*u)
  crest(g,p,r,big?.023:.018,seed+u*.6,k,n,tint,!low)
  if(!low&&u>.095){
    crest(g,p,r*.79-.031,.016,seed+1.5+u,k*.65,n-4,silver)
  }
}

function spray(g,p,age,seed,power,yaw,tint,low,calm){
  // Small fans of droplets lose their vertical velocity to gravity. Stretch
  // each bead along the tangent of its trajectory at the current instant.
  const speed=power*(calm?.68:1)
  if(age<0||age>2*speed/gravity+.026)return
  const count=low||calm?6:power>1.8?19:11
  for(let i=0;i<count;i++){
    const a=seed+i*2.39996,noise=sin(a*9.31)
    const t=age-(i%4)*.006
    const vz=speed*(.74+.26*noise)
    if(t<0||t>2*vz/gravity)continue
    const v=power*(.37+.17*cos(4*a))
    const wake=yaw==null?0:.24
    const vx=cos(a)*v-wake*sin(yaw),vy=sin(a)*v-wake*cos(yaw)
    function point(t){
      return [p[0]+vx*t,p[1]+vy*t,surface+(vz-gravity*.5*t)*t]
    }
    const q=point(t)
    if(!wet(g.city,q[0],q[1]))continue
    const w=(.0089+.0035*noise)*(power>1.8?1.27:1)
    const k=(1-smooth(t*gravity/(2*vz)*2-1))*(calm?.5:.85)
    const R=g.view.R||[1,0,0],U=g.view.U||[0,0,1]
    const cut=gravity*t-vz,d=.007*(cut>0?-1:1)
    const axis=[U[0]*w+vx*d,U[1]*w+vy*d,U[2]*w-cut*d]
    g.disk(q,[w*R[0],w*R[1],w*R[2]],axis,i%4?foam:tint,k)
    if(i%3===0&&!low)g.glow(q,w*3.3,tint,k*.42)
  }
}

function contact(g,p,amount,phase,yaw,scale,seed,low,tier=2,opacity=1){
  // Follow the planted ankle. Stationary visitors leave only faint,
  // occasionally breaking wavelets instead of a series of walking splashes.
  const side=phase<.5?-1:1,u=(phase*2)%1
  const along=tier>1?(.25-u*.5)*.82:-side*.17*cos(tau*phase)
  const q=onWater(coords(p,yaw,along*amount*scale,side*.086*amount*scale))
  if(!shallow(g.city,q))return
  const a=seed+sin(tau*phase)*.6
  const r=scale*mix(.254+.032*sin(tau*phase),.093+.27*u,amount)
  const k=opacity*mix(.154+.035*cos(seed+tau*u),.38*(1-smooth(u)),amount)
  crest(g,q,r,.018,a,k,low?14:22,silver)
  if(!low)crest(g,q,r*.65,.01,a+1.3,.72*k,14,foam)
  if(amount>.05)crest(g,p,.212*scale,.014,a+2,.13*amount,12,silver)
}

// Koi are small articulated solids. The body pitches with the velocity of
// the jump, while a travelling bend runs through the fins to the forked tail.
function leap(g,tap,jump,low,calm){
  const {target,yaw,start,span,color}=jump
  const t=tap.age-start,u=t/span
  if(u<=0||u>=1)return
  const origin=tap.p,p=blend(origin,target,u),accel=gravity*(calm?.52:1)
  p[2]+=accel*.5*t*(span-t)
  const v=flat(origin,target)/span,w=accel*(span*.5-t),norm=hypot(v,w)
  const slope=w/norm,c=v/norm,sx=sin(yaw*rad),sy=cos(yaw*rad)
  const size=(tap.repeat?1.12:1)*smooth(min(u,1-u)*14)
  const beat=t*(calm?12:22)+tap.seed*3
  function local(x,y,z){
    const tail=max(0,.075-y)
    x+=tail*tail*sin(beat+9*y)*.44
    const f=c*y-slope*z
    const a=p[0]+size*(sx*f+sy*x),b=p[1]+size*(sy*f-sx*x)
    const h=p[2]+size*(slope*y+c*z)
    return wet(g.city,a,b)?[a,b,h]:[p[0],p[1],h]
  }
  const n=low?4:8
  const profile=low?[[.169,.01],[.088,.068],[-.045,.061],[-.165,.015]]:
    [[.177,.007],[.154,.036],[.105,.061],[.048,.072],[-.033,.065],[-.098,.04],[-.165,.015]]
  let last
  for(let i=0;i<profile.length;i++){
    const [y,r]=profile[i],row=[]
    for(let j=0;j<n;j++){
      const a=j*tau/n
      row.push(local(r*.78*sin(a),y,r*cos(a)))
    }
    if(last)for(let j=0;j<n;j++){
      const k=(j+1)%n,lit=cos((j+.5)*tau/n)
      const patch=(j+3*i)%7===0||i===2&&lit<.7
      const paint=lit<-.76?blend(foam,color,.25):patch?moon:lit<-.2?blend(foam,color,.47):
        lit>.84?blend(color,moon,.235):blend(color,pool,.24)
      g.quad(last[j],last[k],row[k],row[j],paint)
    }
    last=row
  }
  const fork=local(0,-.149,0),notch=local(0,-.226,0)
  for(const side of [-1,1]){
    const vane=local(.014,-.306,side*.103),rib=local(.007,-.208,side*.075)
    g.quad(fork,notch,vane,rib,color)
    g.tri(rib,vane,local(.006,-.259,side*.077),moon)
    const fin=local(.114*side,-.072,-.025-.023*cos(beat))
    g.tri(local(.04*side,.055,-.004),local(.038*side,-.047,-.04),fin,color)
    if(!low){
      g.line(local(.04*side,.051,-.004),fin,.003*size,moon)
      g.line(fork,vane,.003*size,moon)
      const pupil=local(.045*side,.124,.015)
      g.line(pupil,local(.043*side,.13,.014),.011*size,[.004,.019,.045])
      g.line(local(.047*side,.125,.021),local(.047*side,.128,.02),.003*size,foam)
      g.line(local(.056*side,.073,.015),local(.055*side,.038,.017),.0035*size,moon)
      for(let i=0;i<5;i++){
        const y=.038-.027*i,r=(i<3?.054:.049-(i-3)*.01)*side
        g.tri(local(r,y+.009,.006),local(r,y,-.012),local(r,y-.012,.005),i%2?moon:color)
      }
    }
  }
  g.tri(local(0,.06,.055),local(.013,-.095,.099),local(0,-.123,.024),color)
  g.flush(0)
  g.glow(p,.34*size,color,calm?.13:.24)
  g.disk(onWater(p),[.31*size,0,0],[0,.29*size,0],color,.093)
  if(!low)for(let i=0;i<6;i++){
    const along=(i-2.5)*.066*size
    const q=[p[0]+sx*along+.036*sy*sin(beat*.5+i*4.6),p[1]+sy*along-.032*sx*cos(beat*.5+i*7),surface]
    if(wet(g.city,...q))g.disk(q,[.089*sx, .089*sy,0],[.031*sy,-.031*sx,0],color,.15)
  }
  if(!low&&!calm)for(let i=0;i<10;i++){
    const dt=.021*(i+1),q=t-dt
    if(q<0)break
    const drop=blend(origin,target,q/span)
    drop[0]+=.045*sy*sin(beat+2*i)
    drop[1]-=.045*sx*sin(beat+2*i)
    drop[2]+=accel*.5*(q*(span-q)-dt*dt)+.03*sin(i*7.7)
    if(drop[2]>surface&&wet(g.city,...drop))g.glow(drop,.048,i%3?color:foam,.48*(1-i*.085))
  }
  g.flush(2)
}

function impact(g,p,age,power,seed,tint,low,calm){
  if(age<0||age>=waveLife)return
  ripple(g,p,age,seed,power*.55,true,tint,low)
  spray(g,p,age,seed,power,null,tint,low,calm)
  g.flush(1)
  if(age<.64){
    const r=.118+age*.41,k=1-smooth(age/.64)
    g.disk(p,[r,0,0],[0,r,0],teal,k*(calm?.09:.22))
    if(!low)for(let i=0;i<13;i++){
      const a=i*2.4+seed,v=r*(1.13+.58*cos(i*3.411))
      const q=[p[0]+v*cos(a),p[1]+v*sin(a),surface+.005]
      if(wet(g.city,...q))g.disk(q,[.027*sin(a),-.027*cos(a),0],[.008*cos(a),.008*sin(a),0],tint,k*.64)
    }
    g.flush(2)
  }
}

export function drawTideplay(g,frame,t=0){
  const tide=frame.street?.tide
  if(!tide||!frame.walk||g.view.mirror)return
  const {light,calm,walk}=frame
  const eye=g.view.eye||frame.cam?.p||walk.p
  const low=light||calm
  if(!frame.hideVisitor&&flat(walk.p,eye)<11&&shallow(g.city,walk.p)){
    const amount=walk.gait?.amount||0
    if(amount<.82)contact(g,walk.p,0,(t*.24)%1,0,1,t*.51,low,2,1-smooth(amount/.82))
  }
  let guests=0
  for(const v of frame.street.people||[]){
    if(v.d>(low?8:13)||!shallow(g.city,v.p))continue
    const {amount=0,distance=0,seed=0,scale=1,yaw=0}=v
    const phase=amount>.03?(distance/(.82*scale)+seed*.35)%1:(t*.19+seed*.28)%1
    contact(g,v.p,amount,phase,yaw,scale,seed,low||v.d>6,v.tier)
    if(++guests>=(low?5:9))break
  }
  for(const step of tide.steps){
    const {p,age,yaw,run,weight,side}=step
    if(flat(eye,p)>15)continue
    const seed=side*2.83+sin(4*p[1]+p[0])
    ripple(g,p,age,seed,.63+.23*run,false,foam,low)
    spray(g,p,age,seed,(1.34+.55*run)*weight,yaw*rad,silver,low,calm)
  }
  g.flush(1)
  for(let i=0;i<tide.taps.length;i++){
    const tap=tide.taps[i]
    const {p,age,seed,repeat,jumps}=tap,d=flat(eye,p)
    if(d>32||!shallow(g.city,p))continue
    const simple=low||d>12,older=simple||i<tide.taps.length-2
    impact(g,p,age,repeat?2.63:2.14,seed,repeat?moon:foam,older,calm)
    for(const jump of jumps){
      if(!shallow(g.city,jump.target))continue
      leap(g,tap,jump,simple,calm)
      impact(g,jump.target,age-jump.start-jump.span,1.97,seed+1,blend(jump.color,foam,.61),older,calm)
    }
  }
}
