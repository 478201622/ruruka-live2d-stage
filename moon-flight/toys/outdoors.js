// Calendar progress travels with the world. Loading an older town or simply
// looking at tomorrow's beach never edits it. Save only successful interactions.
import {dayKey,validDay} from '../stalls/omikuji.js'
import {observeWeather,weatherAt,nextWeather} from '../atmosphere/weather.js'
import {collect} from '../trinkets/catalog.js'
import {tideIds} from '../revel/tide-sites.js'

export const routes=[
 {id:'harbour',name:'出港小调',from:'太鼓桥',to:'海上鸟居',style:'直行'},
 {id:'blossom',name:'落樱摇篮',from:'霞樱汀',to:'风月间屋脊',style:'轻摆'},
 {id:'lantern',name:'月夜星轨',from:'花灯街',to:'表参道',style:'回旋'}
]
export const findRoute=id=>routes.find(q=>q.id===id)
export const tideMinutes=10
export const freshOutdoors=()=>({day:'',called:false,taken:[],runs:[],bottles:0})
const validList=(a,has)=>Array.isArray(a)&&new Set(a).size===a.length&&a.every(has)
export function checkOutdoors(data){
 if(data===undefined)return freshOutdoors()
 const {day,taken,runs,called,bottles}=data||{}
 if(!(day===''||validDay(day))||typeof called!=='boolean'||!Number.isSafeInteger(bottles)||bottles<0||
    !validList(taken,id=>tideIds.includes(id))||!validList(runs,findRoute)||
    (!day&&(taken.length||runs.length||called||bottles))||(!bottles&&taken.length===tideIds.length))
   throw Error('铃道或星砂记录不完整，已保留当前存档')
 return {day,called,taken:taken.slice(),runs:runs.slice(),bottles}
}
export function todayOutdoors(p,day=dayKey()){
 const old=p.outdoor
 return old.day===day?old:{...freshOutdoors(),day,bottles:old.bottles}
}
export function stepOutdoors(p,{op,id,day,at,passed,route,until}){
 // Original pre-calendar completion event, still accepted once.
 const first=!p.owned.includes('gold_bell_note')
 if(op==='trail'&&route===undefined&&at===undefined&&day===undefined)
   return passed===8&&first?{...collect(p,'gold_bell_note'),coins:p.coins+32}:p
 if(!Number.isSafeInteger(at)||at<=0||!validDay(day)||day!==dayKey(new Date(at))||day<p.outdoor.day)return p
 const o=todayOutdoors(p,day)
 if(op==='trail'){
   if(passed!==8||!findRoute(route)||o.runs.includes(route))return p
   return {...collect(p,'gold_bell_note'),coins:p.coins+30+(first?2:0),outdoor:{...o,runs:[...o.runs,route]}}
 }
 const wet=weatherAt(p.weather,at)==='tears'
 if(op==='tide'){
   // A visit to the eastern pier can call the tide once a day. Always leave
   // an active weather wish in the player's hands.
   if(wet||o.called||until!==p.weather.until||p.weather.until>at||nextWeather(p.weather,at)===null)return p
   const {weather}=observeWeather(p,'tears')
   return {...p,outdoor:{...o,called:true},weather:{...weather,lock:'tears',until:at+tideMinutes*60000}}
 }
 if(op!=='sand'||!wet||!tideIds.includes(id)||o.taken.includes(id))return p
 const taken=[...o.taken,id],full=Number(taken.length===tideIds.length)
 return {...observeWeather(p,'tears'),capsule:p.capsule+full,outdoor:{...o,taken,bottles:o.bottles+full}}
}
