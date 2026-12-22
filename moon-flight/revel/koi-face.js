// Rounded gold sockets, lacquered pupils, a rose-coloured bellows mouth,
// hinged cheek covers and the two pairs of barbels of a carp.
import {unit,add,blend} from '../sim.js'
import {cross,times} from '../ornaments.js'
import {sides,tau} from './koi-frame.js'
import {capEdge} from './koi-brocade.js'
import {ink,onyx,brown,brass,gold,honey,lemon,cream,snow,paper,
  move,plane,patch,lathe,gem,cord,cubic,flower} from './koi-craft.js'
const {sin,cos,PI}=Math
const cherry=[1.226,.035,.042],rouge=[2.216,.286,.227]
function eye(s,e){
  const d=5.537,f=s.frame(d)
  // Both eyes look a little forwards. Their double domes read from above,
  // below and in profile, with no dependence on the camera orientation.
  const n=unit(add(add(times(f.r,.76*e),f.f,.683),f.u,.177))
  const x=unit(cross(n,f.u)),z=cross(x,n)
  const origin=s.surface(d,1.328*e,.113)
  const at=(a,b,h)=>add(add(move(s,origin,x,a),z,b*s.scale),n,h*s.scale)
  const yaw=.052*sin(s.phase*.612)-.071*e
  const y=.029*cos(s.phase*.74)+.039*s.flash
  const row=(h,r,c,k=0,ratio=1)=>[plane(s,at(k*yaw,k*y,h),times(x,r),times(z,r*ratio)),c]
  if(!s.mid){
    lathe(s,[row(-.27,.794,s.coat.mid),row(.102,.739,gold),row(.142,.591,snow),
      row(.166,.489,ink,1),row(.253,.429,onyx,1)],8)
    gem(s,at(-.114,.146,.294),.114,snow,4)
    return
  }
  const rows=[row(-.289,.794,s.coat.mid),row(-.091,.824,brass),
    row(.041,.814,s.coat.foil),row(.111,.742,s.coat.trim)]
  if(s.full)rows.push(row(.127,.702,lemon),row(.139,.657,ink))
  // The upper lid is part of the socket, not a strip above the eye.
  if(s.full)rows.push(row(.147,.636,(i,n)=>i<n/2?ink:s.coat.pearl))
  rows.push(row(.178,.589,s.coat.pearl),row(.247,.478,brown,.845))
  if(s.full)rows.push(row(.256,.43,brass,.913),row(.26,.401,ink,1))
  rows.push(row(.271,.387,onyx,1),row(.328,.303,onyx,1))
  if(s.full)rows.push(row(.353,.166,onyx,1))
  lathe(s,rows,s.full?29:15)
  const gleam=(a,b,r,h,color)=>patch(s,plane(s,at(a+yaw,b+y,h),times(x,r),times(z,r)),color,s.full?16:8)
  gleam(-.118,.138,.112,.361,snow)
  gleam(.114,-.132,.052,.36,cream)
  if(!s.full)return
  gleam(.039,.221,.033,.35,lemon)
  s.halo(at(-.118+yaw,.138+y,.368),.46,cream,.094+.288*s.flash)
  const arc=(angle,r,h)=>at(r*cos(angle),r*sin(angle),h)
  for(let j=0;j<18;j++){
    const a=tau*j/18
    gem(s,arc(a,.768,.098),.031,j%2?cream:lemon,4)
  }
}
function cheeks(s,e){
  const {dye,mid,light,pearl,foil,trim}=s.coat
  const pulse=s.move*cos(s.phase*1.233)
  const edge=(u,v,h=0)=>{
    const a=.423+2.103*u
    const d=3.954-.934*sin(PI*u)**.936
    return s.surface(d+v,e*a,.074+h+.027*pulse*sin(PI*u))
  }
  const n=s.full?27:s.mid?13:6
  for(let i=0;i<n;i++){
    const a=i/n,b=(i+1)/n
    const strip=(w,l,col,k=.065)=>s.quad(edge(a,w,k),edge(b,w,k),edge(b,l,k),edge(a,l,k),col)
    strip(-.061,.054,foil)
    if(s.mid)s.quad(edge(a,-.079,-.078),edge(b,-.079,-.078),edge(b,-.061,.065),edge(a,-.061,.065),brass)
    if(!s.mid)continue
    strip(.054,.171,mid)
    strip(.17,.247,dye)
    if(!s.full)continue
    strip(.248,.287,brass)
    strip(.289,.347,pearl)
    if(i%2===0)s.tri(edge(a,.04,.079),edge((a+b)*.5,.152,.086),edge(b,.04,.079),lemon)
  }
  if(!s.mid)return
  const patchAt=(x,z,h=.098)=>s.surface(4.204+x,e*(1.793-z*.48),h)
  medallion(s,patchAt,.601,.371,light,dye)
  flower(s,(u,v)=>patchAt(u,v,.133),.307,pearl,foil,-.328)
  const curl=(u,v=0,h=0)=>{
    const a=u*PI*1.918+2.971
    const r=.613-.511*u+v*(.114-.059*u)
    return s.surface(4.262+r*cos(a),e*(1.267-.437*r*sin(a)),.114+h)
  }
  if(!s.full){
    for(let i=0;i<9;i++)s.line(curl(i/9),curl((i+1)/9),.068,mid)
    return
  }
  for(let j=0;j<31;j++){
    const a=j/31,b=(j+1)/31
    const stripe=(l,r,tint)=>s.quad(curl(a,l),curl(a,r),curl(b,r),curl(b,l),tint)
    stripe(-1,.17,mid)
    stripe(.17,.52,foil)
    stripe(.52,1,dye)
  }
  const brow=(u,v)=>{
    const d=6.421-2.036*u
    return s.surface(d,e*(.713*capEdge(d)-.152*sin(PI*u)+v*sin(PI*u)**.661),.095)
  }
  for(let j=0;j<15;j++){
    const a=j/15,b=(j+1)/15
    s.quad(brow(a,0),brow(a,-.131),brow(b,-.131),brow(b,0),trim)
    s.quad(brow(a,0),brow(a,.093),brow(b,.093),brow(b,0),foil)
  }
  for(let k=0;k<4;k++){
    const d=4.813+k*.287
    patch(s,(u,v)=>s.surface(d+.087*u,e*(1.867+.119*sin(k*1.279)+.048*v),.053),rouge,8)
  }
}

