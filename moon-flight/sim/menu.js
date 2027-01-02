// A recipe keeps its Japanese shop sign and shares existing local traveler IDs.
// The two reservations must survive a menu edit. Only the walk-ins depend on it.
import {random} from '../sim.js'
import {rambleStories} from '../social/ramble.js'

const dishes=[
 ['dango_sakura','夜樱蜜团子','夜桜みつ団子',35,['tml','fawn','anna'],'花香 软糯 蜜甜','想吃一串裹着樱花蜜的软团子。','花蜜正好留在最后一颗上。','淋上花蜜','盐渍樱花','霞樱汀 · 花蜜','#ffa1b4'],
 ['choco_mint','薄荷巧克力圣代','チョコミントパフェ',48,['ds','arch','cool_sushi'],'清凉 奶香 巧克力','一口清凉，嚼起来还有脆脆的巧克力。','第一口是薄荷，第二口才咬到巧克力！','挤上冰淇淋','薄荷尖','小吃摊 · 薄荷','#89e1c3'],
 ['seasalt_dango','海盐奶油团子','海塩クリーム団子',42,['kirishima-mio','lady_koi'],'咸甜 奶香 软糯','刚从海边回来，想吃咸甜软糯的点心。','唇边沾到的海盐，跟海风一个味道。','裹上奶油','一撮海盐','鸟居南汀 · 晒盐','#f8dfa1'],
 ['rain_hojicha','雨露焙茶拿铁','雨露ほうじ茶ラテ',52,['hiakari-inori','moongirl','cat_moth'],'温热 奶香 焙茶','手指还沾着雨，想捧一杯暖暖的焙茶，有奶泡的。','捧在手心里，雨声都变得软了。','注入焙茶','绵密奶泡','在「狐狸嫁女」雨中收一滴雨露','#dfa376'],
 ['gold_soda','金鱼果冻苏打','金魚ゼリーソーダ',55,['pixie','star_lan','berry_princess'],'清凉 气泡 果香','气泡往上冒，杯底有橘色的小鱼在游。','我把杯子转了一圈，小鱼也追了我一圈。','倒入苏打水','金鱼冻','萤鳞湾 · 琉璃糖','#ff9975'],
 ['chestnut','暖炉栗子红茶','囲炉裏の栗紅茶',50,['cool_ramen','stitch_witch','lantern_cap'],'温热 蜜甜 栗香','赶了一路，想在炉边喝杯带栗香的红茶。','趁热咬开栗子，里面还藏着一点蜜。','斟满红茶','糖渍甘栗','锦灯市 · 甘栗','#edb66e'],
 ['star_soda','星屑汽水','星屑ラムネ',65,['moongirl','pixie','shroom_fairy'],'清凉 气泡 星光','想喝会闪光的汽水，像有一小片星空在里面。','杯底这颗星，怎么跟天上的一模一样？','注入弹珠汽水','一勺星屑','钓到或抄到任意天鱼','#90cfff'],
 ['aurora','极光月见羹','オーロラ月見羹',95,['megan_fox','bao_samurai','cool_udon'],'星光 软糯 花香','一轮圆月盛在碗里，轻轻一晃，四周就有极光。','勺子穿过月亮，月亮又圆了。','舀入星露','白玉满月','遇见 SSR 鱼或在「极光之夜」收光','#c4acff']
]
export const recipes=dishes.map(([id,name,jp,price,likes,tags,ask,thanks,verb,finish,source,color])=>
 ({id,name,jp,price,likes,tags:tags.split(' '),ask,thanks,verb,finish,source,color}))
export const dishBy=Object.fromEntries(recipes.map(d=>[d.id,d]))
export const hasDish=id=>typeof id==='string'&&Object.hasOwn(dishBy,id)
export const validGuest=id=>typeof id==='string'&&(Object.hasOwn(rambleStories,id)||/^local:[a-z0-9-]{1,50}$/.test(id))
export function guestName(w,id){
 if(Object.hasOwn(rambleStories,id))return rambleStories[id].name
 const friend=w.items.find(i=>'local:'+i.id===id)
 return friend?.label||friend?.name||'旧日旅人'
}
export function availableMenu(w,sky){
 const fish=w.pond.angling?.fish||[],observed=w.purse.weather.seen
 return recipes.filter(({id})=>{
   if(id==='star_soda')return fish.some(f=>f.realm==='sky')
   if(id==='rain_hojicha')return sky==='fox_rain'||observed.includes('fox_rain')
   if(id==='aurora')return sky==='aurora'||observed.includes('aurora')||fish.some(f=>f.rank==='SSR')
   return true
 }).map(d=>d.id)
}
export function bookings(w,sky){
 const n=w.teahouse?.nights||0
 const options=availableMenu(w,sky)
 const pair=n?[options[(n*2+1)%options.length],options[(n*2+3)%options.length]]:['choco_mint','seasalt_dango']
 // A new recipe can rotate a regular onto the audience's written order.
 // Move just that regular to another available flavor.
 const [one,two]=pair.map(id=>id===w.teahouse?.fanDish?options.find(k=>!pair.includes(k)):id)
 const guest=(dish,k,skip)=>{
   const list=dishBy[dish].likes.filter(id=>id!==skip)
   return {id:list[(n+k)%list.length],dish}
 }
 const first=guest(one,0)
 return [first,guest(two,0,first.id)]
}
// The waiter only sees taste and a detail. The name is revealed on arrival.
const hints={ds:'小鲸也要一口。','kirishima-mio':'水手领上的盐花还没干。',lady_koi:'要赶回去数红鳞。',arch:'请留个能挂蓝帽子的位子。',star_lan:'散场后，我从舞殿来。',fawn:'会带一只折好的纸鹤。',pixie:'窗子留条缝就好，我飞进来。',anna:'等风车转满三圈就来。'}
export const slip=g=>dishBy[g.dish].ask+' '+(hints[g.id]||'落款写着「'+rambleStories[g.id].topic+'」。')

