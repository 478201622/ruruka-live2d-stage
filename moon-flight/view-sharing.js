import {encodeView,decodeView,resolveView,stampView} from './view-code.js'
import {heading,button} from './night-controls.js'
import {Finder} from './finder.js'
import {wrap} from './sim.js'
import {stances} from './motion/postures.js'
import {roster} from './social/souvenirs.js'
import {rambleStories} from './social/ramble.js'
import {bySky} from './atmosphere/weather.js'
import {bySeason} from './atmosphere/seasons.js'
import {lights} from './moonworld.js'

const lensKeys='yaw pitch range fov roll shift raise along ev bloom stop focusAt format'.split(' ')
const lensOf=f=>Object.fromEntries(lensKeys.map(k=>[k,f[k]]))
const el=k=>document.getElementById(k)
const scene=v=>[bySky[v.weather]?.name,bySeason[v.season]?.name,lights[v.light]].filter(Boolean).join(' · ')
const field='<input id="shareString" spellcheck="false" autocapitalize="off" autocomplete="off" aria-label="机位码" placeholder="粘贴 MF1- 开头的机位码">'
const b=(k,txt,yes=false)=>button(k,'',txt,txt,yes?'smallGold':'smallBtn')

// Both the shutter and the diary use the same serialiser. A custom model
// stays local. Never put a guest name, file identifier or photo into MF1.
export function viewCode(f,out){
 const {walk,hero,stance}=f.base,{sky,pilot}=out.env,c=sky.decor.companion
 const guest=roster.includes(c.id)?c.id:'',air=!!f.base.free
 const pair=!!(guest&&walk?.duet?.companion)
 const {weather,season,light}=f.shared||c.diary.sky
 const p=air?pilot.p:walk?.p
 if(!p||f.subjectPivot||f.base.seat||walk?.encounter||walk?.streetPortrait||f.base.climb)
   throw Error('请在普通漫步、屋顶或悬停取景时分享。')
 const l=lensOf(f)
 l.yaw=wrap(l.yaw)
 // A distant clicked sky pixel may be beyond the fixed focus scale.
 if(l.focusAt>99.99)l.focusAt=0
 return encodeView({...l,p,air,heading:wrap(hero.yaw),roof:walk?.roof?.id||'',stance:stance?.id||'stand',
   pose:f.pose,progress:f.p,bodyYaw:f.bodyYaw,facing:f.facing,eyes:f.eyes,landscape:f.landscape,
   weather,season,light,guest,pair,side:c.side===-1?-1:1,keepsake:pair&&!!walk.duet.keepsakeB})
}

