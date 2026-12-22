// Water skin, entrained air and spray. The cylindrical wall breaks into
// individual streams near the crest rather than tapering to a solid cone.
import {add,sub,unit,blend,smooth} from '../sim.js'
import {cross} from '../ornaments.js'
import {tau,Z} from './stagecraft.js'
import {offset} from './pavilions.js'
import {gravity,moon} from './fountain-motion.js'
const {sin,cos,sqrt,floor,abs,max,PI}=Math
const frac=v=>v-floor(v)
const rand=i=>frac(sin(i*243.81+363.053)*3241.762)
const radial=(o,a,r,h=0)=>offset(o,r*cos(a),r*sin(a),h)
const raise=(o,h)=>add(o,Z,h)
const foam=[1.257,2.119,2.704]

export function waterArc(g,m,a){
  const {duration,path,r,c,f,d,seed:i}=a
  const n=g.far?7:g.simple?11:20
  const shade=blend(c,moon,.357)
  const pulse=i*2.169-m.t*5.461
  const axis=unit([-d[1]+a.a[1],d[0]-a.a[0],0])
  let last=path(0),prev
  for(let j=1;j<=n;j++){
    const u=j/n,q=path(duration*u)
    const wave=.712+.239*sin(31.33*u+pulse)+.126*cos(12.871*u+pulse)
    const w=r*(.926-.186*u+.107*sin(PI*u))*wave
    if(g.simple||f<.236){
      g.line(last,q,w*.838,shade,f*(.621+.257*wave))
    }else{
      const normal=unit(cross(sub(q,last),axis))
      const section=p=>[add(p,normal,w),add(p,axis,w),add(p,normal,-w),add(p,axis,-w)]
      const row=section(q)
      if(!prev)prev=section(last)
      for(let l=0;l<4;l++){
        const k=(l+1)%4
        g.quad(prev[l],row[l],row[k],prev[k],l===0?shade:c,(l===3?.592:.297)*f)
      }
      g.line(prev[0],row[0],.21*w,moon,(.346+.57*wave)*f)
      g.streak(last,q,.088+2.21*w,c,.174*f)
      prev=row
    }
    last=q
  }
  if(g.far||g.mirror)return
  const count=g.simple?4:g.calm?9:13
  for(let j=0;j<count;j++){
    const seed=109*i+j*21.652
    const u=frac(m.t/(1.619+rand(seed)*.576)+rand(seed+5))
    const t=u*duration
    const spread=r*(1.047+u*5.972)
    const lateral=spread*(rand(seed+1)-.5)*2.124
    const h=spread*(rand(seed+2)-.5)*1.746
    const p=add(raise(path(t),h),axis,lateral)
    const q=add(raise(path(max(0,t-.027)),h),axis,lateral)
    g.line(p,q,.0091+.012*rand(seed+3),j%3?shade:moon,.918*f*sin(PI*u))
    if(j%7===0)g.glints.push([p,r*1.784,shade,.327*f])
  }
  g.mist(raise(d,.078),.386,.183,shade,f*.261)
}
function foamDroplets(g,m,row){
  const {p,top,height:h,index:i,tint,pressure:k}=row
  const count=g.mirror?9:g.simple?16:g.calm?36:83
  const speed=sqrt(2*gravity*h)
  const tApex=speed/gravity
  const a=top[0]-p[0],b=top[1]-p[1]
  for(let j=0;j<count;j++){
    const n=i*371+j*2.01
    const phase=rand(n+1)
    const u=frac(m.t*(.418+.237*rand(n+2))+phase)*2
    const theta=tau*rand(n+3)+.25*m.t
    const d=(.137+rand(n+4)**2*.497)*(.934+.366*k)
    const vx=(a+d*cos(theta))/tApex,vy=(b+d*sin(theta))/tApex
    const vz=speed*(.788+.247*rand(n+5))
    const t=u*vz/gravity
    const path=dt=>offset(p,dt*vx,dt*vy,dt*(vz-.5*gravity*dt))
    const o=path(t),start=path(max(0,t-.013-.027*rand(n+6)))
    const w=.009+.013*rand(n+7)
    const c=j%4?tint:moon,k1=.41+.559*sin(u*PI*.5)
    g.line(start,o,w,c,k1)
    if(g.simple)continue
    if(j%3===0)g.mist(o,w*2.878,w*2.557,moon,.374*k1)
    if(j%5===0)g.glints.push([o,.064+.066*phase,c,.498*k1])
  }
}
export function column(g,m,row){
  const {p,top,height:h,index:i,tint,shade,pressure:k}=row
  const size=.083+.041*k,cloud=.27+.156*k
  g.line(p,top,size*.619,tint,.461)
  if(g.far){
    g.line(p,top,size*1.717,shade,.378)
    g.mist(top,cloud,.423,tint,.543)
    return
  }
  // Time of flight, not height, parameterises the surface rings. Near
  // zero vertical speed at the top gives a denser collar of foam.
  const n=g.simple?5:7,levels=g.simple?7:11
  const phase=m.t*5.261+i*7.022
  const a=top[0]-p[0],b=top[1]-p[1]
  let last
  for(let j=0;j<=levels;j++){
    const u=j/levels,z=h*(2-u)*u
    const center=offset(p,a*u,b*u,z)
    const radius=size*(1+1.314*u)*(1-.587*smooth((u-.692)*3.4))
    const hoop=[]
    for(let l=0;l<n;l++){
      const theta=l*tau/n+.193*sin(8*u+i)
      const noise=sin(l*3.79+phase-14*u)+.632*sin(l+u*11-.7*phase)
      const r=radius*(1+(.064+.177*u)*noise)
      const dz=.153*u**2*(1+k)*cos(phase-l*2.31)
      hoop.push(radial(center,theta,r,dz))
    }
    if(last)for(let l=0;l<n;l++){
      const next=(l+1)%n,w=.54+.467*sin(phase+l*2.573-u*13.39)
      const color=blend(shade,moon,.056+.284*w+.176*u)
      g.quad(last[l],last[next],hoop[next],hoop[l],color,.569-.411*u)
      if(!g.simple&&l%2===0)g.line(last[l],hoop[l],.009+.011*w,moon,.589*w)
    }
    last=hoop
    if(!g.simple&&j>1)g.mist(center,radius*2.179,radius*1.978,tint,.15+.077*k)
  }
  g.mist(top,cloud*1.626,cloud*1.426,foam,.138+.054*k)
  const count=g.mirror?2:g.simple?4:9
  for(let j=0;j<count;j++){
    const theta=j*2.39+m.t*.415+i
    const rise=.813+.127*cos(j*12.213+i*2.177)+.083*sin(phase+2.17*j)
    const spread=(.194+.092*sin(theta*7.22)+.191*k)
    const vx=a+cos(theta)*spread,vy=b+sin(theta)*spread
    let last=p
    const steps=g.simple?5:9
    for(let l=1;l<=steps;l++){
      const u=l*(1.367+.11*sin(theta*3.257))/steps
      const q=offset(p,vx*u,vy*u,h*rise*u*(2-u))
      const mist=.5+.467*sin(phase-13.768*u+j)
      const w=.011+.022*mist
      g.line(last,q,w,j%3?tint:foam,(.221+.546*mist)*(1-.57*smooth(u-.8)))
      if(u>.756&&!g.simple)g.streak(last,q,.067+.087*mist,tint,.225*mist)
      last=q
    }
  }
  foamDroplets(g,m,row)
}
export function crestLight(g,m,j){
  const {p,top,tint,shade,pressure:k,lamp,flash,index}=j
  g.halo(p,.751+.584*lamp,tint,.438+.558*lamp)
  g.halo(top,.314+.317*k,tint,.066+.101*lamp)
  if(g.far)return
  g.pool([p[0],p[1],.04],1.316+.45*k,1.299+.349*k,shade,.314+.289*lamp)
  g.line(p,top,.033+.019*k,shade,.158+.166*flash)
  if(g.simple)return
  for(let n=0;n<5;n++){
    const t=frac(m.t*.749+n*.193+index*1.319)
    const q=blend(p,top,t*(2-t))
    g.mist(q,.471+.158*t,.547+.332*t,shade,.063+.056*lamp)
  }
  if(flash>.008){
    const o=raise(p,.34+.194*flash)
    g.halo(o,1.343,moon,.783*flash)
  }
}
function ripple(g,o,r,c,k,n,phase){
  let last
  for(let i=0;i<=n;i++){
    const a=tau*i/n
    const point=radial(o,a,r*(1+.043*sin(6*a+phase)))
    if(last)g.line(last,point,.012,c,k*(.62+.373*cos(5*a+phase)))
    last=point
  }
}
export function lake(g,m,arcs){
  if(g.far||g.mirror)return
  for(const j of m.rows){
    const {index:i,p,tint,pressure:k}=j
    const o=[p[0],p[1],.057]
    for(let a=0;a<(g.simple?1:3);a++){
      const t=frac(.642*m.t+i*.231+a/3)
      ripple(g,o,.592+t*(1.049+.368*k),tint,sin(PI*t)*(.442+.423*k),g.simple?15:27,i+2.383*m.t)
    }
    if(g.simple)continue
    for(let a=0;a<15;a++){
      const h=i*79+a*17
      const angle=tau*rand(h+5)+m.t*.476
      const p=radial(o,angle,.661+.449*rand(h+3))
      const z=.036+.124*abs(sin(2.883*m.t+a))
      const v=raise(p,z)
      g.line(p,v,.012,moon,.161+.295*k)
    }
  }
  for(const a of arcs){
    const i=a.seed
    const q=raise(a.d,.018)
    g.pool(q,.537,.548,a.c,.27*a.f)
    if(g.simple)continue
    const t=frac(m.t*.717+i*.577)
    ripple(g,q,.121+.783*t,a.c,a.f*.412*sin(PI*t),12,i+1.64*m.t)
  }
}
