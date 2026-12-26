import {alongTheWay,answerFor,rambleStories,sharedScenes,travelerId} from './ramble.js'
import {TravelDiary} from './travel-diary.js'
import {RambleDesk} from './ramble-desk.js'
import {seal} from '../scene/street-friends.js'
import {flat} from '../sim.js'
import {nearby} from '../npc.js'
import {btn} from '../scene-editor.js'
import {eligible,rambleDestination} from './companion-walk.js'

const el=id=>document.getElementById(id)
const choice=(key,label,gold=false)=>btn('companion/'+key,label,gold?'smallGold':'smallBtn')
const cheers={
 'hiakari-inori':{fortune:'先摇一摇，等一支签自己探出头。',tea:'是我喜欢的茶香。门口的灯先交给我提吧。'},
 'kirishima-mio':{range:'瞄准前面那一排，等它摆回来！'},
 arch:{capsule:'把手转一圈，猜猜这次是什么颜色？',snack:'有甜甜的味道！要不要给我也留一份？'},
 ds:{stall:'捞网放平一点，等小金鱼自己游过来。'},
 star_lan:{range:'中了就举起手，我来给你打拍子！',fireworks:'一、二，抬头！下一朵花火就要开了。'},
 tml:{stall:'看那片红色，像不像落在水里的樱花瓣？'}
}

