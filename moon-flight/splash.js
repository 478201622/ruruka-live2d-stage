import {storyPanel} from './splash-story.js'
import {objective,waterTask,wantsWater} from './splash-quest.js'
import {guests,kits,venues,boards,chapterStart,match,advance,actionDt,follow,routeTo,field,sight,lineUp,targetScore,traceWater,fillTicks,nearWater,waterRoute,stopFilling} from './splash-rules.js'
import {teams,cardArt,guest,oval} from './splash-ink.js'
import {makeView} from './splash-art.js'
import {makeSound} from './splash-audio.js'

const el=id=>document.getElementById(id)
const glyph={
 moon:'<path d="M19 17A9 9 0 0 1 8 4a9 9 0 1 0 11 13" fill="currentColor"/><path d="M16 1q1 6 6 7q-5 1-6 7q-1-6-6-7q5-1 6-7" fill="currentColor"/>',
 sound:'<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="M16 8q4 4 0 8M18.8 5q7 7 0 14"/>',
 mute:'<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/><path d="M16 10l5 5m0-5-5 5"/>',
 pause:'<path d="M8 5v14m8-14v14" stroke-width="4"/>',
 drop:'<path d="M12 2C10 6 4 11 4 15a8 8 0 0 0 16 0C20 11 14 6 12 2Z" fill="#1286af"/><path d="M8 14q-1 3 2 4" stroke="#fff"/>',
 group:'<circle cx="9" cy="7" r="3.5"/><path d="M2 20v-1a7 6 0 0 1 14 0v1M19 7v7m-3-3.5h6"/>',
 swap:'<path d="M3 8h17l-5-5M21 16H4l5 5"/>',
 go:'<path d="M3 12h17m-7-7 7 7-7 7" stroke-width="3"/>',
 splash:'<path d="M22 15Q1 13 4 6Q8 0 22 15" fill="#80f1ff" stroke="#fff7c6" stroke-width="1"/><path d="M22 17Q4 15 7 21Q10 24 22 17M20 11Q13 4 17 2Q21 0 20 11" fill="#33bfea" stroke="#a2fffa" stroke-width=".8"/>'
}
const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round">'+glyph[name]+'</svg>'
for(const n of document.querySelectorAll('[data-icon]'))n.innerHTML=icon(n.dataset.icon)
const sound=makeSound(),view=makeView(el('pond'),el('action'))
let phase='lobby',kit=0,ally=0,arena=0,game=null,crew=[],pad=false
let keys=new Set(),held=new Set(),stick=null,stickVector={x:0,y:0},route=[],mark=-1
let lastTime=0,timeBank=0,playing=false,voiceUntil=0,lastLine=-4,tipTime=-1
let freeSelection=null,itemUse=-1
let refill=false,seeking=-1,filledUntil=0
let lastInvite='',blockedUntil=0,shieldUntil=0,tapMark=-1,call=-1,pointTime=0
const tints=['#a7eee1','#d3c8ff','#ffd1a9','#acd9ff']
const smallCast=()=>innerWidth<=560&&innerHeight>=innerWidth
const cards=kits.map((k,i)=>{
 const node=document.createElement('button')
 node.className='card';node.dataset.kit=i;node.type='button'
 node.style.setProperty('--tint',tints[i])
 node.innerHTML='<canvas width="360" height="188"></canvas><strong>'+k.name+'</strong><small>'+k.bonus+'</small>'
 cardArt(node.querySelector('canvas').getContext('2d'),i)
 node.onclick=()=>{kit=i;sound.play('pick');prepare()}
 el('cards').append(node)
 return node
})
const badges=guests.map((a,i)=>{
 const btn=document.createElement('button')
 btn.dataset.npc=i;btn.type='button';btn.className='npc'
 btn.innerHTML='<span class="optionTag"></span><canvas width="350" height="300"></canvas><span class="nameplate">'+a.name+'<span class="kit"></span></span>'
 btn.onclick=()=>{
  if(!i||ally===i)return
  if(!ally&&i===1)return
  ally=i;prepare();sound.play('join');say(guests[i].name+'　'+['','我从远处帮你！','我从另一边绕过去！','我来掩护你！'][i],1.65)
 }
 el('cast').append(btn)
 return btn
})
function setSound(){
 el('sound').innerHTML=icon(sound.on?'sound':'mute')
 el('sound').setAttribute('aria-label',sound.on?'关闭音效':'开启音效')
 el('sound').title=el('sound').getAttribute('aria-label')
}
el('sound').onclick=()=>{sound.toggle();setSound()}
function say(text,seconds){
 voiceUntil=performance.now()+seconds*1000
 if(phase==='lobby'){
  lastInvite=text;el('tip').textContent=text
  return
 }
 el('saying').textContent=text;el('saying').hidden=false
}
function prepare(){
 const current=venues[arena]
 el('where').textContent=current.name
 el('venue').title='换到'+venues[(arena+1)%venues.length].name
 el('venue').setAttribute('aria-label','当前场地'+current.name+'，'+el('venue').title)
 el('pond').setAttribute('aria-label',current.name+'，'+current.hint)
 crew=lineUp(kit,ally)
 const opponents=crew.filter(a=>a.team===1)
 const compact=smallCast()
 const slots=compact?[30,70,14,86]:[34,66,11,89]
 for(const a of crew){
  const {id,team}=a,node=badges[id],waiting=team===null
  const seat=!id?0:id===ally?2:waiting?id:id===opponents[0].id?1:3
  node.style.left=slots[seat]+'%'
  node.dataset.team=waiting?'off':team
  node.classList.toggle('side',seat>1)
  node.disabled=!id||!ally&&id===1||ally===id
  node.querySelector('.optionTag').textContent=waiting?'＋ 邀请':!id?'我方':team===0?'队友':'对手'
  node.querySelector('.kit').textContent=waiting?'附近':kits[a.kit].tag
  node.setAttribute('aria-label',(waiting?'邀请':ally&&team?'选为队友 ':'')+guests[id].name+(waiting?'':' · '+kits[a.kit].name))
 }
 cards.forEach((b,i)=>b.setAttribute('aria-pressed',i===kit))
 el('join').innerHTML=ally?icon('swap')+'回到单挑':icon('group')+'叫上附近两位　2 对 2'
 el('tip').textContent=ally?'点对手可以换队友':''
 lastInvite=''
 el('rule').textContent=(ally?'组队先拿 ':'先拿 ')+targetScore(ally)+' 分就赢　·　打中一次得 1 分'
 el('go').innerHTML='<span>开打'+icon('go')+'</span><small>'+(ally?'2 对 2':'1 对 1')+'</small>'
 const how=pad?'<span>左手移动</span><span>右手按住喷水</span>':'<span><b>WASD</b> 或点地面移动</span><span>按住 <b>空格</b> 自动瞄准喷水</span>'
 el('learn').innerHTML=how+(pad?'<span>靠近水滴点取水</span>':'<span>走到水滴旁按 <b>R</b> 取水</span>')
}
el('venue').onclick=()=>{
 arena=(arena+1)%venues.length
 resize();sound.play('pick');say(venues[arena].hint,1.95)
}
el('join').onclick=()=>{
 ally=ally?0:2;prepare();sound.play(ally?'join':'pick')
 say(ally?'小满　我和你一队！':'铃音　我们俩来一场吧！',1.6)
}
function drawCrew(t){
 for(const a of crew){
  const node=badges[a.id],c=node.querySelector('canvas').getContext('2d')
  const tone=teams[a.team]||{lit:'#ffddaa',mid:'#eba878'}
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,350,300)
  c.translate(166,256);c.scale(2.42,2.42)
  oval(c,3,1,50,12,'#11192e82')
  oval(c,3,-1,46,11,tone.mid+'69',tone.lit,1.8)
  guest(c,{...a,look:parseFloat(node.style.left)>50?Math.PI:0,smile:a.team===null?1:0},1,t,true)
 }
}
function resize(){
 pad=matchMedia('(pointer:coarse),(hover:none)').matches||innerWidth<=820||innerHeight>=innerWidth
 view.resize(phase==='lobby'||phase==='story',pad,arena,game?.quest)
 if(phase==='story'){view.paint(null);return}
 if(phase==='lobby'){prepare();drawCrew(performance.now()/1000)}
 else if(game){
  if(phase==='play'){waterPanel();if(game.quest)story.hud(game,pad)}
  view.paint(game,game.tick*actionDt,mark,route)
 }
}
function release(){
 itemUse=-1;refill=false;seeking=-1;tap=0;tapMark=-1;call=-1;keys.clear();held.clear();stick=null;stickVector={x:0,y:0};mark=-1;route=[]
 el('stick').firstElementChild.style.transform=''
 el('squirt').dataset.held='false'
}
function screen(what){
 phase=what
 document.body.dataset.phase=what
 const tour=!!game?.quest
 document.body.dataset.story=tour
 el('story').hidden=what!=='story'
 el('journey').hidden=what!=='lobby'
 el('mission').hidden=!tour
 el('gearDock').hidden=!tour||!game.quest.slots.length
 el('venue').hidden=what==='story'||tour
 el('packNow').hidden=el('nextStage').hidden=true
 el('venue').disabled=what!=='lobby'
 if(what!=='lobby'){
  el('venue').title=''
  el('venue').setAttribute('aria-label',boards[arena].name)
 }
 el('setup').hidden=what!=='lobby'
 el('score').hidden=what==='lobby'||what==='story'||tour
 el('controls').hidden=what!=='play'
 el('pause').hidden=what!=='play'
 el('modal').hidden=what!=='pause'&&what!=='finish'
 el('saying').hidden=true
 release();timeBank=0
}
function score(){
 if(game.quest){story.hud(game,pad);return}
 el('blue').textContent=game.goals[0];el('red').textContent=game.goals[1]
 el('goal').textContent='先到 '+game.goal+' 分'
 el('teamA').textContent=ally?'蓝队':'你'
 el('teamB').textContent=ally?'红队':guests[1].name
}
function start(index=-1,options={}){
 if(index>=0){
  game=chapterStart(index,options)
  arena=game.arena;kit=options.kit;ally=options.ally
  story.dock(game)
  el('pond').setAttribute('aria-label',boards[arena].name+'，'+boards[arena].hint)
 }else game=match(kit,ally,Math.floor(Math.random()*0xffffffff),arena)
 playing=false;lastLine=-4;tipTime=-1;blockedUntil=shieldUntil=pointTime=filledUntil=0
 view.clear();screen('play');score();resize();waterPanel()
 sound.play('ready')
 el('status').textContent=pad?'推摇杆或喷水开始':'按住空格喷水 · WASD 移动'
 if(game.quest){
  el('status').textContent=objective(game).help
  say(boards[arena].name+'　·　红队拿到 '+game.goal+' 分就输了',2.7)
 }else say(ally?guests[ally].name+'　点对手，咱们一起打！':'铃音　准备好了就喷水吧！',2.1)
 el('go').blur()
}
function campaign(index){
 if(!freeSelection)freeSelection={kit,ally,arena}
 game=null;playing=false
 screen('story')
 story.open(index)
}
function lobby(){
 if(freeSelection){
  kit=freeSelection.kit;ally=freeSelection.ally;arena=freeSelection.arena
  freeSelection=null
 }
 game=null;playing=false
 screen('lobby');resize();view.paint(null);sound.play('pick')
}
function summary(done){
 const [a,b]=game.goals,won=game.winner===0
 screen(done?'finish':'pause')
 if(game.quest){story.summary(game,done,pad);return}
 el('again').classList.add('primary')
 el('again').textContent='再来一局'
 el('change').textContent='回到准备页'
 delete el('points').dataset.medal
 el('kicker').textContent=venues[arena].name+' · '+(ally?'2 对 2':'1 对 1')+' · '+kits[kit].name
 el('result').textContent=done?(a>b?(ally?'蓝队赢啦！':'你赢啦！'):(ally?'红队赢啦！':'铃音赢啦！')):'歇一会儿'
 el('points').innerHTML='<span>'+a+'</span>　∶　<span>'+b+'</span>'
 el('stats').innerHTML=done?['我方','对方'].map((_,i)=>'<div>'+game.players.filter(p=>p.team===i).map(p=>guests[p.id].name+' '+p.score).join('　')+'</div>').join(''):''
 const reply=won?(ally?guests[ally].name+'　这次配合得好！':'铃音　哎呀，连我的发带都湿透了！'):(ally?guests[ally].name+'　再来一次，我们换条路！':'铃音　我瞄准的时候，试试往旁边一闪！')
 const together=game.teamwork?'配合命中 '+game.teamwork+' 次 · ':''
 el('remark').textContent=done?together+reply:(pad?'左手移动，右手按住喷水。':'WASD 或点地面走位，按住空格自动瞄准。')+'\n红线亮起时横移，躲到掩体后面。\n点水滴靠近，停下后'+(pad?'点取水。':'按 R 取水。')+(ally?'\n点对手'+(pad?'':'或按 E')+'，叫队友一起打。':'')
 el('again').hidden=!done;el('resume').hidden=done
 el(done?'again':'resume').focus({preventScroll:true})
}
function pause(){
 if(phase!=='play')return
 const me=game.players[0]
 stopFilling(me);me.pressed=false
 summary(false)
}
function resume(){
 if(phase!=='pause')return
 screen('play');waterPanel();playing=false
 if(game.quest)story.hud(game,pad)
 el('status').textContent=pad?'推摇杆或喷水继续':'移动或喷水继续'
}
const story=storyPanel({
 start,back:lobby,sound,move:moveToGoal,use:useItem,
 pick(index){arena=venues.length+index;resize()}
})
el('journey').onclick=()=>{sound.play('join');campaign()}
el('go').onclick=()=>start()
el('again').onclick=()=>game?.quest?story.launch():start()
el('change').onclick=()=>game?.quest?campaign(story.selected):lobby()
el('pause').onclick=pause
el('resume').onclick=resume

