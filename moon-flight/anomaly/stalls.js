import {smooth} from '../sim.js'
import {tau,gold,milk,ice,lilac,star} from '../revel/stagecraft.js'
import {box,lathe,scale} from '../revel/pavilions.js'
import {ink,wood,brass,cinnabar,shell,rose,teal,plum,navy,orange,stone,
  sides,fract,towards,ball,stroke} from './craft.js'
import {fox} from './lanterns.js'

const {sin,cos,PI}=Math

function counter(q,color){
  box(q,0,0,.041,.761,.314,.602,wood)
  box(q,0,0,.643,.844,.419,.086,brass)
  box(q,0,0,.729,.856,.425,.045,wood)
  q.disk([0,0,.014],1.08,.597,ink,.684)
  if(q.far)return
  for(let j=-2;j<=2;j++){
    const x=j*.317,z=.247+.019*sin(q.t*1.53+j*.52)
    q.quad([x-.154,-.422,.72],[x+.154,-.422,.72],[x+.142,-.414,z],[x-.142,-.414,z],scale(color,j%2?.84:1))
    q.line([x-.14,-.424,z+.04],[x+.14,-.424,z+.04],.007,gold)
    if(q.near)star(q,[x,-.428,.504],.076,shell,1,PI/2,.514,5)
  }
}

function hangingFrame(q,h,color){
  for(const e of sides){
    box(q,e*.744,.241,0,.049,.055,h,wood)
    box(q,e*.744,.241,h-.16,.064,.074,.046,brass)
    box(q,e*.744,.241,0,.127,.112,.128,stone)
  }
  box(q,0,.218,h,.909,.099,.079,color)
  box(q,0,.218,h+.08,.981,.143,.035,ink)
  box(q,0,.218,h+.036,.956,.109,.017,brass)
}

// Hand-painted brush paths. Keep frame, seals and posts fixed when reversing
// the whole inscription, including both the glyphs and their reading order.
const han=[
  [[[.4,1.92],[9.56,1.92]],[[3,.34],[3,3.14]],[[7,.34],[7,3.14]],
   [[3.68,3.54],[2.6,5.14],[.44,6.97]],[[2.46,5.46],[2.46,9.77]],
   [[5.54,3.47],[5.54,8.82],[6.04,9.28],[8.77,9.28],[9.37,8.78],[9.37,7.55]],
   [[9.21,4.08],[7.34,5.56],[5.44,6.52]]],
  [[[2.91,.63],[2.91,4.68],[2.55,6.71],[1.66,8.35],[.52,9.61]],
   [[.39,2.59],[.97,4.67]],[[4.98,2.55],[3.31,4.55]],[[2.73,6.12],[4.83,8.62]],
   [[4.24,1.49],[9.67,1.49]],[[7.36,1.5],[7.36,8.83],[6.94,9.48],[5.74,9.21]]],
  [[[2.44,.45],[1.78,1.56],[.35,2.72]],[[2.52,3.18],[1.67,4.67],[.29,5.91]],
   [[1.72,4.91],[1.72,9.73]],[[4.52,.41],[4.52,4]],[[3.11,2.03],[6.08,2.03]],
   [[2.78,4.08],[6.41,4.08]],[[4.51,4.69],[4.51,8.44]],[[3.04,6.14],[6.04,6.14]],
   [[2.7,8.9],[6.48,8.02]],[[6.88,1.04],[9.45,1.04]],[[6.61,3.91],[9.75,3.91]],
   [[8.4,3.98],[8.4,8.95],[8.04,9.44],[6.98,9.24]]]
]
export function sign(s){
  if(!s.seen(2.34,10.6,1,1.68))return
  const q=s.place(2.34,10.6,0,-.794)
  hangingFrame(q,2.048,cinnabar)
  box(q,0,.034,1.049,.964,.087,.864,wood)
  box(q,0,-.052,1.116,.897,.018,.736,[.076,.019,.026])
  for(const e of sides){
    q.line([e*.635,.094,1.912],[e*.635,.213,2.081],.021,brass)
    q.line([-.889,-.076,1.481+.355*e],[.889,-.076,1.481+.355*e],.008,gold)
    q.line([e*.882,-.076,1.116],[e*.882,-.076,1.841],.008,gold)
    star(q,[e*.811,-.083,1.478],.055,orange)
    q.line([e*.887,0,1.073],[e*.887+.02*sin(q.t),-.03,.747],.024,cinnabar)
  }
  const sign=s.id==='an_mirror_sign'?-1:1
  han.forEach((glyph,j)=>{
    for(const path of glyph){
      stroke(q,path.map(([u,v])=>[sign*((j-1)*.53+(u-5)*.046),-.091,1.483+(5-v)*.052]),.0144,milk)
    }
  })
  q.glow([0,-.1,1.43],1.23,orange,.106)
}

