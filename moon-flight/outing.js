import {nightNote,nightProgress,noteAction} from './town/night-note.js'
import {loopRoute} from './loop/session.js'
import {returnFromTour} from './fair/position.js'
import {Fugetsu} from './fugetsu.js'
import {destinations} from './fair/bulletin.js'
import {NightMarket} from './town/night-market.js'
import {ShootingRange} from './town/range.js'
import {StreetMarket} from './town/market.js'
import {RiverBoats} from './social/boats-ui.js'
import {StreetGuide} from './town/guide-strip.js'
import {StreetPlay} from './town/outdoors.js'
import {nearBridgeKnot} from './revel/friend-marks.js'
import {touchBell} from './fair/teabells.js'
import {trialAt} from './passage.js'
import {Stroll} from './grounds.js'
import {visits} from './album.js'
import {project,touchesPilot} from './sky.js'
import {coords,flat,clamp} from './sim.js'
import {liveGestures as responses} from './gestures.js'
import {syncPoses,choosePose} from './motion/pose-bar.js'
import {roofHint} from './motion/roof-walk.js'
import {icon as I} from './foil.js'
import {el} from './hud.js'
import {button,heading,manual} from './nightui.js'

const key=(name,val)=>{const q=el(name);if(q.textContent!==val)q.textContent=val}
const unit=d=>d>10?Math.round(d)+' m':d.toFixed(1)+' m'
export class Outing{
 get motion(){
   return this.env.inAir()||this.env.flightPhoto?.()?this.env.pilot.motion:this.trip.motion
 }
 constructor(env){
   this.env=env
   this.trip=new Stroll(env.sky)
   this.visits=visits()
   this.next=0
   this.go=el('goSpot').querySelector('span')
   this.title=el('whereAmI').querySelector('strong')
   this.needle=el('walkHud').querySelector('.needle')
   this.label=el('lampLabel');this.seal=el('walkSeal')
   this.course=-1
   this.tea=new Fugetsu(this)
   this.pond=new NightMarket(this)
   this.range=new ShootingRange(this)
   this.market=new StreetMarket(this)
   this.play=new StreetPlay(this)
   this.boats=new RiverBoats(this)
   this.guide=new StreetGuide(this)
   this.shortcuts=el('walkShortcuts')
 }
 visitNight(door){
   if(door==='angling')return this.pond.line.start()
   if(door==='starfish')return this.pond.line.start('roof','tea')
   if(loopRoute(door))return this.loop.open(door)
   if(door!=='nightnote')return
   const data=this.tea.world.data,tip=nightNote(nightProgress(data),this.market.weather)
   const action=noteAction(data,tip)
   if(loopRoute(action.split('/')[0]))return this.loop.open(action)
   return this.pond.line.command(...action.split(':')).catch(err=>this.tea.error(err.message))
 }
 start(course,landing){
   const w=this.trip
   if(this.course!==course){
     this.course=course
     if(course===1)w.place(w.list[7].p,90)
     else if(course===2)w.place([0,.7],0)
     else w.place([0,-16],180)
   }
   const params=new URLSearchParams(location.search)
   const first=!this.entered&&params.get('fair')==='1'
   const via=first?params.get('via'):null
   if(first&&!landing&&via!=='pond'&&via!=='starfish'&&via!=='angling'&&via!=='range'&&!this.market.has(via)&&!returnFromTour(w)){
     const stop=via==='tearoom'?this.tea.points.gate:via==='tea'?(this.tea.target||w.list.find(s=>s.id==='sakura')):w.list.find(s=>s.id===via)
     if(via==='tea'&&this.tea.open)this.tea.greeted=this.tea.host
     if(stop)w.place(stop.p,stop.yaw)
     else w.place([0,-16],180)
   }
   if(landing){
     const {p,yaw,roof,viewYaw}=landing
     if(roof?.standOnly)roof.name=this.env.sky.locationTitle(roof.p)+'瓦顶'
     w.place(p,yaw,roof,viewYaw)
     w.land()
   }
   this.mark()
   this.hideTray()
   this.displaySound()
   this.seal.hidden=true
   this.notice=0
   this.pond.start()
   this.boats.enter()
   if(via==='shore'&&!landing)this.play.command('shore')
   else if(via==='pond'&&!landing)this.pond.arrive('stall')
   else if(!landing&&(via==='angling'||via==='starfish'))this.visitNight(via)
   else if(via==='range'&&!landing)this.range.arrive()
   else if(this.market.has(via)&&!landing)this.market.arrive(via)
   else this.show()
   if(via&&!landing){
     if(via==='nightnote'||loopRoute(via))this.visitNight(via)
     else if(['streets','cards','wild'].includes(via))this.tea.run('bag/'+via)
     else if(via==='collage')this.field.post.command('collage').catch(err=>this.tea.error(err.message))
     else if(via==='adventures')this.adventures.open()
     else if(via==='encounters')this.vignettes.open()
     else if(via==='parcel')this.tea.run('bag/snacks')
     else if(via==='boats')this.boats.jump()
     else if(via==='friends')this.tea.friends.directory()
     else if(Object.hasOwn(destinations,via))this.field.visit(destinations[via])
   }
   if(via==='tearoom'&&!landing){
     this.env.say(this.tea.open?'風月間北门　·　进门找店主聊聊，茶席就在窗边。':
       this.tea.hasFlower?'風月間北门　·　按 E 送上樱枝。':'風月間北门　·　按 E 叩门，听听店主的邀约。',5500)
   }
   if(via==='tea'){
     const tea=this.tea
     const text=tea.open?'按 E 和店主玩桌游。轻触窗边的风铃或点心，回味上一桌。':
       tea.hasFlower?'按 E 把樱枝送给店主，一起入席。':
       tea.available?'打开「风月间」，带一枝夜樱去茶室，看看桌上留下了什么。':'按 E 摇落夜樱，带一枝去茶室，看看桌上留下了什么。'
     this.env.say(text,5100)
   }
   const sample=!this.entered&&trialAt(params)
   if(sample)this.previewScene(sample)
   else if(!this.entered&&params.get('cast')==='1')this.tea.editor.gallery()
   else if(!this.entered&&params.get('friends')==='1')this.tea.friends.directory()
   this.entered=true
 }
 async previewScene({model,visitor,spot,action}){
   const {tea}=this
   tea.friends.directory()
   el('strideSpot').value=spot
   await tea.run(model?'parade/'+model:'parade')
   if(!tea.editor.trial)return
   if(visitor){
     el('visitorCast').value=visitor
     await tea.run('show3D')
     if(tea.editor.trial?.body3D!==visitor)return
   }
   if(action)await tea.run(action)
 }
 show(){
   el('walkHud').hidden=false
   const w=this.trip
   const ratio=innerWidth/innerHeight
   this.frame=w.frame(ratio)
   this.tea.frame(this.frame,ratio)
   this.market.snacks.frame(this.frame)
   this.range.frame(this.frame,ratio)
   this.market.frame(this.frame,ratio)
   this.env.sky.seating.frame(this.frame)
   this.adventures.decorate(this.frame,w.time)
   this.market.environment(w.p,false)
   this.focus?.frame(this.frame)
   this.env.sky.render(this.frame,w.time)
   if(this.adventures.active){this.adventures.render();return}
   this.market.locate()
   if(!this.range.active&&!this.market.active)this.update()
 }
 knot(dt){
   const {trip:w,env,trail}=this
   const near=nearBridgeKnot(this.market.data.food,w.p)
   if(!near||!env.sound.enabled||document.hidden){
     this.echo=0
     if(!near)this.atKnot=false
     return
   }
   if(!this.atKnot){
     this.atKnot=true
     if(w.time<(this.nextChime||0))return
     this.nextChime=w.time+5
     this.echo=.56
     trail.sounds.play('harbour',3)
   }else if(this.echo>0&&(this.echo-=dt)<=0)trail.sounds.play('harbour',5)
 }
 displaySound(){
   const {sound,root}=this.env,b=root.querySelector('[data-night="sound"]')
   b.innerHTML=I(sound.enabled?'sound':'mute',18)
   b.setAttribute('aria-pressed',String(sound.enabled))
 }
 get name(){
   const w=this.trip
   return w.roof?.name||w.nearby(3.5)?.name||this.env.sky.locationTitle(w.p)||'月读'
 }
 mark(){
   const count=this.trip.list.filter(s=>this.visits.record[s.id]?.count).length
   key('visitCount',count+' / '+this.trip.list.length)
   return count
 }
 hideTray(){el('gestures').hidden=true}
 nearest(){
   const w=this.trip
   return w.list.reduce((a,s)=>flat(w.p,s.p)<flat(w.p,a.p)?s:a)
 }
 move(s,direct=false){
   this.env.close()
   const w=this.trip
   if(direct){
     w.place(s.p,s.yaw);this.seal.hidden=true
     this.env.say('抵达'+s.name+' · 按 E '+(s.verb||this.tea.verb))
   }else if(s===this.tea.here||w.nearby()===s)this.act()
   else if(!w.walkTo(s.p,s.verb?s:{...s,verb:s===this.tea.points.room?'与店主交谈':'送上樱枝'}))this.env.say('步道不通，可以从手帐直达')
   this.update()
 }
 giftReady(site,room){
   // Keep the eight stamp points and the first tea delivery available.
   return !site&&(!room||this.tea.open&&room===this.tea.points.room)&&this.market.snacks.canGive
 }
 act(){
   const w=this.trip,s=w.nearby()
   if(w.roof){
     if(w.roof.standOnly)return this.env.shoot()
     if(this.loop?.invite())return
     this.command('stance',w.motion.holding?'stand':'sit_ledge')
     return
   }
   if(w.destination){w.stop();this.env.say('停在这里',800)}
   else if(this.tea.guestPrompt)return this.tea.replyToGuest()
   else if(this.market.snacks.conversation){
     if(this.market.snacks.continuing)this.market.snacks.next()
     else this.tea.dismiss()
     return
   }
   else if(this.loop?.invite()||this.market.act()||this.range.act()||this.pond.act()||this.play.act()||this.wall.act()||!this.tea.here&&this.boats.open())return
   else if(this.giftReady(s,this.tea.here)&&this.market.snacks.offer())return
   else if(this.tea.here)this.tea.run('meet')
   else if(!s&&(this.tea.visitor||this.tea.friends.nearest))this.tea.run('chat',this.tea.visitor||this.tea.friends.nearest)
   else if(s)this.atLandmark(s)
   else if(this.market.snacks.canBite)this.market.snacks.bite()
   else this.move(this.tea.hasFlower?this.tea.target:this.nearest())
   this.hideTray()
 }
 atLandmark(s){
   if(s.id==='wish'){
     this.env.page('wish',heading('花灯街 · 系上愿笺')+
       `<form id="makeWish">
         <label for="myWish">想在这里留下一句话吗？</label>
         <input id="myWish" autocomplete="off" maxlength="46" placeholder="愿今晚的风带来好消息">
         <small>最多 46 个字，随手帐保存在本机。留空可以直接系笺。</small>
         <button type="submit" class="goldBtn">${I('star',16)}系上愿笺</button>
       </form>`)
     const input=el('myWish')
     input.value=this.visits.record.wish?.wish||''
     el('makeWish').onsubmit=e=>{e.preventDefault();const text=input.value.trim();this.env.close();this.stamp(s,text)}
     input.focus()
   }else this.stamp(s,'')
 }
 stamp(s,wish){
   if(this.tea.speaker?.site||this.tea.speaker?.companion)this.tea.dismiss()
   const {sound,say}=this.env,w=this.trip
   const past=this.visits.record[s.id]?.count||0
   say()
   const saved=this.visits.stamp(s,wish)
   if(saved)window.dispatchEvent(new CustomEvent('moon:clear',{detail:{mode:'walk',id:s.id,title:s.name,stars:1}}))
   w.interact(s,past,wish)
   if(s.id==='fireworks')this.env.sky.town.sightPulse?.({key:'stage_firework_fox',p:w.p})
   const n=this.mark()
   sound.play(!past&&n===w.list.length?'finish':s.sound,past%4)
   this.seal.querySelector('span').textContent=s.seal
   const title=!past?(n===w.list.length?'八景集齐':'新印记  '+n+' / '+w.list.length):s.name+' · 第 '+(past+1)+' 次'
   this.seal.querySelector('small').textContent=title
   this.seal.querySelector('b').textContent=wish||s.verb
   this.seal.querySelector('[data-fu]')?.remove()
   if(s.id==='sakura'&&this.tea.progress===1)
     this.seal.insertAdjacentHTML('beforeend','<button class="smallGold" data-fu="take">带一枝给茶室</button>')
   const journey=this.tea.homeward
   const requested=journey.destination===s.id&&['glow','river','chime'].includes(s.id)
   if(requested)this.seal.insertAdjacentHTML('beforeend','<button class="smallGold" data-fu="attend/'+s.id+'">'+
     (journey.next==='glow'?'听旅伴的邀约':'问问旅伴')+'</button>')
   this.seal.hidden=false
   this.notice=w.time+(requested?5:3.2)
   this.tea.friends.companion.celebrate(s)
   if(!saved)say('手帐仅在本页保留',3500)
 }
 book(){
   const w=this.trip,n=this.mark()
   const content=w.list.map(s=>{
     const d=flat(w.p,s.p),item=this.visits.record[s.id]
     const count=item?.count,here=s===w.nearby()
     return `<section class="stampCard ${count?'stamped':''}">
       <div class="spotHeader">
         <b>${s.seal}</b><div><h3>${s.name}</h3>
         <small>${here?'就在这里':unit(d)}${count?'　已留印 '+Number(count)+' 次':''}</small></div>
       </div>
       <p data-story="${s.id}">${count?s.note:s.verb}</p>
       <div>${button('go/'+s.index,here?'star':'walk',here?s.verb:'步行前往',here?s.verb:'沿步道前往','smallGold')}
         ${here?'':button('jump/'+s.index,'','直达','直接到达','smallBtn')}</div>
       </section>`
   }).join('')
   this.env.page('book',heading('夜游手帐','close',n+' / '+w.list.length+'  枚印记')+
     '<button class="fuBook" data-fu="bag"><b>物品栏</b><span>交接道具 · 旅伴信物 · 水战装备</span><small>'+this.tea.friends.total+' / 16　›</small></button>'+this.tea.summary()+this.tea.homeward.link()+this.tea.friendLink()+this.focus.link()+'<p class="albumHint">'+(n===w.list.length?'八景印记已经集齐，重访时可以再拍一张留念。':'抵达后点亮当地的灯笼，留下一枚印记。')+'</p><div class="stampGrid">'+content+'</div>')
   const note=this.visits.record.wish?.wish
   if(note)el('nightPage').querySelector('[data-story="wish"]').textContent='「'+note+'」'
 }
 command(k,arg){
   const {page,say,sound,toggleSound}=this.env,w=this.trip
   if(k==='help')return page('help',manual())
   if(k==='book')return this.book()
   if(k==='bag')return this.tea.run('bag')
   if(k==='talk'){
     const tea=this.tea,who=tea.visitor||tea.friends.nearest
     if(tea.rare)return tea.run('chat',tea.rare)
     if(tea.here)return tea.run('meet')
     if(who)return tea.run('chat',who)
     const site=w.nearby()
     return tea.run(site?'find/'+site.id:'friends')
   }
   if(k==='go'||k==='jump')return this.move(w.list[Number(arg)],k==='jump')
   if(k==='act')return this.act()
   if(k==='sound'){toggleSound();this.displaySound();return}
   if(k==='face'){w.resetView();return}
   if(k==='stance'||k==='faceMood'||k==='preview'){
     const message=choosePose(w.motion,k,arg,this.env.sky)
     if(message)say(message,k==='stance'&&arg==='sit_ledge'?2300:1100)
     syncPoses(el('gestures'),w.motion)
     return
   }
   if(k==='gesture'&&!arg){
     const t=el('gestures')
     t.hidden=!t.hidden
     if(!t.hidden)syncPoses(t,w.motion)
     return
   }
   if(k!=='gesture')this.hideTray()
   if(k==='gesture'||k==='greet'){
     if(this.env.sky.seating.active)return say('坐下后会自己晃脚、捧茶或挥动仙女棒。')
     const [id,name]=arg?responses.find(q=>q[0]===arg):responses[this.next++%responses.length]
     w.gesture(id);say(name,1300);sound.play('pick')
     this.tea.street.mirror(id)
     if(id==='wave')this.vignettes.action('wave')
     if(id==='wave')for(const key of ['wish_peace_imp','river_heart_whales'])this.env.sky.town.sightPulse?.({key,p:w.p})
     if(id==='clap')this.env.sky.town.sightPulse?.({key:'stage_firework_fox',p:w.p})
   }
 }
 hit(x,y){
   this.hideTray()
   const w=this.trip,{sky,say}=this.env,v=sky.view
   if(!v)return
   const u=x/innerWidth,t=y/innerHeight,z=sky.distanceAt(u,t)
   const delta=(u*2-1)*v.invl[0],height=(1-t*2)*v.invl[1]
   const ray=v.F.map((n,i)=>n+delta*v.R[i]+height*v.U[i])
   const p=v.eye.map((n,i)=>n+z*ray[i])
   if(w.roof){
     if(touchesPilot(v,this.frame.hero,x,y))this.command('greet')
     else say(w.roof.standOnly?'在瓦顶原地观景 · P 取景 · B 起飞':'WASD 小步移动 · B 离顶起飞',1700)
     return
   }
   if(!this.tea.editing){
     if(this.market.tap(x,y,z)||this.range.tap(x,y,z)||this.play.tap(x,y,z,ray)||this.boats.click(x,y,z)||this.wall.hit(v.eye,ray,z))return
     if(touchBell(this.tea,project,x,y,z))return
     const npc=sky.decor.hit(p,this.frame.cam)
     if(npc){this.tea.run('chat',npc);return}
     if(this.pond.tap(x,y,z))return
     if(this.env.tools.tap(x,y))return
     if(touchesPilot(v,this.frame.hero,x,y)){this.command('greet');return}
   }
   if(!Number.isFinite(z)||z>76){say('点一下近处的路面，或在手帐里选择目的地');return}
   if(this.tea.editing){
     if(p[2]<-2||p[2]>60||p[0]<-110||p[0]>112||p[1]<-105||p[1]>250)return say('请点近处的地面')
     this.tea.editor.position(...p);return
   }
   if(flat(p,w.p)<.32){w.stop();return}
   const snap=w.list.find(s=>flat(s.p,p)<1.21&&Math.abs(s.p[2]-p[2])<1.5)
   if(snap){this.move(snap);return}
   if(!w.walkTo(p.slice(0,2)))say('这里没有步道，试试脚下的路面')
 }
 zoom(k){
   const w=this.trip
   w.range=clamp(w.range*k,1.84,8)
 }
 // Both markers use their bottom centre as anchor. Leave the shortcut
 // column and the touch controls tappable as the camera travels past them.
 labelY(x,y,other){
   let low=94,high=innerHeight-76
   const crosses=r=>r.width&&r.left<x+72&&r.right>x-72
   if(y<Math.max(340,innerHeight*.39))for(const box of [
     this.shortcuts,this.seal.hidden?this.tea.tag:this.seal,el('cityDock'),el('cityJoin')
   ]){
     if(!box||box.hidden)continue
     const r=box.getBoundingClientRect()
     if(crosses(r))low=Math.max(low,r.bottom+40)
   }
   if(Math.max(low,y)>innerHeight-310)for(const box of [el('touchWheel'),el('walkFocus'),el('waterStrip')]){
     if(!box||box.hidden)continue
     const r=box.getBoundingClientRect()
     if(crosses(r))high=Math.min(high,r.top-7)
   }
   if(low>high)return null
   const at=clamp(y,low,high)
   if(!other||other.hidden)return at
   const r=other.getBoundingClientRect()
   if(!crosses(r)||at<r.top-6||at>r.bottom+39)return at
   if(r.top-7>=low)return r.top-7
   return r.bottom+40<=high?r.bottom+40:null
 }
 update(){
   const w=this.trip,range=this.market.focus()||this.range.focus(),pond=range?null:this.pond.focus()
   const activity=pond||range?null:this.play.focus(),wall=pond||range||activity?null:this.wall.near()
   const local=pond||range||activity||wall?null:this.tea.here
   this.play.update(activity)
   const boat=activity||range||pond||local||wall?null:this.boats.near()
   const site=w.nearby(),s=range||pond||activity||wall||local||boat||site,goal=w.destination
   const gift=!goal&&!range&&!pond&&!activity&&!wall&&!boat&&this.giftReady(site,local)
   const aim=goal?.spot||s||(this.tea.hasFlower?this.tea.target:this.nearest())
   const d=flat(w.p,aim.p)
   const here=w.roof?.name||range?.name||pond?.name||(activity?.chair?activity.name:activity?.shore?'鸟居东岸':null)||wall?.name||local?.name||boat?.name||this.name
   const facing='rotate('+Math.round(-w.yaw)+'deg)'
   if(this.needle.style.transform!==facing)this.needle.style.transform=facing
   if(this.title.textContent!==here)this.title.textContent=here
   const visitor=!s&&!goal&&(this.tea.visitor||this.tea.friends.nearest)
   const text=this.tea.guestPrompt||this.market.snacks.conversation||(gift?'打开礼袋 · 确认赠礼':visitor?'与'+(visitor.site?visitor.name:visitor.label||'旅人')+'交谈':goal?'停步 · '+(goal.spot?.name||'前往落点')+' '+unit(w.left):s?(local?this.tea.verb:s.verb):this.market.snacks.canBite?'尝一口':'前往'+aim.name+' · '+unit(d))
   const cue=this.loop?.near()?.label||(w.roof?roofHint(w):text)
   if(this.go.textContent!==cue)this.go.textContent=cue
   const roofMode=w.roof?.standOnly?'tile':w.roof?'walk':''
   if(this.onRoof!==roofMode){
     this.onRoof=roofMode
     const hud=el('walkHud')
     hud.toggleAttribute('data-roof',!!roofMode)
     hud.querySelector('.roofKeys').hidden=roofMode!=='walk'
     hud.querySelector('.tileKeys').hidden=roofMode!=='tile'
     hud.querySelector('#whereAmI small').textContent=roofMode==='tile'?'原地观景':'月读漫步'
     this.guide.update(true)
   }
   const chat=!!(s||visitor),label=this.shortcuts.firstElementChild
   if(label.dataset.chat!==String(chat))label.dataset.chat=String(chat)
   const talk=this.tea.rare?'来客 · C':chat?'交谈 · C':'找旅伴'
   if(label.querySelector('span').textContent!==talk)label.querySelector('span').textContent=talk
   el('goSpot').classList.toggle('nearby',(!!s||gift||!!visitor)&&!goal)
   this.seal.hidden=w.time>this.notice||!w.event||this.tea.editing
   this.tea.update()
   this.pond.update(pond)
   this.market.snacks.update()
   this.guide.update()
   const pos=activity?.aim||pond?.aim||wall?.aim||boat?.aim||coords(aim.p,aim.yaw,.13,.76,1.4)
   const showLabel=!this.frame.party&&!w.roof&&!wall&&!range&&!this.env.sky.seating.active&&(!activity||activity.shore==='shell')&&(!pond||pond.key==='stall'&&!this.pond.data.bag)
   const q=showLabel&&d<19&&!goal&&w.event?.spot!==aim?project(this.env.sky.view,pos):null
   const b=this.label,cur=this.frame.hero,center=q?project(this.env.sky.view,[...cur.p.slice(0,2),cur.p[2]+.49]):null
   const h=innerHeight
   b.hidden=!!this.env.sky.water?.active||!!visitor||!this.tea.words.hidden||!q||q.d<.65||q.x<53||q.x>innerWidth-53||q.y<94||q.y>h-80
   if(!b.hidden){
     b.style.left=q.x+'px'
     let y=q.y
     if(center&&Math.abs(center.x-q.x)<h*.085+39)y=Math.min(y,center.y-h*.104)
     const at=y<97?null:this.labelY(q.x,y,this.tea.friends.label)
     if(at===null){b.hidden=true;return}
     b.style.setProperty('--reach',clamp(q.y-at+18,0,136)+'px')
     b.style.top=at+'px'
     key('lampLabel',boat?boat.verb:activity?activity.verb:pond?pond.verb:aim.name+' · '+(s?'互动':unit(d)))
   }
 }
 tick(dt,input){
   const w=this.trip
   this.range.advance(dt)
   this.market.advance(dt)
   if(this.adventures.active){
     this.adventures.tick(dt,false)
     this.env.sky.decor.step(w,dt)
     this.show()
     return
   }
   const dest=w.destination?.spot
   if(dest?.invitation&&dest.id==='river'&&!w.pan&&w.left<4)
     w.pitch+=(20-w.pitch)*(1-Math.exp(-dt*3.8))
   const frozen=this.range.active||this.market.active||this.tea.editing||this.tea.busy||this.env.sky.skyDraw.active
   if(w.destination||this.range.active||this.market.active||this.tea.editing)this.env.sky.seating.cancel()
   const seated=this.env.sky.seating.tick(w,dt,frozen?{}:input)
   const info=w.tick(dt,frozen||seated?{}:input)
   this.env.sky.decor.step(w,dt)
   if(this.range.active||this.market.active){this.show();return}
   if(this.focus?.active){this.show();return}
   this.tea.friends.sound()
   this.tea.homeward.tick(dt)
   this.knot(dt)
   if(dest&&!w.destination&&flat(w.p,dest.p)<.85&&(this.play.arrived(dest)||this.market.arrived(dest)||this.range.arrived(dest)||this.pond.arrived(dest)||this.tea.arrived(dest))){
     this.show();return
   }
   if(info)this.env.say(info,2100)
   if(!w.roof&&!seated&&!this.env.sky.skyDraw.active&&!this.play.seat())this.tea.approach(dt)
   this.show()
 }
}
