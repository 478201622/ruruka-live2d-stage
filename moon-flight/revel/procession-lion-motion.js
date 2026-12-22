// Two performers, one coat. The pavement advances under local +Y.
// Marching steps follow travelled metres. A planted paw therefore remains
// planted as the procession slows down or starts up after a street show.
import {PI,add,blend,clamp,mix,smooth} from '../sim.js'
import {Z,at,frame,joint} from './choreo.js'
import {space,gate,tau} from './stagecraft.js'

const {sin,cos,max,min}=Math
const phase=(v,n=1)=>v-n*Math.floor(v/n)
const arch=(t,width)=>4.905*t*(width-t)

function jumpAt(p,rear){
  // The head dancer leads. The second performer lands just before the
  // downbeat to catch the weight of the trailing frame.
  const lag=rear?.072:0,early=rear?.013:0
  const jump=(d,width,weight)=>{
    const u=d+width-lag,T=width-lag-early
    return {
      height:u>0&&u<T?weight*arch(u,T):0,
      dip:weight*gate(u,-.31,-.128,-.113,.023),
      land:weight*gate(d+early,-.036,.047,.083,.31)
    }
  }
  const show=jump(p.landing,p.strong?.556:.48,p.solo*(1-p.tap))
  const reply=jump(p.age-1.109,.535,p.combo?1:0)
  return {
    height:p.amp*max(show.height,reply.height),
    dip:p.amp*max(show.dip,reply.dip),
    land:p.amp*max(show.land,reply.land)
  }
}

function pair(p,rear,ground){
  const {step,amp,t,solo,turnBeat}=p
  const k=step+(rear?.418:0),base=rear?-.447:.374
  const jump=jumpAt(p,rear)
  const feet=[-1,1].map(side=>{
    const q=phase(k+(side>0?.5:0)),u=clamp((q-.56)/.44,0,1)
    const swing=sin(PI*u)**2*p.stride
    const count=turnBeat-(side===p.lead?0:4)
    const reach=rear?0:max(side===p.side?p.reach:0,
      solo*gate(count,.493,1,1.32,1.9)*(1-p.tap))
    const lift=jump.height+amp*(.111*swing+.174*reach)
    const y=base+(.28-q+smooth(u))*1.006+.053*reach*amp
    const x=side*((rear?.169:.183)+amp*(.032*swing+.076*reach))
    const z=ground(x,y)
    return {side,rear,lift,ground:z,ankle:[x,y,z+.076+lift],yaw:-side*(.13+.08*swing+.133*reach*amp)}
  })
  const floor=.5*(feet[0].ground+feet[1].ground)
  const sway=amp*(.039*p.stride*sin(tau*(k+.012))+.019*sin(3.112*t+(rear?1.4:0)))
  const z=floor+jump.height+(rear?.614:.665)+amp*(.016*sin(2*tau*k)*p.stride
    -.053*p.bow-.032*p.reach)-.141*jump.dip-.092*jump.land
  const hip=[sway,base,z]
  for(const f of feet){
    f.hip=add(hip,[.112*f.side,0,0])
    f.knee=joint(f.hip,f.ankle,[.48*f.side,1,0],.351,.369)
  }
  return {hip,feet,jump:jump.height,floor,coil:jump.dip,impact:jump.land}
}

function leapToMouth(p,t,green){
  const {bite,side}=p
  const direction=green?p.greenSide:side
  const start=[.434*direction,.967,.764]
  const end=[.066*direction,.885,p.front.floor+(p.combo&&!green?1.54:1.205)]
  const q=clamp(t/.84,0,1)
  // The final, short correction follows the moving lips. The uninterrupted
  // toss before it follows a gravity arc with a fixed launch point.
  const curve=add(blend(start,end,q),Z,arch(q*.84,.84)*p.amp)
  return blend(curve,bite,smooth((t-.647)/.193))
}
function gifts(p){
  const {age,turnBeat,amp,solo,tap,side}=p
  if(age>=0&&age<2.08){
    const center=leapToMouth(p,age,false)
    if(age>1.203){
      const t=age-1.203
      const target=[-.451*side,.889,max(p.bite[2]-.01,.711)]
      const flight=add(blend(p.bite,target,t/.877),Z,arch(t,.877)*amp)
      for(let j=0;j<3;j++)center[j]=flight[j]
    }
    p.ball={center,radius:.105*gate(age,0,.095,1.76,2.08),spin:8.93*age}
  }
  // A small lettuce bundle, then a spray of leaves on alternate landings.
  const harvest=(phase(turnBeat-7.502+4,8)-4)*p.seconds
  const ripe=solo*(1-tap)
  if(ripe>0&&harvest>=-.84&&harvest<.55){
    p.lettuce={center:leapToMouth(p,harvest+.84,true),size:ripe*gate(harvest,-.84,-.72,.37,.55)}
  }
  if(ripe>0&&harvest>.359&&harvest<1.47){
    p.leaves={t:harvest-.359,k:ripe*gate(harvest,.359,.451,1.11,1.47)}
  }
}

