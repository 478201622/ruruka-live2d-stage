// Prices, three bites and gift returns are replayable without a renderer or clock.
// A sealed parcel and the snack in hand are separate, including when they match.
import {hosts} from '../npc.js'
import {random} from '../sim.js'
import {giftStories,mintScene} from './snack-stories.js'

const item=(id,name,flavour,price,lines,likes)=>Object.freeze({
 id,name,flavour,price,lines:Object.freeze(lines),likes:Object.freeze(likes)
})
export const SNACKS=Object.freeze([
 item('mint_cone','チョコミントアイス','薄荷双球',18,['冰凉凉的薄荷味！','下面这球更甜呢。','啊，最后一小口脆筒~'],[]),
 item('sakura_taiyaki','夜桜たい焼き','樱花豆沙',22,['刚出炉还是烫的。','樱花豆沙刚好不腻。','连小鱼尾巴都吃干净啦。'],['tml']),
 item('candied_apple','りんご飴','脆皮糖衣',20,['咔嚓！糖衣脆脆的。','红彤彤的像花灯一样。','稍微沾到了一点糖呢。'],['arch']),
 item('seasalt_dango','海塩クリーム団子','咸甜软糯',20,['软糯糯的。','咸咸甜甜，像海边的晚风。','再来一串也可以哦。'],['ds']),
 item('osmanthus_jelly','金木犀の琥珀寒天','清爽桂花',24,['像把月光盛进小盏里。','清清爽爽的桂花香。','去风月间喝热茶正好。'],['hiakari-inori']),
 item('star_shaved_ice','星砂糖かき氷','汽水星糖',28,['是夏天星空的颜色。','柠檬汽水味好提神！','呼——好像有点冰到额头啦。'],['kirishima-mio','star_lan'])
])
export const snackById=id=>SNACKS.find(s=>s.id===id)
const residents=Object.keys(giftStories)
const known=npc=>typeof npc==='string'&&Object.hasOwn(giftStories,npc)&&Object.hasOwn(hosts,npc)
const favourite=npc=>SNACKS.find(s=>s.likes.includes(npc))
const stages=['熟稔','默契','挚友']
const milestones=['风物秘诀','取景提示','相约留痕']
const tips=['小费 +15 · 风物秘诀','小费 +20 · 扭蛋券 ×1','小费 +25 · 景点留痕','小费 +25 · 随机回礼']

export function giftWish(food,npc){
 if(!known(npc))return null
 const story=giftStories[npc],meal=favourite(npc)
 const {gifts=0,likes=0}=food?.friends?.[npc]||{}
 const tier=Math.min(3,likes+1)
 return {npc,name:hosts[npc][0],id:meal.id,dish:meal.name,price:meal.price,gifts,likes,tier,
   title:stages[tier-1],place:story.place,spot:story.spot,line:story.wish,
   tip:tips[Math.min(likes,3)],sight:story.sight}
}
export const giftWishes=food=>residents.map(npc=>giftWish(food,npc))
export function giftRecap(food,npc){
 const wish=giftWish(food,npc)
 if(!wish)return []
 const s=giftStories[npc]
 return s.lines.slice(0,wish.likes).map((lines,i)=>{
   // Mio takes her owl photos at the gate. Her knot is on the bridge.
   const atGate=npc==='kirishima-mio'&&i<2
   return {tier:i+1,title:stages[i],type:milestones[i],tip:s.hints[i],lines,
     spot:atGate?'gate':s.spot,place:atGate?'海上鸟居':s.place,sight:s.sight,note:i===2?s.note:''}
 })
}

// A given favourite count always produces the same extra. Retries and restored
// receipts cannot reroll it. No reward values enter through the UI.
export function giftThanks(id,npc,likes=0){
 const meal=snackById(id)
 if(!meal||!known(npc)||!whole(likes))return null
 const s=giftStories[npc],liked=meal.likes.includes(npc),mint=id==='mint_cone'
 const tier=liked?Math.min(3,likes+1):0,repeat=liked&&likes>=3
 let coins=liked?meal.price+10+5*tier:mint?20:15
 let capsule=tier===2?1:0,snack=0
 if(repeat){
   const gift=Math.floor(random(Math.imul(likes,0x9e3779b1)^residents.indexOf(npc))()*3)
   if(gift===0)capsule++
   else if(gift===1)snack++
   else coins+=30
 }
 const lines=mint?mintScene:!liked?['看到这份'+meal.name+'，想带给你尝尝。',s.other,
   '记住啦，下次给你带'+favourite(npc).name+'。']:
   repeat?['今天也给你留了最喜欢的'+meal.name+'。','还是熟悉的味道。收下这份小小的回礼吧！','下次见面，我们还坐老地方。']:s.lines[tier-1]
 return {coins,snack,capsule,tier,repeat,mint,liked,affection:liked?2:1,
   title:repeat?'挚友再会':mint?'薄荷分你一半':liked?stages[tier-1]:'尝点新口味',
   lines,text:lines[1],pose:s.pose,caption:s.caption,tip:liked?s.hints[tier-1]:'',
   note:tier===3?s.note:'',spot:s.spot,sight:s.sight}
}

