// Tonight's list travels inside the world backup. Local invitations contain
// only an existing item key, never a model payload or user-written markup.
import {flat,angle,coords} from '../sim.js'
import {streetFriend} from '../scene/town-npcs.js'
import {rambleStories,travelerId} from './ramble.js'
import {seatHeight} from '../toys/seat-sites.js'
const local=i=>i?.id&&['guest','keeper'].includes(i.role)&&['rig','cubism'].includes(i.asset?.kind)
export const partyId=i=>travelerId(i)||(local(i)?'local:'+i.id:null)
const inList=(id,items)=>typeof id==='string'&&(Object.hasOwn(rambleStories,id)||
 (id.startsWith('local:')&&items.some(i=>local(i)&&id==='local:'+i.id)))
export function teaList(party,items){
 if(party===undefined)return {}
 if(!Array.isArray(party)||party.length>3||party.some(v=>typeof v!=='string'||!/^([a-z0-9_-]+|local:[a-z0-9-]{1,50})$/.test(v))||
    new Set(party).size!==party.length)throw Error('茶会名单不完整，已保留当前世界')
 // A model removed by the owner or no longer installed leaves its seat free.
 const next=party.filter(id=>inList(id,items))
 return next.length?{party:next}:{}
}
export function reserveParty(w,{op,id}){
 const list=w.tea.party||[]
 if(op==='clear')return list.length?[]:null
 if(!inList(id,w.items))return null
 if(op==='remove')return list.includes(id)?list.filter(k=>k!==id):null
 if(list.includes(id))return null
 if(op==='replace'&&list.length===3)return [...list.slice(1),id]
 return op==='invite'&&list.length<3?[...list,id]:null
}
export function partyCast(w){
 return (w.tea.party||[]).map(id=>{
   const item=id.startsWith('local:')?w.items.find(i=>i.id===id.slice(6)):null
   const name=rambleStories[id]?.name||item?.label||item?.name||'自设旅人'
   return {id,item,name,body:!!streetFriend(id)}
 })
}
export const pairs=[
 ['anna','pixie','你的花瓣是不是比风车转得还快？','我在追风呀！下次把风车也带来吧。'],
 ['cool_ramen','berry_princess','刚收摊，先来碗热汤垫垫？','薄荷糖先含在嘴里，再喝一口汤……好清爽！'],
 ['moongirl','cat_moth','刚才那三个音，像猎户腰带上并排的三颗星。','那下一句，留给刚升起来的月亮吧。'],
 ['hiakari-inori','ds','小鲸灯别靠茶炉太近哦，会烫到鳍。','放心，它只想喝凉凉的河水。'],
 ['megan_fox','fawn','折纸鹤的时候耳朵一直动，藏了什么秘密？','才、才没有……只是折错了第三遍。'],
 ['kirishima-mio','star_lan','海面起风前，灯塔的节奏会慢半拍。','正好拿来当下一支舞的前奏！']
]
export function partyTalk(ids){
 const lines=[]
 for(const [a,b,x,y] of pairs)if(ids.includes(a)&&ids.includes(b))lines.push({id:a,text:x},{id:b,text:y})
 if(!ids.length)return []
 if(ids.length===1)return [{id:ids[0],text:'我留着窗边的位子。过来一起吹会儿风吧。'}]
 if(!lines.length)lines.push({id:ids[0],text:'今晚的茶真暖和。刚刚你在桥上看什么？'},
   {id:ids[1],text:'两盏灯绕过桥柱，一前一后，像在赛跑。'})
 const other=ids.find(id=>!lines.some(v=>v.id===id))
 if(other)lines.push({id:other,text:'再坐一会儿吧。茶还热着呢。'})
 return lines
}

export function partySites(city){
 const ground=([x,y])=>[x,y,city.height(x,y)]
 const site=(id,name,center,points)=>{
   const p=ground(center)
   const seats=points.map((xy,j)=>{
     const base=ground(xy),yaw=angle(base,p)
     return {id:id+j,base,yaw,top:coords(base,yaw,.06,0,seatHeight),finish:['jade','plum','violet'][j],width:.398}
   })
   return {id,name,p,seats,yaw:angle(p,seats[0].base)}
 }
 return {
   tea:site('tea','茶寮・風月間',[81.28,8.68],[[83.53,8.67],[83.04,10.12],[83.05,7.17]]),
   river:site('river','月读川床',[67.79,-11.29],[[67.88,-13.73],[66.33,-13.38],[69.28,-13.94]])
 }
}
export function partyArea(sites,p,open){
 for(const site of [sites.tea,sites.river]){
   if(site===sites.tea&&!open||Math.abs(site.p[2]-p[2])>.68)continue
   if(site===sites.tea?flat(site.p,p)<3.78&&p[1]>5&&p[1]<12.65:
       p[0]>65.25&&p[0]<70.68&&p[1]>-15.96&&p[1]<-6.6)return site
 }
 return null
}
