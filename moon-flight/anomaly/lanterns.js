import {smooth} from '../sim.js'
import {tau,gold,milk,ice,lilac,star} from '../revel/stagecraft.js'
import {box,lathe,scale} from '../revel/pavilions.js'
import {ink,wood,brass,cinnabar,shell,navy,orange,purple,stone,
  sides,oval,stroke,smile} from './craft.js'

const {sin,cos,abs}=Math

// Drawn on a shallow origami shell. The large mask, the little lantern posts
// and the masked reflection at the last bend all carry the same markings.
export function fox(q,r,color,paint,eyes=ink){
  const p=(u,v,d=0)=>[u*r,(.205*(u*u+v*v)-.371+d)*r,v*r]
  for(const e of sides){
    const path=[[0,-.91],[.59,-.61],[.94,-.19],[.93,.28],[.84,1.07],[.33,.654],[0,.708]]
    let prev=p(...path[0])
    for(let j=1;j<path.length;j++){
      const [x,z]=path[j],v=p(e*x,z)
      q.tri(p(0,0),prev,v,scale(color,(e<0?.89:1)-.036*abs(j-4)))
      q.tri([0,.26*r,0],prev,v,scale(color,.54))
      prev=v
    }
    q.tri(p(.49*e,.58,-.042),p(.772*e,.89,-.058),p(.816*e,.283,-.037),paint)
    if(q.far)continue
    const face=(x,z)=>p(x*e,z,-.092)
    q.tri(face(.127,.074),face(.683,.231),face(.419,-.081),eyes)
    stroke(q,[face(.245,.24),face(.44,.336),face(.642,.33)],.039*r,paint)
    for(let i=0;i<2;i++)q.line(face(.448,-.197-.125*i),face(.78-.118*i,-.083-.147*i),.047*r,paint)
    stroke(q,[face(0,-.4),face(.089,-.47),face(.217,-.433)],.026*r,eyes)
  }
  q.tri(p(-.123,-.23,-.11),p(.123,-.23,-.11),p(0,-.40,-.11),eyes)
  star(q,p(0,.435,-.1),.127*r,gold,1,0,.48)
}

function paper(q,r,face=false){
  const n=q.far?6:q.near?12:8
  const hue=q.id==='an_all_lantern_blue'?ice:orange
  const profile=q.far?[[.55,-1.12,hue],[1,-.64,hue],[1,.69,hue],[.56,1.12]]:
    [[.55,-1.21,ink],[.62,-1.03,scale(hue,.711)],[.95,-.721,hue],[1,.7,scale(hue,.763)],
      [.62,1.033,ink],[.57,1.21]]
  lathe(q,0,0,profile.map(([u,h,col])=>[u*r,h*r,col]),n,brass)
  if(!q.far){
    for(const z of q.near?[-.721,-.546,.536,.7]:[-.721,.7]){
      const radius=r*(.984+.035*z)
      const pt=j=>[radius*cos(tau*j/n),radius*sin(tau*j/n),r*z]
      for(let j=0;j<n;j++)q.line(pt(j),pt(j+1),.016*r,brass)
    }
    const base=i=>[r*.553*cos(tau*i/n),r*.553*sin(tau*i/n),-1.21*r]
    for(let i=0;i<n;i++)q.tri([0,0,-1.21*r],base(i),base(i+1),wood)
    const tassel=[.045*sin(q.t),0,-1.716*r]
    q.line([0,0,-1.12*r],tassel,.057*r,cinnabar)
    q.line([0,0,-1.207*r],[.016*sin(q.t),0,-1.366*r],.089*r,gold)
    if(q.near&&!face)for(const e of sides){
      // Two fine gilt plum blossoms on each lantern, on opposite faces.
      const p=[0,e*.998*r,0]
      star(q,p,r*.281,brass,1,1.571,.631,5)
      star(q,[0,e*1.007*r,0],r*.194,shell,1,1.571,.654,5)
      star(q,[0,e*1.018*r,0],r*.08,cinnabar,1,1.571,.586,5)
    }
  }
  if(face){
    const blink=smooth((sin(q.t*4.65)-.38)/.43)
    for(const e of sides){
      const h=.183*(1-blink)+.025
      oval(q,[e*.398*r,-.986*r,.197*r],.097*r,h*r,ink,8)
      if(blink<.65)oval(q,[(e*.398-.03)*r,-1.006*r,.259*r],.033*r,.038*r,milk,5)
      else smile(q,[e*.398*r,-1.006*r,.201*r],.166*r,-.078*r,ink,.044*r)
      oval(q,[e*.602*r,-.863*r,-.139*r],.156*r,.082*r,cinnabar,7)
    }
    smile(q,[0,-1.022*r,-.186*r],.22*r,.105*r,ink,.042*r)
  }
  q.glow([0,-r*.54,0],r*3,hue,face?.105:.24)
}

