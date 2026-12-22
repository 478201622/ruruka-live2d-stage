import {tables} from './chimes-tables.js'
import {createRound,trace,resetToDish,quantize,detail,step,readBook,enterRecord,saveKey,finished} from './chimes-rules.js'
import {makeView,postcard} from './chimes-art.js'
import {portrait,silk} from './chimes-pieces.js'
import {instrument} from './chimes-audio.js'

const $=id=>document.getElementById(id)
const text=(id,s)=>{if($(id).textContent!==String(s))$(id).textContent=s}
const icons={
 moon:'<path fill="currentColor" d="M21 16A10 10 0 0 1 7 3Q5 15 21 16"/><path fill="currentColor" d="M15 1Q15 6 20 6Q15 6 15 11Q15 6 10 6Q15 6 15 1"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>',
 sound:'<path fill="currentColor" d="M3 9H7L12 5V19L7 15H3Z"/><path d="M16 8Q20 12 16 16M19 5Q26 12 19 19"/>',
 mute:'<path fill="currentColor" d="M3 9H7L12 5V19L7 15H3Z"/><path d="M16 10L21 15M21 10L16 15"/>',
 redo:'<path d="M4 10A8.5 8.5 0 1 1 6 18M4 4V10H10"/>',
 close:'<path d="M5 5L19 19M5 19L19 5"/>',
 chime:'<path d="M5 14C1 1 23 1 19 14Q12 17 5 14M5 14Q12 11 19 14M12 3V1M12 14V18L15 22L11 21L12 18"/><circle cx="12" cy="14" r="1" fill="currentColor"/>',
 cup:'<path d="M3 8Q12 4 21 8L19 14Q12 22 5 14ZM3 8Q12 12 21 8M3 18Q12 22 21 18M12 2Q14 3 12 4"/>',
 music:'<path d="M9 17V5L20 3V15M9 9L20 7"/><ellipse cx="6" cy="17" rx="3" ry="2.4" fill="currentColor"/><ellipse cx="17" cy="15" rx="3" ry="2.4" fill="currentColor"/>'
}
function icon(el,key){
 el.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[key]+'</svg>'
}
for(const n of document.querySelectorAll('[data-icon]'))icon(n,n.dataset.icon)
const params=new URLSearchParams(location.search)
$('fair').hidden=params.get('fair')!=='1'
const canvas=$('board'),sound=instrument(),view=makeView($('room'),canvas)
const sheet=$('sheet'),quiet=matchMedia('(prefers-reduced-motion:reduce)')
const touch=()=>matchMedia('(pointer:coarse),(hover:none)').matches||view.tall
const face=$('friend').getContext('2d')
const medals=n=>'★'.repeat(n)+'☆'.repeat(3-n)
let now=0,last=0,lastPaint=-1,repaint=true,expression=''
let round,motion=null,preview=null,drag=null,demo=null,tune=null
let reported=null,book=loadBook(),persisted=true,challenge=false,noticeEnd=0
let keyAim=false,advice='',ending=false
const table=()=>tables[round.index]
const moving=()=>motion&&!motion.landed
const active=()=>!sheet.open&&!ending&&!demo&&!moving()
const invalidate=()=>{repaint=true}
function loadBook(){
 try{return readBook(localStorage.getItem(saveKey))}catch{return readBook(null)}
}
function record(s){
 let current=book
 try{
  const raw=localStorage.getItem(saveKey)
  if(raw!==null&&JSON.parse(raw)?.version!==1)throw Error('Different version')
  if(persisted&&raw!==null)current=readBook(raw)
  book=enterRecord(current,s)
  localStorage.setItem(saveKey,JSON.stringify(book))
  persisted=true
 }catch{
  book=enterRecord(current,s)
  persisted=false
 }
}
function announce(msg,seconds=1.65){
 noticeEnd=now+seconds
 text('notice',msg)
 $('notice').hidden=!msg
}
function drawFace(){
 const happy=(motion?.path.events.some(e=>e.kind==='note'&&motion.age-e.i*step>=0&&motion.age-e.i*step<.62))||ending
 const wink=!quiet.matches&&now%4.5>4.32
 const id=String(happy)+wink
 if(id===expression)return
 expression=id
 face.setTransform(1,0,0,1,0,0);face.clearRect(0,0,160,160)
 face.scale(4/3,4/3);portrait(face,happy,wink)
}
function hitCount(){
 if(!moving())return round.hit.length
 return round.hit.length+motion.path.events.filter(e=>e.kind==='note'&&e.i*step<=motion.age).length
}
// Only suggest the second stroke if the companion's straight bank
// would actually finish this position. A different stop gets a new hint.
function leavesPair(s){
 return s.index===0&&s.hit.length===1&&s.hit[0]===0&&
  finished(trace(s,...tables[0].guide[1]).next)
}
function update(){
 const t=table(),count=hitCount()
 const phase=sheet.open?sheet.dataset.panel:demo?'demo':moving()?'slide':ending?'won':preview?'aim':'ready'
 document.body.dataset.state=phase
 text('tableName',t.title)
 text('goal',challenge?'挑战小满':'敲响风铃')
 text('count',count+' / '+t.bells.length)
 text('total',round.strokes+(moving()?1:0))
 text('rival',demo?'正在示范':'小满 · '+t.guide.length+' 杆')
 text('demoName',demo?'结束示范':'看她怎么打')
 const locked=!!(demo||moving()||ending||drag)
 $('watch').disabled=!!(moving()&&!demo||ending||drag)
 $('home').disabled=locked||!resetToDish(round)
 $('undo').disabled=locked
 $('choose').disabled=locked
 $('home').hidden=!!keyAim
 $('shoot').hidden=!keyAim
 let hint,help
 if(demo){
  hint='小满的第 '+(demo.n+1)+' 杆'
  help=demo.cue
 }else if(ending){
  hint='风铃都响了！';help='记下这一串声音'
 }else if(moving()){
  const extra=count-round.hit.length
  hint=extra>=3?'一弹三响！':extra===2?'一弹双响！':extra?'叮，响了一只！':'看看会停在哪里'
  help=count===t.bells.length?'所有风铃都响了':'下一杆从落点出发'
 }else if(preview){
  const notes=preview.events.filter(e=>e.kind==='note').length
  const gate=preview.events.some(e=>e.kind==='gate')
  const place=notes===1&&leavesPair(preview.next)
  hint='力度 '+preview.aim.power+'%　'+(place?'好停位！可接双响':notes?'可敲响 '+notes+' 只铃':gate?'金色虚影是碰桥位置':'虚线尽头是停位')
  help=keyAim?'← → 转向　↑ ↓ 调力度　空格出手':place?'松手后沿两只铃的连线弹':'松手弹射，拉回起点可取消'
 }else if(drag){
  hint='向目标的反方向拉';help='拉得越远，滑得越远'
 }else{
  const how=view.tall?'向下拉':'向左拉'
  hint=advice||(!round.strokes&&t.theme===0?'按住蓝色玻璃片，'+how+'再松手':t.tip)
  if(challenge)help='目标 '+t.guide.length+' 杆内 · 超出也可以继续敲完'
  else if(!round.strokes&&t.theme===0)help=touch()?'敲响全部风铃，先试试正前方那只':'也可以用方向键瞄准，空格弹射'
  else help=touch()?'桌上任意处都能向后拉':'桌上任意处向后拉　·　方向键瞄准　空格弹射'
 }
 text('hint',hint);text('help',help)
 drawFace();invalidate()
}
function setSound(){
 const b=$('sound')
 icon(b.querySelector('i'),sound.enabled?'sound':'mute')
 b.title=sound.enabled?'关闭音效':'开启音效'
 b.setAttribute('aria-label',b.title)
 b.setAttribute('aria-pressed',String(sound.enabled))
}

