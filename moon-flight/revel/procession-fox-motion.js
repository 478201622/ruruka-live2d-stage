// Local metres. Travel is +Y. The same sample drives the sleeve, bamboo
// handle, fire landing point and picking even when the picture is paused.
import {add,blend,clamp,smooth,mix} from '../sim.js'
import {frame,at} from './choreo.js'
import {space,gate,tau} from './stagecraft.js'

const {sin,cos,max,abs,sqrt,floor}=Math
const sides=[-1,1],cycle=(t,n=1)=>t-floor(t/n)*n
const stride=.687,stance=.539,shaft=.902

function steps(a,height,torso,p){
  const {step,lift,amp,hold}=p
  // Finish the walking stride before transferring weight for a toe lift.
  const walk=p.walk*smooth((.72-p.show)/.29),sample=height&&space(a)
  return sides.map(side=>{
    const t=cycle(step+(side===1?.5:0)),u=max(0,(t-stance)/(1-stance))
    const toe=walk*sin(Math.PI*u)**2,point=lift*(side===-hold?1:0)
    const up=toe*(.066+.027*amp)+point*.128
    const x=side*(.096+.017*toe+.036*point)
    const y=.019+(stance*.5-t+smooth(u))*stride*walk+.128*point
    let ground=0
    if(sample){
      const dz=height(...sample(x,y).slice(0,2))-a.p[2]
      if(abs(dz)<.141)ground=dz
    }
    const paw=[x,y,ground+.052+up],hip=at(torso,.091*side,-.011,-.124)
    const knee=add(blend(hip,paw,.49),[.012*side,.044+.048*point,.009+.023*toe])
    return {paw,knee,hip,ground,side,lift:up}
  })
}

// The wrist traces a short arc, keeping the bamboo a constant length. The
// folded canopy has a much deeper rim and must travel in front of the ears.
function parasol(p){
  const {amp,beat,t,step,walk,hold:s,show,solo,press,twirl,index}=p
  const wind=beat*tau*.25+.79*index
  const fold=gate(cycle(beat-4*index,16),2.14,2.99,3.27,4.29)*amp
  const opened=mix(.78+.064*amp*sin(wind),.09,fold)
  const open=mix(opened,1,show)
  const forward=smooth((.72-open)/.52)
  const beatLift=.011*walk*sin(step*tau*2)+.009*sin(wind+.331)
  const clearance=.042*smooth((.982-open)/.127)
  const z=1.51+clearance+amp*(beatLift+.019*solo+.015*twirl-.046*press)
  const x=s*(.031+.039*forward+.012*amp*sin(wind+.47))
  const y=.048+.309*forward+.013*amp*cos(wind-.31)
  const r=s*(.256+.007*amp*sin(wind-.15)),d=.238+.007*amp*sin(t*.93)
  const tip=[x,y,z],paw=[r,d,z-sqrt(shaft**2-(x-r)**2-(y-d)**2)]
  const spin=s*(.27*index+amp*(.285*beat+.294*sin(wind)+.78*twirl+.422*solo))
  return {paw,tip,open,spin}
}

function sleeves(torso,p){
  const {hold,amp,t,step,walk,salute,press,solo,twirl}=p
  const sway=amp*walk*cos(tau*step)
  const wave=amp*(.54*salute+.46*solo+.19*twirl)
  return sides.map(side=>{
    const holds=side===hold,shoulder=at(torso,side*.135,.012,.092)
    const x=side*(.196+.034*salute+.018*solo+.011*amp*sin(t))
    const y=.144+.057*sway+.055*salute+.018*solo
    const z=.427+.207*wave+.07*salute+.023*sway-.028*amp*press
    const paw=holds?p.paw:[x,y,z]
    const elbow=add(blend(shoulder,paw,.5),[side*.022,-.027,-.061+.023*press*amp])
    return {holds,side,shoulder,elbow,paw}
  })
}

// A late flick at the brush tip follows the hips. The curve is sampled
// independently of drawing quality so the hem and tail move together.
function brush(torso,p){
  const {t,amp,hold,solo,salute,press}=p
  const root=at(torso,0,-.099,-.087)
  return Array.from({length:11},(_,i)=>{
    const u=i/10,v=amp*sin(t*1.292-1.8*u)
    const x=-hold*(.159+.075*v+.023*amp*solo)*u
    const z=-.089*sin(Math.PI*u)+u*u*(.285+.072*v+amp*(.056*solo+.054*salute-.036*press))
    return add(root,[x,-.268*sin(2.327*u),z])
  })
}

export function foxPose(a,height){
  const {time=0,beat=2*time,seed=0,index=0,variant=index,age=99}=a
  const amp=a.calm?.274:1,hold=variant===1?-1:1
  const t=time*2.968+seed,step=(a.distance||0)/stride+.159*index
  const answer=gate(age,0,.324,a.combo?3.47:1.583,a.combo?4.184:2.286)
  const press=clamp(a.catch||0,0,1),dance=clamp(a.dance||0,0,1),twirl=clamp(a.spin||0,0,1)
  const salute=max(answer,dance,press)
  const show=max(a.stop||0,salute),walk=smooth((a.speed||0)/.445)*(1-show)
  const count=cycle(beat-index*2,8)
  const solo=show*gate(count,.04,.686,1.21,2.29)
  const lift=amp*smooth((show-.72)/.28)*max(gate(count,.32,.997,1.046,1.753),.684*twirl)*(1-press)
  const state={index,variant,amp,beat,t,step,walk,hold,show,solo,salute,lift,press,twirl}
  const sway=amp*(.012*walk*sin(step*tau)+.009*sin(t*.721))+.019*hold*lift
  const bounce=amp*(.012*walk*sin(step*2*tau)+.007*sin(t)+.014*solo-.037*press)
  const torso=frame([sway,-.016,.419+bounce],
    amp*(.076*hold*solo+.057*sin(t*.61)),-.037*amp*press,.082*hold*lift)
  const turn=amp*(.139*sin(t*.517)*(1-salute)+.138*salute*(a.side||1))
  const tilt=amp*(.064*sin(t)+.117*hold*solo+.084*salute*(a.side||1))
  const head=frame(add(torso.p,[.012*tilt,-.014,.298+.006*amp*sin(t+.57)]),
    -turn,.049+amp*(.099*salute+.057*press+.021*cos(t)),tilt)
  const blink=gate(cycle(time+.113*seed,3.187),.17,.249,.278,.365)
  const grin=amp*max(press,solo*.47,answer*gate(age,.504,.663,.973,1.259))
  const ears=sides.map(s=>{
    const twitch=amp*(.009*sin(t*1.581+s*.752)+.014*press)
    return at(head,s*(.194+twitch),.002+.497*twitch,.318-twitch)
  })
  const p={...state,...parasol(state),head,torso,blink,grin,ears}
  return {...p,feet:steps(a,height,torso,p),hands:sleeves(torso,p),tail:brush(torso,p)}
}
