import {add,angle,blend,clamp,coords,dist,flat,mix,smooth,tilt,wrap} from '../sim.js'
import {lensAt} from '../walkview.js'
import {moonAxis} from '../atmosphere/harvest-moon.js'

const clear={airFree:()=>true,solid:()=>false}
function lens(city,p,yaw,pitch,range,fov,shift=0){
 const grid=city?.airFree&&city.solid?city:clear
 return lensAt(grid,p,yaw,pitch,range,fov,shift,0,true)
}

// Keep both heads inside the frame, looking across the line between them.
// A roof edge can cut a low shot even when the centre sight line is open.
function compose(city,a,b,mode,toward,screen){
 const tea=mode==='tea',beam=mode==='beam'
 const focus=add(blend(a,b,.5),[0,0,tea?.265:beam?.61:1.01])
 const axis=angle(a,b),range=(tea?2.78:3.21)+Math.max(0,flat(a,b)-1)*.56
 let pick,best=-Infinity
 const sides=[90,-90,75,-75,105,-105,62,-62,118,-118,47,-47,133,-133]
 // Keep the real moon between the seated pair, with headroom even
 // in the harvest season. Retain the other shots if a wall intervenes.
 if(tea)sides.unshift(wrap(toward-axis))
 for(const side of sides){
   const yaw=wrap(axis+side)
   for(const pitch of tea?[-7.2,4,10,18,27]:[7,16,25]){
     const cam=lens(city,focus,yaw,pitch,range,tea?43:42)
     let score=Math.min(0,cam.span-range)*14-Math.abs(wrap(yaw-toward))*(tea?.093:.022)
       -Math.abs(90-Math.abs(side))*.045-pitch*.049
     if(score<=best)continue
     if(city?.solid)for(const p of [a,b]){
       const eye=add(p,[0,0,tea?.81:beam&&p===a?.82:1.48])
       for(let i=1;i<24;i++){
         const ray=blend(eye,cam.p,i/24)
         if(city.solid(...ray)||screen?.(ray)){score-=34;break}
       }
     }
     if(score>best){pick=cam;best=score}
   }
 }
 if(pick.span<range)pick.fov=clamp(pick.fov*range/Math.max(pick.span,.2),pick.fov,76)
 return {camera:pick,score:best}
}

// At an invitation the player stands a step back from the first beam.
// Added rails, petals and the flood wall are outside the baked city grid.
export function adventureLens(city,site,phase='intro'){
 if(phase==='done'&&site.friendEnd){
   const tea=site.friendSeat
   return compose(city,site.seat?.p||site.end,tea?.p||site.friendEnd,
     tea?'tea':'beam',tea?angle([0,0,0],moonAxis):wrap((site.seat?.yaw??site.yaw)+180)).camera
 }
 const {start,friend,yaw}=site
 // Look east from the causeway, leaving both residents and the camera
 // outside the moving float's entire loop, including its overhangs.
 if(site.id==='koi'&&site.loop){
   const p=add(start,[-.64,.78,0])
   if(city?.height)p[2]=city.height(...p)
   const camera=lens(city,add(blend(p,friend,.5),[0,0,1.01]),111,8,3.12,42)
   return {...camera,hero:{p,yaw:-36}}
 }
 // The tea landing is too shallow to stand a full pace back. A short
 // two-shot between the two ladders keeps the cherry canopy behind us.
 if(site.id==='tea'){
   const p=coords(start,yaw,-.34,-.18)
   const target=add(blend(p,friend,.5),[0,0,.99])
   const camera=lens(city,target,wrap(yaw+24),12,1.87,67)
   const aim=wrap(angle(p,camera.p)+24)
   return {...camera,hero:{p,yaw:aim}}
 }
 const ladder=site.climb[0]?.kind==='ladder'
 const pole=ladder?coords(start,yaw,.33):site.climb[0]?.p
 const blocked=p=>pole&&flat(p,pole)<(ladder?.81:1.22)
 let best=-Infinity,pick
 const steps=ladder?[[.88,0],[1.22,.23],[1.16,-.32],[.65,.44],[0,0]]:[[0,0]]
 for(const [back,right] of steps){
   const p=coords(start,yaw,-back,right)
   if(back&&city?.height){
     p[2]=city.height(...p)
     if(Math.abs(p[2]-start[2])>.21||city.line&&!city.line(start,p))continue
   }
   const toward=pole?yaw:wrap(yaw+180)
   const {camera,score}=compose(city,p,friend,'intro',toward,blocked)
   if(score<=best)continue
   const face=wrap(angle(p,camera.p))
   const aim=wrap(face+clamp(wrap(angle(p,friend)-face)*.43,-46,46))
   best=score;pick={...camera,hero:{p,yaw:aim}}
 }
 return pick
}