function stopMusic(){
 if(!tune)return
 for(const el of tune.marks)el.classList.remove('ring')
 tune.target.textContent=tune.label
 tune=null;sound.stop()
}
function listen(notes,target,marks=[]){
 const same=tune?.target===target
 stopMusic()
 if(same)return
 if(!sound.enabled){sound.toggle();setSound()}
 sound.wake()
 tune={target,marks,label:target.textContent,notes,n:0,at:now}
 target.textContent='停下'
 nextNote()
}
function nextNote(){
 if(!tune||now<tune.at)return
 for(const node of tune.marks)node.classList.remove('ring')
 if(tune.n>=tune.notes.length){
  tune.target.textContent=tune.label;tune=null;return
 }
 tune.marks[tune.n]?.classList.add('ring')
 sound.note(tune.notes[tune.n++])
 tune.at=now+(tune.n===tune.notes.length?.95:.49)
}
function popup(panel){
 stopMusic()
 $('notice').hidden=true
 sheet.dataset.panel=panel
 $('gallery').hidden=panel!=='gallery'
 $('result').hidden=panel!=='result'
 $('close').hidden=panel!=='gallery'
 if(!sheet.open)sheet.showModal()
 sheet.scrollTop=0
 update()
}
function dismiss(){
 stopMusic()
 if(sheet.open)sheet.close()
 returnFocus()
}
function start(i,vs=false){
 dismiss();sound.stop()
 round=createRound(i)
 challenge=vs;ending=false;demo=null
 preview=motion=drag=reported=null;keyAim=false
 advice='';$('notice').hidden=true
 view.size(i)
 update()
}
function results(){
 const s=round,t=table(),n=s.strokes,k=t.guide.length
 const row=book.tables[t.id],delta=n-k,earned=detail(s).stars
 text('overline',t.title+'　·　'+(challenge?'旅伴挑战':'茶室留音'))
 text('heading',delta<0?'赢过小满了！':delta===0?'和小满打平了！':challenge?'小满领先 '+delta+' 杆':'风铃都响了')
 text('stars',medals(earned))
 $('stars').setAttribute('aria-label',earned+' 星')
 text('summary','你 '+n+' 杆　·　小满 '+k+' 杆　·　最佳 '+row.best+' 杆')
 text('feedback',delta>0?'少用 '+delta+' 杆可得三星。'+(s.index===0?'先留位，再上下连响。':s.index===1?'试着从茶盏旁借边。':'看看木桥把你送去哪里。'):
  delta===0?'换个顺序，试试另一串声音。':'这次的走法比小满还省 '+(-delta)+' 杆。')
 $('saving').hidden=persisted
 const dots=s.notes.map(n=>{
  const node=document.createElement('b')
  const bell=t.bells.find(b=>b.note===n)
  node.style.setProperty('--tone',silk[bell.flower][1])
  node.setAttribute('aria-hidden','true')
  return node
 })
 $('score').replaceChildren(...dots)
 $('replay').onclick=()=>listen(s.notes,$('listen'),dots)
 text('again',delta>0?'挑战小满':'再弹一次')
 const last=s.index===tables.length-1
 text('next',last?'挑一张桌':'下一桌　›')
 $('list').hidden=last
 $('again').onclick=()=>start(s.index,true)
 $('next').onclick=()=>last?gallery():start(s.index+1)
 popup('result')
 $('next').focus({preventScroll:true})
}
function complete(){
 if(reported===round||!finished(round)||demo)return
 reported=round
 record(round)
 results()
 window.dispatchEvent(new CustomEvent('moon:table',{detail:detail(round)}))
}
function gallery(){
 if(demo||moving())return
 stopMusic();preview=null;keyAim=false
 if(persisted)book=loadBook()
 text('overline','月读茶室　·　选桌')
 text('heading','一弹三响')
 const list=$('cards')
 list.replaceChildren()
 for(const [i,t] of tables.entries()){
  const row=book.tables[t.id]
  const card=document.createElement('article')
  card.className='card theme'+i
  card.innerHTML='<button class="scene" data-table="'+t.id+'"><canvas width="572" height="329"></canvas>'+
   '<b>'+t.title+'</b><small>'+['轻弹留位','借边绕杯','转桥传力'][i]+' · '+t.bells.length+' 只铃</small>'+
   '<span class="mark">'+(row?medals(row.bestStars):'小满 '+t.guide.length+' 杆')+'</span></button><nav></nav>'
  const entry=card.querySelector('button'),nav=card.querySelector('nav')
  entry.onclick=()=>start(i)
  postcard(card.querySelector('canvas'),i)
  const duel=document.createElement('button')
  duel.textContent='挑战小满'
  duel.dataset.duel=t.id
  duel.onclick=()=>start(i,true)
  nav.append(duel)
  if(row){
   const play=document.createElement('button')
   play.className='play';play.dataset.listen=t.id
   play.textContent='再听一次'
   play.onclick=()=>listen(row.notes,play)
   nav.append(play)
   const best=document.createElement('span'),par=document.createElement('span')
   best.textContent='最好 '+row.best+' 杆'
   par.textContent='小满 '+t.guide.length+' 杆'
   entry.querySelector('small').replaceChildren(best,par)
  }
  list.append(card)
 }
 popup('gallery')
}
function leaveSheet(){
 if(sheet.dataset.panel==='gallery'&&ending){results();return}
 dismiss()
 if(ending)start(round.index,true)
 else update()
}
sheet.addEventListener('cancel',e=>{e.preventDefault();leaveSheet()})
$('list').onclick=gallery
$('choose').onclick=gallery
$('close').onclick=leaveSheet
$('sound').onclick=()=>{sound.toggle();setSound();returnFocus()}
$('undo').onclick=()=>{start(round.index,challenge);announce('重新开始')}
function recall(){
 if(!active()||drag)return
 const next=resetToDish(round)
 if(!next){announce('已经在茶托上了');return}
 motion=preview=null;round=next;keyAim=false
 returnFocus()
 announce('已回茶托　＋1 杆')
 advice='敲过的铃还亮着。找下一只彩色风铃。'
 sound.touch('cup');update()
}
$('home').onclick=recall


