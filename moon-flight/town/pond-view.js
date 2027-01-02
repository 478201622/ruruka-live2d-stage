import {waterLimit,found,nextReturn,released,species} from './ledger.js'
import {box,fishIcon} from '../fishing/views.js'
import {aquarium,atGlass,creel} from '../fishing/records.js'
import {riverThanks} from './purse.js'
import {bonus} from '../stalls/omikuji.js'

const colors={
 gold:['#ffac5f','#d65238'],sakura:['#ffe2d5','#ff8194'],ink:['#8390b4','#212d4b'],
 koi:['#ffefd1','#ed5e36'],moon:['#fff0b6','#c1afff'],star:['#96d1ec','#485eb5'],mirror:['#c1fbf0','#6088b2']
}
const details={
 gold:'<path d="M16 17Q22 13 29 15Q22 16 20 18" fill="#fff4bf"/>',
 sakura:'<path d="M19 13q6 2 2 7q-5-1-2-7M28 12q6 5 4 9q-6-2-4-9M13 22q6-3 7 3l-4 2" fill="#ef7183"/>',
 ink:'<circle cx="14" cy="19" r="5" fill="#141b32" stroke="#acbee0"/>',
 koi:'<path d="M11 16q5-7 12-4l-4 6q-5 0-8-2M24 13q5 1 9 6l-6 4-4-5zM14 25l6-3 3 6h-5" fill="#e55738"/>',
 moon:'<path d="M23 14q-2 8 7 7-4 6-9 2t2-9" fill="#fffefa"/>',
 star:'<path d="M24 14l1.3 4.2L30 20l-4.7 1.5-1.3 4-1.5-4L18 20l4.5-1.8ZM32 15l.7 2.2L35 18l-2.3.7L32 21l-.8-2.3L29 18l2.2-.8Z" fill="#fff8b6"/>',
 mirror:'<path d="M19 20l6-6 7 6-7 5Z" fill="#efffff"/><path d="M17 20h17" stroke="#417b9e"/>'
}
export function fishMark(s){
 const [body,fin]=colors[s]||['#607592','#364765']
 return `<svg class="pondMark" viewBox="0 0 54 38" aria-hidden="true" fill="none">
   <path d="M12 14C18 10 15 6 23 5Q21 8 31 14M21 24Q26 35 31 32L29 24M32 19C39 8 47 15 50 4Q51 16 41 20Q50 23 49 33C46 26 41 34 32 21Z" fill="${fin}" stroke="${body}" stroke-width=".7"/>
   <path d="M7 20Q15 4 32 16L38 20Q24 33 12 26Q9 24 7 20Z" fill="${body}" stroke="#fff0c6" stroke-width=".65"/>
   ${details[s]||''}
   <path d="M20 21q-2 7-6 8q11 0 11-6M37 19l8-6m-6 9 6 5" fill="${fin}" stroke="#fff0c6" stroke-width=".5"/>
   <circle cx="14" cy="19" r="2.2" fill="#172238"/><circle cx="14.7" cy="18.4" r=".85" fill="#fff"/>
   <circle cx="5" cy="14" r="1.55" stroke="#bfeceb"/><circle cx="9" cy="8" r="1" fill="#fff4d3"/></svg>`
}
const action=(k,label,gold=false)=>`<button type="button" class="${gold?'smallGold':'smallBtn'}" data-pond="${k}">${label}</button>`
const row=html=>`<div class="pondActions">${html}</div>`
const sign=(s,title,text,buttons='')=>`<section class="pondSign">
  <i>${fishMark(s)}</i><div><h3>${title}</h3><p>${text}</p>${buttons?row(buttons):''}</div></section>`
