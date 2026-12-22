// Explicit integration boundary. The caller owns any stroll save, camera
// and controls. Only copies enter the game. There is no window debug API.
import {roam,match,nearby} from './water3d-rules.js'

export function waterfront(area,{
 player=area.spec.entry,npcs=area.spec.companions,camera={angle:player.yaw||0,look:0},
 onStart=()=>{},onFinish=()=>{},onRestore=()=>{}
}={}){
 if(npcs.length!==3)throw Error('需要三位在场伙伴')
 const world=roam(area,player,npcs)
 const describe=({x,y,z,yaw,name,id})=>({x,y,z,yaw,name,id})
 let previous=null,game=null,choice=null,finished=false
 function snapshot(eye){
  return {area:area.spec.id,player:describe(world.players[0]),npcs:world.players.slice(1).map(describe),camera:{...eye}}
 }
 function start(plan,eye=camera,again=false){
  const contact=plan.ally||plan.rival
  if(!again&&!nearby(world).some(a=>a.id===contact))throw Error('请走到伙伴身边')
  if(!previous)previous=snapshot(eye)
  choice={...plan}
  const from=again&&game&&!game.trial?game:world
  game=match(area,{...choice,from})
  finished=false
  onStart({...snapshot(previous.camera),...choice})
  return game
 }
 function finish(){
  if(!game||finished||game.winner===null)return
  finished=true
  onFinish({area:area.spec.id,winner:game.winner,score:game.score.slice(),kit:game.kit,
   ally:game.ally,rival:game.rival,stage:game.trial?.id,stars:game.trial?.stars,players:game.players.map(describe)})
 }
 function restore(){
  const view=previous||snapshot(camera)
  previous=null;game=null;finished=false
  onRestore(structuredClone(view))
  return view
 }
 return {world,snapshot,start,finish,restore,
  replay(){if(!game)throw Error('请先邀请伙伴');return start(choice,previous.camera,true)}}
}
