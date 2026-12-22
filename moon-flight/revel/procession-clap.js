// The curb and the musicians share a continuous beat, including on a bend.
// Local coordinates in metres: +Y ahead, +X to the guest's right.
import {blend,clamp,smooth} from '../sim.js'
const {sin,cos,max,min,hypot,sqrt,floor,PI}=Math

export function applausePose(v,t,calm){
  const {seed,prop,cheer=0,marchStop=0,applause=0,amount=0,interest=1,hello=0}=v
  const beat=v.marchBeat??t*1.9
  const age=v.greeting?.age??-1
  const helloNow=smooth(age/.21)*smooth((2.53-age)/.48)
  const weight=smooth(interest)*(1-smooth(amount/.76))*(1-smooth((hello-.12)/.54))*(1-helloNow)
  const live=calm?.255:1,energy=clamp(max(applause,.8*marchStop,cheer),0,1)
  const delay=.037*(seed%9)+.025*sin(seed*2.31)
  const phase=beat-delay
  const swing=sin(phase*PI+seed*2.45),pulse=cos(phase*2*PI)
  const nod=max(0,pulse)**2
  // A few friends catch the offbeat. Hold palm contact for long enough
  // to be readable on a lower refresh-rate device.
  const rate=seed%4===3?1.5:seed%3===0?1:2
  const cycle=phase*rate
  const u=cycle-floor(cycle)
  const spread=smooth((u-.102)/.415)*smooth((.916-u)/.365)
  const raise=clamp(v.relay?.raise||0,0,1)
  const side=raise?clamp(v.relay.side||0,-1,1)*live:0
  const clap=prop==='sleeve'?weight*smooth(max(applause,marchStop,cheer-.24+(seed%3===0?.45:0))/.72)*(1-raise):0
  const active=live*weight*(.42+.58*energy)
  const x=sin((phase-.28)*PI+seed*2.45)
  return {weight,energy,clap,live,swing,spread,phase,raise,side,
    sway:.023*x*active+.016*side*raise,
    bob:active*(.021*nod-.008+.005*swing)+.017*raise*live,
    lean:active*(-.039*nod+.014*x)+.019*side*raise,
    tilt:active*(.04*pulse-.024*x),
    wave:active*(.57*swing+.131*sin(phase*2*PI-.4)),
    smile:max(weight*(.28+.4*energy+.32*nod),raise*(.91+.09*nod))}
}

// Bend the elbow outside the ribcage. A fixed upper arm and forearm keep the
// sleeve and cuff on the arm even while the wrist travels above the shoulder.
function reach(shoulder,target,s,clap){
  const x=target[0]-shoulder[0],y=target[1]-shoulder[1],z=target[2]-shoulder[2]
  const length=max(.0001,hypot(x,y,z)),r=clamp(length,.105,.541)
  const dx=x/length,dy=y/length,dz=z/length
  const hand=length===r?target:blend(shoulder,target,r/length)
  const px=s*.89,py=-.52,pz=-.38-.71*clap
  const dot=dx*px+dy*py+dz*pz
  const nx=px-dx*dot,ny=py-dy*dot,nz=pz-dz*dot
  const arm=.269,forearm=.281
  const along=(arm*arm-forearm*forearm+r*r)/(2*r)
  const side=sqrt(max(0,arm*arm-along*along))/max(.0001,hypot(nx,ny,nz))
  const elbow=[shoulder[0]+along*dx+side*nx,
    shoulder[1]+along*dy+side*ny,shoulder[2]+along*dz+side*nz]
  return {hand,elbow}
}

export function cheerArm(v,a,s,shoulder,elbow,hand,bob,sway){
  // The free hand can take a spark even when a greeting has quieted
  // the applause. Keep a lantern, bag or umbrella in the other hand.
  const take=s<0?a.raise:0
  const weight=a.weight+(1-a.weight)*take
  if(weight<.001||s>0&&v.prop==='shade')return {shoulder,elbow,hand}
  const {seed,prop}=v,{live,energy,clap,spread,swing,phase,side}=a
  const right=s>0,holds=right&&prop!=='sleeve',bag=holds&&prop==='bag'
  const raised=.5+.5*swing*s
  const lift=live*(.43+.57*energy)
  const light=holds&&(prop==='wand'||prop==='lamp')
  const high=holds||prop==='shade'||prop==='bag'||seed%3!==2
  const y=.173+.037*live*cos(phase*PI+.87*s)
  const x=.321+live*(.064*swing+.04*cos(phase*PI*2+seed))
  const height=high?1.08+lift*(.224+.261*raised):.92+.24*lift*raised
  let target=[s*x+sway,y,height+bob]
  if(bag)target=[.321+sway,.139,.806+bob+lift*.036*raised]
  else if(holds&&prop==='fan')target=[.294+sway+.062*lift*swing,.246,height-.064+bob]
  else if(light)target=[.352+sway+.085*lift*swing,y,height+.035+bob]
  if(clap>0){
    // Palms share the same centre of impact and open symmetrically.
    const open=spread*live
    const pad=[s*(.026+.214*open)+.08*sway,.359-.043*open,1.127+.046*(seed%3)+bob+.042*open]
    target=blend(target,pad,clap)
  }
  if(take){
    const palm=[sway-.344+.103*side,.281+.061*side,1.543+bob+.022*side-.172*(1-live)]
    target=blend(target,palm,take/weight)
  }
  const limb=reach(shoulder,target,s,clap)
  return {shoulder,elbow:blend(elbow,limb.elbow,weight),hand:blend(hand,limb.hand,weight)}
}
