import {around,portrait,ease} from './lens.js'
import {angle} from '../sim.js'

const torii={id:'torii',name:'海上鸟居',p:[0,-72,8.2],radius:13,height:13.8}
const arc=({pilot})=>pilot.use('curl',-1,torii)

export const flight=[
 // The Taiko bridge decks at z=7.75. Use the pilot's normal collision
 // field and wait until both wings and camera clear the arch before rising.
 {at:60,p:[46.3,17.84,2.30],yaw:0,form:'daily',air:true,landmark:'日常装　·　纸飞机',
  enter:({pilot})=>{pilot.wings=0},
  input:({t})=>({forward:t<1.34?0:.47,up:t<6.96?0:.79}),
  camera:({f,t})=>around(f.hero.p,-9+12*ease(t,0,4),4.58+.66*ease(t,5,10),
    .8-.54*ease(t,3,6)+.92*ease(t,8,10),.16+.51*ease(t,4,7),52,.64-.3*ease(t,6,9))},
 {at:71,p:[0,-57,16],yaw:17,form:'daily',air:true,forward:.76,up:.20,
  camera:({f,u})=>portrait(f,u,[38,5.9,3.47,.2,48,-.9],[-9,7.6,3.3,.21,48,1.18])},
 {at:82,p:[26,2,23],air:true,form:'daily',yaw:42,forward:.6,
  camera:({f,u})=>portrait(f,u,[129,5.5,.68,-.14,46,-.6],[184,3.35,.5,-.19,43,-.37])},
 {at:89,p:[-20,-23,11],air:true,yaw:162,grip:'carry',
  cues:[[2.6,'feather'],[5.6,'rise']],label:({t})=>t<2.4?'白色礼装':t<5.3?'流羽　·　滑翔':'云阶　·　爬升',
  camera:({f,t})=>portrait(f,ease(t,0,7.4),[12,2.86,.48,.24,43,.33],[141,5.34,1.42,.4,52,.56])},
 {at:98,p:[22,-15,7.2],air:true,yaw:180,cues:[[1.5,'tide']],forward:.66,landmark:'掠潮　·　低空滑行',
  camera:({f,u})=>portrait(f,u,[133,5.2,1.58,.02,48,.69],[179,4.58,.55,.21,50,.45])},
 {at:106,p:[13,-66,13.8],air:true,yaw:-115,cues:[[.3,arc],[8.14,'sit']],
  label:({t})=>t<7.7?'弦月　·　环绕鸟居':'空中侧坐',
  camera:({f,u,t})=>{
    const yaw=angle(f.hero.p,torii.p)
    const swing=ease(t,7.2,12.4)
    return around(f.hero.p,yaw+13-149*swing,5.8-2.68*swing,2.3-1.58*swing,-.68+.54*swing,51-10*swing,.9-.6*swing)
  }}
]
