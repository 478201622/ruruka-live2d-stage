// Purchases and affection still belong to the snack ledger. The tea room
// only remembers the display, the last thank-you per guest and unspent gifts.
import {dayKey,validDay} from '../stalls/omikuji.js'
import {snackById} from '../stalls/snacks.js'

const returns={
 ds_peeking:{coins:25,dango:1},arch_sketch:{capsule:1},
 mio_tea:{},tml_vase:{},star_chime:{coins:40}
}
export const emptyParlor=()=>({v:1,days:{},dish:'',dango:0,feed:0})
const whole=n=>Number.isSafeInteger(n)&&n>=0
const dishOK=(id,food)=>id===''||!!(snackById(id)&&food.orders[id])
export function checkParlor(value,food,escorted=false){
 if(value===undefined)return emptyParlor()
 const fail=()=>{throw Error('茶室回礼记录异常，已保留原有存档')}
 if(value?.v!==1||!value.days||typeof value.days!=='object'||Array.isArray(value.days))fail()
 const {dish,dango,feed}=value,days={}
 if(!whole(dango)||!whole(feed)||!dishOK(dish,food))fail()
 for(const [id,day] of Object.entries(value.days)){
   if(!Object.hasOwn(returns,id)||!validDay(day))fail()
   days[id]=day
 }
 if(dango>(escorted?1:0)&&!days.ds_peeking)fail()
 return {v:1,days,dish,dango,feed}
}
export function hostGuest(p,ev,today=dayKey()){
 const {id,day}=ev,s=p.parlor
 if(ev.op==='dish'){
   if(s.dish!==ev.before||!dishOK(id,p.food)||id===s.dish)return p
   return {...p,parlor:{...s,dish:id}}
 }
 if(ev.op!=='chat'||!Object.hasOwn(returns,id)||day!==today||
   !validDay(day)||s.days[id]>=day)return p
 const {coins=0,capsule=0,dango=0}=returns[id]
 if(![p.coins+coins,p.capsule+capsule,s.dango+dango].every(whole))return p
 return {...p,coins:p.coins+coins,capsule:p.capsule+capsule,
   parlor:{...s,dango:s.dango+dango,days:{...s.days,[id]:day}}}
}
export const nextFeed=p=>p.parlor.feed?'撒星砂鱼食 ×'+p.parlor.feed:'撒一撮鱼食'
export function feedTreat(p){
 return p.parlor.feed?{...p,parlor:{...p.parlor,feed:p.parlor.feed-1}}:p
}
export const extraBubbles=(p,day=dayKey())=>p.parlor.feed?'all':p.parlor.days.tml_vase===day?'sakura':''
