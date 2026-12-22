import {solveArm} from './gestures.js'
import {xyz,clamp} from './water3d-guns.js'
const {sin,cos}=Math,unit=.00192
const dot=(v,m,i)=>v[0]*m[i]+v[1]*m[i+1]+v[2]*m[i+2]
const inverse=(m,v)=>[dot(v,m,0),dot(v,m,4),dot(v,m,8)]
// The glTF uses +Y up with the shoulder 97 drawing units above Body.
// Convert the trigger and foregrip from the same world transform as the jet.
export function gunArm(side,gun,owns,root,body,scale=1,press=0,follow=false,daily=false){
 // The free camera allows steep dives and a sideways low carry. Keep the
 // wrist aligned to the grip under both pitch and yaw at those angles.
 const aligned=follow&&owns
 const goal=aligned?gun.point(-.052*scale,0,-side*.017*scale):owns?gun.grip:gun.point(.083,.016,-.032)
 const p=inverse(root,xyz(goal).map((v,i)=>(v-root[i+12])/(scale*scale)))
 // Rest the foregrip on the palm. The everyday puff sleeve needs the
 // supporting elbow farther out, especially while lowering a long gun.
 const support=daily&&!owns
 const wrist=[p[0]/unit+(aligned?0:owns?side*11:support?26:14),p[1]/unit-97,p[2]/unit-(aligned?0:29)]
 const shoulder=[side*63,0,-18],d=Math.hypot(...wrist.map((x,i)=>x-shoulder[i]))
 for(let i=0;i<3;i++)wrist[i]=shoulder[i]+(wrist[i]-shoulder[i])*clamp(d,12,209)/(d||1)
 const x=sin(gun.yaw),y=cos(gun.yaw),c=cos(gun.pitch)
 const ahead=aligned?inverse(root,[x*c,y*c,.08+sin(gun.pitch)]):inverse(body,owns?[0,.08+sin(gun.pitch),cos(gun.pitch)]:[-.78,.19,.72])
 const normal=aligned?inverse(root,[side*y,-side*x,0]):inverse(body,owns?[-side,0,0]:[.19,1,-.02])
 const pole=support?[1.52,-.83,.52]:0
 return {...solveArm(side,wrist,ahead,normal,false,pole),val:[.19,.52-.17*press,.14,.14,.17]}
}
