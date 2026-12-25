// A traveller remembers only a conversation or a show the player actually
// joined. Visiting the programme, crossing the street or taking a photo is free.
import {nearby} from '../npc.js'
import {guestStories} from '../invitation.js'
import {dist,flat} from '../sim.js'
import {btn} from '../scene-editor.js'
import {sharedLens} from '../town/snack-counter.js'
import {corners,maskId,duetReady} from './town-npcs.js'

const lines={
 anna:{
   ask:'你看，伞骨间夹着一小片金纸。替我转转这把伞，看风会把它送去哪儿？',
   watch:'伞沿一转，金纸正好落在我手心！',
   after:'接住了！这片纸正好能折成一枚小小的风车叶。下次吹风时，来看看它吧。',
   again:'我还记得那片金纸打着旋落下来的样子。要不要再转一次伞？',
   wheel:'你看，这阵风还认得我们。咱们一起折的风车，到了伞下转得更快了。'},
 fawn:{
   ask:'廊桥这头风很轻。从「金羽过桥」放一只纸鹤，我在南边等它。',
   watch:'纸鹤往南飞了！我在廊桥这头。',
   after:'刚才那只飞得比灯还高呢。它擦过桥边的时候，我听见纸翅膀轻轻响了一声。',
   again:'还记得我们放的那只纸鹤吗？今天风往这边吹，我替你看着它。'},
 pixie:{
   ask:'想看樱花和雪一起落下吗？拨动台阶边的「樱雪相逢」，我接一朵给你看。',
   watch:'看，你肩上也落了一片！',
   after:'你先别动。你肩上的那一片，和我手心里的正好凑成一对。一起拍张照吧！',
   again:'上次落在你肩上的花瓣，我还记得呢。今天换你来接一片好吗？'},
 megan_fox:{
   ask:'开幕时，纸窗里有一只小狐狸。想让它找到同伴吗？去射靶摊，打中上排蓝狐面两次，再戴着「狐面・蒼」回来。',
   watch:'戴上「狐面・蒼」，看看谁会从纸窗后面跳出来。',
   owned:'你把「狐面・蒼」带来了！戴好再去开幕，我就能照着你的影子演一遍。',
   ready:'这下可分不清谁是狐狸了。去纸窗前按 V 开幕，再试试挥手、指路，或者给我加油。',
   together:'你一挥手，我的尾巴也跟着动了！戴着面具，在我身边从「动作」选挥手、指路或加油，我跟着你演。',
   back:'面具收起来了，我也认得你。那晚一扇纸窗里挤了两只狐狸，连尾巴都摆成了一拍。'}
}

export function streetLine(w,key,seen){
 const story=lines[key]
 if(key==='megan_fox'){
   if(duetReady(w,key))return w.street.duet?story.together:story.ready
   if(w.street.duet)return story.back
   return w.purse.owned.includes(maskId)?story.owned:story.ask
 }
 if(!w.street.shows.includes(key))return story.ask
 if(key==='anna'&&w.invitation.memories.anna?.wheel)return story.wheel
 return seen?story.again:story.after
}
export function streetHint(w,spot){
 const c=corners.find(s=>s.spot===spot)
 if(!c||w.invitation.current?.key===c.key)return ''
 if(duetReady(w,c.key))return w.street.duet?'双狐影戏 · 挥手、指路或加油':'戴着狐面开幕 · 双狐影戏'
 return c.name+'也在这里 · '+(w.street.shows.includes(c.key)?'重温演出':'一起参与')
}

