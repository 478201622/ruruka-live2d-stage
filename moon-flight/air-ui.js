import {clamp} from './sim.js'
import {cruise as cards} from './motion/cruise.js'
import {selectView} from './motion/scenery.js'
import {icon as I} from './foil.js'
import {flightCard} from './tarot.js'
import {moonSeal} from './tarot-art.js'
import {sign} from './satchel.js'
import {poseButtons,syncPoses,choosePose} from './motion/pose-bar.js'

const ids=Object.keys(cards)
const key=e=>e.key.length===1?e.key.toLowerCase():e.key
const moves=['w','s','d','a','e','q',' ','Control','Shift','ArrowUp','ArrowDown','ArrowRight','ArrowLeft']
const shortcuts={Escape:'stop',r:'home',b:'walk',p:'photo',g:'greet',m:'sound',f:'center',i:'bag',h:'guide',x:'side',l:'folio'}
const btn=(id,icon,label,hint=label,cls='nightBtn')=>'<button class="'+cls+'" data-air="'+id+'" title="'+hint+'" aria-label="'+hint+'">'+icon+'<span>'+label+'</span></button>'
export function airControls({stage,canvas,pilot,sound,sky,net,active,dispatch}){
 const hud=document.createElement('div')
 hud.id='airHud'
 hud.innerHTML=`
   <div class="airBar">
     <div class="airTitle"><i><img alt="" src="${moonSeal()}"><span class="needle"></span></i><div><strong id="airTitle">自由飞行</strong><small id="airPlace"></small></div></div>
     <nav id="airTools" aria-label="飞行工具">
        ${btn('posture',I('person',18),'动作','空中侧坐、表情、手势与试摆')}
       ${btn('bag',sign('bag'),'物品栏','物品栏 [I]')}
       ${btn('photo',I('camera',18),'摄影','定格摄影 [P]')}
       ${btn('sound',I('sound',18),'','声音 [M]')}
       ${btn('guide',I('help',18),'','飞行操作 [H]')}
     </nav>
   </div>
   <nav class="airJumps" aria-label="活动">
     ${btn('games',sign('games'),'互动游戏')}
     ${btn('challenge',I('map',18),'航线挑战','进入航线挑战，继续上次的规划')}
   </nav>
   <div id="airHint" role="status" hidden></div>
   <div id="airPoses" class="poseTray" hidden>${poseButtons(true)}</div>
   <div id="airStick"><i></i></div>
   <div id="airLift">
     <button data-climb="1" aria-label="上升">${I('plus',20)}上升</button>
     <button data-climb="-1" aria-label="下降">${I('minus',20)}下降</button>
   </div>
   <section id="airDeck" aria-label="自由飞行卡">
     <div class="airPrompt">${btn('folio','','飞行牌册','查看飞行牌与轨迹 [L]')}${btn('focus','','弦月选景','点此再点场景，自选弦月环飞的目标')}${btn('side','','弦月向右','切换弦月绕行方向 [X]')}</div>
     <div class="airCards">${ids.map((id,i)=>flightCard(id,i)).join('')}</div>
   </section>
   <div id="airNav"><span><b>W A S D</b> 移动　<b>Shift</b> 加速</span>
     <span class="airHeight"><b>空格</b> 上升　<b>Q</b> 下降</span><span>拖动转向　<b>1 – 6</b> 用卡</span></div>
   <div id="airActions">
     ${btn('home',I('reset',18),'回参道','返回表参道 [R]')}
     ${btn('stop',I('pause',17),'悬停','打断飞行卡，立即悬停 [Esc]')}
     ${btn('walk',I('walk',18),'落地漫步','就近落地漫步 [B]','goldBtn')}
   </div>
 `
 stage.append(hud)
 net?.mount(hud)
 let netTap=null
 const byId=id=>hud.querySelector('#'+id)
 const place=byId('airPlace'),hint=byId('airHint'),stick=byId('airStick')
 const titleText=byId('airTitle'),needle=hud.querySelector('.needle')
 const side=hud.querySelector('[data-air=side] span'),focus=hud.querySelector('[data-air=focus]')
 let picking=false,parked=false
 const hand=Array.from(hud.querySelectorAll('[data-fly]'))
 const music=hud.querySelector('[data-air=sound]')
 const land=hud.querySelector('[data-air=walk]'),labelB=land.querySelector('span')
 let surface=null,checkAt=0,under=null
 function previewLanding(adventure){
   // Probe at most eight times a second while crossing a roof. Always
   // recalculate the final approach on B, even if this hint is on screen.
   if(adventure||pilot.ascent||pilot.landing){
     surface=adventure?null:pilot.landing?.roof
     under=null
   }else if(!under||pilot.time>=checkAt||pilot.time<checkAt-1){
     const same=under===pilot.p
     surface=pilot.target(true,false)?.roof
     under=pilot.p
     checkAt=pilot.time+(same?.84:.125)
   }else if(checkAt-pilot.time>.125&&under!==pilot.p)checkAt=pilot.time+.125
   const text=surface?(surface.standOnly?'瓦顶驻足':'屋顶漫步'):'落地漫步'
   const tip=surface?(surface.standOnly?'落在瓦顶观景，再按 B 原地起飞':'落向'+surface.name+'，沿屋面小步走'):'就近降落，飞到屋顶上方可落顶'
   if(labelB.textContent!==text)labelB.textContent=text
   if(land.title!==tip){
     land.title=tip
     land.setAttribute('aria-label',tip+' [B]')
   }
 }
 let on=null,cardId='',until=0,lastHit=0,lever=null,look=null
 const keys=new Set(),climb=new Map()
 const poses=byId('airPoses')
 function say(msg,span=2.3){
   hint.textContent=msg;hint.hidden=!msg;until=pilot.time+span
 }
 function pick(on){
   picking=on;pilot.selecting=on
   hud.classList.toggle('selectView',on)
   focus.setAttribute('aria-pressed',String(on))
   if(on)say('点选建筑、演出或水面 · 拖动调整视角 · Esc 取消',3600)
   else say('')
 }
 function reset(){
   if(picking)pick(false)
   poses.hidden=true
   keys.clear();climb.clear();lever=look=netTap=null
   stick.firstElementChild.style.transform=''
 }
 const sideName=()=>{side.textContent=pilot.side>0?'弦月向右':'弦月向左'}
 function circle(subject){
   if(sky.rod?.active){say('等施法结束再环飞');return}
   if(!subject||!pilot.use('curl',pilot.side,subject)){
     pick(true)
     return
   }
   if(sky.water.active)sky.water.stow()
   if(picking)pick(false)
   sound.play('launch')
   say(subject.name+' · 点景物换目标，按 5 停下侧坐',2.7)
 }
 function action(name,cardSide){
   if(!active())return
   sound.unlock()
   if(name==='stop'&&!poses.hidden){poses.hidden=true;return}
   if(picking){
     pick(false)
     if(name==='stop'||name==='focus')return
   }
   if(name==='posture'){
     poses.hidden=!poses.hidden;syncPoses(poses,pilot.motion)
     return
   }
   const [kind,id]=name.split('/')
   if(id){
     say(choosePose(pilot.motion,kind,id,sky),1.36)
     syncPoses(poses,pilot.motion)
     return
   }
   poses.hidden=true
   if(name==='focus'||name==='curl'){
     if(name==='curl'&&cardSide){pilot.side=cardSide;sideName()}
     if(pilot.action?.around&&cardSide==null){
       pilot.rest()
     }else if(name==='focus'&&!pilot.lookout){
       pilot.stop()
       pick(true)
     }else circle(pilot.lookout||selectView(sky,pilot.p))
   }else if(ids.includes(name)){
     pilot.use(name)
     sound.play(name==='rise'?'spring':'launch')
     say(cards[name].name+' · '+cards[name].range+' 米 · '+cards[name].tip,1.56)
   }else if(name==='side'){
     pilot.side*=-1;sideName()
     if(pilot.action?.around)circle(pilot.lookout)
   }
   else if(name==='center'){
     pilot.yaw=pilot.face;pilot.pitch=10;pilot.range=4.9
   }else if(name==='home'){
     reset();pilot.home();lastHit=0;say('回到表参道')
   }else if(name==='stop'){
     reset();pilot.motion.release();pilot.stop();say('已悬停',1.05)
   }else{
     if(['walk','photo','bag','guide','folio','games','challenge'].includes(name))reset()
     dispatch(name)
   }
 }
 hud.addEventListener('click',e=>{
   const b=e.target.closest('[data-air],[data-fly]')
   if(!b)return
   e.stopPropagation()
   if(e.detail)b.blur()
   action(b.dataset.air||b.dataset.fly)
 })
 function held(e){
   const k=key(e)
   if(!active()||e.metaKey||e.altKey||e.isComposing||e.target.closest('input,textarea,select,[contenteditable]')||
      (e.ctrlKey&&k!=='Control')||((k===' '||k==='Enter')&&e.target.closest('button,a')))return
   const cmd=shortcuts[k]||ids[Number(k)-1]
   if(!cmd&&!moves.includes(k))return
   e.preventDefault()
   if(e.repeat)return
   if(cmd)action(cmd)
   else{
     if(k===' '&&pilot.motion.active)pilot.motion.release()
     if(picking)pick(false)
     sound.unlock();poses.hidden=true
     const fish=k==='e'&&net?net.candidate():null
     if(fish!=null)netTap={fish,start:performance.now()}
     else keys.add(k)
   }
 }
 window.addEventListener('keydown',held)
 window.addEventListener('keyup',e=>{
   const k=key(e)
   keys.delete(k)
   if(k==='e'&&netTap){
     const {fish,start}=netTap
     netTap=null
     if(active()&&performance.now()-start<235)net.catch(fish)
   }
 })
 window.addEventListener('blur',reset)
 document.addEventListener('visibilitychange',reset)
 canvas.addEventListener('pointerdown',e=>{
   if(!active()||e.button!==0||look)return
   canvas.setPointerCapture(e.pointerId);look={x:e.clientX,y:e.clientY,id:e.pointerId,span:0}
 })
 canvas.addEventListener('pointermove',e=>{
   if(!active()||look?.id!==e.pointerId)return
   const x=e.clientX-look.x,y=e.clientY-look.y
   look.x=e.clientX;look.y=e.clientY;look.span+=Math.hypot(x,y)
   const d=clamp(188/innerWidth,.13,.36)
   pilot.orbit(x*d,y*d*.73)
 })
 canvas.addEventListener('pointerup',e=>{
   if(look?.id!==e.pointerId)return
   if(look.span<6&&active()){
     if(picking||pilot.action?.around){
       const target=selectView(sky,pilot.p,[e.clientX/innerWidth,e.clientY/innerHeight])
       if(target)circle(target)
       else say('这里没有可环绕的景物，试试点近处的屋顶或水面',2.4)
     }else dispatch('tap',e.clientX,e.clientY)
   }
   look=null
 })
 canvas.addEventListener('wheel',e=>{
   if(!active())return
   e.preventDefault()
   pilot.range=clamp(pilot.range*Math.exp(clamp(e.deltaY*.0013,-.21,.21)),2.05,12)
 },{passive:false})
 function move(e){
   if(lever?.id!==e.pointerId)return
   const x=e.clientX-lever.x,y=e.clientY-lever.y
   const mag=Math.hypot(x,y),scale=Math.max(lever.r,mag)
   lever.side=x/scale;lever.forward=-y/scale;lever.fast=mag>lever.r*1.36
   stick.firstElementChild.style.transform='translate('+lever.r*lever.side+'px,'+(-lever.r*lever.forward)+'px)'
 }
 stick.addEventListener('pointerdown',e=>{
   if(!active()||lever)return
   const b=stick.getBoundingClientRect()
   lever={id:e.pointerId,x:b.left+b.width/2,y:b.top+b.height/2,r:b.width*.3}
   stick.setPointerCapture(e.pointerId);move(e)
 })
 stick.addEventListener('pointermove',move)
 for(const b of hud.querySelectorAll('[data-climb]'))b.addEventListener('pointerdown',e=>{
   if(!active())return
   b.setPointerCapture(e.pointerId);climb.set(e.pointerId,+b.dataset.climb)
 })
 for(const type of ['pointerup','pointercancel','lostpointercapture'])for(const el of [canvas,hud])el.addEventListener(type,e=>{
   if(lever?.id===e.pointerId){lever=null;stick.firstElementChild.style.transform=''}
   if(look?.id===e.pointerId)look=null
   climb.delete(e.pointerId)
 })
 const down=(...names)=>Number(names.some(k=>keys.has(k)))
 function input(){
   if(netTap&&performance.now()-netTap.start>=235){keys.add('e');netTap=null}
   return {forward:lever?.forward??down('w','ArrowUp')-down('s','ArrowDown'),
     side:lever?.side??down('d')-down('a'),turn:down('ArrowRight')-down('ArrowLeft'),
     up:clamp(down(' ','e')-down('q','Control')+[...climb.values()].reduce((a,b)=>a+b,0),-1,1),
     fast:lever?.fast||keys.has('Shift')}
 }
 function update(title,adventure=false){
   previewLanding(adventure)
   const area=title||'月读'
   if(titleText.textContent!==area)titleText.textContent=area
   const facing='rotate('+Math.round(-pilot.yaw)+'deg)'
   if(needle.style.transform!==facing)needle.style.transform=facing
   const resting=pilot.motion.id==='hover_sit'
   if(resting&&!parked){
     const context=pilot.obstructed?'前方受阻，已在此停下':pilot.lookout?.name||'空中侧坐'
     say(context+' · 点水面唤鱼，靠近演出按 V 互动',3.6)
   }
   parked=resting
   const tip=picking?'取消选景':pilot.action?.around?'停下侧坐 · 5':pilot.lookout?'继续环飞 · 5':'弦月选景'
   if(focus.firstElementChild.textContent!==tip){
     focus.firstElementChild.textContent=tip
     focus.title=tip==='弦月选景'?'点此再点场景，自选弦月环飞的目标':tip
     focus.setAttribute('aria-label',focus.title)
   }
   const label=(pilot.landing?'降落':pilot.time<pilot.passageUntil?'穿行':pilot.action?.around?'环飞':resting?'侧坐':'自由飞行')+' · '+
     (pilot.lookout?.name||pilot.p[2].toFixed(1)+' m')
   if(place.textContent!==label)place.textContent=label
   if(on!==sound.enabled){
     on=sound.enabled
     music.innerHTML=I(on?'sound':'mute',18)
     music.setAttribute('aria-pressed',String(on))
   }
   const cur=pilot.action?.move.card
   if(cur!==cardId){
     cardId=cur
     hand.forEach(b=>b.setAttribute('aria-pressed',String(cur===b.dataset.fly)))
   }
   if(pilot.blockedUntil>lastHit&&pilot.time< pilot.blockedUntil){
     say(surface?'下方可以落顶 · 按 B 降落':'前方受阻，试试升高或转向',1.56)
     lastHit=pilot.blockedUntil+1.15
   }
   if(!hint.hidden&&pilot.time>until)hint.hidden=true
 }
 return {update,input,reset,action,say}
}
