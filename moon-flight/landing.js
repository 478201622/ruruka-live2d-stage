// The flight board and the walking map have independent coordinates.
// Settle vertically at the existing walk position, leaving Pilot in
// control of all translation and steering from the very first tick.
import {clamp,smooth} from './sim.js'

export const landingTime=.64
export function touchdown(gait,t){
 const first=.18,last=.222,bottom=.323
 const u=clamp(t/first,0,1)
 const air=.222*(1-u)*(1+.50*u)
 // The legs take over the remaining downward velocity on contact.
 // Let the shoulders and sleeves settle slightly later than the hips.
 const absorb=1-(1-clamp((t-first)/(bottom-first),0,1))**3
 const load=absorb*(1-smooth((t-bottom)/.304))
 const balance=(.7+.3*smooth(t/.246))*(1-smooth((t-.246)/.394))
 const control=(1-.72*gait.amount)*(1-(gait.action?.weight||0))
 const steps=gait.steps.map(k=>{
   const trailing=k.side>0
   const s=(1-smooth(t/(trailing?last:first)))*control
   if(!s)return k
   return {...k,lift:k.lift+s*(trailing?.105:.012),
     pitch:k.pitch+s*(trailing?.62:.21),
     forward:k.forward+s*(trailing?-.107:.019)}
 })
 const fold=.154*load*control
 const spread=balance*control
 const sink=(gait.sink||0)+41*load*control
 return {...gait,steps,sink,landing:{air,fold,spread}}
}
