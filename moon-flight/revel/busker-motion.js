// Body, props and flying surprises share one seekable, six-second clock.
// Reconstruct a release at its original time so a bird, once airborne, can
// move independently even when the hand turns back towards the performer.
import {PI,add,sub,unit,blend,mix,clamp,smooth} from '../sim.js'
import {Z,at,frame,axis,cross,joint} from './choreo.js'
const {sin,cos,min,max,atan2}=Math
const ramp=(v,a,b)=>smooth((v-a)/(b-a))
const phrase=(v,a,b,c,d)=>ramp(v,a,b)*(1-ramp(v,c,d))
const sides=[-1,1]

function gesture(a,magic){
  const reach=phrase(a,.09,.563,5.041,5.68)
  const bow=phrase(a,4.786,5.146,5.238,5.785)
  const play=phrase(a,.078,.937,4.397,5.771)
  const step=phrase(a,.151,.768,4.539,5.338)
  const heel=sin(PI*step)**2
  if(magic){
    const transfer=phrase(a,.638,1.308,4.227,4.957)
    const tap=phrase(a,1.026,1.45,1.453,1.763)
    const fan=phrase(a,1.596,1.994,3.937,4.29)
    const ears=phrase(a,1.586,1.911,3.642,4.083)
    const birds=phrase(a,2.691,3.32,3.937,4.531)
    return {reach,step,heel,transfer,tap,fan,ears,birds,
      twist:-.247*transfer+.226*birds-.113*tap,
      lean:.048*play-.139*tap+.042*fan,
      bow:.104*reach+.071*tap-.09*fan+.282*bow,
      gaze:-.174*transfer+.248*birds,nod:.211*transfer-.39*birds+.293*bow,
      shift:-.042*transfer+.053*birds,dip:.044*transfer+.031*tap-.025*birds+.067*bow}
  }
  const breath=phrase(a,.139,.634,1.219,1.749)
  const sweep=phrase(a,1.233,2.019,3.57,4.488)
  const release=phrase(a,3.618,4.127,4.598,5.41)
  const swing=sweep*cos(5.817*(a-2.403))
  const arc=sweep*sin(5.817*(a-2.403))
  return {breath,swing,sweep,arc,release,reach,step,heel,
    twist:.095*breath+.273*swing-.223*release,
    lean:.074*breath+.049*arc-.127*release,
    bow:.121*breath+.067*arc-.069*release+.237*bow,
    gaze:.092*breath+.249*swing-.334*release,nod:.025*breath-.103*sweep-.25*release+.267*bow,
    shift:.044*breath+.048*swing-.049*release,dip:.029*breath+.021*sweep-.019*release+.056*bow}
}
function arms(p,s,grip,dir,open=0){
  const w=p.waist
  const shoulder=at(w,.172*s,0,.424)
  const pole=add(axis(w.x,w.y,.854*s,.621),Z,-.983)
  const elbow=joint(shoulder,grip,pole,.279,.315)
  const wrist=add(grip,unit(sub(elbow,grip)),.069)
  return {side:s,shoulder,elbow,wrist,grip,dir,open}
}
function torso(p,m){
  const {amp,t,seed,magic}=p
  const beat=t*1.734+seed*1.741
  const root=[amp*(.011*sin(beat)+m.shift),.023,.841+amp*(.006*sin(beat*1.42)-m.dip)]
  const yaw=amp*(.064*sin(.582*beat)+m.twist)
  const pitch=amp*(.021+.018*cos(beat)+m.bow)
  const roll=amp*(m.lean+.024*sin(beat))
  const w=frame(root,yaw,pitch,roll)
  p.waist=w
  p.head=frame(at(w,0,-.02,magic?.608:.592),yaw+amp*(m.gaze+.139*sin(beat*.79)),
    amp*(m.nod+.032*cos(beat*1.43)),-roll*.54+.032*amp*sin(beat*.723))
  p.feet=sides.map(side=>{
    const free=side===(magic?-1:1),step=free?amp*m.step:0
    const lift=free?amp*m.heel*.056:0
    const ankle=[side*(.121+.039*step),.019+side*.038-.107*step,.076+lift]
    const hip=at(w,side*.094,0,0)
    const knee=joint(hip,ankle,axis(w.x,w.y,.281*side,-1),.394,.417)
    return {side,ankle,hip,knee,lift,yaw:.186*side+.179*side*step}
  })
}
function hatAndWand(p,m){
  const {head:h,waist:w,t,amp}=p
  const u=m.transfer
  const home=at(h,0,.006,.091),held=at(w,-.185,-.339,.286+.019*amp*sin(3.16*t))
  // Lift the brim clear of the brow before turning the crown through 180°.
  const center=add(blend(home,held,u),axis(w.x,Z,-.118,.223),sin(PI*u))
  const x=unit(blend(h.x,w.x,u))
  const back=unit(cross(blend(h.z,w.z,u),x)),up=cross(x,back)
  const v=max(0,u-.088)
  const flip=PI*(v>.106?v-.053:v*v/.212)/.859+u*.113
  const y=axis(back,up,cos(flip),sin(flip))
  const hat={p:center,x,y,z:cross(x,y),transfer:u}
  const grasp=max(m.reach,ramp(u,0,.033))
  hat.brim=at(hat,-.155,-.012,0)
  hat.tap=at(hat,.125,.02,-.007)
  hat.grasp=grasp
  p.hat=hat
  const left=blend(at(w,-.258,-.232,.031+.029*sin(t*1.812)*amp),hat.brim,grasp)
  const rest=at(w,.326,-.238,.123+.031*cos(t*2)*amp)
  const spread=at(w,.452,-.226,.279+.129*m.birds*amp)
  const raised=blend(rest,spread,m.fan)
  const tap=unit(add(axis(w.x,w.y,-.934,-.181),w.z,-.322))
  const grip=blend(raised,add(hat.tap,tap,-.336),m.tap)
  const idle=unit(add(axis(w.x,w.y,.116+.294*m.fan,-.166),w.z,.982))
  const dir=unit(blend(idle,tap,m.tap))
  p.wand={grip,dir,tip:add(grip,dir,.336)}
  p.arms=[arms(p,-1,left,unit(blend(w.z,hat.y,grasp)),1-grasp),arms(p,1,grip,dir)]
  const size=m.ears*ramp(u,.881,.988)
  const rabbit=frame(add(center,hat.z,-.021*size),-.181*sin(t*4)*amp,-.076,.141*amp*sin(t*4.4))
  p.rabbit={f:rabbit,size,ears:.393*amp*sin(t*7.34)}
}
function soapAndRing(p,m){
  const {waist:w,head:h,t,amp}=p
  const home=at(w,.339,-.191,.498+.024*amp*cos(t*1.94))
  const lips=at(h,0,-.234,-.022)
  const sweep=at(w,.302+.236*m.swing*amp,-.299,.602+.122*amp*m.arc)
  const center=blend(blend(home,lips,m.breath),sweep,m.sweep)
  const x=unit(blend(w.x,h.x,m.breath)),z=unit(cross(x,blend(w.y,h.y,m.breath)))
  const ring={p:center,x,y:cross(z,x),z,radius:.092}
  p.ring=ring
  p.breath=m.breath
  const lean=-.56*m.breath+amp*(.426*m.swing-.168*m.sweep+.08*cos(2.54*t))
  const dir=axis(z,x,cos(lean),sin(lean))
  const grip=add(center,dir,-.292)
  p.wand={grip,dir,tip:add(center,dir,-ring.radius)}
  const left=at(w,-.209-.16*amp*m.release,-.211,.151+.065*m.breath+.123*amp*m.release)
  p.flask=frame(left,.352*sin(1.74*t),.036*sin(1.927*t),-.129*amp*m.release)
  p.arms=[arms(p,-1,left,p.flask.z),arms(p,1,grip,dir)]
}
function sample(base,a,t,previousAge){
  const p={...base,t,a}
  const m=gesture(a,p.magic)
  if(previousAge>=0&&previousAge<6&&a<.45){
    const old=gesture(previousAge,p.magic)
    for(const key of Object.keys(m))m[key]=mix(old[key],m[key],ramp(a,0,.45))
  }
  torso(p,m)
  if(p.magic)hatAndWand(p,m)
  else soapAndRing(p,m)
  return p
}

