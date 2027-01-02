import {clamp,smooth} from '../sim.js'
import {kinds} from './records.js'

// The controller holds a single clock. A render pass, mirror or still never
// counts as input and cannot land a second fish.
export function session(seed,first){
 return {seed:seed>>>0,first,phase:'aim',time:0,age:0,held:false,progress:0,tension:0,kind:'petal'}
}
function enter(s,phase){
 s.age=0;s.phase=phase;s.held=false
}
export function cast(s,kind){
 if(!['aim','lost'].includes(s.phase)||!Object.hasOwn(kinds,kind))return
 s.kind=kind;s.retry=false;s.cooling=false;s.tension=0;s.progress=0;s.early=0;s.danger=0
 s.tease=2.12+((s.seed>>>7)%9)*.082
 enter(s,'cast')
}
// Each ring opens again if missed. The player chooses the instant to
// draw each span of line. Holding down the key never counts a second time.
export function ring(s){
 const period=s.first?1.86:1.65
 const phase=s.age%period/period
 const ready=(s.phase==='bite'||s.phase==='reel')&&phase>=.42&&phase<=.87
 return {phase,ready,gap:Math.abs(phase-.645),stars:Math.round(s.progress*3)}
}
export function pull(s,held){
 if(s.roof){
   if(held&&!s.held){
     const r=ring(s)
     if(r.ready){
       s.progress=(r.stars+1)/3
       enter(s,r.stars===2?'lift':'reel')
       s.early=0
     }else if(!['aim','lift','caught'].includes(s.phase))s.early=.36
   }
   s.held=held
   return
 }
 if(!held){s.held=false;return}
 if(s.phase==='bite')enter(s,'reel')
 if(s.phase==='tease')s.early=.62
 if(s.phase==='reel')s.held=true
}
export const redLine=.78
export const dip=s=>s.phase==='tease'?Math.max(0,Math.sin(Math.PI*(s.age/s.tease*4.6-.64)))*smooth(s.age/.4):
 s.phase==='bite'?1.5+Math.sin(s.age*12)*.28:0
export function advance(s,dt){
 // Integrate on the same small substeps on a fast or a slow display.
 if(!Number.isFinite(dt)||dt<=0)return
 for(let left=Math.min(dt,.25);left>1e-8;){
   const h=Math.min(left,1/120)
   left-=h;s.time+=h;s.age+=h
   s.early=Math.max(0,(s.early||0)-h)
   switch(s.phase){
   case 'cast':if(s.age>=.79)enter(s,'tease');break
   case 'tease':if(s.age>=s.tease)enter(s,'bite');break
   case 'bite':
     if(s.roof)break
     if(s.age>=(s.first?4.4:3.2)){s.retry=true;enter(s,'tease')}
     break
   case 'reel':{
     if(s.roof)break
     const large=s.kind==='lantern',force=large?.63:.52
     const tug=.11*Math.sin(s.age*4+s.seed%9)+.058*Math.cos(s.age*3.6)
     s.tension=clamp(s.tension+h*(s.held?force+tug:-1.22),0,1)
     if(s.tension>redLine)s.cooling=true
     else if(s.tension<.42)s.cooling=false
     if(s.tension>=.995)s.danger+=h
     else s.danger=0
     if(s.danger>(s.first?.86:.42)){
       enter(s,'lost');break
     }
     const reel=large?.285:.34
     s.progress=clamp(s.progress+h*(s.held?(s.tension<.96?reel:0):-.033),0,1)
     if(s.progress>=1)enter(s,'lift')
     break
   }
   case 'lift':if(s.age>1.24)enter(s,'caught');break
   }
 }
}
