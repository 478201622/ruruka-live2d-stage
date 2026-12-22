// Local X points right, Y along the street, Z up. Feet use road distance,
// upper bodies use the score. The two clocks can part during a street solo.
import {add,sub,unit,blend,clamp,mix,smooth,coords,PI} from '../sim.js'
import {axis,cross,frame,at,joint} from './choreo.js'
import {gate,tau} from './stagecraft.js'

const {sin,cos,abs,floor,min,max}=Math
const sides=[-1,1]
const cycle=(v,len=1)=>v-len*floor(v/len)
const nearest=(v,period)=>abs(cycle(v+.5*period,period)-.5*period)
const along=(o,x,y,z)=>add(axis(o.x,o.y,x,y),o.z,z)

function step(a,q,s,city){
  // A stance covers exactly half the stride. While a shoe is down, the
  // advance of the route and the offset from the hip cancel in world space.
  const phase=cycle(q.phase+(s>0?.5:0))
  const lift=phase<=.5?0:sin(tau*(phase-.5))**2
  const lead=phase<=.5?.25-phase:-.25+.5*smooth(2*phase-1)
  const x=s*(.087+.065*q.stop+.017*q.walk*lift)
  const y=q.walk*1.18*lead+.038*s*q.stop
  const skip=q.role==='fan'||q.role==='pearl'?.024:q.role==='drum'?.013:0
  const rise=q.walk*lift*(.093+skip+.025*q.answer)*(.65+.35*q.live)
  // Lift the heel at departure, show the sole briefly on the way down.
  // Both the angle and its derivative vanish at either end of the swing.
  const pitch=rise*3.72*cos(tau*phase)
  let ground=0
  if(city?.height){
    const pos=coords(a.p,a.yaw,y,x)
    const h=city.height(pos[0],pos[1])-a.p[2]
    if(abs(h)<.28)ground=clamp(h,-.135,.135)
  }
  return {s,rise,pitch,floor:ground,ankle:[x,y,.078+rise+ground]}
}

function bachi(p,s){
  // Left and right on alternate integers, both on every fourth. The reply
  // adds a rebound on the other hand's offbeat without moving the drumskin.
  const {b,body,prop,answer,combo,live,stop}=p
  const turn=(s+1)/2
  const dt=min(nearest(b-turn,2),nearest(b,4))
  const extra=nearest(b-(1.5-turn),2)
  const swing=min(smooth(dt/.51),1-combo*(1-smooth(extra/.34)))
  const h=swing*min(1,(.61+.09*sin(PI*b*.5)+.147*stop+.23*answer)*live)
  const hit=add(prop.center,body.x,.076*s)
  const angle=.757, toward=-.417*s
  const down=along(body,cos(angle)*sin(toward),cos(angle)*cos(toward),-sin(angle))
  const grip=add(add(hit,down,-.259),along(body,s*.146,-.068,.325),h)
  const elevation=-angle+h*1.89, yaw=toward-h*.354*s
  const dir=along(body,cos(elevation)*sin(yaw),cos(elevation)*cos(yaw),sin(elevation))
  const tip=add(grip,dir,.259)
  return {grip,tool:{dir,tip,hit,h}}
}

function clash(p,s){
  const {b,body,B,live,stop,answer,combo}=p
  const open=mix(.5+.5*cos(PI*b),sin(PI*b)**2,max(stop,combo))
  const spread=open*(.64+.36*live)
  const a=spread*(.62+.25*answer)
  const dir=along(body,s*cos(a),-sin(a),0)
  const center=B(s*(.001+.214*spread),.414-.148*spread,
    1.207+.114*spread+.156*answer+.046*stop+.039*live*sin(PI*b))
  const grip=add(center,dir,.102)
  return {grip,tool:{center,dir,open,up:body.z,edge:unit(cross(body.z,dir))}}
}

function flute(p){
  const {head,b,live,stop}=p
  const breath=gate(cycle(b,8),7.09,7.32,7.59,7.87)*live
  const mouth=at(head,0,.145+.022*breath,-.068-.072*breath)
  const yaw=.259+.133*breath+.053*stop,fall=.114+.159*breath+.094*live*sin(PI*b/4)
  const dir=along(head,cos(yaw)*cos(fall),sin(yaw)*cos(fall),-sin(fall))
  const front=unit(cross(head.z,dir)),up=cross(dir,front)
  return {mouth,dir,front,up,breath}
}

function fingering(p,s){
  const {b,prop,live}=p
  const {mouth,dir,front,up}=prop
  const center=add(mouth,dir,s<0?.122:.31)
  const grip=add(add(center,front,s*.028),up,-.024)
  const lifts=[0,1,2].map(j=>live*.021*smooth(.42+.94*sin(b*PI*(j===2?2:1)+j*2.19+s)))
  return {grip,tool:{center,dir,lifts}}
}