function lips(s){
  const z=-.401+.036*s.move*sin(s.phase*1.1)
  const lift=.164+.075*sin(s.phase)*s.move+.089*s.flash
  const p=(t,f=1,dy=0)=>{
    const a=t*tau,x=.886*f*cos(a)
    const y=7.743-.515*x*x+.051*f*sin(a)+dy
    return s.at(y,x,z+.226*x*x+lift*f*sin(a))
  }
  const n=s.full?48:s.mid?24:14
  const face=(u,f)=>blend(p(u,1,.008),p(1-u,1,.008),f)
  for(let j=0;j<n/2;j++){
    const a=j/n,b=(j+1)/n
    const strip=(lo,hi,tint)=>s.quad(face(a,lo),face(b,lo),face(b,hi),face(a,hi),tint)
    if(s.full){
      strip(0,.267,brown)
      strip(.267,.817,ink)
      strip(.817,1,rouge)
    }else strip(0,1,ink)
  }
  if(s.mid){
    const rows=[]
    for(let j=0;j<=n;j++){
      const t=j/n,a=tau*t
      const f=s.frame(7.743-.515*(.886*cos(a))**2)
      const r=.092+.022*sin(PI*t)**2
      const outward=unit(add(times(f.r,lift*cos(a)),f.u,.886*sin(a)))
      rows.push([plane(s,p(t),times(outward,r),times(f.f,r)),t<.5?cherry:rouge])
    }
    lathe(s,rows,s.full?8:4,false)
  }else cord(s,p,.11,t=>t<.5?cherry:rouge,n,1)
  if(s.mid){
    const glint=u=>p(.581+u*.326,.939,.118)
    cord(s,glint,u=>.009+.019*sin(PI*u),cream,s.full?17:9,1)
    for(const e of sides){
      const point=(u,v,r)=>s.surface(7.124+.126*v,e*(.567+.141*u),r)
      patch(s,(x,y)=>point(x,y,.073),brass,s.full?12:7)
      patch(s,(x,y)=>point(.62*x,.65*y,.101),s.coat.mid,s.full?11:6)
    }
  }
}
function barbels(s,e){
  const wave=s.move*sin(s.phase*1.142+e*.359)
  const start=s.at(7.258,e*.91,-.316)
  const point=(d,x,z)=>s.at(d,e*x,z)
  const a=point(7.388,1.53,-.431),b=point(6.737,1.862,-1.616+.182*wave)
  const c=point(5.799,2.566,-1.547+.281*wave)
  const d=point(4.513,3.286,-1.417+.267*wave)
  const f=point(5.113,3.169,-.516+.173*wave)
  const tip=point(5.789,2.918,-.916+.322*wave)
  const path=u=>u<.604?cubic(start,a,b,c,u/.604):cubic(c,d,f,tip,(u-.604)/.396)
  const n=s.full?27:s.mid?14:7
  cord(s,path,t=>.079-.054*t,t=>t<.216?brass:s.coat.foil,n,s.full?6:1)
  if(!s.mid)return
  gem(s,tip,.083,lemon,s.full?7:4)
  s.halo(tip,.389,lemon,.216+.329*s.flash)
  const short=u=>cubic(start,point(7.139,1.476,-.973),point(6.325,1.612,-1.726),
    point(5.291,1.893,-2.089+.196*wave),u)
  cord(s,short,t=>.049-.034*t,lemon,s.full?13:7,s.full?4:1)
  if(s.full){
    const collar=p=>path(.141+.049*p)
    cord(s,collar,.086,honey,3,7)
  }
}
// Continuous bevel on the forehead and cheek appliqués. In a grazing
// view it also closes the gap between the raised badge and the paper.
function medallion(s,at,w,h,rim,base){
  const point=(r,k)=>(a,b)=>at(r*w*a,r*h*b,k)
  const rows=[[point(1,-.012),brass],[point(.976,.069),rim]]
  if(s.full)rows.push([point(.889,.084),rim])
  rows.push([point(.819,.096),base],[point(.516,.107),base])
  lathe(s,rows,s.full?24:12,false)
  patch(s,point(.516,.107),base,s.full?24:12)
}
function browSeal(s){
  if(!s.mid)return
  const face=(x,y,h)=>s.surface(5.066+y,.481*x,h)
  medallion(s,face,.767,.632,s.coat.foil,s.coat.dye)
  flower(s,(u,v)=>face(u,v*.781,.137),.514,s.coat.pearl,lemon,.32)
}
// The collar meets underneath in a pair of cloud scrolls. The exposed
// throat between the mouth and this seam keeps the smile legible from below.
function collar(s){
  if(!s.mid)return
  for(const e of sides){
    const at=(u,v=0)=>{
      const a=2.434+.708*u
      const d=3.827+.624*sin(PI*u*.5)+v
      return s.surface(d,e*a,.097)
    }
    const count=s.full?18:8
    for(let j=0;j<count;j++){
      const a=j/count,b=(j+1)/count
      s.quad(at(a,-.113),at(b,-.113),at(b,.012),at(a,.012),s.coat.mid)
      s.quad(at(a,.012),at(b,.012),at(b,.069),at(a,.069),s.coat.foil)
      if(!s.full)continue
      const mid=(a+b)/2
      s.tri(at(a,.065),at(mid,.071+.144*sin(PI*mid)**.86),at(b,.065),brass)
    }
    if(!s.full)continue
    const curl=(v,k)=>{
      const angle=4.961*v-2.534,r=.469-.314*v+k
      return s.surface(4.914+.372*v+r*cos(angle),e*(2.777+.484*r*sin(angle)),.106)
    }
    for(let i=0;i<21;i++){
      const a=i/21,b=(i+1)/21
      s.quad(curl(a,-.039),curl(b,-.039),curl(b,.063),curl(a,.063),brass)
      s.quad(curl(a,.063),curl(b,.063),curl(b,.093),curl(a,.093),lemon)
    }
  }
  const at=(x,y,r)=>s.surface(4.354+y,PI+x/2.211,r)
  medallion(s,at,.342,.366,s.coat.foil,s.coat.trim)
  flower(s,(x,y)=>at(x,y,.142),.236,s.coat.foil,cream,.314)
}
export function face(s){
  collar(s)
  browSeal(s)
  for(const e of sides){
    cheeks(s,e)
    eye(s,e)
    barbels(s,e)
  }
  lips(s)
}