function slide(plan){
 if(!plan||moving()||ending)return
 $('notice').hidden=true
 preview=null;keyAim=false;advice=''
 motion={path:plan,age:0,n:0,landed:false}
 sound.touch('slide',plan.aim.power*12);update()
}
function prepareGuide(){
 const aim=table().guide[demo.n]
 preview=trace(round,...aim)
 const rail=preview.events.some(e=>e.kind==='rail'),bridge=preview.events.some(e=>e.kind==='gate')
 const n=preview.events.filter(e=>e.kind==='note').length
 demo.cue='力度 '+aim[1]+'%　·　'+(bridge?'跟着木桥转向':rail&&n>1?'借边连响两只铃':rail?'借桌边转向':n>1?'直线连响':'轻弹留位')
 demo.at=now+1.46
 update()
}
function backFromGuide(){
 if(!demo)return
 sound.stop()
 round=demo.back;challenge=demo.challenge
 demo=preview=motion=null
 advice='轮到你了，试试另一条路线。'
 returnFocus()
 announce('已回到你的落点')
 update()
}
function showGuide(){
 if(demo){backFromGuide();return}
 if(!active()||drag)return
 demo={n:0,back:round,challenge}
 challenge=false;keyAim=false
 round=createRound(round.index)
 motion=null;advice='';$('notice').hidden=true
 prepareGuide()
}
$('watch').onclick=showGuide
function land(){
 const plan=motion.path
 motion.landed=true;round=plan.next
 const count=plan.events.filter(e=>e.kind==='note').length
 if(demo){
  demo.at=now+.86
  demo.cue=finished(round)?'示范完成，即将回到你的落点':'停好位置，再看下一杆'
 }else if(finished(round)){
  ending=true
 }else{
  if(!count){
   const bounced=plan.events.some(e=>e.kind==='rail'),hit=plan.events.some(e=>e.kind==='cup')
   const turned=plan.events.some(e=>e.kind==='gate')
   advice=hit?'碰到茶盏了，试着瞄准桌边。':turned?'沿金色虚影，看木桥会把玻璃片送到哪儿。':
    bounced?'换个角度，让虚线穿过彩铃。':plan.aim.power<36?'轻了一点，再拉远些。':'沿虚线调方向，铃外亮起金圈就能中。'
   announce('没碰到铃，换个角度再试')
  }else{
   if(count>1)announce(count===2?'一弹双响！':count===3?'一弹三响！':'一杆响了 '+count+' 只铃！')
   advice=round.hit.length+1===table().bells.length?'最后一只，瞄准彩色风铃。':
    leavesPair(round)?'沿两只铃的连线弹，借边连响！':
    round.index===0?'从这里瞄准下一只彩色风铃。':table().tip
  }
 }
 update()
}
function advance(delta){
 if(demo&&now>=demo.at){
  if(preview){demo.at=Infinity;slide(preview)}
  else if(motion?.landed){
   if(finished(round)){backFromGuide();return}
   demo.n++;motion=null;prepareGuide()
  }
 }
 if(!motion)return
 const plan=motion.path
 motion.age+=delta
 while(motion.n<plan.events.length&&plan.events[motion.n].i*step<=motion.age){
  const e=plan.events[motion.n++]
  if(e.kind==='note'){sound.note(e.note);update()}
  else sound.touch(e.kind,e.speed)
 }
 const tail=motion.age-(plan.frames.length-1)*step
 if(tail>=0&&!motion.landed)land()
 if(tail>.59&&!demo){
  motion=null
  if(ending)complete()
 }
}