function perch(site,chair,pivot){
 const u=smooth(chair.elapsed/seatBlend)
 const target=add(pivot,[0,0,1.02-.755*u])
 if(!site.friendEnd)return target
 const companion=site.friendSeat?add(site.friendSeat.p,[0,0,.265]):add(site.friendEnd,[0,0,.95])
 return blend(target,companion,.5*u)
}
const seatBlend=1.28
// Sight down from just above the launch corner. A level follow camera
// can only see the back of the red platform as the fish passes below it.
function deckShot(snap,focus){
 const {site,stage:s,deck,clock}=snap
 const stand=site.climb.at(-1).p
 const eye=add(stand,[.19,-2.09,3.66])
 const t=s?.kind==='board'?smooth(s.u||0):0
 const aim=blend(focus,deck.p,.385*(1-t))
 const cam={p:eye,yaw:angle(eye,aim),pitch:tilt(eye,aim),span:dist(eye,aim),fov:55,roll:0}
 return {cam,next:{clock,yaw:cam.yaw,pitch:-cam.pitch,range:cam.span,dock:cam.fov}}
}

export function climbCamera(city,snap,original,orbit,last){
 const {site,p,yaw,clock,chair,stage:s,aboard,index}=snap
 const ledge=s?.kind||site.climb[index]?.kind
 const target=chair?perch(site,chair,p):add(p,[0,0,1.065])
 const hand=ledge==='ladder'||ledge==='ledge'
 const pitched=chair||aboard?10:hand?5:13
 const fov=original?.fov>47?51:43
 const span=chair?site.friendSeat?3.34:site.friendEnd?3.72:2.94:aboard?4.12:3.52
 if(orbit&&Number.isFinite(orbit.yaw)){
   const cam=lens(city,target,orbit.yaw,clamp(orbit.pitch??pitched,-45,79),clamp(orbit.range??span,.72,14),fov)
   return {cam,next:{clock,yaw:cam.yaw,pitch:-cam.pitch,range:cam.span}}
 }
 if(snap.deck)return deckShot(snap,target)
 // Pick one clear side for a whole section. Switching the preferred side
 // halfway up a ladder would make the camera travel through the rungs.
 const id=chair?'seat':aboard?'deck':s?.kind==='board'?'leap':index+(s?1:0)
 let desired=last?.id===id?last.desired:null
 if(!desired){
   if(chair&&site.friendEnd){
     const cam=adventureLens(city,site,'done')
     desired={yaw:cam.yaw,pitch:-cam.pitch}
   }else{
     const base=chair?site.seat.yaw+158:s?.dir??yaw
     const preferred=hand?66:chair||aboard?0:35
     let best=-Infinity
     for(const d of hand?[66,-66,73,-73,46,-46,21,-21,0]:[0,35,-35,52,-52,94,-94]){
       const turn=wrap(base+d)
       for(const pitch of [pitched,pitched+19]){
         const sample=[target]
         if(s)for(const t of [.38,.67,1])sample.push(add(blend(s.a,s.b,t),[0,0,1.08]))
         const reach=Math.min(...sample.map(v=>lens(city,v,turn,pitch,span,fov).span))
         const score=Math.min(reach,span)*4-Math.abs(d-preferred)*.008-pitch*.031
           -Math.abs(wrap(turn-(last?.yaw??base)))*.004
         if(score>best){desired={yaw:turn,pitch};best=score}
       }
     }
   }
 }
 const t=last?1-Math.exp(-8*clamp(clock-last.clock,0,.15)):1
 const bearing=last?wrap(last.yaw+wrap(desired.yaw-last.yaw)*t):desired.yaw
 const pitch=last?mix(last.pitch,desired.pitch,t):desired.pitch
 // Ease out of the overhead shot while the knees settle on the deck.
 const dock=aboard&&last?.dock&&Math.abs(last.dock-fov)>.05?mix(last.dock,fov,t):null
 const cam=lens(city,target,bearing,pitch,dock?mix(last.range,span,t):span,dock??fov)
 if(last&&cam.span>last.range){
   const reach=mix(last.range,cam.span,t)
   cam.p=blend(target,cam.p,reach/dist(cam.p,target))
   cam.span=reach
 }
 return {cam,next:{clock,id,yaw:bearing,pitch,range:cam.span,desired,dock}}
}
