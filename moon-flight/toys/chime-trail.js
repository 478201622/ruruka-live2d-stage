// 出港小调 · from the Taiko Bridge ridge, past the west eave of the sea torii.
// Positions are in the same metre-based, Z-up frame as FreeFlight.p.
import {angle,blend,clear,coords,dist,rad} from '../sim.js'

const bridge=[46.3,29.82,12.2]
const yaw=angle(bridge,[-11.5,-68.1,bridge[2]])
const dx=Math.sin(yaw*rad),dy=Math.cos(yaw*rad)
const radius=1.5
const marks=[10,23,36,49,62,75,88,101]
const side=[0,.36,.58,-.28,-.55,.12,.49,0]
const rise=[0,.14,-.26,.28,.08,-.3,.19,0]
const plane=(p,b)=>(p[0]-b[0])*dx+(p[1]-b[1])*dy
const valid=p=>p?.length===3&&p.every(Number.isFinite)

// Test the entire flight, including the approach and braking zone. The real
// map uses the first elevation. Keep clearance if a new roof is added later.
function startOn(paths){
 if(!paths?.solid)return bridge.slice()
 for(let n=0;n<=14;n++){
   const start=[bridge[0],bridge[1],bridge[2]+.5*n]
   let open=true
   for(let d=-3;d<=112&&open;d+=.12){
     for(const [lateral,height] of [[0,0],[0,-1.8],[-1.8,0],[1.8,0]]){
       if(!clear(paths,coords(start,yaw,d,lateral,height))){open=false;break}
     }
   }
   if(open)return start
 }
 return null
}

// Test the actual portal, not a centre-to-centre distance. A fast crossing
// counts between two frames. Merely hovering beside a bell cannot collect it.
function crossing(a,b,gate,r){
 const before=plane(a,gate),after=plane(b,gate)
 if(before*after>=0&&Math.abs(after)>.035)return null
 const t=before*after<0?before/(before-after):1
 const hit=t===1?b:blend(a,b,t)
 const side=(hit[0]-gate[0])*dy-(hit[1]-gate[1])*dx
 return side*side+(hit[2]-gate[2])**2<=r*r+1e-9?hit:null
}

export function createTrail(paths){
 const start=startOn(paths)
 if(!start)return null
 const bells=marks.map((d,i)=>coords(start,yaw,d,side[i],rise[i]))
 let previous
 const trail={
   start,yaw,bells,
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
         a=crossing(a,p,this.target,this.radius)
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