function entrance(s){
  if(!s.seen(2.61,4.627,1.6,1.85))return
  const q=s.place(2.61,4.627,0,-.415),swing=.068*sin(1.83*s.t)
  box(q,.389,0,0,.089,.089,2.7,wood)
  box(q,.389,0,0,.208,.214,.205,navy)
  box(q,.389,0,.204,.169,.173,.036,brass)
  box(q,0,0,2.539,.726,.097,.105,cinnabar)
  box(q,0,0,2.645,.793,.146,.053,ink)
  q.line([-.208,0,2.543],[-.208+swing,0,1.93],.013,brass)
  const lamp=s.place(2.61-.191+swing,4.71,1.852+.014*cos(3.66*s.t),-.415+.069*sin(s.t))
  fox(lamp,.396,purple,milk,gold)
  lamp.line([0,0,-.337],[swing,0,-.611],.022,gold)
  star(lamp,[swing,0,-.616],.082,lilac)
  lamp.glow([0,-.054,0],1.56,lilac,.36)
  lamp.disk([0,0,-1.826],.766,.686,purple,.206)
}

export function lanternRows(s){
  entrance(s)
  for(const side of sides){
    const x=2.2*side,wire=s.place(x,0)
    // The left-hand row starts with three low lanterns at the entrance.
    const stations=side<0?[3.4,6,8.6,12,16.7,21.2,25.7,30.2,34.7,39.2,43.7,48.2,52.7,57.2]:
      [5.4,8.6,12.6,17.1,21.6,26.1,30.6,35.1,39.6,44.1,48.6,53.1,57.6]
    for(let j=0;j<stations.length;j++){
      const y=stations[j],low=side<0&&j<3,h=low?2.096:2.923+.097*sin(j*2)
      if(!s.seen(x,y,2.8,2.8))continue
      const z=low?2.918:3.61
      const next=stations[j+1]
      if(next!==undefined){
        const mid=(y+next)*.5
        wire.line([0,y,z],[0,mid,z-.081],.012,wood)
        wire.line([0,mid,z-.081],[0,next,low&&j<2?z:3.61],.012,wood)
      }
      if(j%3===0||j===stations.length-1||low&&j===2){
        wire.line([0,y,z],[side*1.19,y,z+.197],.031,wood)
        wire.line([side*.901,y,z+.15],[side*.901,y,.01],.042,wood)
        if(abs(s.y-y)<10)box(wire,side*.901,y,0,.101,.097,.21,navy)
      }
      const wind=.046*sin(s.t*1.41+j)
      wire.line([0,y,z],[wind,y,h+.146],.009,ink)
      const lamp=s.place(x+wind,y,h,-side*.561)
      paper(lamp,low?.331:.24,side<0&&j===2&&s.id==='an_wink_lantern')
      if(!lamp.far)lamp.disk([0,0,.011-h],.724,.734,s.id==='an_all_lantern_blue'?ice:orange,.116)
    }
  }
}

export function foxPosts(s){
  const count=s.id==='an_extra_fox'?5:4
  for(let i=0;i<count;i++){
    const y=39+1.045*i,x=-2.826+.241*i
    if(!s.seen(x,y,.98,1.21))continue
    const q=s.place(x,y,0,1.029)
    box(q,0,0,0,.212,.206,.185,stone)
    box(q,0,0,.185,.105,.119,.977,wood)
    box(q,0,0,.982,.137,.147,.059,brass)
    box(q,0,0,1.118,.27,.222,.076,navy)
    const lamp=s.place(x,y,1.453,1.029)
    fox(lamp,.301,[2.83,1.48,.435],cinnabar)
    lamp.glow([0,-.1,0],.779,orange,.228)
    q.disk([0,0,.011],.487,.47,ink,.6)
  }
}

