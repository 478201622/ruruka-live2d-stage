// The parade lives in world coordinates. A periodic cubic B-spline keeps
// position, heading and curvature continuous through the curtain call.
import {coords,angle,tilt,wrap,clamp,rad,smooth,blend} from '../sim.js'
const {cos,sin,floor,atan,tan,sqrt,min,max}=Math

// Two beats per interval. The northern shops rise up to 47 m. The low
// approach in the south is over open water, clear of the gate and the pier.
const knots=[
  [-72,48,30.1],[-77,76,43.7],[-78,104,49.91],[-74,134,55],
  [-66,160,59],[-53,185,61],[-35,207,62],[-10,221,61],
  [18,222,61],[46,212,61],[67,191,61],[77,163,57],
  [76,133,56],[72,103,50],[65,73,43],[58,44,35],
  [53,15,31],[46,-12,28],[31,-37,26],[8,-52,24],
  [-18,-53,24],[-42,-41,26],[-58,-15,28],[-66,16,28]
]
export function lanternRoute(b){
  const u=(b/2%24+24)%24,i=floor(u),t=u-i,v=1-t
  const a=knots[(i+23)%24],l=knots[i],r=knots[(i+1)%24],d=knots[(i+2)%24]
  const at=k=>(a[k]*v*v*v+l[k]*(4-6*t*t+3*t*t*t)+r[k]*(4-6*v*v+3*v*v*v)+d[k]*t*t*t)/6
  return [at(0),at(1),at(2)]
}
// Ease into and out of the route so a stopped projection joins the live
// clock at the same place, without snapping to a different district.
export function routeBeat(b){
  if(b<2)return b*(1-(1-b*.5)**2)
  if(b>46)return 48-routeBeat(48-b)
  return b
}
export function caravanPose(c){
  const beat=c.playing?clamp(c.beat,0,48):0
  const b=c.calm?0:routeBeat(beat),p=lanternRoute(b)
  const pre=lanternRoute(b-.23),post=lanternRoute(b+.23)
  const yaw=angle(pre,post),pitch=tilt(pre,post)
  const turn=wrap(angle(p,post)-angle(pre,p))
  const pulse=smooth(beat/3)*smooth((48-beat)/2)
  const time=c.time
  const flash=(c.touches||[]).reduce((v,q)=>q.kind==='wish'?max(v,smooth(q.age/.27)*smooth((1.84-q.age)/.85)):v,0)
  return {p,yaw,pitch:clamp(pitch*.78,-16,17),roll:clamp(-turn*1.87,-14,14)+sin(beat*.64)*pulse*(c.calm?.46:3.2),
    beat,time,calm:!!c.calm,flash,scale:1,variant:0}
}
export function companions(pose){
  const {p,yaw,pitch,roll,beat,time,calm}=pose
  const a=beat*.57+time*.26,k=calm?.16:1
  return [-1,1].map((side,i)=>{
    const reach=(i?-8:-11)+2.09*k*cos(a+i*2.3)
    const spread=5.77+sin(a*.73)*1.27*k
    const h=(4.78+1.2*k*cos(a))*side+pitch*rad*reach+(i?2.52+max(0,pitch*.094):0)
    return {...pose,p:coords(p,yaw,reach,side*spread,h),time:time+i*2+.7,variant:i+1,
      scale:i?.326:.36,yaw:yaw-side*(5+sin(a)*7.3*k),pitch:pitch-side*4.52*k*sin(a),roll:roll+side*8*k*cos(a)}
  })
}

// The stored yaw is relative to the route, so taking the lens mid-flight
// lets the operator orbit the fish while preserving the framing on a bend.
export function cruiseSettings(mode,c,calm){
  const b=c.playing?c.beat:0,travel=calm?0:smooth(b/3)*smooth((48-b)/2)
  if(mode==='close')return {yaw:128,dist:11.9,aim:.1,shift:4.93,elev:5.4,fov:37.75}
  if(mode==='front')return {yaw:153,dist:32,aim:.1,shift:1.57,elev:8.2,fov:38.8}
  if(mode==='wide')return {yaw:99,dist:58.32,aim:-.6,shift:-2.74,elev:24.71,fov:49.1}
  const arc=smooth((b-4)/7)*(1-smooth((b-15)/6))
  const turn=smooth((b-20)/8)*(1-smooth((b-29)/9))
  const finish=smooth((b-34)/6)*(1-smooth((b-45)/3))
  return {yaw:109+travel*(21*arc-19*turn+sin(.26*b)*7.8),dist:32.9+travel*(5.5*turn-5.6*arc+14.7*finish),
    aim:.4+travel*(-1.9*turn+1.3*finish),shift:-.38+travel*(1.85*arc-1.6*turn),
    elev:6.79+travel*(-9*arc+17*turn+6*finish),fov:37.84+travel*(2.91*turn+6.76*finish)}
}
export function cruiseLens(pose,q,ratio,city=null){
  const {p,yaw,pitch}=pose
  const target=coords(p,yaw,q.shift,0,q.aim+q.shift*sin(pitch*rad))
  const heading=yaw+q.yaw
  const t=tan(q.fov*.5*rad)
  const wide=clamp(1.56/max(.32,ratio),1,4.2)
  const lens=min(t*wide**.69,1.125)
  const distance=q.dist*t*wide/lens
  const z=sin(q.elev*rad)*distance
  const r=sqrt(max(0,distance**2-z**2))
  const end=coords(target,heading,-r,0,z)
  // During a manual orbit pull in along the sightline before passing
  // underneath a gate. The authored shots clear the city at all ratios.
  let eye=end
  if(city){
    const steps=Math.ceil(distance/.48)
    for(let i=2;i<=steps;i++){
      if(!city.airFree(...blend(target,end,i/steps))){
        eye=blend(target,end,max(0,(i-1.67)/steps))
        break
      }
    }
  }
  return {p:eye,yaw:wrap(heading),pitch:-q.elev,roll:0,fov:2*atan(lens)/rad}
}

export function pickWish(v,c,u,t){
  const fish=c.fish||caravanPose(c)
  const depth=v.F.reduce((n,f,i)=>n+(fish.p[i]-v.eye[i])*f,0)
  const dx=(2*u-1)*v.invl[0],dz=(1-2*t)*v.invl[1]
  const local=v.eye.map((x,i)=>x+depth*(v.F[i]+dx*v.R[i]+dz*v.U[i])-fish.p[i])
  return {kind:'wish',x:local[0]*v.R[0]+local[1]*v.R[1],z:local[2],dir:v.R.slice(0,2)}
}
export function releaseWish(reel,p){
  const x=clamp(p.x||0,-12,12),z=clamp(p.z||0,-6,6)
  const last=reel.touches.filter(q=>q.kind==='wish'&&q.age<4).slice(-2)
  const side=x=>x>1?1:x< -1?-1:0
  const secret=last.length===2&&side(x)!==0&&side(last[0].x)===side(x)&&side(last[1].x)===-side(x)
  const key=clamp(Math.round((z+6)/3),0,4)
  return reel.touch('wish',{x,z,dir:p.dir||[1,0],key,secret})
}
