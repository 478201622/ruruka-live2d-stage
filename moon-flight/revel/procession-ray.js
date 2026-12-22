// Star-patterned rays of the river. The caller owns the three flight paths,
// splashes and greeting cues. This module draws one lantern at a given pose.
import {add,smooth} from '../sim.js'
import {rayFrame,tailFrame} from './procession-ray-frame.js'
import {raySilk,gold,light,white,ink} from './procession-ray-silk.js'
import {jewel} from './procession-lamps-paper.js'
const {PI,sin,cos,max}=Math

function face(g,q){
  const {at,tier,paint,time,scale,seed,live,phase,variant,bloom,greet,stop}=q
  const {reef,tide,dew}=paint
  const wink=smooth((cos(time*1.887+.433*seed)-.948)/.049)
  const smile=.019*greet+.012*stop+.008*live*sin(phase*.91)
  for(const s of [-1,1]){
    // Short rolled cephalic fins framing the mouth. The wing-facing edge
    // rolls back on itself to show both the ivory lining and indigo silk.
    let inner,outer
    const steps=[2,4,7,10][tier]
    for(let i=0;i<=steps;i++){
      const t=i/steps,k=t*PI*.657
      const x=.488+.079*sin(k)-.111*t*t,y=.704+.346*sin(k)
      const lift=live*.069*t*t*sin(phase-.19*s)+.056*greet*t
      const z=-.073+.039*sin(k)+.151*t*t+lift
      const width=.077*(1-.615*t)
      const a=at(s*(x-width),y,z+.029*sin(k)),b=at(s*(x+width),y-.017,z-.015*sin(k))
      if(i){
        g.quad(inner,outer,b,a,i>steps*.55?white:tide)
        g.line(outer,b,.013*scale,gold)
        if(tier>1)g.line(inner,a,.007*scale,reef)
      }
      inner=a;outer=b
    }
    // Raised enamel eyes tilt out toward both banks, not towards the camera.
    const c=[s*.301,.848,.095]
    const eye=(x,y,h=0)=>at(c[0]+s*x,c[1]+.064-.38*x-.586*y+h,c[2]+y)
    if(!tier){
      g.line(eye(-.036,0),eye(.047,.007),.043*scale,ink)
      continue
    }
    const n=tier===3?16:tier>1?12:8
    const socket=i=>{
      const u=cos(i*2*PI/n),v=sin(i*2*PI/n)
      return [eye(.112*u,.108*v,.017),eye(.124*u,.113*v,-.036),eye(.083*u,.084*v,-.116)]
    }
    let old=socket(0)
    for(let i=1;i<=n;i++){
      const row=socket(i)
      g.quad(old[0],old[1],row[1],row[0],reef)
      if(tier>1)g.quad(old[1],old[2],row[2],row[1],tide)
      old=row
    }
    const close=max(wink,greet*smooth((sin(phase+.11*s)-.49)/.46))
    const height=1-.948*close
    function enamel(x,y,rx,ry,h,color,steps=n){
      const o=eye(x,y,h)
      let prev=eye(x+rx,y,h)
      for(let i=1;i<=steps;i++){
        const a=2*PI*i/steps
        const p=eye(x+rx*cos(a),y+ry*sin(a),h)
        g.tri(o,prev,p,color);prev=p
      }
    }
    enamel(0,0,.112,.108,.017,reef)
    enamel(0,0,.093,.094,.021,light)
    enamel(0,.001,.086,.086,.025,white)
    if(close>.78){
      let p=eye(-.069,-.016,.032)
      for(let i=1;i<=6;i++){
        const next=eye(-.069+i*.023,-.016+.044*sin(i*PI/6),.032)
        g.line(p,next,.013*scale,ink);p=next
      }
    }else{
      enamel(-.004,.003,.073,.081*height,.029,ink)
      enamel(-.004,-.031*height,.054,.041*height,.031,tide)
      enamel(-.009,.016*height,.051,.062*height,.032,ink)
      enamel(-.036,.041*height,.024,.024*height,.035,white,8)
      if(tier>1)enamel(.034,-.026*height,.011,.013*height,.036,white,6)
    }
    const cheek=variant===1?dew:[2.11,.386,.308]
    for(let i=0;i<3;i++){
      const x=.32+.036*i,y=.904-i*.009
      g.line(at(s*x,y,-.046),at(s*(x+.017),y-.005,-.018),.009*scale,cheek)
    }
    // The corners of the lip rise to acknowledge a tap.
    let last=at(0,.948,-.047)
    for(let i=1;i<=4;i++){
      const w=i/4,x=.184*w
      const next=at(s*x,.948-.019*w*w,-.047+(.043+smile)*w*w)
      g.line(last,next,.0105*scale,ink)
      last=next
    }
  }
}

