// The rings are off the old landmark positions, including the firework
// stamp and the first fishing lesson. Walking up to either still works.
import {flat} from '../sim.js'
export const stagesHere=[
 {id:'fox_taiko',tag:'赤狐太鼓',gate:[1.39,-86.48,1.735],p:[0,-83.3,1.79],act:'drum'},
 {id:'sakura_fan',tag:'夜樱扇舞',gate:[77.59,33.34,.878],p:[76.04,37.28,.975],act:'fan'},
 {id:'street_band',tag:'乐师合奏',gate:[1.73,17.46,5.8],p:[1.73,20.85,5.84],act:'flute'},
 {id:'star_duet',tag:'星纱双人舞',gate:[-1.39,-86.48,1.735],p:[0,-83.3,1.79],act:'duet'}
]
export const foxGate=[-1.74,44.72,5.79]
export const anchor={p:[0,80,6.08],yaw:0}
export const booth=[80.75,7.23,.48]
export function invitation(out){
 const {trip:w,env}=out
 if(w.destination||env.inAir()||w.actor.aboard||out.tea.editing||!out.tea.words.hidden||
   env.sky.water.active||env.sky.seating.active||out.adventures?.active||out.range.active||out.market.active)return null
 const near=(p,r)=>Math.abs(w.p[2]-p[2])<.78&&flat(w.p,p)<r
 const level=env.sky.world.data.teahouse?.level||1
 if(w.roof)return w.roof.id==='tea'&&!w.motion.holding&&level>=6&&near([81.76,2.45,5.272],1.24)?
   {label:'屋顶观星茶台',link:'service/rooftop'}:null
 if(level>=4&&near([78.38,2.87,.48],1.04))return {label:'临水露台 · 饮茶',link:'service/terrace'}
 if(near(foxGate,2.1))return {label:'紫狐灯 · 八番街',link:'alley'}
 if(out.tea.open&&near(booth,1.05)&&flat(w.p,out.tea.points.room.p)>.95)return {label:'深夜茶席',link:'service'}
 const s=stagesHere.find(q=>near(q.gate,1.13))
 return s?{label:'同台 · '+s.tag,link:'rhythm/'+s.id}:null
}
