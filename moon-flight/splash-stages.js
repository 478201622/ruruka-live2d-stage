// Hand-authored footprints in the same world units as the free arenas.
// Points are ordered landmarks. No mission is completed by opening a menu.
const xy=([x,y])=>({x,y})
const map=s=>({...s,points:s.points.map(xy),spawn:s.spawn.map(xy),
 cover:s.cover.map(([x,y,w,h,kind])=>({x,y,w,h,kind}))})
export const stages=[
 map({id:'pier',twist:'先打中铃音，再从远岸金桶取水。',name:'第一桶水',theme:0,short:'试枪',cap:6,par:2,
  hint:'打中铃音，去桶边取水，再打中两次。',challenge:'喷水不超过 7 次',
  tip:'点发省水。等泡泡消失，靠近再喷。',
  spawn:[[200,285],[573,285]],points:[],
  cover:[[130,106,111,79,'petals'],[312,125,79,72,'barrel'],[406,386,138,78,'crate'],
   [675,375,83,76,'barrel'],[709,105,135,74,'petals']]}),
 map({id:'alley',twist:'木箱挡水后，两侧的灯都要去。',name:'纸伞窄巷',theme:0,short:'挡水',cap:7,par:2,
  hint:'让木箱挡一发，再从任一侧绕过去反击。',challenge:'绕出窄巷前零失分',
  tip:'先在箱后等到水花溅开。上下两条小路都通。',
  spawn:[[154,320],[722,280]],points:[[335,280],[552,106],[552,454]],
  cover:[[411,172,114,216,'crate'],[165,105,86,70,'barrel'],[175,417,116,66,'petals'],
   [661,84,121,82,'petals'],[676,397,87,76,'barrel'],[849,217,68,123,'crate']]}),
 map({id:'bridge',twist:'救出伙伴，合计 5 分中要有 1 次夹击。',name:'风铃桥救援',theme:1,short:'救援',cap:9,par:4,
  hint:'到伙伴身边解开渔网，一起拿 5 分。',challenge:'呼叫伙伴并配合命中 1 次',
  tip:'接近渔网时优先躲红线。救出伙伴后点对手夹击。',
  spawn:[[129,352],[457,121],[821,129],[794,407]],points:[[457,121]],
  cover:[[232,180,101,169,'petals'],[396,239,159,110,'lotus'],[603,100,81,74,'barrel'],
   [101,82,78,73,'barrel'],[633,325,78,145,'crate'],[342,437,146,62,'buoy']]}),
 map({id:'tide',twist:'花灯沿金线来回移动，进圈喷水后跟紧它。',name:'潮汐灯市',theme:1,short:'轮换',cap:13,par:6,
  hint:'进圈喷水点灯，守住三盏。打湿抢灯的对手。',challenge:'三处灯圈都守住，不被抢分',
  tip:'失守时先打圈内的对手。中途离开太久，灯会转去另一岸。',
  spawn:[[107,279],[176,197],[878,137],[855,417]],
  points:[[270,402],[489,111],[778,350],[503,446],[776,116]],
  cover:[[161,81,91,67,'barrel'],[303,149,83,126,'crate'],[407,306,77,74,'barrel'],
   [572,191,88,165,'lotus'],[699,416,113,62,'petals'],[823,215,79,73,'barrel']]}),
 map({id:'koi',twist:'从月门反向护送，过弯喷水转动水轮，再取水。',name:'锦鲤夜渡',theme:2,short:'护送',cap:21,par:10,
  hint:'护送鱼车，过弯时喷水转动水轮、去水边取水。',challenge:'和队友一起护车满 5 秒',
  tip:'在金圈靠前的位置引路，到弯道再停下。红队堵车就先喷水。',
  spawn:[[116,338],[171,453],[888,162],[853,417]],
  points:[[201,383],[379,383],[379,158],[644,158],[644,352],[864,352]],
  cover:[[103,90,113,77,'petals'],[221,214,77,73,'barrel'],[438,226,134,105,'crate'],
   [440,425,86,65,'barrel'],[764,237,99,58,'buoy'],[733,84,88,69,'barrel']]}),
 map({id:'moon',twist:'解网后到金桶取水点灯，再到金池取水点灯，最后护车。',name:'满月巡灯',theme:2,short:'巡灯',cap:22,par:10,
  hint:'先救人，进圈喷水守两盏灯，再护送鱼车。',challenge:'在两处不同的水源取过水',
  tip:'给下一个灯圈留几发水。遇到两人封路，叫伙伴一起打。',
  spawn:[[99,222],[282,387],[821,148],[877,398]],
  points:[[282,387],[427,110],[545,435],[570,386],[709,386],[709,197],[872,197]],
  cover:[[210,120,100,146,'crate'],[97,391,87,69,'barrel'],[367,303,93,82,'barrel'],
   [489,204,125,94,'lotus'],[614,70,112,63,'petals'],[775,282,73,97,'barrel'],
   [375,455,78,55,'buoy']]})
]

