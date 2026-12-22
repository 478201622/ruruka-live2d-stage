import {stages,items,itemById,landmarks,starts} from './splash-stages.js'

const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const clamp=v=>Math.max(0,Math.min(1,v))
const inside=(p,q,r)=>dist(p,q)<=r
const allyOf=g=>g.players.find(a=>a.id&&!a.team)
const points=g=>landmarks(g.quest.index,g.quest.tide)
const starting=['shoot','cover','rescue','zone','escort','rescue']
const chapterSteps=[3,3,2,3,4,4]
const escortStart=q=>q.index===4?0:3
const zoneTotal=q=>q.index===3?3:2
const zoneTime=138
export const stealTime=192
const rescueTime=60

export function initQuest(g,index,{slots=[],tide=false}){
 const s=stages[index],friend=allyOf(g),spawn=starts(index,tide)
 let enemy=friend?2:1
 for(const a of g.players){
  Object.assign(a,spawn[a.team?enemy++:a.id?1:0])
  if(tide)a.water=Math.ceil(a.water*.5)
 }
 if(friend&&starting[index]==='rescue')friend.bound=true
 g.goal=tide?Math.max(4,s.cap-3):s.cap
 const q=g.quest={index,tide,task:starting[index],step:1,steps:chapterSteps[index]+(tide?(index===1?1:index===5?2:0):0),
  hits:0,shots:0,flankLoss:null,refilled:[],required:-1,wing:0,stolen:0,
  zone:0,lit:false,rotated:false,neglect:0,control:0,steal:0,stalled:false,pushing:false,
  escort:null,leg:0,fraction:0,shared:0,taskAt:0,
  slots:[],stock:Object.fromEntries(items.map(i=>[i.id,i.uses])),
  effects:{},placed:{},used:0,soaked:0}
 equip(g,slots)
 if(q.task==='escort')park(g)
}
export function equip(g,slots){
 g.quest.slots=[...new Set(slots.filter(id=>Object.hasOwn(itemById,id)))].slice(0,2)
}
function park(g){
 const q=g.quest
 q.leg=escortStart(q)
 q.escort={...points(g)[q.leg]}
}
function lantern(g){
 const q=g.quest
 if(q.index===5)return points(g)[q.zone+1]
 const i=q.zone+(q.zone&&q.rotated?2:0),center=points(g)[i]
 if(!q.tide)return center
 // Each short track has been surveyed with actor-radius clearance.
 const swing=[100,74,84,112,100][i]
 const phase=(g.tick-q.taskAt)*Math.PI/165
 return {x:center.x+swing*Math.sin(phase),y:center.y,rail:[center.x-swing,center.x+swing]}
}
export function waterTask(g){
 return ['fill','cargo','spring'].includes(g.quest?.task)
}
export function wantsWater(g,p){
 const id=g.quest?.required??-1
 return id===-1||p===id
}
function leadPoint(g){
 const q=g.quest,list=points(g)
 if(q.task==='cover'||q.task==='rescue')return list[0]
 if(q.task==='flank'&&q.wing)return list[q.wing===1?2:1]
 if(q.task==='flank')return dist(g.players[0],list[1])<dist(g.players[0],list[2])?list[1]:list[2]
 if(q.task==='zone')return lantern(g)
 if(q.task==='escort'||q.task==='pump')return q.escort
 return null
}
export function objective(g){
 const q=g.quest,p=g.players[0],point=leadPoint(g)
 let title,help,radius=0,fraction=0,extra=null,awaitingAssist=false
 const hits=Math.max(0,p.score-q.hits)
 if(q.task==='shoot'){
  title='先打中铃音 1 次';help='按住喷水，水枪会自动瞄准'
 }else if(q.task==='fill'){
  title=q.tide?'去远岸金桶取水':'到水桶边取一次水';help='点水滴走过去，停下后再点取水'
 }else if(q.task==='spring'){
  title=q.zone?'去金池取水':'去金桶取水';help='跟着金色水滴走，到岸边主动取水'
 }else if(q.task==='pump'){
  title='在车旁喷水转动水轮';help='回到鱼车金圈内，喷一发';radius=105
 }else if(q.task==='cargo'){
  title='到水边给鱼车取水';help='点水滴靠近，停下再取一桶水'
 }else if(q.task==='cover'){
  title='躲进箱后金圈挡水';help='在金圈停一下，等水弹撞到木箱';radius=57
 }else if(q.task==='flank'){
  title='绕到任一盏金灯';help='沿木箱两侧，挑一条空路走';radius=67
  if(!q.wing)extra=points(g)[point===points(g)[1]?2:1]
  if(q.tide){
   title=q.wing?'去另一侧的金灯':'绕行两侧 · 1 / 2'
   help=q.wing?'换到另一侧，再准备反击':'先去任意一侧，随后换边'
  }
 }else if(q.task==='rescue'){
  title='靠近队友解开渔网';radius=84;fraction=q.control/rescueTime
  help=inside(p,point,radius)?'留在圈内，等绳结松开':'进入金圈，陪伙伴站满 1 秒'
 }else if(q.task==='duo'){
  const n=g.goals[0]-q.hits
  title=n>=5&&p.score===q.chief?'亲自命中一次':'一起命中 '+Math.min(5,n)+' / 5'
  help='点对手呼叫夹击，你也要命中';fraction=n/5
  if(q.tide&&!g.teamwork){
   awaitingAssist=n>=5
   title=awaitingAssist?(g.signal?'等队友命中标记':'还差一次夹击'):'呼叫夹击 · '+n+' / 5'
   help=awaitingAssist&&g.signal?'先停火，让队友打中带◆的对手':'点红队名牌，让队友打中同一人'
  }
 }else if(q.task==='volley'){
  title='再命中 '+hits+' / 2';help='靠近对手，泡泡消失后再喷';fraction=hits/2
 }else if(q.task==='zone'){
  title=(q.lit?'守住花灯 ':'进圈喷水 ')+(q.zone+1)+' / '+zoneTotal(q);radius=91;fraction=q.control/zoneTime
  help=!q.lit?'在金圈喷一发，点亮水灯':q.stalled?'红队抢灯，先打湿圈内对手':q.pushing?'守住金圈，队友进圈更快':'站进金圈点灯'
  if(q.tide&&q.index===3&&q.lit&&!q.stalled)help='跟住移动的灯，别离开金圈'
 }else{
  radius=105;fraction=q.fraction
  title='护送锦鲤 '+Math.floor(100*fraction)+'%'
  help=q.stalled?'有人堵车，先喷圈内红队':q.pushing?'跟紧鱼车，队友同行更快':'走进鱼车金圈，跟它往前走'
 }
 return {title,point,extra,help,radius,awaitingAssist,fraction:clamp(fraction)}
}
function banner(g,text,type='step'){
 g.events.push({type,text})
}
const active=(q,id)=>(q.effects[id]||0)>0
const within=(q,id,p,r)=>active(q,id)&&inside(p,q.placed[id],r)
export function snared(g,a){
 return a.team===1&&!!g.quest&&within(g.quest,'net',a,127)
}
export function shielded(g,a){
 return !a.id&&!!g.quest&&active(g.quest,'parasol')
}
export function mobility(g,a){
 if(!g.quest)return 1
 if(a.bound)return 0
 if(snared(g,a))return .32
 if(!a.id&&active(g.quest,'boots'))return 1.85
 if(a.id&&!a.team&&active(g.quest,'knot'))return 1.48
 return a.team&&g.quest.tide?1.11:1
}
export function tryItem(g,id,clear){
 const q=g.quest,p=g.players[0],it=itemById[id]
 if(!it||!q.slots.includes(id))return ''
 if(!q.stock[id])return '这件道具已用完'
 if(active(q,id))return '道具还在生效'
 if(p.filling>=0)return '取水完毕后再使用'
 if(p.water<it.water+(id==='surge'?1:0))return '水量不够，先去取水'
 const friend=allyOf(g)
 if(id==='knot'&&!friend)return '并蒂结适合组队关卡'
 if(id==='net'){
  const targets=g.players.filter(a=>a.team&&dist(p,a)<=480&&clear(p,a,3))
  if(!targets.length)return '靠近对手，避开挡在中间的掩体'
  const aim=targets.sort((a,b)=>dist(p,a)-dist(p,b))[0]
  q.placed.net={x:aim.x,y:aim.y}
 }
 if(id==='bell'){
  q.placed.bell={x:p.x,y:p.y}
  for(const a of g.players)if(a.team&&dist(p,a)<495){a.lock=null;a.think=0}
 }
 if(id==='knot'){friend.think=0;friend.route=[]}
 q.stock[id]--;q.used++;p.water-=it.water
 q.effects[id]=id==='surge'?Infinity:it.ticks
 return ''
}
export function beginStep(g,c,clear){
 const q=g.quest
 for(const id of Object.keys(q.effects)){
  if(--q.effects[id]<=0){delete q.effects[id];delete q.placed[id]}
 }
 if(Number.isInteger(c.use)&&q.slots[c.use]){
  const id=q.slots[c.use],message=tryItem(g,id,clear)
  banner(g,message||itemById[id].name+' · '+itemById[id].short,message?'hint':'item')
 }
}
// The bell occupies attention, not bullets. A red stream can still hit
// a player standing between the bell and its shooter.
export function decoy(g,a){
 const q=g.quest
 if(a.team&&q&&within(q,'bell',a,495))return q.placed.bell
 return null
}
export function intent(g,a){
 if(!g.quest||!a.id||a.bound)return null
 const q=g.quest,goal=leadPoint(g)
 const first=g.players.find(b=>b.team===1)===a
 if(a.team){
  const bait=decoy(g,a)
  if(bait)return {point:bait,range:153,kind:'追铃'}
  if(q.task==='shoot'&&g.tick<210)return {point:a,range:10,kind:'试枪'}
  if(q.task==='cover'&&(g.tick<480||inside(g.players[0],goal,92)))return {point:stages[1].spawn[1],range:45,kind:'瞄箱'}
  if(q.task==='spring'&&first){
   const well=stages[5].cover.filter(b=>b.kind==='barrel'||b.kind==='lotus')[q.required]
   return {point:{x:well.x+well.w/2,y:well.y+well.h/2},range:126,kind:'守水'}
  }
  if(q.task==='rescue'&&first)return {point:goal,range:149,kind:'守网'}
  if(q.task==='zone'||q.task==='escort'){
   if(first||g.players.some(b=>b.team&&b!==a&&(!b.water||b.filling>=0))){
    return {point:goal,range:45,kind:q.task==='zone'?'抢灯':'拦车'}
   }
   if(q.task==='escort'&&q.leg<points(g).length-1)return {point:points(g)[q.leg+1],range:125,kind:'伏击'}
  }
 }else if(active(q,'knot')||!g.signal&&(q.task==='zone'||q.task==='escort')){
  return {point:goal||g.players[0],range:61,kind:'接应'}
 }
 return null
}
function resetTask(g,task,msg){
 const q=g.quest
 q.step++;q.lit=false;q.required=-1;q.task=task;q.taskAt=g.tick;q.control=q.steal=q.neglect=0
 q.stalled=q.pushing=false
 if(task==='escort'&&!q.escort)park(g)
 for(const a of g.players){a.think=0;a.route=[]}
 banner(g,msg)
}
function drawForLantern(g){
 const q=g.quest
 resetTask(g,'spring',q.zone?'灯亮了 · 到金池取水':'队友脱困 · 到金桶取水')
 q.required=q.zone?2:1
}
function end(g,team){
 g.signal=null;g.shots=[];g.winner=team
 g.events.push({type:'finish',team,by:team?g.players.find(b=>b.team).id:0})
}
function nearby(a,point,r){
 return !a.bound&&inside(a,point,r)&&a.filling===-1
}
function secure(g){
 const q=g.quest,point=leadPoint(g),p=g.players[0],friend=allyOf(g)
 const zone=q.task==='zone',r=zone?91:105
 const here=nearby(p,point,r)
 const assisting=nearby(friend,point,r)
 const contested=g.players.some(b=>b.team&&nearby(b,point,r)&&!b.hurt&&!snared(g,b))
 q.stalled=contested
 if(zone&&!q.lit&&here&&g.events.some(e=>e.type==='spray'&&e.by===0)){
  q.lit=true;banner(g,'水灯亮了 · 留在圈里')
 }
 q.pushing=here&&(!zone||q.lit)&&!contested&&p.hurt<1.2
 // Opponents can score on a deserted lantern, so hiding far from the
 // action is a tactical choice. There is no global match timer.
 if(contested&&!here&&!assisting){
  if(++q.steal>=stealTime){
   g.goals[1]++;q.steal=0;q.stolen++
   banner(g,zone?'花灯失守 · 红队 +1':'鱼车被截 · 红队 +1','danger')
  }
 }else q.steal=Math.max(0,q.steal-2)
 if(q.index===3&&q.zone>0){
  q.neglect=here?0:q.neglect+1
  if(q.neglect>=420){
   q.rotated=!q.rotated;q.neglect=q.steal=0;q.lit=false
   for(const a of g.players)a.think=0
   banner(g,'潮水改道 · 去另一岸接灯')
   return
  }
 }
 if(!q.pushing)return
 const speed=(assisting?1.5:1)*(active(q,'knot')?1.25:1)
 if(assisting)q.shared++
 if(zone){
  q.control+=speed
  if(q.control>=zoneTime){
   if(q.zone+1<zoneTotal(q)){
    q.zone++
    q.rotated=q.index===3&&q.tide
    if(q.tide&&q.index===5)drawForLantern(g)
    else resetTask(g,'zone','点亮一盏 · 换下一处')
   }else if(q.index===5)resetTask(g,'escort','双灯都亮了 · 护送锦鲤')
   else end(g,0)
  }
 }else{
  const path=points(g),from=path[q.leg],to=path[q.leg+1],cart=q.escort
  const d=dist(cart,to),amount=Math.min(d,speed*1.08)
  cart.x+=(to.x-cart.x)*amount/d
  cart.y+=(to.y-cart.y)*amount/d
  const start=escortStart(q)
  q.fraction=(q.leg-start+1-dist(cart,to)/dist(from,to))/(path.length-start-1)
  if(d<=amount){
   q.leg++
   if(q.leg===path.length-1){q.fraction=1;end(g,0)}
   else if(q.index===4&&q.leg===2)resetTask(g,'pump','水轮停了 · 在车边喷水')
   else if(q.leg===start+2||q.leg===start+4)banner(g,'过弯了 · 跟住鱼车')
  }
 }
}

