import {flat} from '../sim.js'
import {project} from '../sky.js'
import {heading} from '../nightui.js'
import {pondSites,pondWaterCam} from '../revel/pond-sites.js'
import {openScoop} from '../stalls/ui.js'
import {extraBubbles,nextFeed} from '../fugetsu/hosting.js'
import {riverThanks} from './purse.js'
import {bonus,dailySign,dayKey} from '../stalls/omikuji.js'
import {guide,bankPage,tankPage,watchPage} from './pond-view.js'
import {FishingVisit} from '../fishing/visit.js'
import {docks,pier} from '../fishing/sites.js'
import {aquarium,creel,residents,cups} from '../fishing/records.js'
import {WindowVisit} from '../fishing/window.js'

const venues={
 ...Object.fromEntries(Object.entries(docks).map(([id,d])=>[id,[d.name,'在这里下竿',id==='angling'?2.15:1.47]])),
 stall:['金魚すくい・蛍鱗庵','捞金鱼',2.45],
 bank:['灯籠流し桟橋','在水边放生',2.15],
 tank:['窗边鱼缸','照看金鱼',1.7],
 parade:['鱼灯巡城','招呼鱼灯',3.05]
}
const errorLine='<p class="pondError fuError" role="alert"></p>'
export class NightMarket{
 constructor(out){
   this.out=out
   this.env=out.env
   this.tea=out.tea
   this.w=out.trip
   this.dialog=document.getElementById('nightPage')
   this.badge=document.getElementById('pondGuide')
   const {sky,root}=this.env
   const spots=pondSites(sky.town.paths)
   for(const key of Object.keys(docks))spots[key]=pier(key,sky.town.paths)
   this.sites=Object.entries(venues).map(([key,[name,verb,r]])=>({...spots[key],id:'pond.'+key,key,name,verb,r}))
   this.line=new FishingVisit(this)
   this.sync()
   sky.town.onPondCall(f=>{if(f)this.reunion(f,false)},()=>this.line.returning())
   root.addEventListener('click',e=>{
     const b=e.target.closest('[data-pond]')
     if(!b||b.disabled)return
     e.stopPropagation()
     if(e.detail)b.blur()
     this.command(b.dataset.pond)
   })
 }
 get data(){return this.tea.world.data.pond}
 sync(){
   const {sky}=this.env,p=this.data
   const old=this.last
   if(p===old)return
   this.last=p
   this.line.sync()
   if(!old)return
   if(p.bag&&old.bag?.id!==p.bag.id)this.carry()
   if(!p.bag&&old.bag&&this.transient){
     this.transient=false
     if(sky.wardrobe.grip==='free'&&sky.wardrobe.preferredGrip!=='free'&&!sky.water.active&&!this.tea.world.data.purse.hand&&!this.tea.world.data.purse.food.held)
       sky.wardrobe.hold(sky.wardrobe.preferredGrip,true)
   }
 }
 carry(){
   this.transient=true
   this.env.sky.wardrobe.hold('free',true)
   if(this.focus())this.w.facing=this.w.viewYaw+(innerWidth/innerHeight<.79?46:24)
 }
 start(){
   if(this.started)return
   this.started=true
   if(this.data.bag)this.carry()
 }
 focus(){
   if(this.tea.editing||this.w.actor.aboard||this.w.roof)return null
   const {p}=this.w
   for(const s of this.sites){
     if(Math.abs(s.p[2]-p[2])>1.25||flat(s.p,p)>s.r)continue
     if(s.key==='tank'&&!this.tea.open||s.key==='parade'&&!this.line.returning())continue
     if(s.key==='stall'&&this.data.bag)return {...s,verb:'查看鱼袋'}
     if(s.key==='bank'){
       if(this.line.goal==='parade'&&this.line.fish?.where==='river')return {...s,verb:'沿河灯去重逢'}
       if(!this.data.bag&&!creel(this.data).length)return {...s,verb:'望向河面'}
     }
     if(s.key==='tank'&&(this.data.bag||!aquarium(this.data).length))return {...s,verb:'看看鱼缸'}
     return s
   }
   return null
 }
 tap(x,y,depth){
   const s=this.focus()
   if(!s||this.w.destination||s.key==='parade'||s.key==='bank'&&!this.data.bag&&!creel(this.data).length)return false
   const q=project(this.env.sky.view,s.aim)
   if(!q||depth+.65<q.d)return false
   const scale=innerHeight/(2*q.d*Math.tan(this.out.frame.cam.fov*Math.PI/360))
   const [width,height]=s.key==='tank'?[1.07,.57]:s.key==='bank'?[.86,.43]:[.56,.48]
   if(Math.abs(x-q.x)>width*scale||Math.abs(y-q.y)>height*scale)return false
   return this.act()
 }
 update(near){
   const {sky}=this.env,p=this.data
   const key=this.line.localRoof()?'sky-roof':near?.key,held=sky.wardrobe.grip==='free'&&!sky.water.active&&!this.tea.world.data.purse.food.held&&!sky.snacking&&!sky.wardrobe.showing(this.tea.world.data.purse.hand)
   const step=this.line.goingHome?[this.tea.open,this.tea.hasFlower,this.tea.available,this.w.nearby()?.id].join('/'):''
   if(this.badgeData!==p||this.badgeKey!==key||this.held!==held||this.step!==step){
     this.step=step;this.badgeData=p;this.badgeKey=key;this.held=held
     const legacy=p.bag||key==='bank'&&p.river.length||key==='parade'||key==='tank'&&p.tank.length
     this.badge.innerHTML=this.line.badge(key)||(legacy?guide(p,key,held):'')
   }
   const hidden=!this.badge.firstElementChild||this.tea.editing||!this.tea.words.hidden||!!this.w.destination
   if(this.badge.hidden!==hidden)this.badge.hidden=hidden
 }
 disposePanel(){
   const off=this.unmount
   this.unmount=null
   if(this.water||this.aquarium||this.line.active){
     this.line.dispose()
     this.aquarium?.knock?.dispose()
     this.water=null
     this.aquarium=null
     delete this.env.stage.dataset.dipping
   }
   off?.()
 }
 // View the tank in place, in real time. Keep walk input paused, so a feed
 // runs on the same town clock before, during and after this close-up.
 watch(arrival=false){
   const star=this.line.fish?.where==='cup',tank=star?cups(this.data):aquarium(this.data)
   this.env.page('aquarium',watchPage({...this.data,tank},nextFeed(this.tea.world.data.purse))+errorLine)
   const cam=star&&this.data.display===3?{p:[82.33,9.51,3.1],yaw:90,pitch:-6,fov:32,roll:0}:star?{p:[83.57,9.04,2.55],yaw:90,pitch:-6.1,fov:32,roll:0}:{p:[82.42,9.51,2.15],yaw:90,pitch:-12.5,fov:32,roll:0}
   const button=this.dialog.querySelector('[data-pond^="feed:"]')
   this.aquarium={frame:{...this.out.frame,cam,watchTank:true},age:0,button}
   if(star||residents(this.data).length)this.aquarium.knock=new WindowVisit(this,arrival)
   this.env.stage.dataset.dipping='tank'
   this.waterView(0)
 }
 waterView(dt){
   if(this.line.active)return this.line.active.tick(dt)
   if(this.aquarium){
     const v=this.aquarium
     v.age+=dt
     v.frame.knock=v.knock?.tick(dt)
     v.frame.cam.fov=Math.max(32,Math.atan(.51*innerHeight/innerWidth)*360/Math.PI)
     this.env.sky.render(v.frame,this.w.time+v.age)
     const feeding=this.env.sky.town.pondFeeding
     if(feeding!==v.button.disabled){
       v.button.disabled=feeding
       v.button.textContent=feeding?'鱼儿来吃了':'再撒一撮'
     }
     return
   }
   // For scooping, look down into the bay and drift only the water and
   // reflections. Neither the player nor the show clock advances.
   const v=this.water
   if(!v)return
   v.age+=dt
   if(v.age-v.drawn<1/30)return
   v.drawn=v.age
   v.frame.photo.drift=v.age
   this.env.sky.render(v.frame,this.w.time+v.age)
 }
 leave(){
   this.env.close()
   this.out.hideTray()
   this.tea.dismiss()
 }
 site(key){
   const site=this.sites.find(q=>q.key===key)
   const paths=this.env.sky.town.paths
   return site&&Object.assign(site,docks[key]?pier(key,paths):pondSites(paths)[key])
 }
 stroll(key){
   const s=this.site(key)
   if(!s||this.env.inAir()||!['bank','parade'].includes(key))return
   this.leave()
   if(!this.w.walkTo(s.p,s))this.env.say('这里的步道不通。按 I 打开鱼袋，可以直接前往。')
   else this.env.say('沿着灯火去'+s.name+'，按 E 停步。')
 }
 arrived(dest){
   if(!dest?.id?.startsWith('pond.'))return false
   const s=this.site(dest.key)
   this.w.facing=s.yaw+(this.data.bag?(innerWidth/innerHeight<.79?46:24):0)
   this.frameSite(s)
   return true
 }
 frameSite(s){
   const w=this.w
   w.viewYaw=s.yaw
   w.pitch=s.pitch;w.range=s.range;w.watchFrom=w.p.slice()
   if(s.key==='tank'){this.tea.greeted=this.tea.host;this.tea.met=true}
   this.out.seal.hidden=true
   const goal=this.focus()
   if(goal)this.env.say(goal.name+' · 按 E '+goal.verb,3000)
 }
 arrive(key){
   const s=this.site(key)
   if(!s)return
   if(key==='tank'&&!this.tea.open)return this.tea.run('home')
   if(this.env.inAir())this.env.enterWalk()
   this.leave()
   const w=this.w
   const side=this.data.bag?(innerWidth/innerHeight<.79?46:24):0
   w.place(s.p,s.yaw+side)
   this.frameSite(s)
   this.out.show()
 }
 async command(key){
   if(this.tea.busy)return
   const [op,id]=key.split(':'),p=this.data
   if(op==='close')return this.env.close()
   if(op==='map')return this.tea.run('bag/pond')
   if(op==='bank'||(op==='go'||op==='walk')&&id==='bank')this.line.select('','')
   if((op==='go'||op==='walk')&&id==='parade')this.line.select('','paper')
   if(op==='go')return this.arrive(id)
   if(op==='walk')return this.stroll(id)
   if(op==='bank'&&this.focus()?.key==='bank')return this.act()
   if(op==='invite'){
     if(this.tea.open)return this.arrive('tank')
     return this.tea.run(this.tea.hasFlower?'jump':this.tea.available?'home':'tree')
   }
   if(op==='hold'&&p.bag){
     if(this.env.inAir())this.env.enterWalk()
     this.leave();this.carry()
     this.env.say('提起了'+p.bag.name+' · 按 T 切换手持')
     return
   }
   const site=this.focus()?.key
   if(op==='release'&&site==='bank'&&p.bag?.id===id){
     const previous=this.tea.world.data.purse.coins
     if(await this.save({op,id})){
       this.leave()
       this.env.sky.town.pondPulse(op,p.bag)
        this.env.night?.('nightPhoto03')
       this.env.say(p.bag.name+'游进了河里。放流谢礼 +'+(this.tea.world.data.purse.coins-previous)+' 星币，去鱼灯巡城招呼它吧。',4200)
     }
   }
   if(site!=='tank'||!this.tea.open)return
   if(op==='rest'){
     this.tea.busy=true
     try{
       if(!await this.tea.commit({type:'window-rest',day:dayKey()}))return
       this.leave()
       this.w.gesture('think',false)
       this.env.say('风从窗边吹过，店主送来一盏茶。慢吉谢礼 +15 星币。',3800)
     }catch(error){this.tea.error(error.message)}
     finally{this.tea.busy=false}
     return
   }
   if(op==='watch'&&aquarium(p).length){
     if(this.line.fish?.where==='cup')this.line.select('','')
     return this.watch()
   }
   const f=op==='home'?p.bag:p.tank.find(x=>x.id===id)
   const previous=this.tea.world.data.purse.coins
   const treat=extraBubbles(this.tea.world.data.purse)
   if(op==='feed'&&await this.save({op,fed:Number(id)})){
     this.env.sky.town.pondPulse('feed',null,treat)
     const tipped=previous<this.tea.world.data.purse.coins
     if(this.aquarium){
       this.aquarium.knock?.feeding()
       this.aquarium.button.dataset.pond='feed:'+this.data.fed
       this.aquarium.button.textContent=nextFeed(this.tea.world.data.purse)
       if(tipped)this.dialog.querySelector('.pondNames')?.insertAdjacentHTML('beforeend','<span>慢吉 · 谢礼 +15 星币</span>')
       return
     }
     this.leave()
     this.env.say(tipped?'慢吉 · 店主留了 15 星币，谢你照看金鱼。':'一小撮鱼食，惊起了满缸涟漪。')
   }
   if((op==='home'||op==='take')&&f?.id===id&&await this.save({op,id})){
     this.leave()
     if(op==='home'){
       this.env.sky.town.pondPulse('home',f)
       this.env.say(f.name+'住进了风月间。按 E 可以喂食或带它出门。',3600)
     }else this.env.say('装好了'+f.name+'，去河边走走吧。',2800)
   }
 }
 act(){
   const s=this.focus()
   if(!s)return false
   if(this.tea.busy)return true
   this.w.stop();this.tea.dismiss();this.out.hideTray()
   const p=this.data
   switch(s.key){
   case 'angling':case 'bay':case 'river':case 'torii':
     this.line.start('water',s.key)
     break
   case 'stall':
     if(p.bag)this.tea.run('bag/pond')
     else this.scoop()
     break
   case 'bank':{
     if(this.line.goal==='parade'&&this.line.fish?.where==='river'){
       this.arrive('parade')
       break
     }
     const card=this.line.bank()
     this.env.page('pond',heading('灯籠流し桟橋','close','放生与重逢')+(card||bankPage(p,p.bag?bonus(this.tea.world.data.purse,riverThanks[p.bag.species]):0))+errorLine)
     break
   }
   case 'tank':
     const purse=this.tea.world.data.purse,rest=dailySign(purse)?.id==='gentle'&&!purse.lot.tipped
     this.env.page('pond',heading('窗边鱼缸','close','茶寮・風月間')+this.line.tank()+tankPage(p,purse.owned.includes('bell_charm'),rest,nextFeed(purse),
        extraBubbles(purse)==='all'?' 星砂鱼食让整缸金鱼吐双倍泡泡，用完还有普通鱼食。':extraBubbles(purse)==='sakura'?' TML 留下的花瓣让樱花斑吐双倍泡泡。':'')+errorLine)
     break
   case 'parade':
     this.reunion(this.line.returning(),true)
     break
   }
   return true
 }
 async reunion(f,trigger){
   if(!f||this.tea.busy)return
   if(f.kind)return this.line.reunion(f,trigger)
   const fresh=this.data.river.find(x=>x.id===f.id)
   if(!fresh||!fresh.called&&!await this.save({op:'call',id:f.id}))return
   if(trigger)this.env.sky.town.pondPulse('call',f)
   this.env.say(fresh.called?f.name+'认出了你，又跟上了鱼灯。':'认出来了！那是你放走的'+f.name+'。',3400)
 }
 async save(event){
   if(this.tea.busy)return false
   this.tea.busy=true
   try{
     if(!await this.tea.commit({type:'pond',...event}))throw Error('鱼袋已变动，请重新查看')
     return true
   }catch(e){
     const line=this.dialog.open&&this.dialog.querySelector('.pondError')
     if(line)line.textContent=e.message
     else this.env.say(e.message,5000)
     return false
   }finally{this.tea.busy=false}
 }
 scoop(){
   const {seq}=this.data
   this.env.page('scoop','<h2 hidden id="nightHeading">金魚すくい・蛍鱗庵 · 捞金鱼</h2><div id="scoopHost"></div>'+errorLine)
   const host=this.dialog.querySelector('#scoopHost')
   const frame={...this.out.frame,cam:{...pondWaterCam},photo:{landscape:true,ev:.14,bloom:.75}}
   this.water={frame,age:0,drawn:-1}
   this.env.stage.dataset.dipping='true'
   this.waterView(0)
   this.unmount=openScoop(host,{
     overWater:true,season:this.tea.world.data.purse.season,purse:this.tea.world.data.purse,
      onDip:()=>this.env.night?.('nightPond01'),
      onCaught:()=>this.env.night?.('nightPond02'),
     seed:crypto.getRandomValues(new Uint32Array(1))[0],
     onCancel:()=>{if(host.isConnected)this.env.close()},
     onCatch:async species=>{
       if(!host.isConnected||!await this.save({op:'catch',seq,species}))return false
       if(host.isConnected){
         this.leave()
         this.env.say('提起了'+this.data.bag.name+'。点左下角的鱼袋，选一个去处。',4200)
       }
       return true
     }
   })
 }
}
