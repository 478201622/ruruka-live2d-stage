import {friendButton} from '../scene/invitations.js'
import {hosts,nearby,pos} from '../npc.js'
import {performer,stories} from '../residents.js'
import {flat} from '../sim.js'
import {SNACKS,snackById,giftWish,giftWishes,giftRecap,giftThanks} from '../stalls/snacks.js'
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
const badge=(p,meal)=>{
 const list=meal.likes.map(npc=>giftWish(p.food,npc))
 return list.length?list.sort((a,b)=>a.likes-b.likes)[0]:null
}
const hearts=n=>'♥'.repeat(Math.min(3,n))+'♡'.repeat(Math.max(0,3-n))
const cravings=(p,s)=>s.likes.length?s.likes.map(npc=>{
 const w=giftWish(p.food,npc)
 return `<span><b>${w.name} 正想吃</b>${w.tip}</span>`
}).join(''):'<span><b>露露卡最爱</b>分给谁都能回礼 20 星币</span>'
export const seasonalDish=season=>season==='sakura'?'sakura_taiyaki':season==='goldfish'?'star_shaved_ice':''
export function snackPanel(p,id,slot){
 const {food,coins,snack}=p,{held,gift}=food,chosen=snackById(id)
 const dango=p.parlor?.dango||0,special=!!dango&&id==='seasalt_dango'
 const cards=SNACKS.map(s=>{
   const w=badge(p,s)
   const tag=w?w.name+' +'+(10+5*w.tier)+' 币':'露露卡最爱'
   const hint=w?s.likes.map(name).join('、')+' 正想吃 · '+w.tip:'露露卡最爱'
   return `<button type="button" data-snack="pick:${s.id}"${active(s.id,id)} aria-label="${s.name}，${s.price} 星币，${hint}" title="${hint}">
    <em>${tag}</em>${snackArt(s.id)}<span>${s.name}</span><small>${s.id===seasonalDish(p.season)?'当季':s.flavour} · ${s.price} 币</small>
   </button>`
 }).join('')
 const status=held&&gift?'两份都装好了，带着逛街吧。':food[slot]?
   (slot==='held'?'手里有一份了，还可以给旅伴带一份。':'礼袋已装好，还可以给自己买一份。'):
   !special&&!snack&&coins<chosen.price?'去射靶摊打下糖果签盒，赢一张小吃券。':
   slot==='held'?'自己拿着小吃，在霞樱汀樱树下站 3 秒引来纸鹤。':'偏爱返原价加小费。送对三次，景点留下纪念。'
 return `<div class="snackHead"><div><small>渡舟夜店・星願夜市</small><h2>甘味屋台・月見亭</h2></div>
  <div class="snackWallet"><b>${coins} 星币</b><span>小吃券 ×${snack}${dango?'　团子券 ×'+dango:''}</span></div></div>
  <div class="snackMenu" role="group" aria-label="六款小吃">${cards}</div>
  <div class="snackCravings">${cravings(p,chosen)}</div>
  <div class="snackSlots" role="group" aria-label="带给谁">
    <button type="button" data-snack="slot:held"${active(slot,'held')}>${hands}<span><b>自己吃${held?' · 余 '+(3-held.bites)+' 口':''}</b><small>${held?serving(held):'逛街吃 3 口 · 引纸鹤'}</small></span></button>
    <button type="button" data-snack="slot:gift"${active(slot,'gift')}>${packet}<span><b>送旅伴</b><small>${gift?serving(gift):'小费 · 扭蛋券 · 留痕'}</small></span></button>
  </div>
  <div class="snackPrompt" role="status">${status}</div>
  <div class="snackCheckout">
   ${special?act('buy:dango','团子券兑换','smallGold',!!food[slot]):act('buy:snack','小吃券兑换',snack?'smallGold':'smallBtn',!snack||!!food[slot])}
   ${act('buy:coins',chosen.price+' 星币购买',special||snack?'smallBtn':'smallGold',coins<chosen.price||!!food[slot])}
  </div>
  ${act('leave',(held||gift?'带着逛街':'继续逛街')+' <kbd>Esc</kbd>',held||gift?'smallGold':'smallBtn')}`
}

// The active shopkeeper trades places with Inori. Resolve the destination from
// this world's actual cast so a parcel never points at an absent resident.
export function snackRoute(tea,npc){
 if(!Object.hasOwn(hosts,npc))return null
 const keeper=tea.host?.model
 if(npc===keeper)return {key:'findHost',name:'風月間'}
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
 return act('offer:'+person.model,packet+'<span><b>递礼袋 · '+name(person.model)+'</b><small>'+title(gift.id)+(liked?' · 最爱':gift.id==='mint_cone'?' · 分享':' · 普通')+'</small></span>','snackShare')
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
   const who=snackById(gift.id).likes.slice().sort((a,b)=>food.friends[a].likes-food.friends[b].likes)[0]
   if(person)html+=giveOffer(gift,person)
   else html+=act(who?'find:'+who:'bag',packet+`<span><b>${who?'去找 '+name(who):'选择收礼人'}</b><small>${title(gift.id)} · 礼袋</small></span>`,'snackShare')
 }
 return html
}

