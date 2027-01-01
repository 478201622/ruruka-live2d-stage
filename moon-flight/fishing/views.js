import {creel,aquarium,residents,pattern,releasedLine,basketSize,quote} from './records.js'
import {bonus} from '../stalls/omikuji.js'
import {capacity} from '../town/ledger.js'

export const button=(op,text,gold=false)=>`<button type="button" class="${gold?'smallGold':'smallBtn'}" data-rod="${op}">${text}</button>`
const direct=(op,text,primary=false)=>`<button type="button" class="${primary?'smallGold':'smallBtn'}" data-pond="${op}">${text}</button>`
export function fishIcon(f){
 const pink=f.species==='petal',body=pink?'#f798ac':'#ff8649',tail=pink?'#df587c':'#e64930',edge=pink?'#ffe8e1':'#ffe497'
 const spots=Array.from({length:f.mark},(_,i)=>`<path transform="translate(${37+(i-(f.mark-1)/2)*9} 28)" fill="${edge}" d="${pink?'M0-1Q-4-6-3-1Q-7 0-3 2Q-3 6 0 3Q4 6 3 2Q7 0 3-1Q3-6 0-1':'M0-5 1-1 4 0 1 1 0 5-1 1-4 0-1-1Z'}"/>`).join('')
 return `<svg class="lineFish" viewBox="0 0 90 56" fill="none" stroke-linejoin="round" role="img" aria-label="${f.name}，${pattern(f)}">
  <g stroke="${edge}" stroke-width=".9"><path fill="${tail}" d="M18 24Q31 1 43 10L52 24M24 38Q39 55 48 43L44 36M49 28C62 25 70 9 84 9Q79 23 70 27Q83 31 86 46Q73 45 49 31Z"/>
  <path fill="${body}" d="M9 29C13 12 37 11 51 23Q59 27 63 26L63 31Q53 32 43 39C30 47 13 40 9 29Z"/>
  <path d="M11 32Q23 46 48 34Q26 49 11 32" fill="${edge}"/><path d="M26 23Q30 30 24 36L33 40Q33 34 29 32" stroke="${tail}"/>
  <path d="M60 29 78 16M60 29 80 40M36 16 43 11M16 24Q26 16 37 19"/></g>${spots}
  <circle cx="19" cy="28" r="4.2" fill="#272036" stroke="${edge}"/><circle cx="18" cy="27" r="1.45" fill="#fff"/>
  <circle cx="6" cy="22" r="2.7" stroke="#c1e9f7"/><circle cx="10" cy="15" r="1.5" fill="#eaffff"/></svg>`
}
const detail=f=>f.cm+' cm　·　'+pattern(f)
const reward=(f,purse)=>quote(f)+bonus(purse,quote(f))
export function returnVisit(p){
 const river=releasedLine(p)
 const f=river.findLast(q=>!q.called)||residents(p).at(-1)||creel(p).at(-1)||river.at(-1)
 if(!f)return ''
 const [op,where]=f.where==='river'?['parade:'+f.id,f.called?'再去看鱼灯':'去鱼灯下重逢']:f.where==='tank'?['watch:'+f.id,'回茶寮看它']:['bag','打开鱼篓']
 return `<div class="lineReturn">${memo(f,op,f.name+' · '+pattern(f),where)}</div>`
}
export function prize(f,purse,first,again){
 return `<div class="lineCard"><span class="lineKicker">✦　${first?'初次垂钓':'霞樱汀'}　·　已收入鱼篓</span>
   ${fishIcon(f)}<h3>${f.name}</h3><p>${detail(f)}</p>
   <div class="linePaths">${button('window:'+f.id,'带去窗边<small>养在茶寮 · 敲缸回应</small>',true)}
     ${button('bank:'+f.id,'去放流埠<small>星币 +'+reward(f,purse)+' · 鱼灯重逢</small>')}</div>
   <div class="lineFoot">${button('exit','先收好')}${again?button('again','再钓一尾'):button('bag','鱼篓已满')}</div>
   </div>`
}
function row(f,actions,note=''){
 return `<div class="lineRow">${fishIcon(f)}<span><b>${f.name}</b><small>${detail(f)}${note?' · '+note:''}</small></span><div>${actions}</div></div>`
}
export function box(p,canWalk){
 const list=creel(p),home=residents(p),river=releasedLine(p).reverse(),full=list.length>=basketSize
 return `<section class="lineBox"><div class="lineHead"><h3>${full?'鱼篓满了，先安顿一尾鱼吧':'霞樱汀 · 鱼篓'}　<small>${list.length} / ${basketSize}</small></h3>${full?'':button('start','去钓鱼',!list.length)}</div>
   ${list.map(f=>row(f,button('window:'+f.id,'带去窗边',true)+(canWalk?button('stroll:'+f.id,'步行去放流埠'):'')+button('bank:'+f.id,canWalk?'直达放流埠':'去放生'))).join('')||'<p>花瓣下有小鱼，灯影边藏着大鱼。鱼篓和夜市的手提鱼袋可以同时用。</p>'}
   ${home.length?'<h4>住在风月间</h4>'+home.map(f=>row(f,button('watch:'+f.id,'去敲缸'),f.echo?'上次敲了'+['','一','两','三'][f.echo]+'下':'')).join(''):''}
   ${river.length?'<details'+(river.length<4?' open':'')+'><summary>放流手记　'+river.length+' 尾 · 选一尾去鱼灯巡城</summary>'+river.map(f=>row(f,button('parade:'+f.id,f.called?'再见它':'去重逢'),f.called?'已重逢':'待重逢')).join('')+'</details>':''}
   ${p.angling?.spare.length?'<p>小钵里的金鱼在窗边等你。腾出手提鱼袋后可以取回。</p>'+direct('go:tank','前往茶寮'):''}</section>`
}
export function atWindow(p,id){
 const fishes=creel(p),stock=residents(p),spare=p.angling?.spare||[],tank=aquarium(p)
 if(!fishes.length&&!stock.length&&!spare.length)return ''
 const full=tank.length===capacity
 const selected=fishes.find(f=>f.id===id)||fishes.at(-1)
 const pending=selected?row(selected,button('stock:'+selected.id,full?'选一尾换出':'放进鱼缸',true)):''
 const here=stock.map(f=>row(f,button('watch:'+f.id,'近看 · 敲缸',!pending)+(fishes.length<basketSize?button('basket:'+f.id,'带出鱼缸'):''))).join('')
 const waiting=spare.length?'<h4>窗边小钵</h4>'+spare.map(f=>'<p>'+f.name+'　'+(p.bag?'手提鱼袋空了再来接它。':button('recover:'+f.id,'装进鱼袋'))+'</p>').join(''):''
 return `<section class="lineBox"><div class="lineHead"><h3>窗边的鱼　<small>${tank.length} / ${capacity}</small></h3>${button('bag',fishes.length>1?'另选一尾':'鱼篓')}</div>${pending}${here}${waiting}</section>`
}
export function swap(p,f){
 const choices=aquarium(p).map(q=>{
   const goal=q.kind?'鱼篓':p.bag?'窗边小钵':'手提鱼袋'
   if(!q.kind&&p.bag&&p.angling.spare.length>=capacity)return '<p>小钵已满，先腾出手提鱼袋。</p>'
   return button('stock:'+f.id+':'+q.id,q.name+(q.kind?' · '+detail(q):' · 第 '+(aquarium(p).indexOf(q)+1)+' 尾')+' → '+goal)
 }).join('')
 return `<div class="lineBox"><h3>给${f.name}腾个位置</h3><p>选好后直接交换。原来的鱼会留在下面标出的位置。</p><div class="lineSwap">${choices}</div>${button('tank','暂不交换')}</div>`
}
export function atRiver(f,purse){
 return `<section class="lineBox"><h3>让它随河灯出发吗？</h3>${row(f,'')}
   <p>放生后不能再带回鱼缸。你会收到 ${reward(f,purse)} 星币，还能在鱼灯巡城认出它身上的${pattern(f)}。</p>
   <div class="pondActions">${button('release:'+f.id,'放回河里',true)}${button('bag','再想想')}</div></section>`
}
export function memo(f,action,title,hint){
 return `<button type="button" data-rod="${action}">${fishIcon(f)}<span><b>${title}</b><small>${hint}　›</small></span></button>`
}
