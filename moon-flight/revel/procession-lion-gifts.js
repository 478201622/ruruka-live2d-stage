// A brocade ball, the greens of cai qing and a red silk "福" scroll.
// All three meet the same hinged jaw, including when a photograph is taken.
import {PI,add,sub,blend,unit} from '../sim.js'
import {at,X,Y,Z,scale,axis,cross} from './choreo.js'
import {tau} from './stagecraft.js'

const {sin,cos,min,max}=Math
const leaf=[.154,1.003,.246],bud=[1.14,1.327,.32],stem=[.017,.433,.216]
const silk=[1.157,.019,.037],shadow=[.459,.009,.017],vermillion=[1.298,.086,.023]

function ball(g,p){
  const {N,tier}=g,{gold,sun,cloth,trim,rouge,teal,ivory}=g.painting
  const {center:c,radius:r,spin:a}=p.ball
  if(r<.001)return
  const x=axis(X,Z,cos(a),sin(a)),y=axis(Y,cross(x,Y),.933,.36),z=cross(x,y)
  const n=N(6,8,12,16),m=N(3,4,6,8)
  const ring=(u,k=1)=>{
    const v=(u-.5)*PI*.978
    const w=cos(v)*r*k
    return [add(c,z,r*sin(v)*k),scale(x,w),scale(y,w)]
  }
  const colors=[rouge,teal,gold,trim,rouge,cloth,gold,teal]
  g.shell(Array.from({length:m+1},(_,i)=>ring(i/m)),(i,j)=>i===0||i===m-1?gold:colors[Math.floor(j*8/n)],n)
  if(tier>=1){
    g.shell([ring(.47,1.02),ring(.53,1.02)],ivory,n,false)
    for(const s of [-1,1]){
      const point=add(c,z,r*s)
      const d=axis(x,y,cos(a*1.56),sin(a*1.56))
      g.gem(point,.137*r,sun)
      const end=add(add(point,z,s*r*.682),d,r*.431)
      g.quad(add(point,x,-r*.116),add(point,x,r*.116),add(end,x,r*.101),add(end,x,-r*.184),s>0?rouge:teal)
    }
  }
  if(tier===3)for(let i=0;i<8;i++){
    const v=tau*i/8
    const edge=(u,b)=>{
      const [o,l,h]=ring(u,1.027)
      return add(add(o,l,cos(v+b)),h,sin(v+b))
    }
    for(let j=1;j<6;j++){
      const u=j/7,v=(j+1)/7
      g.quad(edge(u,-.042),edge(u,.042),edge(v,.042),edge(v,-.042),sun)
    }
  }
  g.light(c,r*2.09,gold,.24)
}

function lettuce(g,p){
  const {N,tier}=g
  if(p.lettuce){
    const {center:c,size}=p.lettuce
    const n=N(4,6,8,11)
    const root=add(c,Z,-.065*size)
    g.rod(root,add(c,Z,.049*size),.041*size,bud,.059*size,5,false)
    for(let i=0;i<n;i++){
      const a=i*tau/n
      const x=axis(X,Y,cos(a),sin(a)),y=axis(X,Y,-sin(a),cos(a))
      const base=add(c,x,.039*size),off=(i%2?.126:.079)*size
      const crown=add(add(c,x,off),Z,(i%2?.11:.164)*size)
      const side=add(blend(base,crown,.571),x,.017*size)
      for(const s of [-1,1]){
        const l=add(side,y,.048*s*size)
        g.tri(root,base,l,bud)
        g.quad(l,add(add(crown,x,.016*size),y,s*.031*size),crown,base,s>0?stem:leaf)
      }
      if(tier>=2)g.paint(base,crown,.004*size,bud)
    }
    g.light(c,.211*size,leaf,.2)
  }
  if(p.leaves){
    const {t,k}=p.leaves
    const n=N(5,9,17,26)
    for(let j=0;j<n;j++){
      const s=j%2?1:-1,q=j*2.39996
      const z=.764+t*(.379+.461*sin(q))-1.62*t*t
      const point=[s*(.17+.209*cos(q))*t+.073*sin(q),.771+(.22*sin(q))*t,max(.067,z)]
      const d=scale(axis(Y,Z,cos(7*t+q),sin(7*t+q)),.054*k),x=scale(X,.031*k)
      g.quad(add(point,x),add(point,d),sub(point,x),sub(point,d),j%4===0?g.painting.sun:j%3?leaf:bud)
    }
  }
}