// One gold engraving per place, shared by the route book and the dialogue.
const seals={
 megan_fox:'<path d="M6 5Q20 9 23 15Q28 13 33 15Q36 9 50 5L47 23Q50 31 44 37L30 49Q28 51 26 49L12 37Q6 31 9 23ZM11 12l4 7 3-3M45 12l-4 7-3-3M15 25l8 6q-7 3-8-6ZM41 25l-8 6q7 3 8-6ZM28 18l3 5-3 5-3-5ZM25 40h6l-3 3Z"/>',
 anna:'<path d="M5 26a23 19 0 0 1 46 0q-6-5-12 0-6-5-11 0-5-5-11 0-6-5-12 0ZM28 5v38q0 9-7 5M17 26Q16 15 28 7q12 8 11 19M8 19q20-10 40 0"/><path d="m38 35 4 3 5-2-3 5 3 4-6-1-3 4 1-6-4-3Z" fill="currentColor"/>',
 fawn:'<path d="M4 19 19 33 16 9 32 28 47 19 53 21 48 23 40 35 25 43 19 33 36 30 47 19M19 33 25 43 32 28M25 43 9 39 4 19M38 30 46 37 40 35M12 48q13-3 30 0" />',
 pixie:'<path d="M28 23C12 15 19 3 28 11 37 3 44 15 28 23Z" />'+[72,144,216,288].map(d=>'<path transform="rotate('+d+' 28 28)" d="M28 23C12 15 19 3 28 11 37 3 44 15 28 23Z"/>').join('')+'<circle cx="28" cy="28" r="3" fill="currentColor"/>'
}
function seal(key){
 return '<svg aria-hidden="true" class="streetSeal" viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round">'+seals[key]+'</svg>'
}
// Name the attraction on the travel button. The nearby V prompt shows the
// exact control after arrival, e.g. 看樱雪 leads to a snow globe labelled 落雪.
function showLink(world,key,played){
 if(key==='megan_fox'&&duetReady(world,key))return world.street.duet?'再演双狐':'去演双狐'
 if(key==='anna')return played?'再转一次':'去转伞'
 if(key==='fawn')return played?'再放纸鹤':'去放纸鹤'
 if(key==='pixie')return played?'再看樱雪':'去看樱雪'
 return played?'再看影戏':'去看影戏'
}
export function streetBook(world,spots){
 const {street,invitation}=world
 return '<div class="streetBook">'+corners.map(c=>{
   const {key,place,title,name}=c,s=spots.find(q=>q.id===c.spot)
   const met=street.met.includes(key),played=street.shows.includes(key)
   const waiting=invitation.current?.key===key?guestStories[invitation.current.site][0]:null
   const special=key==='megan_fox'&&(street.duet?'双狐联演 · 已留念':duetReady(world,key)?'狐面已戴 · 去开幕':played?'戴「狐面・蒼」再开幕':'')
   const status=special||(waiting?'已赴约 · '+waiting:met&&played?'已留念 · '+s.name:played?'演出结束 · 去交谈':met?'已相识 · '+s.name:'初见 · '+s.name)
   const actions=waiting?'<button data-fu="stay/meet">去赴约</button>':
    '<button data-city="watch/'+key+'">'+showLink(world,key,played)+'</button><button data-city="meet/'+key+'">去见她</button>'
   return '<article class="streetCard"><div>'+seal(key)+'</div><div><small>'+place+'　·　'+title+'</small><strong>'+name+'</strong><em>'+status+'</em><div>'+actions+'</div></div></article>'
 }).join('')+'</div>'
}

