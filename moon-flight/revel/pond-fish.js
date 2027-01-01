// One set of lacquer colours and markings for the live fish and the little
// silk lantern. z is up. The live body bends into a paired, pleated veil.
import {add,blend,unit,smooth} from '../sim.js'
import {diving,glide,wake} from './pond-swim.js'
import {cross,times} from '../ornaments.js'
import {tau,Z,gold,milk,sea,ice,sakura} from './stagecraft.js'
import {drawKoi} from './koi.js'
const {sin,cos,PI,sqrt,max}=Math
const ink=[.008,.006,.025],pearl=[1.87,1.89,1.66],vermilion=[2.36,.039,.017]
const indigo=[.04,.08,.39],honey=[3.12,1.97,.35],lilac=[1.15,.62,2.76]
const pigments={
  petal:[[1.97,.155,.537],[2.44,1.428,1.79],[.758,.023,.315],sakura],
  lantern:[[1.965,.157,.025],[2.86,.921,.143],[.421,.031,.062],honey],
  gold:[[2.69,.39,.018],honey,[1.76,.103,.015],gold],
  sakura:[[2.12,.45,.87],[2.63,1.63,1.45],[1.77,.023,.259],sakura],
  ink:[[.046,.041,.113],[.257,.186,.39],ink,gold],
  koi:[pearl,[2.21,1.31,.52],vermilion,vermilion],
  moon:[[.79,1.61,2.11],pearl,[.186,.473,1.39],ice],
  star:[indigo,[.377,.49,1.69],[.01,.528,1.272],honey],
  mirror:[[.085,1.166,1.085],[1.09,1.88,2.47],lilac,sea]
}
export function coatFor(species){
  const [dye,light,trim,glaze]=pigments[species]||pigments.gold
  const silk=species==='petal'||species==='lantern'?blend(dye,light,.24):
    species==='ink'?indigo:species==='mirror'?[.53,.28,1.27]:pearl
  return {dye,light,trim,glaze,mid:times(dye,.45),pearl:silk,foil:species==='mirror'?milk:gold}
}

// u measures distance down the back, v runs around the girth. Keep the
// motifs on a bent surface so they also read from above and at the tail.
function markings(g,species,at,fine=false,mark=1){
  function dot(x,y,w,h,color,points=10,cut=1){
    const center=at(x,y)
    let p=at(x+w,y),inner=fine&&at(x+w*.5,y)
    for(let i=1;i<=points;i++){
      const a=tau*i/points,r=i%2?cut:1
      const q=at(x+w*r*cos(a),y+h*r*sin(a))
      if(fine){
        const next=at(x+w*r*cos(a)*.5,y+h*r*sin(a)*.5)
        g.tri(center,inner,next,color)
        g.quad(inner,p,q,next,color)
        inner=next
      }else g.tri(center,p,q,color)
      p=q
    }
  }
  if(species==='petal'||species==='lantern'){
    const flower=species==='petal',tip=flower?milk:honey
    for(const r of [0,-1.38,1.38]){
      for(let j=0;j<mark;j++){
        const x=.03+(j-(mark-1)*.5)*.426
        const radius=mark===1?.328:mark===2?.219:.184
        if(flower){
          for(let l=0;l<5;l++){
            const a=l*tau/5
            const center=x+radius*.55*cos(a),y=r+radius*1.08*sin(a)
            dot(center,y,radius*.435,radius*.847,tip,fine?10:5)
          }
          dot(x,r,.048,.096,vermilion,6)
        }else dot(x,r,radius,1.97*radius,tip,8,.37)
      }
    }
    return
  }
  if(species==='koi'){
    dot(.48,0,.25,.97,vermilion)
    dot(-.19,.21,.265,.89,vermilion)
    dot(-.481,-.01,.113,.59,ink)
  }
  if(species==='sakura')dot(.36,0,.237,.72,milk,10,.64)
  if(species==='star'||species==='mirror')dot(.03,0,.24,.67,milk,8,.29)
  for(const e of [-1,1]){
    if(species==='sakura'){
      dot(-.112,1.19*e,.32,.65,milk,10,.58)
      dot(-.112,1.19*e,.076,.157,vermilion,6)
      dot(.24,.88*e,.091,.187,vermilion,6)
    }else if(species==='koi'){
      dot(.028,1.42*e,.208,.48,ink,9)
      dot(-.364,1.1*e,.211,.49,vermilion,8)
    }else if(species==='moon'||species==='mirror'){
      let p,q
      for(let i=0;i<=13;i++){
        const a=PI*i/13,r=at(-.08-.271*sin(a),e*(1.18+.624*cos(a)))
        const s=at(-.08-.082*sin(a),e*(1.18+.624*cos(a)))
        if(i)g.quad(p,q,s,r,species==='mirror'?lilac:honey)
        p=r;q=s
      }
      dot(.054,e*1.016,.153,.382,milk,8,.311)
    }else if(species==='star'){
      dot(-.258,.919*e,.197,.46,honey,8,.33)
      dot(.165,1.4*e,.167,.404,milk,8,.39)
      dot(-.019,1.55*e,.053,.113,sea,5)
    }else{
      for(let j=0;j<3;j++)dot(.22-j*.215,(.96+.14*(j%2))*e,.077,.196,honey,6,.69)
    }
  }
}