export class ViewSharing{
 constructor(camera){this.camera=camera}
 get env(){return this.camera.env}
 get out(){return this.camera.field.out}
 run(k){
   if(!['copyView','importView','jumpView','lensView','restoreView'].includes(k))return false
   const {view:f,recording}=this.camera,{say}=this.env
   if(recording){say('结束录像后就能切换机位。');return true}
   if(k==='restoreView'){this.restore();return true}
   if(k==='copyView'){
     try{this.copy(viewCode(f,this.out))}
     catch{say('当前镜头无法完整分享，请在普通漫步、屋顶或悬停时取景。',3600)}
     return true
   }
   if(k==='importView')this.open()
   else if(el('shareString'))this.apply(k==='jumpView')
   return true
 }
 async copy(key){
   const {camera,env}=this,f=camera.view
   try{
     await navigator.clipboard.writeText(key)
     if(camera.view===f)env.say('机位码已复制 · '+stampView(key))
   }catch{
     if(camera.view!==f||el('nightPage').open||camera.recording)return
     env.page('viewCode',heading('复制机位码','close',stampView(key))+
       '<div class="visitText viewShare"><p>选中整段文字复制，发给同游的朋友。</p>'+field+
       '<small>只包含取景参数、位置、天气和游戏内旅伴编号。</small></div>')
     const input=el('shareString')
     input.value=key;input.readOnly=true;input.focus();input.select()
   }
 }
 open(){
   const {page}=this.env
   page('viewCode',heading('导入机位码')+
     '<div class="visitText viewShare"><label for="shareString">粘贴朋友分享的机位码</label>'+field+
     '<p id="shareHint" role="status"></p><div>'+b('lensView','仅套用镜头与天气')+b('jumpView','移动并复刻机位',true)+
     '</div><small>可在取景时返回原处。退出取景后保留当前位置，天气、季节和光线随小镇恢复。</small></div>')
   const input=el('shareString')
   input.addEventListener('input',()=>this.check())
   input.focus()
   this.check()
 }
 available(){
   const {adventures,range,market,tea,trip:w,field,pond,trail}=this.out,{view:f}=this.camera
   return this.env.freeMode()&&(f.base.free||f.base.walk)&&!f.base.climb&&!f.base.seat&&!f.subjectPivot&&
     !f.base.walk?.encounter&&!w.actor.aboard&&!this.env.sky.rod.active&&!adventures.active&&!range.active&&
     !market.active&&!tea.editing&&!pond.active&&!field.post.current&&!trail.run&&!this.env.pilot.landing
 }
 check(){
   const value=el('shareString').value.trim(),{sky}=this.env
   const row=k=>document.querySelector('#nightPage [data-night="'+k+'"]')
   const hint=el('shareHint')
   row('lensView').disabled=row('jumpView').disabled=true
   if(!value){hint.textContent='预览后再决定是否移动。';return}
   try{
     const v=decodeView(value),c=sky.decor.companion
     const dest=this.available()?resolveView(this.out.trip.city,v,this.out.tea.open):null
     const where=dest?.roof?.name||sky.locationTitle(v.p)||'月读'
     const guest=v.guest&&rambleStories[v.guest]?.name
     const lines=[where+' · '+(v.air?'空中':stances[v.stance].label)+' · '+v.format,scene(v)]
     if(guest)lines.push('原片旅伴 · '+guest+(v.guest!==c.id?'，保留你当前的旅伴':v.keepsake&&c.diary.log.done!==3?'，使用默认合拍':''))
     if(!dest)lines.push('此处或当前活动不适合移动，可在原处套用镜头。')
     else if(dest.adjusted)lines.push('将使用附近安全位置。')
     hint.textContent=lines.join('\n')
     row('lensView').disabled=false
     row('jumpView').disabled=!dest
     return {v,dest}
   }catch{hint.textContent='机位码无效，请检查是否完整复制了 MF1- 开头的文字。'}
 }
 anchor(){
   const {sky,pilot}=this.env,view=this.camera.view,w=this.out.trip,c=sky.decor.companion
   const air=!!view.base.free,a=air?pilot:w
   return {view,air,p:a.p.slice(),roof:a.roof,heading:air?a.face:w.yaw,viewYaw:air?a.yaw:w.viewYaw,
     stance:a.motion.id,pitch:a.pitch,range:a.range,side:c.side,guest:c.id,grip:view.base.hero.grip}
 }
 // Re-enter the regular motion controllers. The code never supplies a
 // support plane, NPC object, geometry, transaction or arbitrary action.
 move(v,dest){
   const {sky,pilot}=this.env,{trip:w}=this.out,c=sky.decor.companion
   const {p,roof}=dest,a=v.air?pilot:w
   this.env.viewMode(v.air)
   if(v.air){
     pilot.place(p,v.heading)
     pilot.yaw=v.viewYaw??v.heading
   }else{
     w.place(p,v.heading,roof,v.viewYaw??v.heading)
     w.landing=null
   }
   if(v.viewYaw!=null){a.range=v.range;a.pitch=v.pitch}
   a.motion.set(v.stance);a.motion.tick(1)
   if(c.actor){
     c.clearPerch()
     if(c.id===v.guest)c.side=v.side
     // A discontinuous trip should not interpolate across the whole town.
     c.pause=v.air||roof?'':'air'
     if(v.air)c.aerial(p,v.heading,2,w.city)
   }
   if(!v.air)sky.decor.locate(w,true)
   if(c.actor?.body3D&&!c.waiting){
     // The camera freezes before the next walking tick. Replant the mesh too,
     // otherwise a newly arrived perch still holds the previous street pose.
     if(c.pause==='air'){
       c.aerial(p,v.heading,1,w.city,!!roof)
       c.actor.rhythm.amount=0
     }
     sky.decor.street.settleEscort(p)
   }
 }
 jump(v,dest){
   const {sky,pilot}=this.env,{trip:w}=this.out,c=sky.decor.companion
   this.move(v,dest)
   this.moved=true
   const ratio=innerWidth/innerHeight
   const frame=v.air?pilot.frame(this.origin.grip,ratio):w.frame(ratio)
   if(frame.walk)frame.walk.figures=sky.decor.figures
   const f=new Finder(sky,frame,v.air?pilot.time:w.time,v.air?sky.locationTitle(pilot.p):this.out.name,v.format)
   if(v.pair&&v.guest===c.id){
     c.compose(f)
     const d=f.base.walk?.duet
     if(v.keepsake&&d?.companion&&!d.roofPair&&c.diary.log.done===3){
       f.priorPairPose={pose:f.pose,p:f.p}
       d.keepsakeB=true
     }
   }
   return Object.assign(f,{outingKey:c.diary.active?.key,pose:v.pose,p:v.progress,
     bodyYaw:v.bodyYaw,facing:v.facing,eyes:v.eyes,landscape:v.landscape})
 }
 apply(jump){
   const choice=this.check()
   if(!choice||jump&&!choice.dest)return
   const {v,dest}=choice,{sky,close,say}=this.env
   this.origin??=this.anchor()
   close()
   const f=jump?this.jump(v,dest):Object.assign(Object.create(Finder.prototype),this.camera.view)
   const {weather,season,light}=v
   Object.assign(f,lensOf(v),{shared:{weather,season,light},spin:false,original:false,subjectPivot:null})
   sky.setWeather(weather);sky.setSeason(season)
   this.show(f)
   say((jump?dest.adjusted?'已调整到附近安全位置':'已复刻机位':'已在原地套用镜头')+' · '+scene(v),3800)
 }
 show(f){
   const camera=this.camera
   camera.view=f
   el('photoTitle').querySelector('strong').textContent=f.where
   camera.update();camera.layout();camera.draw()
 }
 restore(){
   const before=this.origin
   if(!before)return
   if(this.moved)this.move(before,before)
   this.end()
   this.show(before.view)
   this.env.say('已回到原来的机位')
 }
 end(){
   if(!this.origin)return
   const {sky}=this.env
   sky.setWeather(this.out.market.weather);sky.setSeason(this.out.market.data.season)
   this.origin=null;this.moved=false
 }
}
