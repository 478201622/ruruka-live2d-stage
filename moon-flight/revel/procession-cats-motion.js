// All parts face +Y down the lane, including the ornaments on the lantern.
// Use only the sampled march and cue clocks so the reflection never lags.
import {add,blend,mix,smooth,unit} from '../sim.js'
import {at,frame,scale} from './choreo.js'
import {space,gate,tau} from './stagecraft.js'

const {sin,cos,floor,max,abs}=Math,cycle=x=>x-floor(x)
const stride=.548, support=.55

function legs(a,height,{torso,step,walk,reach,rise,jump,coinCenter,nod,tuck}){
  const feet=[],world=height&&space(a)
  for(const front of [false,true])for(const side of [-1,1]){
    // Each returning foot overtakes its ground contact by exactly one stride.
    // The hind paw lands just before its partner on the same flank.
    const t=cycle(step+(side>0?.5:0)-(front?.166:0))
    const u=max(0,(t-support)/(1-support)),swing=sin(Math.PI*u)**2
    const wave=front?max(0,reach*side):0
    const hold=front?rise:0,plant=1-wave-hold
    const fwd=stride*(support*.5-t+smooth(u))*walk*plant*(1-tuck)
    const x=side*(.102+.01*swing*walk+.107*wave+.009*hold)
    const y=(front?.179:-.179)*plant+fwd+(.302+.028*nod)*wave+coinCenter[1]*hold+.047*tuck
    let ground=0
    if(height){
      const [wx,wy]=world(x,y),dz=height(wx,wy)-a.p[2]
      if(abs(dz)<.14)ground=dz
    }
    const lift=jump+tuck*(front?.074:.102)+.072*walk*swing*plant+wave*(.299+.037*nod)+(coinCenter[2]-.044)*hold
    const paw=[x,y,.044+ground+lift]
    const hip=at(torso,side*.084,front?.146:-.146,-.017)
    const knee=add(blend(hip,paw,.52),[side*(.016+.068*wave),front?-.046:.056,-.039*(wave+hold)])
    feet.push({front,side,paw,knee,hip,ground,lift,wave,show:wave+hold})
  }
  return feet
}

export function kittenPose(a,height){
  const {index=0,seed=0,variant=index,distance,speed,time,beat=2*time,stop=0,side=1}=a
  const amp=a.calm?.36:1,step=distance/stride+.19*index,walk=smooth(speed/.44)*(1-stop)
  const idle=time*3.3+seed,breath=sin(idle),beatPhase=beat*Math.PI
  const active=a.age>=0&&a.age<5,age=active?a.age:0,combo=active&&a.combo
  const hello=active?gate(age,0,.29,combo?3.26:1.5,combo?4.27:2.54):0
  const count=cycle((beat-.71*index)/8)*8
  const beckon=gate(count,0,.66,2.22,3.24)-gate(count,4,4.66,6.22,7.24)
  const reach=mix(stop*beckon,combo?0:side,hello)
  const nod=mix(sin(beatPhase*2),sin(age*tau*2),hello)
  // The hop lasts just under one beat. The take-off and landing flinches
  // stay outside the free flight, with a reduced arc in calm mode.
  const jump=combo?amp*4.905*max(0,(age-.41)*(.89-age)):0
  const dip=combo?amp*(.049*gate(age,.07,.29,.31,.41)+.045*gate(age,.89,.972,1,1.22)):0
  const rise=combo?gate(age,.981,1.45,3.33,4.16):0
  const flash=combo?gate(age,1.23,1.62,3.13,3.67):0
  const tuck=combo?gate(age,.41,.613,.716,.89)*amp:0
  const sway=sin(step*tau)*walk,high=abs(reach)
  const bob=.006*breath+amp*(.012*walk*sin(2*step*tau)+.011*stop*cos(beatPhase))
  const torso=frame([amp*.014*sway-.021*reach,-.087*rise,.244+.035*high+.133*rise+jump-dip+bob],
    0,1.15*rise+.166*high+.034*sway+.18*tuck*sin(6.1*(.65-age)),.105*reach-.05*sway)
  const turn=amp*.14*sin(.745*idle)*(1-hello)+.49*side*hello+.26*stop*beckon*(1-hello)
  const head=frame(add(at(torso,0,.16,.136),[.046*turn,.027+.137*rise,.054+.008*breath]),
    -turn,.096+.117*hello+.037*nod*high+.053*rise,-.19*reach+.056*breath)
  const coinCenter=[0,.222,.38+.017*sin(beatPhase)+bob]
  const coin=flash?{...frame(coinCenter,(1-flash)*5.4*side,.065,.125*breath),size:flash}:null
  const feet=legs(a,height,{torso,step,walk,reach,rise,jump,coinCenter,nod,tuck})

  // A flexible bamboo crook moves with the saddle. Its short silk link
  // swings in two planes while the lamp keeps its own, gentler rotation.
  const saddle=at(torso,0,-.101,.126)
  // Leave room for the rabbit's upturned ear at the shortest vertical
  // projection of the link, including the crest of a running hop.
  const hook=[.023*amp*sin(idle)+.029*reach,-.023-.247*rise,1.188+jump-dip+bob]
  const bend=add(hook,[-.041,-.189,-.047])
  const wind=amp*(.23*sin(4.2*time+seed)+.09*sway+.37*hello*sin(7*age))
  const lag=amp*(.18*cos(idle)+.07*sway+.33*hello*cos(9*age))
  const lamp=frame(add(hook,scale(unit([wind,lag,-1]),.192)),.19*breath-.37*turn,.33*lag,-.42*wind)
  const tailRoot=at(torso,0,-.205,.018)
  const tail=t=>{
    const flick=amp*sin(4*time+seed-2*t)
    return blend(tailRoot,[(index===1?-1:1)*(.174+.1*flick)*sin(2.17*t),
      -.357-.156*sin(3.37*t),.205+.474*t+.078*flick*sin(2*t)+jump+.056*high-.133*rise],
      1-(1-t)**4)
  }
  const blink=gate(cycle((time+.371*seed)/3.8)*3.8,0,.061,.109,.18)
  const smile=combo?gate(age,.31,.43,.79,1.05):hello*gate(age,.72,.815,1.14,1.3)
  return {head,torso,feet,tail:Array.from({length:12},(_,i)=>tail(i/11)),saddle,bend,hook,lamp,
    jump,rise,coin,flash,blink,smile,hello,reach,variant,amp,idle,wind}
}
