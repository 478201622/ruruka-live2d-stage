import {createScoop,aim,dip,lift,advance,target} from '../stalls/scoop.js'
import {blankPond,stepPond} from '../town/ledger.js'
import {dailySign} from '../stalls/omikuji.js'
import {emptyPurse,resumeRange,stepPurse} from '../town/purse.js'
import {rangeTargets,shootTarget} from '../stalls/shooting.js'
import {mix,smooth} from '../sim.js'

// Replay controls, never an outcome. Advance the net at the same 60 Hz as
// the fish so a dropped display frame cannot turn a catch into a miss.
export function demonstrateScoop(){
 const game=createScoop(36,'sakura')
 return seconds=>{
   while(game.tick<Math.floor(seconds*60+1e-6)&&!game.caught){
     const t=game.tick/60,fish=game.fish[1],u=smooth((t-5)/8)
     aim(game,mix(426+115*Math.sin(.67*t),fish.x,u),mix(218+57*Math.sin(.55*t),fish.y,u),'hand')
     if(game.tick===12*60)dip(game,'hand')
     if(t>=19.22&&target(game)===fish)lift(game,'hand')
     advance(game,1/60)
     if(game.phase==='broken'||game.phase==='timeout')break
   }
   return game
 }
}

// Rebuild the same checkpoint for a viewer jumping straight to the jetty.
export function landCatch(release=false){
 const fish=demonstrateScoop()(23)
 const bag=stepPond(blankPond(),{op:'catch',seq:0,species:fish.caught})
 return release?stepPond(bag,{op:'release',id:bag.bag.id}):bag
}

// Times are relative to taking aim. The fox mask reverses on its rail
// at 12.32 and 14.92. Wait until the token is upright for the last shot.
const volley=[[3,1],[7,2],[12.16,4],[14.78,4],[19.18,6]]
export function gallery(){
 let purse=emptyPurse()
 const round=resumeRange(purse)
 return {
   round,get purse(){return purse},
   get next(){return volley[round.shots]?.[0]??Infinity},
   aim(t){
     const index=round.shots,targets=rangeTargets(round,t)
     const slot=volley[index]?.[1]||6
     const {x,z}=targets[slot-1]
     const last=round.log.at(-1)
     const u=smooth((t-(last?.t??0)-.63)/1.76)
     return {x:mix(last?.x??.62,x,u),z:mix(last?.z??2.09,z,u),slot}
   },
   score(t,point){
     const input={x:point?.x??null,z:point?.z??null,t,tool:'water'}
     purse=stepPurse(purse,{op:'shot',index:round.shots,rounds:purse.rounds,input})
     return shootTarget(round,t,input,'water')
   }
 }
}
export function finishRange(){
 const run=gallery()
 while(Number.isFinite(run.next))run.score(run.next+.16,run.aim(run.next))
 return run.purse
}
export function claimPin(purse=finishRange()){
 const next=stepPurse(purse,{op:'spin',seq:purse.lot.spins,pay:'capsule',roll:.997})
 return stepPurse(next,{op:'wear',slot:'head',id:next.lot.last})
}

// The performance has its own fixed festival date. Reconstruct the same
// free first draw when a viewer jumps straight to the snack booth.
export function drawSlip(purse=claimPin()){
 const day='2026-12-27'
 const next=stepPurse(purse,{op:'sign',day,roll:.82,seq:purse.lot.total,cost:0})
 return {purse:next,sign:dailySign(next,day)}
}
export const cone='mint_cone'
export function order(purse,action){
 return stepPurse(purse,{op:'food',action,id:cone,seq:purse.food.seq,slot:'held',pay:'snack'})
}
