import {around,pass,portrait,ease} from './lens.js'
import {mix} from '../sim.js'

export const opening=[
 {at:0,site:'gate',camera:({u})=>pass(u,[-27,-109,31],[-10,-88,12],[3,-38,5],[1,-55,5],48)},
 {at:11,site:'gate',yaw:0,cues:[[2,'wave'],[9.2,'peace']],landmark:'海上鸟居',
  camera:({f,u})=>portrait(f,u,[160,4.65,.42,-.12,42,.49],[191,2.82,.13,.09,42,.3])},
 {at:23,site:'gate',yaw:0,cues:[[2,'think'],[7,'promise']],
  camera:({f,u})=>portrait(f,u,[193,2.04,.09,.20,38,-.25],[165,1.88,-.03,.26,38,-.14])},
 {at:34,site:'glow',yaw:180,cues:[[4,'@glow']],landmark:'表参道　·　放飞心愿灯',
  camera:({f,u,t})=>around(f.hero.p,177+11*u,3.4+u,1.03+u,-.11+1.04*ease(t,4,10),46,.22)},
 {at:47,site:'glow',yaw:0,forward:1,sprint:true,landmark:'跑步　·　Shift',
  camera:({f,u})=>portrait(f,u,[-9,4.2,.99,-.12,49,.24],[4,4.5,.84,-.18,51,-.36])}
]
