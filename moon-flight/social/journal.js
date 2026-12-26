// Stable bit positions match the printed order of the eight town seals.
// A checked answer, a shared gesture and a finished route mean different things.
import {checkRamble,rambleStories} from './ramble.js'
import {encounters} from './duo-encounters.js'
import {reviveTickets} from './focus-clock.js'
export const seals=['glow','gate','fireworks','parasol','wish','chime','sakura','river']
const empty=Object.freeze({walks:0,done:0,visited:0})
export const progress=(world,id)=>Object.hasOwn(world.ramble?.journal?.travelers||{},id)?
 world.ramble.journal.travelers[id]:empty
const known=id=>typeof id==='string'&&Object.hasOwn(rambleStories,id)
const fail=()=>{throw Error('结伴手帐记录不完整，已保留当前世界')}
const count=(v,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(v)&&v>=0&&v<=max

export function restoreRamble(raw){
 const data=checkRamble(raw),j=raw?.journal
 if(j===undefined)return data
 if(j?.version!==1||!j.travelers||typeof j.travelers!=='object'||Array.isArray(j.travelers))fail()
 const travelers={}
 for(const [id,value] of Object.entries(j.travelers)){
   const {walks,done,visited}=value||{}
   if(!known(id)||!count(walks)||!walks||!count(done,3)||!count(visited,255)||(done&~data.answers[id]?.seen))fail()
   for(const [k,entry] of rambleStories[id].options.entries()){
     if((done&1<<k)&&!(visited&1<<seals.indexOf(entry.site)))fail()
   }
   travelers[id]={walks,done,visited}
   if(value.discovery!==undefined){
     if(!encounters[id]||encounters[id].action!==value.discovery)fail()
     travelers[id].discovery=value.discovery
   }
 }
 if(j.custom!==undefined&&j.custom!==true)fail()
 data.journal={version:1,travelers,...(j.custom?{custom:true}:{})}
 if(j.tickets!==undefined)data.journal.tickets=reviveTickets(j.tickets)
 return data
}

export function outing(world,{id,action,site,discovered}){
 const data=world.ramble
 if(id===null&&action==='discovery'&&site==='custom'&&!data.journal?.custom)
   return {...data,journal:{version:1,travelers:{},...data.journal,custom:true}}
 if(!known(id))return data
 const old=progress(world,id),next={...old}
 if(action==='join')next.walks=Math.min(next.walks+1,Number.MAX_SAFE_INTEGER)
 else if(action==='share'&&old.walks&&seals.includes(site)){
   next.visited|=1<<seals.indexOf(site)
   const option=data.answers[id]?.last
   if(rambleStories[id].options[option]?.site===site)next.done|=1<<option
   if(discovered&&encounters[id]?.action===site)next.discovery=site
   if(next.done===old.done&&next.visited===old.visited&&next.discovery===old.discovery)return data
 }else if(action==='discovery'&&old.walks&&encounters[id]?.action===site&&site&&!old.discovery){
   next.discovery=site
 }else return data
 return {...data,journal:{version:1,...data.journal,travelers:{...data.journal?.travelers,[id]:next}}}
}
