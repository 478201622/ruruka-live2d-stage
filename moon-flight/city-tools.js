import {angle,clamp,clear,coords,dist,flat,tilt} from './sim.js'
import {groundPivot} from './gait.js'
import {rooftops} from './rooftops.js'
import {freeCell} from './grounds.js'
import {bindStrokes} from './revel/strokes.js'
import {skills,skillFor} from './arcana.js'
import {spellControls} from './spell-sight.js'
import {sprayControls} from './spray-ui.js'
import {heading} from './nightui.js'
import {titleOf,verbOf,canReach} from './revel/town.js'
import {shows,seatAt} from './revel/program.js'
import {kerbSeat} from './revel/procession-view.js'
import {trailButton} from './town/pond-view.js'
import {mapLinks} from './town/lot-view.js'
import {rangeLink} from './town/range-view.js'
import {streetBook,streetHint} from './scene/street-friends.js'
import {corners,streetFriend} from './scene/town-npcs.js'

const guidance={bells:'划过风铃连奏',koto:'划过筝弦连奏',skywrite:'在灯阵上拖动画线',fountain:'划过水柱连奏',glade:'在萤火间拖动画圈'}
const showName=s=>s.act?s.name+' · '+s.act:s.name
const km=x=>x<1?'就在身旁':Math.round(x)+' 米'
const symbol='<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M6 3h12M8 4c-6 4-5 11 0 14h8c5-3 6-10 0-14M5 11h14M12 18v4M12 4c-3 3-3 11 0 14 3-3 3-11 0-14"/></svg>'

