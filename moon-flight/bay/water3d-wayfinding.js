import {mission} from './water3d-stages.js'
import {distance as dist} from './water3d-path.js'
import {strideFactor} from './water3d-items.js'
import {heading} from './water3d-guns.js'

// G follows the actual City path on foot. It cannot shoot, dodge, score,
// draw water or move a player through another person. Manual motion wins.
export function destination(s){
 const p=s.players[0]
 if(p.fill)return null
 const m=mission(s)
 if(!p.water&&!m?.draw){
  return s.area.waterAt(p,s.time)?null:{text:'去水边',dry:true}
 }
 if(!m?.point||m.here&&!m.escort)return null
 return m
}
function path(s,a,goal){
 const here=goal.well!=null?goal.well:null
 if(goal.dry||here!=null)return s.area.guide(a,s.players.slice(1),null,here)
 const p=goal.point,others=s.players.slice(1).filter(b=>dist(p,b)>.6).map(b=>({x:b.x,y:b.y,r:.86}))
 const route=s.area.nav.route(a,p,others)
 if(!route?.length)return null
 return {name:p.name,route,goal:{x:p.x,y:p.y}}
}
export function followPath(s,input){
 const p=s.players[0]
 if(input.x||input.y||input.dash||input.refill||p.fill){s.trail=null;return input}
 if(input.route){
  if(s.trail){s.trail=null;return input}
  const goal=destination(s)
  if(!goal)return input
  s.trail={key:goal.well,escort:goal.escort,still:0}
 }
 const trail=s.trail
 if(!trail)return input
 const goal=destination(s)
 if(!goal||goal.well!==trail.key||trail.escort!==goal.escort){s.trail=null;return input}
 if(goal.escort&&goal.here&&dist(p,goal.point)<1.16){trail.plan=null;return input}
 const before=trail.before
 trail.still=before&&dist(p,before)<.01?trail.still+1:0
 trail.before={x:p.x,y:p.y}
 if(!trail.plan||s.tick>=trail.refresh||trail.still>12){
  trail.plan=path(s,p,goal)
  trail.refresh=s.tick+(goal.escort?10:36)
 }
 if(!trail.plan||trail.still>72){
  s.trail=null;s.events.push({type:'blocked',id:0})
  return input
 }
 const list=trail.plan.route
 while(list.length>1&&dist(p,list[0])<.075&&s.area.nav.line(p,list[1]))list.shift()
 const next=list[0],d=dist(p,next)
 if(d<.003){trail.plan=null;return input}
 const theta=heading(p,next),v=Math.min(1,d*60/(3.36*strideFactor(p)))
 return {...input,x:Math.sin(theta)*v,y:Math.cos(theta)*v}
}