function flight(base,a,t,serial){
  const {amp,seed,calm}=base
  const doves=[],bubbles=[],butterflies=[]
  if(a<.721||a>=5.71)return {doves,bubbles,butterflies}
  const poseAt=b=>sample(base,b,t+(b-a))
  if(base.magic){
    const count=calm?1:serial%2?1:3
    for(let i=0;i<count;i++){
      const birth=3.04+.164*i,dt=a-birth
      if(dt<0||a>=5.469)continue
      const origin=poseAt(birth).hat.p
      const s=i===1?1:-1,speed=i===2?.69:1
      const k=dt*amp,v=sin(dt*1.97+i)
      const center=add(origin,[s*(.661*speed*k+.043*amp*v),-.133-.141*k,.169+(i===1?1.034:.689)*dt-.146*dt*dt])
      const f=frame(center,s*(.816-.182*amp*v),-.239+.111*dt,.174*amp*v)
      doves.push({f,flap:amp*sin(16*dt+i),size:phrase(a,birth,birth+.229,5.03,5.469),i})
    }
  }else{
    const births=[1.52,2.014,2.247,2.4,2.671,2.94,3.179,3.43,3.613]
    let hero
    for(const [i,birth] of births.entries()){
      if(calm&&i!==0&&i%2===0)continue
      const dt=a-birth,lead=i===0?.796:.139
      const end=i===0?4.06:min(5.591,birth+2.096+.431*sin(i+seed))
      if(dt<-lead || (a>=end&&i!==0))continue
      const ring=poseAt(min(a,birth)).ring
      const size=i===0?.221:.045+.049*(.5+.5*sin(3.64*i+seed))
      const radius=size*ramp(dt,-lead,0)
      const origin=add(ring.p,ring.y,-radius)
      const elapsed=max(0,dt)
      const point=u=>{
        const w=.089*amp*(sin(2.1*u+i)-sin(i))
        const dx=amp*(i===0?-.272:.438*cos(i*2.351+seed))*u+w
        const dy=-.049*amp*u+.042*amp*(cos(u*1.31)-1)
        const dz=(i===0?.246:.327+.098*sin(i))*u+.041*amp*sin(1.463*u)
        return add(origin,[dx,dy,dz])
      }
      const center=point(elapsed)
      if(i===0)hero=point(min(4.06-birth,elapsed))
      if(a<end)bubbles.push({birth,center,radius,alpha:1-ramp(a,end-(i===0?.106:.319),end),i})
    }
    const count=calm?1:serial%2?3:5
    for(let i=0;i<count;i++){
      const start=i===0?1.913:4.031+.061*i
      if(a<start||a>=5.71)continue
      const dt=max(0,a-4.06),phase=2*PI*i/count+.637
      const radius=amp*(.216*ramp(dt,0,.421)+.432*dt)
      const x=radius*(.318+.953*cos(phase)+.061*sin(dt*3.51+i))
      const y=radius*.464*sin(phase)
      const z=dt*.264+.72*radius*sin(phase)+.047*amp*sin(dt*4)
      const center=add(hero,[x,y,z])
      const f=frame(center,.517*atan2(x+.001,.731-y),-1.127+.194*cos(3*a+i)*amp,.304*sin(4*a+i)*amp)
      butterflies.push({f,i,size:phrase(a,start,start+.219,5.15,5.71),flap:amp*sin(18*a+i)})
    }
  }
  return {doves,bubbles,butterflies}
}

export function buskerPose(spot,c,silhouette=false){
  const a=c.active?clamp(c.age,0,6):6,t=c.time
  const base={magic:spot.kind==='magic',seed:spot.seed,calm:c.calm,amp:c.calm?.467:1}
  const serial=c.serial||1
  const p=sample(base,a,t,c.previousAge)
  p.blink=1-phrase((t+.417*spot.seed)%3.719,1.37,1.466,1.512,1.641)
  if(silhouette)return p
  const restart=c.previousAge>=0 && c.previousAge<6 && a<.45
  const show=restart?flight(base,c.previousAge+a,t,serial-1):flight(base,a,t,serial)
  if(restart){
    const opacity=1-ramp(a,0,.45)
    for(const b of show.bubbles)b.alpha*=opacity
    for(const list of [show.doves,show.butterflies])for(const q of list)q.size*=opacity
  }
  return {...p,...show,serial}
}
