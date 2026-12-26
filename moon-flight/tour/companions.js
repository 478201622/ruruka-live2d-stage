import {around,portrait,ease} from './lens.js'
import {blend,coords} from '../sim.js'

const point=a=>[a.x,a.y,a.z]
export async function meet(scene,key,follow=false){
 const {w,sky:{decor}}=scene
 const stop=decor.street.stops.find(q=>q.key===key)
 if(!follow)w.place(stop.p,stop.yaw)
 decor.street.locate(stop.p,key,stop.yaw)
 const actor=await decor.street.arrive(key)
 if(!actor)return
 scene.guest=actor
 if(follow)decor.follow(w,actor)
}
function together({f,guest,sky},yaw,r,h,bias=0){
 const actor=sky.decor.companion.actor||guest
 const center=actor?blend(f.hero.p,coords(point(actor),0,0,0,.97),.5):f.hero.p
 return around(center,yaw,r,h,-.13,43,bias)
}
const blue=scene=>meet(scene,'pixie',true)
const townBell=n=>({sound},quiet)=>{if(!quiet)sound.play('bell',n)}
const join=({sky,w,guest})=>{if(guest)sky.decor.follow(w,guest)}
const greet=({sky,w})=>{w.gesture('wave');sky.decor.street.react('pixie','hello')}

export const companions=[
 {at:120,air:true,p:[58,29.82,12.5],yaw:-90,weather:'lantern_rain',
  input:({t})=>({forward:.45*(1-ease(t,1.8,4.2))}),
  camera:({f,u})=>portrait(f,u,[-59,7.6,4.6,-.42,47,-.71],[-110,5.4,1.12,.22,44,.92])},
 {at:130,site:'chime',p:[42.23,30.32],weather:'lantern_rain',landmark:'太鼓桥　·　轻敲风铃',
  cues:[[1.8,'point'],[5.7,({w,spot})=>{w.interact(spot);w.event.choice=0}],[6.2,townBell(0)],[7.04,townBell(1)],[7.85,townBell(2)],[10.4,'wave']],
  camera:({f,u})=>portrait(f,u,[-98,3.26,.83,.19,48,-.36],[-76,2.55,.85,.66,48,.19])},
 {at:144,p:[-81.3,116.21],enter:scene=>meet(scene,'pixie'),landmark:'樱渡北阶　·　遇见蓝精灵',
  cues:[[4.5,greet],[8.4,'point'],[11,join]],
  camera:scene=>together(scene,-58-30*scene.u,4.64-1.45*scene.u,1.24-.79*scene.u)},
 {at:157,p:[-81.3,116.21],yaw:180,enter:blue,landmark:'邀请旅伴　·　一起逛逛',
  input:({t})=>({forward:t<8?1:0}),
  camera:scene=>together(scene,-6+12*scene.u,4.32,.62)},
 {at:168,site:'sakura',yaw:180,enter:blue,landmark:'霞樱汀　·　摇落夜樱',
  cues:[[1,'think'],[4,'@sakura'],[9,'peace']],
  camera:scene=>together(scene,-18+30*scene.u,4.4-1.25*scene.u,.48+.04*scene.u)}
]
