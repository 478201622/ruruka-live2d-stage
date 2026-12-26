import {PostcardWalk} from './postcards.js'
import {FieldGuide,aimSubject} from '../photo/field-guide.js'
import {sights} from '../photo/sights.js'
import {stepBook} from '../photo/book.js'
import {bySeason,seasons} from '../atmosphere/seasons.js'
import {bySky,skies,weatherAt,nextWeather,saveFairSky} from '../atmosphere/weather.js'
import {angle,flat} from '../sim.js'
import {TrackBar,viewpoint,gestureFor} from './track.js'

const item=(k,label,main=false,off=false)=>`<button class="lotBtn${main?' lotPrimary':''}" type="button" data-wild="${k}"${off?' disabled':''}>${label}</button>`
const clock=ms=>new Date(ms).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})
const giftPortrait=f=>f?.base.walk?.streetPortrait||f?.base.walk?.encounter||f?.base.walk?.companionPortrait&&!f.base.walk.casualPair

// Use the viewfinder's own graded projection. A sighting behind the camera
// should prompt alignment rather than inviting a guaranteed missed shot.
class TrackedGuide extends FieldGuide{
 observe(finder){
   const view=super.observe(finder)
   this.inFrame=view.entries
   return view
 }
}
export class PhotoWalk{
 constructor(out,camera){
   this.out=out
   this.tea=out.tea
   this.market=out.market
   this.env=out.env
   this.w=out.trip
   this.camera=camera
   this.post=new PostcardWalk(this)
   this.bar=new TrackBar(this)
   this.sky=out.env.sky
   this.guide=new TrackedGuide({
     sky:this.sky,photos:camera.photos,getPurse:()=>this.data,
     weather:()=>this.market.weather,lucky:()=>this.market.sign==='lucky_photo',
     onAim:()=>camera.update()
   })
   this.env.root.addEventListener('click',e=>{
     const b=e.target.closest('button[data-wild]')
     if(!b||b.disabled||this.tea.busy)return
     b.blur();e.stopPropagation()
     const [k,id]=b.dataset.wild.split(':')
     this.command(k,id).catch(error=>this.tea.error(error.message))
   })
 }
 get data(){return this.tea.world.data.purse}
 get tracking(){return this.request||this.post.current?.id||null}
 track(p,air){
   if(this.tracking)this.bar.update(p,air,null)
   else this.bar.hide()
 }
 untrack(){
   this.request=this.post.selected=null
   this.guide.pin(null)
   this.bar.hide()
   this.post.update(null)
   this.guide.update(this.camera.view)
 }
 get nearBell(){
   const p=this.tea.points.gate.p
   return !this.env.inAir()&&flat(this.w.p,p)<2.7&&Math.abs(this.w.p[2]-p[2])<1.2
 }
 weatherPage(){
   const {weather}=this.data,now=Date.now(),choice=this.market.preference
   const key=weatherAt(weather,now,choice),fixed=this.market.fixedSky,held=!choice&&weather.until>now
   const nearby=this.nearBell,current=bySky[key]
   const rows=skies.map(s=>{
     const active=s.id===key,seen=weather.seen.includes(s.id)
     const disabled=active&&fixed
     const label=disabled?'已选中':active?'保持此刻':'切换天象'
     return `<li class="${active?'current':''}"><span>${active?'✦':seen?'◇':'·'}</span><div><b>${s.name}</b><small>${s.desc}</small></div>
       ${nearby?item('weather:'+s.id,label,false,disabled):'<em>'+(active?'此刻':seen?'已见':'待遇见')+'</em>'}</li>`
   }).join('')
   const season=bySeason[this.data.season],canTurn=nearby||this.tea.here===this.tea.points.room
   const pages=canTurn?seasons.map(s=>item('season:'+s.id,s.name,s===season,s===season)).join(''):''
   const loan=key==='tears'?'脚下水纹':key==='fox_rain'?'空手时撑伞':''
   const decor=loan?item('loan',(this.market.weatherHidden?'开启':'关闭')+' · '+loan):''
   const action=!nearby?item('gate','去风月间北门',true):
     !weather.seen.includes(key)?item('weather:observe','记下此刻天象',true):''
   return `<section class="weatherBell"><div class="weatherLead"><div><b>${current.name}</b>
     <small>${fixed?'保持至下次切换':(held?'祈愿至 ':'自动轮换于 ')+clock(nextWeather(weather,now,choice))}　·　免费</small></div>${decor}${action}${held||fixed?item('weather:release','恢复自动'):''}</div>
     <div class="seasonRow"><div><b>祭典日历　·　${season.name}</b><small>${season.note}</small></div>
        <div>${pages||'<small>到风月间免费换季</small>'}</div></div>
      <ul>${rows}</ul><p><button class="lotBtn" type="button" data-fu="bag/streets">东岸唤潮与拾星砂</button>　在首页或北门免费切换天象和祭典季。自动模式每 25 分钟轮换。拍照、求签或逛摊消费可记下天象。</p></section>`
 }
 bag(section,embedded=false){
   const body=section==='sky'?this.weatherPage():section==='cards'?this.post.bag():this.guide.bag()
   if(embedded)return body
   const w=this.market.weather
   return `<nav class="wildTabs">${item('wild','风物志',section==='wild')}${item('cards','明信片寻景',section==='cards')}${item('sky','祈愿铃 · '+bySky[w].name,section==='sky')}
     ${item('trail','太鼓桥风铃道')}<span>${this.market.sign==='lucky_photo'?'绝佳快门 · 得分 +10%':this.market.sign==='great'?'大吉 · 稀有动作频率 +25%':this.data.coins+' 星币'}</span></nav>`+
     body
 }
 show(section){
   if(section==='wild')this.guide.covers()
   if(section==='cards')this.post.covers()
 }
 async command(k,id){
   if(['wild','sky','cards'].includes(k))return this.tea.run('bag/'+k)
   if(k==='trail')return this.out.trail.start()
   if(k==='visit')return this.visit(id)
   if(k==='gate'){
     this.go(this.tea.points.gate)
     return this.tea.run('bag/sky')
   }
   if(k==='loan'){
     this.market.weatherHidden=!this.market.weatherHidden
     this.market.dress()
     return this.tea.run('bag/sky')
   }
   if(k==='season'){
     if(!this.nearBell&&this.tea.here!==this.tea.points.room)return
     this.tea.busy=true
     try{
       if(!await this.tea.commit({type:'purse',op:'season',id}))return
     }finally{this.tea.busy=false}
     return this.tea.run('bag/sky')
   }
   if(k==='weather'){
     const release=id==='release'
     if(!release&&(!this.nearBell||id!=='observe'&&!Object.hasOwn(bySky,id)))return
     if(id==='observe'||this.data.weather.lock){
       this.tea.busy=true
       try{
         const op=id==='observe'?id:'release'
         if(!await this.tea.commit({type:'purse',op:'weather',id:op,at:Date.now(),until:this.data.weather.until}))return
       }finally{this.tea.busy=false}
     }
     if(id==='observe')return this.tea.run('bag/sky')
     const saved=saveFairSky({mode:release?'auto':id,season:this.data.season})
     this.market.sync()
     this.env.close()
     const text=release?'天象恢复自动轮换':bySky[id].name+' · 保持至下次切换'
     this.env.say(text+(saved?'':' · 仅本页有效'),3400)
   }
 }
 go(s){
   const {env,w}=this
   if(env.inAir())env.enterWalk()
   env.close();this.tea.dismiss();this.out.hideTray()
   w.place(s.p,s.yaw);w.watchFrom=w.p.slice()
   this.out.show()
 }
 visit(id){
   const subject=sights.find(s=>s.id===id)
   if(!subject)return
   const point=viewpoint(this,id)
   if(!point)return
   this.post.selected=null
   this.guide.pin(id)
   this.request=id
   if(id==='rare_guest_nap'&&!this.tea.open)return this.tea.run('home')
   if(point.air){
     this.env.launch(point.p,point.yaw,point.pitch)
     return
   }
   const gesture=gestureFor(id)
   if(gesture>=0)this.out.next=gesture
   this.go(point)
   this.face(id)
 }
 face(id){
   const entry=this.sky.town.sightings().find(e=>e.id===id)
   if(!entry)return
   const w=this.w
   w.facing=w.viewYaw=angle(w.p,entry.p)
   w.pitch=Math.max(-19,Math.min(10,(w.p[2]+1.25-entry.p[2])*8))
   w.range=3.4;w.watchFrom=w.p.slice()
   this.out.show()
 }
 open(finder){
   if(giftPortrait(finder))return
   if(this.post.current)return this.post.compose(finder)
   if(!this.request)return
   this.guide.pin(this.request)
   const e=this.sky.town.sightings().find(e=>e.id===this.request)
   if(e&&aimSubject(finder,e))this.camera.update()
 }
 update(finder){
   if(giftPortrait(finder))finder=null
   const composing=this.post.update(finder)
   this.guide.update(composing?null:finder)
   if(!finder||!this.tracking||composing)this.bar.hide()
   else this.bar.update(finder.base.hero.p,!!finder.base.free,finder)
   if(!finder)this.aligned=null
   else if(composing&&this.aligned!==finder&&this.post.rim?.classList.contains('postalMatch')){
     this.aligned=finder
     this.env.night?.('nightPhoto02')
   }
 }
 capture(finder){
   // Keep a gift portrait framed on the companion even if a rare subject
   // appears in the background or the player was following a postcard.
   if(giftPortrait(finder))return {weather:this.market.weather,outfit:this.sky.wardrobe.id,entries:[]}
   const shot={...this.guide.capture(finder),post:this.post.capture(finder)}
   // A re-take of an already stamped card still completes a deliberate
   // assignment. It must not ask the ledger for a second stamp.
   if(!shot.post&&this.post.current&&this.post.cards.stamps[this.post.selected]&&this.post.frame(finder)?.match)
     this.retake={shot,id:this.post.selected}
   return shot
 }
 async save(shot,id){
   if(!shot)return ''
   shot.photoId=id
   this.out.chat?.photo(sights.find(s=>s.id===shot.entries[0]?.id)?.name||'一张留影')
   const before=this.data,event={type:'purse',op:'snap',shot,post:shot.post}
   const improve=stepBook(before,event)!==before
   const remember=!before.weather.seen.includes(shot.weather)
   if(improve||remember||shot.post){
     this.tea.busy=true
     try{
       if(!await this.tea.commit(event))return '照片已保存 · 世界记录未更新'
     }catch(error){return '照片已保存 · '+error.message}
     finally{this.tea.busy=false}
   }
   const post=this.post.receipt(shot.post,before,this.data)
   const matched=this.request&&shot.entries.some(e=>e.id===this.request)
   if(matched||this.retake?.shot===shot&&this.retake.id===this.post.selected)this.untrack()
   this.retake=null
   if(!this.tracking)this.bar.hide()
   if(shot.entries.some(e=>this.data.book?.best[e.id]?.photoId===id&&before.book?.best[e.id]?.photoId!==id))
     this.env.night?.('nightPhoto01')
   const scene=this.camera.view?.base?.adventure
   if(!post)return this.guide.receipt(shot,before,this.data,scene)
   const album=stepBook(before,event)
   const detail=this.guide.receipt(shot,before,album,scene)
   return [post,detail].filter(Boolean).join('　/　')
 }
}
