// The roof landing, walking path and fishing perch stay usable. These benches
// are part of the tea room, so stepping away from the menu never moves the pilot.
import {coords} from '../sim.js'
import {groundPivot} from '../gait.js'
import {seatDrop} from '../toys/seat-pose.js'
import {seatHeight} from '../toys/seat-sites.js'

function site(id,level,p,finish){
 const seats=[-1,1].map((sign,j)=>{
   const base=[p[0]+sign*.65,p[1]+.08,p[2]],yaw=180+sign*9
   return {id:id+j,base,yaw,top:coords(base,yaw,.06,0,seatHeight),width:.384,finish,outside:true,level}
 })
 return {id,level,p,seats}
}
export const terrace=site('terrace',4,[78.33,1.015,.509],'plum')
export const rooftop=site('rooftop',6,[81.76,2.45,5.272],'jade')
export const outsideSeats=[...terrace.seats,...rooftop.seats]
export function sip(seat,time){
 return {seat,seed:1,sit:1,keepCup:true,time:time%8,move:0,stride:0,leaving:false,
   p:coords(seat.base,seat.yaw,.062,0,groundPivot-seatDrop),yaw:seat.yaw,clock:time}
}
