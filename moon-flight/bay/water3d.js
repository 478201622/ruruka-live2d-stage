import {scene} from './water3d-scene.js'
import {dt,kits,nearby,focus,step,walk,heading,wrap,switchFocus,pauseMatch,dist} from './water3d-rules.js'
import {clamp} from './water3d-guns.js'
import {waterfront} from './water3d-bridge.js'
import {$,equipment,touch,labels} from './water3d-ui.js'
import {sound,unlock,mute} from './water3d-sound.js'

import {localJournal} from './water3d-save.js'
import {nextStage,byId} from './water3d-stages.js'
const save=localJournal()
let route=false,tool=false
let view,session,world,menu,game,hud,mode='loading',pausedFrom
let budget=0,previous=0,angle=0,look=0,finish=0,notice=0
let stick=null,fire=null,drag=null,stickX=0,stickY=0,dash=false,draw=false
let guide=null,water=null,freeLook=0
const keys=new Set(),splashes=[]
// A held spray can end the match under a finger. The synthetic click on
// release must not activate a different control that appeared underneath it.
let pressedDialog=null
$('overlay').addEventListener('pointerdown',e=>{pressedDialog=e.target.closest('button')},true)
$('overlay').addEventListener('pointercancel',()=>{pressedDialog=null},true)
$('overlay').addEventListener('click',e=>{
 const button=e.target.closest('button'),allow=e.detail===0||button===pressedDialog
 pressedDialog=null
 if(button&&!allow){e.preventDefault();e.stopImmediatePropagation()}
},true)
const active=()=>mode==='battle'||mode==='ready'
const moving=()=>active()||mode==='roam'
function reset(){
 keys.clear();dash=draw=route=tool=false;fire=stick=drag=null;stickX=stickY=0
 $('stick').firstElementChild.style.transform=''
}
function change(next){
 pressedDialog=null
 reset()
 budget=0;previous=0;mode=next;document.body.dataset.mode=next
 $('loading').hidden=true
 $('overlay').hidden=mode!=='pause'&&mode!=='end'
 $('play').hidden=!active()
 $('walk').hidden=mode!=='roam'
 $('motion').hidden=!moving()
 $('lobby').hidden=mode!=='lobby'
 $('guide').hidden=mode!=='ready'
 $('sound').hidden=!$('overlay').hidden
 $('controls').textContent=mode==='roam'?'WASD 移动　·　拖动画面转向　·　F 邀请':'WASD 移动　·　空格 喷水　·　R 取水　·　Shift 冲刺　·　Esc 暂停'
 if(document.activeElement instanceof HTMLButtonElement)document.activeElement.blur()
}
function invite(id){
 if(mode!=='roam')return
 const friends=nearby(world)
 const a=id?friends.find(b=>b.id===id):friends[0]
 if(!a)return
 menu.open(a.id)
 change('lobby');sound('join')
}
function start(plan,replay=false){
 if(plan?.stage&&!save.select(plan.stage))return
 game=replay?session.replay():session.start(plan,{angle,look})
 if(game.trial)angle=world.players[0].yaw
 menu.close();notice=finish=freeLook=look=0;water=guide=null
 splashes.length=0
 hud=labels(view,game)
 change('ready')
 sound('start')
}
function showNotice(text,good=true){
 notice=game.tick+64
 $('notice').textContent=text
 $('notice').style.color=good?'#b5fff7':'#ffb1b9'
}
function modal(end){
 if(!end){
  pausedFrom=mode;pauseMatch(game)
 }else {session.finish();save.finish(game)}
 change(end?'end':'pause')
 const win=game.winner===0
 $('heading').textContent=end?(win?'我方获胜！':'对方获胜'):'水战暂停'
 $('finalScore').innerHTML='<b class="blue">'+game.score[0]+'</b> · <b class="pink">'+game.score[1]+'</b>'
 $('summary').replaceChildren()
 for(const a of [...game.players].sort((a,b)=>a.team-b.team)){
  const row=document.createElement('p')
  row.className=a.team?'pink':'blue'
  for(const [i,label] of [(a.team?'红':'蓝')+'　'+a.name,kits[a.kit].name,a.points+' 次命中'].entries()){
   const el=document.createElement(i===1?'span':'b')
   el.textContent=label;row.append(el)
  }
  $('summary').append(row)
 }
 const tr=game.trial,after=tr&&nextStage(tr.id)
 $('chapters').hidden=!tr
 $('result').hidden=!tr
 $('next').hidden=!(end&&win&&after)
 $('again').textContent=end?(tr?'重试本关':'原地再战'):'继续水战'
 $('again').classList.toggle('go',$('next').hidden)
 if(tr){
  const goals=tr.points
  $('heading').textContent=tr.level.title+' · '+(!end?'暂停':win?'通过':'失守')
  $('finalScore').textContent=end&&win?'★'.repeat(tr.stars)+'☆'.repeat(3-tr.stars):goals?goals.join(' ∶ '):'对方 '+game.score[1]+' / '+game.goal
  $('result').textContent=end&&win?(after?'已解锁 '+byId(after).title:'五关全部通过')+(!save.durable?' · 进度仅本次有效':''):tr.level.tip
  if(after)$('next').textContent='下一关 · '+byId(after).title
 }
 if(end)sound(win?'win':'lose')
}
function resume(){
 if(mode==='end')start(null,true)
 else if(mode==='pause'){game.paused=false;change(pausedFrom)}
}
function back(){
 if(game){
  const snapshot=session.restore()
  angle=snapshot.camera.angle;look=snapshot.camera.look
 }
 game=water=guide=null;menu.close();splashes.length=0
 change('roam')
}
$('next').onclick=()=>{
 if(mode!=='end'||!game.trial||game.winner!==0)return
 const id=nextStage(game.trial.id)
 if(!id||!save.open(id))return
 menu.select(id)
 start({...menu.selection})
}
$('chapters').onclick=()=>{
 const id=game.rival
 back();invite(id);menu.chapters()
}
$('route').onclick=()=>{route=true}
$('power').onclick=()=>{tool=true}
$('leave').onclick=back
$('pause').onclick=()=>modal(false)
$('again').onclick=resume
$('back').onclick=back
$('sound').onclick=()=>{const on=mute();$('sound').setAttribute('aria-pressed',on);if(on)sound('tap')}
$('change').onclick=()=>{switchFocus(game);freeLook=0;sound('tap')}
$('dash').onpointerdown=e=>{e.preventDefault();dash=true}
$('draw').onclick=()=>{draw=true}
function hide(){
 reset()
 if(mode==='battle')modal(false)
}
addEventListener('blur',hide)
document.addEventListener('visibilitychange',()=>{if(document.hidden)hide()})
addEventListener('pointerdown',unlock,{capture:true})
const handled=['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','KeyQ','KeyF','KeyR','KeyG','KeyE','ShiftLeft','ShiftRight']
addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return
 if(!e.repeat)unlock()
 if(e.code==='Escape'&&!e.repeat){
  if(active())modal(false)
  else if(mode==='pause')resume()
  else if(mode==='lobby')$('picker').hidden?back():menu.done()
  return
 }
 if(!moving()||!handled.includes(e.code))return
 e.preventDefault()
 if(!e.repeat){
  if(e.code==='KeyF'&&mode==='roam'){invite();return}
  if(e.code==='KeyQ'&&game?.ally){switchFocus(game);freeLook=0;sound('tap')}
  if(e.code.startsWith('Shift'))dash=true
  if(e.code==='KeyR'&&game)draw=true
  if(e.code==='KeyE'&&game)tool=true
  if(e.code==='KeyG'&&game)route=true
  keys.add(e.code)
 }
})
addEventListener('keyup',e=>keys.delete(e.code))
function aimStick(e){
 const {left,top,width,height}=$('stick').getBoundingClientRect()
 const x=e.clientX-left-width/2,y=e.clientY-top-height/2
 const r=Math.max(width*.32,Math.hypot(x,y))
 stickX=x/r;stickY=-y/r
 $('stick').firstElementChild.style.transform='translate('+stickX*width*.26+'px,'+(-stickY*width*.26)+'px)'
}
$('stick').onpointerdown=e=>{
 e.preventDefault()
 stick=e.pointerId;$('stick').setPointerCapture(stick);aimStick(e)
}
$('stick').onpointermove=e=>{if(e.pointerId===stick)aimStick(e)}
addEventListener('contextmenu',e=>{if(moving())e.preventDefault()})
addEventListener('pointerdown',e=>{
 if(!moving()||e.target.closest('#stick'))return
 const button=e.target.closest('button')
 if(button&&button.id!=='spray')return
 if(active()&&(button||e.pointerType==='mouse'&&e.button===0)){
  e.preventDefault();fire=e.pointerId;$('play').setPointerCapture(fire);freeLook=0
 }else{
  drag={id:e.pointerId,x:e.clientX,y:e.clientY}
  e.target.setPointerCapture(drag.id)
 }
})
addEventListener('pointermove',e=>{
 if(drag?.id!==e.pointerId)return
 angle+=(e.clientX-drag.x)*4.4/innerWidth
 look=clamp(look+(e.clientY-drag.y)*3/innerHeight,-.76,1.1)
 freeLook=1.9
 drag.x=e.clientX;drag.y=e.clientY
})
for(const name of ['pointerup','pointercancel','lostpointercapture'])addEventListener(name,e=>{
 if(e.pointerId===fire)fire=null
 if(e.pointerId===drag?.id)drag=null
 if(e.pointerId===stick){
  stick=null;stickX=stickY=0;$('stick').firstElementChild.style.transform=''
 }
})
function controls(){
 const pressed=(...codes)=>Number(codes.some(k=>keys.has(k)))
 const x=stickX+pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft')
 const y=stickY+pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown')
 const c=Math.cos(angle),s=Math.sin(angle)
 return {x:x*c+y*s,y:y*c-x*s,fire:!!(keys.has('Space')||fire!==null),dash,refill:draw,route,tool}
}

