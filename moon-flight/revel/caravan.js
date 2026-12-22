import {coords,dist,smooth} from '../sim.js'
import {cruiseSettings,caravanPose,companions} from './caravan-route.js'
import {drawKoi} from './koi.js'
import {drawWishLamps} from './wish-lamps.js'
import {drawShell} from './hanabi.js'
import {caravanBursts} from './score.js'
import {space,rod,vase,inView,gold,milk,sea,sakura,tau} from './stagecraft.js'

const {sin,cos}=Math
const lacquer=[.412,.024,.043],ink=[.074,.038,.075],brass=[1.71,.62,.158]

// A lantern stand gives the airborne show a physical address on the quay.
// The miniature turns inside two hoops and shares the big lantern's pose.
function dock(g,s,c,near){
  const at=space(s),t=c.time*(c.calm?.24:1),o=at(0,0,1.39)
  vase(g,s.p,[[.004,.562,ink],[.046,.594,ink],[.112,.55,brass],[.146,.53,lacquer],
    [.176,.523,gold],[.438,.419,lacquer],[.476,.433,brass],[.54,.438,ink],[.575,.416,gold],[.596,.366,lacquer]],12)
  for(const i of [-1,1]){
    const u=at.dir(.803,.154*i,0)
    g.ring(o,u,[0,0,.837],.016,brass,1,42)
    rod(g,at(.334*i,0,.483),at(.516*i,-.07,.76),.032,.021,brass)
    g.lantern(at(.727*i,0,1.12),.09,i===1?sakura:sea,.31*t)
    for(let j=0;j<3;j++)g.line(at(.728*i+.022*j,0,1.03),at(.731*i+.022*j,.021*sin(t),.868-.1*sin(1.2*j)),.005,gold)
  }
  if(near)for(let j=0;j<12;j++){
    const a=j*tau/12,d=.50
    const u=at(cos(a)*d,sin(a)*d,.22)
    rod(g,u,at(cos(a)*.43,sin(a)*.43,.452),.012,.011,brass,6)
  }
  g.flush(0)
  drawKoi(g,{p:at(.06*sin(t),0,1.38+.062*sin(t*1.17)),yaw:s.yaw+81+24*sin(t*.79),
    pitch:7*cos(t*1.17),roll:0,variant:0,scale:.061,time:t,beat:c.beat,calm:c.calm,tier:near?1:0,flash:0})
  for(const side of [-1,1])g.glow(at(.727*side,0,1.12),.397,gold,.57)
  for(let j=0;j<12;j++){
    const a=t*.23+j*tau/12
    g.glow(at(.803*cos(a),-.03,.837*sin(a)+1.39),.078,milk,.87)
  }
  g.glow(o,.69,gold,.166)
  g.flush(2)
}

// Determine the launch site from the future point of the parade. A burst
// then stays over that roof, including when seen from a stationary street.
export function processionShell(beat,index,calm){
  const onView=beat+.88
  const fish=caravanPose({beat:onView,playing:true,time:onView*.75,calm})
  const direction=fish.yaw+cruiseSettings('track',{playing:true,beat:onView},calm).yaw
  const side=index%2===0?-1:1
  const origin=coords(fish.p,direction,19+index*1.91,side*(18+index*.83),-10)
  return {p:origin,yaw:direction,z:17.23+index*.86,r:8.09+.83*index,butterfly:index===3}
}
function skyline(g,c,low){
  if(!c.playing||c.beat<38.6)return
  // These charges are twice the size of the bay's hand-fired rockets
  // and sit three times as far back. Keep their filaments readable.
  const large={view:g.view,disk:g.disk,tri:g.tri,flush:g.flush,
    line:(a,b,w,color,k)=>g.line(a,b,w*2.46,color,k),
    glow:(o,r,color,k)=>g.glow(o,r*(r>2?1:2.37),color,k)}
  for(const [j,beat] of caravanBursts.entries()){
    const age=.94+(c.beat-beat)*.75
    if(age<0||age>4.12)continue
    const shell=processionShell(beat,j,c.calm)
    const fade=(1-smooth((c.beat-47.4)/.6))*(c.calm?.31:.965)
    drawShell(large,shell,{age,seed:[8,10,12,14][j]},low,fade)
  }
}
export function drawCaravan(g,s,c,frame){
  const v=g.view
  if(frame.walk&&dist(v.eye,s.p)<33&&inView(v,s.p,2.2,1.28))dock(g,s,c,!c.light&&dist(v.eye,s.p)<8)
  const pose=frame.fish||caravanPose(c)
  const range=dist(v.eye,pose.p)
  if(!c.focus&&(range>233||!inView(v,pose.p,46)))return
  const ambient=!!frame.walk
  if(ambient&&!v.mirror)frame.passing=pose
  const far=!!v.mirror||ambient&&range>69
  const light=far||frame.light||ambient&&range>36
  const tier=far?0:light?1:2
  drawKoi(g,{...pose,tier})
  if(!far||range<123)for(const fish of companions(pose))drawKoi(g,{...fish,tier:Math.max(0,tier-1)})
  drawWishLamps(g,pose,{...c,far,light})
  skyline(g,c,light||c.calm)
}
