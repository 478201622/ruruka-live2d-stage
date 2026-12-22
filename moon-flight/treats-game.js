import {guests,labels} from './treats-data.js'
import {seat,serve,receipt} from './treats-rules.js'
import {saveKey,readBook,recordMeal} from './treats-record.js'
import {definitions,sweet,use,teaRoom} from './treats-art.js'
import {portrait,grip} from './treats-friends.js'
import {instrument} from './treats-audio.js'

const $=id=>document.getElementById(id)
const html=(id,body)=>{$(id).innerHTML=body}
const text=(id,s)=>{$(id).textContent=s}
const names={flower:'花盘',moon:'月盘'}
const other=k=>k==='flower'?'moon':'flower'
const params=new URLSearchParams(location.search)
const sheet=$('sheet'),sound=instrument()
const fair=params.get('fair')==='1'
const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
const foodNames=ids=>ids.map(id=>labels[id]).join('、')
const icons=ids=>ids.map(id=>'<i title="'+labels[id]+'">'+sweet(id)+'</i>').join('')
const numeral=['一','二','三']
const stamp=use('blossom','blossom')
let current,stack=[],selected=[],opposite=null,side='flower',phase='split',tour=true,settled=false
let drag=null,scale=1,stored=true,book=load(),page='',taking=0,nonce=0
const who=()=>guests.find(g=>g.id===current.guestId)
const round=()=>stack.length-Number(phase==='served'||phase==='take')
const tray=()=>current.trays[round()]
const list=(role)=>current[role+'List']
const missing=role=>list(role).filter(id=>!current[role+'Tried'].includes(id))
const inPlay=()=>!sheet.open&&!settled&&phase!=='take'
function load(){
 try{return readBook(localStorage.getItem(saveKey))}catch{return readBook(null)}
}
function save(meal){
 let prev=book
 try{
  const raw=localStorage.getItem(saveKey)
  if(raw!==null&&(raw.length>65536||JSON.parse(raw)?.version!==1))throw Error('unreadable')
  if(raw!==null&&stored)prev=readBook(raw)
  book=meal?recordMeal(prev,current):{...prev,taught:true}
  localStorage.setItem(saveKey,JSON.stringify(book))
  stored=true
 }catch{
  book=meal?recordMeal(prev,current):{...prev,taught:true}
  stored=false
 }
}
function learned(){
 tour=false
 if(!book.taught)save(false)
}
function focusOff(){
 if(!sheet.open&&document.activeElement?.tagName==='BUTTON')document.activeElement.blur()
}
function layout(){
 const w=document.documentElement.clientWidth,h=document.documentElement.clientHeight
 const vertical=w/h<1.12,small=!vertical&&(w<885||h<540)
 const width=vertical?400:small?860:1240,height=vertical?738:small?488:754
 const seam=vertical?156:small?146:233
 document.body.dataset.layout=vertical?'tall':small?'low':'wide'
 scale=Math.min(w/width,h/height)
 const root=document.documentElement.style
 root.setProperty('--scale',scale)
 root.setProperty('--edge',(h/2+(seam-height/2)*scale)+'px')
 root.setProperty('--woodsize',Math.max(40,92*scale)+'px')
 if(drag)cancelDrag()
}
function enter(id,index){
 clearTimeout(taking)
 nonce++
 cancelDrag()
 if(sheet.open)sheet.close()
 page='';settled=false
 current=seat(id,index)||seat(guests[0].id,0)
 stack=[];side='flower';selected=[];opposite=null;phase='split'
 tour=!book.taught
 html('host',portrait(current.guestId))
 document.body.dataset.host=current.guestId
 focusOff();show()
}
function showList(role){
 const title=role==='guest'?who().name+'的心愿':'你的心愿'
 const done=current[role+'Tried']
 return '<b>'+title+'</b><div>'+list(role).map((id,i)=>{
  const ok=done.includes(id)
  return '<span class="'+(ok?'met':'')+'" data-id="'+id+'" aria-label="'+labels[id]+(ok?' 已尝':' 待尝')+'">'+
   sweet(id)+'<em>'+labels[id]+'</em><u>'+(ok?'✓':role==='guest'?i+1:'♡')+'</u></span>'
 }).join('')+'</div>'
}
function plateContent(k){
 const guessed=phase==='guess'
 const pick=phase==='take'||phase==='served'
 const ids=pick?(current.last.pick===k?current.last.guestPlate:current.last.playerPlate):
  tray().filter(id=>side===k?selected.includes(id):guessed?!selected.includes(id):id===opposite)
 const role=pick?(current.last.pick===k?'guest':'player'):''
 const plate=$(k)
 plate.dataset.owner=role
 plate.dataset.foods=ids.join(',')
 const title=names[k]+(role?' · '+(role==='guest'?who().name:'你'):'')
 const spaces='<span class="space"></span>'.repeat(2-ids.length)
 return use('dish-'+k,'china')+'<div class="fill">'+icons(ids)+spaces+'</div>'+
  '<small>'+title+'</small>'+grip()+
  (guessed?'<button id="predict-'+k+'" class="choosePlate" data-pick="'+k+'">猜'+names[k]+' <kbd>'+(k==='flower'?'A':'B')+'</kbd></button>':'')
}
function speech(){
 const g=who(),fresh=missing('guest')
 const fav=fresh.find(id=>tray().includes(id))||list('guest').find(id=>tray().includes(id))
 let rule='先挑未尝心愿多的盘。同数看 ①②③。'
 let msg
 if(phase==='served'||phase==='take'){
  const q=current.last
  msg=(q.reason==='again'?'再来一口':g.id==='ds'?'啊呜，':g.id==='kirishima-mio'?'我选这份':'找到啦，')+labels[q.preferred]+'！'
  rule=round()===2?(fresh.length?'这回还惦记着'+labels[fresh[0]]+'。':'三样都吃到啦，看看你的吧。'):
    fresh.length?'下一笼，我还想尝尝'+labels[fresh[0]]+'。':'我吃齐了！接下来按最爱的顺序选。'
 }else if(!fresh.some(id=>tray().includes(id))){
  msg=fresh.length?'这笼里没有我还缺的那款。':'三样都尝到了，想再吃一口最爱的。'
  rule='没新心愿时，从 ① 开始挑最爱的。'
 }else{
  msg=round()===0?({xiaoman:tour?'我先挑，你吃另一盘。一起尝齐心愿吧！':'我最馋草莓蛋糕啦！两盘让我先挑？',
   'kirishima-mio':'听完潮声，想尝一口清香的抹茶卷。',
   ds:'布丁晃起来，像小鲸鱼在游泳！'})[g.id]:
   (g.id==='ds'?'嘿，我还没尝过':'这回想吃')+labels[fav]+'！'
  if(round()===0&&!tray().includes(list('guest')[0]))msg='最爱的还没来，先尝尝'+labels[fav]+'吧！'
 }
 text('name',g.name);text('words',msg);text('rule',rule)
}
function show(){
 const served=['take','served'].includes(phase),ready=phase==='guess'
 const n=round(),host=who()
 const body=document.body
 body.dataset.state=phase
 body.dataset.guided=tour?'yes':'no'
 body.dataset.round=n+1
 html('round',numeral.map((r,i)=>'<span class="'+(i===n?'now':i<n?'past':'')+'">'+
  (i===n?'第'+r+'笼':i<n?'✓':r)+'</span>').join(''))
 html('guest',showList('guest'));html('mine',showList('player'))
 speech()
 $('rack').hidden=served
 if(!served){
  html('rack',tray().map((id,i)=>{
   const on=selected.includes(id)
   const taken=on?side:(ready||id===opposite)?other(side):null
   return '<button class="piece'+(tour&&!selected.length&&!i?' first':'')+'" data-sweet="'+id+'" aria-pressed="'+on+
    '" aria-label="'+labels[id]+(taken?' 在'+names[taken]:'')+'"><span class="bite">'+sweet(id)+'</span><b>'+
    '<kbd>'+(i+1)+'</kbd>'+labels[id]+'</b>'+(taken?'<span class="tag '+taken+'">'+names[taken]+'</span>':'')+'</button>'
  }).join(''))
 }
 for(const k of Object.keys(names))html(k,plateContent(k))
 $('hint').hidden=served
 $('skip').hidden=served||!tour||!!selected.length
 const line=ready?'猜'+host.name+'会先挑哪盘？':selected.length?'再选一块放入'+names[side]+'，其余自动装盘':tour?'点两样放花盘，剩下的自动进月盘':'点两样放入花盘，让'+host.name+'先挑'
 html('hint',stamp+'<b>'+line+'</b>'+stamp)
 $('back').hidden=served||stack.length===0
 $('reset').hidden=!served&&!selected.length
 text('reset',served?'重分这笼':'重新分盘')
 $('next').hidden=!served
 text('next',n===2?'收下这桌':'下一笼　›')
 for(const id of ['next','reset','seats','how'])$(id).disabled=phase==='take'
 $('answer').hidden=$('own').hidden=!served
 if(served){
  const q=current.last,rest=missing('player')
  text('guessResult',(q.correct?'猜对啦！':'你猜了'+names[q.guess]+'。')+host.name+'拿'+names[q.pick])
  text('reason',q.reason==='again'?'这笼没有新心愿，按原来的口味顺序选了'+labels[q.preferred]+'。':
   q.reason==='tie'?'各有一款新心愿，'+labels[q.preferred]+'排得更靠前。':
   '这盘能尝到 '+q.guestPlate.filter(id=>list('guest').includes(id)&&!stack.at(-1).guestTried.includes(id)).length+' 款新心愿，比另一盘多。')
  html('own','<b>你留下了'+names[other(q.pick)]+'</b><p>'+foodNames(q.playerPlate)+'</p><small>'+
   (rest.length?'还想尝 '+foodNames(rest):'三样心愿都尝到啦！')+'</small>')
 }
 const next=current.trays[n+1]
 const prev=$('preview')
 prev.classList.toggle('history',!next)
 prev.setAttribute('aria-label',next?'下一笼 '+foodNames(next):'前两笼你吃过的点心')
 html('preview','<b>'+(next?'下一笼':'你前两笼')+'</b>'+(next?icons(next):icons([...stack,current].slice(1,3).flatMap(s=>s.last.playerPlate))))
 text('foot',served?(n===2?'收下后留作这桌的纪念':'不满意可以重分，心愿会还原'):
  ready?'猜对猜错都不影响心愿':'三笼内，两人各尝齐三样心愿')
}
function clearChoice(){
 side='flower';selected=[];opposite=null;phase='split';focusOff();show()
}
function choose(id,dest){
 if(!inPlay()||!['split','guess'].includes(phase)||!tray().includes(id))return
 if(phase==='guess'){selected=[];opposite=null}
 if(!selected.length)side=dest||'flower'
 if(dest&&dest!==side&&selected.length){
  if(selected[0]===id){
   if(opposite){side=dest;selected=[opposite,id];opposite=null}
   else side=dest
  }else if(opposite&&opposite!==id){
   side=dest;selected=[opposite,id];opposite=null
  }else opposite=id
 }else if(selected.includes(id)){
  if(!dest){selected=[];opposite=null}
 }else if(id===opposite&&!dest)opposite=null
 else selected.push(id)
 sound.play(Object.keys(labels).indexOf(id))
 phase=selected.length===2?'guess':'split'
 show()
}
function confirmGuess(guess){
 if(!inPlay()||phase!=='guess'||drag)return
 const pair=side==='flower'?selected:tray().filter(x=>!selected.includes(x))
 const next=serve(current,pair,guess)
 if(!next)return
 learned();stack.push(current);current=next
 phase='take'
 sound.play('take');show()
 const token=nonce
 taking=setTimeout(()=>{
  if(token!==nonce||phase!=='take')return
  phase='served';document.body.dataset.state=phase
  for(const id of ['seats','how','next','reset'])$(id).disabled=false
  focusOff()
 },reduced()?30:620)
}
function stepBack(){
 if(!inPlay()||!stack.length)return
 current=stack.pop()
 clearChoice();sound.play('back')
}
function advance(){
 if(!inPlay()||phase!=='served')return
 if(current.turns.length<3){
  sound.play('tray');phase='split';selected=[];opposite=null;side='flower';focusOff();show();return
 }
 const detail=receipt(current)
 if(!detail||settled)return
 settled=true;save(true)
 sound.play(detail.guestWish&&detail.playerWish?'both':'finish')
 results()
 window.dispatchEvent(new CustomEvent('moon:treats',{detail}))
}
function panel(mode,title,content,actions=''){
 cancelDrag();page=mode
 text('heading',title);html('details',content);html('options',actions)
 sheet.dataset.mode=mode
 $('fair').hidden=!fair||mode==='help'
 $('close').hidden=mode==='result'
 if(!sheet.open)sheet.showModal()
 sheet.scrollTop=0
}
function button(action,title,primary=false){
 return '<button data-action="'+action+'"'+(primary?' class="primary"':'')+'>'+title+'</button>'
}
function results(){
 const win=receipt(current),g=who()
 const complete=win.guestWish&&win.playerWish
 const row=(title,plate,rest)=>'<article><b>'+title+'</b><div>'+icons(plate)+'</div><span>'+foodNames(plate)+'</span>'+
  '<small>'+(rest.length?'还差 '+foodNames(rest):'✓　心愿完成')+'</small></article>'
 panel('result',complete?'两个人的心愿都齐啦':win.guestWish||win.playerWish?'还差一点就圆满了':'下一桌再搭一搭',
  '<div class="thanks">'+portrait(g.id)+'<p><b>'+g.name+'</b>'+win.comment+'</p></div>'+
  '<div class="memory">'+row(g.name+'的最后一盘',win.guestPlate,missing('guest'))+
  row('你的最后一盘',win.playerPlate,missing('player'))+'</div>'+
  '<p class="note">'+(stored?'最后两盘已记下':'本次仅保留在当前页面')+'　·　猜中 '+current.turns.filter((m,i)=>{
   const state=stack[i+1]||current
   return state.last.correct
  }).length+' / 3 次</p>',
  button('seats','换客人')+button('again','原样再来',!complete)+button('change','换一笼',complete))
}
function gallery(){
 if(phase==='take')return
 const cards=guests.map(g=>{
  const r=book.guests[g.id]
  return '<button class="guestCard" data-guest="'+g.id+'">'+portrait(g.id)+'<span><b>'+g.name+'</b><small>偏爱'+labels[g.flavors[0]]+'</small></span>'+
   '<em>'+(r?'双心愿 '+r.both+' / '+r.plays:'请入座')+'</em></button>'
 }).join('')
 panel('gallery','这桌请谁来？','<div class="seats">'+cards+'</div>'+
  '<p class="note">点客人重新开桌。换一笼只换三笼中的一笼。</p>',
  button('again','原样再来')+button('change','给'+who().name+'换一笼',true))
}
function help(){
 panel('help','分两盘，让客人先挑',
  '<div class="instructions"><p><b>一起尝齐心愿</b>　三笼茶点，两人各有三样想吃的，尝过就画 ✓。同样的点心再吃不算新心愿。</p>'+
  '<p><b>分盘</b>　点两块放入花盘，剩下两块自动进月盘。也能把点心拖到想放的盘子。</p>'+
  '<p><b>猜一猜</b>　客人先拿新心愿多的那盘。一样多就按 ①②③ 优先选未尝到的，都没有就从头挑最爱的。猜错照常分，收下前都能重分。</p>'+
  '<p><b>键盘</b>　1 到 4 选点心，A 猜花盘，B 猜月盘。回车继续，退格重分或撤回。Tab 切换按钮。</p></div>',button('close','回到桌上',true))
}
function leave(){
 if(settled){if(page==='gallery')results();return}
 sheet.close();page='';focusOff()
}
sheet.oncancel=e=>{e.preventDefault();leave()}
sheet.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b)return
 const {action,guest}=b.dataset
 if(guest){
  const g=guests.find(person=>person.id===guest)
  enter(guest,((book.guests[guest]?.index??-1)+1)%g.menus.length)
 }else if(action==='seats')gallery()
 else if(action==='close'||b.id==='close')leave()
 else if(action==='again')enter(current.guestId,current.index)
 else if(action==='change')enter(current.guestId,(current.index+1)%who().menus.length)
})
$('seats').onclick=gallery
$('how').onclick=help
$('next').onclick=advance
$('skip').onclick=()=>{learned();show();focusOff()}
$('reset').onclick=()=>{
 if(!inPlay())return
 if(phase==='served')stepBack()
 else clearChoice()
}
$('back').onclick=stepBack
function icon(){
 const b=$('sound')
 b.setAttribute('aria-label',sound.enabled?'关闭声音':'打开声音')
 b.title=b.getAttribute('aria-label')
 b.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9H7L12 5V19L7 15H3Z" fill="currentColor"/><path fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" d="'+
 (sound.enabled?'M15 9Q19 12 15 15M18 6Q25 12 18 18':'M16 9L22 15M22 9L16 15')+'"/></svg>'
}
$('sound').onclick=()=>{sound.toggle();icon();focusOff()}
for(const k of Object.keys(names))$(k).addEventListener('click',e=>{
 const target=e.target.closest('[data-pick]')
 if(target)confirmGuess(target.dataset.pick)
})
function cancelDrag(){
 $('lift').hidden=true
 $('lift').replaceChildren()
 for(const k of Object.keys(names))$(k).classList.remove('over')
 drag=null
}
function hitPlate(x,y){
 for(const k of Object.keys(names)){
  const b=$(k).getBoundingClientRect()
  if(x>=b.left&&x<=b.right&&y>=b.top&&y<=b.bottom)return k
 }
}
const rack=$('rack')
rack.addEventListener('pointerdown',e=>{
 const item=e.target.closest('[data-sweet]')
 if(!item||drag||!inPlay()||e.button!==0)return
 e.preventDefault()
 sound.wake()
 rack.setPointerCapture(e.pointerId)
 drag={pointer:e.pointerId,id:item.dataset.sweet,x:e.clientX,y:e.clientY,active:false}
})
rack.addEventListener('pointermove',e=>{
 if(!drag||e.pointerId!==drag.pointer)return
 const x=e.clientX,y=e.clientY,token=$('lift')
 if(!drag.active&&Math.hypot(x-drag.x,y-drag.y)<8)return
 if(!drag.active){drag.active=true;token.hidden=false;html('lift',sweet(drag.id))}
 const area=$('stage').getBoundingClientRect()
 token.style.left=(x-area.left)/scale+'px'
 token.style.top=(y-area.top)/scale+'px'
 const target=hitPlate(x,y)
 for(const k of Object.keys(names))$(k).classList.toggle('over',target===k)
})
rack.addEventListener('pointerup',e=>{
 if(!drag||drag.pointer!==e.pointerId)return
 const {id,active,x,y}=drag
 cancelDrag()
 const dest=hitPlate(e.clientX,e.clientY)
 if(dest||(!active&&Math.hypot(x-e.clientX,y-e.clientY)<8))choose(id,dest)
})
rack.addEventListener('click',e=>{
 const id=e.target.closest('[data-sweet]')?.dataset.sweet
 // Some touch browsers fire a zero-detail click after pointerup, too.
 if(id&&e.detail===0&&!e.pointerType&&!e.sourceCapabilities?.firesTouchEvents)choose(id)
})
for(const event of ['pointercancel','lostpointercapture']){
 rack.addEventListener(event,e=>{if(e.pointerId===drag?.pointer)cancelDrag()})
}
// A quick tap immediately following a swipe can lack a compatibility click.
let tap=null
document.addEventListener('touchstart',e=>{
 const t=e.touches[0],b=e.target.closest?.('button')
 tap=b&&!b.disabled&&!b.dataset.sweet&&e.touches.length===1?{x:t.clientX,y:t.clientY,b}:null
},{passive:true})
document.addEventListener('touchmove',e=>{
 if(tap&&Math.hypot(e.touches[0].clientX-tap.x,e.touches[0].clientY-tap.y)>12)tap=null
},{passive:true})
document.addEventListener('touchend',e=>{
 const t=e.changedTouches[0],a=tap
 tap=null
 if(a&&e.cancelable&&!a.b.disabled&&Math.hypot(t.clientX-a.x,t.clientY-a.y)<12&&
    a.b.contains(document.elementFromPoint(t.clientX,t.clientY))){
  e.preventDefault();a.b.click()
 }
},{passive:false})
document.addEventListener('touchcancel',()=>{tap=null},{passive:true})
window.addEventListener('pointerdown',()=>sound.wake(),{capture:true})
window.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||e.repeat)return
 sound.wake()
 if(!inPlay())return
 if(e.code==='Escape'){cancelDrag();if(phase!=='served')clearChoice();return}
 if(drag)return
 const n=Number(e.key)
 if(n>=1&&n<=4)choose(tray()[n-1])
 else if(e.code==='KeyA'||e.code==='KeyB')confirmGuess(e.code==='KeyA'?'flower':'moon')
 else if(e.code==='Backspace'){
  e.preventDefault()
  if(selected.length&&phase!=='served')clearChoice()
  else stepBack()
 }else if((e.code==='Enter'||e.code==='Space')&&phase==='served'&&!e.target.closest?.('button')){
  e.preventDefault();advance()
 }
})
window.addEventListener('resize',layout)
window.addEventListener('blur',()=>{cancelDrag();tap=null})
document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelDrag();sound.mute()}else sound.resume()})
document.body.insertAdjacentHTML('afterbegin',definitions())
html('wall',teaRoom())
layout();icon()
const requested=guests.find(g=>g.id===params.get('guest'))||guests[0]
const idx=Number(params.get('menu'))
enter(requested.id,Number.isInteger(idx)&&requested.menus[idx]?idx:0)
document.body.dataset.ready='1'