export function trailButton(p){
 const next=p.bag?'map':'go:stall'
 return `<button class="pondLink" data-pond="${next}">${fishMark(p.bag?.species||'gold')}<span>${p.bag?p.bag.name+' · 鱼袋':'蛍鱗庵 · 捞金鱼'}</span><b>›</b></button>`
}
export function gameTile(p,stamp,skin){
 return `<button type="button" class="gameTile marketTile" data-pond="${p.bag?'map':'go:stall'}">
   <img alt="" src="fair/views/ferry-${skin}.jpg">${stamp}<div><small>渡舟夜店・星願夜市　›</small><strong lang="ja">金魚すくい・蛍鱗庵</strong>
   <span>${p.bag?p.bag.name+'在袋里，放生赚星币或带回家。':'纸网捞金鱼 · 放生赚星币，或带回家养。'}</span></div></button>`
}
export function tankLink(p){
 return `<button class="fuBook pondHome" data-pond="go:tank"><b>窗边鱼缸</b><span>${aquarium(p).length} / ${waterLimit(p)} 尾</span><small>${p.bag?'带'+p.bag.name+'去窗边':aquarium(p).length?'去喂鱼':'去看看'}　›</small></button>`
}
const visit=(key,text,main=false)=>action('go:'+key,text,main)
function tankRoute(tea,p){
 if(!tea.open)return action('invite',tea.hasFlower?'带樱枝去北门':tea.available?'给店主带一枝花':'先去摇落夜樱')
 return visit('tank','去鱼缸 · '+aquarium(p).length+'/'+waterLimit(p))
}
// The catch is still in the net here. Only the transaction at the bank pays.
export function fishRoutes(s,purse){
 const base=riverThanks[s],extra=bonus(purse||{},base)
 return `<span class="pondRoutes">
   <span><b>去放流埠 <em>新手推荐</em></b><span>放生赚 <strong>${base+extra} 星币</strong>${extra?'（含丰收 +'+extra+'）':''}，在鱼灯巡城重逢。</span></span>
   <span><b>养进风月间鱼缸</b><span>喂食看鱼吐泡泡。夜光星斑配上茶点，能引来神秘稀客。</span></span>
 </span>`
}
export function fishBag(tea){
 const p=tea.world.data.pond,{bag,river}=p,tank=aquarium(p)
 const capacity=waterLimit(p),atHome=!!bag&&tank.length<capacity
 const hint=!tea.open?'先送一枝夜樱给店主，就能带鱼回风月间。':atHome?'窗边还空着 '+(capacity-tank.length)+' 个位置。':'鱼缸已满。放生袋里的鱼后，可以到窗边取回别的鱼。'
 const w=tea.env.inAir()?null:tea.out.trip
 const nearby=w?tea.out.pond.focus()?.key:''
 const release=nearby==='bank'?action('bank','在这里放生',true):visit('bank','去放流埠',true)
 const canWalk=!!w&&nearby!=='bank'&&!w.roof&&!w.actor?.aboard
 const stroll=nearby==='stall'?action('walk:bank','沿岸步行'):''
 const active=bag?sign(bag.species,'鱼袋里有一尾'+bag.name,fishRoutes(bag.species,tea.world.data.purse)+hint,
    release+stroll+tankRoute(tea,p)+(tea.env.sky.wardrobe.grip!=='free'||tea.env.sky.water.active?action('hold','提在手上'):'')
  ):sign('gold','<span lang="ja">金魚すくい・蛍鱗庵</span>','到萤鳞湾按 E 捞金鱼。放生赚星币，也可以带回家养。',
   visit('stall','去捞金鱼',true)+(tea.open?tankRoute(tea,p):''))
 const last=nextReturn(p)
 const note=last?sign(last.species,'已放生 '+released(p)+' 尾','在鱼灯巡城回应过你的有 '+river.filter(f=>f.called).length+' 种。'+(last.called?'再去和它们打个招呼吧。':last.name+'还在等你。'),visit('parade','去看鱼灯')+(nearby==='bank'?action('walk:parade','步行前往'):'')):''
 const known=found(p)
 const cards=Object.entries(species).map(([s,name])=>{
   const seen=known.has(s),home=tank.filter(f=>f.species===s).length,free=river.find(f=>f.species===s)
   const text=[bag?.species===s?'随身':'',home?'缸里 '+home:'',free?'放生 '+free.count:''].filter(Boolean).join(' · ')
   return `<li class="${seen?'':'unknown'}">${fishMark(seen?s:null)}<b>${seen||s!=='mirror'?name:'？？'}</b><small>${text||(s==='mirror'?'倒影':'未遇见')}</small></li>`
 }).join('')
 return `<div class="pondBag">${box(p,canWalk)}${active}${note}<h3>纸网鱼谱　<small>${known.size} / 7</small></h3><ul>${cards}</ul>
   <p class="pondFoot">缸里的星斑鱼会点亮茶室窗角。放回河里的每一尾鱼，都会在鱼灯旁认出你的脚步。<br>${known.has('mirror')?'镜月 · 在灯影与真鱼重合的一刻，捞起了水里的月亮。':'摊主悄悄说，巨鲤灯游过水面时，试试把倒影和真鱼一起捞起来。'}</p></div>`
}
export function bankPage(p,extra=0){
 const f=p.bag
 return f?sign(f.species,'让'+f.name+'回到河里？','放生可获 '+(riverThanks[f.species]+extra)+' 星币谢礼'+(extra?'（含夜市丰收 +'+extra+'）':'')+'。到鱼灯巡城按 V，它会游回来打招呼。',action('release:'+f.id,'放回河里',true)+action('close','再陪我逛逛')):
   sign(nextReturn(p)?.species||'gold','河面上漾着灯影',p.river.length?'之前放走的鱼，已经跟到鱼灯旁边。':'去萤鳞湾捞一尾金鱼，再来这里放生。',(p.river.length?visit('parade','去看鱼灯',true):'')+visit('stall','去捞金鱼',!p.river.length))
}
export function tankPage(p,bell=false,rest=false,feed='撒一撮鱼食',tip=''){
 const {bag}=p,tank=aquarium(p),full=tank.length===waterLimit(p)
 if(!bag&&!p.tank.length&&(atGlass(p).length||creel(p).length)){
   const options=(atGlass(p).length?action('feed:'+p.fed,feed):'')+(rest?action('rest','窗边小憩 · 慢吉 +15',true):'')
   return (options?row(options):'')+(tip?'<p class="pondFoot">'+tip+'</p>':'')
 }
 const title=bag?full?'鱼缸已经住满了':'让'+bag.name+'住在窗边？':tank.length?'窗边鱼缸 · '+tank.length+' 尾':'这里能养 '+waterLimit(p)+' 尾鱼'
 const text=bag?full?'可以先去放流埠，再回来给鱼缸腾个位置。':'入缸后可以喂食、看鱼吐泡泡，也能随时用空鱼袋带它出门。':tank.length?'喂食时看看它们会游向哪里。也可以挑一尾鱼陪你出门。':'在霞樱汀钓鱼，或去萤鳞湾捞一尾金鱼带回家。'
 const guest=tank.some(f=>f.species==='star')?' 夜光星斑已入住，摆上茶点试着引来稀客吧。':' 养一尾夜光星斑，再摆上茶点，可能会有稀客来访。'
 const primary=bag?(full?visit('bank','去放流埠',true):action('home:'+bag.id,'放进鱼缸',true)):(!tank.length?visit('stall','去捞金鱼',true):'')
 const food=tank.length?action('watch','近看鱼缸',!primary)+action('feed:'+p.fed,feed):''
 return sign(bag?.species||tank[0]?.species||'moon',title,text+tip+guest+(bell?' 你在夜市赢的金铃熊挂在鱼缸右上角。':''),primary+food+(rest?action('rest','窗边小憩 · 慢吉 +15',true):''))+
   `<ul class="pondResidents">${p.tank.map(f=>`<li>${fishMark(f.species)}<b>${f.name}</b>${bag?'':action('take:'+f.id,'装进鱼袋')}</li>`).join('')}</ul>`
}
export function watchPage({tank,fed},feed='撒一撮鱼食'){
 return `<section class="pondWatch"><h2 hidden id="nightHeading">${tank[0]?.where==='cup'?'窗边星盏':'近看窗边鱼缸'}</h2>
    <div class="pondNames">${tank.map(f=>f.kind?`<button type="button" data-resident="${f.id}">${fishIcon(f)}${f.name} · ${f.cm} cm</button>`:`<span>${fishMark(f.species)}${f.name}</span>`).join('')}</div>
    <div class="pondWatchBar">${action('feed:'+fed,feed,true)}${action('close','回到窗边')}</div>
  </section>`
}
export function guide(p,key,inHand){
 const f=p.bag||(key==='tank'?p.tank[0]:nextReturn(p))
 if(!f)return ''
 const headline=p.bag?(inHand?'提着':'收好')+' · '+f.name:key==='tank'?'窗边鱼缸 · '+aquarium(p).length+' 尾':'放生 · '+released(p)+' 尾'
 const next=p.bag?'放生赚星币 · 回家养鱼':key==='bank'?'去鱼灯巡城重逢':key==='parade'?'再去捞一尾鱼':'近看鱼缸 · 喂食'
 const target=p.bag?'map':key==='bank'?'go:parade':key==='tank'?'watch':'go:stall'
 return `<button data-pond="${target}">${fishMark(f.species)}<span><b>${headline}</b><small>${next}　›</small></span></button>`
}