// Only an explicit choice in the programme moves the visitor. Search for an
// actual free viewpoint in the existing walk grid and flight volume, including
// deck edges, low eaves and the viewing platform outside the west boundary.
export function viewpoint(city,s,spots,air,corner){
 const curb=s.kind==='procession'?kerbSeat(city,s,spots,innerWidth/innerHeight):null
 const seat=corner?.watch||curb?.seat||seatAt(s)
 const at=curb?.yaw??angle(seat,s.p)
 const base=[seat,...[.85,-.85,1.5,-1.5].map(side=>coords(seat,at,-.6,side))]
 for(const r of [.38,.85,1.52,2.2,3.7,5.5])for(let a=0;a<360;a+=30)base.push(coords(seat,a,r))
 for(const [x,y] of base){
   if(!freeCell(city,x,y))continue
   const z=city.height(x,y),p=[x,y,z]
   if(Math.abs(z-(seat[2]??s.p[2]))>3.94||!canReach(city,p,s))continue
   if(air){
     const h=[.91,.48,.245,1.55].find(h=>clear(city,[x,y,z+groundPivot+h])&&canReach(city,[x,y,z+h],s))
     if(h==null)continue
     p[2]+=groundPivot+h
   }
   const eye=[x,y,air?p[2]:z+1.07]
   const focus=s.aim instanceof Array?s.aim:coords(s.p,s.yaw,s.offset||0,0,s.aim||1.34)
   // Leave the performer to the right of the character, in both travel views.
   const yaw=angle(p,s.p)-(corner?.pan??(s.large?11:s.kind==='procession'?15:air?27:23))
   const pitch=corner?.pitch??clamp(-tilt(eye,focus)+(s.large?1:6),-33,32)
   return {p,yaw,pitch}
 }
}
export function cityTools(env,walk,blocked){
 const {stage,root,pilot,sky,sound}=env,{town}=sky,city=town.paths
 const dock=document.createElement('aside')
 dock.id='cityDock';dock.hidden=true
 dock.innerHTML='<div class="cityRow"><button type="button" data-city="programme" title="查看全城演出与屋顶观景位 [N]">'+symbol+'巡演表 <kbd>N</kbd></button></div>'+
   '<button type="button" id="cityJoin" data-city="join" hidden><span></span><b></b><kbd>V</kbd><small hidden></small></button>'
 stage.append(dock)
 const chat=document.createElement('button')
 chat.type='button';chat.id='openChat';chat.dataset.city='chat'
 chat.title='和露露卡聊天 [/]';chat.setAttribute('aria-controls','moonChat')
 chat.setAttribute('aria-label','和露露卡聊天')
 chat.setAttribute('aria-keyshortcuts','/')
 const chatLabel=document.createElement('span')
 chatLabel.textContent='聊天'
 chat.append(chatLabel)
 dock.firstChild.append(chat)
 const join=dock.querySelector('#cityJoin')
 const report=join.querySelector('b'),hint=join.querySelector('small')
 const note=document.createElement('button')
 note.id='streetReply';note.type='button';note.hidden=true;dock.append(note)
 const dialog=document.getElementById('nightPage')
 const allowed=()=>town.active&&!blocked()&&!walk.range.active&&!walk.market.active&&!walk.tea.editing&&
   !sky.seating.active&&!sky.skyDraw.active&&!document.hidden
 const visible=()=>allowed()&&(env.inAir()||walk.tea.words.hidden)&&
   (!walk.adventures?.active||walk.adventures.mode==='play')
 const canChat=()=>!!walk.chat&&!walk.adventures?.active&&(env.inAir()||stage.dataset.moon==='walk')&&
   !pilot.landing&&!pilot.ascent&&!stage.dataset.chiming&&visible()
 const spray=sprayControls(env,dock,visible)
 const cast=document.createElement('button')
 cast.type='button';cast.dataset.city='cast';cast.hidden=true
 cast.innerHTML='<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="m10 2 2 7 7 2-7 2-2 8-2-8-7-2 7-2zM19 1l1 3 3 1-3 1-1 3-1-3-3-1 3-1zm0 13 1.2 3.8L24 19l-3.8 1.2L19 24l-1.2-3.8L14 19l3.8-1.2z"/></svg><span></span><kbd>K</kbd>'
 dock.firstChild.append(cast)
 const sight=spellControls(env,dock,cast,visible,fire)
 function fire(point){
   if(!point&&walk.adventures?.active)point=walk.adventures.aim()
   if(visible()&&!sky.water.active&&sky.rod.start(sky.wardrobe,point)){
     sound.play('ready');walk.hideTray()
     return true
   }
   return false
 }
 function spell(){
   const id=sky.water.active?null:skillFor(sky.wardrobe)
   cast.hidden=!id
   if(!id)return
   if(cast.dataset.skill!==id){
     cast.dataset.skill=id
     cast.querySelector('span').textContent=skills[id].name
     cast.title=skills[id].name+' · '+skills[id].tip+'　'+skills[id].jp
     cast.setAttribute('aria-label',skills[id].name+'，'+skills[id].tip)
   }
   const busy=!!sky.rod.active
   if(cast.disabled!==busy){
     cast.disabled=busy
     cast.querySelector('span').textContent=skills[id].name+(busy?' · '+skills[id].jp:'')
   }
 }
 const resetStroke=bindStrokes(env.canvas,town,visible,confirm)
 let feedback=0,initial=true
 const who=()=>env.inAir()?pilot.p:walk.trip.p
 function update(){
   dock.hidden=!visible()
   if(dock.hidden){spray.reset();sight.reset();resetStroke();return}
   chat.hidden=!canChat()
   const badge=walk.chat?.pending?'回复中':walk.chat?.unread?'新回复':'聊天'
   if(chatLabel.textContent!==badge){
     chatLabel.textContent=badge
     chat.setAttribute('aria-label',badge==='聊天'?'和露露卡聊天':'露露卡 · '+badge)
     chat.classList.toggle('newReply',badge==='新回复')
   }
   spray.update();spell();sight.update()
   const s=walk.adventures?.active?null:town.current
   const friend=walk.adventures?.active||walk.trip.destination||sky.water.active?null:walk.tea.street.follow()
   note.hidden=!friend
   if(friend){
     note.dataset.city=(env.inAir()?'meet/':'call/')+friend.body3D
     const follow=(env.inAir()?'落地见':'去找')+friend.name+'　›'
     if(note.textContent!==follow)note.textContent=follow
   }
   const lead=walk.loop?.near()
   if(lead?.link.startsWith('rhythm/')){
     join.hidden=false
     if(join.firstChild.textContent!==lead.label){
       join.firstChild.textContent=lead.label
       join.style.setProperty('--glow','#ffd77f')
       report.textContent='跟拍演出'
       hint.textContent='先跟一小节，或开始完整演出'
       hint.hidden=false
       join.classList.remove('answered')
       feedback=0
     }
     return
   }
   join.hidden=!s
   if(!s)return
   const label=titleOf(s)
   const tip=s.floor?'划过地灯连奏':guidance[s.id]||guidance[s.kind]||streetHint(sky.world.data,s.id)
   if(hint.textContent!==tip){hint.textContent=tip;hint.hidden=!tip}
   if(join.firstChild.textContent!==label){
     join.firstChild.textContent=label
     join.style.setProperty('--glow',s.ink||s.tone||'#ffe1a0')
     feedback=0
   }
   if(town.street.time>=feedback&&report.textContent!==verbOf(s)){
     report.textContent=verbOf(s)
     join.classList.remove('answered')
   }
 }
 function confirm(s){
   if(!s)return false
   if(env.inAir()&&pilot.motion.id==='hover_sit'){
     const gesture=s.visitor?'wave':s.id==='whale'||s.id==='boats'?'point':'clap'
     pilot.motion.gesture(gesture)
   }
   if(town.street.spots.includes(s))walk.tea.street.respond(s)
   if(s.kind==='procession'&&s.group==='float')walk.vignettes.action('rally',s)
   if(['drum','screen','hanabi'].includes(s.id))town.sightPulse?.({key:'stage_firework_fox',p:who()})
   feedback=town.street.time+.94
   join.classList.add('answered')
   report.textContent=s.kind==='procession'&&town.street.parades.replies.get(s.id)?.combo?'合拍！':'再'+verbOf(s)
   return true
 }
 function answer(){
   if(!allowed()||walk.loop?.invite(true))return
   if(town.join())confirm(town.current)
   else programme()
 }
 function tap(x,y){
   return allowed()&&confirm(town.tap(x,y))
 }
 function programme(tab='shows',people='all'){
   if(!town.active)return
   const {street}=town
   const sections={shows:['舞台',shows],teams:['巡游',street.parades.teams],spots:['街边',street.spots],people:['街巷旅人',corners],roofs:['屋顶',rooftops]}
   if(!Object.hasOwn(sections,tab))tab='shows'
   const encore=!!walk.adventures?.record?.done.koi
   const p=who(),list=tab==='people'?[]:sections[tab][1].slice().sort((a,b)=>dist(a.p,p)-dist(b.p,p))
   const tabs=Object.entries(sections).map(([id,[name,items]])=>'<button data-city="tab/'+id+'" aria-pressed="'+(tab===id)+'">'+name+' '+(items.length+Number(!!encore&&id==='shows'))+'</button>').join('')
   if(tab==='roofs'){
     walk.hideTray();walk.tea.dismiss()
     root.hidden=false
     const cards=list.map(s=>'<button type="button" data-city="roof/'+s.id+'">'+
       '<img alt="" width="512" height="288" src="fair/views/roof-'+s.id+'.jpg">'+
       '<small>'+km(dist(s.p,p))+'</small><strong>'+s.name+'</strong><span>飞到上空　›</span></button>').join('')
     return env.page('programme',heading('屋顶观景','close','N 收起')+
       '<nav class="cityTabs">'+tabs+'</nav><p class="cityIntro roofGuide">选一处飞到檐边上空。按 <b>B</b> 落稳，按 <b>E</b> 悬腿坐。<b>P</b> 摄影，<b>/</b> 聊天。</p>'+
       '<div class="roofCards">'+cards+'</div>')
   }
   const opener=encore&&tab==='shows'?'<button type="button" data-trip="encore/koi" style="--glow:#a6e3ff"><i>花</i><span><small>海上舞殿 · 邀约返场</small><strong>星糖汽水蓝开场</strong><em>点播烟花 · P 合影</em></span><b>›</b></button>':''
   const rows=list.map(s=>{
     const art=s.act?'<img loading="lazy" src="revel/bill/'+s.id+'.webp" alt="">':'<i>'+(s.route?.glyph||s.name[0])+'</i>'
     return '<button data-city="visit/'+tab+'/'+s.id+'" style="--glow:'+(s.ink||s.tone||'#ffcf90')+'">'+art+
       '<span><small>'+s.place+' · '+km(dist(s.p,p))+'</small><strong>'+showName(s)+'</strong><em>V　'+verbOf(s)+'</em></span><b>›</b></button>'
   }).join('')
   walk.hideTray()
   root.hidden=false
   if(tab==='people'){
     walk.tea.dismiss()
     const help='按距离排列。E 交谈、V 共演，完成两项就能在现场系下结带。'+(env.inAir()?'去见面会落地。':'交谈时按 P 合影。')
     return env.page('programme',heading('月下巡演','close','N 收起')+
       '<nav class="cityTabs">'+tabs+'</nav><p class="cityIntro">'+help+'</p>'+streetBook(sky.world.data,street.spots,people,p))
   }
   env.page('programme',heading('月下巡演','close','N 收起')+
     '<div class="pondProgramme"><p class="cityIntro">靠近按 <b>V</b> 或点演员回应。选中节目，直接'+(env.inAir()?'飞到附近悬停':'到附近落脚')+'。</p>'+trailButton(walk.tea.world.data.pond)+rangeLink(walk.tea.world.data.purse)+'</div>'+mapLinks(walk.tea.world.data.purse)+
     '<nav class="cityTabs">'+tabs+'</nav><div class="cityList">'+opener+rows+'</div>')
 }
 function visit(list,id,corner){
   const {street}=town
   const pool=list==='teams'?street.parades.teams:list==='spots'?street.spots:shows
   const s=pool.find(s=>s.id===id)
   if(!s)return false
   const air=env.inAir()
   const where=viewpoint(city,s,street.spots,air,corner)
   if(!where){env.close();env.say('这里暂时没有空位，请沿步道靠近');return false}
   walk.tea.dismiss();walk.hideTray()
   env.close()
   const {p,yaw,pitch}=where
   if(air){
     pilot.place(p,yaw);pilot.pitch=pitch
     pilot.range=5.23;pilot.watchFrom=p
   }else{
     walk.trip.place(p,corner?angle(p,corner.at):yaw,null,yaw);walk.trip.pitch=pitch
     walk.trip.range=corner?.range??4.67;walk.trip.watchFrom=p
   }
   town.prefer(s)
   if(!air)walk.show()
   return true
 }
 function arrival(){
   if(!initial||!town.active||blocked())return
   initial=false
   const params=new URLSearchParams(location.search)
   const team=params.get('parade'),id=params.get('show')
   if(team||id){
     visit(team?'teams':'shows',team||id)
     const url=new URL(location.href)
     for(const k of ['parade','show','follow'])url.searchParams.delete(k)
     history.replaceState(history.state,'',url)
   }
 }
 function run(action,focus=true){
   const [cmd,arg,id]=action.split('/')
   sound.unlock()
   if(sky.seating.active&&['kit','water','switch','tool','use','cast'].includes(cmd))return env.say('按 E 起身后再使用道具。')
   if(['kit','water','switch','tool','use'].includes(cmd))spray.run(cmd,arg)
   if(cmd==='chat'&&canChat())walk.chat.open(focus)
   if(cmd==='roof'){
     const site=rooftops.find(s=>s.id===arg)
     if(!site||walk.adventures?.active)return
     // The chosen viewpoint starts three metres above the measured roof.
     // B still checks support, headroom and the complete collision path.
     const [x,y,z]=site.p
     env.launch([x,y,z+3],site.yaw,12)
     pilot.orbit(145,0)
     env.airHint(site.name+' · 按 B 落到檐边，再按 E 坐下',5)
     return
   }
   if(cmd==='cast')fire()
   if(cmd==='extras'){root.hidden=false;walk.tea.run('bag/gear')}
   if(cmd==='join')answer()
   if(cmd==='programme'||cmd==='tab')programme(arg)
   if(cmd==='people')programme('people',arg)
   if(cmd==='visit')visit(arg,id)
   if(cmd==='watch'&&streetFriend(arg))visit('spots',streetFriend(arg).spot,streetFriend(arg))
   if(cmd==='meet')walk.tea.run('streetMeet/'+arg)
   if(cmd==='call')walk.tea.run('streetCall/'+arg)
 }
 function click(e){
   const b=e.target.closest('[data-city]')
   if(!b)return
   b.blur();e.stopPropagation()
   run(b.dataset.city,e.detail===0)
 }
 dock.addEventListener('click',click)
 root.addEventListener('click',click,true)
 addEventListener('keydown',e=>{
   if(e.isComposing||e.metaKey||e.ctrlKey||e.altKey||e.target.closest('select,input,textarea,[contenteditable]'))return
   const k=e.key.toLowerCase()
   if((k==='/'||e.code==='Slash')&&canChat()){
     e.stopImmediatePropagation();e.preventDefault()
     if(!e.repeat)run('chat')
     return
   }
   if(k==='n'&&dialog.open&&dialog.dataset.tab==='programme'){
     e.stopImmediatePropagation();e.preventDefault()
     if(!e.repeat)env.close()
     return
   }
   if(k==='k'&&visible()&&!sky.water.active&&skillFor(sky.wardrobe)){
     e.stopImmediatePropagation();e.preventDefault()
     if(!e.repeat)sight.begin()
     return
   }
   if(walk.adventures?.active||!allowed()||!['n','v'].includes(k))return
   e.stopImmediatePropagation();e.preventDefault()
   if(!e.repeat)run(k==='n'?'programme':'join')
 },true)
 return {update,arrival,tap,visit,fire,rally(){
   return !!(allowed()&&town.current?.group==='float'&&town.join()&&confirm(town.current))
 }}
}
