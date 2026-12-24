import {hosts,nearby,pos} from '../npc.js'
import {performer,stories} from '../residents.js'
import {flat} from '../sim.js'
import {SNACKS,snackById} from '../stalls/snacks.js'
import {snackArt} from './snack-art.js'

const name=k=>hosts[k][0]
const title=k=>snackById(k).name
const attr=disabled=>disabled?' disabled':''
const active=(a,b)=>' aria-pressed="'+(a===b)+'"'
const act=(key,text,cls='smallBtn',disabled=false)=>`<button type="button" data-snack="${key}" class="${cls}"${attr(disabled)}>${text}</button>`
const packet=`<svg aria-hidden="true" viewBox="0 0 32 32" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round">
  <path d="M4 12h24v5H4zm2 5v10h20V17M14 12v15m4-15v15M16 12C6 13 6 4 10 4s6 8 6 8c0-2 3-8 6-8 5 0 3 9-6 8Z"/></svg>`
const hands=`<svg aria-hidden="true" viewBox="0 0 32 32" width="27" height="27" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">
  <path d="M4 19c2 7 7 8 12 8s11-3 12-8H4zm6 10h12M9 14c-4-4 4-5 1-9m6 9c-4-4 4-5 1-9m6 9c-4-4 4-5 1-9"/></svg>`
const serving=s=>s?title(s.id):'空位'
const pips=n=>`<span class="snackPips" aria-label="还剩 ${3-n} 口">${[0,1,2].map(i=>`<i class="${i+n<3?'':'empty'}"></i>`).join('')}</span>`
const favList=meal=>meal.likes.length?meal.likes.map(name).join('、')+' 最喜欢':'露露卡最爱，送给谁都能收 20 星币'
export const seasonalDish=season=>season==='sakura'?'sakura_taiyaki':season==='goldfish'?'star_shaved_ice':''
export function snackPanel(p,id,slot){
 const {food,coins,snack}=p,{held,gift}=food,chosen=snackById(id)
 const cards=SNACKS.map(s=>`<button type="button" data-snack="pick:${s.id}"${active(s.id,id)} aria-label="${s.name}，${s.price} 星币">
  ${snackArt(s.id)}<span>${s.name}</span><small>${s.id===seasonalDish(p.season)?'当季 · ':''}${s.price} 星币</small>
 </button>`).join('')
 const status=held&&gift?'两份都装好了，带去夜市边走边吃吧。':food[slot]?
   (slot==='held'?'手里有一份了，还可以给旅伴带一份。':'礼袋已装好，还可以给自己买一份。'):
   !snack&&coins<chosen.price?'打下射靶摊的糖果签盒，可得一张小吃券。':favList(chosen)
 return `<div class="snackHead"><div><small>渡 船 夜 市</small><h2>祭典小吃</h2></div>
  <div class="snackWallet"><b>${coins} 星币</b><span>小吃券 ×${snack}</span></div></div>
  <div class="snackMenu" role="group" aria-label="六款小吃">${cards}</div>
  <div class="snackSlots" role="group" aria-label="带给谁">
    <button type="button" data-snack="slot:held"${active(slot,'held')}>${hands}<span><b>自己吃${held?' · 余 '+(3-held.bites)+' 口':''}</b><small>${held?serving(held):'边走边吃 3 口'}</small></span></button>
    <button type="button" data-snack="slot:gift"${active(slot,'gift')}>${packet}<span><b>送旅伴</b><small>${gift?serving(gift):'另包一份送人'}</small></span></button>
  </div>
  <div class="snackPrompt" role="status">${status}</div>
  <div class="snackCheckout">
   ${act('buy:snack','小吃券兑换',snack?'smallGold':'smallBtn',!snack||!!food[slot])}
   ${act('buy:coins',chosen.price+' 星币购买',snack?'smallBtn':'smallGold',coins<chosen.price||!!food[slot])}
  </div>
  ${act('leave',(held||gift?'带着逛街':'继续逛街')+' <kbd>Esc</kbd>',held||gift?'smallGold':'smallBtn')}`
}

