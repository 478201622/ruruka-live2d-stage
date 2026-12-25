// Only the last visit to each story is saved. The current selection and
// temporary effects belong to this page, independent of walking/flight mode.
import {dayKey,validDay} from '../stalls/omikuji.js'
import {random,flat,dist} from '../sim.js'
import {clearSight} from '../revel/visibility.js'

export const vignettes=[
 {id:'hat',title:'屋檐上的蓝帽子',place:'表参道',npc:'arch',air:true,
  intro:'刚才我朝风打了个招呼……它把我的帽子带走啦！',
  ask:'飞到蓝帽子旁，轻轻碰一下。',coins:25,
  outro:'接住了！这次把手按在帽檐上，一起扮个鬼脸吧？',pose:'peace'},
 {id:'net',title:'挑哪一张纸网',place:'东市捞金鱼',npc:'ds',
  intro:'薄的能抄近路，厚的应该不容易破。你说呢？',ask:'给大肥鱼挑一张纸网。',feed:2,
  options:[
    ['thin','选薄网','刚碰水就破了个洞……呀，小鱼还特地游回来钻了一遍！'],
    ['thick','选厚网','网倒是没破。你看，我捞到了……满满一兜月光！']
  ]},
 {id:'duet',title:'鼓点还是花火',place:'太鼓桥',npc:'kirishima-mio',with:'star_lan',
  intro:'澪想用鼓点叫醒桥影，Star Lan 想先点燃夜空。',ask:'投一票，看五秒钟的迷你开场。',coins:20,
  options:[
    ['drum','先敲鼓','咚、咚！最后一声鼓点刚好赶上第一朵花火。'],
    ['firework','先放花火','星星先落下来了！看，桥面正跟着它们一闪一闪。']
  ]},
 {id:'bell',title:'吹歪的风铃签',place:'太鼓桥',titleBy:'露露卡',
  intro:'红白纸签打了个转，把挂钩绕歪了。',ask:'把风铃挂钩扶正。',coins:15,
  outro:'风又穿过去啦。三道小小的光圈，好像在跟我道谢。'},
 {id:'mochi',title:'落单的樱饼',place:'霞樱汀',npc:'tml',
  intro:'咦，最后那块樱饼怎么长翅膀了？',ask:'朝叼着樱饼的纸鹤挥挥手。',snack:1,
  outro:'它乖乖放下了。下次给它折一块纸做的樱饼吧！'},
 {id:'count',title:'数错的灯笼',place:'花灯街',npc:'arch',
  intro:'我数到第七盏，它就偷偷挪到第一盏。你也看见了吗？',ask:'用白杖星耀照亮晃动的那盏灯。',coins:30,
  outro:'原来是只灯笼精！你看，它把脸藏进流苏里了。'},
 {id:'shell',title:'退潮闪光贝',place:'海上鸟居',titleBy:'露露卡',weather:'tears',
  intro:'蓝眼泪退下去，沙上却留下了一小片海。',ask:'拾起发光的贝壳，贴近耳朵。',coins:35,ripple:true,
  outro:'嘘……浪花都躲在里面，正一下一下地数着星星。'},
 {id:'tanuki',title:'偷听茶香的狸猫',place:'風月間北门',titleBy:'露露卡',
  intro:'小家伙趴在门缝边，好认真地嗅着桂花香。',ask:'放一瓣落樱，引它转过头。',pose:'wave',
  outro:'花瓣落到它额头上啦！趁它还没甩掉，快拍下来。'},
 {id:'kite',title:'断线的迷你风筝',place:'西市',titleBy:'露露卡',air:true,
  intro:'一尾小金鱼挂在牌楼上，还在朝云朵摆尾。',ask:'飞近金鱼风筝，碰一下松开线结。',coins:25,
  outro:'这回天上也有金鱼游啦！不知道它会游到哪颗星旁边。'},
 {id:'twins',title:'猜拳的灯笼精',place:'花灯街角',titleBy:'露露卡',
  intro:'两只小灯笼都说自己赢了。左边是石头，右边是剪刀……',ask:'举手判定，哪一只赢了？',coins:20,
  options:[['left','左边赢','小家伙高兴得跳了起来，把一兜星屑都抖出来了！'],
    ['right','右边赢','剪刀碰上石头会被挡住哦，再判一次吧。']]},
 {id:'float',title:'给花车加一盏灯',place:'巡游路上',titleBy:'花车上的小演员',
  intro:'这边还空着一小格，就等你的灯啦。',ask:'跟上花车，按 V 应援。',coins:20,
  outro:'亮起来啦！送你这张彩纸贴纸，颜色和车上的灯一样。'},
 {id:'sketch',title:'雾岛澪的晚风速写',place:'月读川床',npc:'kirishima-mio',
  intro:'风把你的裙角吹成了一朵小浪花。能当一会儿我的模特吗？',
  ask:'在桥影边站定 3 秒。',coins:25,
  outro:'画好啦！今日模特评语：比海风慢半拍，刚好让星星追得上。'}
]
const catalog=new Map(vignettes.map(v=>[v.id,v]))
export const vignetteById=id=>catalog.get(id)
const validChoice=(story,choice)=>story.options?
 story.options.some(a=>a[0]===choice)&&(story.id!=='twins'||choice==='left'):choice===''
