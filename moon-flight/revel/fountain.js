// 潮汐管风琴. All control geometry is local until emitted, including the
// seven touchable nozzles returned to the scene's picking code.
import {add,blend,sub,unit} from '../sim.js'
import {cross} from '../ornaments.js'
import {space,tau,star,X,Z} from './stagecraft.js'
import {lathe,offset,scale} from './pavilions.js'
import {sharePose} from './sight.js'
import {arrangement,accompaniment,brass,gold,moon} from './fountain-motion.js'
import {column,waterArc,crestLight,lake} from './fountain-water.js'
const {cos,sin}=Math
const black=[.011,.019,.064],steel=[.052,.123,.19],bronze=[.449,.163,.034]
const circle=(o,a,r,d=0)=>offset(o,r*cos(a),r*sin(a),d)

export function jetPositions(s,c){
  const at=space(s)
  return arrangement(c).rows.map(({index,p,top})=>({index,p:at(...p),top:at(...top)}))
}
function nozzle(g,row){
  const {p,tint,lamp,index}=row,[x,y]=p
  if(g.far){
    g.line([x-.465,y,.095],[x+.465,y,.095],.089,tint)
    return
  }
  const n=g.simple?9:18
  lathe(g,x,y,[[.565,-.103,black],[.576,.035,bronze],[.545,.068,steel],[.482,.123,brass],
    [.427,.139,black],[.273,.173,brass],[.204,.191]],n,steel)
  if(g.simple)return
  const phase=.341*index
  for(let i=0;i<12;i++){
    const a=i*tau/12+phase,b=a+tau/12
    const q=(r,a,z)=>circle(p,a,r,z-p[2])
    const highlight=blend(tint,moon,.157+lamp*.36)
    const mid=(a+b)*.5
    g.tri(q(.518,a,.092),q(.518,b,.092),q(.621,mid,.136),i%2===0?brass:bronze)
    g.tri(q(.518,a,.092),q(.518,b,.092),q(.347,mid,.167),i%2===0?highlight:tint)
    g.line(q(.53,a,.111),q(.53,b,.111),.013,tint)
    g.line(q(.23,a,.197),q(.23,b,.197),.013,gold)
  }
  const o=[x,y-.532,.127]
  star(g,o,.069,moon,1,.206,.462,4)
}
// Low curved banks of flue pipes frame the chord, with the taller pipes
// on the outside so that none of the seven notes is hidden.
function organ(g,m,e){
  if(g.far)return
  const tint=m.rows[e>0?6:0].tint
  const brace=(j,z)=>[e*(7.097+.308*j),1.902-.579*j,z+.453*j]
  g.line(brace(0,.293),brace(3,.293),.077,steel)
  g.line(brace(0,.336),brace(3,.336),.017,brass)
  g.line(brace(0,.249),brace(3,.249),.018,bronze)
  for(let i=0;i<4;i++){
    const x=e*(7.097+.308*i),y=1.902-.579*i,h=.621+i*.453
    const n=g.simple?6:10
    lathe(g,x,y,[[.348,-.087,black],[.32,.079,brass],[.243,.129,steel],[.168,.271,steel],
      [.162,h-.133,brass],[.184,h-.065,bronze],[.148,h]],n,black)
    const o=[x,y,h]
    g.line([x,y-.161,.292],[x,y-.161,h-.173],.012,brass)
    if(!g.simple){
      for(let j=0;j<n;j++){
        const a=j*tau/n,b=(j+1)*tau/n
        g.line(circle(o,a,.17),circle(o,b,.17),.013,tint)
        g.line(circle(o,a,.17,-.143),circle(o,b,.17,-.143),.012,brass)
        if(j%2===0)g.line(circle(o,a,.16,-.142),[x+.168*cos(a),y+.168*sin(a),.26],.01,bronze)
      }
      const base=[x,y-.166,h-.227]
      g.line(offset(base,-.078,0,0),offset(base,.078,0,0),.047,black)
      g.line(offset(base,-.067,-.004,.023),offset(base,.067,-.004,.023),.009,gold)
      if(i)star(g,offset(base,0,-.006,-.149),.068,tint,1,0,.365,4)
    }
    g.glints.push([o,.326,tint,.268+.39*m.rich])
  }
}
function world(g,s,c){
  const at=space(s)
  const v=a=>at.local(add(s.p,a))
  const R=v(g.view.R),U=v(g.view.U),F=v(g.view.F)
  return {
    view:{R:X,U:Z},glints:[],
    simple:!!(c.light||c.far||g.view.mirror),far:c.far,mirror:g.view.mirror,calm:c.calm,
    tri:(a,b,d,color,k)=>g.tri(at(...a),at(...b),at(...d),color,k),
    quad:(a,b,d,e,color,k)=>g.quad(at(...a),at(...b),at(...d),at(...e),color,k),
    line:(a,b,w,color,k)=>g.line(at(...a),at(...b),w,color,k),
    halo:(p,r,color,k)=>g.glow(at(...p),r,color,k),
    streak(a,b,r,color,k){
      const tangent=sub(b,a)
      const side=unit(cross(tangent,F))
      if(!side[0]&&!side[1]&&!side[2])return
      g.disk(at(...blend(a,b,.5)),at.dir(...tangent),at.dir(...scale(side,r)),color,k)
    },
    mist:(p,r,h,color,k)=>g.disk(at(...p),at.dir(...scale(R,r)),at.dir(...scale(U,h)),color,k),
    pool:(p,r,h,color,k)=>g.disk(at(...p),at.dir(r,0,0),at.dir(0,h,0),color,k)
  }
}
export function drawFountain(g,s,c,frame){
  const local=world(g,s,c),m=arrangement(c)
  sharePose(frame,g,s,mark=>{
    const at=space(s)
    for(const {p,top} of m.rows){
      const n=Math.max(1,Math.ceil((top[2]-p[2])/.41))
      for(let i=0;i<=n;i++)mark(at(...blend(p,top,i/n)),i?.28:.51)
    }
  })
  const arcs=accompaniment(m)
  for(const e of [-1,1])organ(local,m,e)
  for(const j of m.rows)nozzle(local,j)
  g.flush(0)
  for(const a of arcs)waterArc(local,m,a)
  for(const j of m.rows)column(local,m,j)
  g.flush(1)
  for(const j of m.rows)crestLight(local,m,j)
  lake(local,m,arcs)
  for(const q of local.glints)local.halo(...q)
  g.flush(2)
}
