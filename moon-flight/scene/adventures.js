import {adventureSites,koiDeck} from './setpiece-anchors.js'
import {setpieceLens} from './setpieces.js'
import {createClimb,adventureLens} from '../motion/climb.js'
import {createChase,tickChase,actChase,chaseEvent,chaseHint,chaseSteer,resetChasePosition} from '../play/chase.js'
import {shotIndices,hitRadius,teaRange} from '../play/chase-hits.js'
import {onGround,lensAt} from '../grounds.js'
import {angle,dist,tilt,clamp,wrap,flat,clear} from '../sim.js'
import {project} from '../sky.js'
import {skillFor} from '../arcana.js'
import {invitation,subjects,middleCue,voiceOf,scenePhase,hasRoute,showpiece} from './invitations.js'
import {createStage,invitePage} from './adventure-page.js'

const up=(p,d)=>[p[0],p[1],p[2]+d]
const el=id=>document.getElementById(id)
const isOpen=()=>document.querySelector('#nightPage[open],#modal[open],#outfitPanel:not([hidden])')
const same=(a,b)=>a&&b&&a.phase===b.phase&&a.step===b.step&&a.hit===b.hit&&a.count===b.count
const counter=r=>({phase:r.phase,step:r.step,hit:r.hits.length,count:r.ring})

