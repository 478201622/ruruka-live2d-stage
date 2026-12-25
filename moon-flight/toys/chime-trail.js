// Positions are in the same metre-based, Z-up frame as FreeFlight.p.
import {angle,blend,clamp,clear,coords,dist,rad,wrap} from '../sim.js'
import {findRoute} from './outdoors.js'

const radius=1.5
const lanes={
 harbour:{
   origin:[46.3,29.82,12.2],end:[-11.5,-68.1],pace:1,
   marks:[10,23,36,49,62,75,88,101],
   side:[0,.36,.58,-.28,-.55,.12,.49,0],rise:[0,.14,-.26,.28,.08,-.3,.19,0]
 },
 blossom:{
   origin:[76.04,42.4,12.65],end:[81.28,8.68],pace:.46,
   marks:[4.1,7.5,10.85,14.48,17.9,21.25,24.88,28.22],
   side:[.35,1.64,2.05,.82,-.91,-2.08,-1.86,-1.4],rise:[0,.58,.76,.08,-.64,-.8,-.23,.12]
 },
 lantern:{
   origin:[0,31,18.36],end:[0,-20.6],pace:.73,
   marks:[6,12.65,19.35,26.05,32.75,39.45,46.15,52.85],
   side:[-.76,-2.57,-.38,2.5,2.98,.44,-2.26,-.1],rise:[-.74,-1.45,-.28,1.48,.76,-1.07,-1.75,-.51]
 }
}
const valid=p=>p?.length===3&&p.every(Number.isFinite)

// Test the entire flight, including the approach and braking zone. The real
// map uses the first elevation. Keep clearance if a new roof is added later.
function startOn(paths,{origin:bridge,marks,side,rise},yaw){
 if(!paths?.solid)return bridge.slice()
 const width=1.8+Math.max(...side.map(Math.abs)),floor=Math.min(...rise)-1.8
 const tests=bridge===lanes.harbour.origin?[[0,0],[0,-1.8],[-1.8,0],[1.8,0]]:
   [[0,0],[0,floor],[width,floor],[-width,floor],[width,0],[-width,0]]
 for(let n=0;n<=14;n++){
   const start=[bridge[0],bridge[1],bridge[2]+.5*n]
   let open=true
   for(let d=-3;d<=marks.at(-1)+11&&open;d+=.12){
     for(const [lateral,height] of tests){
       if(!clear(paths,coords(start,yaw,d,lateral,height))){open=false;break}
     }
   }
   if(open)return start
 }
 return null
}

// Test the actual portal, not a centre-to-centre distance. A fast crossing
// counts between two frames. Merely hovering beside a bell cannot collect it.
function crossing(a,b,gate,r,plane,dx,dy){
 const before=plane(a,gate),after=plane(b,gate)
 if(before*after>=0&&Math.abs(after)>.035)return null
 const t=before*after<0?before/(before-after):1
 const hit=t===1?b:blend(a,b,t)
 const side=(hit[0]-gate[0])*dy-(hit[1]-gate[1])*dx
 return side*side+(hit[2]-gate[2])**2<=r*r+1e-9?hit:null
}

export function createTrail(paths,id='harbour'){
 const route=findRoute(id)
 if(!route)return null
 const lane=lanes[id],{origin,end,marks,side,rise}=lane
 const yaw=angle(origin,end),dx=Math.sin(yaw*rad),dy=Math.cos(yaw*rad)
 const plane=(p,b)=>(p[0]-b[0])*dx+(p[1]-b[1])*dy
 const start=startOn(paths,lane,yaw)
 if(!start)return null
 const bells=marks.map((d,i)=>coords(start,yaw,d,side[i],rise[i]))
 let previous
 const trail={
   start,yaw,bells,route,
   // The player always supplies propulsion. Steering, climbing, changing
   // heading, using a card or releasing W immediately returns full control.
   guide(pilot,input){
     if(id==='harbour'||!this.target||this.missed||!(input.forward>0)||input.side||input.up||
        input.turn||pilot.action||pilot.landing||Math.abs(wrap(pilot.yaw-yaw))>.5)return input
     const b=this.target,p=pilot.p,along=Math.max(.91,-plane(p,b))
     const across=(b[0]-p[0])*dy-(b[1]-p[1])*dx
     const forward=input.forward*lane.pace
     return {...input,forward,side:forward*clamp(across/along,-.95,.95),
       up:forward*clamp(1.68*(b[2]-p[2])/along,-1.1,1.1)}
   },
   recover(){
     if(!this.missed||this.done)return null
     previous=(bells[this.index-1]||start).slice()
     this.missed=false
     this.distance=dist(previous,this.target)
     return previous.slice()
   },
   reset(){
     previous=start.slice()
     this.index=0;this.done=false;this.advanced=0
     this.medium=false;this.radius=radius;this.time=0
     this.target=bells[0];this.distance=dist(start,this.target)
     this.missed=false;this.hits=[]
     return this
   },
   tick(p,dt,medium=false){
     const elapsed=Number.isFinite(dt)&&dt>0?dt:0
     this.time+=elapsed
     this.medium=!!medium
     this.radius=radius*(medium?1.2:1)
     this.advanced=0
     if(!this.done&&valid(p)){
       // A level change or a forced warp must never auto-complete the route.
       let a=dist(previous,p)>Math.max(16,elapsed*35)?p:previous
       while(this.target){
         // Only the remaining segment may touch another gate. In particular
         // a backwards recovery cannot retrospectively collect a later gate.
         a=crossing(a,p,this.target,this.radius,plane,dx,dy)
         if(!a)break
         this.hits.push(this.time)
         this.advanced++
         this.target=bells[++this.index]||null
       }
       previous=p.slice()
       this.done=!this.target
       this.distance=this.target?dist(p,this.target):0
       this.missed=!!this.target&&plane(p,this.target)>.12
     }
     const {index,done,advanced,missed,distance,target}=this
     return {index,done,advanced,missed,distance,target}
   }
 }
 return trail.reset()
}
