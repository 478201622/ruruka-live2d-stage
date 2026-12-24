// The same samples are exposed to the camera for scoring and drawing.
// Geometry is culled per pass; it never advances an animal or a stopwatch.
import {dist} from '../sim.js'
import {inView} from './stagecraft.js'
import {shop} from './market-craft.js'
import {littleBird,crane,sleepy,lotusFrog} from './sight-animals.js'
import {moth,butterflies,lanternGame,jellyfish,skyChimes} from './sight-lights.js'
import {weddingLine,skyWhale,lanternDragon} from './sight-weather.js'
import {gateOwl,prism,peaceImp} from './sight-actions.js'
import {paperChase,drummer,heartWhales} from './sight-invitations.js'
import {moonDeer,silkKoi,lightFox} from './sight-seasons.js'

const paint={
 torii_tanuki:sleepy,parasol_cat:sleepy,stage_crane:crane,sakura_tea_thief:crane,
 glow_sparrow:littleBird,sakura_finch:littleBird,river_frog:lotusFrog,
 chime_moth:moth,shadow_star_butterflies:butterflies,wish_lantern_imp:lanternGame,
 tear_jellyfish:jellyfish,bridge_chord_bells:skyChimes,
 fox_wedding_line:weddingLine,aurora_whale:skyWhale,sky_lantern_dragon:lanternDragon,
 gate_owl:gateOwl,rainbow_sprayer:prism,wish_peace_imp:peaceImp,
 crane_chase:paperChase,stage_firework_fox:drummer,river_heart_whales:heartWhales,
 shadow_moon_deer:moonDeer,tana_wish_koi:silkKoi,rare_guest_nap:lightFox
}
export function drawSights(g,frame){
 const v=g.view
 for(const q of frame.sights){
   const d=dist(q.p,v.eye),reach=q.h>4?9:q.h>1?3:1.47
   if(d>(v.mirror?14:34+reach)||!inView(v,q.p,reach))continue
   const far=v.mirror||d>14+2*reach
   const low=far||d>(frame.light&&!frame.photo?6:10)+reach
   const s=shop(g,{origin:q.p,yaw:q.yaw},q.phase,low,far,frame.calm)
   paint[q.id](s,q)
   s.finish()
 }
}