function visit(tea){
 const out=tea.out,c=tea.decor.companion,w=tea.w
 const close=(s,r)=>s&&Math.abs(w.p[2]-s.p[2])<1.16&&flat(w.p,s.p)<r
 for(const k of c.profile.loves){
   if(k==='stall'&&close(out.pond?.sites.find(s=>s.key==='stall'),3.5))return k
   if(k==='range'&&close(out.range?.site,4.2))return k
   if(k==='tea'&&tea.open&&close(tea.points.room,3.45))return k
   if(k==='fireworks'&&close(w.list.find(s=>s.id==='fireworks'),4.1))return k
   if(close(out.market?.sites[k],3.8))return k
 }
 return null
}
export class CompanionMenu{
 constructor(tea){
   this.tea=tea
   this.pending=new WeakMap()
   const c=this.walk=tea.decor.companion
   this.diary=c.diary=new TravelDiary(this)
   this.desk=new RambleDesk(this)
   c.special=id=>(tea.world.data.purse.food.friends[id]?.likes||0)>0
   c.surroundings=()=>visit(tea)
   c.onAssignment=()=>!!(tea.out.field?.post?.current||tea.out.field?.request||tea.editing)
   c.caption=line=>tea.env.say(line,2950)
   const tag=this.tag=document.createElement('button')
   tag.id='rambleTag';tag.hidden=true;tag.dataset.fu='companion/desk'
   tag.innerHTML='<span></span><i hidden aria-live="polite"></i><small></small>'
   this.bubble=tag.querySelector('i')
   tag.title='同行旅伴 · 交谈、选路、合影或告别'
   el('walkHud').append(tag)
 }
 get guest(){return this.tea.speaker}
 get world(){return this.tea.world.data}
 get route(){return answerFor(this.world,this.walk.id)||this.walk.localAnswer}
 site(entry){return entry&&this.tea.w.list.find(s=>s.id===entry.site)}
 here(entry){return !!entry&&this.tea.w.nearby()?.id===entry.site}
 approach(site){return rambleDestination(this.tea.w.city,site)}
 story(i){
   return rambleStories[travelerId(i)]||{
     topic:'沿路的风景',greeting:i.line||'不用赶路，今晚的风正好。',
     question:'今晚你想在热闹的地方多留一会儿，还是去听听水声？',
     options:[
       {say:'去看花火',site:'fireworks',reply:'那就去海上舞殿吧。我帮你看着天上第一朵花。',arrive:'站在这里，连脚下的海水都跟着花火亮起来。'},
       {say:'去听水声',site:'river',reply:'月读川床有个靠水的位置，我们可以慢慢走过去。',arrive:'听，河灯漂过去的时候，水声也跟着它走远了。'}
     ]
   }
 }
 invite(i){
   if(!eligible(i))return ''
   const c=this.walk,talk=choice('topics','聊聊')+this.tea.party.invite(i)
   if(c.matches(i))return talk+choice('photo',c.special(i.model)?'专属合拍':'双人合拍',true)+choice('leave','结束同行')
   return talk+choice('start',c.actor?'换这位同行':'一起逛逛')
 }
 panel(){
   const c=this.walk
   if(!c.actor)return ''
   const info=c.profile?c.profile.where+' · '+(c.special(c.model)?c.profile.title:'送一次最爱小吃开启专属姿势'):
     c.actor.floating?'轻盈飞行 · 起飞后也会跟着你':'随步同行 · 起飞后等你落地再会合'
   const title=rambleStories[c.id]?.name||'自设旅人'
   return `<section class="guestCard"><div><strong>正在与 ${title} 同行</strong>
     <p>${info}</p><div class="fuRow">
     ${choice('desk','聊聊',true)+choice('photo','双人合拍')+(c.profile?choice('spot','去合影地标'):'')+btn('journal/card','同行手帐')+this.tea.party.invite(c.actor)+choice('leave','结束同行')}</div></div></section>`
 }
 // Use the normal world dialogue. The portrait, face and reaction belong to
 // the actor in front of the player, even after changing from a street stop.
 speak(i,text,actions,heading,type='reply'){
   const {tea}=this
   tea.speak(text,actions,type,i)
   const head=tea.words.querySelector('.npcHead')
   head.querySelector('small').textContent=heading
   if(i.body3D)head.querySelector('.npcFace').outerHTML=seal(i.body3D)
 }
 topics(i){
   const id=travelerId(i),story=this.story(i)
   const prior=this.world.ramble?.answers[id]
   const done=this.walk.id===id?this.diary.log.done:this.world.ramble.journal?.travelers[id]?.done
   const buttons=story.options.map((a,k)=>choice('pick'+k,a.say+(done&1<<k?'　✦ 留念':prior?.seen&1<<k?'  ✓':''))).join('')
   const route=this.walk.matches(i)?this.route:answerFor(this.world,id)
   this.speak(i,story.question,buttons+this.walkLink(i,route)+
     choice('back','返回'),story.topic+(prior?' · 上次选了「'+story.options[prior.last].say+'」':''))
   this.tea.words.dataset.ramble='question'
 }
 walkLink(i,entry){
   const c=this.walk
   const route=this.site(entry)
   const join=!c.matches(i)
   const goal=route&&!this.here(entry)?choice('route',(join&&c.actor?'换人去':'一起去')+route.name,true):''
   return goal+(join?choice('start',c.actor?'换这位同行':'随便逛逛',!goal):'')
 }
 async pick(i,index){
   const {tea}=this,id=travelerId(i),story=this.story(i),reply=story.options[index]
   if(!reply||tea.words.dataset.ramble!=='question')return
   if(id&&this.world.ramble.answers[id]?.last!==index){
     if(!await tea.world.commit({type:'ramble',id,option:index}))return tea.env.say('请稍后再选一次。')
     if(tea.speaker!==i||tea.words.hidden||tea.env.inAir()||el('nightPage').open)return
   }
   if(!id)this.pending.set(i,reply)
   if(this.walk.matches(i)){this.walk.localAnswer=reply;this.reached=null}
   const onSite=this.here(reply)
   this.speak(i,onSite?reply.arrive:reply.reply,this.walkLink(i,reply)+
     (this.walk.matches(i)?choice('desk','同行安排'):'')+choice('topics','换个回答'),
     story.topic+' · '+reply.say,'return')
   tea.words.dataset.ramble='answer'
 }
 talk(){
   const c=this.walk,i=c.actor
   if(!i)return
   if(c.pause)return this.tea.env.say(c.waiting?'回到地面的步道上，再和旅伴会合。':'一起回到步道上，再停下来聊聊吧。')
   // A click in the middle of a corner is a request to stop and talk.
   // Wait until both faces are on the same side of the obstruction.
   const w=this.tea.w
   if(!nearby(w,i,3.25)){
     w.stop(true)
     this.meet={guest:i,at:w.p.slice(),until:w.time+6}
     return this.tea.env.say('等'+i.name+'走到身边再聊。',1800)
   }
   this.meet=null
   const entry=this.route,here=this.here(entry)
   const place=c.profile?.places.some(k=>{
     const s=k==='gateTea'?this.tea.points.gate:this.tea.w.list.find(v=>v.id===k)
     return s&&flat(s.p,this.tea.w.p)<4.3
   })
   const story=this.story(i),site=this.tea.w.nearby()
   const share=site&&sharedScenes[site.id]?choice('share',sharedScenes[site.id][0],true):''
   const text=here?entry.arrive:cheers[c.model]?.[c.reaction?.key]||
     (entry?'你选了「'+entry.say+'」。'+entry.reply:
       place&&c.special(c.model)?c.profile.quote:story.greeting)
   const hint=this.diary.hint(),next=this.diary.invite()
   this.speak(i,text+(hint&&(!entry||here||this.diary.atTarget())?'　'+hint:''),share+(next?choice('hint',next,!share):'')+choice('topics',story.topic,!share)+this.walkLink(i,entry)+
     choice('photo',c.special(i.model)?'专属合拍':'双人合拍')+(c.profile&&!place?choice('spot','合影地标'):'')+
     choice('side','换边走')+this.tea.party.invite(i)+btn('journal/card','同行手帐')+choice('leave','结束同行')+btn('friends','换旅伴'),
     here?this.site(entry).name+' · 一路同行':i.floating?'同行中 · 可以一起飞':'同行中 · 落地再会合',
     here?'return':'reply')
   this.tea.words.dataset.ramble='desk'
   if(here)this.reached=entry
 }
 // Separate from moonToast: receiving a stamp or an achievement must not
 // cover the companion's answer. Using walking time pauses it on the title.
 asideLine(text){
   this.bubble.textContent=text
   this.bubble.hidden=false
   this.until=this.tea.w.time+Math.min(7,2.9+text.length*.083)
 }
 resetNotes(){
   this.pal=this.walk.actor
   this.aside=false
   this.last=this.reached=null
   this.bubble.hidden=true
 }
 celebrate(site){
   const {tea,walk:c}=this,i=c.actor,scene=sharedScenes[site.id]
   if(!i||!scene||c.pause||!nearby(tea.w,i,3.35))return
   c.celebration={key:site.id,time:0}
   if(i.body3D)tea.decor.remark(i,'show')
   if(this.route?.site===site.id)this.reached=this.route
   if(!this.diary.share(site))this.asideLine(scene[1])
 }
 notice(){
   this.desk.tick()
   const {tea,walk:c,tag}=this
   const i=c.actor
   tag.hidden=!i||!tea.words.hidden||tea.editing||!!tea.env.sky.water?.active||!!tea.out.adventures?.active
   if(this.meet){
     const {guest,at,until}=this.meet,w=tea.w
     if(i!==guest||tag.hidden||c.pause||w.destination||el('nightPage').open||w.time>until||flat(w.p,at)>.72)this.meet=null
     else if(nearby(w,i,3.25)){
       tag.hidden=true
       return this.talk()
     }
   }
   if(!i){this.pal=null;return}
   const answer=this.route,arrived=this.here(answer)
   const site=tea.w.nearby()
   const roofPair=c.pause==='air'&&tea.w.roof&&i.floating
   tag.dataset.fu=roofPair?'companion/photo':'companion/desk'
   const award=this.diary.award
   const status=award?.actor===i&&award.until>tea.w.time?award.text:
     this.meet?'等候旅伴':c.waiting?'在地面等候':roofPair?(i.perched?'并肩合拍':'屋顶合拍'):c.pause?'空中同行':arrived?'听听感想':
     tea.w.destination?.spot?.ramble?'去'+tea.w.destination.spot.name:
     sharedScenes[site?.id]?.[0]||'同行 · 聊聊'
   if(tag.firstChild.textContent!==i.name)tag.firstChild.textContent=i.name
   if(tag.lastChild.textContent!==status)tag.lastChild.textContent=status
   tag.classList.toggle('rambleHere',!!arrived)
   if(this.pal!==i)this.resetNotes()
   if(!this.bubble.hidden&&(tag.hidden||c.pause||tea.w.time>this.until))this.bubble.hidden=true
   if(tag.hidden||c.pause||el('nightPage').open)return
   if(c.rejoined){
     c.rejoined=false
     if(!arrived)this.asideLine('又会合啦。接下来往哪边走？')
   }
   if(!this.aside&&alongTheWay[c.id]&&c.distance>11&&tea.w.amount>.28&&!arrived&&
      (!tea.w.destination||tea.w.left>7)&&this.bubble.hidden&&nearby(tea.w,i,3.3)){
     this.aside=true
     tea.decor.remark(i,'reply')
     this.asideLine(alongTheWay[c.id])
     return
   }
   if(tea.w.destination)return
   if(arrived&&answer!==this.reached&&nearby(tea.w,i,3.3)){
     this.reached=answer
     tea.decor.remark(i,'return')
     this.asideLine(answer.arrive)
     return
   }
   const key=c.reaction?.key
   if(!key){this.last=null;return}
   if(c.reaction===this.last||c.reaction.time<.38||c.reaction.time>2.55||!this.bubble.hidden)return
   this.last=c.reaction
   this.asideLine(cheers[c.model][key])
 }
 present(i){
   const {tea}=this,{decor,w}=tea
   if(!i||!eligible(i)||this.guest!==i||tea.words.hidden||w.roof||tea.out.adventures?.active)return false
   if(i===tea.host)return tea.open&&!!tea.here
   if(!nearby(w,i,3.55))return false
   if(i.body3D)return i===decor.invitee||decor.street.actor(i.body3D)===i
   return decor.ready(i)&&(decor.residents.includes(i)||decor.guests.includes(i))
 }
 async start(i,choose=false){
   const {tea,walk:c}=this,{w,env,decor}=tea
   const answer=c.matches(i)?this.route:answerFor(this.world,travelerId(i))||this.pending.get(i)
   if(!c.matches(i)){
     const prior=this.diary.active,route=this.route
     if(!decor.follow(w,i))return
     if(prior)this.diary.finish(prior,route)
     c.localAnswer=answer
     this.pending.delete(i)
     this.resetNotes()
     await this.diary.begin()
     // Leave the tight meeting shot for a two-person walking frame. A
     // manually chosen close-up or a wider camera stays under player control.
     if(!w.pan&&(w.watchFrom&&w.range===3.35||w.range===3.8)){
       w.watchFrom=null;w.range=4.48;w.pitch=11
     }
     tea.greeted=i===tea.host?i:null
   }
   tea.dismiss()
   env.close()
   const target=choose&&this.site(answer)
   if(target&&!this.here(answer)){
     if(!w.walkTo(this.approach(target),{...target,ramble:true}))return env.say('这里没有直通的步道，可以从手帐前往'+target.name+'。')
     return env.say('和'+c.actor.name+'去'+target.name+' · 按 E 停步，WASD 可随时改道。',3300)
   }
   this.asideLine(this.story(i).greeting)
 }
 async action(k){
   const {tea,walk:c}=this,{w,env,decor,speaker:i}=tea
   if(tea.editing||w.actor.aboard)return
   if(['topics','back','pick0','pick1','start','route'].includes(k)){
     if(!this.present(i))return
     if(k==='topics')return this.topics(i)
     if(k==='back')return c.matches(i)?this.talk():tea.engage(i)
     if(k.startsWith('pick'))return this.pick(i,Number(k.at(-1)))
     return this.start(i,k==='route')
   }
   if(!c.actor)return
   if(k==='desk'||k==='chat'){
     env.close()
     if(k==='chat'&&c.actor.site)return tea.friends.talk(c.actor)
     return this.talk()
   }
   if(k==='hint')return this.diary.request()
   if(k==='share'){
     const site=w.nearby()
     if(!site||!sharedScenes[site.id]||c.pause||!this.present(i)||!c.matches(i))return
     tea.dismiss()
     return tea.out.atLandmark(site)
   }
   if(k==='side'){
     c.switchSide()
     tea.dismiss()
     env.say('换一边走 · 窄路上会前后通行')
     return
   }
   if(k==='leave'){
     const name=c.actor.name
     env.close();tea.dismiss()
     if(w.destination?.spot?.ramble)w.stop()
     this.diary.finish()
     decor.follow(w,null)
     this.desk.prompt()
     tea.greeted=tea.here?tea.host:tea.friends.resident
     env.say('和'+name+'道别了，下次见。',2350)
   }
   if(k==='spot'&&c.profile){
     const next=c.profile.places.map(k=>k==='gateTea'?tea.points.gate:w.list.find(v=>v.id===k))
       .filter(Boolean).sort((a,b)=>flat(w.p,a.p)-flat(w.p,b.p))[0]
     if(!next)return
     tea.go(next,true)
     decor.locate(w,true)
     env.say('抵达'+next.name+'　·　按 P '+(c.special(c.model)?'拍「'+c.profile.title+'」':'双人合拍'),3150)
   }
   if(k==='photo'){
     if(c.pause&&!(c.pause==='air'&&w.roof&&c.actor.floating))return env.say('回到步道上，再一起合影吧。')
     env.close();tea.dismiss();w.stop(true);tea.out.show()
     c.request=true
     try{el('walkHud').querySelector('[data-night="photo"]').click()}
     finally{c.request=false}
   }
 }
}