function cancelAim(){
 preview=drag=null;keyAim=false;update()
}
function direction(e){
 const x=drag.x-e.clientX,y=drag.y-e.clientY
 const {degrees,strength}=view.pullToAim(x,y)
 const {angle,power}=quantize(degrees,strength)
 if(Math.hypot(x,y)<6){preview=null;update();return}
 if(preview?.aim.angle===angle&&preview.aim.power===power)return
 preview=trace(round,angle,power)
 update()
}
canvas.onpointerdown=e=>{
 if(!active()||drag||e.button!==0)return
 e.preventDefault()
 canvas.setPointerCapture(e.pointerId)
 returnFocus();canvas.blur()
 drag={id:e.pointerId,x:e.clientX,y:e.clientY}
 motion=preview=null;keyAim=false;$('notice').hidden=true
 update()
}
canvas.onpointermove=e=>{if(e.pointerId===drag?.id)direction(e)}
canvas.onpointerup=e=>{
 if(e.pointerId!==drag?.id)return
 direction(e);drag=null
 if(preview)slide(preview)
 else{
  advice='按住向后拉，看到虚线后再松手。'
  cancelAim()
 }
}
for(const key of ['pointercancel','lostpointercapture']){
 canvas.addEventListener(key,e=>{if(e.pointerId===drag?.id)cancelAim()})
}
canvas.oncontextmenu=e=>e.preventDefault()
function keyShot(){
 if(!active()||drag)return
 if(preview)slide(preview)
 else{
  keyAim=true;motion=null
  preview=trace(round,0,42)
  update()
 }
}
$('shoot').onclick=keyShot
// A primary touch immediately after a drag can end without Chrome's
// compatibility click. Finish a deliberate tap once, at lift-off, and
// keep scrolling and keyboard input native. The host still receives one
// bubbling click on each of the two return buttons.
let tap=null
document.addEventListener('touchstart',e=>{
 const button=e.target.closest?.('button')
 const t=e.touches[0]
 const local=button&&button.closest('#game,#sheet')
 tap=e.touches.length===1&&local&&!button.disabled?
  {button,x:t.clientX,y:t.clientY,id:t.identifier}:null
},{passive:true})
document.addEventListener('touchmove',e=>{
 if(!tap)return
 const t=e.touches[0]
 if(e.touches.length!==1||Math.hypot(t.clientX-tap.x,t.clientY-tap.y)>13)tap=null
},{passive:true})
document.addEventListener('touchend',e=>{
 const t=e.changedTouches[0],pending=tap
 tap=null
 if(!pending||!e.cancelable||pending.id!==t.identifier)return
 const {button,x,y}=pending
 if(button.disabled||Math.hypot(x-t.clientX,y-t.clientY)>13||
    !button.contains(document.elementFromPoint(t.clientX,t.clientY)))return
 e.preventDefault()
 button.click()
},{passive:false})
document.addEventListener('touchcancel',()=>{tap=null},{passive:true})