export function taste(want,dish){
 if(want===dish)return 'favorite'
 return dishBy[want].tags.some(t=>dishBy[dish].tags.includes(t))?'close':'surprise'
}
// A winning performance reserves one named preference for the next shift.
// Ask for a recipe the player can make, ideally different from the two slips.
const requests={
 fox_taiko:['赤狐太鼓','chestnut','seasalt_dango','dango_sakura'],
 sakura_fan:['夜樱扇舞','dango_sakura','aurora','rain_hojicha','gold_soda','choco_mint'],
 street_band:['乐师合奏','rain_hojicha','gold_soda','choco_mint','chestnut'],
 star_duet:['星纱双人舞','star_soda','gold_soda','choco_mint','dango_sakura']
}
export const hasShow=id=>typeof id==='string'&&Object.hasOwn(requests,id)
export const validRequest=(from,dish)=>hasShow(from)&&hasDish(dish)&&requests[from].includes(dish)
export function requestDish(w,from,sky){
 // Only permanent unlocks can be promised for a later night. During an
 // ongoing service its guests are fixed, so plan against the following one.
 const h=w.teahouse
 const next={...w,teahouse:{nights:h?.shift?.night??h?.nights}}
 const options=availableMenu(next,sky),taken=bookings(next,sky).map(g=>g.dish)
 return requests[from].slice(1).find(id=>options.includes(id)&&!taken.includes(id))
}
export function waiting(w,sky){
 const {fans,from,fanDish}=w.teahouse||{}
 if(!fans||!hasShow(from))return null
 return {show:requests[from][0],dish:fanDish||requestDish(w,from,sky)}
}
export function orders(w,menu,sky,regular,fans,seed=0){
 const n=w.teahouse?.nights||0,rng=random(seed+n*7919)
 const shuffle=list=>{
   for(let i=list.length-1;i>0;i--){
     const j=Math.floor(rng()*(i+1)),a=list[i];list[i]=list[j];list[j]=a
   }
   return list
 }
 const guests=bookings(w,sky),taken=new Set(guests.map(g=>g.id))
 const locals=w.items.filter(i=>['guest','keeper'].includes(i.role)).map(i=>'local:'+i.id)
 const pool=shuffle(Object.keys(rambleStories))
 const likes=id=>recipes.filter(d=>d.likes.includes(id))
 const canServe=id=>likes(id).some(q=>menu.includes(q.id))
 const add=(list,id,dish,fan=false)=>{
   if(taken.has(id)||!validGuest(id))return
   const choices=shuffle(likes(id))
   const favorite=choices.find(q=>menu.includes(q.id))||choices[0]
   list.push({id,dish:dish||favorite?.id||menu[Math.floor(rng()*3)],...(fan?{fan:true}:{})})
   taken.add(id)
 }
 const extra=[],reserved=waiting(w,sky)
 if(reserved){
   const id=pool.find(k=>!taken.has(k)&&dishBy[reserved.dish].likes.includes(k))
   add(extra,id,reserved.dish,true)
 }
 // Local models always get a request we can meet. Reserve one later table
 // for an off-menu flavor which still has a close match.
 for(const id of [...(w.tea.party||[]),...shuffle(locals)]){
   if(guests.length===regular)break
   add(guests,id)
 }
 if(n&&guests.length<regular){
   const close=pool.find(id=>!taken.has(id)&&!canServe(id)&&likes(id).some(d=>
     menu.some(k=>taste(d.id,k)==='close')))
   if(close)add(guests,close,likes(close).find(d=>menu.some(k=>taste(d.id,k)==='close')).id)
 }
 for(const id of [...pool.filter(canServe),...pool]){
   if(guests.length<regular)add(guests,id)
   else if(extra.length<fans)add(extra,id,null,true)
   else break
 }
 return guests.concat(extra)
}
