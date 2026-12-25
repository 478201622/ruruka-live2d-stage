// One immutable render snapshot. Idle visits contain seats only, so the
// unlocks never restart a chase, grant a token or add a second photograph.
import {theatre} from './setpiece-craft.js'
import {approach} from './setpiece-climb.js'
import {rest} from './setpiece-rest.js'
import {flight} from './setpiece-flight.js'
import {signals} from './setpiece-signals.js'
import {carp} from './setpiece-carp.js'
export {setpieceSights,setpieceLens} from './setpiece-signals.js'

export function drawSetpieces(g,frame,t){
 const data=frame.adventure,q=data?.site
 if(!q&&!data?.seats?.length)return
 const ctx=theatre(g,frame,q?data.time??t:t)
 for(const seat of data.seats||[]){
   if(seat?.id===q?.id||!seat?.seat)continue
   approach(ctx,seat)
   rest(ctx,seat)
 }
 if(!q)return
 const ids=data.hitIds??(Array.isArray(data.hits)?data.hits:null)
 const hit=i=>data.phase==='done'||(ids?ids.includes(i):i<(data.hits||0))
 const a={age:0,phase:'intro',...data,hit}
 approach(ctx,q,a)
 if(q.seat)rest(ctx,q)
 if(q.route.length)flight(ctx,a)
 if(q.id==='koi')carp(ctx,a)
 signals(ctx,a)
}
