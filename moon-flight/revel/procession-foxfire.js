// One phrase drives the dip of each paper parasol, the passing flame,
// the spectators and the point sounds. No setTimeout or render-time clocks.
import {angle,mix,smooth,add} from '../sim.js'
import {sampleLane} from './procession-roads.js'
import {gate} from './stagecraft.js'
import {rocketFlight} from './audio/alcove.js'

const {sin,abs,max,min,PI}=Math
const notes=[.48,1.08,1.68],encore=[...notes,2.38],burst=3.04
const solos=[[0,1,2],[1,2,0],[2,1,0],[1,0,2]]
const turns=solos.map(row=>[...row,row[0]])
const keys=[[0,2,3,4],[3,1,0,2],[1,3,2,4]]

function rest(m){
  for(const a of m.members)a.catch=a.dance=a.spin=0
  m.ember=null
  return m
}
export function foxDance(m,reply){
  const auto=m.age>=5.33,t=auto?m.soloBeat*.5:m.age
  const combo=!auto&&m.combo,end=combo?4.68:2.75
  // If a caller released the trio partway through a stop, let them bow
  // and move on instead of joining another automatic toss halfway through.
  if(t<0||t>=end||auto&&m.age-t<5.33)return rest(m)
  const round=Math.abs(Math.floor((m.beat-m.soloBeat+.001)/4))+m.route.idx
  const start=auto?round%3:reply.index
  const row=start===1&&(auto?round:m.route.idx)%2?3:start
  const order=(combo?turns:solos)[row],beats=combo?encore:notes
  const k=gate(t,0,.35,end-.69,end)
  const lead=m.members[start]
  const yaw=auto?lead.yaw:angle(lead.p,reply.ear)
  for(const a of m.members){
    let pressure=0,spin=0
    for(let i=0;i<beats.length;i++)if(order[i]===a.index){
      const dt=t-beats[i]
      pressure=max(pressure,gate(dt,-.086,0,.021,.177))
      spin=max(spin,gate(dt,-.34,-.09,.13,.52))
    }
    a.catch=pressure
    a.spin=spin
    a.dance=k
  }
  m.ember={auto,t,start,order,notes:beats,combo,burst,yaw,k}
  const pegs=m.members.map(a=>add(a.p,[0,0,1.48]))
  const q=fireAt(m,pegs)
  if(q)m.aim=q.p
  return m
}

// The straight line between the first and third umbrella may run through
// a shop wall on a tight turn. Follow the street's arc, carrying the two
// animated peg offsets along with it. At each beat the positions coincide.
export function fireAt(m,tips,calm=false,lag=0){
  const e=m.ember
  if(!e)return null
  const {order,notes:b,combo}=e,t=e.t-lag
  const end=combo?4.37:2.39,k=gate(t,.097,.398,end-.46,end)
  if(!k)return null
  let j=0
  while(j<b.length-1&&t>=b[j+1])j++
  const h=min(j+1,b.length-1)
  const left=order[j],right=order[h]
  const a=m.members[left],z=m.members[right],A=tips[left],B=tips[right]
  const f=h===j?0:smooth((t-b[j]-.043)/(b[h]-b[j]-.047))
  const d=mix(a.distance,z.distance,f),rise=calm?.45:1
  let p=A.slice()
  if(f>0){
    const xy=sampleLane(m.route,d).p
    for(let i=0;i<2;i++)p[i]=xy[i]+mix(A[i]-a.p[i],B[i]-z.p[i],f)
    const apex=.43+.146*abs(right-left)
    p[2]=mix(A[2],B[2],f)+rise*apex*sin(PI*f)
  }
  if(t<b[0])p[2]+=.237*rise*sin(PI*smooth((b[0]-t)/.42))
  if(j===b.length-1){
    const dt=t-b[j]-.055,u=smooth(dt/(combo?.56:.63))
    p[2]+=u*(combo?(calm?.48:.636):.36*rise)
  }
  const pop=combo?gate(t,e.burst-.023,e.burst+.319,3.76,4.365):0
  return {p,d,k,pop,t,holder:f<.5?left:right,yaw:e.yaw}
}

// Play the landing on the fox that caught it, with the same three-colour
// scale used for ordinary stops. The rocket sample contains its own flight.
export function foxMusic(m,dt,play,gain,calm){
  const e=m.ember
  if(!e||!gain||!dt||e.auto&&calm)return
  const cross=at=>e.t>=at&&e.t-dt<at
  const keysHere=keys[m.route.idx%3]
  const first=m.members[e.start],volume=gain*(e.auto?.39:.82)
  for(let i=0;i<e.order.length;i++){
    const a=m.members[e.order[i]]
    if(cross(e.notes[i]))play('firefly',keysHere[i],a,volume)
    if(!e.auto&&cross(e.notes[i]+.046))play('starlit',keysHere[i]+1,a,volume*.62)
  }
  if(e.combo){
    if(cross(e.burst-rocketFlight))play('pocketRocket',first.variant,first,volume*(calm?.34:.61))
    if(cross(e.burst+.008))play('bell',4,first,volume*.87)
    if(!calm&&cross(e.burst+.29))play('starlit',7,first,volume*.55)
  }
}
