// The street controller already owns activation, branch, elapsed phase time
// and completion. No input, save writes or timers are driven by a draw pass.
import {add,dist,blend} from '../sim.js'
import {inView,star} from './stagecraft.js'
import {shop,gold,cream,night} from './market-craft.js'
import {hat,kite} from './vignette-flying.js'
import {net,shell} from './vignette-water.js'
import {duet,bell} from './vignette-bridge.js'
import {mochi,tanuki} from './vignette-tea.js'
import {count,twins,floatLamp} from './vignette-spirits.js'
import {sketch} from './vignette-sketch.js'

const props={
 hat:[hat,.637],net:[net,.736],duet:[duet,.863],bell:[bell,.936],
 mochi:[mochi,.587],count:[count,.596],shell:[shell,.483],tanuki:[tanuki,.767],
 kite:[kite,.764],twins:[twins,.703],float:[floatLamp,.677],sketch:[sketch,.595]
}

// A moving exposure advances the preview parade. Follow that copy rather
// than leaving the lantern suspended in the carriage's original position.
function floatSite(q,frame){
 const teams=frame.street?.parades?.teams
 if(!teams)return q
 if(!frame.walk||frame.watch)return null
 let nearest,d=Infinity
 for(const m of teams){
   if(m.group!=='float')continue
   const k=dist(m.p,q.p)
   if(k<d){nearest=m;d=k}
 }
 return nearest?{...q,p:nearest.p,aim:add(nearest.p,[0,0,3.6]),yaw:nearest.yaw}:null
}

function pin(g,p,t,h,d){
 const {R,U}=g.view
 const o=add(p,[0,0,h+.036*Math.sin(t*3.284)])
 const r=Math.min(.283,.111+.007*d)
 const at=(x,z)=>add(add(o,R,r*x),U,r*z)
 const point=[at(0,1.074),at(.81,0),at(0,-1.074),at(-.81,0)]
 g.quad(...point,night)
 for(let i=0;i<4;i++)g.line(point[i],point[(i+1)%4],r*.073,gold)
 star(g,blend(o,g.view.eye,.002),r*.636,cream,1,0,.341,4)
 g.flush(0)
 g.glow(o,r*1.72,gold,.368)
 g.flush(2)
}

export function drawVignettes(g,frame,t){
 const v=g.view
 for(const item of frame.vignettes||[]){
   if(!Object.hasOwn(props,item.id))continue
   const q=item.id==='float'?floatSite(item,frame):item
   if(!q?.aim)continue
   const a=q.phase==='done'?Math.max(0,q.age||0)+(frame.photo?.drift||0):-1
   const reach=a<0?1.873:q.id==='hat'?12.217:q.id==='kite'?12.137:q.id==='duet'?3.19:2.04
   const d=dist(q.aim,v.eye)
   if(d>(v.mirror?14:32)+reach||!inView(v,q.aim,reach))continue
   const far=v.mirror||d>16
   const low=far||d>(frame.light&&!frame.photo?6.5:10)
   const s=shop(g,{origin:q.aim,yaw:q.yaw},t,low,far,frame.calm)
   const [draw,height]=props[q.id]
   draw(s,q,a)
   s.finish()
   if(q.phase==='idle'&&!v.mirror&&!frame.clean&&!frame.photo&&!frame.watch&&d<23)
     pin(g,q.aim,frame.calm?0:t,height,d)
 }
}
