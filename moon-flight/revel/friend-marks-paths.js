// Reversible cells in the private walking copy only. A flight, photograph
// or old save must never carve a new route in the original harbour grid.
import {EDGE,NX,RATE,where,xy} from '../js/world.js'
import {flat} from '../sim.js'
import {tableFoot,tableRadius} from './friend-marks.js'

const changed=new WeakMap()
const [cx,cy]=where(...tableFoot)
const span=Math.ceil(tableRadius*RATE)

export function reserveFriendTable(paths,bits,p){
 const grid=paths.g,prior=changed.get(grid)
 if(!(bits&1)){
   if(prior){
     for(const [k,cell] of prior)if(grid[k]===(cell&1023))grid[k]=cell
     changed.delete(grid)
   }
   return false
 }
 if(prior)return true
 // If the gift was handed over from the exact site, do not trap the giver.
 // Half the diagonal covers the worst possible error at a cell boundary.
 if(p&&Math.abs(p[2]-tableFoot[2])<1&&flat(p,tableFoot)<tableRadius+Math.SQRT1_2/RATE)return false
 const held=[]
 for(let x=cx-span;x<=cx+span;x++)for(let y=cy-span;y<=cy+span;y++){
   const k=x+NX*y,cell=grid[k]
   if((cell>>10)<EDGE||Math.abs((cell&1023)*.04-tableFoot[2])>1)continue
   if(flat(xy(x,y),tableFoot)>tableRadius)continue
   held.push([k,cell])
   grid[k]=cell&1023
 }
 changed.set(grid,held)
 return true
}