// Only an explicit choice to meet someone lands the player. The show button
// uses the normal V/tap route in both free flight and walking.
export class StreetFriends{
 constructor(tea){this.tea=tea}
 get cast(){return this.tea.decor.street}
 get current(){return this.tea.world.data}
 nearest(reach=2.48){
   const {w,editing,out}=this.tea
   if(editing||out.adventures?.active)return
   return this.cast.actors.find(i=>nearby(w,i,reach))
 }
 portrait(frame){
   const {speaker,w,words}=this.tea
   if(!speaker?.street||words.hidden||!frame?.walk||frame.seat||!nearby(w,speaker,2.7))return frame
   const cam=sharedLens(w,speaker)
   return {...frame,cam,walk:{...frame.walk,streetPortrait:speaker.street.key}}
 }
 async meet(key){
   const {tea}=this,{env,w}=tea
   const stop=this.cast.stops.find(s=>s.key===key)
   if(!stop||tea.editing||tea.out.adventures?.active)return
   if(this.current.invitation.current?.key===key)return tea.friends.stay.travel(this.current.invitation.current.site,false)
   if(env.inAir())env.enterWalk()
   if(!w.city.line(stop.p,stop.front))return env.say('这段路暂时不通，请从另一侧靠近。')
   tea.dismiss();env.close();tea.out.hideTray()
   w.place(stop.p,stop.yaw+(stop.meetPan??-42))
   w.watchFrom=w.p.slice();w.range=3.35;w.pitch=stop.meetPan?12:7
   tea.out.show()
   const i=await this.cast.arrive(key)
   if(tea.editing||flat(w.p,stop.p)>1.2||env.inAir())return
   if(!i)return env.say(this.cast.warning||'会面处已有布景，移开后再来看看。')
   env.say(stop.name+' · 按 E 或点她交谈')
 }
 async talk(i){
   const {tea}=this,{w,env}=tea
   if(!i?.street||this.cast.actor(i.body3D)!==i||tea.editing||tea.out.adventures.active)return
   const {key,place,title,p,yaw}=i.street
   if(this.current.invitation.current?.key===key)return
   if(!nearby(w,i,2.6))return tea.go({id:'npc.'+i.id,p,yaw:yaw-36,name:i.name,verb:'交谈'})
   const seen=this.current.street.met.includes(key)
   if(this.saving)await this.saving
   if(!seen&&!await tea.world.commit({type:'street',key,action:'talk'}))return
   if(!nearby(w,i,2.6)||this.cast.actor(key)!==i||env.inAir()||document.getElementById('nightPage').open)return
   const played=this.current.street.shows.includes(key)
   const recent=this.reply?.key===key&&this.reply.until>env.sky.town.street.time
   const text=streetLine(this.current,key,seen&&!recent)
   const visit='<button class="'+(played?'smallBtn':'smallGold')+'" data-city="watch/'+key+'">'+showLink(this.current,key,played)+'</button>'
   const mask=key==='megan_fox'&&!duetReady(this.current,key)
   const extra=!mask?'':this.current.purse.owned.includes(maskId)?btn('streetMask','戴上狐面','smallGold'):
     '<button class="smallBtn" data-range="go">去射靶</button>'
   const choices=extra+(played?btn('streetPhoto','一起合影',mask?'smallBtn':'smallGold'):'')+visit+btn('quiet','回头见')
   tea.speak(text,choices,seen?'return':'hello',i)
   const head=tea.words.querySelector('.npcHead')
   head.querySelector('small').textContent=place+' · '+title
   head.querySelector('.npcFace').outerHTML=seal(key)
   this.reply=null
   if(tea.world.warning)env.say(tea.world.warning)
 }
 async wear(){
   const {tea}=this,i=tea.speaker
   if(i?.street?.key!=='megan_fox'||!nearby(tea.w,i,2.6)||tea.editing)return
   if(await tea.commit({type:'purse',op:'wear',slot:'head',id:maskId})){
     await this.talk(i)
     tea.env.say('已戴上「狐面・蒼」 · 到纸窗前开幕')
   }
 }
 mirror(id){
   const {tea}=this,key='megan_fox',i=this.cast.actor(key)
   if(!i||!this.current.street.duet||!duetReady(this.current,key)||tea.editing||tea.out.adventures?.active)return
   if(['wave','rally','point'].includes(id)&&dist(tea.w.p,[i.x,i.y,i.z])<5.4)this.cast.react(key,id)
 }
 respond(spot){
   const {tea}=this,{env}=tea,s=env.sky.town.street
   const c=corners.find(q=>q.spot===spot.id)
   if(!c||tea.editing||tea.out.adventures?.active||this.current.invitation.current?.key===c.key)return
   const duo=duetReady(this.current,c.key)
   if(!this.cast.react(c.key,duo?'wave':'show'))return
   // Only the actual, manually opened performance can inherit a partner.
   // Rehearsals and the next unmasked performance have their own visit.
   const visit=s.visits.get(spot)
   if(visit)visit.partner=duo?maskId:c.key
   if(duo&&!env.inAir())tea.w.gesture('wave')
   const reply=this.reply={key:c.key,until:s.time+12}
   const perform=async()=>{
     const i=await this.cast.arrive(c.key)
     if(!i||this.current.invitation.current?.key===c.key||this.reply!==reply)return
     const fresh=!this.current.street.shows.includes(c.key)||duo&&!this.current.street.duet
     if(fresh&&!await tea.world.commit({type:'street',key:c.key,action:'show',spot:c.spot})){
       if(!this.current.street.shows.includes(c.key)||duo&&!this.current.street.duet)env.say('保存中，请稍后再参与一次。')
       return
     }
     if(this.cast.actor(c.key)!==i||this.reply!==reply)return
     const title=c.key==='megan_fox'&&!duo?spot.name:c.title
     const watch=duo?(env.inAir()?'认出你啦！落地再一起挥手吧。':'我跟上啦！再试试「动作」里的指路、加油。'):
       c.key==='anna'&&i.carries?'这阵风还认得我们，风车也跟着转起来了！':lines[c.key].watch
     env.say((fresh?'新回忆 · '+title+'　':'')+c.name+'「'+watch+'」',4100)
   }
   this.saving=perform().catch(e=>tea.error(e.message))
 }
 follow(){
   const {env}=this.tea,town=env.sky.town
   if(!this.reply||this.reply.until<town.street.time)return
   const i=this.cast.actor(this.reply.key)
   if(i&&dist(env.inAir()?env.pilot.p:this.tea.w.p,[i.x,i.y,i.z])<13)return i
 }
}
