import {obscuringHand} from './track-hand.js'
import {ticketRow} from './lot-view.js'
import {TARGETS,RANGE_SHOTS,RANGE_FEE,rangeRewards} from '../stalls/shooting.js'
import {prizeArt} from '../stalls/shooting-art.js'
import {prizeSlots} from './purse.js'

const drawings=new Map()
export function art(slot){
 if(!drawings.has(slot))drawings.set(slot,prizeArt(slot))
 return drawings.get(slot)
}
const act=(action,text,gold=false)=>`<button type="button" data-range="${action}" class="${gold?'smallGold':'smallBtn'}">${text}</button>`
const distance=p=>p.ticket?`续打 · 余 ${RANGE_SHOTS-p.ticket.log.length} 发`:p.coins<RANGE_FEE?'免费练习':`${RANGE_FEE} 星币 · ${RANGE_SHOTS} 发`
export function targetReward(target,owned,tool){
 const {item,coins,bonus,snack,capsule,duplicate}=target
 if(duplicate&&owned.includes(item))return `已有 · 折 ${duplicate} 星币`
 if(snack)return '小吃免费券 ×1'
 if(capsule)return '扭蛋券 ×1'
 if(item==='bell_charm')return owned.includes(item)?'120 星币':'120 星币 + 鱼缸摆件'
 if(item)return item==='festival_fan'?'可手持 · 闲逛时轻摇':'可佩戴 · 头侧面具'
 if(bonus)return tool==='star'?`${coins} 星币 + 星耀赏金 ${bonus}`:`${coins} 星币 · 星耀另赏 ${bonus}`
 return `${coins} 星币`
}
export function rangeTile(p,stamp){
 return `<button type="button" class="gameTile rangeTile" data-range="go">
   ${stamp}<div><small>射的屋・星的堂　›</small><strong>水枪射靶</strong><span>${distance(p)}，瞄准狐面和金铃熊。</span></div></button>`
}
export function rangeLink(p){
 return `<button class="rangeLink" data-range="go">${art(4)}<span>水枪射靶 · ${distance(p)}</span><b>›</b></button>`
}
export function rangeBag(tea){
 const p=tea.world.data.purse,{sky}=tea.env
 const visit=tea.open?'去看看':tea.hasFlower?'去北门':tea.available?'带樱枝':'去摇樱'
 const masks=TARGETS.filter(t=>t.item).map(t=>{
   const id=t.item,slot=prizeSlots[id],got=p.owned.includes(id),on=p[slot]===id
   const tank=slot==='tank'
   const muted=slot==='hand'&&on&&obscuringHand(tea),air=slot==='hand'&&on&&tea.env.inAir()
   const note=!got?`${['下','中','上','顶'][Math.round((t.z-.74)/.62)]}排 · 击中 ${t.maxHp} 次`:
     tank?(tea.open?'陈列在风月间鱼缸旁':'送樱枝开门后，摆在鱼缸旁'):muted?'当前为'+muted+'，可收起后展示折扇':air?'按 B 落地，散步时展示折扇':on?'已装备':slot==='hand'?'空手时轻摇':'适合三套造型'
   const button=!got?'':tank?act('tank',visit):muted?
     `<button type="button" class="smallGold" data-lot="reveal:${id}">${air?'收起后落地看':'收起并展示'}</button>`:act('wear:'+id,on?'收起':slot==='hand'?'拿上':'戴上',!on)
   return `<div class="rangeItem" data-owned="${got}">${art(t.slot)}<div><b>${t.name}</b><small>${note}</small></div>${button}</div>`
 }).join('')
 const walk=!tea.env.inAir()&&!tea.out.range.focus()
 return `<section class="prizeBag">
  <div class="rangeWallet"><span>祭典星币 <b>${p.coins}</b></span><span>小吃免费券 ×${p.snack}</span><span>扭蛋券 ×${p.capsule}</span></div>
  ${ticketRow(p,tea.env.inAir())}
  <div class="rangeTrip"><div><b lang="ja">射的屋・星的堂</b><small>${distance(p)}　已完成 ${p.rounds} 局</small></div>
    ${walk?act('walk','沿街步行'):''}${act('go','去射靶',true)}</div>
  <div class="rangeCollection">${masks}</div>
  <p class="rangeTrip"><span>去放流埠放生金鱼可获星币。上排代用币换扭蛋券，糖果签盒换小吃券。</span>${act('pond',tea.world.data.pond.bag?'去放流埠':'去捞金鱼')}</p>
 </section>`
}
const droplet=`<svg viewBox="0 0 24 30" aria-hidden="true"><path d="M12 2C10 7 2 15 2 20a10 9 0 1 0 20 0C22 14 14 7 12 2Z"/><path d="M6 19q0 4 4 5" stroke="currentColor" stroke-width="1.6" fill="none"/></svg>`
export function counter(){
 return `<aside id="rangeHud" hidden aria-label="渡船夜市水枪射靶">
   <div class="rangeSlip">
     <div><b lang="ja">射的屋・星的堂</b><span id="rangeMode"></span></div>
     <div><div id="rangeShots">${droplet.repeat(RANGE_SHOTS)}</div><span id="rangeCount"></span></div>
     <small id="rangeCoins"></small>
   </div>
   <nav class="rangeNav">${act('mode','免费练习')}${act('leave','离开 <kbd>Esc</kbd>')}</nav>
   <section class="rangeRules">
     <button type="button" data-range="rules" aria-expanded="true" aria-controls="rangeLegend">射靶指南 <span>收起</span></button>
     <dl id="rangeLegend">
       <div><dt>底座星数</dt><dd>一星一发。下排一发，中排与上排狐面两发，顶排金铃熊三发。</dd></div>
       <div><dt>两张券</dt><dd>上排左币竖起时击中得扭蛋券，下排中间糖果盒给小吃券。</dd></div>
       <div><dt>白杖星耀</dt><dd id="rangeSpell"></dd></div>
       <div><dt>金鱼花洒</dt><dd>三束水花只计中间一束。打移动靶时向前瞄一点。</dd></div>
     </dl>
   </section>
   <div class="rangeTool">${act('gun','换枪')}${act('tool','白杖星耀')}<small id="rangeTip"></small></div>
   <div class="rangePrompt"><i id="rangeIcon"></i><div><b id="rangeFocus"></b><small id="rangeInfo"></small></div></div>
   <div id="rangeSight" hidden><i></i><small id="rangeCue"></small></div>
   <div id="rangeFlash" hidden role="status"></div>
   <div id="rangeResult" hidden></div>
 </aside>`
}
export function receipt(round,before,practice,p,warning,earned){
 const won=rangeRewards(round,before)
 const extra=practice?0:Math.max(0,(earned??won.coins)-won.coins)
 const stamps=round.log.filter(e=>e.down).map(e=>`<i title="${e.name}">${art(e.slot)}</i>`).join('')
 const details=[won.coins>0&&`+${won.coins+extra} 星币`,won.bonus>0&&`含赏金 ${won.bonus}`,extra>0&&`含丰收 ${extra}`,
   won.snack&&(p.snack?'小吃券 ×1':'小吃券已使用'),won.capsule&&(p.capsule?'扭蛋券 ×1':'扭蛋券已使用'),
   ...won.items.map(id=>TARGETS.find(t=>t.item===id).name)].filter(Boolean)
 const text=practice?'练习不扣星币，奖品留在架上':details.length?details.join(' · '):'下次试试下排的纸鹤小袋'
 const dry=!p.ticket&&p.coins<RANGE_FEE
 const coupons=practice?'':(won.capsule&&p.capsule?act('capsule','去兑扭蛋'):'')+(won.snack&&p.snack?act('snack','去兑小吃'):'')
 const action=practice?'再练一局':dry?'免费练习':`再来一局 · ${RANGE_FEE} 星币`
 return `<div class="rangeTally">${stamps}<div><b>${practice?'练习':'本局'} · ${round.hits} 发命中　${round.log.filter(e=>e.down).length} 件击倒</b>
    <small>${text}${warning?' · 仅本页':''}</small></div></div>
   <div>${act('again',action+' <kbd>E</kbd>',true)}${act('bag',!practice&&won.items.length?'查看奖品':'物品栏')}${coupons||(dry?act('earn','去赚星币'):'')}${act('leave','继续逛街')}</div>`
}
