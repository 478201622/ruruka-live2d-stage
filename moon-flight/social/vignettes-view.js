import {hosts} from '../npc.js'
import {vignettes,vignetteById,vignetteLine} from './vignettes.js'

const act=(action,text,primary=false)=>`<button type="button" data-vig="${action}" class="${primary?'vigGold':'vigPlain'}">${text}</button>`
const avatars=v=>[v.npc,v.with].filter(Boolean).map(id=>`<img alt="" src="./guests/${id}.webp">`).join('')
const speaker=v=>v.npc?[v.npc,v.with].filter(Boolean).map(id=>hosts[id][0]).join(' & '):v.titleBy
const drawing=`<svg viewBox="0 0 98 73" width="83" height="66" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.55" aria-hidden="true">
 <path d="M19 35Q4 14 24 15q-4-11 10-4 5-7 11 1Q64 2 56 21Q69 25 58 34Q54 45 40 41Q20 45 19 35M22 17L4 42Q2 48 16 44L10 49Q17 48 25 42M56 20Q65 36 74 39Q71 45 63 43L66 49L53 43M25 27L31 30L25 32M51 27L46 30L52 32M35 33Q37 40 42 33M18 24Q29 27 31 17L38 25L41 17L48 24L56 19M24 44L11 40M50 43L74 27M32 43Q31 49 20 54Q41 64 55 53L45 43M31 57L26 66M43 58L44 67M11 68Q57 73 85 61M73 8Q73 16 80 17Q74 20 73 26Q72 19 66 17Q72 15 73 8Z"/>
 <path d="M80 45l7-9 2 6-6 7zM8 60q4-2 6 0M3 63q4-2 6 0M62 58l14-3M77 54l10-1" stroke-width="1.05"/></svg>`
const drawingCard=`<div class="vigSketch">${drawing}<span>「比海风慢半拍，<br>刚好让星星追得上。」<small>雾岛澪 · 晚风速写</small></span></div>`

const sticker=`<div class="vigSketch">
 <svg viewBox="0 0 88 74" width="80" height="64" aria-hidden="true" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round">
   <g transform="rotate(-9 44 37)">
     <path d="M7 33Q13 23 21 23Q25 8 45 11Q61 5 70 25Q83 26 81 43Q76 59 61 58Q53 68 34 65L17 56Q3 54 7 33Z" fill="#fffaf2"/>
     <g fill="#b66a55"><circle cx="31" cy="54" r="5"/><circle cx="58" cy="54" r="5"/></g>
     <path d="M16 46H71L64 52H22ZM13 33L34 22L43 14L52 22L75 33Q44 38 13 33Z" fill="#d77e58"/>
     <path d="M23 32V46M66 32V46M44 15V45M43 14V7" fill="none"/>
     <path d="M43 8L57 12L43 15Z" fill="#ba5656"/>
     <g fill="#ffc459"><ellipse cx="30" cy="38" rx="5" ry="6.5"/><ellipse cx="57" cy="38" rx="5" ry="6.5"/>
     <path d="M42 24L45 29L51 30L46 34L47 40L42 37L37 40L38 34L33 30L39 29Z"/></g>
   </g>
   <path d="M4 19L7 16M13 12L9 8M22 5V9M74 8L75 14L80 15L75 17L74 22L73 17L68 15L73 14ZM79 57L82 60" fill="#ffc459" stroke-linecap="round"/>
 </svg><span>彩纸贴纸「点灯啦」<small>巡游花车 · 今夜留念</small></span>
</div>`
const response=(id,line)=>id==='sketch'?drawingCard:`<p>${line}</p>${id==='float'?sticker:''}`

