import {add,flat,smooth} from '../sim.js'
import {sampleLane} from './procession-roads.js'
import {drawTanuki,tanukiPose} from './procession-tanuki.js'
import {drawKitten,kittenPose} from './procession-cats.js'
import {inView,space,star,tau,gate} from './stagecraft.js'
import {clearSight} from './sight.js'
import {drawFox,foxPose} from './procession-fox.js'
import {drawWagasa,wagasaFrame} from './procession-wagasa.js'
import {cityTeam,foxTints,drawFoxFire,drawStepWisp} from './procession-fox-lights.js'
import {fireAt} from './procession-foxfire.js'

const {sin,cos}=Math
const gold=[2.72,1.45,.42],salmon=[2.83,.49,.32],aqua=[.33,2.13,2.27]
const inks=[salmon,gold,aqua]

// Keep the heel prints at fixed distances around the bend. The newest pair
// sits behind the last set of hind paws, never under the leading cat.
function footprints(g,m,calm,light){
  const step=.548,last=m.members.at(-1).distance-.38,end=Math.floor(last/step)
  const count=light?7:calm?8:14
  for(let i=0;i<count;i++){
    const d=(end-i)*step,age=(last-d)/step
    const {p,yaw}=sampleLane(m.route,d)
    const z=g.city.height(...p)+.021
    const W=space({p:[...p,z],yaw:yaw+((end-i)%2?6:-6)})
    const side=(end-i)%2?1:-1
    const color=inks[(i+3-end%3+2*m.route.idx)%3]
    const k=.8*smooth(age*2)*smooth((count-age)*.24)*(calm?.47:1)
    if(m.route.fox){
      drawStepWisp(g,W,side,foxTints[((end-i+m.route.idx)%3+3)%3],k)
      continue
    }
    if(m.route.tanuki){
      const leaf=i%2?[.76,1.86,.37]:[1.89,.66,.19]
      const v=(x,y)=>W(x*side+.113*side,y)
      g.tri(v(0,-.117),v(.085,-.035),v(.052,.09),leaf,.53*k)
      g.tri(v(0,-.117),v(.052,.09),v(-.034,.037),leaf,.35*k)
      g.line(v(-.014,-.148),v(.043,.063),.012,gold,.97*k)
      continue
    }
    const dot=(x,y,l,h)=>g.disk(W(x+.112*side,y),W.dir(l),W.dir(0,h),color,k)
    dot(0,-.04,.078,.061)
    for(const j of [-1,0,1])dot(.066*j,j?.033:.061,.036,.042)
  }
}

function goldDust(g,a,light){
  if(a.age>4.9||a.calm)return
  const t=a.age,k=a.combo?gate(t,.42,.71,3.53,4.56):gate(t,.24,.46,1.21,2.1)
  if(!k)return
  const W=space(a),ink=inks[a.variant]
  const n=a.combo&&!light?13:5
  for(let i=0;i<n;i++){
    const h=((t*.54+i*.61803)%1),phi=(i/n+.14*t)*tau
    const r=.33+.136*sin(h*3.14)
    const p=W(r*cos(phi),r*sin(phi),.21+1.32*h)
    const v=sin(h*Math.PI)**2*k
    star(g,p,(.011+.036*v),i%2?ink:gold,v,phi)
    if(i%3===0)g.glow(p,.112,ink,.63*v)
  }
}

export function drawAlleyTroupes(g,frame){
  const {light,calm}=frame,{mirror}=g.view,eye=frame.cam.p
  const far=mirror?11:light?19:26
  for(const m of frame.street.parades.trios?.teams||[]){
    if(flat(m.p,eye)>far+1.49||!inView(g.view,m.p,4.4,.67))continue
    const near=flat(m.p,eye)<14,fox=m.route.fox
    const row=fox&&m.ember&&!mirror?cityTeam(m,calm):null
    if(!mirror&&near){footprints(g,m,calm,light);g.flush(2)}
    for(const a of m.members){
      const d=flat(a.p,eye)
      if(d>far||!inView(g.view,a.p,1.08,.75))continue
      if(!mirror&&d<.43&&eye[2]<a.p[2]+1.57)continue
      if(d>9&&!clearSight(g.city,eye,add(a.p,[0,0,1.09]))&&!clearSight(g.city,eye,add(a.p,[0,0,.41])))continue
      const tier=mirror?0:d<6.7?3:d<10?2:d<16?1:0
      if(fox){
        const actor={...a,tier,light,calm}
        const pose=foxPose(actor,(x,y)=>g.city.height(x,y))
        drawFox(g,actor,pose)
        drawWagasa(g,actor,pose)
        continue
      }
      if(m.route.tanuki)drawTanuki(g,{...a,tier,light,calm})
      else drawKitten(g,{...a,tier,light,calm})
      if(!mirror&&near&&a.age<4.9&&!calm){goldDust(g,a,light);g.flush(2)}
    }
    if(row)drawFoxFire(g,m,row,calm,light||!near)
  }
}

export function trioTargets(m,calm,hit){
  if(m.route.fox){
    const row=cityTeam(m,calm),q=fireAt(m,row.tips,calm)
    if(q&&q.k>.22)hit(q.p,q.pop>.36?.37:.18,q.holder)
    for(const a of m.members){
      const W=space(a),p=row.poses[a.index],fan=wagasaFrame(p)
      hit(W(...p.head.p),.28,a.index)
      hit(W(...p.torso.p),.264,a.index)
      hit(row.tips[a.index],.157,a.index)
      hit(W(...fan.center),.173,a.index)
      for(let i=0;i<8;i++)hit(W(...fan.rim(tau*i/8)),.132,a.index)
    }
    return
  }
  for(const a of m.members){
    const W=space(a)
    if(m.route.tanuki){
      const pose=tanukiPose({...a,calm})
      hit(W(...pose.head.p),.313,a.index)
      hit(W(...pose.torso.p),.33,a.index)
      if(pose.prop?.p)hit(W(...pose.prop.p),.27,a.index)
      continue
    }
    const pose=kittenPose({...a,calm})
    hit(W(...pose.lamp.p),.226,a.index)
    hit(W(...pose.head.p),.285,a.index)
    hit(W(...pose.torso.p),.32,a.index)
  }
}