// Owns the handoff between a Street walk and FreeFlight. No second canvas,
// animation loop, world transaction or keyboard state for normal movement.
export class Adventures{
 constructor(out,camera){
   this.out=out;this.env=out.env;this.w=out.trip;this.tea=out.tea
   this.sky=this.env.sky;this.pilot=this.env.pilot;this.camera=camera
   this.sites=adventureSites(this.sky.city)
   this.ui=createStage(this)
   this.token=0;this.active=false;this.run=null;this.seats=[]
   this.stage=this.env.stage
   const tap=e=>{
     const b=e.target.closest('[data-trip]')
     if(!b||b.disabled)return
     e.stopPropagation();b.blur()
     if(b.dataset.trip!=='follow')this.command(b.dataset.trip)
   }
   el('nightPage').addEventListener('click',tap)
   const pane=this.ui.pane
   pane.addEventListener('click',tap)
   pane.addEventListener('pointerdown',e=>{
     if(!e.target.closest('button'))return
     e.stopPropagation()
     if(e.target.closest('[data-trip=follow]')){
       pane.setPointerCapture(e.pointerId)
       this.pointer=e.pointerId
     }
   })
   const release=e=>{if(e.pointerId===this.pointer)this.pointer=null}
   for(const k of ['pointerup','pointercancel','lostpointercapture'])pane.addEventListener(k,release)
   addEventListener('keyup',e=>{if(e.key.toLowerCase()==='h')this.hold=false},true)
   addEventListener('blur',()=>this.release())
   document.addEventListener('visibilitychange',()=>this.release())
   this.env.aimTrip=(p,uv)=>this.aim(p,uv)
   this.env.canvas.addEventListener('pointermove',e=>{
     if(this.active&&this.env.inAir()&&(e.buttons&1))this.manual=true
   })
 }
 get record(){return this.tea.world.data.purse.setpieces}
 get guiding(){return !!(this.hold||this.pointer!=null)&&hasRoute(this.run)}
 get canShine(){return this.equipped&&skillFor(this.sky.wardrobe)==='shine'&&!this.sky.water.active}
 get tool(){return this.hint?.tool||'shine'}
 get equipped(){
   const {water,wardrobe:w}=this.sky
   if(water.active)return this.run?.phase==='shadows'
   return skillFor(w)===this.tool&&w.grip!=='free'&&w.id===(this.tool==='rain'?'shadow':'white')
 }
 release(){this.hold=false;this.pointer=null}
 get blocked(){return this.camera.view||this.camera.busy||document.hidden||isOpen()}
 open(id){
   if(this.saving)return
   if(id&&invitation(id))return this.visit(id)
   if(this.active)this.leave()
   this.out.hideTray();this.tea.dismiss();this.w.stop()
   this.env.page('adventures',invitePage(this.record.done,this.tea.open))
 }
 async visit(id,visit=''){
   const q=invitation(id),site=this.sites[id]
   if(!q||!site||this.saving||this.changing)return
   if(visit&&(!this.record.done[id]||visit==='seat'&&!site.seat||visit==='encore'&&!showpiece(id)))return
   if(id==='tea'&&!this.tea.open)return this.open()
   if(this.active)this.leave()
   if(this.env.inAir())this.env.enterWalk()
   const {sky,w,env,out}=this
   const seq=++this.token
   env.close();out.hideTray();this.tea.dismiss();out.trail.clear()
   sky.seating.cancel();sky.skyDraw.clear();sky.water.release();sky.rod.cancel()
   out.field.untrack();out.vignettes.hide();sky.town.setVignette([])
   this.origin={p:w.p.slice(),yaw:w.yaw,kit:sky.water.active?sky.water.kit:null}
   if(sky.water.active)sky.water.stow()
   this.run=createChase(id,site,{city:sky.city,deck:koiDeck})
   this.climb=createClimb(site,{city:sky.city,koiDeck})
   this.q=q;this.site=site;this.review=!!visit;this.mode=visit?'done':'intro'
   this.error=this.changing=this.hold=this.saving=false
   this.age=0;this.stepAt=this.hitAt=0;this.part=0;this.trail=[];this.memo=null;this.orbit=null
   this.speech=null;this.spell=null;this.hit=null;this.previous=null
   this.active=true;this.manual=false;this.stage.dataset.invitation=id
   if(id==='koi'||id==='crane')sky.water.travelHit((from,p)=>this.waterHit(from,p),uv=>
     ['shadows','chase'].includes(this.run.phase)?this.aim(null,uv):null)
   this.lens=adventureLens(sky.city,site)
   this.spawn(-1)
   if(visit){
     this.run.phase='done';this.run.step=site.climb.length
     if(site.seat){
       this.spawn(site.climb.length-1)
       if(visit==='seat'||id==='tea')this.climb.sit(site.end,0)
     }else{
       const p=id==='whale'?up(site.end,1.3):id==='crane'?up(site.end,.5):site.end
       this.run.target=id==='crane'?site.end.slice():null
       this.flyTo(p,id==='koi'?170:80)
     }
   }
   this.hint=chaseHint(this.run)
   this.ui.show()
   if(!env.inAir())out.show()
   await Promise.resolve(sky.decor.adventure?.prepare(site,this.mode)).catch(()=>false)
   if(seq!==this.token)return
   if(this.mode==='intro')this.say(1)
 }
 spawn(index){
   const {site,w,run:r,climb:c}=this
   w.place(site.start,site.yaw)
   c.resume(index,r.time)
   this.syncFeet()
   resetChasePosition(r,w.p,false)
   this.orbit=null
 }
 syncFeet(){
   const {w,climb:c}=this
   if(!c.active)return
   w.p=c.p;w.actor.p=up(w.p,1.6);w.height=w.p[2]
   w.yaw=w.viewYaw=w.actor.yaw=c.yaw
   w.landing=null
 }
 begin(){
   if(this.mode!=='intro')return
   this.mode='play';this.age=0
   if(!this.part)this.say(1)
   this.out.show()
   this.ui.show()
 }
 say(part){
   if(this.review||this.part>=part)return
   this.part=part;this.speech=voiceOf(this.q,part)
   this.env.night?.(this.speech)
 }
 relevant(key){return this.active&&key===this.speech}
 leave(){
   if(!this.active||this.saving)return
   ++this.token
   this.active=false;this.release();this.ui.clear()
   delete this.stage.dataset.invitation
   this.sky.water.travelHit(null);this.sky.water.stow();this.sky.rod.cancel()
   if(this.origin.kit!=null)this.sky.water.equip(this.origin.kit)
   this.sky.decor.adventure?.clear()
   this.climb.cancel();this.run=null
   this.env.returnToFoot(this.origin.p,this.origin.yaw)
   this.out.show()
 }

