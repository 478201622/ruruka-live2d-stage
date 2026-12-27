import {around,portrait,ease,look} from './lens.js'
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
async function withAnna(s,follow=true){
 const {memories}=s.sky.world.data.invitation
 const old=memories.anna
 memories.anna={...old,wheel:true}
 s.release=()=>{if(old)memories.anna=old;else delete memories.anna}
 await meet(s,'anna',follow)
}
const townBell=n=>({sound},quiet)=>{if(!quiet)sound.play('bell',n)}
const join=({sky,w,guest})=>{if(guest)sky.decor.follow(w,guest)}
const greet=({sky,w})=>{w.gesture('wave');sky.decor.street.react('anna','wave')}

export const companions=[
 {at:120,form:'daily',air:true,p:[58,29.82,12.5],yaw:-90,weather:'lantern_rain',
  input:({t})=>({forward:.45*(1-ease(t,1.8,4.2))}),
  camera:({f,u})=>portrait(f,u,[-59,7.6,4.6,-.42,47,-.71],[-110,5.4,1.12,.22,44,.92])},
 {at:130,form:'daily',site:'chime',p:[42.23,30.32],weather:'lantern_rain',landmark:'太鼓桥　·　轻敲风铃',
  cues:[[1.8,'point'],[5.7,({w,spot})=>{w.interact(spot);w.event.choice=0}],[6.2,townBell(0)],[7.04,townBell(1)],[7.85,townBell(2)],[12.07,'wave']],
  camera:({f,u})=>portrait(f,u,[-98,3.26,.83,.19,48,-.36],[-76,2.55,.85,.66,48,.19])},
 {at:144,form:'daily',p:[-1.91,10.7],enter:scene=>withAnna(scene,false),landmark:'风车与樱影　·　安娜',
  cues:[[4.5,greet],[11.98,({sky})=>sky.decor.street.react('anna','show')],[16.81,join]],
  camera:scene=>scene.t<10.98?
    together(scene,170+13*scene.u,3.4-.34*scene.u,.48,.07):
    together(scene,214+14*scene.u,3.07,.32,.07)},
 {at:162,form:'daily',p:[-1.91,10.7],yaw:180,enter:withAnna,landmark:'邀请旅伴　·　一起逛逛',
  input:({t})=>({forward:t>1.45?1:0}),
  camera:({w,f,t})=>look([-1.57,13.45,8.36],coords(f.hero.p,180,.66,.33,-.16),54)},
 {at:168,form:'daily',site:'sakura',yaw:180,enter:withAnna,landmark:'霞樱汀　·　摇落夜樱',
  cues:[[1,'think'],[4,'@sakura'],[9,'peace']],
  camera:scene=>together(scene,-18+30*scene.u,4.4-1.25*scene.u,.48+.04*scene.u)}
]
