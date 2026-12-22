// Two street floats. Unlike the stage acts, their front is local +Y.
// All mechanical motion is sampled, including when the view is reflected.
import {clamp,smooth} from '../sim.js'
import {space,tau,gate} from './stagecraft.js'
import {ink,lemon,ice} from './curio-craft.js'
import {carriage,wheelRadius} from './procession-float-carriage.js'
import {lotus,scatter} from './procession-float-lotus.js'
import {automaton} from './procession-float-bird.js'

const {sin,cos,min}=Math
const lacquer=[
  {
    wood:[.132,.008,.025],red:[.684,.021,.052],enamel:[1.315,.063,.114],
    shade:[.437,.016,.088],silk:[1.98,.189,.526],edge:[2.76,1.221,1.47],
    breast:[1.66,1.326,1.156],plume:[1.164,.773,.693],tips:[.064,.026,.078],
    lamp:[2.428,.531,.132],fire:[2.8,.633,.384],jewel:lemon
  },
  {
    wood:[.014,.046,.123],red:[.013,.245,.309],enamel:[.012,.696,.641],
    shade:[.028,.131,.448],silk:[.079,1.351,1.534],edge:[1.241,2.528,2.986],
    breast:[.046,.476,.538],plume:[.016,.7,.75],tips:[.018,.034,.12],
    lamp:[.43,1.825,2.247],fire:[.158,1.17,2.175],jewel:ice
  }
]

// The road drives the wheel shafts. The lift, feather rack and beak run
// on a separate eight-beat cam, even at a standstill.
export function floatPose(a){
  const age=a.age,stop=smooth(a.stop)
  const motion=a.calm?.32:1
  const lightUp=gate(age,0,.39,3.11,4.81)
  const flight=a.combo?gate(age,.36,1.11,3.63,4.75):0
  const b=a.beat*tau,arch=cos(b/8),flap=cos(b/4)
  const pulse=(.5+.5*cos(b))**4
  const wing=1.068+.055*flap*motion+stop*(.467+.052*arch*motion)+.076*lightUp
  // On narrow streets tuck the primaries a little deeper under the eaves.
  const clearance=clamp(a.clearance??1.7,.95,1.7)
  const spread=min(clearance-.047-.04*smooth((1.25-clearance)/.22),wing)
  const turn=motion*(.48*sin(b/8+.66)+.047*sin(b/2)+.46*a.side*lightUp)
  const open=clamp(.213+.041*flap*motion+stop*(.488+.086*arch*motion)+.185*lightUp,0,1)
  const z=2.163+.308*stop+.051*lightUp+motion*(.032*flap+.014*sin(b/2))
  const wind=(a.seed||0)*.19+a.time*motion
  return {wheel:-a.distance/wheelRadius,z,open,turn,spread,age,flight,lightUp,wind,
    stop,motion,flap,pulse,arch,b,side:a.side,speed:a.speed}
}

export function drawFloat(g,a){
  const mirror=!!g.view.mirror
  const tier=min(a.tier,mirror?0:a.far?1:a.light?2:3)
  const at=space(a),blue=a.variant===1
  const lights=[]
  const ground=(x,y)=>{
    if(!g.city?.height)return 0
    const p=at(x,y)
    return clamp(g.city.height(p[0],p[1])-p[2],-.13,.073)
  }
  const s={...floatPose(a),blue,tier,dye:lacquer[+blue],ground,
    tri:(p,q,r,c,k)=>g.tri(at(...p),at(...q),at(...r),c,k),
    quad:(p,q,r,t,c,k)=>g.quad(at(...p),at(...q),at(...r),at(...t),c,k),
    line:(p,q,w,c,k)=>g.line(at(...p),at(...q),w,c,k),
    halo:(p,r,c,k)=>{if(!mirror&&k>.002)lights.push([at(...p),r,c,k])}
  }
  const wheels=carriage(s)
  lotus(s)
  automaton(s)
  g.flush(0)
  if(!mirror){
    g.disk(at(0,0,.009),at.dir(.983,0),at.dir(0,1.51),ink,.67)
    if(tier>0)for(const [x,y,z] of wheels){
      g.disk(at(x,y,z+.011),at.dir(.24,0),at.dir(0,.356),ink,.74)
    }
    scatter(s)
  }
  g.flush(1)
  if(!mirror)for(const light of lights)g.glow(...light)
  g.flush(2)
}
