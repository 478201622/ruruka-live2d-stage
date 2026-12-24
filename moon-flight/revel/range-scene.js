// The rules own positions, exposure, hits and rewards. Outside a round we
// can still display the whole rack before the first snapshot arrives.
import {rangeSite} from './range-site.js'

const display=[
  [-1,.74,.24,1],[0,.74,.24,1],[.95,.74,.22,1],
  [-.7,1.36,.235,2],[.7,1.36,.24,2],
  [-.68,1.98,.2,1],[.62,1.98,.21,2],[0,2.6,.22,3]
].map(([x,z,r,hp],i)=>({slot:i+1,x,z,r,hp,maxHp:hp,visible:true,reveal:1}))

export function rangeScene(city,street){
  const site=rangeSite(city)
  let state={},impacts=[]
  function setRange(value){
    if(!value||!!value.active!==!!state.active||value.active&&value.time<state.time)impacts=[]
    state=value||{}
  }
  function rangePulse(event){
    if(!event||!Number.isFinite(event.x)||!Number.isFinite(event.z))return
    // A passer-by can splash a prize without starting a round. It springs
    // upright again and never leaves its shelf or changes the prize ledger.
    if(!state.active&&(event.tool!=='water'||!event.hit))return
    impacts.push({...event,down:!!state.active&&!!event.down,start:street.time,clock:state.time})
    // Keep a full volley while bounding spray during a continuous walk.
    if(impacts.length>5)impacts.shift()
  }
  function sample(t){
    // Both a paused walk with a live range and a live walk after the final
    // shot can advance effects. Photo passes read the same sample repeatedly.
    const sparks=[]
    for(const hit of impacts){
      const age=Math.max(t-hit.start,(state.time??0)-(hit.clock??0))
      if(age>=0&&age<.86)sparks.push({...hit,age})
    }
    return {...state,site,sparks,targets:state.targets?.length?state.targets:display}
  }
  return {site,setRange,rangePulse,sample}
}
