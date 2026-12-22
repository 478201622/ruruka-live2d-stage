// A bookmark travels with the two links only. No periodic writes, saved
// positions, action replays or URLs pointing outside the game.
import {clear} from '../sim.js'
import {freeCell} from '../grounds.js'

export function tourPosition(player,flying=false){
 const {p,yaw,pitch,range,face,viewYaw,side}=player
 const lens=flying?[face,side]:[viewYaw,0]
 return (flying?'#tour-flight=':'#tour-walk=')+[...p,yaw,pitch,range,...lens].join(',')
}
export function restorePosition(player,flying,hash){
 const prefix=flying?'#tour-flight=':'#tour-walk='
 if(!hash.startsWith(prefix)||hash.length>240)return false
 const parts=hash.slice(prefix.length).split(',')
 if(parts.length!==8||parts.some(s=>!s||!Number.isFinite(+s)))return false
 const [x,y,z,yaw,pitch,range,angle,side]=parts.map(Number)
 if(Math.abs(yaw)>360||Math.abs(angle)>360||range<1.84||range>(flying?12:8))return false
 if(flying){
   if(Math.abs(side)!==1||pitch< -46||pitch>74||!clear(player.city,[x,y,z]))return false
   player.place([x,y,z],yaw)
   player.face=angle;player.side=side
 }else{
   if(side!==0||pitch< -21||pitch>62||Math.abs(x)>512||Math.abs(y)>512||!freeCell(player.city,x,y))return false
   player.place([x,y],yaw)
   player.viewYaw=angle
 }
 player.pitch=pitch;player.range=range
 return true
}
export function returnFromTour(player,flying=false){
 if(!location.hash.startsWith('#tour-'))return false
 const ok=restorePosition(player,flying,location.hash)
 history.replaceState(history.state,'',location.pathname+location.search)
 return ok
}
