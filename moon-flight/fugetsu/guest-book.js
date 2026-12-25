import {dayKey} from '../stalls/omikuji.js'
import {pos,nearby} from '../npc.js'
import {angle} from '../sim.js'
import {SNACKS,snackById} from '../stalls/snacks.js'
import {snackArt} from '../town/snack-art.js'
import {heading} from '../nightui.js'

const action=(key,label,primary=false)=>`<button class="${primary?'smallGold':'smallBtn'}" data-fu="${key}">${label}</button>`
const effects={
 ds_peeking:'25 星币 · '+snackById('seasalt_dango').name+'券 ×1',
 arch_sketch:'星轨扭蛋券 ×1',
 mio_tea:'专属合拍「碰杯」',
 tml_vase:'今天喂食时，樱花斑会吐双倍泡泡',
 star_chime:'40 星币 · 今夜的加演在海上舞殿'
}
const tips=[
 ['大肥鱼','鱼缸里养两尾金鱼，月光琉金更容易引她来数鱼。','data-pond="go:tank"','去鱼缸'],
 ['雾岛澪','在东墙挂一张海上鸟居的照片。','data-wall="jump"','去挂照片'],
 ['Arch-chan','在东墙挂花灯街或太阳雨时拍的照片。','data-wall="jump"','去挂照片'],
 ['TML','换到落樱季，给她摆一碟夜桜たい焼き。','data-wall="jump"','翻日历'],
 ['Star Lan','飞完任一条风铃道，带回金色音符。','data-wild="trail"','去穿铃'],
 ['小光狐','鱼缸养夜光星斑，再摆一碟甜点，去窗边悄悄拍它。','data-pond="go:tank"','去鱼缸']
]
export function guestLink(tea){
 if(!tea.open)return ''
 const a=tea.decor.attractor,guest=a.current
 const next=guest?guest.name+' · 正在茶室':'摆上甘味，挂张照片，等朋友来坐坐。'
 return `<button type="button" class="fuBook" data-fu="hostBook"><b>茶室来客</b><span>${next}</span><small>摆茶点　›</small></button>`
}
export function guestBook(tea,note=''){
 if(!tea.open)return tea.home()
 const {purse:p}=tea.world.data,a=tea.decor.attractor
 const live=a.current,dish=p.parlor.dish,today=dayKey()
 const dishes=SNACKS.filter(s=>p.food.orders[s.id]).map(s=>
   `<button type="button" aria-pressed="${s.id===dish}" data-fu="setDish/${s.id===dish?'':s.id}">${snackArt(s.id)}<span>${s.name}</span><small>${s.id===dish?'已摆好 · 撤下':'摆上'}</small></button>`).join('')
 const prompt=a.actor&&a.ready?action('teaVisit','去打招呼',true):a.id==='light_fox'?
  '<button class="smallGold" data-wild="visit:rare_guest_nap">去取景</button>':action('jump','去茶室',true)
 const ledger=['ds_peeking','mio_tea','arch_sketch','tml_vase','star_chime','light_fox']
 tea.dismiss()
 tea.env.page('hosting',heading('風月間 · 茶室来客','close','摆茶点，等朋友')+`<section class="teaGuests">
  <div class="guestNow"><div><h3>${live?live.name+' 来了':'今天招待谁呢？'}</h3>
   <p>每次进屋最多遇到一位。聊过天，每位一天送一次回礼。小光狐喜欢安静。</p></div>${prompt}</div>
  <h3>待客茶点</h3><p>买过的甘味，店主可以另备一碟放在东墙架上。手里和礼袋里的点心都留给你。</p>
  <div class="guestDishes">${dishes}<button type="button" data-snack="go:sakura_taiyaki">去甘味屋台 ›</button></div>
  <p class="teaTip" role="status">${note||(dish?'架上摆着 '+snackById(dish).name+'。':'也可以在茶席玩甜点游戏，保留上次装盘。')}</p>
  <details ${live?'':'open'}><summary>六位来客喜欢什么？</summary>${tips.map(([name,how,link,label],i)=>`<div class="guestRule"><b>${name}</b><p>${how}${p.parlor.days[ledger[i]]===today?'　· 今日已聊':''}</p><button class="smallBtn" ${link}>${label}</button></div>`).join('')}</details>
 </section><p class="fuError" role="status"></p>`)
}
export async function changeDish(tea,id){
 if(!tea.open)return
 const before=tea.world.data.purse.parlor.dish
 if(id===before)return
 const saved=await tea.commit({type:'host',op:'dish',before,id})
 if(document.getElementById('nightPage').dataset.tab!=='hosting'||!document.getElementById('nightPage').open)return
 return guestBook(tea,saved?id?'摆好了。出门再回来，看看谁闻着香气来了。':'收起了这碟甘味。':'茶点已经变动，请重新选择。')
}
export function observeRoom(tea){
 const {attractor:a}=tea.decor
 if(tea.editing||!tea.open){if(a.entered)a.clear();return}
 const {wall}=tea.env.sky
 if(!wall.ready)return
 const {market}=tea.out
 a.observe(tea.w,{open:true,wall:wall.entries,fox:market.hasGuest,sakura:market.data.parlor.dish==='sakura_taiyaki'})
 if(tea.speaker?.rareGuest&&tea.speaker!==a.actor)tea.dismiss()
}
export function invited(tea){
 const a=tea.decor.attractor
 return a.ready&&a.actor&&nearby(tea.w,a.actor,2.6)?a.actor:null
}
export function sayHello(tea,answered=false,received=false){
 const a=tea.decor.attractor,i=invited(tea),profile=a.current
 if(!i||i!==a.actor)return tea.env.say('这位客人已经出门了。')
 const {id,line,reply,button,pose}=profile
 tea.w.facing=angle(tea.w.p,pos(i))
 const met=tea.world.data.purse.parlor.days[id]===dayKey()
 const photo=action('teaPhoto','合拍 · '+pose,answered)
 const gift=received?'收到回礼 · '+effects[id]:met?'今日已聊 · '+(id==='tml_vase'?effects[id]:'可以继续合拍'):''
 const options=answered?photo+(id==='ds_peeking'?'<button class="smallBtn" data-snack="go:seasalt_dango">去换团子</button>':id==='arch_sketch'?'<button class="smallBtn" data-lot="go:capsule">去扭蛋</button>':id==='star_chime'?'<button class="smallBtn" data-wild="visit:stage_firework_fox">去舞殿</button>':''):
   action('answerGuest/'+id,button,true)+photo
 tea.speak(answered?reply:line,(gift?' <small class="guestGift">'+gift+'</small>':'')+options+action('hostBook','待客手记'),answered?'return':'hello',i)
}
export async function answerGuest(tea,id){
 const actor=invited(tea)
 if(!actor||actor!==tea.speaker||actor.rareGuest!==id)return
 const day=dayKey()
 const paid=tea.world.data.purse.parlor.days[id]!==day&&await tea.commit({type:'host',op:'chat',id,day})
 if(paid)tea.env.sound.play('pin')
 if(actor!==invited(tea)||actor!==tea.speaker)return
 sayHello(tea,true,paid)
}
