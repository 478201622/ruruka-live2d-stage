import {flat,clamp,blend,wrap,smooth,mix,dist} from '../sim.js'
import {kits} from '../water3d-guns.js'
import {rangeSite} from '../revel/range-site.js'
import {aimTarget,shootTarget,rangeTargets,rangeRound,rangeRewards,tokenCue,RANGE_FEE,RANGE_SHOTS} from '../stalls/shooting.js'
import {prizeSlots,resumeRange} from './purse.js'
import {counter,receipt,art,targetReward} from './range-view.js'
import {rackPlane,rangeCamera} from './range-ray.js'

const el=id=>document.getElementById(id)
const label=(id,s)=>{const node=el(id);if(node.textContent!==s)node.textContent=s}
const credit=p=>p.ticket||p.coins>=RANGE_FEE
const uv=e=>[e.clientX/innerWidth,e.clientY/innerHeight]

export class ShootingRange{
 constructor(out){
   this.out=out
   this.env=out.env
   this.w=out.trip
   this.tea=out.tea
   const {sky,root}=this.env
   this.sky=sky
   this.site={...rangeSite(sky.town.paths),id:'town.range',name:'射的屋・星的堂'}
   this.plane=rackPlane(this.site)
   this.idle=rangeRound()
   this.time=this.flashUntil=0
   this.play=null
   root.insertAdjacentHTML('beforeend',counter())
   this.hud=el('rangeHud')
   this.control=Object.fromEntries([...this.hud.querySelectorAll('button')].map(b=>[b.dataset.range,b]))
   this.sync()
   this.bind()
   sky.water.rangeBoard(this.plane,p=>{
     if(this.active)return
     const target=aimTarget(this.idle,this.time,p)
     if(target)sky.town.rangePulse({...p,slot:target.slot,hit:true,down:false,tool:'water'})
   })
 }
 get data(){return this.tea.world.data.purse}
 get active(){return !!this.play}
 sync(){
   const p=this.data,old=this.last,{wardrobe,water}=this.sky
   this.last=p
   if(!this.active&&!water.active&&
     (p.food.held&&!old?.food.held||p.hand&&!this.tea.world.data.pond.bag&&old?.hand!==p.hand))
     wardrobe.hold('free',true)
   if(!this.active&&!p.hand&&old?.hand&&!p.food.held&&!water.active&&!this.tea.world.data.pond.bag&&wardrobe.grip==='free')
     wardrobe.hold(wardrobe.preferredGrip,true)
   this.publish()
 }
 publish(){
   const s=this.play
   this.sky.town.setRange({active:!!s,time:this.time,focus:s?.focus?.slot||0,
     targets:rangeTargets(s?.round||this.idle,this.time),bell:this.data.owned.includes('bell_charm')})
 }
 focus(){
   if(this.tea.editing||this.w.actor.aboard)return null
   const {p}=this.site,a=this.w.p
   if(Math.abs(a[2]-p[2])>1.1||flat(p,a)>2.23)return null
   const v=this.data
   this.site.verb=v.ticket?'续打 · 还剩 '+(RANGE_SHOTS-v.ticket.log.length)+' 发':
     credit(v)?'射靶 · 25 星币 / 5 发':'射靶 · 免费练习'
   return this.site
 }
 tap(x,y,depth){
   if(this.w.destination||!this.focus())return false
   const q=this.plane.at(this.sky.view,[x/innerWidth,y/innerHeight])
   if(!q||q.u>depth+.85)return false
   return this.act()
 }
 arrive(walk=false){
   if(this.env.inAir())this.env.enterWalk()
   this.env.close();this.tea.dismiss();this.out.hideTray()
   const w=this.w,site=this.site
   if(walk){
     if(w.walkTo(site.p,site))this.env.say('沿街去射靶摊，按 E 停步。')
     else this.env.say('这段步道不通。按 I 打开夜市奖品，可以直接前往。')
     return
   }
   w.place(site.p,site.facing)
   this.arrived(site)
   this.out.show()
 }
 arrived(dest){
   if(dest?.id!==this.site.id)return false
   const {w,site}=this
   w.facing=site.facing;w.viewYaw=site.yaw-8
   w.pitch=site.pitch;w.range=site.range;w.watchFrom=w.p.slice()
   this.env.say(this.data.ticket?'按 E 接着打，余下的机会已保留。':credit(this.data)?'按 E 在摊前瞄准，可选免费练习。':'按 E 免费练习。去放流埠放生金鱼，可赚星币。',3300)
   return true
 }
 act(){
   if(!this.focus())return false
   if(this.active||this.tea.busy||this.sky.wardrobe.pending)return true
   this.env.close();this.env.say();this.out.hideTray();this.tea.dismiss()
   const {water,wardrobe}=this.sky
   this.equipment={gun:water.active,kit:water.kit,grip:wardrobe.grip,prop:wardrobe.prop}
   this.easeFromStreet()
   this.w.place(this.site.p,this.site.facing)
   this.w.viewYaw=this.site.yaw;this.w.landing=null
   this.env.stage.dataset.range='play'
   this.hud.hidden=false
   water.stow();water.equip(water.kit)
   this.rules(this.rulesHidden)
   this.round(!credit(this.data))
   this.env.night?.('nightRange01')
   this.out.show()
   return true
 }
 round(practice){
   const p=this.data,old=this.play
   this.time=0
   this.flashUntil=0
   this.play={practice,round:practice?rangeRound('free-'+(this.freeSeed=(this.freeSeed||0)+1)):resumeRange(p),
     before:(!practice&&p.ticket?.before)||p.owned,rounds:p.rounds,tool:old?.tool||'water',
     pointer:old?.pointer||[.55,.5],busy:false,earned:practice?0:
       rangeRewards(resumeRange(p),p.ticket?.before||p.owned).coins+(p.ticket?.extra||0)}
   this.env.stage.dataset.range='play'
   el('rangeResult').hidden=el('rangeFlash').hidden=true
   this.publish()
   this.refresh()
 }
 async leave(next){
   const s=this.play
   if(!s)return
   if(s.busy){s.after=next||'leave';return}
   s.busy=true
   const {water,wardrobe,rod}=this.sky,was=this.equipment
   rod.rangeAim(wardrobe,null)
   water.stow()
   if(wardrobe.prop!==was.prop)await wardrobe.borrow(was.prop)
   wardrobe.hold(was.grip,true)
   if(was.gun)water.equip(was.kit)
   this.play=null
   this.hud.hidden=true
   delete this.env.stage.dataset.range
   this.easeFromStreet()
   this.w.facing=this.site.facing;this.w.viewYaw=this.site.yaw-8
   this.w.pitch=this.site.pitch;this.w.range=this.site.range;this.w.watchFrom=this.w.p.slice()
   this.publish()
   this.out.show()
   if(next==='earn')this.command('pond')
   else if(next==='bag')this.tea.run('bag/prizes')
   else if(next==='capsule'||next==='snack')this.out.market.arrive(next,true)
   else if(this.data.ticket)this.env.say('还剩 '+(RANGE_SHOTS-this.data.ticket.log.length)+' 发，回来按 E 续打。')
 }
 async tools(next){
   const s=this.play
   if(!s||s.busy||s.done)return
   const {water,wardrobe,rod}=this.sky
   const star=next==='tool'&&s.tool==='water'
   if(star&&wardrobe.id==='daily')return this.flash('日常装用水枪。换上变身装后能借白杖。')
   if(star&&wardrobe.accessory!=='white'){
     s.busy=true
     const ok=await wardrobe.borrow('white')
     s.busy=false
     if(s.after)return this.leave(s.after)
     if(!ok)return this.flash('白杖未能取出，请再试一次')
   }
   if(star){
     water.stow()
     wardrobe.hold('staff',true)
     s.tool='star'
   }else{
     rod.rangeAim(wardrobe,null)
     if(next==='gun'&&s.tool==='water')water.equip((water.kit+1)%kits.length)
     else water.equip(water.kit)
     s.tool='water'
   }
   this.refresh()
 }
 advance(dt,air=false){
   if(this.slide&&(this.slide.age+=dt)>=.32)this.slide=null
   const s=this.play
   if(!s&&!this.plane.near(air?this.env.pilot.p:this.w.p))return
   this.time+=dt
   if(s){
     if(!s.done)this.sight()
     if(!el('rangeFlash').hidden&&this.time>=this.flashUntil)el('rangeFlash').hidden=true
   }
   this.publish()
 }
 frame(f,aspect){
   if(this.active)f.cam=rangeCamera(this.site,aspect)
   if(!this.slide)return
   const {cam:a,age}=this.slide,b=f.cam,dyaw=wrap(b.yaw-a.yaw)
   if(Math.abs(dyaw)>44||dist(a.p,b.p)>4){this.slide=null;return}
   const u=smooth(age/.32)
   f.cam={...b,p:blend(a.p,b.p,u),yaw:a.yaw+dyaw*u,pitch:mix(a.pitch,b.pitch,u),fov:mix(a.fov,b.fov,u)}
 }
 easeFromStreet(){
   const cam=this.out.frame?.cam
   if(cam&&!matchMedia('(prefers-reduced-motion: reduce)').matches)this.slide={cam,age:0}
 }
 sight(){
   const s=this.play,{water,rod,view,wardrobe}=this.sky
   const point=this.plane.at(view,s.pointer)
   s.focus=aimTarget(s.round,this.time,point,s.tool)
   const aim=point?.world||this.site.aim
   if(s.tool==='water')water.rangeAim(aim)
   else rod.rangeAim(wardrobe,aim)
   const sight=el('rangeSight')
   sight.hidden=false
   const [u,v]=s.pointer
   const waiting=s.busy||(s.tool==='water'?water.cooling>0:rod.active?.pulse>0)
   sight.style.transform='translate('+Math.round(u*innerWidth)+'px,'+Math.round(v*innerHeight)+'px)'
   sight.classList.toggle('on',!!s.focus)
   sight.classList.toggle('wait',waiting)
   const target=s.focus,cue=tokenCue(s.round,this.time,point,s.tool)
   const key=[target?.slot,target?.hp,s.tool,s.round.shots,cue].join('/')
   if(s.key===key)return
   s.key=key
   label('rangeCue',cue==='closing'?'即将收起':cue==='wait'?'等它竖稳':'')
   if(cue==='wait'){
     el('rangeIcon').innerHTML=art(6)
     label('rangeFocus','扭蛋代用币 · 还需 1 发')
     label('rangeInfo','扭蛋券 ×1 · 靶子完全竖起时才能打中')
     return
   }
   const left=RANGE_SHOTS-s.round.shots
   const pick=rangeTargets(s.round,this.time).find(t=>t.visible&&t.hp<=left)
   el('rangeIcon').innerHTML=art(target?.slot||pick?.slot||8)
   label('rangeFocus',target?target.name+' · 还需 '+target.hp+' 发':'瞄准架上的奖品')
   label('rangeInfo',target?targetReward(target,s.before,s.tool):!s.round.shots?'点击或按 K 发射，先试试下排纸鹤':
     pick?'试试'+pick.name+'，还需 '+pick.hp+' 发':'底座亮着几颗星，就还差几发')
 }
 fire(){
   const s=this.play,{water,rod,view,wardrobe}=this.sky
   if(!s||s.done||s.busy)return
   const point=this.plane.at(view,s.pointer)
   if(!point)return this.flash('瞄准木架内侧再发射',1)
   this.env.sound.unlock()
   const done=p=>this.impact(s,p)
   if(s.tool==='water'){
     water.rangeAim(point.world)
     s.busy=water.rangeShot(point.world,done)
   }else if(rod.rangeAim(wardrobe,point.world,true)){
     s.busy=true
     done(point)
   }
 }
 async impact(s,p){
   if(s!==this.play)return
   const input={x:p?.x??null,z:p?.z??null,t:this.time,tool:s.tool}
   // Disk and visual state move together. A stale world cannot consume a
   // shot on the rack, grant a second mask, or swallow a retry.
   try{
     if(!s.practice){
       const prior=this.data.coins
       const saved=await this.tea.commit({type:'purse',op:'shot',index:s.round.shots,rounds:s.rounds,input})
       if(!saved)throw Error('进度有变，请离开摊位后再试')
       s.earned+=this.data.coins-prior+(s.round.shots?0:RANGE_FEE)
     }
     const hit=shootTarget(s.round,input.t,input,input.tool)
     s.done=s.round.shots===RANGE_SHOTS
     if(hit.hit&&!s.praised&&hit.slot!==6&&s.round.hp[5]&&s.round.shots<RANGE_SHOTS){
       s.praised=true
       this.env.night?.('nightRange02')
     }
     this.sky.town.rangePulse(hit)
     this.publish()
     this.refresh()
     const folded=!hit.hit&&tokenCue(s.round,input.t,input,input.tool)==='wait'
     const miss=folded?'靶子收起了 · 等它竖稳再打':'擦过了 · 试试下排静止靶'
     this.flash(!hit.hit?miss:hit.down?hit.name+' · 击倒！':hit.name+' · 再中 '+hit.hp+' 发',1.35,hit.hit)
     if(s.done){
       s.focus=null
       el('rangeSight').hidden=true
       const result=el('rangeResult')
       result.innerHTML=receipt(s.round,s.before,s.practice,this.data,this.tea.world.warning,s.earned)
       result.hidden=false
       this.env.stage.dataset.range='done'
     }
   }catch(err){this.flash(err.message,5)}
   finally{
     s.busy=false
     if(s.after)this.leave(s.after)
   }
 }
 flash(text,span=2,hit=false){
   const node=el('rangeFlash')
   this.flashUntil=this.time+span
   node.textContent=text;node.hidden=false
   node.classList.toggle('hit',hit)
   node.getAnimations().forEach(a=>a.cancel())
   node.animate([{opacity:0,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:120})
 }
 refresh(){
   const {control:b,play:s,sky}=this
   const round=s.round,p=this.data,star=s.tool==='star'
   this.hud.dataset.tool=s.tool
   this.hud.dataset.practice=String(s.practice)
   this.hud.dataset.shots=round.shots
   label('rangeMode',s.practice?'免费练习':'奖品局')
   label('rangeCount','余 '+(RANGE_SHOTS-round.shots)+' 发')
   const note=credit(p)?'不扣星币 · 不领奖品':'余 '+p.coins+' 星币 · 放生金鱼可赚取'
   label('rangeCoins',s.practice?note:`${p.coins} 星币`+(!round.shots?' · 首发扣 25':p.ticket?' · 离开可续打':' · 已结算')+(this.tea.world.warning?' · 仅本页':''))
   for(const [i,drop] of [...el('rangeShots').children].entries()){
     drop.classList.toggle('spent',i<round.shots)
     drop.classList.toggle('hit',!!round.log[i]?.hit)
   }
   b.gun.innerHTML=star?'换回水枪 <kbd>U</kbd>':kits[sky.water.kit].name+' <kbd>Z</kbd>'
   b.gun.title=star?'换回水枪':'切换下一把水枪'
   b.tool.innerHTML='白杖星耀 <kbd>U</kbd>'
   b.tool.hidden=star||sky.wardrobe.id==='daily'
   b.tool.title='アルカナスターシャイン'
   label('rangeSpell',sky.wardrobe.id==='daily'?'礼装按 U 可借白杖，瞬发命中移动锦囊另赏 15 星币。':'按 U 切换白杖，瞬发命中移动锦囊另赏 15 星币。')
   b.mode.hidden=!credit(p)&&s.practice
   b.mode.textContent=s.practice?p.ticket?'续打奖品局':'奖品局 · 25 星币':'免费练习'
   label('rangeTip',star?'星耀 · 即时命中，移动锦囊另赏 15 星币':sky.wardrobe.id==='daily'?'日常装 · 按 Z 切换水枪':'水枪 · 范围 ×1.35，按 Z 换枪')
 }
 async wear(id){
   const slot=prizeSlots[id],p=this.data
   if(this.tea.busy||!p.owned.includes(id)||slot==='tank')return
   const take=p[slot]!==id
   this.tea.busy=true
   try{
     if(!await this.tea.commit({type:'purse',op:'wear',slot,id:take?id:''}))return
     if(take&&slot==='hand')this.sky.wardrobe.hold('free',true)
     this.env.close()
     if(take&&!this.env.inAir())this.w.facing=this.w.viewYaw+154
     this.env.say(!take?'已收回夜市奖品':slot==='head'?'已戴好面具，按 P 近看。':
       this.tea.world.data.pond.bag?'提着鱼袋时先收扇，安顿好金鱼再展开。':'空手漫步时展开折扇，按 P 近看。',3000)
   }catch(err){
     const node=el('nightPage').querySelector('.fuError')
     if(node)node.textContent=err.message
   }finally{this.tea.busy=false}
 }
 rules(hide=false){
   const b=this.control.rules
   this.rulesHidden=el('rangeLegend').hidden=hide
   b.setAttribute('aria-expanded',String(!hide))
   b.querySelector('span').textContent=hide?'展开':'收起'
 }
 command(key){
   if(key==='rules')return this.rules(!this.rulesHidden)
   const s=this.play
   if(!s){
     if(key==='go'||key==='walk')return this.arrive(key==='walk')
     if(key.startsWith('wear:'))return this.wear(key.slice(5))
     if(key==='tank')return this.out.pond.command('invite')
     if(key==='pond')return this.out.pond.arrive(this.tea.world.data.pond.bag?'bank':'stall')
     return
   }
   if(['leave','bag','earn','snack','capsule'].includes(key))return this.leave(key)
   if(s.busy)return
   if(key==='mode'&&(!s.practice||credit(this.data)))this.round(!s.practice)
   if(key==='again'&&s.done)this.round(s.practice||!credit(this.data))
   if(key==='tool'||key==='gun')this.tools(key)
 }
 bind(){
   const {root,canvas}=this.env
   root.addEventListener('click',e=>{
     const b=e.target.closest('[data-range]')
     if(!b||b===this.env.stage||b.disabled||b.tagName!=='BUTTON')return
     b.blur();e.stopPropagation();this.command(b.dataset.range)
   })
   for(const type of ['pointerdown','pointermove','pointerup','contextmenu','wheel']){
     canvas.addEventListener(type,e=>{
       if(!this.active)return
       e.preventDefault();e.stopImmediatePropagation()
       if(type==='pointerdown'||type==='pointermove')this.play.pointer=uv(e)
       if(type==='pointerdown'&&(e.button===0||e.button===2))this.fire()
     },{capture:true,passive:false})
   }
   addEventListener('keydown',e=>{
     const s=this.play,k=e.key.toLowerCase()
     if(!s||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||k==='r'&&e.shiftKey||k==='tab'||k==='f2')return
     if(e.target.closest('button')&&[' ','enter'].includes(k)&&!e.repeat)return
     e.preventDefault();e.stopImmediatePropagation()
     if(k.startsWith('arrow')){
       const step=(e.shiftKey?4:14)/innerHeight
       const [u,v]=s.pointer
       s.pointer=[clamp(u+(Number(k==='arrowright')-Number(k==='arrowleft'))*step*innerHeight/innerWidth,.02,.98),
         clamp(v+(Number(k==='arrowdown')-Number(k==='arrowup'))*step,.02,.98)]
       return
     }
     if(e.repeat)return
     if(k==='k'||k===' '||k==='enter')this.fire()
     if(['escape','w','a','s','d'].includes(k))this.command('leave')
     if(k==='i')this.command('bag')
     if(k==='e')this.command('again')
     if(k==='u')this.command('tool')
     if(k==='z')this.command('gun')
   },true)
 }
}
