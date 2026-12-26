import {opened,lights} from './moonworld.js'
import {flat,smooth} from './sim.js'

export const north=[81.28,14.2],seat=[81.28,8.68],door=[81.28,13.18]
export const skyMix={night:[0,0],dawn:[1,0],dusk:[0,1]}
export const snapshot=data=>({open:opened(data),light:data.tea.light})
// Checkpoints recorded before this feature used an unobstructed collision field.
export const oldMap={open:true,light:'night'}
export function flightMap(city,view){
 const v=typeof view?.open==='boolean'&&Object.hasOwn(lights,view.light)?view:oldMap
 const fixed=Object.create(city)
 fixed.teaView={open:v.open,light:v.light}
 fixed.solid=(x,y,z)=>!v.open&&inDoor(x,y,z)||city.solid(x,y,z)
 return fixed
}
function inDoor(x,y,z){
 return Math.abs(x-door[0])<1.51&&Math.abs(y-door[1])<.10&&z>.56&&z<3.82
}
// Only the clearance bits change. Height bits and the original geometry remain intact.
export function teaGround(city,{where,NX},world,promenade){
 // Save each grid's own open-door clearance, including the stalls in the
 // walking map. Every gift, rollback and import updates both at once.
 const grids=promenade?[city.g,promenade.g]:[city.g]
 const cells=[]
 const [i,j]=where(door[0]-2.15,door[1]-.54),[m,n]=where(door[0]+2.15,door[1]+.54)
 for(let y=j;y<=n;y++)for(let x=i;x<=m;x++){
   const k=x+y*NX
   for(const grid of grids)cells.push([grid,k,grid[k]])
 }
 let open,started
 const original=city.solid.bind(city)
 city.solid=(x,y,z)=>!open&&inDoor(x,y,z)||original(x,y,z)
 const base=Object.create(city)
 base.solid=original
 function sync(animate=false){
   const next=opened(world.data)
   if(next===open)return
   open=next
   started=animate&&open?performance.now():null
   for(const [grid,k,v] of cells)grid[k]=open?v:v&1023
 }
 sync()
 return {
   sync,
   flight:view=>flightMap(base,view??snapshot(world.data)),
   apply(a,frame){
     const view=frame.board?.city.teaView
     const amount=!open?0:started===null?1:smooth((performance.now()-started)/1100)
     a.gardenDoor=view?Number(!view.open):1-amount
     a.daylight=skyMix[frame.photo?.light??view?.light??world.data.tea.light]
   }
 }
}
export function teaPoints(city){
 const point=(id,name,at,yaw)=>({id,name,p:[...at,city.height(...at)],yaw})
 return {gate:point('fugetsu.north','风月间北门',north,180),room:point('fugetsu.seat','风月间茶席',seat,0)}
}
export function atTea(w,points){
 return Object.values(points).find(s=>flat(w.p,s.p)<1.86&&Math.abs(w.p[2]-s.p[2])<.84&&w.city.line(w.p,s.p))
}
