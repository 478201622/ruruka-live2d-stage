import {portrait,look,ease,around} from './lens.js'
import {coords,angle,clamp} from '../sim.js'
import {marketSites,marketCamera} from '../stalls/registry.js'
import {reserveParty} from '../social/tea-party.js'
import {stepPurse} from '../town/purse.js'
import {project} from '../sky.js'
import {claimPin} from './inputs.js'

const cone='mint_cone'
function order(purse,action){
 return stepPurse(purse,{op:'food',action,id:cone,seq:purse.food.seq,slot:'held',pay:'snack'})
}
function outfit(s){
 s.result=s.previous??claimPin()
 s.sky.setPrizes(s.result)
 s.release=()=>s.sky.setPrizes(null)
}
function booth(s){
 outfit(s)
 const {sky,w}=s
 s.site=marketSites(sky.town.paths).snack
 w.place(s.site.p,s.site.facing)
 s.release=()=>{sky.town.setMarket(null);sky.setPrizes(null)}
}
function buy(s,quiet){
 const {sky:{town}}=s
 s.result=order(s.result,'buy')
 town.setMarket({active:'snack',time:4})
 town.marketPulse({key:'snack',item:cone})
 s.w.gesture('point')
 if(!quiet)s.sound.play('pin')
}
function taste(s){
 outfit(s)
 if(!s.result.food.held)s.result=order(s.result,'buy')
 s.sky.setPrizes({...s.result,food:s.result.food.held})
}
function bite(s,quiet){
 const next=order(s.result,'bite')
 if(next===s.result)return
 s.result=next
 s.sky.setPrizes({...next,food:next.food.held})
 if(!quiet){
   s.sky.biteSnack(next.food.held||{id:cone,bites:3})
   s.sound.play('pin')
 }
}
async function tea(s){
 outfit(s)
 const {sky:{decor,world},screen:{moment},w}=s
 const {river}=decor.table.sites
 const p=coords(river.p,river.yaw,-.36,1.78)
 for(const id of ['anna','pixie','moongirl']){
   world.data.tea.party=reserveParty(world.data,{op:'invite',id})
 }
 w.place(p,angle(p,river.seats[0].base),null,river.yaw)
 decor.locate(w,true)
 const {bodies}=decor.table.current
 decor.street.locate(w.p,null,river.yaw,bodies)
 await Promise.all(bodies.map(id=>decor.street.arrive(id)))
 moment.className='talk'
 moment.replaceChildren(document.createElement('b'),document.createElement('span'))
 s.release=()=>{
   delete world.data.tea.party
   decor.locate(w,true)
   moment.hidden=true;moment.className='';moment.replaceChildren();moment.removeAttribute('style')
   s.sky.setPrizes(null)
 }
}
function chat({f,t,sky,screen:{moment}}){
 const {line,guests}=f.party
 moment.hidden=true
 if(!line||t<7)return
 const speaker=guests.find(q=>q.id===line.id)
 const at=project(sky.view,coords(speaker.seat.base,0,0,0,1.74))
 if(!at||at.x<0||at.x>innerWidth)return
 moment.firstChild.textContent=speaker.name
 moment.lastChild.textContent=line.text
 moment.hidden=false
 const edge=moment.offsetWidth*.5+17
 moment.style.left=clamp(at.x,edge,innerWidth-edge)+'px'
 moment.style.top=clamp(at.y-11,innerHeight*.23+moment.offsetHeight*.5,innerHeight*.52)+'px'
}
function tableView({f,t}){
 const {site}=f.party
 const focus=coords(site.p,site.yaw,1.13,.31,1.02)
 if(t<10.4)return around(focus,site.yaw-5+t,5.63-t*.09,1.52-t*.058,.19,47)
 if(t<20.8){
   const center=coords(site.p,site.yaw,2.34,.69,1.22)
   return around(center,site.yaw+12-1.6*(t-10.4),3.85,.27,.04,40)
 }
 return around(focus,site.yaw+4-9*ease(t,20.8,32),4.74+.046*(t-20),1.04+.047*(t-20),.24,44)
}
export const sweets=[
 {at:300,p:[-22.63,49.21],yaw:180,enter:outfit,landmark:'月見亭　·　寻找甜味的来源',
  cues:[[.1,'think']],input:({t})=>({forward:t>2.43&&t<5.1?.81:0}),
  camera:({f,u})=>portrait(f,u,[23,2.76,.43,.14,43,.31],[-26,3.52,.51,.04,42,-.27])},
 {at:307,enter:booth,cues:[[4,buy]],before:({sky,t})=>sky.town.setMarket({active:'snack',time:t,item:cone}),
  camera:({site,ratio,t})=>t<3.45?marketCamera(site,ratio):look(site.toWorld(.63,1.76,-1.94),site.toWorld(.22,1.15,-.36),42),
  label:({t})=>t<4?'小吃摊　·　选一份甜点':'小吃券　× 1'},
 {at:314,p:[-23.26,44.2],yaw:135,enter:taste,landmark:'チョコミントアイス　·　薄荷双球',
  cues:[[5.37,bite],[8.01,bite],[10.33,bite]],
  camera:({f,u})=>portrait(f,u,[-73,2.31,.16,.25,41,.19],[-14,1.85,.22,.28,38,-.12])},
 {at:327,enter:tea,before:({sky,f,w})=>sky.decor.table.frame(f,w.time),after:chat,
  landmark:'月读川床　·　三人茶席',cues:[[1,'wave'],[8,'peace'],[22.41,'think'],[29,'wave']],camera:tableView}
]
