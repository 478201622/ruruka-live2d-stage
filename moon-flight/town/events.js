import {readProgress,nightProgress} from './night-note.js'
import {dailyCards} from '../photo/viewfinder.js'
import {dayKey,dailySign} from '../stalls/omikuji.js'
import {defaultSeason,bySeason} from '../atmosphere/seasons.js'
import {weatherAt,bySky} from '../atmosphere/weather.js'
import {byId} from '../trinkets/catalog.js'
import {snackById} from '../stalls/snacks.js'

// The title can display a tiny read-only snapshot without opening the world
// database. A purchase always goes through the single IndexedDB transaction.
const key='moon.townlife.v1'
function journalSummary(q){
 const amount=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max?n:0
 return {
   parcel:q?.parcel===true,room:q?.room===true,letter:q?.letter===true,
   adventures:amount(q?.adventures,6),bonded:amount(q?.bonded,6),wild:amount(q?.wild,24),moments:amount(q?.moments,12),
   stamps:q?.day===dayKey()?amount(q.stamps,3):0
 }
}
export function titleRecord(){
 try{
   const q=JSON.parse(localStorage.getItem(key))
   if(q?.schema===1&&q.source==='moon.world.v1'&&Number.isSafeInteger(q.coins)&&Number.isSafeInteger(q.vouchers?.gacha))
     return {coins:q.coins,...(q.afterDark?{afterDark:readProgress(q.afterDark)}:{}),progress:journalSummary(q.progress),sign:q.fortune?.dateKey===dayKey()?q.fortune.tier:'',tickets:q.vouchers.gacha,
       snack:Number.isSafeInteger(q.vouchers.snack)?q.vouchers.snack:0,
       season:typeof q.season==='string'&&Object.hasOwn(bySeason,q.season)?q.season:defaultSeason,
       ...(Number.isSafeInteger(q.weather?.until)&&q.weather.until>Date.now()&&typeof q.weather.lock==='string'&&Object.hasOwn(bySky,q.weather.lock)?{temporarySky:true}:{}),
       sky:weatherAt(Number.isSafeInteger(q.weather?.until)&&typeof q.weather.lock==='string'&&Object.hasOwn(bySky,q.weather.lock)?q.weather:{})}
 }catch{}
 return null
}
export function rememberNight(world){
 if(world.warning)return
 const p=world.data.purse
 try{
   const raw=localStorage.getItem(key)
   if(raw){
     const old=JSON.parse(raw)
     if(old?.source!=='moon.world.v1'||old.revision>world.revision)return
   }
   localStorage.setItem(key,JSON.stringify({
     schema:1,source:'moon.world.v1',revision:world.revision,coins:p.coins,
     afterDark:nightProgress(world.data),
     setpieces:p.setpieces,
     progress:{adventures:Object.keys(p.setpieces?.done||{}).length,day:dayKey(),wild:Object.keys(p.book.best).length,
       stamps:dailyCards(p.cards).filter(id=>p.cards.stamps[id]).length,
       bonded:Object.values(p.food.friends).filter(i=>i.likes>0).length,parcel:!!p.food.gift,
       room:world.data.tea.branch==='delivered',moments:Object.keys(p.vignettes.done).length,
       letter:!!p.boats.letter&&!p.boats.answered},
     season:p.season,weather:{lock:p.weather.lock,until:p.weather.until},
     vouchers:{snack:p.snack,gacha:p.capsule},fortune:{dateKey:p.lot.day,tier:p.lot.tier},
     trinkets:p.owned.filter(t=>byId[t]),equippedTrinkets:{head:p.head,hand:p.food.held?.id||p.hand,aura:p.aura}
   }))
 }catch{}
}
export function publishNight(world,prev,e){
 const p=world.data.purse
 rememberNight(world)
 const send=(type,detail)=>window.dispatchEvent(new CustomEvent('town:'+type,{detail}))
 if(prev.coins!==p.coins)send('coin',{delta:p.coins-prev.coins,balance:p.coins,reason:e.op||e.type})
 for(const slot of ['head','hand','aura']){
   const now=slot==='hand'?p.food.held?.id||p.hand:p[slot]
   const old=slot==='hand'?prev.food.held?.id||prev.hand:prev[slot]
   if(old!==now)send('trinket-change',{slot,id:now||null})
 }
 if(e.type==='purse'||e.type==='pond'){
   const stall=e.type==='pond'?'scoop':({food:'snack',shot:'shoot',sign:'omikuji',spin:'capsule',trail:'chime',sand:'shore',tide:'shore',snap:'photo',setpiece:'adventure'})[e.op]||'market'
   const reward=(kind,id,label)=>send('stall-reward',{stall,kind,id,label})
   if(e.op==='setpiece'&&p.setpieces.seq!==prev.setpieces.seq)send('setpiece',{id:e.id,...p.setpieces.done[e.id]})
   if(e.op==='sign')reward('fortune',p.lot.tier,dailySign(p,e.day).title)
   if(e.action==='buy')reward('snack',e.id,snackById(e.id).name)
   if(e.op==='spin'&&!byId[p.lot.last])reward('capsule',p.lot.last,p.lot.last==='coins'?'星币礼袋':p.lot.last==='snack'?'小吃免费券':'染色贴纸')
   for(const id of p.owned)if(!prev.owned.includes(id))reward('item',id,byId[id]?.name||'祭典金铃熊')
   if(p.capsule>prev.capsule)reward('ticket','capsule','扭蛋券')
   if(e.op==='shot'&&p.snack>prev.snack)reward('ticket','snack','小吃免费券')
   if(e.op==='catch'&&world.data.pond.bag)reward('fish',world.data.pond.bag.id,world.data.pond.bag.name)
 }
}
