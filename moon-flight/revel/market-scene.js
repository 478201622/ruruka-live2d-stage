import {marketSites} from '../stalls/registry.js'

// Pure sampling keeps each animation in step in the main and reflected
// passes, during camera previews and when a market panel has its own clock.
export function marketScene(city,street){
 const sites=marketSites(city)
 let state={},pulse=null
 function setMarket(next){
   if(!next||next.active!==state.active||next.time<state.time)pulse=null
   state=next||{}
 }
 function marketPulse(event){
   if(!event||!Object.hasOwn(sites,event.key))return
   pulse={key:event.key,item:event.item,fortune:event.fortune,start:street.time,clock:state.time}
 }
 function sample(t){
   const age=pulse?Math.max(t-pulse.start,(state.time??0)-(pulse.clock??0)):Infinity
   return {active:state.active,item:state.item,count:state.count,fortune:state.fortune,sites,
     pulse:age<3.6?{...pulse,age}:null}
 }
 return {sites,sample,setMarket,marketPulse}
}
