// The lantern is suspended from a gilt harness. Short draped cords carry
// linked knots and weighted, individually cut silk threads below the belly.
import {add,unit} from '../sim.js'
import {times} from '../ornaments.js'
import {tau,sides} from './koi-frame.js'
import {brass,lemon,cream,move,plane,gem,lathe,cord} from './koi-craft.js'
const {sin,cos,PI}=Math
function hanging(s,e,d,angle,size){
  const origin=s.surface(d,e*angle,.096)
  const {r,f,u}=s.frame(d)
  const x=unit(add(f,r,.614*e))
  const wind=s.phase*1.618+.724*d+e*.407
  const drift=s.move*sin(wind)
  const {foil,mid,dye,trim,light}=s.coat
  const axis=(p,v,w)=>add(add(p,f,v*s.scale),r,w*s.scale)
  const position=t=>{
    const a=t*t
    const length=size*(1.893-.123*drift)
    return axis(move(s,origin,u,-length*t),
      -size*(.313*t+(.575+.176*drift)*a),e*size*(.294*t+.207*s.move*a*sin(wind-t)))
  }
  const point=(t,v,w)=>axis(position(t),size*v,size*w)
  if(!s.mid){
    s.line(origin,position(.452),.047*size,foil)
    gem(s,position(.429),.152*size,lemon,4)
    s.line(position(.478),position(1),.114*size,dye)
    return
  }
  const row=(t,radius,color)=>{
    const k=size*radius
    return [plane(s,position(t),times(f,k),times(r,k)),color]
  }
  s.line(origin,position(.371),.026*size,brass)
  if(s.full){
    gem(s,origin,.142*size,foil,8)
    // Four lobes of one continuous braided tie; the strand passes in front
    // and behind the centre at alternate crossings.
    const knot=t=>{
      const a=tau*t
      const radius=size*(.163+.096*cos(4*a))
      const o=move(s,position(.199),r,.036*sin(4*a))
      return move(s,move(s,o,x,radius*cos(a)),u,radius*sin(a))
    }
    cord(s,knot,.032*size,t=>t<.25||t>.75?foil:lemon,34,4)
    gem(s,position(.203),.095*size,trim,7)
  }else gem(s,position(.2),.158*size,foil,5)
  const rows=s.full?[row(.296,.109,brass),row(.333,.158,foil),
    row(.352,.165,trim),row(.39,.192,i=>i%3?light:foil),
    row(.46,.178,mid),row(.482,.161,lemon),row(.508,.117,brass)]:
    [row(.287,.092,foil),row(.352,.168,light),row(.467,.181,foil),row(.525,.127,brass)]
  lathe(s,rows,s.full?12:6)
  s.halo(move(s,position(.394),r,.162*e*size),.67*size,lemon,.337+.411*s.flash)
  const count=s.full?13:6,steps=s.full?7:3
  const thread=(i,t)=>{
    const a=i*tau/count
    const h=.502+t*(.426+.068*sin(a*3.71))
    const width=.111+.067*t+.047*t*t
    const twist=a+.566*t+.142*s.move*t*sin(wind*1.541)
    const wave=s.move*t*t*.104*sin(wind-3.166*t)
    return point(h,cos(twist)*width+wave,sin(twist)*width+wave*.746)
  }
  for(let i=0;i<count;i++){
    const tint=i%5===0?foil:i%2?mid:dye
    let a=thread(i,0),b=thread(i+1,0)
    for(let j=1;j<=steps;j++){
      const t=j/steps,c=thread(i,t),p=thread(i+1,t)
      const color=j===1?brass:tint
      s.quad(a,b,p,c,times(color,.761+.249*sin(i*tau/count+1.31)))
      if(s.full&&i%3===1)s.line(a,c,size*.011,cream)
      a=c;b=p
    }
  }
}
function string(s,e,start,end){
  const n=s.full?21:9
  const at=t=>{
    const d=start+(end-start)*t
    const h=sin(PI*t)
    const angle=e*(2.527+.061*h+.026*s.move*h*sin(s.phase+d))
    const o=s.surface(d,angle,.081)
    return move(s,o,s.frame(d).u,-h*(.486+.092*s.move*sin(s.phase+e+t)))
  }
  cord(s,at,.029,s.coat.foil,n,s.full?4:1)
  if(s.full)for(let j=1;j<6;j++){
    gem(s,at(j/6),j===3?.108:.068,j%2?lemon:s.coat.trim,6)
  }
}
export function knots(s){
  for(const e of sides){
    hanging(s,e,3.132,2.527,.917)
    hanging(s,e,-4.338,2.527,.774)
    if(!s.mid)continue
    string(s,e,3.132,-.785)
    string(s,e,-.785,-4.338)
    gem(s,s.surface(-.785,e*2.527,.102),.147,s.coat.foil,s.full?8:5)
  }
}
