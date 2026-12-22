// Lantern space is measured in metres. The nose points north (+Y), and
// a positive bank lifts the right wing. The tail and rolled silk use the
// same axes as the centre of the lantern, including through a full flip.
import {rad,add,smooth,mix,clamp} from '../sim.js'
import {times,cross} from '../ornaments.js'
import {gate} from './stagecraft.js'
const {sin,cos,PI,min,max,abs}=Math

// Distance along one half of the frame, leading edge, trailing edge,
// back and belly loft. The head has a small vertical face at the lip.
const ribs=[
  [0,.933,-.932,.309,.234],[.168,.916,-.873,.291,.221],
  [.299,.883,-.787,.255,.192],[.422,.843,-.694,.209,.151],
  [.555,.785,-.572,.155,.121],[.72,.706,-.428,.115,.093],
  [.909,.611,-.281,.085,.074],[1.116,.504,-.184,.069,.061],
  [1.328,.382,-.154,.057,.049],[1.538,.225,-.176,.043,.038],
  [1.709,.076,-.223,.029,.027],[1.821,-.072,-.258,.021,.019],
  [1.873,-.187,-.253,.008,.007]
]
const spans=[[0,2,4,7,10,12],[0,2,4,6,8,10,12],[0,1,2,3,4,6,8,10,12],ribs.map((_,i)=>i)]
const widths=[[0,.197,.43,.713,1],[0,.13,.362,.594,.832,1],
  [0,.057,.168,.362,.572,.777,.94,1],
  [0,.033,.096,.194,.325,.47,.614,.742,.852,.94,.986,1]]

export function rayFrame(a,mirror){
  const {p,yaw=0,pitch=0,roll=0,scale=1,time=0,beat=0,seed=0,variant=0,age=99,combo,stop=0}=a
  const tier=mirror?0:min(a.tier??3,a.light?2:3)
  const sp=sin(pitch*rad),cp=cos(pitch*rad),sy=sin(yaw*rad),cy=cos(yaw*rad)
  const f=times([sy*cp,cy*cp,sp],scale)
  const r=times(add(times([cy,-sy,0],cos(roll*rad)),[-sy*sp,-cy*sp,cp],sin(roll*rad)),scale)
  const u=times(cross(r,f),1/(scale||1))
  const at=(x,y,z)=>[p[0]+r[0]*x+f[0]*y+u[0]*z,
    p[1]+r[1]*x+f[1]*y+u[1]*z,p[2]+r[2]*x+f[2]*y+u[2]*z]
  const live=a.calm?.24:1
  const greet=combo?gate(age,0,.46,3.44,4.45):gate(age,0,.38,1.65,2.61)
  const bloom=combo?gate(age,.17,.84,3.17,4.17):0
  const pulse=.5+.5*cos(PI*beat)
  const phase=time*(a.calm?1.36:2.67+.175*variant)+.38*seed+1.337*variant+
    .19*stop*sin(beat*PI*.5)+greet*.51*sin(age*4.16)
  return {tier,scale,seed,variant,time,stop,live,greet,bloom,pulse,phase,at,u}
}

// Bend successive spans by their angles so a downstroke never stretches
// the gold binding. The silk behind each rib follows a little later.
export function wingFrame(q,s){
  const {at,u,tier,phase,live,variant,greet,bloom,stop,pulse}=q
  const ix=spans[tier],width=widths[tier],top=[],base=[]
  const gain=live*(.568+.064*greet+.039*stop*pulse+.024*variant)
  const wave=phase+s*(.103+.11*variant+.171*greet)
  let x=0,z=0
  for(const [j,[d,front,back,height,depth]] of ribs.entries()){
    const k=d/1.873
    if(j){
      const dd=d-ribs[j-1][0]
      const angle=(.009+.065*k)+gain*smooth((k-.108)/.56)*
        (sin(wave-2.41*k)+.18*k*cos(phase*.6-6.1*k))
      x+=dd*cos(angle)
      z+=dd*sin(angle)
    }
    if(!ix.includes(j))continue
    const fore=front+(variant===1?.074:variant===2?-.034:0)*sin(k*PI)
    const rear=back-(variant===1?.094:variant===2?-.058:0)*sin(k*PI)
    const lip=.089*(1-smooth((k-.148)/.247))
    const up=[],down=[]
    for(const v of width){
      const y=mix(fore,rear,v)
      const arch=max(0,sin(PI*v))**.587*(1.244-.549*v)
      const curl=live*(.012+.079*k)*v*v*sin(phase+((wave-phase)-2.41)*k-1.164)
      const bend=z+curl+.019*sin(v*PI*2-k*.7)+.011*k*k+.008*bloom*k
      const mouth=lip*(1-smooth(v/.31))
      up.push(at(s*x,y,bend+max(height*arch,mouth)))
      down.push(at(s*x,y,bend-max(depth*arch,mouth*.79)))
    }
    top.push(up);base.push(down)
  }
  // Barycentric samples use the actual diagonal of each rendered quad.
  // This keeps the painted stars and foil on the paper across all tiers.
  function skin(x,v,side=1,lift=.009){
    const row=side>0?top:base
    let i=1,j=1
    while(i<ix.length-1&&ribs[ix[i]][0]<x)i++
    while(j<width.length-1&&width[j]<v)j++
    const h=clamp((x-ribs[ix[i-1]][0])/(ribs[ix[i]][0]-ribs[ix[i-1]][0]),0,1)
    const w=clamp((v-width[j-1])/(width[j]-width[j-1]),0,1)
    const centre=row[i-1][j-1],outer=row[i][j],edge=h>w?row[i][j-1]:row[i-1][j]
    const a=1-max(h,w),b=min(h,w),c=abs(h-w)
    return [centre[0]*a+outer[0]*b+edge[0]*c+side*lift*u[0],
      centre[1]*a+outer[1]*b+edge[1]*c+side*lift*u[1],
      centre[2]*a+outer[2]*b+edge[2]*c+side*lift*u[2]]
  }
  return {s,ix,width,top,base,skin,span:i=>ribs[ix[i]][0]}
}

// Each bamboo link has fixed length. Attach the tassel to the last knot
// so that it trails the tail instead of waving independently in air.
export function tailFrame(q){
  const {phase,variant,live,greet}=q
  const path=[[0,-.828,-.018]]
  for(let i=1;i<=16;i++){
    const k=i/16,t=phase*.88+.463*variant-4.37*k
    const swing=live*(.29+.57*k+.079*greet)*sin(t)
    const dip=live*(.165+.183*k)*cos(t*1.23)-.047+.135*k
    const d=.12*cos(dip)
    path.push(add(path[i-1],[d*sin(swing),-d*cos(swing),.12*sin(dip)]))
  }
  return path
}
