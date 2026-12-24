// Prices, three bites and gift returns are replayable without a renderer or clock.
// A sealed parcel and the snack in hand are separate, including when they match.
import {hosts} from '../npc.js'

const item=(id,name,price,lines,likes)=>Object.freeze({
 id,name,price,lines:Object.freeze(lines),likes:Object.freeze(likes)
})
export const SNACKS=Object.freeze([
 item('mint_cone','薄荷双球冰淇淋',18,['冰凉凉的薄荷味！','下面这球更甜呢。','啊，最后一小口脆筒~'],[]),
 item('sakura_taiyaki','夜樱鲷鱼烧',22,['刚出炉还是烫的。','樱花豆沙刚好不腻。','连小鱼尾巴都吃干净啦。'],['tml']),
 item('candied_apple','焦糖红苹果',20,['咔嚓！糖衣脆脆的。','红彤彤的像花灯一样。','稍微沾到了一点糖呢。'],['arch']),
 item('seasalt_dango','海盐奶霜团子',20,['软糯糯的。','咸咸甜甜，像海边的晚风。','再来一串也可以哦。'],['ds']),
 item('osmanthus_jelly','桂花琥珀茶冻',24,['像把月光盛进小盏里。','清清爽爽的桂花香。','去风月间喝热茶正好。'],['hiakari-inori']),
 item('star_shaved_ice','星糖琉璃刨冰',28,['是夏天星空的颜色。','柠檬汽水味好提神！','呼——好像有点冰到额头啦。'],['kirishima-mio','star_lan'])
])
export const snackById=id=>SNACKS.find(s=>s.id===id)
const greetings={
 tml:['哇，带着樱花香！下次我给你摘新鲜雏菊。','花瓣差点飘进纸袋了。谢谢你，等我把这朵雏菊别好。','wave','春天的风一直留在这里呢。'],
 arch:['好闪亮！拍张拿糖苹果的照片一定超可爱！','还没拆开，就闻到小吃摊的香味了。你也尝过了吗？','peace','嘿嘿，这次要把星星也框进来！'],
 ds:['海盐和奶霜！这就是我给小鲸灯起的名字呀！','小鲸灯也凑过来了，我替它说一声谢谢！','thumb','拍完这张，我们去买海盐团子吧？'],
 'hiakari-inori':['谢谢你记得我的口味，这盏位置一直给你留着。','赶路辛苦了。我正好泡了新茶，一起坐坐吧。','promise','能这样并排吹吹夜风，真好。'],
 'kirishima-mio':['哇，柠檬汽水味的星星！趁冰还没化，来和潮水合个影吧！','岸上的风有点凉，吃上一口就有力气巡桥了。','point','看潮水涨起来了，快按快门！'],
 star_lan:['耶，连刨冰上都有星河！来，一起拍下这一刻吧！','光看你提着小纸袋走过来，我就忍不住笑了。','rally','准备好啦，和下一朵花火一起笑！']
}
const residents=Object.keys(greetings)
const known=npc=>typeof npc==='string'&&Object.hasOwn(greetings,npc)&&Object.hasOwn(hosts,npc)

export function giftThanks(id,npc){
 const snack=snackById(id)
 if(!snack||!known(npc))return null
 const liked=snack.likes.includes(npc)
 const [favourite,ordinary,pose,caption]=greetings[npc]
 return {coins:id==='mint_cone'?20:liked?snack.price:10,liked,affection:liked?2:1,
   text:liked?favourite:ordinary,pose,caption}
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
   if(!['held','gift'].includes(slot)||p[slot]||!['coins','snack'].includes(pay))return purse
   const cost=pay==='snack'?1:meal.price
   if(!whole(purse[pay])||purse[pay]<cost)return purse
   food[slot]=slot==='held'?{id,bites:0}:{id}
   food.orders={...p.orders,[id]:p.orders[id]+1}
   return {...purse,[pay]:purse[pay]-cost,food}
 }
 if(action==='bite'&&p.held?.id===id){
   const bites=p.held.bites+1
   food.held=bites<3?{id,bites}:null
   if(!food.held)food.served++
   return {...purse,food}
 }
 if(action==='give'&&p.gift?.id===id){
   const thanks=giftThanks(id,npc)
   if(!thanks||!whole(purse.coins+thanks.coins))return purse
   const f=p.friends[npc]
   food.gift=null
   food.friends={...p.friends,[npc]:{gifts:f.gifts+1,likes:f.likes+Number(thanks.liked)}}
   return {...purse,coins:purse.coins+thanks.coins,food}
 }
 return purse
}
