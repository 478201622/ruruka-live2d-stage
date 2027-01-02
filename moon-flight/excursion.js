import {NightSession} from './loop/session.js'
import {roamingSpeech} from './roam-voice.js'
import {cityTools} from './city-tools.js'
import {MoonChat} from './ai/chat-ui.js'
import {CompanionFocus} from './social/companion-focus.js'
import {el} from './hud.js'
import {mount,heading} from './nightui.js'
import {Vignettes} from './social/vignettes-ui.js'
import {encounterActions} from './social/encounter-actions.js'
import {WallMenu} from './fugetsu/wall-ui.js'
import {PhotoWalk} from './town/photo-walk.js'
import {ChimeRun} from './town/chime-run.js'
import {Camera} from './camera.js'
import {Adventures} from './scene/adventures.js'
import {Outing} from './outing.js'
import {clamp} from './sim.js'
import {folioContent,bindFolio} from './tarot.js'

const moves=['w','s','a','d','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Shift']
const walkKeys={Escape:'back',x:'skyDraw',b:'back',p:'photo',f:'face',e:'act',c:'talk',i:'bag',m:'book',g:'greet',h:'help',l:'album'}
const photoKeys={Escape:'back',x:'skyDraw',p:'back',d:'scene',r:'record',o:'spin',h:'minimal',g:'grid',l:'album',' ':'shoot','+':'in','=':'in','-':'out'}
const code=e=>e.key.length===1?e.key.toLowerCase():e.key
export function excursion({stage,sky,pilot,canvas,sound,toggleSound,resume,free,setFree,flyFrom,useAir,airHint}){
 const root=mount(stage),dialog=el('nightPage'),toast=el('moonToast')
 const keys=new Set(),points=new Map()
 let walking=false,timer=null,stick=null,folioKey=null
 let launchAfterRise=false
 let direct=new URLSearchParams(location.search).get('walk')==='1'
 const env={stage,root,pilot,canvas,sound,toggleSound,sky,say,page,close,useAir,airHint,
   freeMode:free,viewMode(air){
     if(!air&&!walking){walk.course=0;walk.entered=true;walk.mark();walk.displaySound();walk.pond.start();walk.boats.enter()}
     if(air&&walking)walk.trip.stop()
     launchAfterRise=false;direct=false;walking=!air
     sky.seating.cancel();trail.clear();walk.tea.dismiss();walk.hideTray()
   },
   flightPhoto:()=>!!camera.view?.base.free,
   inAir:()=>!!free?.()&&!walking&&!camera.view,enterWalk:()=>{close();enter(0)}}
 const camera=new Camera(env),walk=new Outing(env)
 walk.loop=new NightSession(walk,camera)
 const trail=new ChimeRun(walk)
 walk.trail=trail
 camera.field=walk.field=new PhotoWalk(walk,camera)
 walk.wall=new WallMenu(walk,camera.photos)
 env.shoot=()=>photo(walk.frame,walk.trip.time)
 env.launch=(p,yaw,pitch=5)=>{
   sky.seating.cancel();sky.skyDraw.clear()
   close();walk.tea.dismiss();walk.hideTray()
   walk.trip.stop()
   walking=false;mode('')
   if(!free())setFree()
   pilot.place(p,yaw);pilot.pitch=pitch
   resume()
 }
 const chat=walk.chat=new MoonChat(walk)
 const focus=walk.focus=new CompanionFocus(walk,camera)
 const tools=cityTools(env,walk,()=>focus.active||dialog.open||!!camera.view||!!document.querySelector('#modal[open],#outfitPanel:not([hidden])'))
 env.tools=tools
 walk.vignettes=new Vignettes(walk,sky.town.vignetteSites,encounterActions(walk,camera,back))
 env.returnToFoot=(p,yaw)=>{
   sky.water.release();sound.air(0);pilot.stop();pilot.arrived=null
   close();resume()
   walking=true;direct=false;mode('walk')
   walk.trip.place(p,yaw);walk.hideTray()
 }
 env.takePhoto=photo
 const adventures=walk.adventures=new Adventures(walk,camera)
 sky.skyDraw.mount({env,walk,camera,photo:()=>photo(walk.frame,walk.trip.time)})
 env.draw=()=>command('skyDraw')
 const remarks=roamingSpeech(env,walk)
 const wheel=el('touchWheel')
 const active=()=>walking||!!camera.view||dialog.open
 const original=canvas.getAttribute('aria-label')
 function say(str='',span=2400){
   clearTimeout(timer)
   toast.hidden=!str;toast.textContent=str
   if(str&&span>0)timer=setTimeout(()=>toast.hidden=true,span)
 }
 function releasePointers(){
   points.clear();stick=null
   wheel.firstElementChild.style.transform=''
 }
 function clear(){
   keys.clear();releasePointers()
 }
 function close(){
   walk.loop.dispose()
   walk.pond.disposePanel()
   folioKey=null
   camera.clear();clear()
   if(walk.boats.active)walk.boats.release()
   if(walk.wall.active)walk.wall.release()
   if(dialog.open)dialog.close()
   dialog.replaceChildren()
   if(!walking&&!camera.view)root.hidden=true
 }
 function page(name,content){
   if(name!=='loop')walk.loop.dispose()
   chat.close()
   sky.skyDraw.close()
   walk.pond.disposePanel()
   camera.clear();clear();say();sky.town.hush();sky.water.release()
   if(walk.boats.active&&name!=='boats')walk.boats.release()
   if(walk.wall.active&&name!=='wall')walk.wall.release()
   dialog.dataset.tab=name
   dialog.innerHTML=content
   if(!dialog.open)dialog.showModal()
   dialog.scrollTop=0
 }
 function mode(name,keepMovement=false){
   // Walking, takeoff and landing are one continuous visit.
   if(name==='photo'||!name&&!free())chat.close()
   // The viewfinder freezes the walk. Remember only movement keys that
   // were held on entry. Key-up, blur and dialogs still release them.
   if(keepMovement)releasePointers()
   else clear()
   say()
   root.hidden=!name
   if(name)stage.dataset.moon=name
   else delete stage.dataset.moon
   canvas.setAttribute('aria-label',name==='walk'?'漫步场景，点地面行走，拖动环绕，点角色互动':
     name==='photo'?'取景框，拖动环绕，点选对焦，空格拍摄，D 切换环境，R 录像':original)
 }
 function enter(course,landing){
   walk.pond.line.net.clear()
   trail.clear()
   // A direct link opens on foot. B descends into the saved walk.
   if(!direct&&!landing)walk.trip.land()
   direct=false
   walking=true;mode('walk');walk.start(course,landing)
 }
 function photo(frame,t){
   if(!frame||camera.busy||sky.skyDraw.drawing)return
   if(camera.recording)return camera.stopRecording()
   sky.water.release()
   if(adventures.active)frame=adventures.snapshot(frame)
   else if(walking)frame=walk.tea.street.portrait(frame)
   walk.vignettes.hide()
   mode('photo',walking)
   walk.hideTray()
   el('walkHud').hidden=true
   if(sky.rod.active&&sky.shotCam)frame={...frame,cam:sky.shotCam}
   camera.show(frame,t,walking?walk.name:sky.locationTitle(frame.hero.p))
   walk.field.open(camera.view)
   camera.draw()
 }
 function back(){
   if(sky.skyDraw.close())return
   if(dialog.open){close();return}
   if(walk.tea.editing){walk.tea.run('discard');return}
   if(walking&&!camera.view&&!walk.tea.words.hidden){walk.tea.dismiss();return}
   const departing=walking&&!camera.view&&sky.decor.companion.actor
   if(camera.view){
     if(camera.recording)return camera.stopRecording()
     camera.close()
     if(walking){mode('walk',true);walk.show();return}
   }else if(!el('gestures').hidden){walk.hideTray();return}
   else if(walking){
     if(walk.motion.holding){
       walk.motion.release();launchAfterRise=true
       return
     }
     if(flyFrom&&!flyFrom(walk.trip)){say('上方空间不足，走到稍开阔的地方再起飞');return}
     walk.trip.stop()
   }
   const surprise=departing&&walk.tea.friends.companion.diary.takeoff()
   sky.skyDraw.clear();sky.seating.cancel()
   walking=false;mode('');resume()
   if(surprise)airHint(surprise.title+' · '+surprise.lines.join(' '),6)
   else if(departing&&free())airHint(departing.name+(departing.floating?' · 跟着你飞':' · 在地面等你，落回步道就会合'),3.8)
 }
 function playRecord(){
   if(camera.busy||sky.skyDraw.drawing)return
   if(camera.recording)return camera.stopRecording()
   if(!walking&&!free?.())return
   const where=walking?walk.name:sky.locationTitle(pilot.p)
   if(camera.view)back()
   camera.startRecording(where)
 }
 function command(name){
   if(!active()||camera.busy)return
   const [key,arg]=name.split('/')
   if(focus.active)return
   if(walking&&!camera.view&&(key==='focus'||key==='soundscape'))return focus.command(key,arg)
   if(key==='skyDraw'){
     if(sky.skyDraw.drawing)return
     clear();walk.tea.dismiss()
     if(!sky.skyDraw.toggle())say('等手中的动作结束，再按 X 画烟花。')
     return
   }
   if(sky.skyDraw.drawing&&!['back','close'].includes(key))return
   if(key==='playRecord')return playRecord()
   if(key==='back'||key==='close'){
     if(walking&&!camera.view&&walk.trip.roof)walk.hideTray()
     return back()
   }
   if(key==='album'&&camera.recording)return say('先停止录像，再打开相册。')
   if(['album','print','remove','erase','save'].includes(key))return camera.gallery(key,arg)
   if(camera.view)camera.opt(key,arg)
   else if(key==='photo')photo(walk.frame,walk.trip.time)
   else walk.command(key,arg)
 }
 root.addEventListener('click',e=>{
   e.stopPropagation()
   const b=e.target.closest('[data-night]')
   if(!b||b.disabled)return
   if(e.detail>0)b.blur()
   command(b.dataset.night)
 })
 dialog.addEventListener('cancel',e=>{e.preventDefault();close()})
 dialog.addEventListener('click',e=>{
   if(e.target!==dialog)return
   const rect=dialog.getBoundingClientRect()
   if(e.clientX<rect.left||e.clientY<rect.top||e.clientX>rect.right||e.clientY>rect.bottom)close()
 })
 function keyboard(e){
   if(walk.loop.mode){
     if(walk.loop.key(e))e.preventDefault()
     e.stopImmediatePropagation();return
   }
   if(focus.active){
     if(e.metaKey||e.altKey||e.ctrlKey)return
     e.stopImmediatePropagation()
     if(e.key==='Escape'&&!e.repeat){e.preventDefault();focus.end()}
     else if(e.key!==' '&&e.key!=='Enter')e.preventDefault()
     return
   }
   if(chat.root.contains(e.target))return
   if(e.metaKey||e.altKey||e.ctrlKey||e.isComposing)return
   const k=code(e)
   if(k==='r'&&e.shiftKey&&(walking||free?.())&&!dialog.open&&!walk.tea.editing&&
      !document.querySelector('#modal[open],#outfitPanel:not([hidden])')&&!e.target.closest('select,input,textarea,[contenteditable]')){
     e.preventDefault();e.stopImmediatePropagation()
     if(!e.repeat)playRecord()
     return
   }
   if(adventures.key(e,k)){e.preventDefault();e.stopImmediatePropagation();return}
   if(!active())return
   if(k==='Escape'&&document.querySelector('#outfitPanel:not([hidden])'))return
   if(dialog.open){
     if(dialog.dataset.tab==='folio'&&(k==='l'||folioKey?.(k,e.repeat))){
       e.preventDefault();e.stopImmediatePropagation()
       if(k==='l'&&!e.repeat)close()
       return
     }
     if(k==='Escape'||k==='i'&&dialog.dataset.tab==='bag'||(!['INPUT','TEXTAREA'].includes(e.target.nodeName)&&k==='m'&&dialog.dataset.tab==='book')){
       e.preventDefault();e.stopImmediatePropagation()
       if(!e.repeat)dialog.dataset.tab==='print'?command('album'):close()
     }
     return
   }
   if(walk.tea.editing){
     if(k==='Escape'){e.preventDefault();back()}
     return
   }
   if(e.target.nodeName==='SELECT'&&!['Escape','h','p','l','g'].includes(k)||
      e.target.nodeName==='INPUT'&&k.startsWith('Arrow')||
      e.target.nodeName==='BUTTON'&&(k===' '||k==='Enter'))return
   if(walking&&!camera.view&&k===' '&&walk.motion.active){
     e.preventDefault();e.stopImmediatePropagation()
     if(!e.repeat){walk.motion.release();walk.hideTray()}
     return
   }
   const action=(camera.view?photoKeys:walkKeys)[k]
   if(!action&&(camera.view||!moves.includes(k)))return
   e.preventDefault();e.stopImmediatePropagation()
   if(e.repeat||camera.busy)return
   sound.unlock()
   if(sky.skyDraw.active&&!camera.view&&!['skyDraw','back','photo'].includes(action)){
     if(action||sky.skyDraw.drawing)return
     sky.skyDraw.close()
   }
   if(action)command(action)
   else{keys.add(k);walk.hideTray()}
 }
 addEventListener('keydown',keyboard,true)
 addEventListener('keyup',e=>{
   keys.delete(code(e))
   if(walk.loop.mode&&walk.loop.key(e)){e.preventDefault();e.stopImmediatePropagation()}
 },true)
 addEventListener('blur',clear)
 document.addEventListener('visibilitychange',clear)
 function stickTo(e){
   if(e.pointerId!==stick?.id)return
   const x=e.clientX-stick.x,y=e.clientY-stick.y,d=Math.hypot(x,y)
   const k=Math.max(stick.r,d)
   stick.side=x/k;stick.forward=-y/k;stick.sprint=d>stick.r*1.22
   wheel.firstElementChild.style.transform='translate('+(stick.side*stick.r)+'px,'+(-stick.forward*stick.r)+'px)'
 }
 wheel.addEventListener('pointerdown',e=>{
   if(stick||!walking||camera.view)return
   const b=wheel.getBoundingClientRect()
   stick={id:e.pointerId,x:b.left+b.width/2,y:b.top+b.height/2,r:b.width*.29}
   wheel.setPointerCapture(e.pointerId);walk.hideTray();stickTo(e)
 })
 wheel.addEventListener('pointermove',stickTo)
 function letGo(e){
   if(stick?.id!==e.pointerId)return
   stick=null;wheel.firstElementChild.style.transform=''
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])wheel.addEventListener(type,letGo)
 const blocked=()=>!active()||dialog.open||camera.busy||focus.active
 function zoom(k){
   if(camera.view){camera.view.dolly(k);camera.update()}
   else if(adventures.active)adventures.orbitBy(0,0,k)
   else walk.zoom(k)
 }
 canvas.addEventListener('wheel',e=>{
   if(blocked())return
   e.preventDefault()
   zoom(Math.exp(clamp(e.deltaY*(e.deltaMode?.034:.00148),-.34,.34)))
 },{passive:false})
 canvas.addEventListener('pointerdown',e=>{
   if(blocked()||e.button!==0||points.size>=2)return
   canvas.focus({preventScroll:true})
   canvas.setPointerCapture(e.pointerId)
   points.set(e.pointerId,{x:e.clientX,y:e.clientY,moved:false})
   if(points.size===2)for(const q of points.values())q.moved=true
 })
 canvas.addEventListener('pointermove',e=>{
   const q=points.get(e.pointerId)
   if(blocked()||!q)return
   const dx=e.clientX-q.x,dy=e.clientY-q.y
   if(!q.moved&&Math.hypot(dx,dy)<5)return
   q.moved=true
   if(points.size===2){
     const r=Array.from(points.values()).find(p=>p!==q)
     const d=Math.hypot(e.clientX-r.x,e.clientY-r.y)
     if(d>8)zoom(clamp(Math.hypot(q.x-r.x,q.y-r.y)/d,.65,1.54))
   }else{
     const speed=clamp(208/canvas.clientWidth,.135,.39)
     if(camera.view){camera.view.orbit(dx*speed,dy*speed*.72);camera.update()}
     else if(adventures.active)adventures.orbitBy(dx*speed,dy*speed*.72)
     else walk.trip.turnView(dx*speed,dy*speed*.72)
   }
   q.x=e.clientX;q.y=e.clientY
 })
 canvas.addEventListener('pointerup',e=>{
   const q=points.get(e.pointerId);points.delete(e.pointerId)
   if(blocked()||!q||q.moved)return
   const b=canvas.getBoundingClientRect()
   if(camera.view)camera.focus((e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height)
   else if(!adventures.active)walk.hit(e.clientX,e.clientY)
 })
 for(const type of ['pointercancel','lostpointercapture'])canvas.addEventListener(type,e=>points.delete(e.pointerId))
 function tick(dt){
   if(dialog.open){if(walk.loop.mode)walk.loop.tick(dt);else walk.pond.waterView(dt);return}
   if(camera.busy)return
   if(camera.view){camera.draw(dt);return}
   if(!walking)return
   const down=(a,b)=>Number(keys.has(a)||keys.has(b))
   const side=stick?.side??(down('d','ArrowRight')-down('a','ArrowLeft'))
   const forward=stick?.forward??(down('w','ArrowUp')-down('s','ArrowDown'))
   walk.tick(dt,{side,forward,sprint:stick?.sprint||keys.has('Shift')})
   if(launchAfterRise&&!walk.motion.holding){launchAfterRise=false;back()}
 }
 function panel(name,playCard){
   root.hidden=false
   el('walkHud').hidden=el('findHud').hidden=true
   if(name==='folio'){
     page('folio',heading('飞行牌册','close','自由飞行 · 不限次数')+folioContent())
     folioKey=bindFolio(el('folio'),pilot.last,pilot.side,(id,side)=>{close();playCard(id,side)})
   }else if(name==='guide'){
     page('help',heading('自由飞行')+'<div class="visitText">'+
       '<p><b>W A S D</b> 移动，按住 <b>Shift</b> 加速。<b>空格</b> 上升，<b>Q</b> 下降。拖动转向，滚轮调整距离。手机用左侧摇杆，拖到外圈加速。</p>'+
       '<p>在 12–56 米高空寻找星鱼。飞近 2.6 米，星环亮起时轻点 <b>E</b> 或点「抄网」。也可长按 E 上升、按住 Ctrl 下降。<b>I → 鱼袋</b> 可以查看鱼篓。</p>'+
       '<p>点下方六张飞行卡或按 <b>1 – 6</b>，随时换牌或重复使用。按 <b>L</b> 翻看牌面和飞行轨迹。弦月会环绕眼前的景物，也可点「弦月选景」再点建筑或演出。<b>X</b> 换向，<b>5</b> 停下侧坐或继续环飞，<b>Esc</b> 退出。</p>'+
       '<p>飞到屋面上方，看到「屋顶漫步」或「瓦顶驻足」按 <b>B</b> 落下。宽处可小步走、面向檐边按 <b>E</b> 坐下。瓦顶限原地观景，<b>E</b> 取景。再按 <b>B</b> 起飞。按 <b>N → 屋顶</b> 可直接选观景位。</p>'+
       '<p><b>J</b> 打开造型，<b>Y</b> 换装，<b>T</b> 收起或取出手持。<b>P</b> 摄影，<b>G</b> 打招呼，<b>I</b> 物品栏。</p>'+
       '<p>日常装起飞会展开纸飞机。黑杖施放星雨，白杖施放星耀。轻点 <b>K</b> 快放，按住 <b>K</b> 或鼠标右键瞄准，松开施放，<b>Esc</b> 取消。也能把技能图标拖向目标。</p>'+
       '<p>按 <b>P</b> 摄影。<b>D</b> 切换静帧和环境动态，<b>O</b> 环绕，空格拍照，<b>R</b> 录制取景画面。<b>Shift + R</b> 直接录制游玩过程，再按一次停止。在摄影中按 <b>L</b> 打开相册。</p>'+
       '<p><b>U</b> 拿出或收起水枪，<b>Z</b> 换枪。按住 <b>K</b> 向准星喷水，也可以按住鼠标右键对准目标。按 <b>O</b> 使用配件，物品栏里可以换枪、换配件。</p>'+
       '<p>按 <b>F2</b> 或点「台词」切换随行配音、仅字幕和关闭。飞一段再悬停，或换件装备听听她怎么说。</p>'+
       '<p>按 <b>V</b> 回应近处的演员，按 <b>N</b> 查看全城节目。点「动作」可空中侧坐。按 <b>/</b> 和露露卡聊天，发送前可选「仅文字」。</p>'+
       '<p>要点亮飞星灯，请进入「航线挑战」。自由飞行保留你的挑战进度。</p></div>')
   }else walk.tea.run(name)
 }
 function capture(frame){
   if(!camera.view)focus.sample(walking)
   if(focus.active)return
   if(chat.active&&(walk.market.active||walk.range.active||adventures.active||walk.tea.editing))chat.close()
   if(!camera.view&&camera.recording)camera.sampleRecording()
   // Must run synchronously after sky.render(), before the WebGL buffer is cleared.
   if((walking||env.inAir())&&!dialog.open&&!camera.view&&!camera.busy){
     chat.enter()
     chat.onFrame((walking?walk.frame:frame)?.hero)
   }
 }
 return {enter,photo,tick,panel,tools,remarks,focus,adventures,capture,trail,chat,net:walk.pond.line.net,market:walk.market,range:walk.range,
   get motion(){return walk.motion},get direct(){return direct},get active(){return active()},
   get spot(){return walking?walk.motion.roof?.name||walk.name:pilot.lookout?.name||sky.locationTitle(pilot.p)},
   pauseControls(){clear();sky.water.release();chat.releaseFocus()},
   visitNight(door){walk.visitNight(door)},
   applyClimate(value){
     walk.market.fromTitle(value)
   },
   depart(){
     walk.hideTray()
     walk.tea.dismiss()
     back()
   }
 }
}