// Brush strokes laid on the silk, in a 52-unit square. The viewer of a
// +Y-facing lion reads left to right along the lion's own negative X.
const strokes=[
  [8,4,14,11,4.1],[4,17,17,17,3.4],[17,17,3,34,3.8],[11.3,25,11.3,49,3.9],[13,26,20,34,3.4],
  [22,6.5,48.5,6.5,3.4],[25,14,25,25,3.3],[25,14,45.7,14,3.3],
  [45.7,14,45.7,25,3.4],[25,23.5,45.7,23.5,3.2],
  [22.5,30,22.5,49,3.5],[22.5,30,48,30,3.4],[48,30,48,49,3.6],
  [22.5,38.7,48,38.7,2.9],[35.2,30,35.2,47.5,3.2],[22.5,47.5,48,47.5,3.5]
]
function banner(g,p){
  const {tier,N}=g,{gold,sun,bronze,ink,ivory}=g.painting
  const k=p.banner,n=N(3,5,8,12)
  const h=p.head,o=at(h,0,.431,-.236-.033*p.jaw)
  const front=unit([h.y[0],h.y[1],0]),right=cross(Z,front)
  const length=.736*k,wind=p.amp
  const cloth=(x,y,d=0)=>{
    const v=y*k
    const skew=.021*wind*sin(PI*1.63*v-3.011*p.t)*v
    const billow=wind*(.024*sin(4.3*p.t-4*v)+.01*sin(PI*3*v))*v
    const hanging=add(add(o,Z,-length*y),right,x+skew)
    return add(hanging,front,.034+.066*v+billow+d)
  }
  const width=.256*min(1,3.94*k)
  const line=(v,u,f,t,tint,d=0)=>{
    const l=width*v,r=width*u
    g.quad(cloth(l,f,d),cloth(r,f,d),cloth(r,t,d),cloth(l,t,d),tint)
  }
  for(let j=0;j<n;j++){
    const u=j/n,v=(j+1)/n
    line(-1,1,u,v,j%3?silk:vermillion)
    for(const sign of [-1,1]){
      line(sign*.91,sign*.954,u,v,gold,.003)
      if(tier>=2)line(sign*.852,sign*.866,u,v,sun,.003)
    }
  }
  for(const y of [0,1]){
    const left=cloth(-width*1.084,y),end=cloth(width*1.084,y)
    g.rod(left,end,.017*k,bronze,.017*k,N(3,4,6,8),tier>=2)
    if(tier>0){
      g.gem(left,.033*k,gold);g.gem(end,.033*k,gold)
      line(-1,1,y+(y?-.029:.054),y+(y?-.054:.029),gold,.006)
      if(y===0)for(const s of [-1,1])g.paint(at(h,s*.09,.34,-.197),cloth(s*.145,0),.008,ink)
    }
  }
  const stroke=(x0,y0,x1,y1,w,d,color)=>{
    const t=w*.5/Math.hypot(x1-x0,y1-y0),x=(x1-x0)*t,y=(y1-y0)*t
    // The roller reveals each stroke from the top, without stretching it.
    const mark=(u,v)=>cloth((u-26)*width*.031,min(.974,(.178+v*.01245)/k),d)
    const a=mark(x0-x*.79-y,y0-y*.79+x),b=mark(x0-x*.63+y,y0-y*.63-x)
    const c=mark(x1+x*.97+y*.828,y1+y*.97-x*.828),e=mark(x1+x*.7-y*.828,y1+y*.7+x*.828)
    g.quad(a,b,c,e,color)
  }
  for(const [x,y,u,v,w] of strokes){
    if(tier>=2)stroke(x,y+.76,u,v+.76,w*1.37,.008,shadow)
    stroke(x,y,u,v,w,.015,sun)
  }
  if(tier>=2)for(const y of [.112,.887]){
    if(k<y+.033)continue
    const c=cloth(0,y/k,.008)
    for(const s of [-1,1]){
      g.paint(add(c,right,.039*s),add(c,right,.178*s),.0045,gold)
      g.gem(add(c,right,.101*s),.012,ivory)
    }
    g.gem(c,.024*k,gold)
  }
  for(const s of [-1,1]){
    const hook=cloth(s*.937*width,1)
    const tip=add(add(hook,Z,-.124*k),right,.024*sin(7*p.t+s)*wind*k)
    g.rod(hook,tip,.008*k,gold,.025*k,N(3,4,5,6),false)
    if(tier>=1)g.gem(blend(hook,tip,.317),.021*k,ivory)
  }
  g.light(cloth(0,.452,.031),.39,gold,.087*k)
}

export function gifts(g,p){
  if(p.ball)ball(g,p)
  if(p.lettuce||p.leaves)lettuce(g,p)
  if(p.banner>.006)banner(g,p)
}
