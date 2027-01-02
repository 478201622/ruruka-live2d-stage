// One ledger in the existing world transaction. The renderer receives only committed snapshots.
import {names as species} from '../stalls/scoop.js'
import {checkTackle,stepTackle} from '../fishing/collection.js'
import {aquarium,cup,checkLine,stepLine,totalCaught} from '../fishing/records.js'
export {species}
export const capacity=4
// Derived on every validation from the building, never trusted from a backup.
export const waterLimit=p=>p.display>=2?12:p.display===1?6:capacity
export const skyLimit=p=>p.display>=3?4:1
export const skyLabel=p=>p.display>=3?'星水球':'星盏'
export const blankPond=()=>({v:1,seq:0,bag:null,tank:[],river:[],fed:0})
const fail=()=>{throw Error('鱼袋或鱼缸记录有误，已保留当前世界')}
const whole=n=>Number.isSafeInteger(n)&&n>=0
const known=s=>typeof s==='string'&&Object.hasOwn(species,s)
const fish=(id,s)=>({id,species:s,name:species[s]})
export const found=p=>new Set([...p.tank,...p.river,...(p.angling?.spare||[]),...(p.bag?[p.bag]:[])].map(f=>f.species))
export const released=p=>p.river.reduce((sum,f)=>sum+f.count,0)
export const nextReturn=p=>p.river.findLast(f=>!f.called)??p.river.at(-1)

export function checkPond(raw,open,level=0){
 const exhibit=level>=1?{display:Math.min(level,3)}:{}
 const limit=waterLimit(exhibit)
 if(raw===undefined)return {...blankPond(),...exhibit}
 if(!raw||raw.v!==1||!whole(raw.seq)||!whole(raw.fed)||!Array.isArray(raw.tank)||raw.tank.length>limit||
   !Array.isArray(raw.river)||raw.river.length>Object.keys(species).length||
   (!open&&(raw.tank.length||raw.fed)))fail()
 const ids=new Set(),kinds=new Set()
 function read(f){
   if(!f||!known(f.species)||typeof f.id!=='string'||!/^fish-[1-9]\d{0,15}$/.test(f.id)||
       Number(f.id.slice(5))>raw.seq||ids.has(f.id))fail()
   ids.add(f.id)
   return fish(f.id,f.species)
 }
 const bag=raw.bag===null?null:read(raw.bag)
 const tank=Array.from(raw.tank,read)
 const river=Array.from(raw.river,f=>{
   const value=read(f)
   if(kinds.has(value.species)||!whole(f.count)||!f.count||typeof f.called!=='boolean')fail()
   kinds.add(value.species)
   return {...value,count:f.count,called:f.called}
 })
 const p={v:1,seq:raw.seq,bag,tank,river,fed:raw.fed,...exhibit}
 if(raw.angling!==undefined)p.angling=checkLine(raw.angling,read,open,limit-tank.length,river,skyLimit(p),limit)
 const tackle=checkTackle(p,raw.tackle)
 if(tackle)p.tackle=tackle
 if(!totalCaught(p)&&raw.fed||p.seq!==Number(!!bag)+tank.length+released(p)+(p.angling?.spare.length||0))fail()
 return p
}

// Catch uses the previous sequence, transfers use the exact fish ID. A stale click is a no-op.
export function stepPond(p,ev,open){
 const {op,id}=ev,{bag,tank,river}=p
 switch(op){
 case 'buyRod':case 'wearRod':case 'buyBait':case 'cashStick':case 'marble':case 'omen':
   return stepTackle(p,ev)
 case 'sell':case 'land':case 'cup':case 'stock':case 'basket':case 'recover':case 'knock':case 'letGo':case 'recall':
   return stepLine(p,ev,open,waterLimit(p),skyLimit(p))
 case 'catch':{
   if(!known(ev.species))fail()
   if(bag||ev.seq!==p.seq)return p
   return {...p,seq:p.seq+1,bag:fish('fish-'+(p.seq+1),ev.species)}
 }
 case 'home':
   if(!open||!bag||id!==bag.id||aquarium(p).length>=waterLimit(p))return p
   return {...p,bag:null,tank:[...tank,bag]}
 case 'take':{
   const choice=tank.find(f=>f.id===id)
   if(!open||bag||!choice)return p
   return {...p,bag:choice,tank:tank.filter(f=>f!==choice)}
 }
 case 'feed':
   return open&&(aquarium(p).length||cup(p))&&ev.fed===p.fed?{...p,fed:p.fed+1}:p
 case 'release':{
   if(!bag||id!==bag.id)return p
   const old=river.find(f=>f.species===bag.species)
   const entry={...bag,count:(old?.count||0)+1,called:old?.called||false}
   const next={...p,bag:null,river:[...river.filter(f=>f!==old),entry]}
   if(p.angling)next.angling={...p.angling,lastRelease:entry.id}
   return next
 }
 case 'call':
   if(!river.some(f=>f.id===id&&!f.called))return p
   return {...p,river:river.map(f=>f.id===id?{...f,called:true}:f)}
 default:fail()
 }
}
