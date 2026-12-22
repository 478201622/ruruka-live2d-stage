import {lampFlight} from './procession-lamps-flight.js'
import {add,PI,smooth} from '../sim.js'
import {times} from '../ornaments.js'
import {space,star,tau} from './stagecraft.js'
import {gold,sun,ice,milk} from './procession-lamps-paper.js'
import {hare} from './procession-lamps-hare.js'
import {moth,violet,mist} from './procession-lamps-moth.js'
export {lampTargets} from './procession-lamps-flight.js'

const {sin,cos}=Math

// A moon phase is the lit arc between the terminator and the outside limb.
// Following one revolution clockwise takes the mobile through a whole month.
function phase(g,p,n,j,r,alpha,P){
  const phase=(j+.5)*tau/n,side=phase<PI?1:-1
  const X=P.dir(side*r,0,0),Z=P.dir(0,0,r)
  const edge=cos(phase)
  let a,b
  for(let i=0;i<=10;i++){
    const t=(i/10-.5)*PI,mid=add(p,Z,sin(t))
    const x=add(mid,X,cos(t)),y=add(mid,X,cos(t)*edge)
    if(i){
      g.quad(a,x,y,b,sun,alpha*.8)
      g.line(a,x,r*.044,milk,alpha)
      if(j%2===0)g.line(b,y,r*.024,gold,alpha*.75)
    }
    a=x;b=y
  }
}

// Tiny transparent silk silhouettes beat their wings independently.
function butterfly(g,p,P,t,r,alpha,j){
  const wing=j%2?ice:mist
  for(const s of [-1,1]){
    const a=.48+.465*sin(t+j)
    const x=P.dir(r*cos(a)*s,r*sin(a),0),z=P.dir(0,0,r)
    const at=(u,v)=>add(add(p,x,u),z,v)
    const top=at(.81,.89),tip=at(1,.4),back=at(.637,.046)
    g.quad(p,top,tip,back,wing,.92*alpha)
    g.tri(p,back,at(.21,.51),milk,.65*alpha)
    g.line(top,tip,r*.046,sun,alpha)
    g.quad(p,back,at(.71,-.46),at(.2,-.591),j%2?violet:ice,.78*alpha)
    g.line(at(.19,-.42),at(.34,-.88),r*.039,wing,alpha)
  }
  g.line(add(p,P.dir(0,0,.59*r)),add(p,P.dir(0,0,-.496*r)),r*.067,gold,alpha)
}

function wreath(g,q,k){
  const {moon,side,live,festival,size,t,stop,phase:ring}=q
  const quiet=.29*stop*(1-festival)
  const glow=(festival+quiet)*(.53+.47*live)
  if(glow<=.003)return
  const open=smooth((size-.45)/.52)
  const n=moon?8:k===1?6:10
  const orbit=.197*ring*live+side*festival*(.64+.664*smooth((t+.14)/4)*live)
  const radius=size*(.89+.421*open)*(.763+.237*festival)
  const plane=space({p:q.p,yaw:q.yaw+14*sin(orbit)*live})
  const point=u=>plane(radius*cos(u),radius*(.374*sin(2*u+orbit)-.13),radius*.811*sin(u)+.069*size)
  let last
  for(let i=0;i<n*4;i++){
    const u=orbit+tau*i/(n*4),p=point(u)
    if(open&&g.city?.airFree&&!g.city.airFree(...p)){last=null;continue}
    if(last&&k>1)g.line(last,p,.006*size,moon?ice:mist,.39*glow)
    last=p
    if(i%4)continue
    const j=i/4,r=size*(moon?.135:.138)*(.6+.4*festival)
    if(moon)phase(g,p,n,j,r,glow,plane)
    else butterfly(g,p,plane,ring*3.53*live,r,glow,j)
    g.glow(p,r*2.16,moon?gold:violet,glow*.29)
  }
}

function luminous(g,q,k){
  const {size,moon,phase,b,live,answer,festival,stop,side}=q
  const P=space(q),main=q.index===2,glow=moon?ice:violet
  const pulse=(.526+.126*live*sin(b)+.26*answer+.17*stop)
  const center=P(0,.03*size,.033*size)
  g.disk(center,times(g.view.R,1.474*size),times(g.view.U,1.273*size),glow,.194*pulse)
  g.glow(center,.96*size,moon?sun:mist,pulse*.361)
  if(main){
    wreath(g,q,k)
    if(k>1)for(const s of [-1,1]){
      const p=moon?P(s*.243*size,-.093*size,-.512*size):P(s*.591*size,.092*size,.466*size)
      g.glow(p,size*.67,moon?gold:ice,.228*pulse)
    }
  }
  const count=main?[0,9,14,25][k]:k===3?5:2
  const t=phase*.149*live
  for(let j=0;j<count;j++){
    const u=j*.61803+t+.254*answer,v=u-Math.floor(u)
    const swing=tau*(v*.493+j*.472+side*answer*.286)
    const r=size*(.446+.319*v+.316*answer)
    const p=P(r*sin(swing),r*cos(swing),size*(v*1.433-.614))
    const tint=j%3===0?milk:j%3===1?glow:gold
    const e=(.38+.37*answer+.15*festival+.094*stop)*sin(PI*v)**2
    const w=(.083+.122*answer)*size
    g.glow(p,w,tint,e*.762)
    if(k>1&&j%3===0)star(g,p,.388*w,tint,e,swing)
    if(main&&k>1&&answer>.01){
      const last=P(r*sin(swing-.128),r*cos(swing-.128),size*(v*1.433-.678))
      g.line(last,p,.006*size,tint,e*.749*answer)
    }
  }
  if(!main||answer<.01)return
  for(let i=0;i<2;i++){
    const u=side*(q.t*.963*live+.22)+PI*i
    const p=P(size*cos(u)*.877,size*sin(u)*.743,size*(.45*sin(u*1.87)+.214))
    if(moon)star(g,p,.14*size,milk,answer,u,.4,5,[P.dir(1),P.dir(0,0,1)])
    else butterfly(g,p,P,phase*2.177*live,.114*size,answer,i)
  }
}

// Per-bearer frames keep the two small lanterns in their proper places on
// a hairpin. The silhouettes stay in the reflection, glints belong to the sky.
export function drawLamps(g,a){
  const tier=g.view.mirror?0:Math.min(a.tier??3,a.far?1:a.light?2:3)
  const lamps=lampFlight(a)
  for(const q of lamps){
    const k=q.index===2?tier:Math.max(0,tier-1)
    const P=space(q),at=(x,y,z)=>P(x*q.size,y*q.size,z*q.size)
    if(q.moon)hare(g,q,at,k)
    else moth(g,q,at,k)
  }
  g.flush(0)
  if(!tier)return
  for(const q of lamps)luminous(g,q,tier)
  g.flush(2)
}
