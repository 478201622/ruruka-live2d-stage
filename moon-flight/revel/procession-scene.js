import {add,flat,unit,dist} from '../sim.js'
import {inView,space} from './stagecraft.js'
import {clearSight} from './sight.js'
import {drawLagoon,rayTargets} from './procession-ripples.js'
import {drawAlleyTroupes,trioTargets} from './procession-paws.js'
import {drawDuet,duetSprites} from './procession-duet.js'
import {drawLamps,lampTargets} from './procession-lamps.js'
import {drawFloat} from './procession-float.js'
import {drawStreetLion,streetLionPose} from './procession-lion.js'
import {crossesPortrait} from './vignette-sites.js'
import {drawMarcher} from './procession-band.js'

const {abs,max,hypot,sqrt}=Math
const z=[0,0,1]

function withinBody(a,eye){
  const u=eye[2]-a.p[2]
  if(u<-.11||u>a.height+.21)return false
  const [x,y]=space(a).local(eye)
  if(a.role==='float')return abs(x)<1.08&&abs(y)<1.51
  if(a.role==='lion')return abs(x)<.64&&abs(y)<1.26
  return hypot(x,y)<(u>1.87?.51:.61)
}

const performance=(m,calm,light)=>({...m,bpm:m.route.bpm,calm,light,seed:23+m.route.idx*19,variant:m.route.variant})
const player=(base,a,tier)=>({...base,...a,tier,far:tier<2,seed:base.seed+a.index*7})

function quality(d,light,mirror){
  if(mirror)return 0
  if(light)return d<7.7?2:d<15.7?1:0
  return d<10.8?3:d<17?2:d<27?1:0
}

export function drawProcessions(g,frame){
  if(!frame.walk||frame.watch||!frame.street?.parades)return
  const {city,view}=g,{light,calm}=frame,mirror=view.mirror
  const eye=frame.cam.p,far=mirror?22:light?35:52
  if(!frame.follow){
    drawAlleyTroupes(g,frame)
    drawLagoon(g,frame)
  }
  for(const m of frame.street.parades.teams){
    const d=flat(eye,m.p)
    if(d>far+7||!inView(view,m.p,8.5,1.83))continue
    const base=performance(m,calm,light)
    if(m.group==='band'&&!mirror&&d<28)drawDuet(g,{...base,tier:quality(d,light,false)})
    if(m.group==='lamps'&&d<far+2){
      const tier=quality(d,light,mirror)
      drawLamps(g,{...base,tier,far:tier<2})
    }
    for(const a of m.members){
      const range=dist(eye,add(a.p,z,a.height*.5))
      if(range>far||!inView(view,a.p,a.role==='float'?3.25:1.92,a.height*.5))continue
      if(range>16&&!clearSight(city,eye,add(a.p,z,1.32))&&!clearSight(city,eye,add(a.p,z,a.height-.21)))continue
      if(range<3.5&&!mirror&&withinBody(a,eye))continue
      if(crossesPortrait(a,eye,frame.walk))continue
      const tier=quality(range,light,mirror)
      const actor=player(base,a,tier)
      if(a.role==='float')drawFloat(g,actor)
      else if(a.role==='lion')drawStreetLion(g,actor)
      else drawMarcher(g,actor)
    }
  }
}

export function passingTeam(city,teams,p,range=11.8){
  const eye=add(p,z,1.53)
  let best=null
  for(const m of teams){
    if(abs(m.p[2]-p[2])>1.97||flat(p,m.p)>range+6.5)continue
    for(const a of m.members){
      const d=flat(p,a.p)
      if(d>=range||!clearSight(city,eye,add(a.p,z,1.37)))continue
      best=m;range=d
    }
  }
  return best
}

// Ray / sphere picking in metres, so taps are independent of pixel density
// and the near and far sides of a bend can overlap on screen.
export function hitProcession(city,teams,p,v,u,y,calm=false,maxHeight=2.35){
  const dx=(2*u-1)*v.invl[0],dy=(1-2*y)*v.invl[1],eye=v.eye
  const ray=unit(v.F.map((f,i)=>f+dx*v.R[i]+dy*v.U[i]))
  let best=null,closest=21
  for(const m of teams){
    const water=m.kind==='rays'
    if(flat(p,m.p)>(water?26:21)||abs(m.p[2]-p[2])>(water?5.45:maxHeight))continue
    const hit=(o,r,index)=>{
      const x=o[0]-eye[0],y=o[1]-eye[1],z=o[2]-eye[2]
      const depth=x*ray[0]+y*ray[1]+z*ray[2]
      if(depth<=.18||depth-r>=closest)return
      const delta=r*r-(x*x+y*y+z*z-depth*depth)
      if(delta<0)return
      const near=max(.12,depth-sqrt(delta))
      if(near>=closest||!clearSight(city,eye,add(eye,ray,near)))return
      closest=near
      const right=space(m).local(eye)[0]
      best={team:m,distance:near,side:abs(right)<.21?(u<.5?-1:1):Math.sign(right),index}
    }
    if(water){
      rayTargets(m,calm,hit)
      continue
    }
    if(m.group==='trio'){
      if(flat(p,m.p)<10.56)trioTargets(m,calm,hit)
      continue
    }
    if(m.group==='band')for(const q of duetSprites(city,{...m,calm}))hit(q.p,.38*q.size+.085,2)
    if(m.group==='lamps')for(const q of lampTargets({...m,calm}))hit(q.p,q.radius+.14,q.index)
    for(const a of m.members){
      if(flat(a.p,p)>16.5||withinBody(a,eye))continue
      const P=space(a)
      if(a.role==='float'){
        hit(P(0,0,.91),1.22,a.index)
        hit(P(0,0,2.23),1.04,a.index)
        hit(P(0,.25,3.11),.73,a.index)
        for(const sign of [-1,1])hit(P(.98*sign,0,2.17),.6,a.index)
      }else if(a.role==='lion'){
        const pose=streetLionPose(player(performance(m,calm,false),a,3),city.height?(x,y)=>city.height(x,y):undefined)
        hit(P(...pose.head.p),.71,a.index)
        if(pose.ball?.radius>.003)hit(P(...pose.ball.center),pose.ball.radius+.126,a.index)
        if(pose.lettuce?.size>.15)hit(P(...pose.lettuce.center),.223,a.index)
        hit(P(0,.38,.66),.55,a.index)
        hit(P(0,-.5,.77),.64,a.index)
      }else{
        for(const h of [.42,.99,1.44])hit(P(0,0,h),.412,a.index)
        if(a.role==='pearl'||a.role==='lantern')hit(P(0,0,2.11),.69,a.index)
        else if(a.role==='fan')hit(P(0,0,1.36),.68,a.index)
      }
    }
  }
  return best
}
