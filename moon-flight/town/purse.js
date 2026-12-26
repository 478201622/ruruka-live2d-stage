// A shot, its knockdown and its rewards share one world revision. Persist just
// the inputs of the unfinished ticket, never a hit or a payout supplied by the UI.
import {RANGE_SHOTS,RANGE_FEE,rangeRound,shootTarget,rangeRewards} from '../stalls/shooting.js'
import {emptyLot,checkLot,drawSign,spin,bonus} from '../stalls/omikuji.js'
import {emptyFood,checkFood,stepFood,giftThanks} from '../stalls/snacks.js'
import {freshCards,checkCards,swapCard,stampCard} from '../photo/viewfinder.js'
import {defaultSeason,checkSeason,setSeason} from '../atmosphere/seasons.js'
import {freshWeather,checkWeather,observeWeather,wishWeather} from '../atmosphere/weather.js'
import {checkBook,emptyBook,stepBook,validShot} from '../photo/book.js'
import {prizeSlots,collect,slots} from '../trinkets/catalog.js'

import {checkParlor,emptyParlor} from '../fugetsu/hosting.js'
import {emptyVignettes,checkVignettes,claimVignette} from '../social/vignettes.js'
import {emptySetpieces,checkSetpieces,settleSetpiece} from '../play/chase-book.js'
import {emptyBoats,checkBoats,stepBoats} from '../social/boats.js'
import {freshOutdoors,checkOutdoors,stepOutdoors} from '../toys/outdoors.js'

