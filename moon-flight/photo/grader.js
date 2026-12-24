// Positions use the same Z-up world and column-major view-projection matrix as
// Harbor. Screen coordinates are relative to the *picture*, not to the window.
import {clamp,coords,dist} from '../sim.js'

export const rewardByStars=Object.freeze([0,8,14,22,35,55])
export const subjectRange=34
export const photoStars=score=>score>=85?5:score>=68?4:score>=50?3:score>=32?2:1
const unit=n=>clamp(n,0,1)
const inFrame=p=>p&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1

// x and y are the centre of the visible subject, h its fraction of frame height.
export function gradePhoto({screenBox,occluded=false,actionState,weather='clear',
 companionsInFrame=0,hasFireworks=false,lucky=false}){
 const {x,y,h}=screenBox
 const size=35*unit(1-Math.abs(h-.34)/.30)
 const center=25*unit(1-Math.hypot(x-.5,y-.5)/.55)
 const moment=actionState==='special'?22:actionState==='idle'?6:0
 const scene=(companionsInFrame>0?10:0)+(hasFireworks?12:0)+(weather!=='clear'?8:0)
 const raw=clamp(Math.round((size+center)*(occluded?.60:1)+moment+scene),0,100)
 const total=lucky?Math.min(100,Math.round(raw*1.1)):raw
 const stars=photoStars(total)
 return {raw,total,stars,coins:rewardByStars[stars]}
}

export function projectPoint(view,p){
 const m=view?.VP
 if(!m||!p)return null
 const [x,y,z]=p,d=m[3]*x+m[7]*y+m[11]*z+m[15]
 if(!(d>=.1))return null
 const depth=m[2]*x+m[6]*y+m[10]*z+m[14]
 if(Math.abs(depth)>d)return null
 return {x:.5+.5*(m[0]*x+m[4]*y+m[8]*z+m[12])/d,
   y:.5-.5*(m[1]*x+m[5]*y+m[9]*z+m[13])/d,d}
}

function clearRay({view,city,distanceAt},p,q,h){
 if(!inFrame(q))return false
 if(city?.solid){
   const [x,y,z]=view.eye,dx=p[0]-x,dy=p[1]-y,dz=p[2]-z
   const dist=Math.hypot(dx,dy,dz),step=.075/Math.max(.075,dist)
   // Avoid testing the mounting point of a bell, paper crane or lamp.
   const limit=1-Math.min(.09,h*.10)/Math.max(.075,dist)
   for(let t=step;t<limit;t+=step)if(city.solid(x+t*dx,y+t*dy,z+t*dz))return false
 }
 // Read back actual depth only when supplied. The subject itself writes depth
 // slightly in front of its centre, especially a round lantern or a bird.
 if(distanceAt&&distanceAt(q.x,q.y)<q.d-Math.max(.066,.60*h))return false
 return true
}

export function subjectBox(ctx,{p,h}){
 if(!p||!Number.isFinite(h)||h<=0||!ctx.view?.eye||dist(ctx.view.eye,p)>subjectRange)return null
 const mid=projectPoint(ctx.view,p)
 if(!inFrame(mid))return null
 const point=t=>[p[0],p[1],p[2]+t*h]
 const top=projectPoint(ctx.view,point(.5)),bottom=projectPoint(ctx.view,point(-.5))
 if(!top||!bottom)return null
 const height=Math.hypot(top.x-bottom.x,top.y-bottom.y)
 if(height<.024||height>1.18)return null
 let visible=0
 for(const t of [0,.29,-.29]){
   const v=point(t)
   if(clearRay(ctx,v,projectPoint(ctx.view,v),h))visible++
 }
 if(visible<2)return null
 return {x:mid.x,y:mid.y,h:height,d:mid.d,occluded:visible<3}
}

// Only active bursts that actually project into the picture count. These are
// the same five launch points and burst times used by festival.fireworks.
export function fireworksInFrame(ctx,event){
 if(event?.spot?.id!=='fireworks'||!event.from)return false
 for(let j=0;j<5;j++){
   const t=event.age-(1.05+j*1.134)
   if(t<0||t>2)continue
   const p=coords(event.from,event.yaw,6.2+j*.64,[2.72,-3.1,1.08,-2.64,0][j],
     .5+[2.62,2.55,3.19,3.09,2.65][j])
   if(clearRay(ctx,p,projectPoint(ctx.view,p),.1))return true
 }
 return false
}

export function gradeFrame(ctx){
 const {sightings,weather,lucky,figures=[],event}=ctx
 const entries=[]
 for(const subject of sightings||[]){
   const screenBox=subjectBox(ctx,subject)
   if(screenBox)entries.push({id:subject.id,actionState:subject.actionState,screenBox})
 }
 if(!entries.length)return entries
 const companionsInFrame=figures.some(i=>{
   if(!i||i.role==='prop'||i.rhythm?.passage?.visibility<.72||!i.size)return false
   const p=[i.x,i.y,i.z+i.size*.64]
   const q=projectPoint(ctx.view,p)
   return inFrame(q)&&q.d<50+i.size&&clearRay(ctx,p,q,i.size*.45)
 })?1:0
 const hasFireworks=fireworksInFrame(ctx,event)
 return entries.map(e=>{
   const extra={occluded:e.screenBox.occluded,companionsInFrame,hasFireworks,weather,lucky}
   return {...e,...extra,...gradePhoto({...e,...extra})}
 }).sort((a,b)=>b.total-a.total)
}
