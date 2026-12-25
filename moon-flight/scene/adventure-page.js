import {heading} from '../nightui.js'
import {invitations,showpiece,bestText,timeText,hasRoute,subjects} from './invitations.js'
import {dist,angle,clamp,wrap} from '../sim.js'
import {project} from '../sky.js'
import {teaRange} from '../play/chase-hits.js'
import {goldCrane} from '../play/chase-book.js'

const number=q=>String(q.index).padStart(2,'0')
const face=q=>`<img src="./guests/${q.npc}.webp" alt="" draggable="false">`
const btn=(id,name,main=false,key='')=>`<button type="button" data-trip="${id}" class="${main?'isMain':''}">${key?'<kbd>'+key+'</kbd>':''}${name}</button>`
// Small embossed seals keep the six invitations legible without colour coding.
const emblems={
 hat:'M9 35Q12 14 32 14T55 35Q34 48 9 35ZM13 28Q32 36 51 28M9 35C-1 38 4 50 32 50S65 37 55 35M37 33L44 27L46 36Z',
 crane:'M4 24L24 31L29 49L55 8L39 44L29 49L8 49L20 44L9 20L4 24ZM24 31L20 44L29 49M23 29L22 13L34 26L24 31M39 44L60 34L45 33',
 owl:'M5 11Q32 17 59 11L54 18Q32 21 10 18ZM8 26H56V30H8ZM18 20L15 50H21L23 20M41 20L43 50H49L46 20M32 20V26M27 34Q32 39 37 34L35 41L32 43L29 41ZM10 53H54',
 koi:'M7 39C16 15 41 19 47 32Q54 26 60 25L57 34L59 43L47 37C41 47 21 53 7 39ZM18 27Q25 35 21 46M27 22L35 15L41 24M16 34A1 1 0 1 1 15 35M31 34Q35 38 39 32M28 8V14M24 11H32M49 12V22M44 17H54',
 whale:'M6 36Q12 23 23 23C42 22 42 44 49 34Q43 32 44 24Q50 24 52 29Q54 25 61 24Q60 32 55 33C55 54 10 58 6 36ZM6 36Q14 41 23 37M17 33A1 1 0 1 1 16 34M23 17C6 7 23 3 23 10C25 3 40 7 23 17ZM26 40Q40 40 34 48',
 tea:'M10 30H49Q48 48 30 48Q12 48 10 30ZM49 31C61 29 59 41 45 41M7 50Q30 59 53 50ZM27 23A12 12 0 0 1 33 4A12 12 0 0 0 44 21Q36 30 27 23ZM14 10V20M9 15H19M51 7V15M47 11H55'
}
const seal=id=>`<svg class="routeSeal" viewBox="0 0 76 76" aria-hidden="true" stroke-linejoin="round" stroke-linecap="round" fill="none" stroke="currentColor">
 <circle cx="38" cy="38" r="36" stroke-dasharray="2 3"/><circle cx="38" cy="38" r="33"/>
 <path transform="translate(9 10) scale(.9)" d="${emblems[id]}" stroke-width="1.8"/></svg>`