const backRoute=stages[4].points.slice().reverse()
const backTeam=[[929,374],[843,455],[116,338],[171,453]].map(xy)
export const landmarks=(i,tide)=>i===4&&tide?backRoute:stages[i].points
export const starts=(i,tide)=>i===4&&tide?backTeam:stages[i].spawn

// Each pouch has its own finite stock. Changing slots never refreshes it.
export const items=[
 {id:'boots',name:'纸鸢靴',short:'疾跑',color:'#76eed6',uses:3,water:1,ticks:85,
  help:'耗 1 水，跑快 85% 持续 1.4 秒。可边跑边喷，适合抢灯。'},
 {id:'parasol',name:'晴纸伞',short:'撑伞',color:'#ffbdad',uses:2,water:0,ticks:142,
  help:'挡水 2.4 秒。撑伞时不能开枪，可以取水、救人。'},
 {id:'bell',name:'风铃饵',short:'诱敌',color:'#ffe492',uses:2,water:0,ticks:210,
  help:'在脚下留铃 3.5 秒。附近红队会对铃瞄准，放下就走。'},
 {id:'net',name:'桂花网',short:'撒网',color:'#e6ccff',uses:2,water:2,ticks:192,
  help:'耗 2 水，网住前方最近的对手 3.2 秒。网里减速，不能堵车抢灯。'},
 {id:'knot',name:'并蒂结',short:'召回',color:'#ffabc4',uses:2,water:0,ticks:300,
  help:'组队可用。喊伙伴来支援 5 秒，一起救援、守灯或推车更快。'},
 {id:'surge',name:'潮鸣筒',short:'蓄浪',color:'#9bd7ff',uses:3,water:2,ticks:0,
  help:'先耗 2 水蓄力，下次喷水另耗 1 水，射出五束高速水花。遇墙和泡泡仍会挡住。'}
]
export const itemById=Object.fromEntries(items.map(it=>[it.id,it]))
export const saveKey='moon.splash.v1'
export function stageOpen(profile){
 const first=stages.findIndex(s=>!profile.best[s.id])
 return first===-1?stages.length-1:first
}
export const available=profile=>items.slice(0,stageOpen(profile)+1).map(i=>i.id)
// These are preferences only. Reading or changing the pouch cannot unlock
// a stage, grant stock or write campaign results.
const equipmentKey='moon.splash.equipment.v1'
function validSlots(ids,profile){
 const unlocked=available(profile)
 return Array.isArray(ids)&&ids.length<=2&&new Set(ids).size===ids.length&&ids.every(k=>unlocked.includes(k))
}
export function readSlots(profile){
 try{
   const ids=JSON.parse(localStorage.getItem(equipmentKey))
   if(validSlots(ids,profile))return ids
 }catch{}
 return [...profile.slots]
}
export function storeSlots(ids,profile){
 if(!validSlots(ids,profile))return false
 try{localStorage.setItem(equipmentKey,JSON.stringify(ids));return true}catch{return false}
}
export function loadStory(raw){
 let obj
 try{obj=JSON.parse(raw)}catch{}
 const p={version:1,best:{},tides:{},kit:0,ally:2,slots:['boots'],last:0}
 if(!obj||obj.version!==1)return p
 for(const s of stages){
  const stars=obj.best?.[s.id]
  if(![1,2,3].includes(stars))break
  p.best[s.id]=stars
  if(obj.tides?.[s.id]===true)p.tides[s.id]=true
 }
 if([0,1,2,3].includes(obj.kit))p.kit=obj.kit
 if([1,2,3].includes(obj.ally))p.ally=obj.ally
 if(Array.isArray(obj.slots))p.slots=[...new Set(obj.slots.filter(id=>available(p).includes(id)))].slice(0,2)
 p.last=Number.isInteger(obj.last)&&obj.last>=0?Math.min(stageOpen(p),obj.last):stageOpen(p)
 return p
}
export function recordStage(previous,{index,stars,tide,kit,ally,slots}){
 if(!stages[index]||index>stageOpen(previous)||![1,2,3].includes(stars))return previous
 const p=loadStory(JSON.stringify(previous)),id=stages[index].id
 if(tide&&!p.best[id])return previous
 p.best[id]=Math.max(p.best[id]||0,stars)
 if(tide)p.tides[id]=true
 p.last=Object.keys(p.best).length===stages.length?Math.min(index+1,stages.length-1):stageOpen(p)
 p.kit=kit;p.ally=ally||previous.ally;p.slots=slots
 return loadStory(JSON.stringify(p))
}