function advance(){
 const input=controls()
 dash=draw=route=tool=false
 if(mode==='roam'){
  walk(world,input)
  for(const e of world.events)sound(e.type,e.id,e)
  return
 }
 if(mode==='ready'){
  if(!input.x&&!input.y&&!input.fire&&!input.dash&&!input.route&&!input.tool){game.time+=dt;return}
  mode='battle';document.body.dataset.mode=mode;$('guide').hidden=true
 }
 step(game,input)
 for(let i=splashes.length-1;i>=0;i--)if((splashes[i].age+=dt)>4.7)splashes.splice(i,1)
 const p=game.players[0]
 for(const e of game.events){
  const origin=e.x===undefined?game.players.find(a=>a.id===e.id):e
  const pan=origin&&origin!==p?Math.sin(heading(p,origin)-angle)*.76:0
  sound(e.type,e.type==='hit'?e.team:e.id,e,pan)
  if(e.type==='hit'||e.type==='splash')splashes.push({...e,age:0})
  if(e.type==='check'){showNotice(e.msg,!e.team);continue}
  if(!e.id&&(e.type==='hint'||e.type==='item'))showNotice(e.msg,e.type==='item')
  if(e.type==='blocked')showNotice('前方有人，横移绕开',false)
  if(e.type==='hit'){
   const name=game.players.find(a=>a.id===e.id).name
   const hurt=game.events.some(x=>x.type==='cancel'&&!x.id)?'被击中 · 取水中断':'被击中 · 泡泡保护'
   showNotice(e.team?(e.victim===0?hurt:'队友被击中'):name+'命中'+(game.trial?'':'  +1'),!e.team)
  }else if(!e.id&&e.type==='full')showNotice('已装满，继续喷水')
  else if(!e.id&&e.type==='cancel')showNotice('取水已中断',false)
 }
 const area=game.area
 water=p.water<kits[p.kit].tank?area.waterAt(p,game.time):null
 if((!input.fire&&p.water<=2||!p.water||input.refill)&&!water&&!p.fill){
  if(!guide||game.tick%9===0||dist(p,guide.route[0])<.11)guide=area.guide(p)
 }else if(water||p.fill||p.water>2)guide=null
 if(input.refill&&!p.fill&&!water)showNotice(p.water===kits[p.kit].tank?'水箱已满':'靠近石钵、水桶或河沿再取水')
 if(input.refill&&water&&!p.fill&&(input.x||input.y||input.fire))showNotice('停步并松开喷水后取水')
 freeLook=Math.max(0,freeLook-dt)
 if(!freeLook&&!drag){
  const aim=p.fill?.w||(!input.fire&&game.trail?.plan?.route[0])||(!p.water?water||guide?.route[0]:focus(game))
  if(aim&&dist(p,aim)>.045)angle+=clamp(wrap(heading(p,aim)-angle)*.105,-.079,.079)
  look*=.94
 }
 if(game.winner!==null)modal(true)
}
function render(now){
 const elapsed=Math.min(.12,(now-(previous||now))/1000)
 previous=now
 if(!document.hidden&&mode!=='pause'){
  if(moving()){
   budget+=elapsed
   while(budget>=dt&&moving()){budget-=dt;advance()}
  }else if(mode==='end'){finish+=elapsed;game.time+=elapsed}
  else world.time+=elapsed
  const s=game||world,p=s.players[0]
  view.render({state:s,angle,look,splashes,elapsed,finish,preview:mode==='lobby'})
  if(active()){
   $('notice').hidden=notice<=game.tick
   hud(angle,guide,water)
  }else if(mode==='roam')menu.place()
  $('dash').disabled=p.rest>0
  $('dash').textContent=p.rest?Math.ceil(p.rest*10)/10+' s':'冲刺'
  document.body.dataset.ready='1'
 }
 requestAnimationFrame(render)
}
function fail(e){
 console.error(e)
 document.body.dataset.error='1'
 $('loading').hidden=false
 $('loadmsg').textContent='载入失败，请刷新重试。'+e.message
}
document.querySelector('canvas').addEventListener('webglcontextlost',()=>fail(Error('WebGL 画面已中断。')))
scene(document.querySelector('canvas'),x=>{
 $('progress').firstElementChild.style.width=x*100+'%'
 $('loadmsg').textContent='正在点亮霞樱汀的花灯　'+Math.round(x*100)+'%'
}).then(v=>{
 view=v;session=waterfront(v.area);world=session.world
 menu=equipment(v,world,start,invite,save)
 change('roam');render(performance.now())
}).catch(fail)
