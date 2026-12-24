import {collect} from '../trinkets/catalog.js'
import {dayKey,validDay} from '../stalls/omikuji.js'
import {wrap,dist} from '../sim.js'

// The anchor is the visitor's foot on a walk, or the pilot's centre in flight.
// The final view must also match the actual camera direction of the still.
export const postcards=[
 ['vf_torii_window','鸟居框月','gate','海上鸟居','月夜','低角度，借两根朱柱框出夜空。','海上月',35,180,-14],
 ['vf_bridge_sakura','樱枝拂桥','sakura','霞樱汀','晚霞','从樱树下回望太鼓桥的弧顶。','暮樱',35,-103,1],
 ['vf_river_mirror','川床星倒影','river','月读川床','月夜或蓝眼泪','镜头压低，沿着水面找倒影。','镜水',45,114,9],
 ['vf_tea_window','一窗暖灯','north','风月间北门','月夜','从门前看进发着暖光的窗子。','归窗',35,179,3],
 ['vf_umbrella_lane','红伞长廊','parasol','和伞参道','太阳雨','低角度顺着台阶拍红伞。','晴雨',45,4,-9],
 ['vf_roof_lanterns','屋脊灯海','wish','花灯街上空','晴夜或孔明灯雨','在街口上空，俯拍屋脊与灯笼。','星街',40,180,24],
 ['vf_stage_bloom','舞殿花开','fireworks','海上舞殿','月夜','仰拍舞殿飞檐，等花火撑开。','焰心',40,1,-15],
 ['vf_veil_back','轻纱回眸','glow','表参道','晨光 · 白衣','背对镜头，借一缕晨光照亮头纱。','初霁',35,180,1],
 ['vf_shadow_bridge','影界双桥','chime','太鼓桥','月夜 · 黑衣','让黑衣裙摆与桥面在画面里相接。','双生',45,-87,6],
 ['vf_parade_wave','花车同框','wish','花灯街','比 V 留影','面向巡游街口，摆出比 V 的姿势。','欢呼',40,2,3],
 ['vf_aurora_bay','极光之湾','gate','海上鸟居高空','极光之夜','高处回望月湾，留下天幕与鸟居。','天幕',55,6,-5],
 ['vf_companion_tea','同席茶影','seat','风月间茶席','晚霞 · 北门已开','在窗边把店主与茶席一同拍下。','雅叙',40,0,6]
].map(([id,title,spot,where,need,hint,stamp,coins,yaw,pitch])=>({id,title,spot,where,need,hint,stamp,coins,yaw,pitch}))
export const byCard=Object.fromEntries(postcards.map(c=>[c.id,c]))
const ids=Object.keys(byCard)
const known=id=>typeof id==='string'&&Object.hasOwn(byCard,id)
const bad=()=>{throw Error('寻景手帐不完整，已保留当前存档')}
export const freshCards=()=>({day:'',seq:0,picks:[],stamps:{}})
const photoId=id=>typeof id==='string'&&/^[\w-]{1,80}$/.test(id)
export function checkCards(v){
 if(v===undefined)return freshCards()
 if(!v||!Number.isSafeInteger(v.seq)||v.seq<0||!Array.isArray(v.picks)||
   !v.stamps||typeof v.stamps!=='object'||Array.isArray(v.stamps)||
   (v.day===''?v.seq||v.picks.length||Object.keys(v.stamps).length:
     !validDay(v.day)||!v.seq||v.picks.length!==3)||
   new Set(v.picks).size!==v.picks.length||v.picks.some(id=>!known(id)))bad()
 const keys=Object.keys(v.stamps)
 if(keys.some(id=>!known(id)||!photoId(v.stamps[id]))||new Set(Object.values(v.stamps)).size!==keys.length)bad()
 return {day:v.day,seq:v.seq,picks:[...v.picks],stamps:{...v.stamps}}
}
export function requirement(c,{light='night',form,weather='clear',open}){
 switch(c.id){
   case 'vf_umbrella_lane':return weather!=='fox_rain'?'等太阳雨再来':''
   case 'vf_roof_lanterns':return !['clear','lantern_rain'].includes(weather)?'等晴夜或孔明灯雨':''
   case 'vf_aurora_bay':return weather!=='aurora'?'等极光出现':''
   case 'vf_bridge_sakura':return light!=='dusk'?'把窗外调到晚霞':''
   case 'vf_companion_tea':return !open?'先送樱枝开北门':light!=='dusk'?'在茶席换成晚霞':''
   case 'vf_veil_back':return form!=='white'?'换上白色礼装':light!=='dawn'?'把窗外调到晨光':''
   case 'vf_shadow_bridge':if(form!=='shadow')return '换上黑色礼装'
     break
   case 'vf_river_mirror':if(weather==='tears')return ''
     break
   case 'vf_parade_wave':return ''
 }
 return light==='night'?'':'把窗外调到月夜'
}
export function cardPlace(c,trip,points){
 if(c.id==='vf_roof_lanterns')return {p:[0,31,16.4],air:true}
 if(c.id==='vf_aurora_bay')return {p:[0,-76,14.58],air:true}
 const spot=c.spot==='north'?points.gate:c.spot==='seat'?points.room:trip.list.find(s=>s.id===c.spot)
 return {p:spot.p,air:false}
}
export function checkFrame(c,place,state){
 const {p,cam,air,landscape,pose}=state
 const distance=dist(p,place.p),yaw=wrap(c.yaw-cam.yaw),pitch=c.pitch+cam.pitch
 const need=requirement(c,state)
 let issue=need
 if(!issue){
   if(air!==place.air||distance>4.5)issue='回到'+c.where+'的取景处'
   else if(Math.abs(yaw)>18)issue=(yaw>0?'向右转 ':'向左转 ')+Math.round(Math.abs(yaw))+'°'
   else if(Math.abs(pitch)>14)issue=(pitch>0?'俯拍 ':'仰拍 ')+Math.round(Math.abs(pitch))+'°'
   else if(['vf_parade_wave','vf_shadow_bridge','vf_veil_back','vf_companion_tea'].includes(c.id)&&landscape)issue='关闭纯景，拍下人物'
   else if(c.id==='vf_parade_wave'&&pose!=='peace')issue='动作选「比 V」'
 }
 return {match:!issue,issue,distance,yaw,pitch}
}
function shuffled(day){
 // All visitors get the same three recommendations on a date. Their own
 // unresolved cards and local swaps are then preserved across departures.
 let seed=Number(day.replaceAll('-',''))
 const a=ids.slice()
 for(let i=a.length-1;i>0;i--){
   seed=(Math.imul(seed,1664525)+1013904223)>>>0
   const k=seed%(i+1)
   ;[a[i],a[k]]=[a[k],a[i]]
 }
 return a
}
export function dailyCards(cards,day=dayKey()){
 if(cards.day===day)return cards.picks.slice()
 const todo=cards.picks.filter(k=>!cards.stamps[k])
 const order=shuffled(day),welcome=['vf_torii_window','vf_river_mirror','vf_stage_bloom','vf_tea_window','vf_parade_wave']
 const newOnes=order.filter(k=>!todo.includes(k)&&!cards.stamps[k])
 if(!cards.day)newOnes.sort((a,b)=>Number(!welcome.includes(a))-Number(!welcome.includes(b)))
 return [...new Set([...todo,...newOnes,...order])].slice(0,3)
}
export function swapCard(p,{day,id,seq}){
 const old=p.cards
 if(!validDay(day)||!known(id)||seq!==old.seq)return p
 const picks=dailyCards(old,day),i=picks.indexOf(id)
 if(i<0)return p
 const order=shuffled(day),at=order.indexOf(id)
 const group=order.slice(at+1).concat(order.slice(0,at)).filter(k=>!picks.includes(k))
 picks[i]=group.find(k=>!old.stamps[k])||group[0]
 const cards={...old,seq:old.seq+1,picks,day}
 return {...p,cards}
}
export function stampCard(p,post,photo){
 const old=p.cards,id=post?.id,day=post?.day
 if(!known(id)||!validDay(day)||post.seq!==old.seq||old.stamps[id]||
   !photoId(photo)||Object.values(old.stamps).includes(photo))return p
 const picks=dailyCards(old,day)
 if(!picks.includes(id))return p
 const stamps={...old.stamps,[id]:photo},cards={day,seq:old.seq+1,picks,stamps}
 const next={...p,cards,coins:p.coins+byCard[id].coins}
 return Object.keys(stamps).length===3?collect(next,'instant_cam'):next
}
