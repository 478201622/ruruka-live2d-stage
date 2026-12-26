// Only the open town uses these timings and distances. The challenge
// planner and its replay continue to read the original 6 card curves.
import {angle,cards,clamp,clear,coords,curve,flat,mix,smooth} from '../sim.js'

function glide(id,range,duration){
 return {...cards[id],range,duration}
}
export const cruise={
 feather:glide('feather',24,2.40),
 rise:glide('rise',20,2.12),
 tide:glide('tide',28,2.36),
 comet:glide('comet',42,1.88),
 curl:{...glide('curl',13,1.93),verb:'环景',tip:'环绕眼前的景物，飞行中点选目标，再按 5 停下侧坐'},
 lotus:glide('lotus',22,2.38)
}
export function glidePoint(a,t){
 const {move:m}=a
 const p=curve(a,m,t)
 return coords(p,m.yaw,(cruise[m.card].range-cards[m.card].range)*t)
}

// Ease onto a circle instead of snapping the player to its rim. The
// angular speed rises as the radius shrinks, then eases off at the seat.
export function arcTo(p,subject){
 if(!subject||!Array.isArray(subject.p)||subject.p.length!==3||!subject.p.every(Number.isFinite))return null
 const center=subject.p.slice(),distance=flat(p,center)
 if(distance<1.1||distance>78)return null
 const radius=clamp(subject.radius||5.6,3.5,14)
 const height=clamp(subject.height??center[2]+1.95,2.25,60)
 const approach=clamp(Math.hypot(distance-radius,height-p[2])/10,0,6.2)
 const duration=approach+clamp(.58*radius,4.6,7.5)
 return {center,radius,height,distance,angle:angle(center,p),approach,duration}
}

// Select once on activation. Under a street canopy the lower arc often
// fits better and preserves the range of the performance's interaction.
// This is only route selection. FreeFlight.step still sweeps every segment.
export function fitArc(city,p,subject,side){
 const desired=arcTo(p,subject)
 if(!desired||!subject.id||!city)return desired
 const move={side}
 let best=desired,score=0
 for(const [dy,dr] of [[0,0],[-1.5,0],[-1.92,0],[1.1,0],[2.15,0],[0,-1],[0,1],[-1.5,-1],[-1.5,1]]){
   const around=dy||dr?arcTo(p,{...subject,height:desired.height+dy,radius:desired.radius+dr}):desired
   const route={around,p,move},n=Math.ceil(around.duration*24)
   let i=1
   while(i<=n&&clear(city,viewPoint(route,around.duration*i/n)))i++
   if(i>n)return around
   if(i/n>score){score=i/n;best=around}
 }
 return best
}

export function viewPoint(a,t){
 const {center,radius,height,distance,angle,approach,duration}=a.around
 const enter=Math.min(t/(approach+.68),1)
 const bend=Math.max(0,(t-approach)/(duration-approach))
 const lead=12*approach/(approach+.68)
 const sweep=lead*smooth(enter)+(132-lead)*(.42*bend+.58*smooth(bend))
 const r=mix(distance,radius,smooth(enter))
 return coords(center,angle-a.move.side*sweep,r,0,mix(a.p[2],height,smooth(enter))-center[2])
}