function startInput(){
 if(phase!=='play')return
 if(!playing){playing=true;el('saying').hidden=true;lastTime=performance.now()}
}
// A second finger generates pointer events but no compatibility click.
// Keep the first pointer captured by the stick or trigger. Route the other
// finger to the same button action as mouse and keyboard activation.
document.addEventListener('pointerdown',e=>{
 if(phase!=='play'||e.pointerType!=='touch'||e.isPrimary)return
 const button=e.target.closest('#gearDock button,#mission,#pause,#refill')
 if(!button||button.disabled)return
 e.preventDefault()
 button.click()
})
const motions=new Set(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'])
// A route never stores a refill command. Even if the water key is held
// from far away, the player makes a fresh request after reaching the lip.
function goToWater(id=game?.quest?.required??-1){
 if(phase!=='play')return
 const a=game.players[0],trip=waterRoute(a,id,game.players)
 if(trip.id<0||!trip.path.length)return
 startInput()
 route=trip.path;seeking=trip.id;refill=false
}
function useItem(slot){
 if(phase!=='play'||!game?.quest?.slots[slot])return
 startInput();itemUse=slot
}
function moveToGoal(){
 if(phase!=='play'||!game?.quest)return
 if(game.quest.tide&&game.quest.task==='duo'&&!game.teamwork){
  startInput();call=sight(game,game.players[0],mark).b.id
  return
 }
 if(waterTask(game)){
  const here=nearWater(game.players[0])
  if(here<0||!wantsWater(game,here))goToWater()
  else say(pad?'到了，点取水':'到了，按 R 取水',1)
  return
 }
 const {point}=objective(game)
 if(!point)return
 seeking=-1
 route=routeTo(game.players[0],{...point});startInput()
}
function takeWater(){
 if(phase!=='play')return
 const a=game.players[0]
 if(a.filling!==-1)return
 if(a.water===kits[kit].tank){if(waterTask(game))say('水箱已满，先喷一发',1);return}
 if(nearWater(a)<0){
  say('先点水滴走到水边',1.25)
  return
 }
 if([...keys].some(k=>motions.has(k))||stickVector.x||stickVector.y){
  say('停下脚步就能取水',1.1);return
 }
 startInput()
 // Clicking refill explicitly ends the previous burst.
 keys.delete('Space');held.clear();tap=0;mark=tapMark=-1
 route=[];seeking=-1;refill=true
}
el('refill').onclick=()=>{
 if(el('refill').dataset.mode==='go')goToWater()
 else takeWater()
 el('refill').blur()
}
function waterPanel(){
 const a=game.players[0],k=kits[a.kit],here=nearWater(a)
 const meter=el('water'),button=el('refill'),gun=el('squirt')
 const low=a.water<=Math.ceil(k.tank*.25)||waterTask(game)
 const label=a.water+'/'+k.tank
 if(meter.textContent!==label){
  meter.textContent=label
  meter.style.setProperty('--water',100*a.water/k.tank+'%')
  meter.dataset.low=low
  gun.dataset.empty=!a.water
  gun.querySelector('span').textContent=a.water?'按住喷水':'没水了'
  gun.setAttribute('aria-label','余水 '+label+(a.water?'，按住喷水':'，去水边取水'))
 }
 const mode=a.filling!==-1?'drawing':here>=0&&wantsWater(game,here)&&a.water<k.tank?'fill':low&&(here<0||!wantsWater(game,here))?'go':''
 const text=mode==='drawing'?'取水中':mode==='fill'?(pad?'点此取水':'R 取水'):seeking>=0?'去水边':game.quest?.required>=0?(game.quest.required===2?'去金池':'去金桶'):'找水源'
 if(button.dataset.mode!==mode){
  button.dataset.mode=mode;button.hidden=!mode
  button.disabled=mode==='drawing'
 }
 if(button.textContent!==text)button.textContent=text
 if(mode==='drawing')button.style.setProperty('--filled',100*a.fill/fillTicks+'%')
 return mode
}
function shooting(){return keys.has('Space')||held.size!==0}
addEventListener('pointerdown',()=>sound.activate(),{capture:true})
addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||el('pouch').open)return
 if(!e.repeat)sound.activate()
 const k=e.code
 if(k==='Space'&&e.repeat){e.preventDefault();return}
 if(k==='Escape'&&!e.repeat){
  if(phase==='pause')resume();else pause()
  return
 }
 if(phase!=='play')return
 if(game.quest&&['KeyQ','KeyF','KeyT'].includes(k)){
  e.preventDefault()
  if(!e.repeat){
   if(k==='KeyT')moveToGoal()
   else useItem(k==='KeyQ'?0:1)
  }
  return
 }
 if(k==='KeyR'){
  e.preventDefault()
  if(!e.repeat)takeWater()
  return
 }
 if(k==='KeyE'&&ally&&!e.repeat){
  e.preventDefault();startInput()
  call=sight(game,game.players[0],mark).b.id
  return
 }
 if(k!=='Space'&&!motions.has(k))return
 e.preventDefault()
 if(e.repeat)return
 startInput();keys.add(k)
 if(k==='Space'){tap=1;tapMark=mark}
 if(motions.has(k)){route=[];seeking=-1}
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('blur',pause)
addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
addEventListener('resize',resize)
const board=el('action'),handle=el('stick'),squirt=el('squirt')
function joystick(e){
 const b=handle.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2
 const d=Math.hypot(x,y),max=b.width*.35,scale=1/Math.max(max,d)
 stickVector=d<5?{x:0,y:0}:{x:x*scale,y:y*scale}
 const dx=stickVector.x*max,dy=stickVector.y*max
 handle.firstElementChild.style.transform='translate('+dx+'px,'+dy+'px)'
 if(d>=5){route=[];seeking=-1;startInput()}
}
handle.onpointerdown=e=>{
 if(stick!=null)return
 e.preventDefault();stick=e.pointerId;handle.setPointerCapture(stick);joystick(e)
}
handle.onpointermove=e=>{if(stick===e.pointerId)joystick(e)}
let tap=0
function beginJet(e){
 e.currentTarget.setPointerCapture(e.pointerId)
 startInput();held.add(e.pointerId)
 // A quick tap must survive even when down/up occur between simulation ticks.
 tap=1;tapMark=mark
}
squirt.onpointerdown=e=>{
 if(e.button!==0)return
 e.preventDefault();beginJet(e)
}
board.onpointerdown=e=>{
 if(phase!=='play'||e.button!==0)return
 e.preventDefault()
 const source=view.waterAt(game,e.clientX,e.clientY)
 const id=view.target(game,e.clientX,e.clientY)
 if(id>=0&&(source<0||game.players[0].water)){
  mark=id;if(ally)call=id;beginJet(e);return
 }
 if(source>=0){
  if(nearWater(game.players[0])===source)takeWater()
  else goToWater(source)
  return
 }
 seeking=-1
 const p=view.world(e.clientX,e.clientY)
 if(p.x<0||p.x>field.w||p.y<0||p.y>field.h)return
 route=routeTo(game.players[0],p);startInput()
}
function finishPointer(e){
 if(stick===e.pointerId){
  stick=null;stickVector={x:0,y:0};handle.firstElementChild.style.transform=''
 }
 held.delete(e.pointerId)
 if(!held.size||e.target===board)mark=-1
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])addEventListener(event,finishPointer)
function playerCommand(){
 const down=(a,b)=>keys.has(a)||keys.has(b)?1:0
 const x=down('KeyD','ArrowRight')-down('KeyA','ArrowLeft')+stickVector.x
 const y=down('KeyS','ArrowDown')-down('KeyW','ArrowUp')+stickVector.y
 if(seeking>=0){
  const a=game.players[0]
  if(nearWater(a)===seeking){route=[];seeking=-1}
  else if(!route.length||game.tick%48===0)route=waterRoute(a,seeking,game.players).path
 }
 const walk=x||y?view.vector(x,y):follow(game.players[0],route)
 const fire=shooting()||tap>0,focus=tap?tapMark:mark
 const signal=call,request=refill,use=itemUse
 itemUse=-1
 call=-1;tap=0;tapMark=-1;refill=false
 return {...walk,fire,mark:focus,call:signal,refill:request,use}
}
function feedback(){
 if(game.events.length)view.emit(game.events,game.tick)
 for(const e of game.events){
  if(e.text){
   say(e.text,e.type==='step'?1.65:1.17)
   lastLine=game.tick/60
   sound.play(e.type==='step'?'join':'pick')
   continue
  }
  if(e.type==='draw'||e.type==='refill'){
   if(e.by===0){
    sound.play(e.type)
    if(e.type==='refill'){
     filledUntil=game.tick+48
     if(!wantsWater(game,e.source))say('水已装满 · 任务还要去金色水滴处',1.5)
    }
   }
   continue
  }
  if(e.type==='call'){
   const you=guests[e.friend].name,rival=guests[e.on].name
   lastLine=game.tick/60
   const respond=['','我来瞄准','我去绕到侧面打','我来拦住'][e.friend]+rival+'！'
   say(you+'　'+(game.players[e.friend].water?respond:'我先取水，马上来！'),1.45)
   sound.play('join');continue
  }
  if(e.type==='block'&&e.team===1)blockedUntil=game.tick+32
  if(e.type==='bounce'&&e.by===0)shieldUntil=game.tick+28
  if(e.type!=='fall')sound.play(e.type,e.team)
  if(e.type==='hit'){
   score()
   if(e.together){
    lastLine=game.tick/60
    say(guests[e.by].name+'　打中了，配合得好！',1.26)
   }
   if(!game.quest&&game.tick/60-lastLine>5.5&&game.winner===null){
    let text=''
    if(e.by===0)text=guests[e.on].name+'　'+['','哎呀，打到了！','我得找个地方躲躲！','差一点就躲开了！'][e.on]
    else if(e.on===0)text=guests[e.by].name+'　'+['','这次轮到我了！','嘿，水花开啦！','看见你啦！'][e.by]
    else if(e.by===ally)text=guests[e.by].name+'　拿下一分！'
    if(text){say(text,1.2);lastLine=game.tick/60}
   }
  }
 }
}
function prompt(){
 const a=game.players[0],t=sight(game,a,mark)
 const warning=game.players.some(b=>b.team===1&&b.lock?.on===0&&!traceWater(b,b.lock).blocked)
 const mode=waterPanel()
 const task=game.quest&&story.hud(game,pad)
 let msg
 // An empty tank never prevents a call. Keep the missing objective visible.
 if(task?.awaitingAssist)msg=task.help
 else if(task&&mode==='drawing')msg='取水中，移动可取消'
 else if(task&&waterTask(game)&&a.water===kits[a.kit].tank&&nearWater(a)>=0&&wantsWater(game,nearWater(a)))msg='水箱已满，先喷一发'
 else if(task&&mode==='fill'&&(!a.water||waterTask(game)))msg=pad?'点取水装满':'停下按 R 取水'
 else if(task&&!a.water)msg=game.quest.required>=0?'点金色水滴靠近':'没水了，点水滴靠近'
 else if(task&&game.quest.effects.parasol)msg='撑伞挡水中，暂时不能喷'
 else if(task&&game.quest.steal>30&&game.quest.stalled)msg='红队正在抢分，快回金圈'
 else if(task&&game.quest.task==='cover')msg=task.help
 else if(task&&['shoot','volley','duo'].includes(game.quest.task)&&!t.clear)msg='掩体挡住了，绕到侧面'
 else if(task&&['shoot','volley','duo'].includes(game.quest.task)&&!t.near)msg='靠近对手再喷水'
 else if(task)msg=task.help
 else if(warning)msg='红线来了，往旁边躲！'
 else if(mode==='drawing')msg='移动可取消'
 else if(mode==='fill'&&!a.water)msg='到水边了'
 else if(mode==='go'&&seeking>=0)msg='靠近后再取水'
 else if(mode==='go'&&!a.water)msg='没水了，点水滴靠近'
 else if(mode==='go')msg='水快用完了'
 else if(game.tick<filledUntil)msg='装满了，继续喷水！'
 else if(game.tick<blockedUntil&&!t.clear)msg='掩体挡住了，换个角度！'
 else if(!t.clear)msg=shooting()||game.signal?'水被挡住了，绕到侧面':'掩体挡住了水柱'
 else if(!t.near)msg='离得有点远，再靠近些'
 else if(shooting()&&game.tick<shieldUntil&&t.b.hurt>0)msg='泡泡保护中，先走位'
 else if(game.signal&&!shooting())msg=pad?'按住喷水，夹击对手':'按住空格，夹击对手'
 else if(!shooting())msg=pad?'按住右边喷水':'按住空格喷水'
 else if(ally&&!game.signal&&game.tick<570)msg=pad?'点对手一起打':'点对手或按 E 叫队友夹击'
 else msg=pad?'边跑边喷':'按住空格 · WASD 走位'
 if(el('status').textContent!==msg)el('status').textContent=msg
 const heldNow=shooting()?'true':'false'
 if(el('squirt').dataset.held!==heldNow)el('squirt').dataset.held=heldNow
}
function frame(time){
 const dt=Math.min(.1,Math.max(0,(time-lastTime)/1000));lastTime=time
 if(!el('saying').hidden&&time>voiceUntil)el('saying').hidden=true
 if(lastInvite&&time>voiceUntil){
  lastInvite=''
  el('tip').textContent=ally?'点对手可以换队友':''
 }
 if(phase==='lobby'){
  if(time>tipTime){drawCrew(time/1000);tipTime=time+34}
 }else if(phase==='play'){
  if(playing){
   timeBank+=dt
   while(timeBank>=actionDt&&game.winner===null){
    advance(game,[playerCommand()]);feedback();timeBank-=actionDt
   }
   prompt()
  }
  view.paint(game,game.tick*actionDt,mark,route)
  if(game.winner!==null){
   // Freeze scoring on the winning tick while the last splash and +1 settle.
   pointTime=time
   if(game.quest)story.report(game)
   screen('point')
  }
 }else if(phase==='point'){
  const tail=(time-pointTime)/1000
  view.paint(game,game.tick*actionDt+tail,-1,[])
  if(tail>=.62||matchMedia('(prefers-reduced-motion:reduce)').matches)summary(true)
 }
 requestAnimationFrame(frame)
}
setSound()
const query=new URLSearchParams(location.search)
if(query.get('mode')==='chapter'||query.has('chapter')){
 const n=Number(query.get('chapter'))
 campaign(Number.isInteger(n)&&n>0?n-1:undefined)
}else resize()
document.body.dataset.ready='1'
requestAnimationFrame(frame)