 flyTo(p,yaw,pitch=6){
   this.climb.takeoff()
   this.env.launch(p,yaw,pitch)
   resetChasePosition(this.run,p,true)
   this.hint=chaseHint(this.run)
 }
 takeoff(){
   if(!this.active||this.env.inAir())return
   if(this.mode==='intro')this.begin()
   if(this.mode==='done')return this.leave()
   const {run:r,climb:c,site:s,sky}=this
   // Use the same waist clearance as a normal takeoff. On a narrow
   // overhang the outer edge of the current grip can be the free side.
   const pos=c.active?c.p:this.w.p
   let p=up(pos,1.286)
   if(!clear(sky.city,p)){
     const edge=r.step?s.climb[r.step-1].p:s.start
     const free=[up(pos,1.435),up(pos,1.655),up(edge,1.286)].find(x=>clear(sky.city,x))
     if(!free)return this.ui.only('这根横梁上方过窄，等脚落稳再按 B')
     p=free
   }
   const goal=r.phase==='climb'?this.hint?.p:s.id==='koi'?r.targets[0]:s.id==='tea'?r.targets[r.hits.length]:s.route[1]
   const yaw=goal&&flat(pos,goal)>.08?angle(pos,goal):c.yaw
   this.flyTo(p,yaw,7)
   this.pilot.wings=0
   this.manual=false
   if(r.id==='koi'&&r.phase==='launch'&&r.boarded){
     // The float follows a moving deck. Integrate its launch through
     // FreeFlight so cards and steering can interrupt the rising arc.
     this.pilot.ascent={start:p,end:s.end,time:0,duration:1.38}
     this.pilot.yaw=155;this.pilot.pitch=19
   }
   this.env.sound.play('spring')
   this.orbit=null
 }
 dock(seat=false){
   if(!this.active)return
   const {run:r,site:s}=this
   const last=s.climb.length-1
   const deck=r.id==='koi'&&r.boarded
   const i=seat?last:deck?'board':r.step-1
   this.release()
   this.env.returnToFoot(s.start,s.yaw)
   this.spawn(i)
   if(seat)this.climb.sit(s.end,r.time)
   this.hint=chaseHint(r)
   this.out.show()
 }
 rescue(){
   if(!this.active||this.mode!=='play')return
   const {run:r,site:s,pilot}=this
   if(!r.air||!['escort','chase','shadows','stars','fuse','return'].includes(r.phase))return this.dock()
   const i=r.nextRing===-1?s.rings.length:r.nextRing
   const p=(r.id==='tea'?up(s.end,2.75):r.id==='koi'?s.end:s.rings[i-1]||s.route[0]).slice()
   if(!clear(this.sky.city,p))return this.dock()
   const q=this.hint?.p||s.end
   this.release()
   pilot.place(p,angle(p,q))
   resetChasePosition(r,p,true)
   this.ui.only('已回到安全位置，进度保留')
 }
 sit(){
   if(this.mode==='done'&&this.site.seat){
     if(this.climb.sitting)this.climb.stand()
     else this.climb.sit(this.site.end,this.run.time)
     return
   }
   if(this.run.phase==='sit'&&!this.climb.sitting)this.dock(true)
 }
 async equip(){
   if(this.changing)return
   if(this.sky.rod.active){
     // A hit is final even though the staff is still winding down.
     if(this.sky.rod.active!==this.hit)return
     this.sky.rod.cancel()
   }
   const {sky,token}=this,w=sky.wardrobe
   const skin=this.tool==='rain'?'shadow':'white'
   this.changing=true
   sky.water.stow()
   if(!this.pilot.ascent)this.pilot.stop()
   try{
     if(w.id!==skin)await w.change(skin)
     if(this.token!==token)return
     if(w.accessory!==skin)await w.equip(skin)
     if(this.token!==token)return
     w.hold('carry')
     if(!this.equipped)this.ui.only('造型还在加载，请稍后再试')
   }finally{if(this.token===token)this.changing=false}
 }
 step(){
   if(this.mode==='intro')return this.begin()
   if(this.mode!=='play'||this.changing)return
   const {climb:c,run:r}=this
   if(r.phase==='sit')return this.sit()
   if(r.phase==='climb'||r.phase==='board'){
     if(r.air)return this.dock()
     if(!c.press(this.w.p,r.time)&&!c.busy)this.ui.only(c.hint)
   }else if(this.hint?.kind==='launch')this.takeoff()
   else if(this.hint?.kind==='shot'){
     if(!this.equipped)return this.equip()
     this.cast()
   }
 }
 command(cmd){
   this.env.sound.unlock()
   const [act,id]=cmd.split('/')
   if(act==='door'){this.env.close();return this.tea.run('home')}
   if(act==='meet')return this.visit(id)
   if(act==='seat'||act==='encore')return this.visit(id,act)
   if(!this.active||this.saving)return
   switch(act){
   case 'list':return this.open()
   case 'begin':return this.begin()
   case 'retry':return this.visit(this.q.id)
   case 'save':return this.finish()
   case 'leave':return this.leave()
   case 'photo':return this.env.takePhoto(this.frame,this.time)
   case 'step':return this.step()
   case 'dock':return this.dock()
   case 'launch':return this.takeoff()
   case 'rescue':return this.rescue()
   case 'equip':return this.equip()
   case 'cast':return this.cast()
   case 'sit':return this.sit()
   }
 }
 key(e,k){
   if(!this.active||this.blocked||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return false
   if(e.target.closest('input,textarea,select,[contenteditable]'))return false
   if(e.shiftKey&&k==='r'||k==='p'||k==='F2')return false
   if(this.sky.rod.active&&k==='Escape')this.sky.rod.cancel()
   const air=this.env.inAir(),phase=this.run.phase
   if(k==='h'&&air){
     if(this.mode==='play'&&hasRoute(this.run))this.hold=true
     else if(!e.repeat)this.ui.only('自己飞行 · W A S D　空格升高　Q 下降')
     return true
   }
   if(k==='Escape'||k==='r'){
     if(!e.repeat){
       this.release()
       if(k==='r'&&this.mode==='play')this.rescue()
       else if(air&&this.mode==='play')this.pilot.stop()
       else this.leave()
     }
     return true
   }
   if(k==='b'){
     if(!e.repeat){
       if(this.mode==='done')this.leave()
       else if(air)phase==='sit'?this.sit():this.dock()
       else this.takeoff()
     }
     return true
   }
   if(k==='e'||k===' '){
     if(e.target.closest('button')&&k===' ')return false
     if(this.mode==='done'){
       if(k==='e'&&!e.repeat)this.sit()
       return true
     }
     if(air&&k==='e'&&phase==='shadows'&&this.sky.water.active){
       if(!e.repeat)this.equip()
       return true
     }
     if(air&&(k===' '||phase!=='sit'&&!(this.hint?.kind==='shot'&&!this.equipped)))return false
     if(!e.repeat){this.env.sound.unlock();this.step()}
     return true
   }
   if(['g','c','x','i','l','v','m'].includes(k)&&!(k==='m'&&air)){
     if(!e.repeat)this.ui.only('先点「离开」回到街上，可再从旅伴邀约出发')
     return true
   }
   return false
 }
 input(dt,raw){
   if(!this.active)return raw
   const {run:r,pilot:p}=this
   if(this.mode==='done'||this.changing)return {daily:raw.daily}
   if(raw.side||raw.forward||raw.up||raw.turn)this.manual=true
   if(this.guiding)this.manual=false
   const h=this.hint
   if(h?.kind==='shot'&&!p.action&&!this.manual&&!p.ascent&&
      (r.id==='koi'||r.id==='tea'&&dist(p.p,h.p)<teaRange)){
     const yaw=angle(p.p,h.p)-15,pitch=clamp(-tilt(p.p,h.p)+3,-36,50)
     const u=1-Math.exp(-7.2*dt)
     p.orbit(clamp(wrap(yaw-p.yaw)*u,-170*dt,170*dt),(pitch-p.pitch)*u)
     p.face=wrap(p.face+wrap(yaw+15-p.face)*u)
   }
   const steer=this.guiding&&!(raw.side||raw.forward||raw.up||raw.turn)?chaseSteer(r,p,dt):null
   if(steer){
     p.orbit(steer.dx,steer.dy)
     return {...steer.input,daily:raw.daily}
   }
   return {...raw,boost:(raw.boost||1)*r.multiplier}
 }

 aim(p,uv){
   const r=this.run
   if(!this.active||this.mode!=='play'||this.blocked)return p
   const crane=r.id==='crane'&&r.phase==='chase'
   const pts=crane?[r.halo,r.target]:shotIndices(r).map(i=>r.targets[i])
   if(!uv)return p||pts.find(t=>t===this.hint?.p)||pts[0]
   let best=45
   for(const target of pts){
     const q=project(this.sky.view,target)
     if(!q)continue
     const delta=Math.hypot(uv[0]*innerWidth-q.x,uv[1]*innerHeight-q.y)
     if(delta<best){p=target;best=delta}
   }
   return p
 }
 cast(){
   if(this.sky.rod.active||this.changing||this.blocked)return
   if(this.run.phase==='stars'&&dist(this.run.p,this.hint.p)>teaRange)return this.ui.only('再飞近一点，灯塔周围的金圈会亮起来')
   if(!this.equipped)return this.equip()
   if(!this.sky.water.active)this.env.tools.fire(this.aim())
 }
 waterHit(from,p){
   const r=this.run
   if(!this.active||this.mode!=='play'||!r.air||!(r.phase==='shadows'||r.id==='crane'&&r.phase==='chase'))return false
   const moving=r.phase==='shadows'
   if(moving&&!shotIndices(r).some(i=>dist(p,r.targets[i])<=hitRadius.shadows))return false
   if(!moving&&(r.stun>0||dist(p,r.target)>hitRadius.halo&&dist(p,r.halo)>hitRadius.halo))return false
   return actChase(r,{type:'shot',tool:'water',from,p})
 }
 impacts(){
   const spell=this.sky.rod.active,r=this.run
   if(!spell||spell.gallery||!spell.target)return
   const tool=spell.id,from=up(r.p,r.air?.12:1.16),p=spell.target
   if(this.spell!==spell){
     this.spell=spell
     actChase(r,{type:'aim',tool,from,p})
   }
   if(this.hit===spell||spell.time<(tool==='rain'?2.01:2.266))return
   this.hit=spell
   const ok=actChase(r,{type:'shot',from,tool,p})
   if(!ok&&this.hint?.kind==='shot'){
     const near=r.phase==='stars'&&dist(r.p,this.hint.p)>teaRange
     this.ui.only(near?'靠近灯塔再施法 · 距离 9.5 米内':tool!==this.tool?'这次需要换一支法杖':'没有击中，轻按 K 再试一次')
   }
 }
 tick(dt,air){
   if(!this.active)return
   const {run:r,climb:c}=this
   if(!air)this.w.time+=dt
   this.age+=dt
   if(this.mode!=='play'){
     if(c.active&&this.mode==='done'){c.tick(dt,r.time+this.age);this.syncFeet()}
     return
   }
   if(!air){
     const e=c.tick(dt,r.elapsed+dt)
     this.syncFeet()
     if(e){
       const landed=actChase(r,e)
       if(landed){
         this.stepAt=r.time
         this.env.sound.play(e.type==='board'?'launch':'pin')
         if(r.id==='hat'&&r.step>2)this.env.sound.play('bell',r.step%3)
       }else if(e.type==='board')this.spawn(r.step-1)
     }
   }
   const p=air?this.pilot.p:this.w.p
   tickChase(r,dt,{p,air})
   this.impacts()
   if(air){
     if(r.target&&(!this.trail.length||dist(r.target,this.trail.at(-1))>.43)){
       this.trail.push(r.target.slice())
       if(this.trail.length>14)this.trail.shift()
     }
   }
   const next=counter(r),old=this.previous
   const hint=chaseHint(r)
   // Floating lanterns can trade nearest position every frame. Keep the
   // chosen one until a hit or a deliberate change in the route.
   if(r.phase==='shadows'&&this.hint?.kind==='shot'&&old?.hit===r.hits.length&&
      !r.hits.includes(this.hint.index))Object.assign(hint,{index:this.hint.index,p:this.hint.p})
   this.hint=hint
   if(!same(next,old)){
     this.previous=next;this.orbit=null
     if(old?.hit<r.hits.length)this.manual=false
     if(old?.count<r.ring){this.env.sound.play('bell',r.ring%3);this.ui.only(r.id==='whale'?'莲花灯门亮起 · '+r.ring+' / 5':'穿环加速　+35%',960)}
     if(old?.hit<r.hits.length){this.hitAt=r.time;this.env.sound.play('pin');this.ui.only('命中　✦　'+r.hits.length,920)}
     if(old?.phase!==next.phase)this.age=0
   }
   if(middleCue(r))this.say(2)
   if(r.phase==='done')this.finish()
 }
 async finish(){
   if(this.saving||this.review||this.memo||this.run?.phase!=='done')return
   const r=this.run,id=r.id,before=this.record,previous=before.done[id],seq=this.token
   const ev=chaseEvent(r,before.seq)
   this.mode='done';this.age=0;this.saving=true;this.release();this.error=false
   this.hint=null;this.orbit=null
   this.pilot.stop();this.sky.water.stow()
   if(id==='hat'||id==='crane')this.sky.rod.cancel()
   this.say(3)
   this.env.sound.play('pair')
   this.sky.decor.adventure?.prepare(this.site,'done')?.catch(()=>{})
   try{
     const ok=await this.tea.commit(ev)
     if(seq!==this.token)return
     if(!ok)throw Error('记录已变化')
     this.memo={first:!previous,best:!!previous&&r.ms<previous.best}
   }catch{
     this.error=true
   }finally{
     if(this.token===seq){this.saving=false;this.ui.show()}
   }
 }

 orbitBy(dx,dy,mult=1){
   if(!this.active||!this.frame?.cam||this.env.inAir())return
   const c=this.frame.cam,o=this.orbit||{yaw:c.yaw,pitch:-c.pitch,range:c.span||3.56}
   this.orbit={yaw:wrap(o.yaw+dx),pitch:clamp(o.pitch+dy,-42,69),range:clamp(o.range*mult,1.4,9.5)}
 }
 decorate(f,time){
   const book=this.record
   if(this.book!==book){
     this.book=book
     this.seats=['owl','tea'].filter(id=>book?.done[id]).map(k=>this.sites[k])
   }
   if(!this.active){
     if(this.seats.length)f.adventure={site:null,seats:this.seats,time}
     return
   }
   const {run:r,site:s,climb:c,mode,hint:h}=this
   // Stretch only the handoff. The result clock stopped at true contact,
   // so this beat never counts towards the 28 second gold medal.
   const catching=mode==='done'&&f.free&&(r.id==='hat'||r.id==='crane')
   const age=catching&&!this.review?this.age-.46*Math.min(1,this.age):this.age
   const at=r.time+(mode==='play'?0:age)
   if(f.walk){
     if(mode==='intro'&&!this.orbit){
       const loc=this.lens.hero||{p:s.start,yaw:s.yaw}
       f.hero=onGround(this.w.city,loc.p,loc.yaw,{time:this.w.time})
       f.cam=this.lens;f.walk.p=loc.p
     }else{
       const aim=!this.orbit&&!c.busy&&!c.sitting&&h?.kind==='shot'
       c.frame(f,this.sky.wardrobe.id,aim?false:this.orbit)
       if(aim){
         const point=up(c.p,1.1)
         // Shift both actor and sight away from centre, keeping more sea
         // above the crosshair. Test the shoulder as well as the target.
         const yaw=angle(point,h.p),pitch=-tilt(point,h.p)+3
         f.hero.yaw=yaw
         const cam=dir=>lensAt(this.sky.city,point,yaw-dir*14,pitch,3.96,45,dir*.77,0,true)
         f.cam=cam(1)
         if(f.cam.span<2.85){
           const left=cam(-1)
           if(left.span>f.cam.span)f.cam=left
         }
       }
     }
   }
   if(f.free&&mode==='play'&&!this.manual&&h?.kind==='shot'&&!this.pilot.action){
     if(r.id==='koi'&&this.pilot.ascent){
       const target=up(f.hero.p,.24)
       f.cam=lensAt(this.sky.city,target,158,34,4.8,54,.59,0,true)
     }else if(r.id==='koi'||r.id==='tea'&&dist(r.p,h.p)<=teaRange)
       f.cam=lensAt(this.sky.city,f.hero.p,this.pilot.yaw,this.pilot.pitch,this.pilot.range,48,.94,0,true)
   }
   const data=f.adventure={site:s,time:at,step:r.step,phase:scenePhase(r,mode),stage:r.phase,age,
     stepAge:Math.max(0,at-this.stepAt),hitAge:Math.max(0,at-this.hitAt),
     focus:r.target,halo:r.halo,targets:r.targets,targetYaw:r.targetYaw,hits:r.hits.length,hitIds:r.hits,
     next:r.ring,nextRing:r.nextRing,ringIds:r.rings,waiting:r.waiting,stun:r.stun,path:r.path,
     whale:r.id==='whale'?r.target:null,hero:f.hero.p,trail:this.trail,seats:this.seats,
     deck:s.id==='koi'?koiDeck(s,at):null}
   if(mode==='done'&&!c.sitting&&!this.orbit){
     if(r.id==='koi'){
       const p=[13,-79,15.6],aim=[-3.24,-90.4,25]
       f.cam={p,yaw:angle(p,aim),pitch:tilt(p,aim),roll:0,fov:60}
     }else if(catching){
       // Frame face and open palm together. P can move in for the crane.
       const hat=r.id==='hat',pull=this.review?0:Math.max(0,1-this.age/1.08)**2
       f.cam=lensAt(this.sky.city,up(f.hero.p,.18),f.hero.yaw+(hat?183:190)-pull*6,hat?-3:4,3.69+pull*.66,45,.17,0,true)
     }else if(subjects[r.id])f.cam=setpieceLens(data)||f.cam
   }
   this.frame=f;this.time=time
 }
 snapshot(f){
   this.release()
   if(!this.active||this.mode!=='done'||this.climb.sitting)return f
   const name=subjects[this.q.id]
   if(!name)return f
   return {...f,cam:setpieceLens(f.adventure)||f.cam}
 }
 render(){if(this.active)this.ui.show()}
}
