import {bySky} from '../atmosphere/weather.js'
import {bySeason} from '../atmosphere/seasons.js'
import {heading} from '../night-controls.js'
import {catalog,baits,curios,distribution,price} from './catalog.js'
import {creel,byId,basketSize,pattern} from './records.js'
import {tackle,collection} from './collection.js'
import {docks,roofNames,conditions,titleOf,routeFor} from './sites.js'
import {button,fishIcon} from './views.js'
import {rodShop} from './rod-shop.js'

const txts=['星星落进你的手心，今晚就不怕走丢了。','如果你在窗边看见灯，那是我在等你。','慢一点，河灯会等你过桥。','今晚的月亮也想听你说一件小事。']
const clue={snow:'初雪记',wind:'海风小车'}
export function stationList(owner){
 const current=owner.line.place
 const make=(mode,id)=>{
   const rule=conditions(owner,mode,id,'dango',mode==='roof'?owner.line.roofHeight(id):0)
   const list=distribution(rule)
   const last=list.at(-1)
   const chosen=mode===current?.mode&&id===current?.site
   const label=mode==='roof'?roofNames[id]:docks[id].name.split(' · ')[0]
   return '<button type="button" data-rod="'+mode+':'+id+'" aria-current="'+chosen+'"><b>'+label+'</b><small>'+
     (last.rank.startsWith('S')?'✦ ':'')+last.name+'</small></button>'
 }
 return '<section class="starRoutes"><h3>沿水垂钓 <small>浮漂沉下，按住收线</small></h3><div>'+
   Object.keys(docks).map(id=>make('water',id)).join('')+'</div>'+
   '<h3>屋顶云钓 <small>看金环，点三下 · 站着或悬腿都能钓</small></h3><div>'+
   Object.keys(roofNames).map(id=>make('roof',id)).join('')+'</div></section>'+
   '<div class="fishTrail">'+button('fly','✦　飞到星鱼群旁　›',true)+'<small>在空中靠近鱼群，星环亮起时抄网。</small></div>'
}
export function header(owner,page){
 const {data,weather}=owner.out.market,p=owner.data
 const titles={map:'水空钓点',book:'鱼影图鉴',lures:'鱼饵铺',rods:'竿饰',finds:'河上拾遗'}
 return heading('水面到天空','close',bySky[weather]?.name+'　·　'+bySeason[data.season].name)+
  '<nav class="fishNav">'+Object.entries(titles).map(([id,n])=>button(id,n,page===id)).join('')+
  button('bag','鱼篓　'+creel(p).length+' / '+basketSize)+'<b>✦　'+data.coins+' 星币</b></nav>'
}
export function openGuide(owner,page,tab,id){
 const line=owner.line
 const view=page==='map'?stationList(owner):page==='book'?journal(owner,tab,id):page==='lures'?baitShop(owner):page==='rods'?rodShop(owner,tab):finds(owner)
 owner.env.root.hidden=false
 owner.env.page('skyfish',header(owner,page)+view+'<p class="fuError pondError" role="alert"></p>')
 line.page=page
}
function baitShop(owner){
 const kit=tackle(owner.data),{place,bait}=owner.line,coins=owner.tea.world.data.purse.coins
 return '<div class="lureIntro"><h3>下一竿用什么？</h3><span>'+titleOf(place)+'</span></div>'+
   '<div class="lureList">'+Object.entries(baits).map(([id,q],i)=>{
     const free=id==='dango',hidden=id==='hyakki',value=free?'∞':kit[id]
     const equip=hidden&&!kit[id]?'<button class="smallGold" data-loop="alley">去八番街</button>':value?button('bait:'+id,bait===id?'用它下竿':'装上并下竿',bait===id):''
     const buy=q.price?coins>=q.price?button('buy:'+id+':'+kit.seq,'买一份　·　'+q.price+' 星币'):('还差 '+(q.price-coins)+' 星币'):''
     return '<section><i>'+['团','樱','星','狐'][i]+'</i><span><b>'+q.name+'　× '+value+'</b><small>'+q.note+'</small></span><div>'+buy+equip+'</div></section>'
   }).join('')+'</div><p class="starFoot">选好落点再抛竿。只在成功收鱼时用掉一份饵，跑鱼、收竿不扣。空中抄网不需要鱼饵。</p>'
}
function finds(owner){
 const p=owner.data,kit=tackle(p),{found}=collection(p)
 const objects=curios.map((c,i)=>{
   const count=found[c.id]||0
   const f=p.angling?.fish.findLast(q=>q.find===c.id)
   const active=count>0
   const info=active?i===0?'「'+txts[f.seed%txts.length]+'」':i===1?'还能兑换 '+(count-kit.redeemed)+' 支':i===2?'打开伞，徽章内侧还刻着半轮小月亮。':kit.marble?'正在風月間的窗台上发光。':'摆在茶寮窗台，替鱼留一盏灯。':'在水边或屋顶收竿，偶尔会随鱼一起捎来。'
   const op=!active?'':i===1&&count>kit.redeemed?button('cash:'+kit.redeemed,c.action,true):i===3?button('bead',kit.marble?'收起弹珠':c.action,true):''
   return '<section><i>'+['鹤','签','伞','珠'][i]+'</i><span><b>'+c.name+'　× '+count+'</b><small>'+info+'</small></span>'+op+'</section>'
 })
 return '<div class="lureList">'+objects.join('')+'</div>'+
   '<div class="fishTrail">'+Object.entries(clue).map(([id,name])=>button('clue:'+id,(kit[id]?'✓ ':'去看 ')+name)).join('')+'<small>转动风车，桥上有水母。摇落初雪，川床有霜花。</small></div>'
}
function journal(owner,tab,id){
 const p=owner.data,{caught,stats}=collection(p)
 const realm=tab||(owner.line.place.mode==='water'?'water':'sky')
 const visible=catalog.filter(c=>c.realm===realm)
 const chosen=visible.find(c=>c.id===id)||visible.find(c=>caught[c.id])||visible[0]
 const entry=caught[chosen.id],f=byId(p,entry?.best)
 const art=(c,q)=>fishIcon(q||{kind:c.kind,species:c.kind,name:c.name,mark:2})
 const total=Object.keys(caught).length
 const tiles=visible.map(c=>{
   const item=caught[c.id],known=!!item
   return '<button type="button" aria-pressed="'+(c===chosen)+'" class="'+(known?'seen':'sealed')+'" data-rod="book:'+realm+':'+c.id+'">'+
     '<small>'+c.rank+'</small>'+art(c,byId(p,item?.best))+'<b>'+c.name+'</b></button>'
 }).join('')
 const {rules,clue:omen,reason}=routeFor(chosen,{...tackle(p),weather:owner.out.market.weather,season:owner.out.market.data.season})
 const jump=rules.site
 const op=omen?'clue:'+omen:jump==='sky'?'fly:high':rules.bait==='hyakki'?'special:'+jump:rules.mode+':'+jump
 const where=omen?'去触发'+clue[omen]:jump==='sky'?'飞向高空':realm==='sky'?'去'+roofNames[jump]+'屋顶':'去'+docks[jump].name.split(' · ')[0]
 const copy=entry?'见过 '+entry.count+' 尾　·　最大 '+entry.maxSize+' cm'+(entry.shiny?'　✦ 异色':''):'尚未遇见　·　'+chosen.rank
 return '<div class="starBookTop">'+button('book:water','水中　'+stats.waterTotal,realm==='water')+button('book:sky','天上　'+stats.skyTotal,realm==='sky')+'<small>已点亮 '+total+' / 24　·　云钓 '+stats.roofCasts+'　抄网 '+stats.netTotal+'</small></div>'+
 '<div class="starBook"><div class="guideTiles">'+tiles+'</div><aside><small>No. '+String(chosen.no).padStart(2,'0')+'　✦　'+chosen.rank+'</small>'+
 art(chosen,f)+'<h3>'+chosen.name+'</h3><small>'+copy+'</small><p>'+chosen.hint+'</p>'+
 (f?'<p>纪录鱼　·　'+pattern(f)+'　'+f.weight+' g</p>':'')+
 (reason?'<p class="starNeed">'+reason+'</p>'+(rules.bait==='hyakki'?'<button class="smallGold" data-loop="alley">去八番街</button>':''):button(op,where,true))+(f?button('card:'+f.id,'保存鱼获卡　↓'):'')+'</aside></div>'
}
export function confirmSale(owner,f){
 const html=heading('交给鱼市','close','星币结算')+
  '<div class="fishOffer">'+fishIcon(f)+'<h3>'+f.name+'　'+f.cm+' cm</h3><p>换得 '+price(f)+' 星币，保留图鉴与纪念卡。交出后不能再带回茶寮或在鱼灯下重逢。</p>'+
  button('bag','带它回去')+button('sell:'+f.id,'确认交给鱼市',true)+'</div><p class="fuError pondError" role="alert"></p>'
 owner.env.page('skyfish',html)
}