export function snackInventory(tea){
 const p=tea.world.data.purse,{held,gift,served,orders}=p.food
 const flavours=Object.values(orders).filter(n=>n>0).length
 const favourite=snackById(gift?.id)?.likes||[]
 const guests=giftWishes(p.food).sort((a,b)=>Number(favourite.includes(b.npc))-Number(favourite.includes(a.npc))).map(w=>{
   const {npc,likes,gifts}=w,stop=snackRoute(tea,npc),who=gift&&snackFriend(tea,npc)
   const button=who?act('offer:'+npc,'递礼袋','smallGold'):stop?act('find:'+npc,'去'+stop.name):''
   return `<div class="snackPal" data-likes="${favourite.includes(npc)}">
    <img alt="" src="./guests/${npc}.webp">
    <span><b>${name(npc)}</b> <em title="收到 ${gifts} 份，其中 ${likes} 份是偏爱">${hearts(likes)}</em>
    <small>${favourite.includes(npc)?'正合口味 · ':''}${w.dish}</small><small>${w.tip}</small></span>
    <div>${button}${act(likes?'review:'+npc:'wish:'+npc,likes?'回顾':'心愿')}</div></div>`
 }).join('')
 const show=(s,isGift)=>`<div class="snackCarry">${s?snackArt(s.id):isGift?packet:hands}
   <span><small>${isGift?'带给旅伴':'自己吃'}</small>
   <b>${s?title(s.id):isGift?'还没装礼袋':'还没选小吃'}</b></span>
   ${s&&!isGift?act('bite',(tea.env.inAir()?'落地尝一口':'尝一口')+' · '+(3-held.bites),'smallGold'):''}
 </div>`
 return `<section class="snackInventory">
  <div class="snackLedger"><span>买过 <b>${flavours} / 6</b> 款　吃完 <b>${served}</b> 份</span>
   <span>${p.coins} 星币　小吃券 ×${p.snack}</span>${p.parlor?.dango?act('go:seasalt_dango','去换团子 ×'+p.parlor.dango):''}${act('go','去月見亭','smallGold')}</div>
  <div class="snackPairs">${show(held,false)}${show(gift,true)}</div>
  <h3>旅伴的心愿</h3><p>${gift?'点「递礼袋」看心愿，确认后送出。':'在月見亭选「送旅伴」打包。'}每次送对记一颗心，返原价加小费。三颗心留下纪念。</p>
  <div class="snackPairs">${guests}</div>
 </section>`
}
export function snackReply(earned,thanks,unlocked){
 const extra=thanks.capsule?' · 扭蛋券 ×1':thanks.snack?' · 小吃券 ×1':''
 return `<small class="snackThanks">好感 +${thanks.affection}　谢礼 +${earned} 星币${extra}</small>
  ${act('photo','一起合影','smallGold')}
  ${unlocked?'<button type="button" class="smallBtn" data-lot="page:hand">線香花火 · 装备仙女棒</button>':''}`
}
export function snackOffer(food,npc){
 const w=giftWish(food,npc),meal=snackById(food.gift?.id)
 const r=meal&&giftThanks(meal.id,npc,w.likes)
 const info=!meal?w.dish:r.liked?'正合口味 · '+w.tip:r.mint?'薄荷分享 · 回礼 20 星币':'普通口味 · 回礼 15 星币'
 return `<small class="snackThanks">${info}</small>
   ${meal?act('give:'+npc,'送出 · '+meal.name,'smallGold'):act('go:'+w.id,'去月見亭打包','smallGold')}
   ${w.likes?act('review:'+npc,'回顾'):''}${act('bag','小吃袋')}`
}
export function storyActions({page,actor,thanks,earned,unlocked}){
 const npc=actor.model
 if(page<2)return act('next',page===0?'听听'+name(npc)+'怎么说':'回应她','smallGold')
 const tip=thanks.tip?`<small class="snackClue">${thanks.tip}</small>`:''
 return tip+snackReply(earned,thanks,unlocked)+(thanks.liked?friendButton(npc)+act('review:'+npc,'回顾'):'')
}
export function snackReview(food,npc,tier){
 const w=giftWish(food,npc)
 if(!w)return ''
 const history=giftRecap(food,npc),now=history.find(r=>r.tier===tier)||history.at(-1)
 const nav=history.map(r=>act('review:'+npc+':'+r.tier,r.title,r===now?'smallGold':'smallBtn')).join('')
 const lines=now?.lines.map((line,i)=>`<p><b>${i===1?w.name:'露露卡'}</b>${line}</p>`).join('')
 return `<section class="snackJournal">
   <div class="snackDesire"><img src="./guests/${npc}.webp" alt=""><div><b>${w.dish}</b> · ${hearts(w.likes)}
     <p>${w.line}</p></div></div>
   ${now?`<div class="fuRow">${nav}</div>
     <div class="snackLines">${lines}</div>
     <div class="snackHint"><b>${now.type}</b>　${now.tip}${now.note?`<p>「${now.note}」</p>`:''}</div>`:''}
   <div class="fuRow">
     ${now?act('sight:'+npc+':'+now.tier,now.tier===1?'追拍风物':now.tier===2?'去取景':'去看纪念','smallGold'):''}
     ${now?friendButton(npc):''}${food.gift?act('find:'+npc,'去见她'):act('go:'+w.id,'去月見亭打包')}
     ${act('bag','小吃袋')}
   </div></section>`
}