const visit=(a,data,unlocked)=>{
 const won=data[a.id],locked=a.id==='tea'&&!unlocked
 const encore=showpiece(a.id)
 const extra=won&&encore?btn('encore/'+a.id,encore):''
 return `<article data-letter="${a.id}" class="routeLetter"${won?' data-cleared="yes"':''}>
    ${seal(a.id)}<header><i>${number(a)}</i><small>${a.place}</small><em>${locked?'待开门':bestText(a,won)}</em></header>
    <div class="inviter"><figure>${face(a)}</figure><div><small>${a.friend} 的邀约</small><h3>${a.name}</h3></div></div>
    <p>${a.plan}</p><div class="returnGift">${locked?'先把夜樱送到茶室北门':won?'已收下 · '+a.reward:'初回 '+a.coins+' 星币 · '+a.reward}</div>
    <footer>${locked?btn('door','去开茶室',true):btn('meet/'+a.id,won?'再赴约':'前往赴约',true)}${extra}
      ${won&&a.id==='owl'?btn('seat/owl','观海席'):''}</footer>
  </article>`
}
export function invitePage(data,unlocked){
 const count=Object.keys(data).length
 return heading('旅伴邀约','close','月读城　·　'+count+' / 6')+`<div class="letters">
  <p class="meetNote">选一封信去见旅伴。途中可随时回街上，重玩保留最佳用时。</p>
  <div class="letterGrid">${invitations.map(a=>visit(a,data,unlocked)).join('')}</div>
  <div aria-live="polite" class="fuError"></div></div>`
}
const star=`<svg viewBox="-24 -24 48 48" aria-hidden="true" fill="none" stroke="currentColor"><g stroke-width="1.4">
<path d="M-5 -16A16 16 0 0 0 -16 -5M-5 16A16 16 0 0 1 -16 5M5 16A16 16 0 0 0 16 5M16 -5A16 16 0 0 0 5 -16"/>
<path d="m0 -23 3 7-3 5-3-5Zm0 46 3-7-3-5-3 5Zm-23 -23 7-3 5 3-5 3Zm46 0-7-3-5 3 5 3Z" fill="currentColor"/><path d="m0-6 1.5 4.5L6 0 1.5 1.5 0 6-1.5 1.5-6 0-1.5-1.5Z" fill="currentColor"/></g></svg>`
const stageName={ladder:'抓稳横梁',ledge:'翻上飞檐',branch:'踏上樱枝',roof:'沿屋脊走'}
const whenFlying='按住 H 沿星点飞，松开自己转向'
const stations=['花灯街','太鼓桥','海上鸟居']
function direction(a){
 const {run:r,climb:c,hint:h}=a
 const n=r.step+1
 if(h?.kind==='launch'&&r.phase!=='launch')return ['回到空中','按 B 起飞，继续刚才的航段','launch','起飞','B']
 switch(r.phase){
 case 'climb':{
   const edge=r.climb[r.step],last=r.climb[r.step-1]?.p||r.site.start
   const verb=edge.p[2]<last[2]-.35?'沿石阶下降':r.id==='whale'?'翻过桥栏':stageName[edge.kind]
   const tip=r.id==='hat'&&r.step>=2?'顺着五串风铃越过屋顶':r.id==='owl'?'跟着白绳往上走':r.id==='tea'?'从格窗攀上樱枝，去北门屋顶':r.id==='whale'?'沿桥墩石阶下到水边':'踩着发光的横梁前进'
   if(r.air)return ['靠近第 '+n+' 个落脚点','飞到金色星标，或按 B 回到上一处落脚点','dock','落回攀附点','B']
   return [n+' / '+r.climb.length+'　'+verb,c.busy?c.hint+'…':tip,c.busy?'busy':'step',c.busy?'攀附中':'前进','E']
 }
 case 'board':
   if(r.air)return ['回到二层飞檐','落在跳台上，等花车靠近','dock','回跳台','B']
   return [c.busy?'跃向花车':c.canBoard?'现在，跳上锦鲤花车！':'等花车靠近飞檐',c.canBoard?'落地后跟着车顶移动，准备起飞':'看准花车经过脚下的时刻',c.canBoard?'step':'busy',c.busy?'跃顶中':c.canBoard?'跃上去':'等靠近','Space']
 case 'launch':return [r.id==='koi'?'借花车的势起飞':r.id==='whale'?'领海盐飞过桥洞':r.id==='tea'?'从屋顶出发，点亮三座塔':r.id==='hat'?'从牌楼顶起飞截帽':'追上叼走鲷鱼烧的白纸鹤',r.id==='koi'?'起飞后切换黑杖，瞄准灯笼精':whenFlying,'launch','起飞','B']
 case 'chase':{
   const crane=r.id==='crane',radius=crane?2.6:2.2
   const aim=h?.kind==='catch'?'靠近到 '+radius+' 米内截住'+(crane?'纸鹤':'帽子'):
     crane?(r.bridge?'沿粉色气流追上纸鹤':'穿过第 3 环，贴水钻桥洞'):'穿过第 '+(r.ring+1)+' 道气流环'
   const bonus=r.stun>0?'纸鹤减速 '+r.stun.toFixed(1)+' 秒':r.boost>0?'飞速 +35%':r.trail?'尾迹 +12%':''
   return [aim,(crane?'樱环 ':'加速环 ')+r.ring+' / '+r.site.rings.length+'　'+(bonus||(crane?'金章 ≤ 28 秒 · 白杖照圈让它减速':'沿着金色星点飞')),'follow','按住跟飞','H']
 }
 case 'escort':
   return [r.waiting?'等等海盐，回头接它':r.ring<5?'领海盐穿过莲花灯门':'赶到灯籠流し桟橋','莲门 '+r.ring+' / 5　'+(r.waiting?'靠近蓝光，等它跟上来':'沿水面低飞，别让小鲸掉队'),'follow','按住领航','H']
 case 'return':return ['回风月间赴约','跟着三塔的光弧飞回屋顶','follow','按住返航','H']
 case 'sit':return ['一起坐下看月亮','落在风月间的软垫上，与绯灯祈喝杯茶',c.busy?'busy':'sit',c.busy?'落座中':'落座','E']
 }
 if(a.pilot.ascent&&r.id==='koi')return ['借花车的势跃向夜空','灯笼精藏在舞殿上空，准备瞄准','busy','上升中']
 const title=r.phase==='lamp'?'点亮海礁灯　'+r.hits.length+' / 2':
   r.phase==='fog'?(r.id==='owl'?'吹散顶梁上的暗雾':'清除桥洞雾泡　'+r.hits.length+' / 3'):
   r.phase==='fuse'?'用星耀点燃蓝色引信':
   r.phase==='shadows'?'击中暗影灯笼精　'+r.hits.length+' / 3':
   '连亮三塔　'+(r.hits.length+1)+' / 3 · '+stations[r.hits.length]
 if(r.phase==='stars'&&dist(r.p,h.p)>teaRange)return [title,'飞进灯塔 '+teaRange+' 米内，再用白杖点亮','follow','按住靠近','H']
 if(a.sky.rod.active===a.hit&&a.hit)return [title,'命中！等法杖收势，再进行下一步','busy','收杖中']
 const label=h.tool==='rain'?'黑衣 · 星雨':'白衣 · 星耀'
 if(!a.equipped)return [title,label+(r.phase==='shadows'?'，或按 U 取水枪':'，装好法杖再瞄准'),'equip','换'+(h.tool==='rain'?'黑衣黑杖':'白衣白杖'),'E']
 const firing=!!a.sky.rod.active
 if(a.sky.water.active)return [title,'按住右键瞄准喷水，或按 K 射击星标','equip','换黑杖','E']
 return [title,firing?'法杖蓄能中，请稍候':label+(r.phase==='shadows'?'　K 射击 · 长按瞄准 · U 水枪':'　轻按 K 瞄准星标，长按 K 自由瞄准'),firing?'busy':'cast',firing?'施法中':h.tool==='rain'?'放星雨':'放星耀','K']
}
const set=(el,t)=>{if(el.textContent!==t)el.textContent=t}
export function createStage(a){
 const {stage}=a.env,pane=document.createElement('section')
 pane.id='invitation'
 pane.hidden=true;pane.setAttribute('aria-label','旅伴邀约')
 pane.innerHTML=`<aside class="actMark">${star}<small></small></aside>
  <div class="actBar"><div class="actHead"><span></span><em></em></div>
  <div class="actText"><strong></strong><small></small></div><nav></nav></div>
  <div class="actNote"><figure></figure><div><b></b><p></p><small></small><nav></nav></div></div>
  <output class="actFeedback" hidden></output>`
 stage.append(pane)
 const el=q=>pane.querySelector(q)
 const mark=el('.actMark'),bar=el('.actBar'),note=el('.actNote'),feedback=el('output')
 const head=el('.actHead span'),watch=el('.actHead em'),goal=el('.actText strong'),tip=el('.actText small')
 const tools=el('.actBar nav'),choices=el('.actNote nav')
 let key='',layout='',timer=0
 function controls(node,html){
   if(layout===html)return
   layout=html
   node.innerHTML=html
   for(const b of node.querySelectorAll('[data-trip=busy]'))b.disabled=true
 }
 function only(text,ms=1760){
   if(!a.active)return
   set(feedback,text);timer=performance.now()+ms;feedback.hidden=false
 }
 function locate(h){
   const {sky,run}=a
   if(!h||!h.p||['launch','sit'].includes(h.kind)||h.kind==='climb'&&!run.air&&a.climb.busy){
     mark.hidden=true;return
   }
   const point=h.kind==='board'&&a.climb.busy?null:h.p
   if(!point){mark.hidden=true;return}
   const d=dist(run.p,point),q=project(sky.view,point),x=innerWidth,y=innerHeight
   let u=q?.x,v=q?.y
   if(!q){
     const current=run.air?a.env.pilot.yaw:a.w.viewYaw
     u=wrap(angle(run.p,point)-current)>0?x:0
     v=point[2]>run.p[2]+2?y*.3:y*.59
   }
   const left=clamp(u,52,x-52),top=clamp(v,112,y-106)
   mark.hidden=false
   mark.style.transform='translate3d('+Math.round(left)+'px,'+Math.round(top)+'px,0)'
   const side=Math.abs(left-u)+Math.abs(top-v)>2
   mark.classList.toggle('offscreen',side)
   if(side)mark.style.setProperty('--way',Math.atan2(v-top,u-left)+'rad')
   mark.classList.toggle('aim',h.kind==='shot')
   set(mark.lastElementChild,(d<10?d.toFixed(1):Math.round(d))+' m')
 }
 function show(){
   pane.hidden=!a.active
   if(!a.active)return
   const {q,mode,run:r,record,memo}=a
   if(key!==q.id){
     key=q.id
     el('figure').innerHTML=face(q)
     set(head,q.name)
   }
   pane.dataset.route=q.id;pane.dataset.phase=mode==='play'?r.phase:mode
   pane.dataset.step=r.step;pane.dataset.hits=r.hits.length;pane.dataset.rings=r.ring
   note.hidden=mode==='play';bar.hidden=!note.hidden;mark.hidden=true
   if(!feedback.hidden&&performance.now()>timer)feedback.hidden=true
   if(mode==='play'){
     const [title,hint,act,label,k]=direction(a)
     set(watch,(r.ms/1000).toFixed(1)+' s');set(goal,title);set(tip,hint)
     const guided=hasRoute(r)&&act!=='follow'&&r.phase!=='stars'?btn('follow','跟飞',false,'H'):''
     const toolsExtra=r.phase==='chase'&&r.id==='crane'?(!a.canShine?btn('equip','白杖'):btn('cast','照圈',false,'K')):''
     const rescue=r.air&&r.phase!=='sit'?btn('rescue','归位'):''
     controls(tools,btn(act,a.changing?'更换中':label,true,k)+guided+toolsExtra+rescue+btn('leave','离开'))
     pane.classList.toggle('following',a.guiding)
     locate(a.hint)
   }else{
     const intro=mode==='intro',result=a.review?'再访':a.saving?'正在记录':memo?.first?'初回达成':memo?.best?'个人最佳':'邀约完成'
     const medal=!intro&&memo&&q.id==='crane'&&goldCrane(r.ms)
     set(el('.actNote b'),q.friend+'　·　'+(intro?q.place:result)+(medal?'　✦ 28 秒金章':''))
     set(el('.actNote p'),intro?q.ask:q.answer)
     const won=record?.done?.[q.id]
     const prize=memo?.first?'  +'+q.coins+' 星币 · '+q.reward:memo?.best?'刷新纪录':bestText(q,won)
     const outcome=a.error?'存档未写入，留在现场可重试':a.review?q.after:a.saving?'正在收好这段回忆…':timeText(r.ms)+'　'+prize
     set(el('.actNote small'),intro?q.plan:outcome)
     const main=btn('begin',q.verb,true,'E')
     const seat=q.id==='owl'||q.id==='tea'?btn('sit',a.climb.sitting?'起身':'坐下'):''
     const replay=btn('retry','再来一次')+btn('list','换一封')
     const options=a.saving?btn('busy','收录中'):a.error?btn('save','重试保存',true):btn('photo',subjects[q.id]?'抓拍风物':'合影',true,'P')+seat+replay
     controls(choices,(intro?main+btn('list','换一封'):options)+btn('leave','回街上'))
   }
 }
 return {pane,show,only,clear(){key=layout='';pane.hidden=feedback.hidden=true}}
}
