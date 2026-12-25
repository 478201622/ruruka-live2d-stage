import {SNACKS,snackById,giftThanks,giftWish,giftRecap} from '../stalls/snacks.js'
import {seasonalDish,snackPanel,snackQuick,snackFriend,snackInventory,snackOffer,storyActions,snackReview,snackRoute} from './snack-view.js'
import {snackArt} from './snack-art.js'
import {heading} from '../night-controls.js'
import {clearSight} from '../revel/visibility.js'
import {hosts,pos} from '../npc.js'
import {angle,blend,flat,wrap,tilt as pitchTo} from '../sim.js'
import {lensAt} from '../walkview.js'
import {shows} from '../revel/program.js'

const el=id=>document.getElementById(id)
const voice={tml:'05',arch:'06',ds:'07','hiakari-inori':'08','kirishima-mio':'09',star_lan:'10'}
const labelBlockers='#cityJoin,#lampLabel,#walkShortcuts,#teaTag,#guideStrip,.guideStrip,#moonToast,#walkSeal,#cityDock button'
const overlaps=(x,y,w,h,r)=>r.width&&r.height&&x<r.right+5&&x+w>r.left-5&&y<r.bottom+5&&y+h>r.top-5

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

// Only change the arrival angle after the player explicitly jumps to a
// recipient. Leave free walking and the camera's own photo orbit untouched.
function giftAngle(w,actor){
 const point=pos(actor),p=w.p,axis=angle(p,point)
 const props=[...shows,...(w.sky?.town?.street?.spots||[])].filter(s=>!s.large&&!s.floor&&!s.rail&&flat(p,s.p)<7&&Math.abs(p[2]-s.p[2])<2.6)
 let high=-Infinity,best
 for(const side of [64,82,46,98,110,-62,-82])for(const pitch of [12,24]){
   const yaw=wrap(axis-side),cam=lensAt(w.city,[p[0],p[1],p[2]+1.035],yaw,pitch,3.8,44,.22)
   if(cam.span<2.2)continue
   const dx=wrap(angle(cam.p,point)-cam.yaw)
   if(Math.abs(dx)>32||Math.abs(dx)<11)continue
   let score=cam.span*2-Math.abs(dx-19)*.18-Math.abs(side-68)*.015-pitch*.07
   if(score<high)continue
   for(const z of [.71,actor.size*.81,actor.size+.1]){
     if(interruption(w.city,props,cam.p,point,z))score-=19
   }
   if(score>high){best={yaw,pitch};high=score}
 }
 if(!best)return
 w.viewYaw=best.yaw
 w.pitch=best.pitch
 w.facing=axis
 w.viewAssist=null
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
   this.wish=document.createElement('button')
   this.wish.id='snackWish'
   this.wish.hidden=true
   el('walkHud').append(this.wish)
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
   return sky.water.active||sky.wardrobe.grip!=='free'||sky.wardrobe.showing?.(this.purse.hand)?'draw':'eat'
 }
 get continuing(){return this.reply?.page<2&&this.tea.speaker===this.reply.actor}
 get conversation(){
   const {words}=this.tea
   if(words.hidden)return ''
   if(words.querySelector('.snackTalk'))return this.continuing?'继续对话':'收起回礼'
   return words.querySelector('.snackThanks')?'收起礼袋':''
 }
 get canGive(){
   return !!this.food.gift&&!this.busy&&!this.tea.busy&&!this.env.sky.snacking&&
     !this.out.market?.active&&!this.out.range.active&&!!snackFriend(this.tea)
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
   this.slot=(this.requested||this.food.held)&&!this.food.gift?'gift':'held'
   if(this.requested){this.id=this.requested;this.requested=null}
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
 // The existing name tag owns conversations. A separate wish only occupies
 // free space above it. When the keeper has no name tag use the head projection.
 overhead(actor){
   const {tea,w,env,wish}=this
   const hide=()=>{if(!wish.hidden)wish.hidden=true}
   if(!actor||!tea.words.hidden||env.sky.water.active||w.event?.age<2.5||el('nightPage').open)return hide()
   const label=tea.friends.label,keeper=actor===tea.decor.keeper
   if(!keeper&&(label.hidden||label.dataset.fu!=='call/'+actor.site||label.dataset.tag==='归灯'))return hide()
   const p=pos(actor),v=env.sky.view
   p[2]+=actor.size+.1
   if(!v||!clearSight(w.city,v.eye,p))return hide()
   let x,y
   if(keeper){
     const m=v.VP,[a,b,c]=p,d=m[3]*a+m[7]*b+m[11]*c+m[15]
     if(d<.5)return hide()
     x=(1+(m[0]*a+m[4]*b+m[8]*c+m[12])/d)*innerWidth*.5
     y=(1-(m[1]*a+m[5]*b+m[9]*c+m[13])/d)*innerHeight*.5
   }else{
     const r=label.getBoundingClientRect()
     x=r.left+r.width*.5;y=r.top
   }
   const left=Math.round(x-95),top=Math.round(y-38)
   if(left<12||left+190>innerWidth-12||top<98||top>innerHeight-174)return hide()
   for(const b of document.querySelectorAll(labelBlockers)){
     if(!b.hidden&&overlaps(left,top,190,32,b.getBoundingClientRect()))return hide()
   }
   const key='offer:'+actor.model
   if(wish.dataset.snack!==key){
     const data=giftWish(this.food,actor.model)
     wish.textContent='♡ 想吃 '+data.dish
     wish.title=data.line
     wish.dataset.snack=key
   }
   wish.style.left=left+'px'
   wish.style.top=top+'px'
   wish.hidden=false
 }
 update(blocked=false){
   const {held,gift}=this.food
   const hide=!!(blocked||this.active||this.tea.editing||this.w.actor.aboard||this.env.inAir())
   const who=hide?null:snackFriend(this.tea)
   this.overhead(who)
   const acting=!this.tea.words.hidden&&this.tea.words.querySelector('.snackTalk,.snackThanks')
   if(hide||!held&&!gift||acting){this.quick.hidden=true;return}
   const mode=held?this.mode:''
   const key=[this.food.seq,held?.id,held?.bites,gift?.id,who?.model,mode].join('/')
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
   if(pay==='coins'&&purse.coins<meal.price||pay==='snack'&&!purse.snack||pay==='dango'&&(!purse.parlor.dango||id!=='seasalt_dango'))return
   await this.transact({action:'buy',id,slot,pay},(before,after)=>{
     this.hooks.afterBuy?.({id,slot})
     this.hooks.pulse?.({id,slot})
     const amount=pay==='dango'?meal.name+'券 −1':pay==='snack'?'小吃券 −1':'星币 −'+(before.coins-after.coins)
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
     if(!bites)this.out.env.night?.('nightSnack0'+(SNACKS.indexOf(meal)+1))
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
 offer(npc){
   if(this.busy||this.tea.busy||this.out.range.active||this.out.market.active)return false
   const actor=snackFriend(this.tea,npc)
   if(!actor)return false
   this.reply=null
   const wish=giftWish(this.food,actor.model)
   this.tea.speak(wish.line,snackOffer(this.food,actor.model),'hello',actor)
   return true
 }
 async give(npc){
   const id=this.food.gift?.id,prior=this.food.friends[npc]
   if(this.env.sky.snacking)return this.tell('先吃完这一口。')
   const actor=this.canGive&&snackFriend(this.tea,npc)
   if(!actor||!prior)return this.tell('走到旅伴身边，面对面送给她吧。')
   const thanks=giftThanks(id,npc,prior.likes)
   if(!thanks)return
   this.env.close()
   this.w.stop(true)
   await this.transact({action:'give',id,npc},(before,after)=>{
     const earned=after.coins-before.coins
     const prize='sparkler_stick'
     const unlocked=!before.owned.includes(prize)&&after.owned.includes(prize)
     if(snackFriend(this.tea,npc)!==actor){
       this.env.say(hosts[npc][0]+' 收下了礼袋 · 谢礼 +'+earned+' 星币')
       return
     }
     this.reply={actor,id,thanks,earned,unlocked,page:0,seq:after.food.seq}
     this.line()
   })
 }
 line(){
   const r=this.reply
   if(!r)return
   const {actor,thanks,page}=r,npc=actor.model
   if(this.food.seq!==r.seq||snackFriend(this.tea,npc)!==actor){
     this.reply=null
     this.tea.dismiss()
     return this.env.say('已收下回礼。可在小吃袋回顾旅伴的故事。')
   }
   if(page<2){
     this.w.gesture(page===0?'promise':thanks.pose,false)
     this.w.facing=angle(this.w.p,pos(actor))
   }
   const speaker=page===1?hosts[npc][0]:'露露卡'
   this.tea.speak(thanks.lines[page],storyActions(r),page===1?'return':'gift',actor)
   const head=this.tea.words.querySelector('.npcHead')
   head.classList.add('snackTalk')
   head.dataset.speaker=page===1?'friend':'player'
   if(page!==1)head.insertAdjacentHTML('afterbegin',snackArt(r.id))
   head.querySelector('b').textContent=speaker
   head.querySelector('small').textContent=thanks.title+'　'+(page+1)+' / 3'
   const specific=thanks.tier===(npc==='star_lan'||npc==='hiakari-inori'?3:1)
   const tag=!page?(thanks.mint?'11':thanks.liked?'01':'12'):
     !thanks.liked||thanks.repeat?null:page===1?(specific?voice[npc]:null):'0'+(thanks.tier+1)
   if(tag)this.out.env.night?.('nightGift'+tag)
 }
 next(){
   const r=this.reply
   if(!r||r.page>=2||this.tea.words.hidden||this.tea.speaker!==r.actor||!this.tea.words.querySelector('.snackTalk'))return
   r.page++
   this.line()
 }
 review(npc,tier){
   const entry=giftWish(this.food,npc)
   if(!entry)return
   this.tea.dismiss()
   this.env.page('snack-history',heading(entry.name,'close',entry.likes?'赠礼回顾':'今夜心愿')+
     snackReview(this.food,npc,Number(tier)))
 }
 async visit(npc){
   const route=snackRoute(this.tea,npc)
   if(!route)return this.tea.friends.directory()
   await this.tea.run(route.key)
   const actor=snackFriend(this.tea,npc)
   if(actor&&this.food.gift&&this.offer(npc)&&!this.w.pan){
     giftAngle(this.w,actor)
     this.arrival={actor,origin:this.w.p.slice(),lens:sharedLens(this.w,actor),yaw:this.w.viewYaw,pitch:this.w.pitch,range:this.w.range}
   }
 }
 frame(f){
   const {arrival:a,tea,w}=this
   if(!a)return
   if(flat(w.p,a.origin)>.12||a.actor!==tea.speaker||!this.conversation||w.pan||w.destination||a.yaw!==w.viewYaw||a.range!==w.range||a.pitch!==w.pitch){
     this.arrival=null
     return
   }
   f.cam=a.lens
 }
 memory(npc,tier){
   const entry=giftRecap(this.food,npc).find(q=>q.tier===Number(tier))
   if(!entry)return
   if(entry.tier===1)return this.out.field.visit(entry.sight)
   const site=entry.spot==='tea'?this.tea.points.room:this.w.list.find(s=>s.id===entry.spot)
   if(entry.spot==='tea'&&!this.tea.open)return this.tea.run('home')
   if(!site)return
   this.out.field.go(site)
   this.env.say(entry.tip,4900)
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
   const [key,arg,tier]=action.split(':')
   if(this.active){
     if(key==='leave')return this.hooks.leave()
     if(key==='pick'&&snackById(arg)){this.id=arg;return this.render()}
     if(key==='slot'&&(arg==='held'||arg==='gift')){this.slot=arg;return this.render()}
     if(key==='buy'&&['coins','snack','dango'].includes(arg))return this.buy(arg)
     return
   }
   if(key==='bite')return this.unpack()
   if(key==='offer')return this.offer(arg)
   if(key==='give')return this.give(arg)
   if(key==='next')return this.next()
   if(key==='wish'||key==='review')return this.review(arg,tier)
   if(key==='sight')return this.memory(arg,tier)
   if(key==='photo')return this.photo()
   if(key==='go'){
     this.requested=snackById(arg)?.id
     return this.hooks.go()
   }
   if(key==='bag')return this.tea.run('bag/snacks')
   if(key==='find')return this.visit(arg)
 }
}