export function rewardLine(v){
 if(v.id==='tanuki')return '狸猫留影'
 if(v.feed)return '鱼食 × 2'
 if(v.snack)return '小吃券 × 1'
 return v.coins+' 星币'+(v.ripple?' · 蓝眼泪水纹':v.id==='float'?' · 彩纸贴纸':v.id==='sketch'?' · 速写':'')
}
export function vignetteBook(ids,state,day){
 const enjoyed=Object.keys(state.done).length
 const list=ids.map(id=>{
   const v=vignetteById(id),again=state.done[id]?.day===day
   return `<li>${avatars(v)}<div><small>${v.place}　·　${again?'今日已收谢礼':rewardLine(v)}</small>
     <b>${v.title}</b><p>${v.ask}</p></div>${act('go:'+id,again?'重游':'前往',!again)}</li>`
 }).join('')
 const past=vignettes.filter(v=>state.done[v.id]).sort((a,b)=>state.done[b.id].day.localeCompare(state.done[a.id].day))
 return `<section class="vigPage"><p>今晚有 ${ids.length} 处小插曲。到附近就能参与，每段每天领一次谢礼。</p>
   <ul>${list}</ul><h3>旅途剪影　${enjoyed} / 12</h3>
   ${enjoyed?`<nav>${past.map(v=>act('read:'+v.id,v.title)).join('')}</nav>`:'<p>完成后，这里会留下一页当时的对话。</p>'}
 </section>`
}
export function vignetteRecap(state,id,live){
 const entry=state.done[id],v=vignetteById(id)
 if(!entry||!v)return ''
 const pick=v.options?.find(a=>a[0]===entry.choice)
 return `<section class="vigPage">
   <article class="vigMemory"><b>${speaker(v)}</b><p>${v.intro}</p>
   <small>${pick?'露露卡　「'+pick[1]+'」':v.ask}</small>
   ${response(id,vignetteLine(id,entry.choice))}
   <footer>${v.place}　·　${entry.day}</footer></article>
   <nav>${live?act('go:'+id,'再去看看',true):''}${act('book','返回奇遇')}</nav>
 </section>`
}

const prompts={bell:'扶正挂钩',shell:'拾起贝壳',tanuki:'放一瓣落樱',float:'应援　V',mochi:'挥手'}
function choices(v,mode){
 const button=(key,text,focus=true)=>act('try:'+v.id+':'+key,text,focus)
 if(mode==='casting')return '<em>星耀正在汇聚……</em>'
 if(mode==='wardrobe')return button('wardrobe','换上白杖')
 if(v.id==='count')return button('shine','星耀 · 照亮它')
 if(v.air)return mode==='air'?'<em class="vigVector"></em>':button('fly','起飞　B')
 if(v.id==='sketch')return '<div class="vigMeter" role="progressbar" aria-label="保持静止" aria-valuemin="0" aria-valuemax="3"><i></i></div>'
 if(v.options)return v.options.map(q=>button(q[0],q[1],false)).join('')
 return button(v.id,prompts[v.id])
}
export function vignetteCard(v,{mode,completion,message,folded,again}={}){
 if(folded)return act('expand','✦　'+v.title)
 const id=v.id,finish=!!completion
 const detail=finish?completion.line:v.intro
 const hint=finish?completion.prize:message||(
    mode==='wardrobe'?'需要白杖。会为你切换造型和手持。':
    mode==='air'?'W 前飞 · 空格上升 · Q 下降':v.ask)
 const action=finish?(v.pose?act('photo:'+id,id==='hat'?'搞怪合影':'拍下狸猫',true):'')+act('read:'+id,'回看'):choices(v,mode)
 return `<header><small>${finish?'奇遇完成':again?'奇遇重游':'街头奇遇'}　·　${v.place}</small>
   <button type="button" data-vig="fold" class="vigFold" aria-label="收起奇遇">−</button></header>
   <h3>${v.title}</h3>
   <div class="vigSpeaker">${avatars(v)}<div><b>${speaker(v)}</b>${finish?response(id,detail):`<p>${detail}</p>`}</div></div>
   <p class="vigHint">${hint}</p><div class="vigChoices">${action}</div>`
}
