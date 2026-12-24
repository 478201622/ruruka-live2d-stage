import {snackById,giftThanks} from '../stalls/snacks.js'
import {seasonalDish,snackPanel,snackQuick,snackFriend,snackInventory,snackReply,snackRoute} from './snack-view.js'
import {hosts,pos} from '../npc.js'
import {angle,blend,flat,wrap,tilt as pitchTo} from '../sim.js'
import {lensAt} from '../walkview.js'
import {shows} from '../revel/program.js'

const el=id=>document.getElementById(id)

// lensAt protects the camera. The legs and faces are off the optical axis:
// test them separately against pillars and the temporary festival displays.
function interruption(city,props,eye,p,z){
 const dx=p[0]-eye[0],dy=p[1]-eye[1],dz=p[2]+z-eye[2]
 for(const s of props){
   const [x,y,h]=s.p
   const u=Math.max(0,((x-eye[0])*dx+(y-eye[1])*dy)/(dx*dx+dy*dy||1))
   if(u>=1||eye[2]+u*dz>h+(s.height||2.3))continue
   if(Math.hypot(eye[0]+u*dx-x,eye[1]+u*dy-y)<(s.radius||s.keepOut||.8)+.15)return true
 }
 if(city.solid){
   const n=Math.ceil(Math.hypot(dx,dy,dz)/.079)
   for(let i=1;i<n;i++)if(city.solid(eye[0]+i/n*dx,eye[1]+i/n*dy,eye[2]+i/n*dz))return true
 }
 return false
}
export function sharedLens(w,friend){
 const a=w.p,b=pos(friend),mid=blend(a,b,.5),axis=angle(a,b)
 mid[2]+=.96
 const reach=2.98+flat(a,b)*.36
 const props=[...shows,...(w.sky?.town?.street?.spots||[])].filter(s=>!s.large&&!s.floor&&!s.rail&&
   flat(mid,s.p)<6&&Math.abs(mid[2]-s.p[2])<2.6)
 let best,score=-Infinity
 for(const side of [90,-90,78,-78,102,-102,64,-64,116,-116,48,-48,132,-132])for(const tilt of [7,19,31]){
   const yaw=wrap(axis+side)
   let cam=lensAt(w.city,mid,yaw,tilt,reach,43)
   // If the rail clips the camera at waist height, compose above it. Aim
   // at both faces rather than putting the top rail in the central third.
   if(cam.span<2){
     const high=lensAt(w.city,[mid[0],mid[1],mid[2]+.83],yaw,tilt,reach,43)
     if(high.span>cam.span){
       high.pitch=pitchTo(high.p,[mid[0],mid[1],mid[2]+.49])
       high.fov=29+Math.max(0,flat(a,b)-2)*5
       cam=high
     }
   }
   const rankBase=Math.min(0,cam.span-reach)*6+Math.min(0,cam.span-2.15)*120-Math.abs(90-Math.abs(side))*.033
     -Math.abs(wrap(w.viewYaw-yaw))*.0016-(tilt-7)*.051
   if(rankBase<=score)continue
   let rank=rankBase
   for(const p of [a,b]){
     for(const [z,cost] of [[1.49,18],[1.2,12],[.84,6],[.44,3]]){
       if(interruption(w.city,props,cam.p,p,z))rank-=cost
     }
   }
   if(cam.span<reach)cam.fov=Math.min(60,2*Math.atan(Math.tan(cam.fov*Math.PI/360)*reach/cam.span)*180/Math.PI)
   if(rank>score){score=rank;best=cam}
 }
 return best
}