// The active shopkeeper trades places with Inori. Resolve the destination from
// this world's actual cast so a parcel never points at an absent resident.
export function snackRoute(tea,npc){
 if(!Object.hasOwn(hosts,npc))return null
 const keeper=tea.host?.model
 if(npc===keeper)return {key:'findHost',name:'风月间'}
 const site=tea.w.list.filter(s=>Object.hasOwn(stories,s.id)&&performer(s.id,keeper)===npc)
   .sort((a,b)=>flat(a.p,tea.w.p)-flat(b.p,tea.w.p))[0]
 return site?{key:'find/'+site.id,name:site.name}:null
}
export function snackFriend(tea,model){
 if(tea.editing||tea.w.actor.aboard||tea.env.inAir()||tea.w.destination)return null
 const {decor,w,speaker}=tea
 const people=[...decor.residents,decor.keeper].filter(i=>i&&Object.hasOwn(hosts,i.model)&&
   (!model||i.model===model)&&decor.ready(i)&&nearby(w,i,i===decor.keeper?3.12:3.25))
 return people.includes(speaker)?speaker:people.sort((a,b)=>flat(w.p,pos(a))-flat(w.p,pos(b)))[0]||null
}
function giveOffer(gift,person){
 const liked=snackById(gift.id).likes.includes(person.model)
 return act('give:'+person.model,packet+'<span><b>送给 '+name(person.model)+'</b><small>'+title(gift.id)+(liked?' · 最爱':'')+'</small></span>','snackShare')
}
export function snackQuick(food,person,mode){
 const {held,gift}=food
 let html=''
 if(held){
   const label=mode==='eat'?'尝一口':mode==='draw'?'拿出来':mode==='chew'?'尝味道…':'稍等片刻'
   html+=act('bite',snackArt(held.id)+`<span><b>${label} ${pips(held.bites)}</b><small>${title(held.id)}</small></span>`,
     'snackNibble',mode==='chew'||mode==='wait')
 }
 if(gift){
   const [who]=snackById(gift.id).likes
   if(person)html+=giveOffer(gift,person)
   else html+=act(who?'find:'+who:'bag',packet+`<span><b>${who?'去找 '+name(who):'选择收礼人'}</b><small>${title(gift.id)} · 礼袋</small></span>`,'snackShare')
 }
 return html
}

export function snackInventory(tea){
 const p=tea.world.data.purse,{held,gift,friends,served,orders}=p.food
 const flavours=Object.values(orders).filter(n=>n>0).length
 const favourite=snackById(gift?.id)?.likes||[]
 const guests=Object.keys(hosts).sort((a,b)=>Number(favourite.includes(b))-Number(favourite.includes(a))).map(npc=>{
   const stop=snackRoute(tea,npc),who=gift&&snackFriend(tea,npc)
   const {gifts,likes}=friends[npc]
   const dish=SNACKS.find(s=>s.likes.includes(npc)).name
   const button=who?act('give:'+npc,'送给她','smallGold'):stop?act('find:'+npc,'去'+stop.name):''
   return `<div class="snackPal" data-likes="${favourite.includes(npc)}"><img alt="" src="./guests/${npc}.webp">
    <span><b>${name(npc)}</b> <em title="收到 ${gifts} 份，其中 ${likes} 份是最爱">♡ ${gifts+likes}</em><small>${favourite.includes(npc)?'正合口味':dish}</small></span>${button}</div>`
 }).join('')
 const show=(s,isGift)=>`<div class="snackCarry">${s?snackArt(s.id):isGift?packet:hands}
   <span><small>${isGift?'带给旅伴':'自己吃'}</small>
   <b>${s?title(s.id):isGift?'还没装礼袋':'还没选小吃'}</b></span>
   ${s&&!isGift?act('bite',(tea.env.inAir()?'落地尝一口':'尝一口')+' · '+(3-held.bites),'smallGold'):''}
 </div>`
 return `<section class="snackInventory">
  <div class="snackLedger"><span>买过 <b>${flavours} / 6</b> 款　吃完 <b>${served}</b> 份</span>
   <span>${p.coins} 星币　小吃券 ×${p.snack}</span>${act('go','去小吃摊','smallGold')}</div>
  <div class="snackPairs">${show(held,false)}${show(gift,true)}</div>
  <h3>旅伴的口味</h3><p>${gift?'到她身边，再点「送给她」交出礼袋。':'在摊前选「送旅伴」打包一份。'}送对口味，好感 +2，还可一起合影。</p>
  <div class="snackPairs">${guests}</div>
 </section>`
}
export function snackReply(earned,thanks,unlocked){
 return `<small class="snackThanks">${thanks.liked?'正合口味 · ':''}好感 +${thanks.affection}　谢礼 +${earned} 星币</small>
  ${act('photo','一起合影','smallGold')}
  ${unlocked?'<button type="button" class="smallBtn" data-lot="page:hand">新获仙女棒 · 去装备</button>':''}`
}