export {prizeSlots}
export const riverThanks={gold:18,sakura:28,ink:34,koi:55,moon:85,star:130,mirror:130}
export const emptyPurse=()=>({v:1,coins:120,snack:1,capsule:0,owned:[],head:'',hand:'',aura:'',lot:emptyLot(),food:emptyFood(),book:emptyBook(),weather:freshWeather(),season:defaultSeason,cards:freshCards(),outdoor:freshOutdoors(),boats:emptyBoats(),parlor:emptyParlor(),setpieces:emptySetpieces(),vignettes:emptyVignettes(),rounds:0,ticket:null})
const fail=()=>{throw Error('夜市星币或射靶记录有误，已保留当前世界')}
const whole=n=>Number.isSafeInteger(n)&&n>=0
function ids(list){
 if(!Array.isArray(list)||list.length>Object.keys(prizeSlots).length||new Set(list).size!==list.length||
    !list.every(k=>typeof k==='string'&&Object.hasOwn(prizeSlots,k)))fail()
 return list.slice()
}
function sample({x,z,t,tool}={}){
 if(!Number.isFinite(t)||t<0||t>1e8||!['water','star'].includes(tool))fail()
 if(!(x===null&&z===null)&&(!Number.isFinite(x)||!Number.isFinite(z)||Math.abs(x)>2||z<0||z>3.6))fail()
 return {x,z,t,tool}
}
export function resumeRange(p){
 const round=rangeRound(p.rounds+1)
 for(const s of p.ticket?.log||[])shootTarget(round,s.t,s,s.tool)
 return round
}
export function checkPurse(raw){
 if(raw===undefined)return emptyPurse()
 if(!raw||raw.v!==1||![raw.coins,raw.snack,raw.capsule,raw.rounds].every(whole))fail()
 const {coins,snack,capsule,rounds,head,hand,aura='',ticket}=raw,owned=ids(raw.owned)
 for(const [slot,id] of [['head',head],['hand',hand],['aura',aura]])
   if(id!==''&&(!owned.includes(id)||prizeSlots[id]!==slot))fail()
 if(hand==='mint_cone')fail()
 const lot=checkLot(raw.lot,owned),food=checkFood(raw.food)
 const setpieces=checkSetpieces(raw.setpieces)
 const p={v:1,coins,snack,capsule,owned,head,hand,aura,lot,food,book:checkBook(raw.book),weather:checkWeather(raw.weather),season:checkSeason(raw.season),cards:checkCards(raw.cards),outdoor:checkOutdoors(raw.outdoor),boats:checkBoats(raw.boats),setpieces,parlor:checkParlor(raw.parlor,food,!!setpieces.done.whale),vignettes:checkVignettes(raw.vignettes),rounds,ticket:null}
 if(ticket!==null){
   if(!Array.isArray(ticket?.log)||!ticket.log.length||ticket.log.length>=RANGE_SHOTS)fail()
   const before=ids(ticket.before)
   const extra=ticket.extra===undefined?0:ticket.extra
   if(!whole(extra)||extra>ticket.log.length*24)fail()
   p.ticket={before,extra,log:Array.from(ticket.log,s=>s?sample(s):fail())}
   const won=rangeRewards(resumeRange(p),before)
   const expected=before.concat(won.items)
   if(expected.length!==owned.length||expected.some(id=>!owned.includes(id)))fail()
 }
 return p
}
export function stepPurse(p,ev){
 if(ev.op==='snap'&&(ev.type!=='purse'||!validShot(ev.shot)))return p
 const next=apply(p,ev)
 if(ev.op==='snap')return observeWeather(next,ev.shot?.weather)
 if(ev.op==='season'||ev.op==='weather')return next
 return next!==p&&ev.sky?observeWeather(next,ev.sky):next
}
function apply(p,ev){
 if(ev.op==='setpiece')return settleSetpiece(p,ev)
 if(ev.op==='vignette'){
   const win=claimVignette(p.vignettes,ev)
   if(!win)return p
   const {vignettes,reward:{coins,snack,feed,ripple}}=win
   const next={...p,vignettes,coins:p.coins+coins,snack:p.snack+snack,parlor:{...p.parlor,feed:p.parlor.feed+feed}}
   if(![next.coins,next.snack,next.parlor.feed].every(whole))return p
   return ripple?collect(next,'tear_ripple'):next
 }
 if(ev.op==='boats')return stepBoats(p,ev)
 if(ev.op==='season')return setSeason(p,ev.id)
 if(ev.op==='weather')return wishWeather(p,ev)
 if(ev.op==='swap')return swapCard(p,ev)
 if(ev.op==='snap'){
   const book=stepBook(p,ev)
   return ev.post?stampCard(book,ev.post,ev.shot?.photoId):book
 }
 if(['trail','tide','sand'].includes(ev.op))return stepOutdoors(p,ev)
 if(ev.op==='sign')return drawSign(p,ev)
 if(ev.op==='spin')return spin(p,ev)
 if(ev.op==='dye'){
   if(ev.id===p.lot.dye||ev.id!==''&&!p.lot.dyes.includes(ev.id))return p
   return {...p,lot:{...p.lot,dye:ev.id}}
 }
 if(ev.op==='food'){
   let next=stepFood(p,ev)
   if(next===p)return p
   if(ev.action==='buy'&&ev.id==='mint_cone')next=collect(next,ev.id)
   if(ev.action==='give'){
     if(giftThanks(ev.id,ev.npc)?.liked)next=collect(next,'sparkler_stick')
     const extra=bonus(p,next.coins-p.coins,ev.day)
     if(extra)next={...next,coins:next.coins+extra}
   }
   return next
 }
 if(ev.op==='wear'){
   const {slot,id}=ev
   if(!Object.hasOwn(slots,slot)||p[slot]===id||id==='mint_cone'||
     id!==''&&(!p.owned.includes(id)||prizeSlots[id]!==slot))return p
   return {...p,[slot]:id}
 }
 if(ev.op!=='shot')fail()
 const round=resumeRange(p)
 if(ev.rounds!==p.rounds||ev.index!==round.shots)return p
 const fee=p.ticket?0:RANGE_FEE
 if(p.coins<fee)return p
 const ticket=p.ticket||{before:p.owned,log:[]}
 const s=sample(ev.input),prior=rangeRewards(round,ticket.before)
 shootTarget(round,s.t,s,s.tool)
 const total=rangeRewards(round,ticket.before)
 const gain=total.coins-prior.coins,extra=bonus(p,gain,ev.day)
 const done=round.shots===RANGE_SHOTS
 return {...p,
   coins:p.coins-fee+gain+extra,
   snack:p.snack+total.snack-prior.snack,
   capsule:p.capsule+total.capsule-prior.capsule,
   owned:ticket.before.concat(total.items),rounds:p.rounds+Number(done),
   ticket:done?null:{before:ticket.before,extra:(ticket.extra||0)+extra,log:ticket.log.concat(s)}
 }
}