function returnFocus(){
 // Closing a dialog normally restores focus to the launcher. A space
 // intended for aiming would re-open it on the very next keydown.
 if(!sheet.open&&document.activeElement?.tagName==='BUTTON')document.activeElement.blur()
}
function gesture(){sound.wake()}
window.addEventListener('pointerdown',gesture,{capture:true})
window.addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey)return
 if(!e.repeat)gesture()
 if(sheet.open)return
 const k=e.code
 if(k==='Escape'){
  if(demo)backFromGuide()
  else if(preview||drag)cancelAim()
  else if(active())gallery()
  return
 }
 if(!active()||drag)return
 if(k==='KeyR'){
  e.preventDefault()
  if(!e.repeat)recall()
 }else if(k==='Space'||k==='Enter'){
  if(!preview&&e.target.closest?.('button')&&e.target.matches(':focus-visible'))return
  e.preventDefault()
  if(!e.repeat)keyShot()
 }else if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','KeyA','KeyD','KeyW','KeyS'].includes(k)){
  e.preventDefault()
  motion=null;keyAim=true
  const aim=preview?.aim||{angle:0,power:42}
  const small=e.shiftKey?1:e.repeat?4:2
  const rotate=k==='ArrowRight'||k==='KeyD'?1:k==='ArrowLeft'||k==='KeyA'?-1:0
  const adjust=k==='ArrowUp'||k==='KeyW'?1:k==='ArrowDown'||k==='KeyS'?-1:0
  preview=trace(round,aim.angle+rotate*small/2,Math.max(5,aim.power+adjust*small))
  update()
 }
})
function resize(){
 if(drag)cancelAim()
 view.size(round.index)
 update()
}
function interrupt(){
 tap=null
 if(drag)cancelAim()
 stopMusic();sound.quiet()
 last=0
}
window.addEventListener('resize',resize)
window.addEventListener('blur',()=>{if(drag)cancelAim()})
window.addEventListener('pagehide',interrupt)
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)interrupt()
 else{last=0;sound.resume();invalidate()}
})
function renderFrame(stamp){
 requestAnimationFrame(renderFrame)
 if(document.hidden)return
 const delta=last?Math.max(0,Math.min(.1,(stamp-last)*.001)):0
 last=stamp;now+=delta
 if(!sheet.open)advance(delta)
 if(tune)nextNote()
 if(now>=noticeEnd)$('notice').hidden=true
 if(!repaint&&(sheet.open||!motion&&(quiet.matches||now-lastPaint<.032)))return
 drawFace()
 view.draw(round,now,motion,preview,!demo&&!round.strokes&&round.index===0,quiet.matches)
 repaint=false;lastPaint=now
}
setSound()
start(Math.max(0,tables.findIndex(t=>t.id===params.get('table'))))
document.body.dataset.ready='1'
requestAnimationFrame(renderFrame)
