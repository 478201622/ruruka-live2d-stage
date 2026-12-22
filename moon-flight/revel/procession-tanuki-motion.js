// The little drummers march along local +Y. Their feet count metres, the
// hands count musical beats, and only a response uses the member's cue age.
import {add,blend,mix,clamp,smooth} from '../sim.js'
import {frame,at,Z} from './choreo.js'
import {space,gate,tau} from './stagecraft.js'

const {sin,cos,max,min,abs,floor}=Math
const sides=[-1,1],cycle=(a,n=1)=>a-n*floor(a/n)
const hit=t=>gate(t,-.137,-.012,.016,.094)
const stride=.717,stance=.544

function feet(a,height,{step,walk,dance,jump,amp}){
  const world=height&&space(a)
  return sides.map(side=>{
    const t=cycle(step+(side>0?.5:0)),u=max(0,(t-stance)/(1-stance))
    const swing=sin(Math.PI*u)**2*walk,kick=max(0,dance*side)
    const lift=jump+.103*swing+.137*kick*amp
    const x=side*(.115+.026*swing+.046*kick*amp)
    const y=.018+(stance*.5-t+smooth(u))*stride*walk+.121*kick*amp
    let ground=0
    if(world){
      const [wx,wy]=world(x,y),dz=height(wx,wy)-a.p[2]
      if(abs(dz)<.15)ground=dz
    }
    return {side,lift,ground,paw:[x,y,ground+.058+lift],kick}
  })
}

function rhythm(a,side,{beat,age,combo,answer}){
  const always=hit(.5*(cycle(beat+(side>0?0:1),2)-1))
  if(!answer)return always
  let play=0
  if(combo){
    play=side===a.side?hit(age-.33):max(hit(age-.18),hit(age-.48))
  }else if(side!==a.side)play=max(hit(age-.84),hit(age-1.31))
  return mix(always,play,answer)
}

function arm(torso,head,belly,side,press,{amp,age,solo,answer,combo,wave}){
  const s=side,shoulder=at(torso,.173*s,.026,.083)
  const pad=at(belly,.466*s*belly.w,.88*belly.d,.081*belly.h)
  const contact=at(belly,.466*s*belly.w+.024*s,.88*belly.d+.046,.081*belly.h)
  const open=combo?gate(age,.5,.712,2.42,3.81):0
  const hold=at(torso,s*(.239+amp*(.013*solo+.018*open)),.193-.028*open,
    .044+.083*solo*amp+.121*open+.021*sin(age*8)*answer)
  const tap=blend(hold,contact,press)
  const cheek=at(head,s*.191,.152+.017*sin(age*15)*amp,-.076)
  const paw=blend(tap,cheek,max(0,wave*s))
  const elbow=add(blend(shoulder,paw,.48),[s*(.044+.045*press),-.025,-.049+.033*press])
  return {side,paw,elbow,shoulder,press,pad}
}

// A folded leaf flips into a tray. The two lower sweets support the third.
// The top one rolls off first, then each follows its own arc into the mouth.
function banquet(p){
  const {age,amp,head,mouth,combo,variant}=p
  const up=combo?gate(age,.52,1.04,3.67,4.17):0
  const flop=combo?gate(age,.52,.805,.805,1.04):0
  const tilt=combo?gate(age,2.48,2.87,3.69,3.96):0
  const rest=at(head,0,.026,.211)
  const tray=[.017*sin(6*age)*amp,.088+.104*tilt,1.014+.02*amp*sin(8*age)]
  const center=add(blend(rest,tray,up),Z,.147*flop*amp)
  const leaf=frame(center,-.183*head.y[0]+(amp===1?tau*up:.157*flop),
    -.159*(1-up)-.22*tilt,head.z[0]*(1-up)+.113*sin(p.idle)*(1-.65*up)+flop*.38*amp)
  const sweets=[]
  if(combo)for(let i=0;i<3;i++){
    const t=age-(.98+.23*i),fall=age-(3.78-.41*i)
    if(t<=0||fall>=0)continue
    const u=clamp(1+fall/.413,0,1),hop=4.905*max(0,t*(.231-t))*amp
    const size=smooth(t/.133)*(1-smooth((u-.671)/.329))
    const perch=at(leaf,(i===2?0:i===0?-.102:.102),0,(i===2?.25:.091)+hop)
    const q=blend(perch,mouth,u*u)
    q[1]+=.218*sin(Math.PI*u)
    q[2]+=.021*amp*sin(Math.PI*u)
    sweets.push({index:i,taste:(i+variant)%3,p:q,size,u,spin:amp*(1-size)*2.11})
  }
  const prop=up?{p:add(center,Z,.147*gate(age,.978,1.41,3,3.81))}:null
  return {leaf,prop,sweets,up}
}