export function procession(s){
  if(s.id!=='an_lantern_queue'||!s.seen(0,52,1,4.09))return
  for(let i=0;i<3;i++){
    const a=s.t*.625-i*.614+.469,y=52+1.795*cos(a),x=1.63*sin(a)
    const hop=sin(s.t*7-i*.841),up=.385+.094*abs(hop)
    const q=s.place(x,y,up,Math.atan2(1.63*cos(a),1.795*sin(a)))
    paper(q,.223,true)
    for(const e of sides){
      const p=[e*.131,-.094*e*hop,-up+.044+.094*Math.max(0,e*hop)]
      q.line([e*.106,0,-.22],p,.023,ink)
      box(q,...p,.068,.089,.034,brass)
    }
    q.disk([0,0,.012-up],.328,.317,ink,.618)
  }
}

// Slightly swept kasagi, dark ridge cap, paired gold bands and a shimenawa.
export function torii(s){
  if(!s.seen(0,60,1.61,3.91))return
  const q=s.place(0,60,0,0,s.id==='an_torii_tiny'?.45:1)
  for(const e of sides){
    const x=e*1.646
    lathe(q,x,0,[[.244,0,ink],[.232,.351,brass],[.205,.417,cinnabar],[.168,2.236,brass],
      [.178,2.328,cinnabar],[.17,2.652,ink],[.213,2.796]],q.far?6:10,wood)
    q.disk([x,0,.012],.526,.515,ink,.573)
  }
  box(q,0,0,2.256,2.146,.116,.142,cinnabar)
  box(q,0,0,2.624,1.993,.186,.121,brass)
  for(let i=-5;i<5;i++){
    const pt=(j,v,h)=>[j*.519,v,2.69+h+.198*(j/5)**4]
    for(const [l,h,w,c] of [[0,.161,.224,cinnabar],[.161,.228,.24,gold],[.228,.355,.3,ink]]){
      for(const e of sides)q.quad(pt(i,w*e,l),pt(i+1,w*e,l),pt(i+1,w*e,h),pt(i,w*e,h),c)
      q.quad(pt(i,-w,h),pt(i+1,-w,h),pt(i+1,w,h),pt(i,w,h),scale(c,.7))
      q.quad(pt(i,-w,l),pt(i+1,-w,l),pt(i+1,w,l),pt(i,w,l),scale(c,.57))
    }
  }
  box(q,0,-.137,2.223,.303,.091,.59,wood)
  box(q,0,-.231,2.265,.239,.014,.497,navy)
  star(q,[0,-.254,2.501],.192,gold,1,0,.37)
  if(!q.far)for(let i=-8;i<8;i++){
    const cord=j=>[j*.194,-.146,2.088+.152*(j/8)**2]
    q.line(cord(i),cord(i+1),.021,brass)
    if(i%3===0){
      const [x,y,z]=cord(i)
      const p=(u,v)=>[x+u,y-.023,z-v]
      q.quad(p(-.024,0),p(.082,0),p(.02,.114),p(-.079,.114),shell)
      q.quad(p(.02,.114),p(-.079,.114),p(.021,.213),p(.125,.213),milk)
    }
  }
  if(!s.cleared)return
  const ring=(a,r)=>[r*cos(a),.37,1.502+r*sin(a)]
  for(let i=0;i<60;i++){
    const a=tau*i/60,b=tau*(i+1)/60
    q.line(ring(a,1.536),ring(b,1.536),.05,gold)
    q.line(ring(a,1.396),ring(b,1.396),.021,milk)
    if(i%3===0){
      const o=ring(a,1.462)
      star(q,o,.098+.034*sin(s.t*3+i),milk)
      q.glow(o,.646,gold,.47)
    }
  }
  q.disk([0,.15,.017],1.93,1.9,gold,.463)
}
