// Wallet changes and the fish move in a single world commit. Purchases and
// casts have separate sequence numbers so replaying either is harmless.
import {checkRods,stepRods} from './finishes.js'
import {baits,curios,species} from './catalog.js'

const fresh=Object.freeze({v:1,seq:0,sakura:0,stardust:0,hyakki:0,snow:false,wind:false,redeemed:0,marble:false})
export const tackle=p=>p.tackle||fresh
const fish=p=>p.angling?.fish||[]
const whole=n=>Number.isSafeInteger(n)&&n>=0
export function checkTackle(p,raw){
 const fail=()=>{throw Error('鱼饵或拾遗数据有误，已保留当前存档')}
 const paid=fish(p).filter(f=>['sakura','stardust'].includes(f.source?.bait)).length
 if(raw===undefined){if(paid||fish(p).some(f=>f.source?.bait==='hyakki'||f.source?.wind||f.source?.snow))fail();return}
 const {v,seq,sakura,stardust,hyakki,wind,snow,redeemed,marble}=raw||{}
 if(v!==1||![seq,sakura,stardust,hyakki,redeemed].every(whole)||sakura+stardust+paid!==seq||
   ![wind,snow,marble].every(n=>typeof n==='boolean')||fish(p).some(f=>f.source?.snow&&!snow||f.source?.wind&&!wind))fail()
 if(redeemed||marble){
   const {found}=collection(p)
   if(redeemed>(found.dango_stick||0)||marble&&!found.glass_bead)fail()
 }
 return {v,seq,sakura,stardust,hyakki,wind,snow,redeemed,marble,...checkRods(raw.rods,fail)}
}
export function spendBait(p,bait){
 if(!bait||bait==='dango')return p
 const kit=tackle(p)
 if(!Object.hasOwn(baits,bait)||!kit[bait])return null
 return {...p,tackle:{...kit,[bait]:kit[bait]-1}}
}
export function stepTackle(p,e){
 const {op,bait,seq,clue}=e,kit=tackle(p)
 const set=fields=>({...p,tackle:{...kit,...fields}})
 if(op==='buyRod'||op==='wearRod'){
   const rods=stepRods(p,e)
   return rods?set({rods}):p
 }
 if(op==='buyBait'&&typeof bait==='string'&&Object.hasOwn(baits,bait)&&baits[bait].price&&seq===kit.seq)
   return set({seq:seq+1,[bait]:kit[bait]+1})
 if(op==='omen'&&['wind','snow'].includes(clue)&&!kit[clue])return set({[clue]:true})
 if(op==='cashStick'&&seq===kit.redeemed&&collection(p).found.dango_stick>seq)return set({redeemed:seq+1})
 if(op==='marble'&&collection(p).found.glass_bead)return set({marble:!kit.marble})
 return p
}
// Nothing to synchronize: archive, records and biggest fish are views of
// the same unique fish, including the released and sold ones.
export function collection(p){
 const caught={},found={},stats={waterTotal:0,skyTotal:0,roofCasts:0,netTotal:0}
 for(const f of fish(p)){
   const c=species[f.kind],entry=caught[c.id]??={count:0,maxSize:0,shiny:false}
   entry.count++;entry.shiny||=!!f.shiny
   if(entry.maxSize<f.cm){entry.maxSize=f.cm;entry.best=f.id}
   entry.last=f.id
   stats[c.realm+'Total']++
   if(f.source?.mode==='roof')stats.roofCasts++
   if(f.source?.mode==='net')stats.netTotal++
   if(f.find)found[f.find]=(found[f.find]||0)+1
 }
 return {caught,found,flotsam:curios.filter(c=>found[c.id]),stats}
}
