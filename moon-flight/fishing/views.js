import {creel,aquarium,atGlass,atHome,cups,pattern,releasedLine,basketSize,quote} from './records.js'
import {bonus} from '../stalls/omikuji.js'
import {fishIcon} from './fish-art.js'
export {fishIcon}
import {traits} from './catch-card.js'
import {curios,price} from './catalog.js'
import {titleOf} from './sites.js'
import {waterLimit,skyLimit,skyLabel} from '../town/ledger.js'

export const button=(op,text,gold=false)=>`<button type="button" class="${gold?'smallGold':'smallBtn'}" data-rod="${op}">${text}</button>`
const direct=(op,text,primary=false)=>`<button type="button" class="${primary?'smallGold':'smallBtn'}" data-pond="${op}">${text}</button>`
const detail=f=>f.cm+' cm　·　'+pattern(f)
const reward=(f,purse)=>quote(f)+bonus(purse,quote(f))
export function returnVisit(p){
 const river=releasedLine(p)
 const f=river.findLast(q=>!q.called)||atGlass(p).at(-1)||creel(p).at(-1)||river.at(-1)
 if(!f)return ''
 const [op,where]=f.where==='river'?['parade:'+f.id,f.called?'再去看鱼灯':'去鱼灯下重逢']:atHome(f)?['watch:'+f.id,'回茶寮看它']:['bag','打开鱼篓']
 return `<div class="lineReturn">${memo(f,op,f.name+' · '+pattern(f),where)}</div>`
}
export function prize(f,purse,first,again,best=false,p={}){
 const sky=f.realm==='sky',find=curios.find(q=>q.id===f.find)
 const title=first?'初次相遇':best?'刷新纪录':f.source?titleOf(f.source).split(' · ')[0]:'霞樱汀'
 return `<div class="lineCard"><span class="lineKicker">✦　${title}　·　已收入鱼篓</span>
   ${fishIcon(f)}<h3><em>${f.rank}</em>${f.name}</h3>
   <p>${f.cm} cm　·　${f.weight} g　·　${pattern(f)}<small>${traits(f)}</small></p>
   ${find?button('finds','随鱼捎来　'+find.name+'　›'):''}
   <div class="linePaths">${button('window:'+f.id,'带去窗边<small>'+(sky?'住进'+skyLabel(p)+' · 轻敲回应':'养在茶寮 · 敲缸回应')+'</small>',true)}
     ${button('bank:'+f.id,'去放流埠<small>星币 +'+reward(f,purse)+' · 鱼灯重逢</small>')}</div>
   <div class="lineFoot">${button('exit','收好')}${button('card:'+f.id,'保存卡片 ↓')}${button('bag','卖鱼')}${again?button('again','再钓一尾'):button('map','换钓点')}</div>
   </div>`
}
function row(f,actions,note=''){
 return `<div class="lineRow">${fishIcon(f)}<span><b>${f.name}</b><small>${detail(f)}${note?' · '+note:''}</small></span><div>${actions}</div></div>`
}
export function box(p,canWalk){
 const list=creel(p),home=atGlass(p),river=releasedLine(p).reverse(),full=list.length>=basketSize
 return `<section class="lineBox"><div class="lineHead"><h3>${full?'鱼篓满了，先安顿一尾鱼吧':'水空鱼篓'}　<small>${list.length} / ${basketSize}</small></h3><div class="lineJump">${button('map','换钓点',!full)}${button('book','图鉴')}${button('lures','鱼饵铺')}</div></div>
   ${list.map(f=>row(f,button('window:'+f.id,'带去窗边',true)+(canWalk?button('stroll:'+f.id,'步行去放流埠'):'')+button('bank:'+f.id,canWalk?'直达放流埠':'去放生')+button('offer:'+f.id,'卖鱼　+'+price(f)),f.rank+' · '+f.size+(f.shiny?' · 异色':''))).join('')||'<p>花瓣下有小鱼，灯影边藏着大鱼。鱼篓和夜市的手提鱼袋可以同时用。</p>'}
   ${home.length?'<h4>住在风月间</h4>'+home.map(f=>row(f,button('watch:'+f.id,f.where==='cup'?'去敲'+skyLabel(p):'去敲缸'),f.echo?'上次敲了'+['','一','两','三'][f.echo]+'下':'')).join(''):''}
   ${river.length?'<details'+(river.length<4?' open':'')+'><summary>放流手记　'+river.length+' 尾 · 选一尾去鱼灯巡城</summary>'+river.map(f=>row(f,button('parade:'+f.id,f.called?'再见它':'去重逢'),f.called?'已重逢':'待重逢')).join('')+'</details>':''}
   ${p.angling?.spare.length?'<p>小钵里的金鱼在窗边等你。腾出手提鱼袋后可以取回。</p>'+direct('go:tank','前往茶寮'):''}</section>`
}
export function atWindow(p,id){
 const fishes=creel(p),stock=atGlass(p),spare=p.angling?.spare||[],tank=aquarium(p)
 if(!fishes.length&&!stock.length&&!spare.length)return ''
 const capacity=waterLimit(p),full=tank.length===capacity
 const selected=fishes.find(f=>f.id===id)||fishes.at(-1)
 const stars=cups(p),sky=selected?.realm==='sky',name=skyLabel(p)
 const pending=selected?row(selected,button((sky?'cup:':'stock:')+selected.id,sky?stars.length===skyLimit(p)?'交换'+name+'里的鱼':'放进'+name:full?'选一尾换出':'放进鱼缸',true)):''
 const choose=stars.length&&tank.length?`<div class="glassSwitch">${button('watch:'+stars.at(-1).id,'近看'+name+'　'+stars.length,true)}${direct('watch','近看鱼缸　'+tank.length)}</div>`:''
 const here=stock.map(f=>row(f,button('watch:'+f.id,f.where==='cup'?'近看 · 敲'+name:'近看 · 敲缸',!pending)+(fishes.length<basketSize?button('basket:'+f.id,f.where==='cup'?'带出'+name:'带出鱼缸'):''))).join('')
 const waiting=spare.length?'<h4>窗边小钵</h4>'+spare.map(f=>'<p>'+f.name+'　'+(p.bag?'手提鱼袋空了再来接它。':button('recover:'+f.id,'装进鱼袋'))+'</p>').join(''):''
 return `<section class="lineBox"><div class="lineHead"><h3>窗边的鱼　<small>鱼缸 ${tank.length} / ${capacity}　·　${name} ${stars.length} / ${skyLimit(p)}</small></h3>${button('bag',fishes.length>1?'另选一尾':'鱼篓')}</div>${pending}${choose}${here}${waiting}</section>`
}
export function swap(p,f){
 if(f.realm==='sky'){
   const stars=cups(p)
   if(stars.length===1)return '<section class="lineBox"><h3>让星盏换一盏光吗？</h3>'+row(stars[0],'','住在星盏里')+
     '<p>'+stars[0].name+'会回到鱼篓，身上的印记和敲过的节拍都会保留。</p>'+
     '<div class="pondActions">'+button('cup:'+f.id+':'+stars[0].id,'让'+f.name+'入住',true)+button('tank','暂不交换')+'</div></section>'
   return '<section class="lineBox"><h3>让哪一尾天鱼回到鱼篓？</h3><p>星水球已住满。换出的鱼还记得你上次敲的节拍。</p>'+
     stars.map(q=>row(q,button('cup:'+f.id+':'+q.id,'换出这一尾'))).join('')+button('tank','暂不交换')+'</section>'
 }
 const choices=aquarium(p).map(q=>{
   const goal=q.kind?'鱼篓':p.bag?'窗边小钵':'手提鱼袋'
   if(!q.kind&&p.bag&&p.angling.spare.length>=waterLimit(p))return '<p>小钵已满，先腾出手提鱼袋。</p>'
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
