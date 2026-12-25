// The landing point is on the promenade. The seat centre and the actor's
// feet use a separate anchor so auto-walk never targets the occupied bench.
import {coords,flat} from '../sim.js'

const places={chime:'太鼓桥',river:'月读川床',tea:'风月间',glow:'表参道',
  sakura:'霞樱汀',fireworks:'海上舞殿',wish:'花灯街'}
const plan=[
 // id, short name, landmark, x, y, facing, finish, camera offset, optional approach
 ['bridge_south','南栏听涛','chime',42.73,28.68,0,'stone',-29],
 ['bridge_north','北栏望灯','chime',49.77,31.02,180,'stone',-32],
 ['river_rail','临水听笛','river',52.29,-11.53,8,'plum',56],
 ['river_north','川床青垫','river',66.66,-7.17,180,'jade',-36],
 ['river_south','川床绯垫','river',67.74,-15.26,0,'plum',31],
 ['tea_window','月窗听风','tea',77.56,9.64,82,'jade',-29],
 ['tea_table','茶案小憩','tea',80.98,6.58,-71,'violet',33,.36,.84],
 ['approach_west','西阶候灯','glow',-2.56,-14.13,90,'cedar',-31],
 ['approach_east','东阶看海','glow',2.58,-16.92,-90,'cedar',27],
 ['cherry_shade','樱下石凳','sakura',73.28,37.61,-154,'stone',29],
 ['stage_edge','舞殿前排','fireworks',5.57,-80.29,-8,'cedar',32],
 ['lantern_eave','檐下看灯','wish',5.73,29.27,-90,'plum',27]
]
export const seatHeight=.535
export function seatSites(paths){
 return plan.map(([id,name,spot,x,y,yaw,finish,angle,forward=.79,right=0])=>{
   const base=[x,y,paths.height(x,y)]
   const p=coords(base,yaw,forward,right)
   p[2]=paths.height(...p)
   return {id,name,spot,place:places[spot],verb:'坐下发呆',requiresTea:spot==='tea',finish,p,yaw,angle,base,
     top:coords(base,yaw,0,0,seatHeight),width:spot==='river'?.425:.485}
 })
}

// Only mark the private walking grid, using the same clearance flag as
// the stalls. No changes to height, hull, landing probes or the base map.
export function reserveSeats(paths,list,grid){
 const original=Object.getPrototypeOf(paths)?.g
 if(!grid||!original||!paths.g||paths.g===original)return
 const {where,NX}=grid
 for(const s of list){
   for(let i=-12;i<=12;i++)for(let j=-18;j<=18;j++){
     if(Math.abs(j)*.035>s.width+.124)continue
     const p=coords(s.base,s.yaw,i*.035,j*.035)
     const [x,y]=where(...p)
     const k=y*NX+x,h=paths.g[k]
     if((h>>10)>=9&&Math.abs((h&1023)*.04-p[2])<.42)paths.g[k]=h&1023
   }
 }
}

export function closeSeat(paths,p,list){
 if(!p)return null
 let near=null,range=1.25
 for(const seat of list){
   const d=flat(p,seat.p)
   if(d>=range||Math.abs(seat.p[2]-p[2])>.38||!paths.line(p,seat.p))continue
   near=seat;range=d
 }
 return near
}
