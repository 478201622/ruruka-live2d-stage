import {clueBy} from './alley-loop.js'
import {anomalies} from '../anomaly/anomalies.js'
import {earned,alleyOrnaments} from '../sim/upgrades.js'
import {tackle} from '../fishing/collection.js'
import {closeButton,route} from './markup.js'
const digits='〇一二三四五六七八'
export const numeral=n=>digits[n]+'之灯'
export const foxButton=(key,label,cls='')=>`<button type="button" class="loopBtn ${cls}" data-fox="${key}">${label}</button>`
const b=foxButton
const facing={left:'左侧',right:'右侧',street:'街心',ahead:'前方',sky:'抬头'}
export function markers(a){
 const dots=Array.from({length:8},(_,i)=>`<i class="${i+1===a.lamp?'active':i<a.lamp?'lit':''}"></i>`).join('')
 return `<header class="foxPlaque"><b>${numeral(a.lamp)}</b><span>${dots}</span><small>八之灯</small></header>`
}
function prizes(w){
 const found=earned(w)
 return `<div class="foxPrizes">${alleyOrnaments.map(o=>`<span class="${found.includes(o.id)?'lit':''}">${o.name}<br><small>${found.includes(o.id)?'已获得':o.goal}</small></span>`).join('')}</div>`
}
function travel(mode){
 const preview=mode==='reference',formal=mode==='play'
 const forward=b('ahead','穿过鸟居','stride'),back=b('back','回到巷口','stride')
 const bottom=formal?forward+back:preview?b('ahead','走走看','stride')+b('begin','记住了，进巷','high'):b('gallery','回图鉴')+b('swap','对照原景','stride')
 return `<footer class="foxWalk">
 <div><small>${formal?'正常就往前 · 有异变就回头':preview?'这是正常街景 · 先看看灯和路人':'回看 · 这段不计入进度'}</small>
 <b data-bearing>面向鸟居</b></div>
 <div class="foxButtons">${bottom}</div>
 <span>WASD 行走　Shift 跑步　拖动画面抬头或转身　Q 回头　空格停步</span></footer>`
}
export function pages(w,a,screen,detail){
 const guide=`<div class="foxNav">${b('gallery','异变图鉴　'+a.seen.length+'/24')}${b('help','走法')}</div>`
 const wrap=inner=>`<article class="foxPage loopPanel">${inner}</article>`
 const note=`<div class="foxNote" role="status"></div>`
 let content=''
 if(screen==='intro'||screen==='help'){
   const help=screen==='help'
   content=wrap(`<small>花灯街北口　◇　夜游番外</small><h2>月读八番街</h2>
    <p>从一之灯出发，连着走对七次，去点亮街尾的满月。</p>
    <div class="foxWays"><div><b>↑　照常</b><span>往前穿过鸟居</span></div><div><b>↓　有异变</b><span>回头走出巷口</span></div></div>
    <p>每次至多一处变化。走错回到一之灯，刚才错过的异变也会记进图鉴。随时按 Esc 离开。</p>
    <div class="foxFoot">${help?b('return','接着走','high'):b('reference','先看看正常街景','high')+b('begin','直接进巷')}</div>`)
 }else if(screen==='gallery'){
   const tiles=anomalies.map(({id,name,category},i)=>{
     const seen=a.seen.includes(id)
     return `<button type="button" class="foxEntry" data-fox="study/${id}" ${seen?'':'disabled'}><small>${String(i+1).padStart(2,'0')}　${category}</small><b>${seen?name:'尚未遇见'}</b></button>`
   }).join('')
   content=`<section class="foxLog loopPanel">
   <header><div><small>花灯街　/　曾到 ${numeral(a.bestLamp)}　·　通关 ${a.clears} 次</small>
   <h2>异变图鉴　${a.seen.length} / 24</h2></div>${b('return','收起图鉴')}</header>
   <div class="foxTiles">${tiles}</div>${prizes(w)}
   <div class="foxFoot"><span>选择已见过的一处，回到现场对照。</span>${route('service/display','布置茶寮')}</div></section>`
 }else if(screen==='study'){
   const d=clueBy[detail]
   content=`<aside class="foxHint loopPanel"><small>${facing[d.side]}　/　${d.category}</small><h3>${d.name}</h3><p>${d.hint}</p></aside>`+travel(screen)
 }else if(screen==='report'){
   const {right,id}=a.last,d=clueBy[id],won=a.lamp===8
   const head=won?'满月照亮八番街':right?'灯亮了 · '+numeral(a.lamp):'兜了一圈 · 一之灯'
   const kit=tackle(w.pond).hyakki
   const reason=d?`<b>${d.name}　·　${facing[d.side]}</b><p>${d.hint}</p>`:'<b>这次街上一切如常。</b><p>穿过前方的鸟居，就能点亮下一盏。</p>'
   const actions=won?`<div class="foxLoot">＋150 星币　·　百鬼夜行饵 ×3<small>鱼袋里还有 ${kit} 份</small></div>
    <div class="foxFoot">${kit?b('water','钓狐面锦鲤','high')+b('sky','钓宵影幽灯鱼'):''}${route('service/display','摆上纪念品')}</div>`:''
   content=wrap(`<small>${won?'八之灯　◇　通关 '+a.clears+' 次':right?'判断正确　◇　再走对 '+(8-a.lamp)+' 次':'走错了　◇　已保留收集进度'}</small><h2>${head}</h2>
    <div class="foxReason">${reason}</div>${actions}
    ${a.lamp===4?'<p>已经走对三次。可以歇歇脚，离开再回来也从这里继续。</p>':''}
    ${won?prizes(w):''}
    <div class="foxFoot">${b('begin',won?'再走一回':'走进下一段　E',won?'':'high')}${d?b('study/'+d.id,'回看这处'):b('reference','重看原景')}</div>`)
 }else content=travel(screen)
 const hide=screen==='gallery'||screen==='study'||screen==='help'
 return closeButton+(hide?'':markers(a)+guide)+content+note
}
