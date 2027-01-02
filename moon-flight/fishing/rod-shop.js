import {finishes,rodDesign,wardrobe} from './finishes.js'
import {button} from './views.js'
import {titleOf} from './sites.js'

function signature(id,c){
 if(id==='tea')return [0,1,2,3,4].map(i=>`<path transform="rotate(${i*72})" d="M0 0Q-11-8-3-16L0-12L3-16Q11-8 0 0" fill="${c}"/>`).join('')
 if(id==='duet')return `<path d="M0-20Q2-3 15 0Q2 3 0 20Q-2 3-15 0Q-2-3 0-20" fill="${c}"/>`
 if(id==='fox')return `<path d="M-16-15L-5-8Q0-10 5-8L16-15L13 1Q12 11 0 16Q-12 11-13 1Z" fill="${c}"/><path d="M-10-2L-4 2M4 2L10-2" stroke="#581f48" stroke-width="2" fill="none"/>`
 return `<path d="M0-17Q21 0 0 17Q-21 0 0-17" fill="${c}"/><path d="M-10-3H10V3H-10Z" fill="#ffeac4"/>`
}
function portrait({id,swatch:[grip,tip,gem]}){
 return `<svg viewBox="0 0 430 118" aria-hidden="true" fill="none" stroke="#ffdfa3">
  <g opacity=".19"><circle cx="324" cy="56" r="49"/><circle cx="324" cy="56" r="43" stroke-dasharray="1 5"/><path d="M12 57H418"/></g>
  <g transform="rotate(-9 214 54)" stroke-linejoin="round">
    <path d="M76 54Q99 25 130 40T358 44" stroke="${gem}" stroke-width="1"/>
    <path d="M17 46L186 48L186 54L17 57Z" fill="${grip}"/>
    <path d="M186 48L401 53L186 54Z" fill="${tip}"/>
    <path d="M18 51L89 51" stroke="${gem}" stroke-width="10" stroke-dasharray="3 3" opacity=".58"/>
    ${[16,85,92,108,125,129,181,187,252,321,397].map(x=>`<path d="M${x} ${45+x*.014}v${13-x*.023}" stroke-width="${x>220?2:3}"/>`).join('')}
    <path d="M100 46V26H123V46Z" fill="${grip}"/><circle cx="111" cy="29" r="16" fill="${tip}"/><circle cx="111" cy="29" r="12" fill="${grip}"/><circle cx="111" cy="29" r="6" fill="${gem}"/>
  </g>
  <path d="M339 33Q339 44 354 58"/><g transform="translate(354 74)">${signature(id,gem)}<circle r="2" fill="#fff3b5"/></g></svg>`
}
export function rodShop(owner,id){
 const w=owner.tea.world.data,{seq,owned,active}=wardrobe(w.pond)
 const d=rodDesign(id)||rodDesign(active)
 const picked=d.id===active,has=d.cost===0||owned.includes(d.id),short=d.cost-w.purse.coins
 const action=picked?'<b>已装上</b>':has?button('wearRod:'+d.id+':'+seq,'换上',true):
   !d.ready(w)?'◇　'+d.goal+'后可购入':short>0?'还差 '+short+' 星币':button('buyRod:'+d.id+':'+seq,'购入并换上　·　'+d.cost+' 星币',true)
 const list=finishes.map(k=>{
   const note=k.id===active?'使用中':!k.cost||owned.includes(k.id)?'已收藏':k.cost+' 星币'
   return `<button type="button" data-rod="rods:${k.id}" aria-pressed="${d===k}" style="--dye:${k.swatch[2]}"><i>${k.seal}</i><b>${k.name}</b><small>${note}</small></button>`
 }).join('')
 return `<section class="rodCase">
  <div class="lureIntro"><h3>钓竿工坊 <small>${titleOf(owner.line.place)}</small></h3><span>已收藏　${owned.length+1} / ${finishes.length}</span></div>
  <div class="rodChoices">${list}</div>
  <div class="rodBench">${portrait(d)}<div><h3>${d.name}</h3><p>${d.note}</p><div class="rodPrice">${action}</div></div></div>
  <div class="rodGo"><small>换装保留鱼饵与手感。已购款可随时免费换回。</small>${button('again','用「'+rodDesign(active).name+'」下竿',true)}</div>
 </section>`
}
