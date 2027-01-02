import {oldMap} from './teahouse.js'
import {loadSky,project,touchesPilot} from './sky.js'
import {cards,curve,devices,clamp,dist,position,makeBoard,recover,blend,wrap} from './sim.js'
import {Reactions} from './reactions.js'
import {chimes} from './chimes.js'
import {icon as I} from './foil.js'
import {el,lay,planning,header,playing,marker} from './hud.js'
import {Race,medals} from './race.js'
import {paperRide,ridePose} from './paper-ride.js'
import {Movie,StuntTrial,stillFrame,easeView,kickYaw} from './motion.js'
import {returnFromTour} from './fair/position.js'
import {installHome} from './fair/return.js'
import {FreeFlight} from './air.js'
import {skimTap} from './motion/scenery.js'
import {airControls} from './air-ui.js'
import {excursion} from './excursion.js'
import * as sheets from './sheets.js'
const storeKey='moon.flight.v1'
const read=()=>{try{return JSON.parse(localStorage.getItem(storeKey))||{}}catch{return {}}}
const write=v=>{try{localStorage.setItem(storeKey,JSON.stringify(v))}catch{}}
const picks=Object.keys(devices)
const clockKeys=['w','a','s','d','ArrowUp','ArrowDown','ArrowLeft','ArrowRight']
export async function start(stage,progress){
 lay(stage)
 const canvas=el('world'),modal=el('modal'),saved=read()
 const sound=chimes(saved.sound!==false,saved.speech!==false)
 const sky=await loadSky(canvas,progress,sound),race=new Race(sky.tea.flight(saved.teaView??(saved.actions?.length?oldMap:null)),saved)
 if(saved.quality&&saved.quality!==sky.quality)sky.resize(saved.quality)
 let movie=null,overview=false,compare=false,t=0,lastTime=0,prior=null,cam=null,f=null,drag=null
 let toastUntil=-1,streakUntil=-1,flash=null,tip='',tipUntil=-1,focusLock=null
 const keys=new Set()
 let grip=sky.wardrobe.grip
 const response=new Reactions()
 sky.wardrobe.onGrip=key=>{sky.water.stow();grip=key;response.clear()}
 const pilot=new FreeFlight(sky.town.paths)
 const params=new URLSearchParams(location.search)
 let free=params.get('mode')!=='challenge'
 if(free&&params.get('flight')==='1'&&params.get('walk')!=='1')returnFromTour(pilot,true)
 stage.dataset.flight=free?'free':'challenge'
 const trip=excursion({stage,sky,pilot,canvas,sound,toggleSound:()=>command('sound'),
   free:()=>free,setFree:()=>switchMode(true),
   airHint:(...args)=>ui.say(...args),
   flyFrom:w=>!free||pilot.takeoff(w),
   useAir:({spot,choice,name})=>{
     pilot.event={spot,from:pilot.p.slice(),yaw:pilot.yaw,age:0,count:choice,choice,noteIndex:0}
     ui.say('使用了「'+name+'」 · 可重复使用')
   },
   resume:()=>{
     keys.clear();drag=null;lastTime=0;sound.air(movie&&!movie.paused?.48:0)
     if(free){ui.reset();return}
     if(race.done&&!movie)plan()
   }
 })
 const ui=airControls({stage,canvas,pilot,sound,sky,net:trip.net,active:()=>free&&!trip.active&&!modal.open,
   dispatch:(name,x,y)=>{
     if(name==='tap'){
       if(trip.adventures.active)return
       if(trip.tools.tap(x,y))return
       if(touchesPilot(sky.view,f?.hero,x,y))return command('greet')
       if(pilot.motion.id==='hover_sit'&&skimTap(sky,pilot.p,x/innerWidth,y/innerHeight)){
         pilot.motion.gesture('point')
         ui.say('涟漪惊起了光鱼 · 再点同一处试试',1.5)
       }
     }else command(name)
   }
 })
 function switchMode(next){
   if(next===free||movie)return
   sky.water.stow()
   if(!next)trip.chat.close()
   free=next
   if(modal.open)modal.close()
   stage.dataset.flight=free?'free':'challenge'
   const url=new URL(location.href)
   url.searchParams.delete('walk');url.searchParams.set('flight','1')
   if(free)url.searchParams.delete('mode')
   else url.searchParams.set('mode','challenge')
   history.replaceState(history.state,'',url)
   keys.clear();ui.reset();response.clear()
   sound.air(0);sound.silence()
   drag=prior=cam=null;lastTime=0
   if(!free)plan()
   frame(0)
 }
 function react(time,moving){
   if(grip==='staff')return
   const idle=sky.wardrobe.id==='daily'?()=>ridePose(paperRide(f,'daily',time,sky.city),grip,sky.wardrobe.accessory):null
   response.apply(f.hero,time,moving,idle)
 }
 function fly(dt){
   const updraft=trip.market.sign==='medium'
   const stick={...trip.trail.input(ui.input()),boost:sky.water.gear.boost,daily:sky.wardrobe.id==='daily',updraft}
   pilot.tick(dt,trip.adventures.input(dt,stick))
   trip.adventures.tick(dt,true)
   trip.trail.advance(dt,updraft)
   if(pilot.arrived){
     const landing=pilot.arrived
     pilot.arrived=null
     sound.air(0);response.clear()
     trip.enter(0,landing)
     return
   }
   const event=pilot.event
   if(event?.spot.id==='chime'&&event.noteIndex<2){
     const beats=event.choice?[.62,1.66]:[.4,.8]
     if(event.age>=beats[event.noteIndex]){
       event.noteIndex++
       sound.play('bell',event.choice?2-event.noteIndex:event.noteIndex)
     }
   }
   f=pilot.frame(grip,innerWidth/innerHeight,sky.water.active)
   react(pilot.time,!!pilot.action||pilot.speed>1.5)
   trip.adventures.decorate(f,pilot.time)
   cam=f.cam
   trip.market.environment(pilot.p,true)
   trip.net.prepare(f,dt,trip.adventures.active||trip.market.active||trip.range.active||pilot.chiming||trip.focus.active)
   sky.render(f,pilot.time)
   ui.update(sky.locationTitle(pilot.p),trip.adventures.active)
   trip.adventures.render()
   const wind=Math.round(Math.min(.76,pilot.speed/21)*16)/16
   if(wind!==lastWind){sound.air(wind);lastWind=wind}
 }
 let lastWind=-1
 const persist=()=>write({...race.save(),teaView:race.board.city.teaView,grip,sound:sound.enabled,speech:sound.speech,quality:sky.quality})
 const viewChange=(span=.44)=>{if(cam)prior={cam,t,span}}
 function plan(info='',mute=false){
   if(free)return
   tip=info;tipUntil=info?t+3.8:-1
   if(!mute)header(race,sound)
   if(!race.m.device)compare=false
   planning(race,overview,tip,compare)
   if(race.done){sheets.result(race)
     const note=el('finishNote')
     if(note&&!el('caption').hidden){note.hidden=false;note.textContent=el('caption').textContent}
   }
 }
 function flashText(str,big=false,span=1.87){
   const item=el(big?'streak':'toast')
   item.textContent=str
   if(big)streakUntil=t+span;else toastUntil=t+span
   item.classList.add('on')
 }
 function feedback(key,q,ev,num){
   if(key==='start'){
     sound.play(q.pair?'pair':'launch')
     if(q.pair)flashText(q.pair.name+'连飞',true,.91)
   }else if(key==='event'){
     if(ev.kind==='stop'){
       sound.play('ready')
       flashText('抵达'+movie.board.stops[ev.id].name+'　+'+ev.value,true,1.32)
     }else if(ev.kind==='bell'){
       sound.play('bell',Math.min(4,num-1))
       flashText((ev.magnetic?'引星收集':'星铃入手')+'　+'+ev.value,true,1.01)
     }else{
       sound.play(ev.kind);flashText(devices[ev.kind].name+' 触发',false,.99)
     }
   }else if(key==='end'){
     if(q.after.status==='won'){
       sound.play('finish');flashText('航线完成　✦　'+q.after.score+' 分',true,1.81)
     }else if(q.blocked){sound.play('stop');flashText('遇到障碍，已在红叉前停下',false,2.83)}
     else if(q.scores.length)flashText(q.scores.map(v=>v[0]+' +'+v[1]).join('　'),false,1.58)
   }
 }
 function startFilm(repeat=false,record=false){
   if(movie||(!repeat&&!race.playable))return
   const board=record?makeBoard(sky.tea.flight(race.book.teaView??oldMap),race.board.id,race.book.seed):race.board
   const steps=record?recover(board,race.book.actions):repeat?race.history:race.plans
   if(!steps.length)return
   present(new Movie(board,steps,repeat))
 }
 function present(next){
   if(modal.open)modal.close()
   const {repeat}=next
   if(repeat)response.clear()
   movie=next
   el('hud').toggleAttribute('data-trial',!!movie.trial)
   keys.clear();drag=null
   el('pause').innerHTML=I('pause',20)
   el('stop').textContent=repeat?'退出':'跳过'
   el('faster').textContent=movie.speed+'×'
   for(const v of ['streak','toast'])el(v).classList.remove('on')
   sound.silence()
   if(!repeat)sound.speak(race.s.turn===0?'go':'glide',1,true)
   sound.air(.53)
   prior=null;el('hud').dataset.state='travel'
 }
 const lastHits=play=>play.steps.reduce((n,r)=>Math.max(n,r.hits.length),0)
 function stopFilm(){
   if(!movie)return
   const play=movie
   sound.air(0);movie=null
   el('hud').removeAttribute('data-trial')
   if(play.repeat)sound.silence()
   if(!play.repeat){
     const priorBest=race.book
     race.finish(play.steps)
     if(race.s.status==='won'){
       const stars=medals(race.board,race.history).filter(([,met])=>met).length
       window.dispatchEvent(new CustomEvent('moon:clear',{detail:{mode:'flight',
         id:String(race.board.id),title:race.board.course.name,stars}}))
     }
     if(race.s.status==='won'&&priorBest!==race.book)race.book.teaView=race.board.city.teaView
     if(grip!=='staff'&&!race.done&&play.steps.some(q=>q.hits.length>=2))response.play(t,'clap')
     if(race.done){
       const perfect=medals(race.board,race.history).every(([,ok])=>ok)
       sound.speak(perfect?'brilliant':'won',4)
     }else if(lastHits(play)>=2)sound.speak('double',2,true)
     else if(play.steps.some(p=>p.skim))sound.speak('skim',2,true)
     persist()
     overview=false
   }
   const last=play.steps.at(-1)
   if(!play.repeat&&!race.done){
     const score=play.steps.reduce((a,p)=>a+p.points,0)
     const reached=race.s.reached,arrived=reached>play.steps[0].before.reached
     const label=arrived?'抵达'+race.board.stops[reached-1].name:play.steps.length>1?'双牌连飞':last.label
     flashText(label+(score?'　+'+score+' 分':'')+'　·　下一站 '+race.next.name,false,2.23)
   }
   el('streak').classList.remove('on')
   if(!play.repeat&&!race.done&&Math.abs(wrap(cam.yaw-race.m.yaw))<100)viewChange(.41)
   else prior=null
   plan()
 }
 function slow(){
   movie.paused=!movie.paused
   sound.air(movie.paused?0:.48)
   el('pause').innerHTML=I(movie.paused?'play':'pause',19)
 }
 function command(key,index,button){
   if(key==='free')return switchMode(true)
   if(free&&key==='challenge')return switchMode(false)
   if(free&&key==='sound'){
     sound.toggle()
     const prefs=read()
     write({...prefs,sound:sound.enabled})
     return
   }
   if(free){
     if(key==='greet'){
       if(pilot.motion.active){pilot.motion.gesture('wave');return}
       if(grip==='staff')ui.say('按 T 暂时收起手持，再和她打招呼')
       else if(pilot.action||pilot.speed>1.5)ui.say('先按 Esc 悬停，再按 G 打招呼')
       else response.play(pilot.time)
       return
     }
     if(['bag','games','guide','folio'].includes(key)){
       sound.air(0);lastWind=-1
       return trip.panel(key,ui.action)
     }
     if(key==='walk'){
       if(trip.adventures.active)return trip.adventures.dock()
       if(new URLSearchParams(location.search).get('walk')==='1'&&trip.direct){
         trip.enter(0);return
       }
       if(pilot.land()){
         const {roof,reach}=pilot.landing
         if(roof?.standOnly)ui.say('落向瓦顶 · 原地观景，再按 B 起飞',2.4)
         else ui.say(roof?'落向'+roof.name+' · 小步移动 / B 离顶':
           reach>1?'正在靠近落点 · '+Math.ceil(reach)+' 米':'正在就近落地',1.85)
       }
       return
     }
     if(key==='photo'){
       sound.air(0);lastWind=-1
       return trip.photo(f,pilot.time)
     }
     return
   }
   if(key==='sound'){sound.toggle();header(race,sound);persist();return}
   if(key==='voice'){sound.toggleSpeech();persist();button.textContent='日语提示 · '+(sound.speech?'开':'关');return}
   if(f&&(key==='photo'||(key==='walk'&&!movie))){
     keys.clear();drag=null;sound.air(0);sound.silence()
     // A saved victory opens its dialog during the first plan(). The walk
     // entry point and the camera must be able to take focus until resume.
     if(modal.open)modal.close()
     if(key==='walk')trip.enter(race.board.id)
     else trip.photo(f,t)
     return
   }
   if(key==='goal')key='home'
   if(movie){
     if(key==='pause'||key==='launch')slow()
     if(key==='stop')stopFilm()
     if(key==='faster'){movie.speed=movie.speed===1?2:movie.speed===2?.5:1;el('faster').textContent=movie.speed+'×'}
     return
   }
   if(key==='close'){modal.close();if(race.done)plan();return}
   if(key==='chart')return sheets.chart(race)
   if(key==='help')return sheets.help(race,sky.quality,sound,grip)
   if(key==='trial')return present(new StuntTrial(sky.city))
   if(key==='held'){
     sky.wardrobe.hold(button.dataset.grip)
     persist()
     for(const b of modal.querySelectorAll('[data-grip]'))b.setAttribute('aria-pressed',b.dataset.grip===grip)
     return
   }
   if(key==='quality'){
     sky.resize(sky.quality==='fine'?'light':'fine');persist()
     button.textContent='画质 · '+(sky.quality==='fine'?'精细':'流畅')
     return
   }
   if(['course','reset','shuffle'].includes(key)&&race.s.turn&&!race.done){
     if(key==='course'&&index===race.board.id){modal.close();return}
     sheets.confirmCourse(race,key,index);return
   }
   if(key==='accept')key=button.dataset.do
   if(['course','reset','shuffle'].includes(key)){
     const b=race.board
     modal.close()
     const seeds=[27,137,729,1754,6837,55]
     const other=seeds.filter(n=>n!==b.seed)
     const seed=key==='shuffle'?other[Math.floor(Math.random()*other.length)]:key==='reset'?b.seed:27
     race.city=sky.tea.flight()
     race.reset(key==='course'?index:b.id,seed)
     response.clear();overview=false;prior=null;persist();plan();sound.play('ready')
     sound.silence();if(key==='shuffle')sound.speak('again',1)
     if(key==='shuffle')flashText('星图 '+seed+' · 星铃和手牌已更新')
     return
   }
   if(key==='record'||key==='replay'){startFilm(true,key==='record');return}
   if(key==='undo'){
     if(!race.undo())return
     response.clear()
     if(modal.open)modal.close()
     prior=null;sound.silence();sound.play('cancel');persist();plan();flashText('已恢复上一次规划')
     return
   }
   if(race.done)return
   if(key==='greet'){
     if(grip==='staff')flashText('在问号菜单切到单手或空手，即可互动')
     else if(overview)flashText('回到跟随视角，即可互动')
     else response.play(t)
     return
   }
   if(key==='example'){
     if(!race.tryExample())return
     modal.close();overview=false;compare=false;prior=null
     sound.silence();sound.play('pair')
     flashText(race.lead?'示例已载入，可改首张或直接连飞':'收尾路线已载入，起飞完成航线')
     plan();return
   }
   if(key==='compare'){
     compare=!compare;sound.play('pin')
     if(compare&&grip!=='staff'&&!overview)response.play(t,'think')
     plan();return
   }
   if(key==='launch'){startFilm();return}
   if(key==='targets'){sheets.targets(race);return}
   let msg=''
   if(key==='card'){
     race.pick(index);sound.play('pick');msg=cards[index].tip
     if(race.r.blocked)sound.speak('collision',1,true)
   }else if(key==='device'||key==='unset'){
     if(key==='unset')index=race.m.device
     race.use(index);sound.play(race.m.device?'pin':'cancel')
     if(race.m.device){msg=devices[index].tip;sound.speak(index,1,true)}else sound.silence()
   }else if(key==='overview'){
     overview=!overview;viewChange(.45);sound.play('pin')
   }else if(key==='home'||key==='target'){
     const b=key==='home'?null:index===-1?race.next:race.board.bells[index]
     if(modal.open)modal.close()
     race.point(b);sound.play('pin');viewChange(.26)
   }else if(key==='link'){
     if(!race.link())return
     sound.play(race.lead?'pair':'cancel')
     sound.silence();if(race.lead)sound.speak('pair',1,true)
     prior=null
     if(race.lead)flashText('第 2 张　·　从预计落点继续规划',false,2.1)
     else flashText('已返回第 1 张')
   }else if(key==='higher'||key==='lower'){
     race.turn(race.m.yaw,race.m.pitch+(key==='higher'?2:-2))
   }else return
   plan(msg)
 }
 function wake(){sound.unlock()}
 document.addEventListener('pointerdown',wake,{capture:true,passive:true})
 stage.addEventListener('click',e=>{
   if(trip.active||e.target.closest('#moonTools,#airHud,#outfitPanel,#moonChat'))return
   const b=e.target.closest('button')
   if(!b||b.disabled)return
   if(e.detail>0)b.blur()
   if(b.dataset.card)command('card',b.dataset.card)
   else if(b.dataset.device)command('device',b.dataset.device)
   else command(b.dataset.tap||b.id,Number(b.dataset.index||0),b)
 })
 modal.addEventListener('cancel',e=>{if(race.done){e.preventDefault();if(modal.dataset.page!=='result')sheets.result(race)}})
 modal.addEventListener('click',e=>{
   if(e.target===modal&&!race.done)modal.close()
 })
 el('timing').addEventListener('input',e=>{race.slide(Number(e.target.value)/100);plan()})
 function aimAt(x,y){
   const v=sky.view
   let nearest=null,rank=Infinity
   for(const bell of [race.next,...race.bells]){
     const q=project(v,bell.p)
     if(!q||q.d<1)continue
     const radius=clamp(innerHeight/q.d*(bell.id===-1?3.32:1.12),22,112)
     const d=Math.hypot(q.x-x,q.y-y)
     if(d>radius)continue
     const cost=d+q.d*.27
     if(cost<rank){nearest=bell;rank=cost}
   }
   if(nearest){command('target',nearest.id);return}
   if(race.m.device&&trackPoint(x,y))return
   if(grip!=='staff'&&!overview&&touchesPilot(v,f?.hero,x,y)){command('greet');return}
   // Clicking empty air provides a direct bearing in a side or overhead view.
   const dx=(x/innerWidth*2-1)*v.invl[0],dy=(1-y/innerHeight*2)*v.invl[1]
   const ray=v.F.map((n,i)=>n+v.R[i]*dx+v.U[i]*dy)
   const s=race.base.p
   const k=overview?Math.abs((v.eye[2]-s[2])/Math.min(-.12,ray[2])):dist(v.eye,race.r.after.p)
   const q=v.eye.map((n,i)=>n+ray[i]*k)
   if(overview)race.turn(Math.atan2(q[0]-s[0],q[1]-s[1])*180/Math.PI,race.m.pitch)
   else{race.point({p:q,id:-2});race.target=null}
   plan()
 }
 function trackPoint(x,y,always=false){
   const r=race.r
   let d=always?Infinity:30,k=0
   for(let j=16;j<=84;j++){
     const q=project(sky.view,curve(r.before,{...r.move,at:j/100},j/100,r.pair))
     if(!q)continue
     const diff=Math.hypot(q.x-x,q.y-y)
     if(diff<d){d=diff;k=j}
   }
   if(k){race.slide(k/100);plan();return true}
   return false
 }
 canvas.addEventListener('pointerdown',e=>{
   if(free||trip.active||movie||race.done||e.button!==0||drag)return
   canvas.setPointerCapture(e.pointerId)
   const q=race.r.mechanism&&project(sky.view,race.r.mechanism.p)
   const tuning=q&&Math.hypot(q.x-e.clientX,q.y-e.clientY)<41
   drag={id:e.pointerId,x:e.clientX,y:e.clientY,m:race.m,tuning,moved:false}
 })
 canvas.addEventListener('pointermove',e=>{
   if(!drag||drag.id!==e.pointerId||movie)return
   const x=e.clientX-drag.x,y=e.clientY-drag.y
   if(!drag.moved&&Math.hypot(x,y)<5)return
   drag.moved=true;prior=null
   if(drag.tuning){trackPoint(e.clientX,e.clientY,true);return}
   const ratio=clamp(142/innerWidth,.083,.29)
   race.turn(drag.m.yaw+x*ratio,drag.m.pitch-y*ratio*.73)
   plan('',true)
 })
 canvas.addEventListener('pointerup',e=>{
   if(drag?.id!==e.pointerId)return
   const old=drag;drag=null
   if(!old.moved&&!movie)aimAt(e.clientX,e.clientY)
 })
 canvas.addEventListener('lostpointercapture',()=>{drag=null})
 canvas.addEventListener('wheel',e=>{
   if(free||trip.active||race.done||movie)return
   e.preventDefault()
   const step=Math.sign(e.deltaY)
   if(race.m.device)race.slide(race.m.at+step*.025)
   else race.turn(race.m.yaw,race.m.pitch-step*1.25)
   plan()
 },{passive:false})
 const shortcuts={b:'walk',p:'photo',' ':'launch',c:'link',r:'replay',g:'greet',h:'help',m:'sound',v:'overview',f:'home',z:'undo',Escape:'stop',Tab:'targets'}
 function type(e){
   const k=e.key.length===1?e.key.toLowerCase():e.key
   if(free||trip.active||e.ctrlKey||e.metaKey||e.altKey||modal.open)return
   if((e.target.nodeName==='BUTTON'||e.target.nodeName==='A')&&(k===' '||k==='Enter'))return
   if(e.target.nodeName==='INPUT'&&k.startsWith('Arrow'))return
   if(k==='Tab'&&e.shiftKey)return
   if(!clockKeys.includes(k)&&!shortcuts[k]&&!/^[1-6]$/.test(k))return
   e.preventDefault();wake()
   if(e.repeat)return
   if(clockKeys.includes(k)&&!movie&&!race.done){
     keys.add(k)
     steer(.026)
   }else if(shortcuts[k]){
     if(k==='Escape'&&!movie){
       if(race.lead)command('link')
       else if(overview)command('overview')
       else if(race.m.device)command('unset')
       return
     }
     command(shortcuts[k])
   }else if(+k<=3)command('card',race.hand[Number(k)-1])
   else if(+k<=6)command('device',picks[Number(k)-4])
 }
 function steer(dt){
   const key=(a,b)=>Number(keys.has(a)||keys.has(b))
   const x=key('d','ArrowRight')-key('a','ArrowLeft'),y=key('w','ArrowUp')-key('s','ArrowDown')
   if(!x&&!y)return
   prior=null
   race.turn(race.m.yaw+x*58*dt,race.m.pitch+y*35*dt)
   plan('',true)
 }
 addEventListener('keydown',type)
 addEventListener('keyup',e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key))
 addEventListener('blur',()=>{drag=null;keys.clear()})
 document.addEventListener('visibilitychange',()=>{lastTime=0})
 function frame(dt){
   sky.town.advance(dt);sky.water.advance(dt);sky.advance(dt)
   if(free&&!trip.active){trip.range.advance(dt,true);trip.market.advance(dt)}
   if(trip.active){trip.tick(dt);return}
   if(free)return fly(dt)
   if(modal.open){keys.clear();dt=Math.min(dt,.036)}
   if(keys.size&&!movie&&!race.done)steer(dt)
   if(!movie?.paused)t+=dt
   if(!movie&&tip&&tipUntil<t){tip='';planning(race,overview,'',compare)}
   if(toastUntil<t)el('toast').classList.remove('on')
   if(streakUntil<t)el('streak').classList.remove('on')
   if(movie){
     f=movie.read(dt,t,feedback)
     playing(race,movie,f)
   }else f=stillFrame(race,overview,t)
   if(prior){
     const u=(t-prior.t)/prior.span
     f.cam=easeView(prior.cam,f.cam,u)
     if(u>=1)prior=null
   }
   cam=f.cam
   if(!movie&&compare&&!race.done)f.baseline=race.baseline
   if(sound.speaking&&!movie)f.hero.mouth=Math.sin(t*19)+Math.sin(t*13.8)>.24
   if(!f.trial){
     f.hero.grip=grip
     if(sky.wardrobe.id!=='daily')f.hero.yaw+=kickYaw(f)
     react(t,!!movie)
   }
   sky.render(f,t)
   marker(race,sky.view,f)
   if(movie?.over)stopFilm()
 }
 function loop(now){
   if(!document.hidden&&!stage.dataset.home&&trip.focus.allows(now)&&sky.videoFrame(now)){
     const dt=lastTime?clamp((now-lastTime)*.001,0,.085):.016
     lastTime=now;frame(dt);trip.capture(f);if(!trip.focus.active){trip.tools.update();trip.remarks(dt)}
   }
   requestAnimationFrame(loop)
 }
 plan();frame(0)
 requestAnimationFrame(loop)
 if(new URLSearchParams(location.search).get('walk')==='1')command('walk')
 trip.tools.arrival();trip.tools.update()
 if(params.get('fair')==='1')installHome(stage,{
   suspend(){
     // A click immediately after Send can fall before the requested frame.
     if(trip.chat.shot.finish){frame(0);trip.capture(f)}
     keys.clear();drag=null;ui.reset();trip.pauseControls()
     sound.pauseGame(true)
     return {mode:trip.active?'walk':'flight',place:trip.spot,form:sky.wardrobe.id}
   },
   resume(mode,outfit,climate){
     if(climate)trip.applyClimate(climate)
     if(outfit&&outfit!==sky.wardrobe.id)sky.wardrobe.change(outfit)
     lastTime=0
     sound.pauseGame(false)
     if(typeof mode==='string'&&mode.startsWith('night/'))trip.visitNight(mode.slice(6))
     if(mode==='walk'&&!trip.active)command('walk')
     if(mode==='flight'&&trip.active)trip.depart()
   }
 })
 addEventListener('pagehide',e=>{if(!e.persisted)sky.town.dispose()})
 return sky.wardrobe
}