function fans(p,s,shoulder){
  const {b,t,answer,side,live,combo,body,stop}=p
  const wave=b*PI/4+s*1.12
  const high=.52+.46*sin(wave)
  const tilt=(-.47+.34*live+.89*live*sin(wave)+.36*stop+.54*answer+.21*combo*s*side)
  const reach=.514+.036*live*sin(wave*2)
  const swing=.568+.13*live*sin(PI*b*.5)
  const arm=along(body,s*cos(tilt)*cos(swing),sin(swing)*cos(tilt),sin(tilt))
  const grip=add(shoulder,arm,reach)
  const a=tilt+.38+live*.216*sin(t*2.5+s)+.142*high
  const horizontal=axis(body.x,body.y,s*cos(.24),sin(.24))
  const dir=axis(horizontal,body.z,cos(a),sin(a))
  const up=axis(horizontal,body.z,-sin(a),cos(a))
  const twist=live*(.28*sin(wave*2.15)+.47*combo*sin(PI*b))
  const edge=axis(up,cross(dir,up),cos(twist),sin(twist))
  const open=mix(.266,1,smooth(.57+.58*cos(wave-.4)+answer*.55))
  return {grip,tool:{dir,edge,open}}
}

function standard(p){
  const {b,role,B,body,live,side,answer,combo,stop,index}=p
  const ball=role==='pearl'
  const hand=ball?1:index%2?-1:1
  const swing=sin(b*PI/2)*live
  const raise=live*(.035*cos(PI*b)+.086*stop+.156*answer+.038*combo)
  const center=B(hand*(ball?.094:.14),.321,1.242+raise)
  const tilt=ball?.147+swing*(.35+.169*stop)+.18*answer*side:
    hand*.174+.053*swing+.108*answer*side
  const pitch=ball?.132+.097*live*sin(PI*b):.035+.046*swing
  const dir=along(body,sin(tilt)*cos(pitch),sin(pitch),cos(tilt)*cos(pitch))
  const edge=unit(cross(body.y,dir)),front=cross(dir,edge)
  return {hand,center,dir,edge,front,tip:add(center,dir,ball?.937:1.125)}
}

function sleeve(p,s){
  const {B,role,prop,body}=p
  const shoulder=B(s*.179,0,1.31)
  let hand
  if(role==='drum')hand=bachi(p,s)
  else if(role==='flute')hand=fingering(p,s)
  else if(role==='cymbal')hand=clash(p,s)
  else if(role==='fan')hand=fans(p,s,shoulder)
  else hand={grip:add(prop.center,prop.dir,s*prop.hand*.203),tool:{dir:prop.dir}}
  const pole=along(body,s*(role==='flute'?1.17:.84),-.664,-1.38)
  const elbow=joint(shoulder,hand.grip,pole,.298,.321)
  return {s,shoulder,elbow,...hand}
}

export function marcherPose(a,city){
  const {time:t,beat:b,role,side,stop,index}=a
  const live=a.calm?.38:1
  // The second tap lands in an existing salute. Keep the arm aloft
  // as the new subdivision enters instead of snapping back to neutral.
  const answer=a.combo?gate(a.age,-.29,.02,2.72,4.63):gate(a.age,0,.24,1.33,2.81)
  const combo=a.combo?answer*smooth(a.age/.17):0
  const phase=cycle(a.distance/1.18+index*.333)
  const walk=smooth(a.speed/.78)
  const p={t,b,role,side,stop,index,live,answer,combo,phase,walk}
  const feet=sides.map(s=>step(a,p,s,city))
  const road=(feet[0].floor+feet[1].floor)/2
  const gait=sin(phase*tau)*walk,beatPulse=sin(PI*b)**2
  const sway=.025*gait+.033*stop*sin(b*PI/2)*live
  const bob=road-.021*walk*(1-gait*gait)+live*(.006*sin(t*2+index)+
    (.018+.012*answer)*beatPulse-(.024+.013*combo)*stop)
  const spin=(role==='fan'?.33:.122)*sin(PI*b/4+.55*index)
  const yaw=live*(.091*gait+spin*stop-.296*side*answer)
  const pitch=live*(-.044*(1-beatPulse)-.036*stop+.078*answer)
  const body=frame([sway,0,.85+bob],yaw,pitch,.028*live*gait)
  const B=(x,y,z)=>at(body,x,y,z-.85)
  for(const foot of feet){
    const {s,ankle}=foot
    foot.hip=B(.095*s,0,.85)
    foot.knee=joint(foot.hip,ankle,[.147*s,1,.01],.404,.417)
  }
  const look=live*(.15*sin(1.33*t+index)+.092*stop*sin(b*PI/4)-.301*side*answer)
  const nod=live*(.045*sin(PI*b-.8)+.12*answer+.043*combo*sin(tau*b))
  const head=frame(B(0,.008,1.548+.005*(index%4)),yaw+look,pitch+nod,.044*live*sin(t*1.7+index))
  Object.assign(p,{feet,body,B,head,gait,beatPulse,lip:at(head,0,.13,-.068)})
  if(role==='drum'){
    const k=.336
    p.prop={center:B(0,.427,1.077),radius:.222,dir:axis(body.y,body.z,sin(k),cos(k)),
      edge:body.x,front:axis(body.y,body.z,cos(k),-sin(k))}
  }else if(role==='flute')p.prop=flute(p)
  else if(role==='lantern'||role==='pearl')p.prop=standard(p)
  p.arms=sides.map(s=>sleeve(p,s))
  return p
}
