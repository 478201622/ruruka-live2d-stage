// Draw on entry, settle once on crossing. Reloads resume the same street.
// A reference walk, gallery preview or early return never calls either event.
import {anomalies,shuffle} from '../anomaly/anomalies.js'
import {tackle} from '../fishing/collection.js'
export const clueBy=Object.fromEntries(anomalies.map(a=>[a.id,a]))
const fresh=()=>({v:1,serial:0,active:false,current:null,lamp:1,bestLamp:1,clears:0,
 seen:[],deck:[],normalStreak:0,last:null})
export const alleyBook=w=>w.alley||fresh()
const whole=n=>Number.isSafeInteger(n)&&n>=0
const known=id=>typeof id==='string'&&Object.hasOwn(clueBy,id)
const valid=l=>Array.isArray(l)&&l.length<=24&&new Set(l).size===l.length&&Array.from(l).every(known)
const invalid=()=>{throw Error('八番街的灯号有误，已保留原来的手帐')}
export function checkAlley(raw){
 if(raw===undefined)return {}
 const {v,serial,active,current,lamp,bestLamp,clears,seen,deck,normalStreak,last}=raw||{}
 if(v!==1||!whole(serial)||!serial||!whole(clears)||!whole(lamp)||!whole(bestLamp)||
   ![0,1,2].includes(normalStreak)||typeof active!=='boolean'||active!==!!(serial%2)||
   lamp<1||lamp>bestLamp||bestLamp>8||!!clears!==(bestLamp===8)||lamp===8&&active||
   clears*7+(lamp<8?lamp-1:0)>Math.floor(serial/2)||!valid(seen)||seen.length>Math.floor(serial/2)||
   !valid(deck)||deck.length>=24||current!==null&&(!active||!known(current)||deck.includes(current))||
   active&&!!normalStreak===(current!==null)||
   (serial===1?last!==null:!last||typeof last.right!=='boolean'||last.id!==null&&(!known(last.id)||!seen.includes(last.id))))invalid()
 if(seen.length<24&&(deck.some(id=>seen.includes(id))||
     (seen.length||current)&&deck.length+seen.length+Number(!!current)!==24))invalid()
 return {alley:{v,serial,active,current,lamp,bestLamp,clears,seen:seen.slice(),deck:deck.slice(),
   normalStreak,last:last&&{id:last.id,right:last.right}}}
}
export function deal(w,random=Math.random){
 const a=alleyBook(w)
 const anomaly=a.normalStreak===2||random()>=.34
 return {type:'alley',op:'deal',serial:a.serial,anomaly,
   deck:anomaly&&!a.deck.length?shuffle(a.last?.id,random):null}
}
export const answer=(w,way)=>({type:'alley',op:'cross',serial:alleyBook(w).serial,way})
export function walkAlley(w,e){
 const a=alleyBook(w),serial=a.serial+1
 if(e.serial!==a.serial)return w
 if(e.op==='deal'){
   if(a.active||typeof e.anomaly!=='boolean'||!e.anomaly&&a.normalStreak>=2)return w
   const refill=e.anomaly&&!a.deck.length
   if(refill?(!valid(e.deck)||e.deck.length!==24||e.deck[0]===a.last?.id):e.deck!==null)return w
   const deck=refill?e.deck:a.deck
   return {...w,alley:{...a,serial,active:true,lamp:a.lamp===8?1:a.lamp,current:e.anomaly?deck[0]:null,
     normalStreak:e.anomaly?0:a.normalStreak+1,deck:e.anomaly?deck.slice(1):deck}}
 }
 if(e.op!=='cross'||!a.active||!['ahead','back'].includes(e.way))return w
 const id=a.current,right=(e.way==='back')===!!id,lamp=right?a.lamp+1:1
 const seen=id&&!a.seen.includes(id)?[...a.seen,id]:a.seen
 const next={...w,alley:{...a,serial,active:false,current:null,last:{id,right},lamp,
   bestLamp:Math.max(a.bestLamp,lamp),seen,clears:a.clears+Number(lamp===8)}}
 if(lamp===8){
   const kit=tackle(w.pond)
   next.pond={...w.pond,tackle:{...kit,hyakki:kit.hyakki+3}}
   next.purse={...w.purse,coins:w.purse.coins+150}
 }
 return next
}