export function vignetteLine(id,choice){
 const story=catalog.get(id)
 return story?.options?.find(a=>a[0]===choice)?.[2]||story?.outro||''
}
const fail=()=>{throw Error('街头奇遇记录不完整，已保留当前进度')}
const safe=n=>Number.isSafeInteger(n)&&n>=0
const record=o=>o&&typeof o==='object'&&!Array.isArray(o)
export const emptyVignettes=()=>({v:1,seq:0,done:{}})
export function checkVignettes(raw){
 if(raw===undefined)return emptyVignettes()
 if(!record(raw)||raw.v!==1||!safe(raw.seq)||!record(raw.done))fail()
 const done={},keys=Object.keys(raw.done)
 if(keys.length>raw.seq||!!keys.length!==!!raw.seq)fail()
 for(const id of keys){
   const story=catalog.get(id),q=raw.done[id]
   if(!story||!record(q)||!validDay(q.day)||!validChoice(story,q.choice))fail()
   done[id]={day:q.day,choice:q.choice}
 }
 return {v:1,seq:raw.seq,done}
}

// Rewards are determined by the story rather than fields on an input event.
// Keep settlement and wallet changes together in the caller's world commit.
export function claimVignette(state,e,today=dayKey()){
 const story=catalog.get(e?.id)
 if(!story||!state||e.type!=='purse'||e.op!=='vignette'||e.seq!==state.seq||!safe(state.seq+1)||
    !validDay(today)||e.day!==today||!validChoice(story,e.choice))return null
 const {id,day,choice}=e
 if(state.done[id]?.day>=day)return null
 const done={...state.done,[id]:{day,choice}}
 const {coins=0,snack=0,feed=0,ripple=false}=story
 return {vignettes:{v:1,seq:state.seq+1,done},reward:{coins,snack,feed,ripple}}
}

// Prefer undiscovered stories, then new rewards. Keep one flight, and one
// story per street at most. The tide can fill the third slot as it changes.
export function vignetteVisit(state,seed,today=dayKey(),available=vignettes.map(v=>v.id)){
 const rng=random(seed)
 const slots=rng()<.5?2:3
 const pool=vignettes.filter(v=>!v.weather&&available.includes(v.id)).map(v=>{
   const last=state.done[v.id]?.day
   return {v,rank:rng()+(last===today?2:last?1:0)}
 }).sort((a,b)=>a.rank-b.rank)
 const base=[],places=new Set()
 for(const {v} of pool){
   const place=v.place.replace('花灯街角','花灯街')
   if(places.has(place)||v.air&&base.some(id=>catalog.get(id).air))continue
   places.add(place);base.push(v.id)
   if(base.length===slots)break
 }
 return {base,tidal:available.includes('shell')&&(!state.done.shell||state.done.shell.day<today||rng()<.4)}
}
export function vignetteList(visit,weather,keep){
 const {base,tidal}=visit
 if(!tidal||weather!=='tears'||base.length===3&&keep===base[2])return base
 return [...base.slice(0,2),'shell']
}

const point=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)
function segmentDistance(a,b,p){
 const v=b.map((c,i)=>c-a[i])
 const den=v[0]**2+v[1]**2+v[2]**2
 const t=den?Math.max(0,Math.min(1,v.reduce((s,n,i)=>s+n*(p[i]-a[i]),0)/den)):0
 return dist(p,a.map((c,i)=>c+t*v[i]))
}
export function flightTouch(city,aim,p,prior){
 if(!point(p)||!point(aim))return false
 if(dist(p,aim)<1.62&&clearSight(city,p,aim))return true
 // Only sweep actual short flight segments, never a jump across town.
 return !!(point(prior)&&dist(prior,p)<2.8&&segmentDistance(prior,p,aim)<1.62&&
    clearSight(city,prior,aim)&&clearSight(city,p,aim))
}
export function shineHit(city,aim,origin,target){
 if(!point(origin)||!point(target)||!point(aim))return false
 const from=[origin[0],origin[1],origin[2]+1.12]
 // A manually aimed beam may end on the background behind this lantern.
 return dist(from,aim)<10&&segmentDistance(from,target,aim)<.86&&clearSight(city,from,aim)
}
export function canReachVignette(city,site,p,air=false){
 if(!site||!point(p)||!point(site.p))return false
 if(site.id==='float')return dist(site.p,p)<9&&Math.abs(site.p[2]-p[2])<4.5
 if(air)return !!catalog.get(site.id)?.air&&dist(p,site.aim)<19
 return flat(site.p,p)<=2.55&&Math.abs(site.p[2]-p[2])<.94&&city.line(p,site.p)
}
export function sketchSeconds(elapsed,p,previous,dt,moving){
 return !moving&&point(previous)&&dist(p,previous)<.012?
   Math.min(3,elapsed+Math.max(0,Math.min(.15,dt))):0
}