// The original koiWell supplies a circular centre and tangent for each
// bowl fish. Preserve that orbit and the old V performance above it.
export const bowlLevel=.756
export function bowlPose(o,dir,t,floor){
  const height=u=>floor+.609+.081*diving((t+u)/4.86)
  const path=u=>[o[0]+dir[0]*.16*u,o[1]+dir[1]*.16*u,height(u)]
  const q=glide(path,.404,.153,.09)
  return {...q,wash:.09+.491*(floor+.69-q.p[2])/.081}
}

// Absorb warm pigments first, including the inked markings and fin rays.
function immerse(g,k){
  const color=c=>[c[0]*(1-.96*k)+.012*k,c[1]*(1-.844*k)+.083*k,c[2]*(1-.656*k)+.144*k]
  return {
    quad:(a,b,c,d,t)=>g.quad(a,b,c,d,color(t)),
    tri:(a,b,c,t)=>g.tri(a,b,c,color(t)),
    line:(a,b,w,t)=>g.line(a,b,w,color(t))
  }
}

export function drawGoldfish(g,o,dir,length,species,t,low=false,motion){
  if(motion||!g.city)return liveMesh(g,o,dir,length,species,t,low,motion)
  const floor=g.city.height(...o),q=bowlPose(o,dir,t,floor)
  const size=length*.839
  liveMesh(g,q.p,q.dir,size,species,t,low,q)
  g.flush(0)
  wake(g,q,t,size,floor+bowlLevel)
  g.flush(2)
}