function steam(q){
  const heart=q.id==='an_tea_steam_heart'
  for(let i=0;i<4;i++){
    const u=fract(q.t*.424+i*.25),x=.099*sin(6*u+q.t),z=1.117+1.356*u
    const r=.143+.126*u,a=.866*smooth(u*7)*smooth((1-u)*5)
    if(heart){
      const p=j=>{
        const t=tau*j/26
        return [x+r*sin(t)**3,-.213,z+r*(13*cos(t)-5*cos(2*t)-2*cos(3*t)-cos(4*t))/16]
      }
      for(let j=0;j<26;j++){
        q.tri([x,-.213,z],p(j),p(j+1),[3.14,.686,1.02],a)
        q.line(p(j),p(j+1),.011,milk,a)
      }
      q.glow([x,-.244,z],.441,rose,.242*a)
    }else{
      for(let j=0;j<3;j++){
        const p=[x+.061*sin(i+j*2+q.t),-.196+.019*j,z+.063*j]
        q.glow(p,r*1.74,[1.4,1.74,1.938],a*.128)
        q.line(p,[p[0]+.042*cos(q.t+j),-.176,z+.118+j*.064],r*.183,shell,a*.181)
      }
    }
  }
}

export function tea(s){
  if(!s.seen(2.31,6,1.16,1.542))return
  const q=s.place(2.31,6,0,-.617)
  counter(q,teal)
  lathe(q,0,-.105,[[.119,.774,ink],[.142,.831,teal],[.267,.975,shell],[.274,1.022,brass],[.272,1.045]],
    12,[.373,.572,.144])
  lathe(q,-.497,.062,[[.151,.774,navy],[.194,.914,teal],[.128,1.112,brass],[.046,1.153]],9,brass)
  q.line([-.618,.062,.963],[-.785,.051,1.081],.049,teal)
  stroke(q,[[-.646,.062,1.028],[-.617,.062,1.303],[-.369,.062,1.303],[-.353,.062,1.046]],.023,wood)
  for(let i=0;i<3;i++){
    const x=.413+.091*i
    lathe(q,x,i%2?.104:-.123,[[.067,.774,shell],[.084,.93,brass],[.082,.946]],7,teal)
  }
  if(!q.far)steam(q)
}

function wheel(q,x,z,r,phase){
  const center=[x,-.075,z],hub=[x,-.241,z]
  q.line([x,.115,.762],[x,.115,z],.028,wood)
  q.line([x,.135,z],hub,.021,brass)
  for(let j=0;j<4;j++){
    const col=[rose,ice,orange,lilac][j]
    const p=(v,u,d=0)=>[x+v*r*cos(phase+(j+u)*PI/2),-.075+r*d,z+v*r*sin(phase+(j+u)*PI/2)]
    const tip=p(1,.037),crease=p(.716,.513,-.204),fold=p(.793,.873,.076)
    q.tri(center,tip,crease,col)
    q.tri(tip,fold,crease,scale(col,.546))
    q.tri(center,crease,p(.432,.718,-.187),j%2?shell:gold)
    q.line(tip,crease,r*.017,gold)
    if(q.near)star(q,p(.804,.136,-.093),r*.056,milk,1,phase,.535,5)
  }
  ball(q,hub,.128*r,.128*r,.128*r,gold,6)
}

export function pinwheel(s){
  if(!s.seen(2.358,18,1,1.521))return
  const q=s.place(2.358,18,0,-.603)
  counter(q,navy)
  const a=-1.89*q.t,reverse=s.id==='an_reverse_pinwheel'
  wheel(q,0,1.684,.599,reverse?-2.4*a:a)
  for(const e of sides)wheel(q,e*.571,1.079,.234,a+.44*e)
  if(reverse&&!q.far)for(let j=0;j<4;j++){
    const p=i=>{
      const u=-2.4*a+j*PI/2-i*.092,r=.63+.012*sin(i*.53)
      return [r*cos(u),-.081,1.684+r*sin(u)]
    }
    for(let i=0;i<8;i++)q.line(p(i),p(i+1),.014,ice,(8-i)*.102)
  }
}

export function mask(s){
  const x=-2.355,y=20.5
  if(!s.seen(x,y,1.27,1.701))return
  const q=s.place(x,y,0,.93)
  counter(q,plum)
  hangingFrame(q,2.448,cinnabar)
  for(const e of sides){
    q.line([e*.584,.214,2.453],[e*.584,0,1.23],.009,brass)
    fox(s.place(x+e*.348,y+e*.468,1.208,.938),.182,rose,shell)
  }
  const turn=q.id==='an_head_turn_mask'?towards(s,x,y):1.294
  const face=s.place(x,y,1.724,turn)
  q.line([0,.22,2.482],[0,0,2.01],.015,brass)
  fox(face,.525,[2.12,1.961,1.754],cinnabar)
  for(const e of sides){
    face.line([e*.419,0,1e-3],[e*.48,0,-.458],.016,cinnabar)
    face.line([e*.48,0,-.458],[e*.48,0,-.612],.031,brass)
  }
}
