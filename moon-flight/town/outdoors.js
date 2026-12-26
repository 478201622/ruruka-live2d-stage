import {dayKey} from '../stalls/omikuji.js'
import {todayOutdoors,tideMinutes} from '../toys/outdoors.js'
import {tideIds} from '../revel/tide-sites.js'
import {tideFootprint} from '../revel/tide-paths.js'
import {streetsPage,timeLeft} from './streets-page.js'
import {project} from '../sky.js'
import {angle,flat} from '../sim.js'

const total=tideIds.length
const close=(p,q,r=1.32)=>flat(p,q)<r&&Math.abs(p[2]-q[2])<.44
export class StreetPlay{
 constructor(out){
   this.out=out
   this.tea=out.tea;this.w=out.trip
   this.env=out.env
   const {sky,root}=this.env
   this.tide=sky.town.tide
   this.seating=sky.seating
   this.hud=document.createElement('section')
   this.hud.id='sandGlass'
   this.hud.hidden=true
   this.hud.innerHTML=`<div><b>东岸浅滩</b><span></span></div>
     <div class="sandLine" aria-hidden="true">${'<i></i>'.repeat(total)}</div>
     <small></small><button type="button" data-play="machine" hidden>用券去扭蛋机</button>
     <button type="button" data-play="return">回到岸边</button>`
   root.querySelector('#walkHud').append(this.hud)
   this.counter=this.hud.querySelector('span')
   this.caption=this.hud.querySelector('small')
   this.grains=[...this.hud.querySelectorAll('i')]
   this.machine=this.hud.querySelector('[data-play=machine]')
   this.return=this.hud.querySelector('[data-play=return]')
   root.addEventListener('click',e=>{
     const b=e.target.closest('button[data-play]')
     if(!b||b.disabled||this.tea.busy)return
     e.stopPropagation();b.blur()
     const [key,id]=b.dataset.play.split(':')
     this.command(key,id)
   })
   this.sync()
 }
 get data(){return this.tea.world.data.purse}
 get site(){return this.tide.site}
 get atPier(){return close(this.w.p,this.site.p,2.36)}
 bag(){return streetsPage(this.tea,this.seating.list)}
 sync(){
   const {tide,w,env,site}=this,day=this.out.market.day
   const progress=todayOutdoors(this.data,day)
   const active=this.out.market.weather==='tears',change=tide.active!==active
   // Capture the pending descent before the tide replaces the walk grid.
   // A manual hover or an Esc brake has no pending destination to reroute.
   const returning=change&&!active&&!w.actor.aboard&&tide.onBank(w.p)
   const redirect=change&&tideFootprint(env.pilot.landing?.end)
   if(change&&w.destination&&(tideFootprint(w.destination.point)||w.destination.spot?.shore))w.stop(true)
   this.progress=progress
   tide.set(active?{active,taken:progress.taken}:null)
   if(redirect){
     env.pilot.stop()
     if(env.pilot.land()&&env.inAir())env.airHint(active?'浅滩露出来了，正在重新靠近落点':'潮水回来了，正在靠岸',2.2)
   }
   if(returning||change&&active&&!w.actor.aboard&&tide.blocked(w.p)){
     w.place(site.p,site.yaw)
     if(!env.inAir())env.say(returning?'潮水回来了，已回到岸边。星砂收在物品栏。':'退潮了，从这里走上木栈道。',4200)
   }
   this.counter.textContent=progress.taken.length+' / '+total
   this.grains.forEach((grain,i)=>grain.classList.toggle('filled',i<progress.taken.length))
 }
 prepare(){
   const {env,out}=this
   if(env.inAir())env.enterWalk()
   env.close()
   this.tea.dismiss();out.hideTray()
   this.seating.cancel()
   env.sky.skyDraw.close()
   this.w.stop(true)
 }
 command(key,id){
   const {out,w,env,site}=this
   if(key==='adventures')return out.adventures.open()
   if(key==='high')return out.adventures.visit(id,'seat')
   if(key==='encounters')return out.vignettes.open()
   if(key==='boats')return out.boats.jump()
   if(key==='trail')return out.trail.start(id)
   if(key==='machine'){
     this.seating.cancel()
     return out.market.arrive('capsule')
   }
   if(key==='paint'){
     if(env.inAir())env.enterWalk()
     env.close();out.show()
     return env.draw()
   }
   if(key==='seat'){
     const seat=this.seating.list.find(q=>q.id===id)
     if(!seat)return
     if(seat.requiresTea&&!this.tea.open)return this.tea.run('home')
     this.prepare()
     w.place(seat.p,seat.yaw)
     if(seat.requiresTea)this.tea.greeted=this.tea.host
     out.show()
     return env.say(seat.place+' · '+seat.name+'　按 E 坐下，P 留影。',3200)
   }
   if(key==='shore'||key==='return'){
     this.prepare()
     out.market.sync()
     w.place(site.p,site.yaw)
     w.pitch=15
     out.show()
     env.say(this.tide.active?'沿木栈道去浅滩，点击发光的贝壳或按 E 走近。':'海上鸟居东岸 · '+this.tideHint(),4200)
   }
 }
 tideHint(){
   if(this.out.market.fixedSky)return '已固定天象，可在风物志恢复自动轮换，或去北门选择蓝眼泪。'
   if(this.data.weather.until>Date.now())return '天象已锁定，可在风物志解除祈愿。'
   if(this.progress.called)return '今日已唤过潮，蓝眼泪降临时再来吧。'
   return '按 E 唤潮，每天免费一次。'
 }
 seat(){
   const {w,seating}=this
   if(seating.active)return seating.current
   const seat=seating.nearest(w.p)
   if(!seat||seat.requiresTea&&!this.tea.open)return null
   // Keep the original landmark action when arriving via its own guide.
   const landmark=w.nearby()
   if(landmark&&flat(w.p,landmark.p)<flat(w.p,seat.p))return null
   if(this.tea.here&&flat(w.p,seat.p)>.84)return null
   return seat
 }
 shellSpot(shell,fromTap=false){
   const near=close(this.w.p,shell.p)
   return {...shell,shore:'shell',name:'星砂',fromTap,yaw:angle(this.w.p,shell.p),
     verb:near?'拾起星砂':'走近星砂 · '+Math.ceil(flat(this.w.p,shell.p))+' m'}
 }
 focus(){
   const {w,tide,site,env}=this
   if(w.actor.aboard||this.tea.editing||this.out.range.active||this.out.market.active||env.sky.skyDraw.active)return null
   const seat=this.seat()
   if(seat)return {...seat,chair:true,verb:this.seating.active?'起身':'坐下发呆'}
   if(!this.atPier&&!(tide.active&&tide.onBank(w.p)))return null
   const shore={...site,shore:'pier',name:'鸟居东岸'}
   if(!tide.active)return {...shore,verb:this.progress.called||this.out.market.fixedSky||this.data.weather.until>Date.now()?'查看潮汐':'免费唤潮 · '+tideMinutes+' 分钟'}
   const shell=tide.remaining().sort((a,b)=>flat(w.p,a.p)-flat(w.p,b.p))[0]
   return shell?this.shellSpot(shell):{...shore,shore:'full',verb:this.atPier?'去扭蛋机':'带星砂回岸'}
 }
 update(focus){
   const {tide,w,hud,progress}=this
   const beach=tide.active&&(this.atPier||tide.onBank(w.p))
   hud.hidden=!beach||!this.tea.words.hidden||!!this.env.sky.skyDraw.active
   if(hud.hidden)return
   const full=progress.taken.length===total
   this.return.hidden=this.atPier
   this.machine.hidden=!full||!this.data.capsule
   const text=full?'已装瓶 · 今日奖励已领取':
     (w.destination?'沿蓝光走向贝壳':focus?.verb==='拾起星砂'?'按 E 收进砂瓶':'点贝壳或按 E 走近')+'　'+timeLeft(this.data.weather,Date.now(),this.out.market.preference)
   if(this.caption.textContent!==text)this.caption.textContent=text
 }
 act(){
   const s=this.focus()
   if(!s)return false
   const {env,w,seating}=this
   if(s.chair){
     if(seating.active)seating.leave()
     else if(env.sky.rod.active||env.sky.snacking)env.say('等手里的动作结束，就能坐下了。')
     else if(seating.enter(w,s)){
       this.tea.dismiss();this.out.hideTray()
       if(env.sky.water.active)env.sky.water.stow()
       env.say(s.name+' · E 或方向键起身，P 拍照。',2800)
     }
     return true
   }
   if(s.shore==='full')this.command(this.atPier?'machine':'return')
   else if(s.shore==='pier'){
     if(this.progress.called||this.out.market.fixedSky||this.data.weather.until>Date.now())env.say(this.tideHint(),3600)
     else this.collect('tide')
   }else this.approach(s)
   return true
 }
 approach(s){
   if(close(this.w.p,s.p))return this.collect('sand',s.id)
   this.tea.dismiss()
   if(!this.w.walkTo(s.p,s))this.env.say('绕到栈道中间，再试一次。')
 }
 arrived(s){
   if(s?.shore!=='shell')return false
   if(s.fromTap)this.collect('sand',s.id)
   else this.env.say('贝壳就在脚边 · 按 E 拾起星砂',2100)
   return true
 }
 async collect(op,id){
   const {w,tide,tea,env}=this
   if(tea.busy||w.actor.aboard)return
   if(op==='tide'?!this.atPier:!tide.remaining().some(q=>q.id===id&&close(w.p,q.p)))return
   const at=Date.now()
   tea.busy=true
   try{
     const ok=await tea.commit({type:'purse',op,id,at,day:dayKey(new Date(at)),until:this.data.weather.until})
     if(!ok){this.out.market.sync();return env.say('潮汐记录已更新，请再看一眼。')}
     const n=this.progress.taken.length
     env.sound.play(op==='tide'?'spring':n===total?'pair':'pin')
     if(op==='tide')return env.say('蓝眼泪退潮了 · 沿新露出的栈道，找五枚发光贝壳。',4300)
     env.say(n===total?'装满一瓶星砂 · 获得扭蛋券 × 1':'拾到星砂　'+n+' / '+total,n===total?4200:1550)
   }catch(error){env.say(error.message,4200)}
   finally{tea.busy=false}
 }
 tap(x,y,z,direction){
   const {tide,w,env}=this
   if(this.seating.active){this.seating.leave();return true}
   if(!tide.active||w.actor.aboard||flat(w.p,this.site.beach)>20)return false
   const v=env.sky.view
   let best=null,limit=Infinity
   for(const shell of tide.remaining()){
     const q=project(v,shell.aim)
     if(!q||q.d>z+.65||q.d>24)continue
     const d=Math.hypot(x-q.x,y-q.y)
     if(d<Math.max(22,innerHeight*.36/q.d)&&d<limit){best=shell;limit=d}
   }
   if(best){this.approach(this.shellSpot(best,true));return true}
   // The GPU depth can be the sea beneath the walkable ribbon. Only take
   // nearer hits on the temporary deck, leaving normal scene picks intact.
   const n=Math.hypot(...direction)
   const hit=tide.hit(v.eye,direction,(Number.isFinite(z)?z*n:75)+.46)
   if(!hit)return false
   if(flat(hit,w.p)<.32)w.stop()
   else if(!w.walkTo(hit))env.say('沿着木板走到浅滩。')
   return true
 }
}
