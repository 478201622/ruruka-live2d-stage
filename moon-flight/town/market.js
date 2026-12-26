import {flat,blend,wrap,smooth,mix,dist} from '../sim.js'
import {marketSites,marketHit,marketCamera,marketSamples} from '../stalls/registry.js'
import {dailySign,dayKey,signCost,CAPSULE_COST} from '../stalls/omikuji.js'
import {meal} from '../fair/tray.js'
import {weatherAt,readFairSky,saveFairSky} from '../atmosphere/weather.js'
import {byId,canUse,dyes} from '../trinkets/catalog.js'
import {SnackCounter} from './snack-counter.js'
import {lotPanel,revealHand} from './lot-view.js'
import {rememberNight} from './events.js'
import {bindMarket,locateSamples} from './market-input.js'

export class StreetMarket{
 constructor(out){
   this.out=out
   this.env=out.env
   this.sky=this.env.sky
   this.w=out.trip
   this.tea=out.tea
   this.sites=marketSites(this.sky.town.paths)
   this.group='head'
   this.key=''
   this.time=0
   this.env.root.insertAdjacentHTML('beforeend',
     '<aside id="lotCard" aria-label="渡船夜市" aria-live="polite" hidden></aside><div id="lotTouch" hidden aria-hidden="true"></div>')
   this.panel=document.getElementById('lotCard')
   this.touch=document.getElementById('lotTouch')
   this.snacks=new SnackCounter(out,{
     leave:()=>this.leave(),go:()=>this.arrive('snack'),
     afterBuy:({slot})=>{
       if(slot!=='held')return
       this.freshServing=true
       this.sky.water.stow()
       this.sky.wardrobe.hold('free',true)
     },
     pulse:({id})=>this.sky.town.marketPulse({key:'snack',item:id}),
     afterBite:meal=>{
       this.sky.biteSnack(meal)
       if(meal.bites===3)this.restore=true
     }
   })
   this.sync()
   rememberNight(this.tea.world)
   bindMarket(this)
 }
 // Keep the calendar in sync after either of the two in-town season menus.
 // A newly called tide gets its normal expiry instead of a permanent lock.
 afterWorldChange(event){
   if(event.type==='purse'){
     if(event.op==='tide')saveFairSky(null)
     if(event.op==='season'&&this.preference)saveFairSky({...this.preference,season:this.data.season})
   }else if(event.type==='undo'&&Object.hasOwn(event,'fairSky'))saveFairSky(event.fairSky)
   else if(event.type==='undo'&&this.preference){
     saveFairSky(this.data.weather.lock?null:{...this.preference,season:this.data.season})
   }else if(event.type==='reset'||event.type==='import')saveFairSky(event.fairSky||null)
   this.sync()
 }
 fromTitle(value){
   saveFairSky(JSON.parse(value))
   this.tea.world.refreshClimate()
   this.sync()
 }
 get active(){return !!this.key}
 get data(){return this.tea.world.data.purse}
 get site(){return this.sites[this.key]}
 has(k){return Object.hasOwn(this.sites,k)}
 sync(){
   const p=this.data
   this.day=dayKey()
   this.preference=readFairSky()
   const weather=weatherAt(p.weather,Date.now(),this.preference)
   this.fixedSky=this.preference&&this.preference.mode!=='auto'
   this.sky.setWeather?.(weather)
   this.sky.setSeason?.(p.season)
   if(weather!==this.weather)this.weatherHidden=false
   else if(weather==='fox_rain'&&this.applied?.hand&&!p.hand||
           weather==='tears'&&this.applied?.aura&&!p.aura)this.weatherHidden=true
   this.weather=weather
   this.hasGuest=this.tea.world.data.pond.tank.some(f=>f.species==='star')&&!!(p.parlor.dish||meal().last)
   this.dress()
   this.sign=dailySign(p,this.day)?.id||''
   this.item=this.snacks.id
   this.sky.town.setMarket({active:this.key,item:this.item,fortune:this.sign,count:this.sign?p.lot.today:0})
   this.out.play?.sync()
 }
 // Climate accessories are on loan for one weather spell. Never issue an item,
 // alter the player's grip or displace food, a fish bag or an equipped charm.
 dress(){
   const p=this.data,{water,wardrobe,snacking}=this.sky,blocked=this.weatherHidden
   const hand=p.hand||(!blocked&&this.weather==='fox_rain'&&!p.food.held&&!snacking&&
     !this.tea.world.data.pond.bag&&!water.active&&wardrobe.grip==='free'?'paper_umbrella':'')
   const aura=p.aura||(!blocked&&this.weather==='tears'?'tear_ripple':'')
   if(p===this.applied&&hand===this.hand&&aura===this.aura)return
   this.applied=p;this.hand=hand;this.aura=aura
   this.sky.setPrizes({...p,hand,aura,food:p.food.held,dye:p.lot.dye})
 }
 environment(p,air){
   const {town,wardrobe,water,rod}=this.sky
   const shot=water.count,spell=rod.active
   if(!this.out.range.active&&!this.active){
     if(this.lastJet!=null&&shot>this.lastJet)town.sightPulse?.({key:'rainbow_sprayer',p})
     if(spell?.id==='shine'&&!spell.gallery&&spell.time>=2.26&&spell!==this.lastShine){
       this.lastShine=spell
       if(spell.target)this.out.vignettes.action('shine',spell.target)
       town.sightPulse?.({key:'gate_owl',p})
     }
   }
   this.lastJet=shot
   if(air&&!this.wasAir&&wardrobe.id==='daily')town.sightPulse?.({key:'crane_chase',p})
   this.wasAir=air
   this.dress()
   town.setSights({form:wardrobe.id,held:!water.active&&wardrobe.grip==='free'&&!wardrobe.showing(this.data.hand)?this.data.food.held?.id||'':'',
     fortune:this.sign,weather:this.weather||'clear',season:this.data.season,hasGuest:this.hasGuest,p,air})
   this.out.field?.track(p,air)
   const blocked=this.out.adventures?.active||this.sky.seating.active||this.sky.skyDraw.active||!!this.out.trail.run||
     !!document.querySelector('#modal[open],#outfitPanel:not([hidden])')
   this.out.vignettes.tick(this.interval||0,p,air,blocked)
   this.interval=0
 }
 focus(){
   const w=this.w
   if(this.tea.editing||w.actor.aboard||this.out.range.active)return null
   for(const s of Object.values(this.sites)){
     if(Math.abs(w.p[2]-s.p[2])>1.1||flat(w.p,s.p)>s.r)continue
     const p=this.data
     s.verb=s.key==='fortune'?(this.sign?'查看今日御神签':'御神签 · 首签免费'):
       s.key==='capsule'?(p.capsule?'星轨扭蛋 · 有券可用':'星轨扭蛋 · 查看奖池'):
       p.snack?'祭典小吃 · 有券可用':'祭典小吃 · 看菜单'
     return s
   }
   return null
 }
 tap(x,y,depth){
   const site=this.focus()
   if(!site||this.w.destination||!marketHit(site,this.sky.view,x/innerWidth,y/innerHeight,depth))return false
   return this.act()
 }
 arrive(key,walk=false){
   if(!this.has(key))return
   if(this.active)this.leave()
   if(this.env.inAir())this.env.enterWalk()
   this.env.close();this.tea.dismiss();this.out.hideTray()
   const s=this.sites[key],w=this.w
   if(walk&&flat(w.p,s.p)>.65&&w.walkTo(s.p,s)){
     this.env.say('沿街去'+s.name+'，按 E 可以停步。')
     return
   }
   w.place(s.p,s.facing)
   this.arrived(s)
   this.out.show()
 }
 align(s){
   const w=this.w
   w.facing=s.facing;w.viewYaw=s.yaw;w.pitch=s.pitch
   w.range=s.range;w.watchFrom=w.p.slice()
 }
 arrived(s){
   if(!this.has(s?.key)||s.id!==this.sites[s.key].id)return false
   this.align(s)
   this.env.say('按 E 或点摊位，'+(s.key==='fortune'?'摇签筒看今日运势。':s.key==='capsule'?'转一枚星轨扭蛋。':'挑选自己吃或送给旅伴的小吃。'),2850)
   return true
 }
 act(){
   const s=this.focus()
   if(!s)return false
   if(this.active||this.tea.busy||this.sky.wardrobe.pending||this.sky.snacking)return true
   this.env.close();this.env.say();this.out.hideTray();this.tea.dismiss()
   this.ease()
   this.w.place(s.p,s.facing)
   this.align(s)
   this.w.landing=null
   this.key=s.key
   this.samples=marketSamples(s)
   this.env.stage.dataset.market=this.key
   this.allowAt=performance.now()+280
   this.phase='ready'
   if(this.key==='snack'){
     this.snacks.open()
     if(this.reserve){
       this.snacks.command('pick:'+this.reserve.id)
       this.snacks.command('slot:'+this.reserve.slot)
       this.reserve=null
     }
   }else if(this.key==='fortune'&&!this.sign)this.env.night?.('nightOmikuji02')
   this.sync()
   this.paint()
   this.out.show()
   return true
 }
 paint(){
   this.panel.hidden=!this.active||this.key==='snack'
   if(!this.panel.hidden)this.panel.innerHTML=lotPanel(this.key,this.data,this.phase,this.sky.wardrobe.id,this.tea.world.warning)
 }
 leave(){
   if(!this.active)return
   if(this.tea.busy){this.leaving=true;return}
   this.ease()
   this.align(this.site)
   if(this.snacks.active){
     this.snacks.close()
     // Let the walking turn finish naturally. The next movement input
     // overrides this glance, and a packed gift leaves the heading alone.
     if(this.freshServing&&this.data.food.held)this.w.facing=wrap(this.w.viewYaw+147)
     this.freshServing=false
   }
   this.key=''
   this.pointer=null
   delete this.env.stage.dataset.market
   this.env.stage.removeAttribute('data-picking')
   this.panel.hidden=this.touch.hidden=true
   this.panel.replaceChildren()
   this.sync()
   this.out.show()
 }
 advance(dt){
   this.interval=dt
   this.time+=dt
   if(this.slide&&(this.slide.age+=dt)>.32)this.slide=null
   if(this.leaving&&!this.tea.busy){this.leaving=false;this.leave()}
   if(this.restore&&!this.sky.snacking){
     this.restore=false
     const {water,wardrobe}=this.sky
     if(!water.active&&!this.data.hand&&!this.data.food.held&&!this.tea.world.data.pond.bag&&wardrobe.grip==='free')
       wardrobe.hold(wardrobe.preferredGrip,true)
   }
   if(this.active&&this.item!==this.snacks.id)this.sync()
   if(this.time>=(this.midnightCheck||0)){
     this.midnightCheck=this.time+1
     const nextDay=this.day!==dayKey()
     if(nextDay||this.weather!==weatherAt(this.data.weather,Date.now(),this.preference)){
       this.sync()
       const renew=nextDay&&this.key==='fortune'&&!this.sign
       if(renew)this.phase='ready'
       this.paint()
       if(renew)this.tell('新的一天到了，第一签免费。')
     }
   }
   if(this.active&&this.phase==='opening'&&this.time>=this.reveal){
     this.phase='won'
     if(this.key==='fortune')this.env.night?.('nightOmikuji01')
     else if(this.newTrinket)this.env.night?.('nightGacha02')
     this.paint()
   }
 }
 frame(f,aspect){
   if(this.active)f.cam=marketCamera(this.site,aspect)
   if(!this.slide)return
   const {cam:a,age}=this.slide,b=f.cam,dyaw=wrap(b.yaw-a.yaw)
   if(Math.abs(dyaw)>46||dist(a.p,b.p)>4){this.slide=null;return}
   const u=smooth(age/.32)
   f.cam={...b,p:blend(a.p,b.p,u),yaw:a.yaw+dyaw*u,pitch:mix(a.pitch,b.pitch,u),fov:mix(a.fov,b.fov,u)}
 }
 ease(){
   const cam=this.out.frame?.cam
   if(cam&&!matchMedia('(prefers-reduced-motion: reduce)').matches)this.slide={cam,age:0}
 }
 locate(){
   if(this.active)locateSamples(this)
 }
 tell(text){
   const note=this.panel.hidden?document.querySelector('#nightPage[open] .fuError'):this.panel.querySelector('.lotNote')
   if(note)note.textContent=text
   else this.env.say(text,2800)
 }
 defaultAction(){
   if(this.tea.busy||this.key==='snack'||performance.now()<this.allowAt)return
   if(this.phase==='won')return this.leave()
   if(this.phase!=='ready')return
   this.command(this.key==='fortune'?'sign':this.data.capsule?'spin:capsule':'spin:coins')
 }
 async buy(op,pay){
   if(this.tea.busy||this.phase==='opening'||this.key!==(op==='sign'?'fortune':'capsule'))return
   if(op==='spin'&&this.phase!=='ready')return
   const p=this.data,day=dayKey(),roll=Math.random(),sign=op==='sign'
   const cost=sign?signCost(p,day):pay==='capsule'?0:CAPSULE_COST
   if(p.coins<cost)return this.tell(sign?'明天首签仍免费。':'射靶上排的代用币可以换一枚扭蛋。')
   this.tea.busy=true
   try{
     const seq=sign?p.lot.total:p.lot.spins
     if(!await this.tea.commit({type:'purse',op,seq,day,roll,cost,pay})){
       this.paint()
       return this.tell('记录已变，请重新选择。')
     }
     this.phase='opening'
     this.newTrinket=!sign&&!p.owned.includes(this.data.lot.last)
     if(!sign)this.env.night?.('nightGacha01')
     this.sync()
     this.sky.town.marketPulse({key:this.key,fortune:this.sign,item:sign?this.sign:this.data.lot.last})
     this.reveal=this.time+(sign?1.12:1.35)
     this.paint()
   }catch(error){this.tell(error.message)}
   finally{this.tea.busy=false}
 }
 async wear(op,id){
   const p=this.data,t=byId[id],{wardrobe,water}=this.sky
   if(op==='wear'&&(!t||!p.owned.includes(id)||id==='mint_cone'))return
   if(this.tea.busy||wardrobe.pending)return
   const slot=t?.slot,take=op==='dye'||p[slot]!==id
   this.tea.busy=true
   try{
     if(take&&t&&!canUse(t,wardrobe.id)&&!await wardrobe.change(t.form==='shadow'?'shadow':'white'))
       return this.tell('造型还在准备中，请稍后再试。')
     if(!await this.tea.commit({type:'purse',op,slot,id:take?id:''}))return
     if(take&&slot==='hand'){water.stow();wardrobe.hold('free',true)}
   }catch(error){return this.tell(error.message)}
   finally{this.tea.busy=false}
   this.leave();this.env.close()
   if(take&&!this.env.inAir())this.w.facing=this.w.viewYaw+154
   const hidden=slot==='hand'&&(p.food.held||this.tea.world.data.pond.bag)
   this.env.say(op==='dye'?'饰品色调 · '+(dyes[id]||'原色'):!take?'已收起'+t.name:
     hidden?'已选中'+t.name+'，手里腾空后展示。':'已装备'+t.name+'，按 P 近看。',3100)
 }
 command(code){
   const [action,arg]=code.split(':')
   if(action==='leave')return this.leave()
   if(this.tea.busy)return
   if(action==='sign'||action==='spin')return this.buy(action,arg)
   if(action==='reveal')return revealHand(this,arg)
   if(action==='wear'||action==='dye')return this.wear(action,arg)
   if(action==='again'){
     this.phase='ready';this.allowAt=performance.now()+300
     return this.paint()
   }
   if(action==='page'||action==='book'){
     this.group=arg||(this.key==='capsule'?'pool':this.key==='fortune'?'aura':this.group)
     this.leave()
     return this.tea.run('bag/charms')
   }
   this.leave()
   if(action==='go'||action==='walk')return this.arrive(arg,action==='walk')
   if(action==='trail')return this.out.trail.start()
   if(action==='wild'||action==='cards')return this.tea.run('bag/'+action)
   if(action==='range')return this.out.range.arrive(true)
   if(action==='pond'||action==='tank')return this.out.range.command(action)
 }
}
