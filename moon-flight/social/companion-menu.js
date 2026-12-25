import {flat} from '../sim.js'
import {nearby} from '../npc.js'
import {btn} from '../scene-editor.js'
import {partners} from './companion-walk.js'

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
   const c=this.walk=tea.decor.companion
   c.special=id=>(tea.world.data.purse.food.friends[id]?.likes||0)>0
   c.surroundings=()=>visit(tea)
   c.onAssignment=()=>!!(tea.out.field?.post?.current||tea.out.field?.request||tea.editing)
   c.caption=line=>tea.env.say(line,2950)
 }
 invite(i){
   if(!Object.hasOwn(partners,i?.model))return ''
   const c=this.walk
   if(c.matches(i))return choice('photo',c.special(i.model)?'专属合拍':'双人合拍',true)+choice('leave','结束同行')
   return choice('start',c.actor?'换成'+i.name+'同行':'一起逛一会儿')
 }
 panel(){
   const c=this.walk
   if(!c.actor)return ''
   return `<section class="guestCard"><div><strong>正在与 ${c.actor.name} 同行</strong>
     <p>${c.profile.where} · ${c.special(c.model)?c.profile.title:'送一次最爱小吃开启专属姿势'}</p><div class="fuRow">
     ${choice('photo','双人合拍',true)+choice('spot','去合影地标')+choice('leave','结束同行')}</div></div></section>`
 }
 talk(){
   const c=this.walk,i=c.actor
   if(!i)return
   const place=c.profile.places.some(k=>{
     const s=k==='gateTea'?this.tea.points.gate:this.tea.w.list.find(v=>v.id===k)
     return s&&flat(s.p,this.tea.w.p)<4.3
   })
   const text=cheers[c.model][c.reaction?.key]||(!c.special(c.model)?
     c.profile.tip+' 送我一份最爱的小吃，就能拍「'+c.profile.title+'」了。':
     place?c.profile.quote:c.profile.tip+' 去'+c.profile.where+'拍张「'+c.profile.title+'」吧。')
   this.tea.speak(text,this.invite(i)+(place?'':choice('spot','去合影地标'))+btn('friends','换旅伴'),'reply',i)
 }
 notice(){
   const {tea,walk:c}=this
   const key=c.reaction?.key
   if(!key){this.last=null;return}
   if(c.reaction===this.last||c.reaction.time<.38||!tea.words.hidden||tea.w.destination||
     c.reaction.time>2.55||!el('moonToast').hidden||el('nightPage').open)return
   this.last=c.reaction
   tea.env.say(c.actor.name+'　'+cheers[c.model][key],2780)
 }
 action(k){
   const {tea,walk:c}=this,{w,env,decor,speaker:i}=tea
   if(tea.editing||w.actor.aboard)return
   if(k==='start'){
     if(!i||tea.words.hidden||c.matches(i)||!decor.ready(i)||!Object.hasOwn(partners,i.model))return
     if(i===tea.host?!tea.open||!tea.here:!decor.residents.includes(i)||!nearby(w,i,3.25))return
     tea.dismiss()
     if(!decor.follow(w,i))return
     tea.greeted=i===tea.host?i:null
     env.say(i.name+' 和你同行了 · 按 P 合拍，点名牌交谈',3150)
     return
   }
   if(!c.actor)return
   if(k==='chat'){
     if(c.actor.site)return tea.friends.talk(c.actor)
     return this.talk()
   }
   if(k==='leave'){
     const name=c.actor.name
     env.close();tea.dismiss()
     decor.follow(w,null)
     tea.greeted=tea.here?tea.host:tea.friends.resident
     env.say('和'+name+'道别了，下次见。',2350)
   }
   if(k==='spot'){
     const next=c.profile.places.map(k=>k==='gateTea'?tea.points.gate:w.list.find(v=>v.id===k))
       .filter(Boolean).sort((a,b)=>flat(w.p,a.p)-flat(w.p,b.p))[0]
     if(!next)return
     tea.go(next,true)
     decor.locate(w,true)
     env.say('抵达'+next.name+'　·　按 P '+(c.special(c.model)?'拍「'+c.profile.title+'」':'双人合拍'),3150)
   }
   if(k==='photo'){
     env.close();tea.dismiss();w.stop(true);tea.out.show()
     c.request=true
     try{el('walkHud').querySelector('[data-night="photo"]').click()}
     finally{c.request=false}
   }
 }
}
