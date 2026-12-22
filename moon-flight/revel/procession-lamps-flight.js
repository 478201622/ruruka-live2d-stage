// The two routes pass below three strings of street lanterns and along
// deep, uneven eaves. Surveyed clearances are in metres along the road.
// Each [distance, lateral drift, size] key allows a cylinder up to
// 1.18 * size in radius, starting at z=2.75 and rising 2.04 * size.
// Read the chart for each bearer independently, including during a turn.
import {coords,mix,smooth,PI} from '../sim.js'
import {gate} from './stagecraft.js'

const clearance={
  moth:[
    [0,.48,.85],[3,.15,.75],[5,-.13,.54],[6.14,.025,.127],[6.91,.025,.127],
    [8.56,-.24,.49],[12,-.1,.56],[14,0,.71],[18,.108,.443],[21.45,.076,.398],
    [25,-.339,.795],[27.5,-.1,1],[36,-.08,.98],[41,.19,.785],[45,.19,.769],
    [49,-.152,.474],[58,-.179,.474],[61,0,.838],[66,.13,.792],[69,.284,.798],
    [72,.059,.435],[76,.039,.435],[80,-.026,.435],[82,-.28,.435],[85,-.455,.6],
    [90,-.388,.59],[95,-.049,.725],[97.5,-.05,.548],[99.02,0,.126],[100.04,0,.126],
    [101.8,-.173,.461],[105,-.07,.55],[108,-.095,.536],[113,-.116,.541],
    [117,.142,.773],[120,0,1],[146,0,1],[150,.637,.844],[154,.637,.844],[158,.38,.952],
    [162,0,1],[179,0,.989],[183,-.374,.63],[185,-.339,.61],[189,.492,.977],
    [193,.49,.991],[199,.51,.915]
  ],
  hare:[
    [0,0,1],[5,0,1],[9,.16,.554],[15.23,.145,.531],[18.98,.08,.689],[25,.158,.741],
    [31,.35,.79],[38,.35,.79],[42,.623,.707],[45,.663,.645],[51,.53,.65],[56,.259,.69],
    [61,0,.72],[66,.253,.684],[68,.251,.62],[69.97,.178,.176],[70.9,.178,.176],
    [72.96,.178,.62],[76,.344,.665],[81,.483,.733],[85,.445,.666],[88,.055,.65],
    [92,-.132,.69],[95,-.196,.69],[98,-.384,.68],[100,-.466,.406],[107.7,-.443,.431],
    [110.1,-.455,.594],[113,0,1],[126,0,1],[132.1,.498,.79],[135.3,.29,.934],
    [140,0,1],[145,-.23,.955],[148.77,-.62,.677],[151.7,-.62,.677],[155,0,1],
    [165,.348,.957],[169,.559,.943],[174,.559,.958],[179,0,1],[199,0,1],[204,.478,.907],
    [209,.478,.907],[213,0,1]
  ]
}

export function lampRoom(route,distance){
  const {length,id}=route,keys=clearance[id]
  const d=distance-length*Math.floor(distance/length)
  let i=1
  while(i<keys.length&&d>keys[i][0])i++
  const [t,x,s]=keys[i-1],[u,y,r]=keys[i]||keys[0]
  const f=smooth((d-t)/((u||length)-t))
  return {x:mix(x,y,f),size:mix(s,r,f)}
}

const {sin,cos,min}=Math
export function lampFlight(a){
  const {route,age=99,combo,side=1,stop=0,beat,time}=a
  const live=a.calm?.23:1,moon=route.id==='hare'
  return [2,0,4].map((index,i)=>{
    const m=a.members[index],room=lampRoom(route,m.distance)
    const delay=i===0?0:.16+(side>0?i:3-i)*.19
    const t=age-delay
    const answer=combo?gate(t,0,.44,3.63,4.64):gate(t,0,.36,1.74,2.78)
    const festival=combo?gate(t,.18,1.04,3.27,4.42):0
    const b=PI*(beat+i*.39),phase=2.05*time+i*2.2
    const size=min(room.size,i===0?1:.43+.054*answer+.032*stop)
    const wind=.043*sin(phase)*live+.054*side*answer
    const swell=.825+live*(.052*sin(b*.5)+.038*stop*cos(b))+.052*stop
    const lift=.112*answer*(.73+.27*live*sin(b))
    const p=coords(m.p,m.yaw,0,room.x+wind*size,2.76+size*(swell+lift))
    const greeting=side*answer*(moon?29:27)+stop*26*sin(b*.25)
    const yaw=m.yaw+live*(11*sin(phase*.59)+greeting)+(i===1?-13:i===2?13:0)
    const radius=size*(moon?.88:1.018)
    return {index,p,yaw,radius,size,moon,live,b,phase,stop,answer,festival,side,t}
  })
}

export function lampTargets(a){
  return lampFlight(a).map(({index,p,radius})=>({index,p,radius}))
}