function liveMesh(g,o,dir,length,species,t,low,motion){
  const fine=!low&&motion?.size&&g.view?.eye&&Math.hypot(...o.map((c,i)=>c-g.view.eye[i]))<4
  const a=unit(dir),b=unit(cross(Z,a)),forward=cross(b,Z)
  const pitch=Math.asin(a[2]),bend=Math.asin(motion?.tail??a[2])-pitch
  if(motion?.wash)g=immerse(g,motion.wash)
  const [dye,light,trim]=pigments[species]||pigments.gold
  const turn=sin(t*6.77),fold=sin(t*6.77-1.25)
  const v=(x,y,z)=>{
    const angle=pitch+bend*smooth((.118-x)/.691),c=cos(angle),s=sin(angle)
    const side=y+.085*turn*max(0,-x*2.2)**2
    const p=add(add(add(o,forward,(x*c-z*s)*length),b,side*length),Z,(x*s+z*c)*length)
    return motion?.project?motion.project(p):p
  }
  const body=(x,r,k=0)=>{
    const d=sqrt(max(0,1-x*x))*(1+.31*x)
    return v(.07+.338*x,(.164*d+k)*sin(r),(.181*d+k)*cos(r)-.017*x)
  }
  const n=low?6:fine?20:10,rings=low?6:fine?18:10
  let prev
  for(let i=0;i<=rings;i++){
    const x=-cos(PI*i/rings),row=[]
    for(let j=0;j<n;j++)row.push(body(x,tau*j/n))
    if(i)for(let j=0;j<n;j++){
      const j2=(j+1)%n,u=tau*(j+.5)/n
      const skin=species==='koi'&&x>.53&&cos(u)>-.03?vermilion:dye
      const tint=cos(u)<-.5?blend(light,pearl,.34):blend(skin,light,.12+.145*cos(u+.52))
      g.quad(prev[j],prev[j2],row[j2],row[j],times(tint,.848+.176*cos(u-.18)+.086*sin(x*5+u)))
    }
    prev=row
  }
  if(!low||species==='koi'||species==='star'||motion?.mark)markings(g,species,(x,r)=>body(x,r,low?.036:fine?.009:.016),fine,motion?.mark)
  const eyes=species==='ink'?.069:.041
  for(const e of [-1,1]){
    const eye=(x,z,k=0)=>body(.692+x*eyes*2.51,e*(1.222+z*eyes*5.72),(fine?.004:.016)+k)
    const iris=eye(0,0,eyes*.54)
    const m=low?6:fine?16:10
    for(let j=0;j<m;j++){
      const orb=(i,r,k)=>eye(r*cos(tau*i/m),r*sin(tau*i/m),k)
      g.quad(orb(j,1,0),orb(j+1,1,0),orb(j+1,.71,.012),orb(j,.71,.012),honey)
      g.tri(iris,orb(j,.71,.012),orb(j+1,.71,.012),ink)
    }
    if(fine){
      const glint=(x,z,r)=>{
        const point=j=>eye(x+r*cos(j*tau/8),z+r*sin(j*tau/8),eyes*.55)
        for(let j=0;j<8;j++)g.tri(eye(x,z,eyes*.56),point(j),point(j+1),milk)
      }
      glint(.23,-.32,.17)
      glint(-.24,.22,.088)
    }else if(!low)g.line(eye(.29,-.33,.041),eye(.15,-.36,.041),length*.009,milk)
    // Twin caudal lobes and translucent-looking rays. A second bend lags
    // behind the caudal peduncle instead of simply rotating a flat triangle.
    const tail=(j,k)=>{
      const u=j/(low?4:8),s=sin(PI*u)
      return v(-.185-k*(.20+.189*s+.031*u),.115*k*fold+e*(.022+.124*s)*k,
        .003+e*(u*(.241+.054*turn)-.026)*k)
    }
    for(let j=0;j<(low?4:8);j++){
      const tint=blend(trim,light,.11+.69*(j%2))
      g.tri(tail(j,0),tail(j,.82),tail(j+1,.82),tint)
      g.quad(tail(j,.82),tail(j+1,.82),tail(j+1,1),tail(j,1),blend(light,milk,.21))
      if(!low)g.line(tail(j,.24),tail(j,1),length*.004,light)
    }
    const fin=v(-.128,.252*e,-.065+.049*turn)
    g.tri(body(.327,e*1.56),body(-.22,e*1.96),fin,trim)
    g.line(body(.327,e*1.56),fin,.008*length,light)
  }
  g.tri(body(.312,0),body(-.732,0),v(-.109,.024*turn,.26),trim)
  g.line(body(.312,0),v(-.109,.024*turn,.26),.006*length,light)
}

export function drawFriend(g,q,fish,tier){
  const coat=coatFor(fish.species)
  drawKoi(g,{...q,coat,tier,emblem:s=>markings(g,fish.species,
    (x,r)=>s.surface(6.02*x-1.14,r,fish.kind?.38:.289),false,fish.mark)})
}