export function streetLionPose(a,height){
  const {time:t,beat:b,speed,distance,calm,variant=0,seed=0}=a
  const amp=calm?.38:1,solo=clamp(a.stop,0,1),seconds=60/(a.bpm||128)
  const age=a.age>=0&&a.age<4.86?a.age:99,side=a.side<0?-1:1,combo=!!a.combo&&age<4.86
  const tap=gate(age,0,.18,combo?4.47:2.77,combo?4.86:3.39)
  const banner=combo?gate(age,1.52,2.34,4.03,4.807):0
  const turnBeat=phase(b,8)
  const reach=gate(age,.233,.471,.574,.849)
  const bow=max(solo*gate(turnBeat,1.198,1.811,2.041,2.56)*(1-tap),
    combo?gate(age,4.157,4.415,4.528,4.857):gate(age,1.85,2.327,2.461,3.118))
  // The partners mirror the probing steps. The greens swap sides between
  // tosses, when the bundle is offstage and the change cannot be seen.
  const pairing=variant?-1:1
  const lead=(phase(b,16)<8?-1:1)*pairing
  const greenSide=(phase(b+4,16)<8?-1:1)*pairing
  const p={t,b,turnBeat,seconds,solo,variant,amp,age,side,combo,tap,banner,reach,bow,lead,greenSide,
    step:distance/1.006+seed*.023+variant*.257,stride:smooth(speed/.596),
    strong:phase(b+2,8)<4,landing:(phase(b+2,4)-2)*seconds}
  const world=space(a)
  const ground=(x,y)=>{
    if(!height)return 0
    const point=world(x,y),dz=height(point[0],point[1])-point[2]
    return Math.abs(dz)<.349?dz:0
  }
  const f=p.front=pair(p,false,ground)
  p.back=pair(p,true,ground)
  p.feet=f.feet.concat(p.back.feet)
  const d=seed*.715+variant*2.04
  const hunt=gate(age,0,.273,.471,.85)-.73*gate(age,1.2,1.76,1.842,2.021)
  const scan=.236*sin(2.52*t+d)+.119*sin(.52*t-1.17*d)
  const paw=gate(turnBeat,.24,.869,1.472,1.961)-gate(turnBeat,4.24,4.869,5.472,5.961)
  const huntGreens=gate(turnBeat,5.443,6.219,6.843,7.428)
  const sideLook=.311*sin(PI*.5*b)*pairing+.102*cos(.73*t+d)
  const gaze=mix(scan,mix(mix(sideLook,lead*paw,.846*max(paw,-paw)),.431*greenSide,huntGreens),solo)
  const turn=amp*((1-tap)*gaze+.477*hunt*side+.067*banner*sin(2.02*t))
  const beat=.5-.5*cos(tau*b)
  const lift=amp*(.046*beat+.021*sin(4.79*t+d)+.051*p.stride*sin(tau*p.step+2.47)
    +.106*solo*gate(turnBeat,4.37,5.12,5.407,5.914)*(1-tap)+.13*banner-.196*bow+.047*reach)
  const chest=f.floor+1.226+lift+1.33*f.jump-.204*f.coil-.157*f.impact
  const pitch=amp*(-.028-.07*cos(PI*b+d)+.313*gate(age,.09,.451,.624,.815)
    +.186*gate(age,1.14,1.41,1.646,2.07)-.382*bow-.079*banner)
    +.472*f.jump-.186*f.coil-.12*f.impact
  const roll=amp*(.076*cos(3.707*t+d)+.065*sin(PI*b)+.178*side*reach-.158*turn)
  const x=.441*f.hip[0]+.044*sin(turn)
  p.head=frame([x,.472+amp*(.027*sin(3.22*t)+.048*bow),max(f.floor+.86,chest)],-turn,pitch,roll)
  p.gaze=amp*clamp((1-tap)*1.44*gaze+side*hunt,-1,1)
  p.blink=1-max(gate(phase(t+.243*d,3.71),.819,.911,.942,1.071),.923*f.impact)
  p.jaw=clamp(.221+amp*(.339*beat+.104*sin(5.4*t)+.361*reach+.65*gate(age,.535,.757,.808,1.037)
    +.692*gate(age,1.083,1.244,1.347,1.591)+.37*solo*gate(turnBeat,6.794,7.324,7.46,7.842))-.16*bow,.07,1)
  p.bite=at(p.head,0,.414,-.155-.033*p.jaw)
  p.tail=amp*(.646*sin(4.43*t+d)+.287*sin(PI*b-.51)+.196*cos(2.21*t+d))
  gifts(p)
  return p
}
