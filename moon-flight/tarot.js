import {cards} from './sim.js'
import {cruise,glidePoint} from './motion/cruise.js'
import {plate,cornerFrame} from './tarot-art.js'

const order=Object.keys(cards)
const names=['CRANE','ASCENT','TIDE','COMET','CRESCENT','LOTUS']
const hints=[
 '和路标对齐再滑翔。高度变化很小，适合沿着参道看灯。',
 '屋檐挡住视线时用这张牌。升高以后再用流羽，就能从屋顶上方经过。',
 '从高空靠近水面。接近水面时会自动缓冲，适合掠过海上鸟居。',
 '先把视线对准远处的灯。直线距离最长，留好空隙再出发。',
 '点选演出或建筑贴近环飞。X 换向，5 停下侧坐，再按 5 继续。',
 '飞到中段时最高。适合越过一道矮墙，接着回到原来的高度附近。'
]
// The figure on top is the identity of the card. A number on ivory
// paper shows the keyboard shortcut for the current hand, even on a re-deal.
export function flightCard(id,index,challenge=false){
 const c=challenge?cards[id]:cruise[id],slot=index+1
 const note=challenge?c.verb+' · '+c.range+' m':id==='curl'?c.verb:c.range+' m'
 return '<button type="button" class="ticket" style="--color:'+c.color+'" data-'+(challenge?'card':'fly')+'="'+id+'" title="'+c.tip+' ['+slot+']" aria-keyshortcuts="'+slot+'" aria-label="'+slot+' · '+c.name+' · '+note+' · '+c.tip+'">'+
   '<img alt="" draggable="false" src="'+plate(id,order.indexOf(id))+'"><span class="key">'+slot+'</span><b>'+c.name+'</b><small>'+note+'</small></button>'
}

// A clear-air reference at 9 m keeps all six samples out of the surface
// cushion. Only the crescent uses a top view so the turn stays visible.
function flightPath(card,side){
 const plan=card==='curl',y=plan?(side>0?10:58):card==='tide'?13:56
 const demo={p:[0,0,9],move:{card,side,yaw:0,pitch:0,at:.5}}
 const path=Array.from({length:49},(_,i)=>{
   const t=i/48
   if(plan){
     const a=t*2.3
     return [10+114*(1-Math.cos(a)),y+side*45*Math.sin(a)]
   }
   const [,d,z]=glidePoint(demo,t)
   return [10+Math.round(d*72)/10,y-Math.round((z-9)*64)/10]
 })
 const last=path.at(-1)
 return '<div class="airChart" aria-label="开阔处的飞行轨迹示意">'+
  '<svg viewBox="0 0 326 68" fill="none" stroke-linecap="round" aria-hidden="true">'+
  (plan?'<circle cx="124" cy="'+y+'" r="5" stroke="#ffdfa4"/><path d="M10 '+y+'H119" stroke="#ffe4b9" opacity=".5" stroke-dasharray="2 5"/>':
    '<path d="M10 '+y+'H316" stroke="#ffdfa4" opacity=".35" stroke-dasharray="2 5"/>')+
  '<polyline points="'+path.join(' ')+'" stroke="currentColor" stroke-width="2.2"/>'+
  '<circle cx="10" cy="'+y+'" r="3.5" fill="#fff4cf"/>'+
  '<path transform="translate('+last.join(' ')+')" fill="#ffe09d" d="M0 -8 2 -2 8 0 2 2 0 8 -2 2 -8 0 -2 -2Z"/>'+
  '</svg><small>'+(plan?'俯视 · 向'+(side>0?'右':'左')+'绕行':'侧视 · 高度变化')+'</small>'+
  (plan?'<button type="button" data-turn-leaf aria-keyshortcuts="X" title="交换绕行方向">换向　X</button>':'')+
  '<b>'+(plan?'环景':cruise[card].range+' m')+'</b></div>'
}

export function folioContent(){
 return '<div id="folio">'+cornerFrame+
   '<div class="leafStand"><button class="turnLeaf" type="button" aria-pressed="false" title="翻面 [F]" aria-label="翻到牌背">'+
     '<span class="leafGlass"><img class="largeArt" alt=""><b></b><small></small></span>'+
     '<img class="reverseArt" alt="" src="'+plate('back')+'"></button>'+
     '<span class="flipNote">点击牌面翻转　·　F</span></div>'+
   '<div class="leafInfo"><div class="readLeaf" aria-live="polite"></div>'+
   '<nav aria-label="选择飞行牌">'+order.map((id,i)=>
     '<button type="button" class="ticket" data-leaf="'+i+'" title="'+cards[id].name+' ['+(i+1)+']" aria-label="'+(i+1)+' '+cards[id].name+'"><img alt="" src="'+plate(id,i)+'"><b>'+cards[id].name+'</b></button>').join('')+'</nav>'+
   '<div class="leafFooter"><small>← → 或 1 – 6 选牌</small><button type="button" class="goldBtn" data-play-leaf>用这张牌</button></div></div></div>'
}

export function bindFolio(root,initial,side,onPlay){
 const buttons=Array.from(root.querySelectorAll('[data-leaf]'))
 const turn=root.querySelector('.turnLeaf')
 const read=root.querySelector('.readLeaf')
 const use=root.querySelector('[data-play-leaf]')
 let index=0
 function flip(back){
   turn.setAttribute('aria-pressed',String(back))
   turn.setAttribute('aria-label',back?'翻到正面':'翻到牌背')
 }
 function pick(n){
   index=(n+order.length)%order.length
   const card=order[index],c=cruise[card]
   flip(false)
   root.style.setProperty('--hue',c.color)
   turn.querySelector('.largeArt').src=plate(card,index,true)
   turn.querySelector('b').textContent=c.name
   turn.querySelector('small').textContent=names[index]
   read.innerHTML='<div class="folioIndex">0'+(index+1)+'　/　06　　'+names[index]+'</div>'+
     '<h3>'+c.name+' <span>'+c.verb+'</span></h3><p>'+hints[index]+'</p>'+flightPath(card,side)
   use.textContent='使用'+c.name
   buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)))
 }
 buttons.forEach((b,i)=>b.onclick=()=>pick(i))
 turn.onclick=()=>flip(turn.getAttribute('aria-pressed')!=='true')
 function mirror(){
   const focus=document.activeElement?.hasAttribute('data-turn-leaf')
   side*=-1
   read.querySelector('.airChart').outerHTML=flightPath('curl',side)
   if(focus)read.querySelector('[data-turn-leaf]').focus({preventScroll:true})
 }
 read.onclick=e=>{if(e.target.closest('[data-turn-leaf]'))mirror()}
 use.onclick=()=>onPlay(order[index],side)
 pick(Math.max(0,order.indexOf(initial)))
 return (key,repeat)=>{
   if(key==='ArrowRight'||key==='ArrowLeft')pick(index+(key==='ArrowRight'?1:-1))
   else if(key==='f'){if(!repeat)turn.click()}
   else if(key==='x'&&order[index]==='curl'){if(!repeat)mirror()}
   else if(/^[1-6]$/.test(key))pick(Number(key)-1)
   else return false
   return true
 }
}