export function tanukiPose(a,height){
  const {index=0,variant=index,distance,speed,stop=0,time,beat=2*time,seed=0}=a
  const active=a.age>=0&&a.age<5,age=active?a.age:0,combo=active&&a.combo
  const amp=a.calm?.29:1,idle=2.973*time+seed,side=a.side||1
  const answer=active?gate(age,0,combo?.135:.257,combo?3.72:1.543,combo?4.21:2.2):0
  const wave=combo?0:answer*side
  const step=distance/stride+.182*index,walk=smooth(speed/.461)*(1-stop)
  const count=cycle(beat-2*index,8),show=stop*(1-answer)
  const solo=show*gate(count,.062,.453,1.827,2.372)
  const dance=show*sin(beat*Math.PI)*(.41+.59*solo)
  const flight=(count-1.213)*.5
  const jump=show*amp*4.905*max(0,flight*(.28-flight))
  const sink=show*amp*.049*(gate(count,.776,.985,1.064,1.213)+gate(count,1.773,1.953,2.11,2.381))
  const state={beat,age,combo,amp,solo,answer,wave}
  const presses=sides.map(s=>rhythm(a,s,state)),pulse=max(...presses)
  const legs=feet(a,height,{step,walk,dance,jump,amp})
  const floor=.5*(legs[0].ground+legs[1].ground)
  const sway=amp*(.019*walk*sin(step*tau)-.044*dance+.017*wave)
  const bounce=.012*walk*sin(2*tau*step)+.009*sin(idle)-.022*pulse
  const torso=frame([sway,-.023,.407+floor+jump-sink+amp*bounce],
    .095*amp*(presses[0]-presses[1]),.036*wave,-.084*dance*amp+.063*wave)
  const belly={...torso,p:at(torso,0,.078,-.017),w:.218+.013*pulse,d:.189-.019*pulse,h:.219+.007*pulse}
  for(const f of legs){
    f.hip=at(torso,.103*f.side,-.016,-.154)
    f.knee=add(blend(f.hip,f.paw,.481),[.027*f.side,.058,.013])
  }
  const eat=combo?max(...[2.96,3.37,3.78].map(t=>gate(age,t-.268,t-.168,t+.032,t+.181))):0
  const tilt=.415*wave*(.54+.46*amp)+amp*(.102*dance+.047*sin(idle))
  const turn=.335*side*answer*(combo?.36:1)+.088*amp*sin(idle*.753)*(1-answer)
  const head=frame(add(at(torso,0,.035,.277),[.042*tilt,.017,.008*amp*sin(idle+.542)]),
    -turn,.086+.043*answer+.228*eat,tilt)
  const open=max(eat,.42*answer,.41*solo)
  const mouth=at(head,0,.246,-.099-.013*open)
  const hands=sides.map((s,i)=>arm(torso,head,belly,s,presses[i],state))
  const tailRoot=at(torso,0,-.15,-.073)
  const tail=Array.from({length:10},(_,i)=>{
    const t=i/9,flick=amp*sin(time*4.2+seed-t*1.27)
    return add(tailRoot,[(variant===1?-1:1)*(.158+.101*flick)*t,-.318*sin(2.071*t),
      -.044*sin(1.5*Math.PI*t)+t*t*(.128+.13*solo+.055*flick)])
  })
  const blink=gate(cycle(time+.234*seed,3.412),0,.064,.09,.187)
  const grin=combo?max(eat,gate(age,.43,.569,.73,.891)):answer*gate(age,.53,.74,1.057,1.237)
  const p={...state,head,torso,belly,mouth,open,hands,feet:legs,pulse,jump,tail,blink,grin,variant,idle}
  return {...p,...banquet(p)}
}