export function resolveQuest(g){
 const q=g.quest,p=g.players[0],list=points(g)
 for(const e of g.events){
  if(e.by===0&&e.type==='refill'&&!q.refilled.includes(e.source))q.refilled.push(e.source)
  if(e.by===0&&e.type==='spray')q.shots++
  if(e.type==='hit'&&e.on===0)q.soaked++
 }
 if(g.goals[1]>=g.goal){end(g,1);return}
 if(q.task==='shoot'&&p.score>0){
  resetTask(g,'fill','打中了 · 去水桶边补水')
  if(q.tide)q.required=1
 }else if(q.task==='spring'&&g.events.some(e=>e.by===0&&e.type==='refill'&&e.source===q.required)){
  resetTask(g,'zone','取水成功 · 进圈喷水')
 }else if(q.task==='fill'&&g.events.some(e=>e.by===0&&e.type==='refill'&&wantsWater(g,e.source))){
  q.hits=p.score;resetTask(g,'volley','装满了 · 再打中两次')
 }else if(q.task==='cover'&&inside(p,list[0],57)){
  // Only a real opposing projectile stopped by the face of this crate.
  const wall=stages[1].cover[0]
  if(g.events.some(e=>e.type==='block'&&e.team===1&&e.x>=wall.x+wall.w&&e.x<=wall.x+wall.w+22&&e.y>=wall.y-22&&e.y<=wall.y+wall.h+22)){
   resetTask(g,'flank','木箱挡住了 · 从任一侧绕过去')
  }
 }else if(q.task==='flank'&&list.slice(1).some((b,i)=>q.wing!==i+1&&inside(p,b,67))){
  if(q.tide&&!q.wing){
   q.wing=inside(p,list[1],67)?1:2
   resetTask(g,'flank','亮了一盏 · 换边')
   return
  }
  q.hits=p.score;q.flankLoss=g.goals[1]
  resetTask(g,'volley','绕过来了 · 找机会反击')
 }else if(q.task==='volley'&&p.score-q.hits>=2){
  end(g,0)
 }else if(q.task==='rescue'){
  q.control=inside(p,list[0],84)?q.control+(active(q,'knot')?2:1):0
  if(q.control>=rescueTime){
   const a=allyOf(g)
   a.bound=false;a.hurt=1;a.cool=.2
   q.hits=g.goals[0];q.chief=p.score
   if(q.tide&&q.index===5)drawForLantern(g)
   else resetTask(g,q.index===2?'duo':'zone',q.index===2?'伙伴脱困 · 一起打 5 分':'伙伴脱困 · 去守第一盏灯')
  }
 }else if(q.task==='duo'&&g.goals[0]-q.hits>=5&&p.score>q.chief&&(!q.tide||g.teamwork)){
  end(g,0)
 }else if(q.task==='pump'&&inside(p,q.escort,105)&&g.events.some(e=>e.by===0&&e.type==='spray')){
  q.firstFill=p.refills
  resetTask(g,'cargo','水轮转起来了 · 去装水')
 }else if(q.task==='cargo'&&p.refills>q.firstFill){
  resetTask(g,'escort','取到水了 · 回鱼车旁护送')
 }else if(q.task==='zone'||q.task==='escort'){
  secure(g)
  if(g.winner===null&&g.goals[1]>=g.goal)end(g,1)
 }
}
export function debrief(g){
 const q=g.quest,s=stages[q.index],won=g.winner===0
 const bonus=[q.shots<=7,q.flankLoss===0,g.teamwork>0,q.stolen===0,q.shared>=300,q.refilled.length>=2][q.index]
 const economical=g.goals[1]<=s.par
 const stars=won?1+Number(economical)+Number(bonus):0
 const progress=q.task==='escort'?'鱼车走了 '+Math.floor(q.fraction*100)+'%':q.task==='zone'?'守住 '+(q.zone+(won?1:0))+' 盏灯':
  q.task==='duo'?'救援后拿到 '+(g.goals[0]-q.hits)+' 分':q.task==='volley'?'已反击 '+(g.players[0].score-q.hits)+' 次':objective(g).title
 const buddy=g.goals[1]-q.stolen-q.soaked
 const causes=['你中弹 '+q.soaked]
 if(g.players.length>2)causes.push('队友中弹 '+buddy)
 if(q.index>=3)causes.push('失守 '+q.stolen)
 const meter=[
  '喷水 '+q.shots+' 次（限 7）',
  q.flankLoss===null?'绕行前失分 '+g.goals[1]:'绕行前失分 '+q.flankLoss,
  '夹击命中 '+g.teamwork+' 次',
  '失守 '+q.stolen+' 次',
  '同行 '+(Math.floor(q.shared/6)/10).toFixed(1)+' 秒（需 5）',
  '水源 '+q.refilled.length+' 处（需 2）'
 ][q.index]
 const advice=objective(g).awaitingAssist?'分数够了，还差夹击。点红队名牌，让队友打中同一人。':
  q.tide&&q.task==='duo'&&!g.teamwork?'点对手名牌呼叫夹击，等伙伴的水弹命中。':
  q.required>=0?'只看金色水滴。先引开守水的人，再停下取水。':
  q.task==='fill'?'点水滴靠近水桶。停下再取水，别一直按着喷水。':
  q.task==='cover'?'走进箱后的金圈，先等一发水弹溅开再绕。':
  q.task==='rescue'?'先赶到伙伴身边，站稳一秒解网，再追对手。':
  q.stolen>=2?'红队抢点拿了 '+q.stolen+' 分。别追远，优先打圈内红队。':
  q.task==='duo'&&g.players[0].score===q.chief?'救援后亲自打中一次。点对手，可以叫队友夹击。':
  !g.players[0].water?'别等到打空才找水。先绕到掩体背后，再去水边。':
  buddy>q.soaked&&buddy>2?'队友被盯住了。点对方名牌一起打，帮队友解围。':
  q.task==='zone'&&q.stalled?'对手站进了圈。打湿他，或者用桂花网暂时困住他。':
  q.task==='escort'&&q.stalled?'先把堵车的人打湿，再走到鱼车前面领路。':s.tip
 return {stars,bonus,economical,progress,advice,meter,causes:causes.join(' · ')}
}