export class SnackCounter{
 constructor(out,hooks={}){
   this.out=out
   this.tea=out.tea
   this.w=out.trip
   this.env=out.env
   this.hooks=hooks
   this.id='mint_cone'
   this.slot='held'
   this.busy=false
   this.env.root.insertAdjacentHTML('beforeend','<section id="snackCounter" aria-label="祭典小吃" hidden></section>')
   el('walkHud').insertAdjacentHTML('beforeend','<aside id="snackQuick" aria-label="随身小吃" hidden></aside>')
   this.panel=el('snackCounter')
   this.quick=el('snackQuick')
   this.env.root.addEventListener('click',e=>{
     const b=e.target.closest('button[data-snack]')
     if(!b||b.disabled)return
     e.stopPropagation();b.blur()
     if(el('nightPage').open&&!b.closest('#nightPage'))return
     if(this.active!==this.panel.contains(b)||this.busy)return
     this.command(b.dataset.snack).catch(error=>this.tell(error.message))
   })
 }
 get active(){return !this.panel.hidden}
 get purse(){return this.tea.world.data.purse}
 get food(){return this.purse.food}
 get mode(){
   const {sky}=this.env
   if(sky.snacking)return 'chew'
   if(this.busy||this.tea.busy||sky.wardrobe.pending||sky.rod.active||this.w.landing!=null||this.w.action)return 'wait'
   return sky.water.active||sky.wardrobe.grip!=='free'?'draw':'eat'
 }
 get canBite(){
   return !!this.food.held&&!this.active&&!this.env.inAir()&&!this.w.actor.aboard&&
     !this.tea.editing&&this.tea.words.hidden&&!this.out.range.active&&this.mode==='eat'
 }
 open(){
   if(this.season!==this.purse.season){
     this.season=this.purse.season
     this.id=seasonalDish(this.season)||'mint_cone'
   }
   this.slot=this.food.held&&!this.food.gift?'gift':'held'
   this.quick.hidden=true
   this.panel.hidden=false
   this.render()
 }
 close(){
   this.panel.hidden=true
   this.panel.replaceChildren()
 }
 render(text){
   if(!this.active)return
   this.panel.innerHTML=snackPanel(this.purse,this.id,this.slot)
   if(text)this.tell(text)
 }
 tell(text){
   if(this.active)this.panel.querySelector('.snackPrompt').textContent=text
   else this.tea.error(text)
 }
 bag(){return snackInventory(this.tea)}
 update(blocked=false){
   const {held,gift}=this.food
   const hide=!!(blocked||this.active||!held&&!gift||this.tea.editing||this.w.actor.aboard||this.env.inAir())
   if(hide){this.quick.hidden=true;return}
   const who=gift?snackFriend(this.tea):null,mode=held?this.mode:''
   const key=[held?.id,held?.bites,gift?.id,who?.model,mode].join('/')
   if(key!==this.display){
     this.quick.innerHTML=snackQuick(this.food,who,mode)
     this.display=key
   }
   this.quick.hidden=false
 }
 async transact(order,success){
   if(this.busy||this.tea.busy)return
   const before=this.purse
   this.busy=this.tea.busy=true
   try{
     const ok=await this.tea.commit({type:'purse',op:'food',seq:before.food.seq,...order})
     if(!ok)return this.tell('小吃记录已变化，请重新选择。')
     success(before,this.purse)
   }catch(error){this.tell(error.message)}
   finally{
     this.busy=this.tea.busy=false
   }
 }
 async buy(pay){
   const {id,slot,purse}=this,meal=snackById(id)
   if(!this.active||!meal||this.food[slot])return
   if(pay==='coins'&&purse.coins<meal.price||pay==='snack'&&!purse.snack)return
   await this.transact({action:'buy',id,slot,pay},(before,after)=>{
     this.hooks.afterBuy?.({id,slot})
     this.hooks.pulse?.({id,slot})
     const amount=pay==='snack'?'小吃券 −1':'星币 −'+(before.coins-after.coins)
     const text=slot==='gift'?'礼袋已装好，去找旅伴吧。':'带着逛街，点「尝一口」吃三口。'
     this.render(amount+'　'+text)
   })
 }
 async bite(){
   if(!this.canBite)return
   const {id,bites}=this.food.held
   const meal=snackById(id)
   await this.transact({action:'bite',id},()=>{
     const timing={id,bites:bites+1}
     if(this.hooks.afterBite)this.hooks.afterBite(timing)
     else this.env.sky.biteSnack(timing)
     this.env.say(meal.lines[bites],2350)
   })
 }
 async unpack(){
   if(!this.food.held)return
   this.env.close()
   if(this.env.inAir())this.env.enterWalk()
   this.tea.dismiss()
   const {id}=this.food.held
   if(this.mode==='draw'){
     this.hooks.afterBuy?.({id,slot:'held',resume:true})
     this.env.say('拿好了，点「尝一口」享用。')
   }else if(this.mode==='wait')this.env.say('稍等片刻再尝吧。')
   else await this.bite()
 }
 async give(npc){
   const id=this.food.gift?.id
   const thanks=giftThanks(id,npc),actor=thanks&&snackFriend(this.tea,npc)
   if(!actor)return this.tell('走到旅伴身边，面对面送给她吧。')
   if(this.env.sky.snacking)return this.tell('先吃完这一口。')
   this.env.close()
   this.w.stop()
   await this.transact({action:'give',id,npc},(before,after)=>{
     const earned=after.coins-before.coins
     const prize='sparkler_stick'
     const unlocked=!before.owned.includes(prize)&&after.owned.includes(prize)
     if(snackFriend(this.tea,npc)!==actor){
       this.env.say(hosts[npc][0]+' 收下了礼袋 · 谢礼 +'+earned+' 星币')
       return
     }
     this.reply={actor,thanks}
     this.w.gesture(thanks.pose)
     this.tea.speak(thanks.text,snackReply(earned,thanks,unlocked),thanks.liked?'return':'gift',actor)
   })
 }
 photo(){
   const reply=this.reply
   if(!reply||this.tea.words.hidden||this.tea.speaker!==reply.actor||snackFriend(this.tea,reply.actor.model)!==reply.actor)return
   const {actor,thanks}=reply
   const walk=this.out.frame
   this.tea.dismiss()
   this.out.frame={...walk,cam:sharedLens(this.w,actor),walk:{...walk.walk,companionPortrait:pos(actor)}}
   try{el('walkHud').querySelector('[data-night="photo"]').click()}
   finally{this.out.frame=walk}
   if(el('findHud').hidden)return
   const pose=el('snapPose')
   pose.value=thanks.pose
   pose.dispatchEvent(new Event('input',{bubbles:true}))
   this.env.say(thanks.caption,2900)
 }
 async command(action){
   const [key,arg]=action.split(':')
   if(this.active){
     if(key==='leave')return this.hooks.leave()
     if(key==='pick'&&snackById(arg)){this.id=arg;return this.render()}
     if(key==='slot'&&(arg==='held'||arg==='gift')){this.slot=arg;return this.render()}
     if(key==='buy'&&(arg==='coins'||arg==='snack'))return this.buy(arg)
     return
   }
   if(key==='bite')return this.unpack()
   if(key==='give')return this.give(arg)
   if(key==='photo')return this.photo()
   if(key==='go')return this.hooks.go()
   if(key==='bag')return this.tea.run('bag/snacks')
   if(key==='find'){
     const route=snackRoute(this.tea,arg)
     if(route)return this.tea.run(route.key)
     this.tea.friends.directory()
   }
 }
}