function tail(g,q){
  const {tier,at,scale,paint,phase,bloom,greet,live,variant}=q
  const {reef,tide,dew,petal}=paint
  const path=tailFrame(q),step=tier>1?1:tier===1?2:4
  const width=k=>.064*(1-k)**2+.012
  const strand=(i,x=0,z=0)=>at(...add(path[i],[x,0,z]))
  let old
  for(let i=0;i<=16;i+=step){
    const k=i/16,r=width(k)
    const row=[strand(i,r),strand(i,0,r),strand(i,-r),strand(i,0,-r)]
    if(i){
      for(let j=0;j<4;j++){
        const m=(j+1)%4
        g.quad(old[j],row[j],row[m],old[m],j<2?j?reef:tide:dew)
      }
      g.line(old[1],row[1],.008*scale,gold)
      if(tier&&i%4===0){
        const radius=i===16?.052:.032
        jewel(g,at,path[i],radius,i%8?gold:light)
        q.spark(strand(i),radius*4.6,dew,.54+.131*greet)
      }
    }
    old=row
  }
  if(!tier)return
  // A folded dorsal fin over the tail knot and twin trailing silk pennants.
  const tip=at(0,-.967,.194),back=strand(3,0,.036)
  for(const s of [-1,1]){
    const base=at(.069*s,-.545,.145)
    g.tri(base,tip,back,s>0?reef:tide)
    if(s===1)g.tri(base,tip,at(-.069*s,-.545,.145),tide)
    g.line(base,tip,.007*scale,gold)
    let left=strand(10),right=left
    for(let i=11;i<=16;i++){
      const k=(i-10)/6
      const turn=phase-5.11-2.66*k+variant
      const x=k*(.107+.041*variant+.066*bloom)+.055*sin(k*PI)
      const z=k*(-.061+live*.103*sin(turn+.56*s))
      const w=.034*sin(k*PI)**.8
      const nextL=strand(i,s*(x-w),z-.56*w),nextR=strand(i,s*(x+w),z+.56*w)
      g.quad(left,right,nextR,nextL,s<0?petal:tide)
      g.line(right,nextR,.006*scale,s<0?dew:light)
      left=nextL;right=nextR
      if(tier>1&&i%2===0)q.spark(right,.084,i===16?gold:dew,.41+.29*bloom)
    }
    if(tier>1)jewel(g,at,add(path[16],[s*(.107+.041*variant+.066*bloom),0,
      -.061+live*.103*sin(phase-7.77+variant+.56*s)]),.025,gold)
  }
  g.line(tip,back,.008*scale,light)
}

export function drawLanternRay(g,a){
  const q=rayFrame(a,g.view.mirror)
  const points=[]
  q.spark=(p,r,c,k)=>points.push([p,r*q.scale,c,k])
  raySilk(g,q)
  face(g,q)
  tail(g,q)
  g.flush(0)
  if(!q.tier)return
  for(const [p,r,c,k] of points)g.glow(p,r,c,k)
  g.flush(2)
}
