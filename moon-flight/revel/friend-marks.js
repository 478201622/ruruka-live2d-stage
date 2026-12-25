// Read straight from the food ledger. A returning visitor sees their gifts
// on the very first frame, with no spawn event or extra save fields.
import {dist,flat} from '../sim.js'
import {inView} from './stagecraft.js'
import {shop} from './market-craft.js'
import {teaTable,appleTags,echoKnot,twinWhales,blueSugar} from './friend-marks-fair.js'
import {thankYouCards} from './friend-marks-notes.js'

const friends=['tml','arch','ds','hiakari-inori','kirishima-mio','star_lan']
const close=(food,id)=>food?.friends?.[id]?.likes>=3
export function friendMarks(food){
 if(!food?.friends)return 0
 let mask=0
 for(let j=0;j<friends.length;j++)if(close(food,friends[j]))mask|=1<<j
 return mask
}

// Knot centre on the north rail. Sound is measured against the bridge deck,
// so passing on the water or flying over the top will not ring it.
export const bridgeKnot=Object.freeze([47.34,31.49,9.56])
export function nearBridgeKnot(food,p){
 return !!p&&close(food,'kirishima-mio')&&Math.abs(p[2]-7.74)<=1.2&&
   Math.hypot(p[0]-bridgeKnot[0],p[1]-bridgeKnot[1])<=3
}

export const tableFoot=Object.freeze([74.065,35.28,.865])
export const tableRadius=.574
const fair=[
 {bit:1,origin:tableFoot,yaw:-52,r:.94,paint:teaTable},
 {bit:2,origin:[-3.013,29.549,8.87],yaw:0,r:3.35,paint:appleTags},
 {bit:4,origin:[56.18,-7.67,.041],yaw:0,r:2.3,paint:twinWhales},
 {bit:16,origin:bridgeKnot,yaw:-12,r:1.24,paint:echoKnot},
 {bit:32,origin:[0,-76.57,5.98],yaw:0,r:3.74,paint:blueSugar}
]
const room=[82,5,1.87]

export function drawFriendMarks(g,frame,t,stories){
 const bits=frame.friendMarks
 if(!bits)return
 const {view}=g
 for(const site of fair){
   if(!(site.bit&bits))continue
   const d=dist(view.eye,site.origin),sky=site.bit===32
   if(d>(sky?54:view.mirror?13:23)||!inView(view,site.origin,site.r))continue
   // A save can put the walker directly on the new table before the nav
   // footprint exists. Wait until the feet are safely outside its edge.
   const p=frame.walk?.p
   if(site.origin===tableFoot&&p&&Math.abs(p[2]-tableFoot[2])<1&&flat(p,tableFoot)<tableRadius-.052)continue
   const s=shop(g,site,t,view.mirror||frame.light||d>8,d>14,frame.calm)
   site.paint(s,frame,view)
   s.finish()
 }
 if(dist(view.eye,room)<14&&inView(view,room,3.68))
   thankYouCards(g,frame,stories,friends)
}
