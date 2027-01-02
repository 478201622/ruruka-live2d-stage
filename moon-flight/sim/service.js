import {availableMenu,dishBy,hasDish,orders,hasShow,requestDish,validRequest,taste,validGuest} from './menu.js'
import {earned,ornaments,upgradeCost,renovations} from './upgrades.js'
import {atGlass} from '../fishing/records.js'
import {bySky,observeWeather} from '../atmosphere/weather.js'

const initial=()=>({v:1,level:1,rep:0,nights:0,menu:[],ornaments:[],fans:0,from:null,fanDish:null,shift:null,last:null})
export const house=w=>w.teahouse||initial()
const whole=n=>Number.isSafeInteger(n)&&n>=0
const unique=l=>new Set(l).size===l.length
const menuOK=m=>Array.isArray(m)&&m.length===3&&unique(m)&&m.every(hasDish)
const invalid=()=>{throw Error('茶席记录不完整，已保留当前世界')}
const slots=h=>h.level>=4?7:5
function readShift(s,night,done){
 if(!s||s.night!==night||!menuOK(s.menu)||!Array.isArray(s.guests)||!Array.isArray(s.served)||
   ![5,7].includes(s.regular)||s.guests.length<s.regular||s.guests.length>s.regular+2||
   !whole(s.charm)||s.charm>100||!whole(s.garnish)||s.garnish>ornaments.length||
   s.served.length>s.guests.length||done!==(s.served.length===s.guests.length))invalid()
 const guests=Array.from(s.guests,(g,i)=>{
   if(!g||!validGuest(g.id)||!hasDish(g.dish)||(i<s.regular?g.fan!==undefined:g.fan!==true))invalid()
   return {id:g.id,dish:g.dish,...(g.fan?{fan:true}:{})}
 })
 if(!unique(guests.map(g=>g.id)))invalid()
 const served=Array.from(s.served,o=>{
   if(!o||!s.menu.includes(o.dish)||![0,1,2].includes(o.care))invalid()
   return {dish:o.dish,care:o.care}
 })
 return {night,regular:s.regular,guests,served,menu:s.menu.slice(),charm:s.charm,garnish:s.garnish}
}
export function checkHouse(raw,open,alley,pond,purse){
 if(raw===undefined)return {}
 const {v,level,rep,nights,fans,from=null,menu,ornaments:placed,shift,last}=raw||{}
 if(v!==1||!whole(level)||level<1||level>6||!whole(rep)||rep<renovations[level-1].rep||
    !whole(nights)||![0,1,2].includes(fans)||from!==null&&(!fans||!hasShow(from))||!Array.isArray(menu)||
    (shift||nights?!menuOK(menu):menu.length!==0)||!Array.isArray(placed)||placed.length>ornaments.length||
    !unique(placed)||placed.some(id=>!earned({alley,pond,teahouse:raw}).includes(id))||
    !open&&(shift||level>1||nights||rep||placed.length))invalid()
 const current=shift===null?null:readShift(shift,nights+1,false)
 const previous=last===null?null:readShift(last,nights,true)
 if(!!previous!==!!nights||current&&current.regular!==slots(raw)||
   (current||previous)?.menu.some((d,i)=>d!==menu[i]))invalid()
 // Older v1 slips stored the stage alone. Give them a stable order once
 // on load, while retaining the earliest count-only audience records.
 const world={teahouse:raw,pond,purse}
 const fanDish=raw.fanDish??(from?requestDish(world,from):null)
 if(fanDish!==null&&(!validRequest(from,fanDish)||!availableMenu(world).includes(fanDish)))invalid()
 return {teahouse:{v,level,rep,nights,menu:menu.slice(),ornaments:placed.slice(),fans,from,fanDish,shift:current,last:previous}}
}
export function ambience(w){
 const p=w.pond,glass=atGlass(p)
 return Math.min(100,p.tank.length*2+glass.reduce((sum,f)=>sum+({N:2,R:3,SR:5,SSR:8}[f.rank]||2)+(f.shiny?2:0),0)+
   w.wallPhotos.filter(Boolean).length*3+house(w).ornaments.length*6+(house(w).level-1)*3)
}
export function preview(w,menu,sky,seed){
 const h=house(w)
 return orders(w,menu,sky,slots(h),h.fans,seed)
}
const rumors=[
 '第三盏纸灯有时会眨眼。在花灯街北头见到紫狐灯，进去数一数。',
 '太鼓一响，跟着金圈按空格就能上台。谢幕后我带朋友来。',
 '锦灯市望楼要朝天甩竿。百鬼夜行饵能引来一尾提幽灯的鱼。',
 '花灯街挂狐灯的那条巷子，平时只有四根灯柱。多一根就回头。',
 '有时猫比石灯笼还高。别碰它的胡须，往回走就好了。',
 '霞樱汀那一段扇舞是三拍子。先听一、二、三，手就跟上了。',
 '去雪灯楼看看初雪，再把竿带到川床。水里会结一小朵霜花。',
 '水边用紫色的百鬼夜行饵。看到戴狐面的鲤鱼，先等它咬实。',
 '晴夜去这间茶寮的屋顶，天上的灯鲤尾巴像弯月亮。',
 '刚才那个抱琴的乐师在花灯街等你，听准重拍，路人也跟着挥灯。',
 '花灯街的海风小车转起来，桥上空就会有透明的水母。',
 '舞殿那位银发旅人会把舞步反过来跳。试试和她左右照镜子。'
]
export function serveValue(s,i,dish,care){
 const g=s.guests[i],match=taste(g.dish,dish),perfect=match==='favorite',fan=!!g.fan
 const price=dishBy[dish].price
 const tip=(perfect?16:match==='close'?6:0)+(fan?18:0)+Math.floor(s.charm/8)+care*3
 const rep=(perfect?10:match==='close'?7:4)+(fan?2:0)+Math.floor(s.charm/30)
 const clue=perfect?rumors[(s.night*5+i+7)%rumors.length]:''
 const line=perfect?dishBy[dish].thanks:match==='close'?'原来也有这股'+dishBy[dish].tags.find(k=>dishBy[g.dish].tags.includes(k))+'的味道，正合适。':'今天换个口味。下一次也想试试'+dishBy[g.dish].name+'。'
 const souvenir=s.garnish&&i===1?ornaments[s.garnish-1].line:''
 return {coins:price+tip,price,rep,tip,match,fan,clue,line,souvenir}
}
export function receipt(s){
 const entries=s.served.map(({dish,care},i)=>serveValue(s,i,dish,care))
 const total=k=>entries.reduce((n,o)=>n+o[k],0)
 return {entries,coins:total('coins'),rep:total('rep'),tip:total('tip'),favorites:entries.filter(o=>o.match==='favorite').length}
}
export function runService(w,e){
 if(w.tea.branch!=='delivered')return w
 const h=house(w),s=h.shift
 const update=(fields,coins=0,purse=w.purse)=>({...w,teahouse:{...h,...fields},purse:{...purse,coins:purse.coins+coins}})
 if(e.op==='serve'){
   if(!s||e.night!==s.night||e.index!==s.served.length||!s.menu.includes(e.dish)||![0,1,2].includes(e.care))return w
   const sale=serveValue(s,e.index,e.dish,e.care)
   const next={...s,served:[...s.served,{dish:e.dish,care:e.care}]}
   const more=next.served.length<next.guests.length
   return update({rep:h.rep+sale.rep,...(more?{shift:next}:{shift:null,last:next,nights:s.night})},sale.coins)
 }
 if(s)return w
 if(e.op==='open'){
   if(e.night!==h.nights+1||!menuOK(e.menu)||typeof e.sky!=='string'||!Object.hasOwn(bySky,e.sky))return w
   const options=availableMenu(w,e.sky)
   if(e.menu.some(d=>!options.includes(d)))return w
   if(e.seed!==undefined&&(!whole(e.seed)||e.seed>0xffffffff))return w
   const menu=e.menu.slice(),guests=preview(w,menu,e.sky,e.seed)
   const garnish=1+ornaments.findIndex(o=>o.id===h.ornaments.at(-1))
   const shift={night:e.night,regular:slots(h),guests,served:[],menu,charm:ambience(w),garnish}
   return update({menu,shift,fans:0,from:null,fanDish:null},0,observeWeather(w.purse,e.sky))
 }
 if(e.op==='upgrade'){
   const q=upgradeCost(h.level)
   if(q&&q.level===e.level&&w.purse.coins>=q.cost&&h.rep>=q.rep)return update({level:q.level},-q.cost)
 }
 if(e.op==='place'&&earned(w).includes(e.id)&&e.place===!h.ornaments.includes(e.id))
   return update({ornaments:e.place?[...h.ornaments,e.id]:h.ornaments.filter(id=>id!==e.id)})
 return w
}
