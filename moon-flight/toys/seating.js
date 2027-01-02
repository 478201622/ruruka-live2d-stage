// Local scene interaction only. The real walker stays at its safe landing
// while the animated visitor turns, steps back and settles on the cushion.
import {blend,coords,flat,mix,smooth,wrap,clamp} from '../sim.js'
import {groundPivot} from '../gait.js'
import {lensAt} from '../walkview.js'
import {seatSites,closeSeat,reserveSeats} from './seat-sites.js'
import {seatPose,seatDrop,toastPose} from './seat-pose.js'
import {seatView} from './seat-view.js'
import {poseFrame} from '../motion/climb-pose.js'

const hidden=new Set(['06c_staff'])
const fold=.76
const samples=72

function position(a,elapsed){
 const step=smooth(elapsed/a.approach),sit=smooth((elapsed-a.approach)/fold)
 const pivot=blend(blend(a.origin,a.stand,step),coords(a.seat.base,a.seat.yaw,.062),sit)
 pivot[2]+=groundPivot-seatDrop*sit
 return {step,sit,pivot}
}
function viewAt(paths,a,u,pivot,fov){
 const {seat,w}=a,focus=smooth((u-.18)/.82)
 const target=coords(pivot,0,0,0,mix(-.024,.013,focus))
 const start=a.initial
 const yaw=wrap(start.yaw+(w.viewYaw-a.yaw)+wrap(seat.yaw+180+seat.angle-start.yaw)*focus)
 const tilt=clamp(mix(-start.pitch,8,focus)+w.pitch-a.pitch+15*Math.sin(Math.PI*focus),-18,62)
 const range=mix(Math.min(w.range,start.span||w.range),w.range*.74,focus)
 const offset=mix(.22,.052,focus)
 const lens=mix(fov,44,focus)
 return {cam:lensAt(paths,target,yaw,tilt,range,lens,offset,0,true),target}
}
// Sample the short orbit once. A post can reduce reach by two metres in a
// single degree. Anticipate each restriction from both directions, so the
// entering and leaving cameras ease in and out before crossing the rail.
function planView(paths,a,fov){
 const radii=[]
 for(let i=0;i<=samples;i++){
   const u=i/samples
   radii.push(viewAt(paths,a,u,position(a,u*a.span).pivot,fov).cam.span)
 }
 const limit=6*a.span/samples
 for(let i=1;i<=samples;i++)radii[i]=Math.min(radii[i],radii[i-1]+limit)
 for(let i=samples-1;i>=0;i--)radii[i]=Math.min(radii[i],radii[i+1]+limit)
 return radii
}

export function createSeating(paths,g,grid=null){
 const list=seatSites(paths)
 reserveSeats(paths,list,grid)
 let live=null,view
 const nearest=p=>closeSeat(paths,p,list)
 const cancel=()=>{live=null}
 function leave(){
   if(!live)return false
   live.leaving=true
   return true
 }
 function enter(w,selected=null){
   const seat=nearest(w.p)
   if(live||!seat||w.actor.aboard||w.landing!=null)return false
   if(selected&&(selected.id??selected)!==seat.id)return false
   w.stop(true)
   w.facing=null;w.action=null;w.event=null
   const stand=coords(seat.base,seat.yaw,.43)
   const gap=flat(w.p,stand)
   const approach=.22+gap*.39+.14*Math.abs(wrap(w.yaw-seat.yaw))/180
   live={seat,stand,approach,gap,span:approach+fold,elapsed:0,leaving:false,time:0,
     origin:w.p.slice(),seed:Math.floor(Math.random()*0xffffffff),
     yaw:w.viewYaw,pitch:w.pitch,w}
   return true
 }
 function tick(w,dt,input={}){
   if(!live)return false
   if(w!==live.w||flat(w.p,live.origin)>.38||w.actor.aboard){
     cancel()
     return false
   }
   if(Math.hypot(input?.side||0,input?.forward||0)>.12)leave()
   dt=Number.isFinite(dt)?Math.max(0,dt):0
   const a=live
   if(a.leaving){
     a.elapsed=Math.max(0,a.elapsed-1.23*dt)
     if(!a.elapsed){cancel();return false}
   }else{
     a.time+=Math.max(0,a.elapsed+dt-a.span)
     a.elapsed=Math.min(a.span,a.elapsed+dt)
   }
   return true
 }
 function frame(f){
   if(!live||!f.walk||f.walk.audition||f.trial||f.watchTank)return
   const {w,seat,gap,elapsed,span,approach,seed,time,leaving}=live
   const {step,sit,pivot}=position(live,elapsed)
   const turn=smooth(elapsed/(approach+.08)),focus=smooth(elapsed/span)
   const move=Math.sin(Math.PI*step)*Math.min(.57,gap*1.28)
   const stride=gap*step/1.16
   const side=wrap(seat.yaw-w.yaw)
   const yaw=wrap(w.yaw+side*turn)
   if(focus>0){
     live.initial??=f.cam
     const u=elapsed/span
     const {cam,target}=viewAt(paths,live,u,pivot,f.cam.fov)
     if(u<1){
       const radii=live.radii??=planView(paths,live,f.cam.fov)
       const index=u*samples,i=Math.floor(index)
       const limit=mix(radii[i],radii[i+1],index-i)
       if(cam.span>limit){
         cam.p=blend(target,cam.p,limit/cam.span)
         cam.span=limit
       }
     }
     // Retain the shoulder view as we step out of the walking camera.
     const begin=smooth(u/.33)
     f.cam={...cam,p:blend(f.cam.p,cam.p,begin),yaw:wrap(f.cam.yaw+wrap(cam.yaw-f.cam.yaw)*begin),
       pitch:mix(f.cam.pitch,cam.pitch,begin)}
   }
   const snapshot={seat,seed,sit,time,move,stride,leaving,p:pivot,yaw,clock:w.time}
   f.seat=snapshot
   f.hero={...f.hero,p:pivot,yaw}
 }
 function prepare(f,skin){
   if(f.climb){
     if(f.photo)poseFrame(f,skin)
     return
   }
   const snap=f.seat
   const guest=f.photo&&f.walk?.duet
   if(guest?.rareGuest==='mio_tea'&&!snap?.seat&&!f.photo.landscape&&f.photo.facing!==false&&!f.hero.gait?.action){
     const {recital,prop}=toastPose(f.hero,skin,f.photo.poseTime||0,guest.photoSide)
     f.hero={...f.hero,yaw:guest.toastYaw??f.hero.yaw,recital,grip:'free'}
     f.seat={recital,prop,hidden,action:'toast'}
     return
   }
   if(snap?.action==='toast'){delete f.seat;return}
   if(!snap)return
   // Finder can rebuild a standing hero for a facing/gesture preset.
   // The stored seat anchors take precedence until the player stands up.
   const {recital,prop,action}=seatPose(snap,skin,f.photo?.drift||0)
   recital.bench=snap.seat
   f.hero={...f.hero,p:snap.p,yaw:snap.yaw,recital,grip:'free'}
   f.seat={...snap,recital,prop,hidden,action}
 }
 function draw(s,f,body){
   if(!(f.walk||f.free)||f.trial||f.walk?.audition||f.watchTank&&!f.party&&!f.loop?.lounge||!g)return
   view??=seatView(g,list)
   view(s,f,body)
 }
 return {list,nearest,enter,leave,cancel,tick,frame,prepare,draw,
   get active(){return !!live},get current(){return live?.seat||null}}
}
