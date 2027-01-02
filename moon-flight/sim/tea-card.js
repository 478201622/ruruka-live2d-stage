import {dishArt} from './table-art.js'
import {recipes,dishBy,guestName,availableMenu,bookings,slip,waiting} from './menu.js'
import {earned,renovations,ornaments,upgradeCost} from './upgrades.js'
import {house,ambience,receipt} from './service.js'
import {route,studs,text} from '../loop/markup.js'

export const job=(key,label,cls='',disabled=false)=>`<button type="button" class="loopBtn ${cls}" data-shift="${key}" ${disabled?'disabled':''}>${label}</button>`
const small=(n,max)=>`<span class="creamStar">${studs(n,max)}</span>`
const letters=['一','二','三','四','五','六','七','八','九']
const dish=(d,extra)=>`${dishArt(d.id)}<span><b>${d.name}</b><small lang="ja">${d.jp}</small>${extra}</span>`
const plate=d=>dish(d,`<em>${d.tags.join(' · ')}　<b>${d.price} 星币</b></em>`)
const tasteNames={favorite:'正中偏爱',close:'口味相近',surprise:'尝到新味'}
export function title(w){
 const h=house(w)
 return `<header class="infuseHead"><div><small>茶寮・風月間　/　Lv.${h.level}</small><strong>深夜茶席</strong></div><div><b>${w.purse.coins} 星币</b><span>口碑 ${h.rep}　格调 ${ambience(w)}</span></div></header>`
}
export function invitation(i){
 const action=['摇落夜樱','带一枝给店主','送上樱枝，推开北门'][i]
 return `<div class="infuseWelcome">
 <small>第一封邀约　${small(i+1,3)}</small><h3>${['霞樱汀的夜樱','有一枝落在你手边','风月间的北门'][i]}</h3>
 <p>${['店主想在窗边插一枝樱花。轻摇眼前的樱树，给她带一枝吧。','挑枝花苞饱满的。带到桥那头的茶寮，今夜就能一起开店了。','「这么好看的枝条，我给它找个白瓷瓶。往后你来，北门都会开着。」'][i]}</p>
 ${job('welcome',action,'high')}</div>`
}
export function papers(w,sky){
 const fan=waiting(w,sky)
 const letter=fan?`<p><span>${fan.show}散场后</span>${dishBy[fan.dish].ask}</p>`:''
 return `<aside class="infuseLetters"><b>今夜有${fan?'三':'两'}张预约笺</b>${bookings(w,sky).map((g,i)=>`<p><span>${letters[i]}</span>${text(slip(g))}</p>`).join('')}${letter}</aside>`
}
export function menuSheet(w,sky,m){
 const h=house(w),open=availableMenu(w,sky),n=(h.level>=4?7:5)
 const names=recipes.map(d=>{
   const chosen=m.indexOf(d.id),ready=open.includes(d.id)
   return `<button class="infuseDish" title="${d.source}" data-shift="pick/${d.id}" aria-pressed="${chosen>=0}" ${ready?'':'disabled'}>
     ${dish(d,ready?`<em>${d.tags.join(' · ')}　${d.price}</em>`:`<em>◇ ${d.source}</em>`)}
     ${chosen<0?'':`<i>${letters[chosen]}</i>`}</button>`
 }).join('')
 return `<div class="infuseMenuTitle"><b>今夜的招牌　${small(m.length,3)}</b>
 <span>${n} 位来客${h.fans?' ＋ '+h.fans+' 位慕名观众':''}</span></div>
 <div class="infuseGrid">${names}</div>
 <footer class="infuseSum"><span>${m.length===3?'再点一次可撤下':'照着预约笺选 3 道'}</span>
 ${job('open',m.length<3?'还差 '+(3-m.length)+' 道':'开启深夜茶席','high',m.length!==3)}</footer>`
}
export function message(w,s,i,sale){
 const g=s.guests[i],d=dishBy[g.dish]
 return `<aside class="infuseLetters serving" aria-live="polite"><b>${text(guestName(w,g.id))}<small>${g.fan?'听了演出慕名而来':'第 '+(i+1)+' / '+s.guests.length+' 位'}</small></b>
 <p>${text(sale?.line||d.ask)}</p>
 ${sale?(sale.souvenir?`<p>${sale.souvenir}</p>`:''):`<div>${d.tags.map(t=>'<span>'+t+'</span>').join('')}</div>`}</aside>`
}
export function choose(s){
 return `<div class="infuseChoices"><small>点单　/　第 ${s.night} 夜</small><h3>哪一道合口味？</h3>
 <p>看客人的话和口味，有相同的也好。愿意慢慢挑就慢慢挑。</p>
 ${s.menu.map(id=>job('make/'+id,plate(dishBy[id]),'infuseTake')).join('')}</div>`
}
export function prepare(d,pour){
 const choices=[d.finish,dishBy[recipes[(recipes.indexOf(d)+3)%8].id].finish,recipes[(recipes.indexOf(d)+5)%8].finish]
 const rotate=recipes.indexOf(d)%3
 choices.push(...choices.splice(0,rotate))
 return `<div class="infuseWork"><small>手作　/　${d.name}</small><div class="infusePlate">${dishArt(d.id)}</div>
 ${pour===null?
   `<h3>${d.verb}</h3><p>指针移到金色区域时按空格或点下方按钮。错过也能继续，手作细致会多得小费。</p>
   <div class="infuseMeter" aria-hidden="true"><i></i><span></span></div>
   ${job('pour','在这里收手　Space','high')}`:
   `<h3>最后点缀　${small(pour,1)}</h3><p>${pour?'份量刚好。':'这份也准备好了。'}记得加上「${d.finish}」。</p>
   <div class="infuseSpread">${choices.map((c,i)=>job('serve/'+Number(c===d.finish),c)).join('')}</div>`}
 <div class="infuseSum">${job('order','换一道') }${job('plain','直接上桌')}</div></div>`
}
export function response(s,i){
 const sale=receipt(s).entries[i],d=dishBy[s.served[i].dish]
 return `<div class="infuseChoices"><small>回礼　/　${d.name}</small><h3>${tasteNames[sale.match]}　${small(s.served[i].care,2)}</h3>
 <div class="infuseTip"><b>＋${sale.coins} 星币</b><span>含小费 ${sale.tip}　·　口碑 ＋${sale.rep}</span></div>
 <div class="infuseClue"><b>${sale.clue?'茶桌上的悄悄话':'下次的菜单'}</b><p>${sale.clue||'下回可以为这位客人备一份「'+dishBy[s.guests[i].dish].name+'」。'}</p></div>
 ${job('next',i+1===s.guests.length?'挂上打烊牌':'迎接下一位','high')}</div>`
}
export function report(w){
 const h=house(w),s=h.last,r=receipt(s)
 const lines=r.entries.map((v,i)=>`<details><summary><span>${s.guests[i].fan?'★ 慕名客　':''}${text(guestName(w,s.guests[i].id))} · ${dishBy[s.served[i].dish].name}</span><b>${v.coins} ＋${v.rep}誉</b></summary><p>${v.line}${v.fan?' 谢谢，刚才的演出太精彩了！':''}${v.clue?' '+v.clue:''}</p></details>`).join('')
 return `<div class="infuseReport"><small>第 ${s.night} 夜　/　已入账${s.night===1&&h.level===1?'　·　水鱼缸扩至 6 尾':''}</small><h3>今晚有 ${r.favorites} 人吃到了最爱</h3>
 <div class="infuseTip"><b>＋${r.coins} 星币</b><span>含小费 ${r.tip}　·　口碑 ＋${r.rep}</span></div>
 <div class="infuseBook">${lines}</div>
 <footer class="infuseSum">${(h.level>=4?job('terrace','露台喝茶'):'') + job('menu','再开一晚') + job('renovate','去翻新','high')}</footer></div>`
}
export function expansion(w,current){
 const h=house(w),q=upgradeCost(h.level)
 const missing=q&&[q.cost>w.purse.coins?'差 '+(q.cost-w.purse.coins)+' 星币':'',q.rep>h.rep?'差 '+(q.rep-h.rep)+' 口碑':''].filter(Boolean).join(' · ')
 const rows=renovations.map(d=>{
   const ready=h.level>=d.level
   return `<button type="button" class="infuseUpgrade" data-shift="view/${d.level}" aria-pressed="${d.level===current}">
     <i>0${d.level}</i><div><b>${d.name}</b><small>${d.detail}</small></div><span>${ready?'已点亮':d.cost+' 星币<br>'+d.rep+' 口碑'}</span></button>`
 }).join('')
 const up=q?job('upgrade','翻新至 Lv.'+q.level,'high',!!missing):job('rooftop','去观星茶台','high')
 return `<div class="infuseList">${rows}</div><footer class="infuseSum"><span>${q?missing||'只扣 '+q.cost+' 星币，保留口碑':'六盏灯都亮了'}</span>${up}</footer>`
}
export function display(w){
 const h=house(w),own=earned(w)
 const rows=ornaments.map(o=>{
   const placed=h.ornaments.includes(o.id),have=own.includes(o.id)
   const go=o.id==='paired_carp'?job('window','去鱼缸'):o.id==='star_bell'?job('renovate','去翻新'):route('alley','去八番街')
   return `<div class="infuseOrnament"><div><b>${o.name}</b><small>${have?'格调 ＋6　·　客人会谈起它':o.goal}</small></div>
   ${have?job('put/'+o.id,placed?'收好':'摆上',placed?'':'high'):go}</div>`
 }).join('')
 return `<div class="infuseChoices"><h3>橱窗纪念　${own.length} / ${ornaments.length}</h3>
 <p>格调每 8 点多收 1 星币小费，每 30 点多得 1 口碑。</p>${rows}
 <div class="infuseSpread">${job('window','窗边养鱼')}<button class="loopBtn" data-wall="jump">挂起合影</button>${h.level>=4?job('terrace','去露台'):route('rhythm','招揽观众')}${h.level===6?job('rooftop','观星茶台'):''}</div></div>`
}