const byDish=init=>Object.fromEntries(SNACKS.map(({id})=>[id,init(id)]))
const byFriend=init=>Object.fromEntries(residents.map(id=>[id,init(id)]))
export function emptyFood(){
 return {v:1,seq:0,held:null,gift:null,served:0,
   orders:byDish(()=>0),friends:byFriend(()=>({gifts:0,likes:0}))}
}
const bad=()=>{throw Error('祭典小吃记录有误，已保留当前进度')}
const whole=n=>Number.isSafeInteger(n)&&n>=0
const record=(o,length)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===length
export function checkFood(raw){
 if(raw===undefined)return emptyFood()
 if(!raw||raw.v!==1||!whole(raw.seq)||!whole(raw.served)||
    !record(raw.orders,SNACKS.length)||!record(raw.friends,residents.length))bad()
 const {seq,served,held,gift}=raw
 if(held!==null&&(!snackById(held?.id)||!whole(held.bites)||held.bites>=3))bad()
 if(gift!==null&&!snackById(gift?.id))bad()
 // Count each buy, bite and handoff. Never reconstruct an arbitrary payout
 // or extra food from a partial record during import.
 let purchases=0,given=0
 const free={}
 const orders=byDish(id=>{
   const n=raw.orders[id]
   const left=n-Number(held?.id===id)-Number(gift?.id===id)
   if(!whole(n)||left<0)bad()
   free[id]=left
   purchases+=n
   return n
 })
 const friends=byFriend(npc=>{
   const f=raw.friends[npc]
   if(!whole(f?.gifts)||!whole(f.likes)||f.likes>f.gifts)bad()
   given+=f.gifts
   const favourite=SNACKS.find(s=>s.likes.includes(npc))
   if((free[favourite.id]-=f.likes)<0)bad()
   return {gifts:f.gifts,likes:f.likes}
 })
 if(purchases!==served+given+Number(!!held)+Number(!!gift)||
    seq!==purchases+served*3+(held?.bites||0)+given)bad()
 return {v:1,seq,orders,served,friends,held:held&&{id:held.id,bites:held.bites},gift:gift&&{id:gift.id}}
}

export function stepFood(purse,event){
 const p=purse.food??emptyFood()
 const {action,id,seq,slot,pay,npc}=event
 if(seq!==p.seq||!Number.isSafeInteger(seq+1))return purse
 const meal=snackById(id)
 if(!meal)return purse
 const food={...p,seq:seq+1}
 if(action==='buy'){
   if(!['held','gift'].includes(slot)||p[slot]||!['coins','snack','dango'].includes(pay))return purse
   const cost=pay==='coins'?meal.price:1
   const special=pay==='dango',have=special?purse.parlor?.dango:purse[pay]
   if(!whole(have)||have<cost||special&&id!=='seasalt_dango')return purse
   food[slot]=slot==='held'?{id,bites:0}:{id}
   food.orders={...p.orders,[id]:p.orders[id]+1}
   if(special)return {...purse,parlor:{...purse.parlor,dango:have-1},food}
   return {...purse,[pay]:have-cost,food}
 }
 if(action==='bite'&&p.held?.id===id){
   const bites=p.held.bites+1
   food.held=bites<3?{id,bites}:null
   if(!food.held)food.served++
   return {...purse,food}
 }
 if(action==='give'&&p.gift?.id===id){
   if(!known(npc))return purse
   const f=p.friends[npc],thanks=giftThanks(id,npc,f.likes)
   if(!thanks||!whole(purse.coins+thanks.coins)||
      !whole(purse.capsule+thanks.capsule)||!whole(purse.snack+thanks.snack))return purse
   food.gift=null
   food.friends={...p.friends,[npc]:{gifts:f.gifts+1,likes:f.likes+Number(thanks.liked)}}
   return {...purse,coins:purse.coins+thanks.coins,capsule:purse.capsule+thanks.capsule,
     snack:purse.snack+thanks.snack,food}
 }
 return purse
}
