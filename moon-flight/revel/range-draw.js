import {clamp,dist,smooth} from '../sim.js'
import {space,star,inView,gold,milk,ice,sea,Z} from './stagecraft.js'
import {slab} from './pond-stall.js'
import {rangePrize} from './range-prizes.js'
import {booth} from './range-booth.js'

const {sin,cos,PI}=Math
const ink=[.017,.009,.033],bronze=[.611,.169,.039],copper=[1.101,.412,.068]
const rose=[1.902,.169,.323],aqua=[.078,1.604,2.878],lemon=[3.6,2.25,.482]

// Sideways movement is supplied by gameplay. Rock around the lower hinge
// after a hit. A fallen piece tips into the tray and disappears behind it.
export function rangePose(q,hit,calm=false){
  const reveal=q.slot===6?clamp(q.reveal??1,0,1):1
  const u=hit?.age??1
  const down=q.down||hit?.down
  const fall=down?smooth((u-.036)/.325):0
  const visible=down?1-smooth((u-.185)/.201):smooth(reveal/.186)
  const wobble=down?0:sin(u*33)*Math.exp(-6.8*u)*(hit?(calm?.113:.447):0)
  const tilt=PI*.5*Math.max(1-reveal,fall)+wobble
  const ct=cos(tilt),st=sin(tilt)
  const size=q.r*visible
  const z=q.z-.238
  return {size,tilt,map:([x,d,h])=>{
    const up=.238*visible+size*h
    return [q.x+x*size,up*st+d*size*ct,z+up*ct-d*size*st+.032*st]
  }}
}

function pedestal(g,at,q,active){
  const x=q.x,h=q.z-.259
  const foot=(r,d,z)=>at(x+r,d,z)
  slab(g,foot,.15,.111,h,.035,bronze,copper)
  // The shorter blue half mask sits on a taller, narrow post.
  if(!q.down)slab(g,foot,q.slot===7?.028:.047,.039,h+.031,q.slot===7?.131:.06,bronze,copper)
  // Small lenses show remaining hits on the moving carriage. Once won,
  // a flat check mark on the carriage replaces the target and its lenses.
  if(!active)return
  const front=(r,d,z)=>foot(r,d-.225,z)
  slab(g,front,.126,.021,h-.084,.092,ink,bronze)
  const tab=(u,v)=>front(u,-.033,h+v)
  if(q.down){
    g.line(tab(-.046,-.031),tab(-.017,-.06),.009,sea)
    g.line(tab(-.017,-.06),tab(.049,-.012),.009,sea)
    return
  }
  for(let i=0;i<q.maxHp;i++){
    const p=tab(.069*(i-(q.maxHp-1)*.5),-.037)
    star(g,p,.029,i<q.hp?lemon:bronze,1,0,.636,4,[at.dir(1),Z])
  }
}

function focus(g,at,q,t){
  const r=q.r+.039
  const p=a=>at(q.x+r*cos(a),-.225,q.z+r*sin(a))
  for(let j=0;j<4;j++){
    const a=PI*.25+j*PI*.5+.042*sin(3.1*t)
    for(let k=-2;k<2;k++)g.line(p(a+k*.147),p(a+(k+1)*.147),.008,gold,.941)
    g.glow(p(a),.082,lemon,.71)
  }
}

function burst(g,at,hit,low){
  const {age,x,z,down}=hit,water=hit.tool==='water'
  const energy=down?1:hit.hit?.822:.535
  const p=(u,d,h)=>at(x+u,-.184+d,z+h)
  const radius=(.096+.368*smooth(age/.31))*energy
  if(age<.335){
    const k=1-smooth(age/.335)
    g.ring(p(0,-.012,0),at.dir(radius),[0,0,radius],.016*k,water?sea:lemon,k,low?12:23)
    g.glow(p(0,-.05,0),.396*energy,water?ice:gold,k*.77)
  }
  // Short ballistic droplets or tumbling four-point stars, with a different
  // launch direction for every slot. A miss produces a small ring and flecks.
  const n=hit.hit?low?9:19:6
  for(let j=0;j<n;j++){
    const a=2.4*j+hit.slot*1.053
    const speed=energy*(.61+.94*(.5+.5*sin(j*14.62)))
    const u=age-.017*(j%5)
    const k=1-smooth((u-.132)/(.367+.078*(j%4)))
    if(u<0||k<=0)continue
    const path=t=>p(t*speed*cos(a),-(.073+.267*(j%3))*t,t*(.479+speed*sin(a))-1.842*t*t)
    const end=path(u),size=(.018+.011*(j%3))*k*energy
    if(water){
      g.line(path(Math.max(0,u-.065)),end,size*.554,j%3?aqua:milk,k)
      if(j%3===0)g.glow(end,.094,ice,k*.617)
      else g.ring(end,g.view.R.map(x=>x*size),g.view.U.map(x=>x*size),.005,ice,k,7)
    }else{
      star(g,end,size*1.842,j%3?lemon:rose,k,4.2*u+a,.356,j%2?4:5)
      g.glow(end,.144,gold,k*.47)
    }
  }
}

export function drawRange(g,frame,t){
  const {site,sparks,targets,active,focus:slot}=frame.range
  const v=g.view,d=dist(site.aim,v.eye)
  if(d>(v.mirror?16:32)||!inView(v,site.aim,2.83))return
  const at=space({p:site.origin,yaw:site.yaw})
  const low=v.mirror||d>9||frame.light&&!active
  const time=frame.calm?t*.328:t
  booth(g,at,time,low)
  for(const q of targets){
    const hit=sparks.findLast(e=>e.hit&&e.slot===q.slot)
    const pose=rangePose(q,hit,frame.calm)
    pedestal(g,at,q,active&&!v.mirror)
    if(pose.size>.002)rangePrize(g,q.slot,p=>at(...pose.map(p)),pose.size,low)
  }
  g.flush(0)
  if(v.mirror)return
  const hovered=active&&targets.find(q=>q.visible&&!q.down&&q.slot===slot)
  if(hovered)focus(g,at,hovered,time)
  for(const hit of sparks)burst(g,at,hit,low||frame.calm)
  g.flush(2)
}
