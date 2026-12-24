import {PostcardWalk} from './postcards.js'
import {FieldGuide,aimSubject} from '../photo/field-guide.js'
import {sights} from '../photo/sights.js'
import {stepBook} from '../photo/book.js'
import {bySeason,seasons} from '../atmosphere/seasons.js'
import {bySky,skies,fee,weatherAt,nextWeather} from '../atmosphere/weather.js'
import {angle,flat} from '../sim.js'

const item=(k,label,main=false,off=false)=>`<button class="lotBtn${main?' lotPrimary':''}" type="button" data-wild="${k}"${off?' disabled':''}>${label}</button>`
const clock=ms=>new Date(ms).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false})
export class PhotoWalk{
 constructor(out,camera){
   this.out=out
   this.tea=out.tea
   this.market=out.market
   this.env=out.env
   this.w=out.trip
   this.camera=camera
   this.post=new PostcardWalk(this)
   this.sky=out.env.sky
   this.guide=new FieldGuide({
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
 get nearBell(){
   const p=this.tea.points.gate.p
   return !this.env.inAir()&&flat(this.w.p,p)<2.7&&Math.abs(this.w.p[2]-p[2])<1.2
 }
 weatherPage(){
   const {weather,coins}=this.data,now=Date.now(),key=weatherAt(weather,now),held=weather.until>now
   const nearby=this.nearBell,current=bySky[key]
   const rows=skies.map(s=>{
     const active=s.id===key,seen=weather.seen.includes(s.id)
     const label=active&&held?'已锁定':!seen&&!active?'尚未遇见':'锁定 · 30 星币'
     const disabled=active&&held||!seen&&!active||coins<fee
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
     <small>${held?'锁定至':'自然轮换于'} ${clock(nextWeather(weather,now))}　·　${coins} 星币</small></div>${decor}${action}${held?item('weather:release','解除锁定'):''}</div>
     <div class="seasonRow"><div><b>祭典日历　·　${season.name}</b><small>${season.note}</small></div>
        <div>${pages||'<small>到风月间免费换季</small>'}</div></div>
      <ul>${rows}</ul><p>每 25 分钟轮换一次。逛摊消费、求签或拍照会记下天象。到风月间北门，可花 30 星币锁定一种见过的天象 30 分钟。</p></section>`
 }
 bag(section){
   const w=this.market.weather
   return `<nav class="wildTabs">${item('wild','风物志',section==='wild')}${item('cards','明信片寻景',section==='cards')}${item('sky','祈愿铃 · '+bySky[w].name,section==='sky')}
     ${item('trail','太鼓桥风铃道')}<span>${this.market.sign==='lucky_photo'?'绝佳快门 · 得分 +10%':this.market.sign==='great'?'大吉 · 稀有动作频率 +25%':this.data.coins+' 星币'}</span></nav>`+
     (section==='sky'?this.weatherPage():section==='cards'?this.post.bag():this.guide.bag())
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
     if(!this.nearBell&&id!=='release')return
     this.tea.busy=true
     try{
       if(!await this.tea.commit({type:'purse',op:'weather',id,at:Date.now(),until:this.data.weather.until}))return
     }finally{this.tea.busy=false}
     if(id==='observe')return this.tea.run('bag/sky')
     this.env.close()
     this.env.say(id==='release'?'天象恢复自然轮换。':bySky[id].name+' · 已锁定 30 分钟，花费 30 星币。',3400)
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
   if(id==='rare_guest_nap'&&!this.tea.open)return this.tea.run('home')
   const point=id==='rare_guest_nap'?this.tea.points.room:this.w.list.find(s=>s.id===subject.spot)
   if(!point)return
   this.post.selected=null
   this.guide.pin(id)
   this.request=id
   if(id==='aurora_whale'||id==='bridge_chord_bells'){
     const whale=id==='aurora_whale'
     this.env.launch(whale?[0,-76,14.58]:[46.3,29.82,12.2],whale?118:-90,whale?-12:8)
     return
   }
   this.go(point)
   this.face(id)
   if(['wish_peace_imp','river_heart_whales','stage_firework_fox'].includes(id))this.out.next=0
   const need=id==='sakura_tea_thief'&&!this.data.food.held?'带一份手持小吃，再来树下停三秒。':
     id==='shadow_star_butterflies'&&this.sky.wardrobe.id!=='shadow'?'按 Y 换成黑色礼装，靠近樱树再按 P。':subject.hint+'　按 P 取景'
   this.env.say(need,4500)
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
   if(finder.base.walk?.companionPortrait)return
   if(this.post.current)return this.post.compose(finder)
   if(!this.request)return
   const e=this.sky.town.sightings().find(e=>e.id===this.request)
   if(e&&aimSubject(finder,e)){
     this.request=null
     this.camera.update()
   }
 }
 update(finder){
   if(finder?.base.walk?.companionPortrait)finder=null
   const composing=this.post.update(finder)
   this.guide.update(composing?null:finder)
 }
 capture(finder){
   // Keep a gift portrait framed on the companion even if a rare subject
   // appears in the background or the player was following a postcard.
   if(finder.base.walk?.companionPortrait)return {weather:this.market.weather,outfit:this.sky.wardrobe.id,entries:[]}
   return {...this.guide.capture(finder),post:this.post.capture(finder)}
 }
 async save(shot,id){
   if(!shot)return ''
   shot.photoId=id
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
   if(!post)return this.guide.receipt(shot,before,this.data)
   const album=stepBook(before,event)
   const detail=this.guide.receipt(shot,before,album)
   return [post,detail].filter(Boolean).join('　/　')
 }
}
