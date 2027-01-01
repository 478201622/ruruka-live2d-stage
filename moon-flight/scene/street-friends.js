// A traveller remembers only a conversation or a show the player actually
// joined. Visiting the programme, crossing the street or taking a photo is free.
import {latestRelease as pondFriend} from '../fishing/records.js'
import {missingVeil} from '../stalls/omikuji.js'
import {nearby} from '../npc.js'
import {guestStories} from '../invitation.js'
import {dist,flat} from '../sim.js'
import {btn} from '../scene-editor.js'
import {sharedLens} from '../town/snack-counter.js'
import {corners,maskId,duetReady,streetMarks} from './town-npcs.js'

const lines={
 moongirl:{verb:'拨星盘',
   ask:'你见过掉进书里的星星吗？替我拨一下「袖珍银河」，留意最慢的那颗。',
   watch:'这颗转得慢，正好夹在我们读到的地方。',
   after:'看，星光落在书页上了。下次你回来，翻到这一页就能认出今晚的月亮。',
   again:'那张星光书签还在。再拨一次星盘，陪我读下一页吧。'},
 lantern_cap:{verb:'放灯',
   ask:'我每晚数这里的灯，总差一盏。你去「游灯百盏」放一次灯，帮我数最后那盏。',
   watch:'原来第一百盏在我手里！',
   after:'每回都忘了把自己手里的算进去。咱们给它系根带子，下次就认得了。',
   again:'这次我先数手里这盏。剩下九十九盏，交给你点亮啦。'},
 lady_koi:{verb:'唤鱼群',
   ask:'鱼群每次游过镜水间，都有一尾悄悄折回来。到「红鲤漫游」唤一声，看看它找谁。',
   watch:'这尾红的，果然是来找你的。',
   after:'你一回头，它就拐了个弯。它送的这枚红鳞，我替你挂在池边了。',
   again:'它还记得你走过来的声音呢。再唤一次鱼群吧。'},
 bao_samurai:{verb:'折纸鹤',
   ask:'中门今晚只放有翅膀的客人通行。去「千羽祈风」折只纸鹤，我来给它验印。',
   watch:'放行！这一趟，连你的愿望也带上。',
   after:'纸鹤没有口袋，我把通行印盖在翅尖上了。见到那枚金印，就知道它送到啦。',
   again:'翅尖那枚印我还认得。这回想让纸鹤送什么？'},
 cool_ramen:{verb:'转风车',
   ask:'汤刚出锅，烫得客人直扇袖子。帮我到「听风小摊」转转风车，借一点晚风。',
   watch:'好风！偏偏把葱花吹到我头上。',
   after:'客人刚才说，这回闻着格外香。多亏你把风带来了。',
   again:'北街又飘起热汤味啦。要不要再借我一碗风？'},
 cool_udon:{verb:'放纸鸢',
   ask:'大家都说鱼不会飞。替我从「风筝埠」放一只纸鸢，咱们把它送过屋脊。',
   watch:'过屋脊了！这条鱼可真会游。',
   after:'我把风筝线的尾端打成了结。等你再来，咱们就沿着这根线把它放得更高。',
   again:'线还绕在那枚小结上。来，看看今天的风能把它送到哪儿。'},
 cool_sushi:{verb:'抽花糖',
   ask:'海边的人总说甜食配不得海苔。帮我在「彩云糖摊」抽颗花糖，我们试一卷。',
   watch:'咦，糖纸展开，像一小片海！',
   after:'这卷我取名叫「晚霞」。一半是你抽的糖色，一半是锦灯市的海风。',
   again:'我连糖纸都留着。这次抽到的颜色，换你取名字吧。'},
 berry_princess:{verb:'抽花糖',
   ask:'听说「桃色糖坊」有一颗糖，掰开后会变成两朵花。你来抽一颗好吗？',
   watch:'这朵给你，另一朵归我。',
   after:'你的那朵落在镜头前，我的这朵还在手里。合个影就又是一整颗了！',
   again:'你看，糖花还没有化。今天也来分一颗吧。'},
 stitch_witch:{verb:'看魔术',
   ask:'魔术帽上有个小破洞，昨晚漏掉了半轮月亮。去看「帽子里的月亮」，我来补最后一针。',
   watch:'接住了，这一针正好缝上月牙。',
   after:'我故意留了一点针脚。再抬头看，那里透出的光就是星星。',
   again:'那道针脚还亮着呢。想再看月亮从帽檐里冒出来吗？'},
 shroom_fairy:{verb:'招招手',
   ask:'竹丛边的小猫一听脚步就装睡。隔着两步向「翠竹懒猫」招招手，别出声。',
   watch:'嘘！它悄悄回了一个爪印。',
   after:'它只给熟人留爪印。一起拍张合照吧，我把这只小爪子举给你看。',
   again:'从你上次来过，它就总往这头看。再跟它打个招呼吧。'},
 cat_moth:{verb:'转发条',
   ask:'听说八音匣停下以后，风铃会接着响。替我去宵音阁转转发条，我来接最后一拍。',
   watch:'听见了吗？最后一拍落在了翅膀上。',
   after:'你上紧发条，我顺着节拍扇了两下翅膀。连屋檐下的铃铛都跟着轻轻晃了。',
   again:'咱们上次合过一曲。今天也让我用翅膀给你打拍子吧。'},
 anna:{
   ask:'你看，伞骨间夹着一小片金纸。替我转转这把伞，看风会把它送去哪儿？',
   watch:'伞沿一转，金纸正好落在我手心！',
   after:'接住了！这片纸正好能折成一枚小小的风车叶。下次吹风时，来看看它吧。',
   again:'我还记得那片金纸打着旋落下来的样子。要不要再转一次伞？',
   wheel:'你看，这阵风还认得我们。咱们一起折的风车，到了伞下转得更快了。'},
 fawn:{
   ask:'廊桥这头风很轻。从「金羽过桥」放一只纸鹤，我在南边等它。',
   watch:'纸鹤往南飞了！我在廊桥这头。',
   after:'刚才那只飞得比灯还高呢。它擦过桥边的时候，我听见纸翅膀轻轻响了一声。',
   again:'还记得我们放的那只纸鹤吗？今天风往这边吹，我替你看着它。'},
 pixie:{
   ask:'想看樱花和雪一起落下吗？拨动台阶边的「樱雪相逢」，我接一朵给你看。',
   watch:'看，你肩上也落了一片！',
   after:'你先别动。你肩上的那一片，和我手心里的正好凑成一对。一起拍张照吧！',
   again:'上次落在你肩上的花瓣，我还记得呢。今天换你来接一片好吗？'},
 megan_fox:{
   ask:'开幕时，纸窗里有一只小狐狸。想让它找到同伴吗？去射靶摊，打中上排蓝狐面两次，再戴着「狐面・蒼」回来。',
   watch:'戴上「狐面・蒼」，看看谁会从纸窗后面跳出来。',
   owned:'你把「狐面・蒼」带来了！戴好再去开幕，我就能照着你的影子演一遍。',
   ready:'这下可分不清谁是狐狸了。去纸窗前按 V 开幕，再试试挥手、指路，或者给我加油。',
   together:'你一挥手，我的尾巴也跟着动了！戴着面具，在我身边从「动作」选挥手、指路或加油，我跟着你演。',
   back:'面具收起来了，我也认得你。那晚一扇纸窗里挤了两只狐狸，连尾巴都摆成了一拍。'}
}

export function streetLine(w,key,seen){
 const story=lines[key]
 if(key==='megan_fox'){
   if(duetReady(w,key))return w.street.duet?story.together:story.ready
   if(w.street.duet)return story.back
   return w.purse.owned.includes(maskId)?story.owned:story.ask
 }
 const played=w.street.shows.includes(key)
 if(key==='lady_koi'){
   const guest=pondFriend(w.pond)
   if(guest){
     if(!played)return '你放归的「'+guest.name+'」游到这里了。去「红鲤漫游」唤一声，看它认不认得你？'
     return '看，最先跃起来的那尾「'+guest.name+'」，就是你放归的老朋友。池边的结带也染上了它的颜色。'
   }
   if(played)return w.pond.bag?'鱼袋里还有一尾呢。去河边放生，回来再唤一声，它会游到我这里来。':
     '你一回头，它就拐了个弯。去蛍鱗庵捞一尾，放回河里，再来看看谁会先跃出水面。'
 }
 if(!played)return story.ask
 if(key==='anna'&&w.invitation.memories.anna?.wheel)return story.wheel
 if(key==='cool_sushi'){
   const left=missingVeil(w.purse)
   if(!left)return '你的暗纱星纹眼饰也有细细的星点。和这张糖纸放在一起，像两片海。'
   return (seen?'糖纸上的星光还在。':'这一卷就叫「晚霞」吧。')+(w.purse.capsule?'带上扭蛋券，':'去星軌ガチャ，')+'至多再抽 '+left+' 次就能拿到暗纱星纹眼饰。'
 }
 if(key==='berry_princess'&&w.purse.food.orders.sakura_taiyaki)
   return '你也尝过月見亭的夜桜たい焼き呀。那片樱花和这朵糖花，哪一朵更甜？'
 if(key==='moongirl'&&seen&&w.purse.weather.seen.includes('aurora'))
   return '你也看过极光了？下次飞到舞殿上空，等天边的鲸影游进星星里，再按 P 取景。'
 if(key==='bao_samurai'&&seen)return '上次那只纸鹤从牌楼边飞过去了。想试试追风吗？去「互动游戏」里找「风卷蓝帽」吧。'
 return seen?story.again:story.after
}
// These links use the same travel handlers as the market. No ticket, coin
// or fish is consumed until the player chooses an action at the destination.
export function streetDetour(world,key){
 const {street,purse,pond}=world
 if(!street.met.includes(key)||!street.shows.includes(key))return ''
 const link=(type,id,title)=>'<button class="smallBtn" data-'+type+'="go:'+id+'">'+title+'</button>'
 if(key==='lady_koi')return pond.bag?link('pond','bank','去放生处'):link('pond','stall','去捞金鱼')
 if(key==='cool_sushi')return link('lot','capsule',purse.capsule?'去扭蛋 · 有券':'去扭蛋')
 if(key==='berry_princess'||key==='cool_ramen')return link('lot','snack',purse.snack?'去月見亭 · 有券':'去月見亭')
 if(key==='lantern_cap')return link('lot','fortune','去御神签')
 return ''
}
export function streetHint(w,spot){
 const c=corners.find(s=>s.spot===spot)
 if(!c||w.invitation.current?.key===c.key)return ''
 if(duetReady(w,c.key))return w.street.duet?'双狐影戏 · 挥手、指路或加油':'戴着狐面开幕 · 双狐影戏'
 const met=w.street.met.includes(c.key),played=w.street.shows.includes(c.key)
 return c.name+' · '+(played?(met?'已留念':'去交谈'):(met?'共演系带':'一起参与'))
}
export function streetResult(memory,key){
 if(!memory.met.includes(key)||!memory.shows.includes(key))return ''
 return '已系结带 · '+streetMarks(memory).size+' / '+corners.length
}

// One gold engraving per place, shared by the route book and the dialogue.
const seals={
 moongirl:'<path d="M34 6A20 20 0 1 0 48 35Q27 41 21 23Q20 10 34 6ZM40 7l2 8 8 2-8 2-2 8-2-8-8-2 8-2ZM21 46l-7 5M37 45l4 6"/>',
 lantern_cap:'<path d="M15 12h26M19 8h18v4M18 13Q0 27 18 40h20Q56 27 38 13M22 14q-10 12 0 25m12-25q10 12 0 25M11 23h34m-34 7h34M18 43h20m-10 0v9m-4-6v4m8-4v4"/>',
 lady_koi:'<path d="M45 12Q13 5 13 34L5 44l10-3 7 9 1-14Q44 32 45 12ZM14 30Q32 25 38 13M26 15q0 12 12 13M23 24l-8-8M6 34H2m30 8h16m-12 4h6M36 18h1"/>',
 bao_samurai:'<path d="M9 12h38L44 33Q38 45 28 50Q18 45 12 33ZM17 27l9 3 7-10-1 11 10-4-13 11ZM12 7h32M18 14v5m20-5v5"/>',
 cool_ramen:'<path d="M6 28q3 17 22 17t22-17ZM16 47h24M12 22q-5-4 0-9t0-8m9 17q-5-4 0-9t0-8M27 25l21-15M32 25L51 14M11 34h34M17 34l5 5 6-5 6 5 5-5"/>',
 cool_udon:'<path d="M27 4 8 18l17 20L45 18ZM8 18h37M27 4l-2 34q15 8 5 12t-16-4M20 38l4 4-6 2ZM32 41l6-2-1 5Z"/>',
 cool_sushi:'<path d="M9 19Q10 6 28 6t19 13Q46 32 28 32T9 19ZM9 19v17q0 13 19 13t19-13V19M17 19q0-7 11-7t11 7q-1 7-11 7t-11-7ZM21 14l13 9M21 35v9m4-8v9"/>',
 berry_princess:'<path d="M11 19q-2 13 14 28 4 4 8-1 15-15 12-27Q41 7 28 16 16 7 11 19ZM27 16 17 6l10 4 8-6-2 8 9-1-13 8ZM18 22v2m8-1v2m10-3v2M22 30v2m9-2v2m-4 5v2"/>',
 stitch_witch:'<path d="M6 21q22 12 44 0Q28 14 6 21ZM16 19Q23 12 38 4L39 19M25 30 12 50l16-14M35 27q-6 20 3 21t3-9Q32 34 26 44M11 9v7M8 12h6M47 30v7m-3-4h6"/>',
 shroom_fairy:'<path d="M5 30Q6 6 28 6t23 24Q30 38 5 30ZM22 34q3 6-3 13Q28 52 37 47q-6-7-3-13M16 21a3 3 0 1 1 6 0 3 3 0 1 1-6 0M31 15a4 4 0 1 1 8 0 4 4 0 1 1-8 0M35 26h2"/>',
 cat_moth:'<path d="M27 30Q6 27 4 11q17-1 23 14M29 30q21-3 23-19-17-1-23 14M27 30Q6 28 10 45q14 5 17-15ZM29 30q21-2 17 15-14 5-17-15ZM28 35V13l8-4v6l-8 4M19 24l5 3m13-3-5 3M23 38l-5 3m15-3 5 3"/>',
 megan_fox:'<path d="M6 5Q20 9 23 15Q28 13 33 15Q36 9 50 5L47 23Q50 31 44 37L30 49Q28 51 26 49L12 37Q6 31 9 23ZM11 12l4 7 3-3M45 12l-4 7-3-3M15 25l8 6q-7 3-8-6ZM41 25l-8 6q7 3 8-6ZM28 18l3 5-3 5-3-5ZM25 40h6l-3 3Z"/>',
 anna:'<path d="M5 26a23 19 0 0 1 46 0q-6-5-12 0-6-5-11 0-5-5-11 0-6-5-12 0ZM28 5v38q0 9-7 5M17 26Q16 15 28 7q12 8 11 19M8 19q20-10 40 0"/><path d="m38 35 4 3 5-2-3 5 3 4-6-1-3 4 1-6-4-3Z" fill="currentColor"/>',
 fawn:'<path d="M4 19 19 33 16 9 32 28 47 19 53 21 48 23 40 35 25 43 19 33 36 30 47 19M19 33 25 43 32 28M25 43 9 39 4 19M38 30 46 37 40 35M12 48q13-3 30 0" />',
 pixie:'<path d="M28 23C12 15 19 3 28 11 37 3 44 15 28 23Z" />'+[72,144,216,288].map(d=>'<path transform="rotate('+d+' 28 28)" d="M28 23C12 15 19 3 28 11 37 3 44 15 28 23Z"/>').join('')+'<circle cx="28" cy="28" r="3" fill="currentColor"/>'
}
export function seal(key){
 return '<svg aria-hidden="true" class="streetSeal" viewBox="0 0 56 56" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linejoin="round" stroke-linecap="round">'+seals[key]+'</svg>'
}
// Name the attraction on the travel button. The nearby V prompt shows the
// exact control after arrival, e.g. 看樱雪 leads to a snow globe labelled 落雪.
function showLink(world,key,played){
 if(key==='megan_fox'&&duetReady(world,key))return world.street.duet?'再演双狐':'去演双狐'
 if(key==='anna')return played?'再转一次':'去转伞'
 if(key==='fawn')return played?'再放纸鹤':'去放纸鹤'
 if(key==='pixie')return played?'再看樱雪':'去看樱雪'
 if(key==='megan_fox')return played?'再看影戏':'去看影戏'
 return (played?'再':'去')+lines[key].verb
}
export function streetBook(world,spots,group='all',at){
 const {street,invitation}=world
 const kept=c=>street.met.includes(c.key)&&street.shows.includes(c.key)
 const found=corners.filter(kept).length
 const groups={all:'全部',open:'待留念',kept:'已留念'}
 if(!Object.hasOwn(groups,group))group='all'
 const list=corners.filter(c=>group==='all'||kept(c)===(group==='kept'))
 if(at)list.sort((a,b)=>flat(a.at,at)-flat(b.at,at))
 const filters=Object.entries(groups).map(([id,label])=>
   '<button data-city="people/'+id+'" aria-pressed="'+(group===id)+'">'+label+'</button>').join('')
 const statusBar='<div class="streetRoute"><strong>街巷手记　'+found+' / '+corners.length+'</strong>'+
   '<div role="group" aria-label="筛选旅人">'+filters+'</div></div>'
 if(!list.length)return statusBar+'<p class="streetEmpty">'+(group==='open'?'十五条结带都系好了。再去看看老朋友吧。':
   '和旅人聊一回，再参加身边的演出。两件事做完，现场就会留下一条结带。')+'</p>'
 return statusBar+'<div class="streetBook">'+list.map(c=>{
   const {key,place,title,name}=c,s=spots.find(q=>q.id===c.spot)
   const met=street.met.includes(key),played=street.shows.includes(key),done=met&&played
   const waiting=invitation.current?.key===key?guestStories[invitation.current.site][0]:null
   const special=key==='megan_fox'&&(street.duet?'双狐联演 · 已留念':duetReady(world,key)?'狐面已戴 · 去开幕':played&&met?'戴「狐面・蒼」再开幕':'')
   const status=special||(waiting?'已赴约 · '+waiting:done?'已留念 · '+s.name:played?'已同游 · 去交谈':met?'已相识 · '+s.name:'初见 · '+s.name)
   const actions=waiting?'<button data-fu="stay/meet">去赴约</button>':
    '<button data-city="watch/'+key+'">'+showLink(world,key,played)+'</button><button data-city="meet/'+key+'">'+
      (played&&!met?'去交谈':done?'再会':'去见面')+'</button>'
   return '<article class="streetCard'+(done?' complete':'')+'"><div>'+seal(key)+
     (at?'<small>'+Math.round(flat(c.at,at))+' m</small>':'')+'</div><div><small>'+place+'　·　'+title+
     '</small><strong>'+name+'</strong><em>'+status+'</em><div'+(played&&!met?' class="meetNext"':'')+'>'+actions+'</div></div></article>'
 }).join('')+'</div>'
}

// Only an explicit choice to meet someone lands the player. The show button
// uses the normal V/tap route in both free flight and walking.
export class StreetFriends{
 constructor(tea){this.tea=tea}
 get cast(){return this.tea.decor.street}
 get current(){return this.tea.world.data}
 nearest(reach=2.48){
   const {w,editing,out}=this.tea
   if(editing||out.adventures?.active)return
   return this.cast.actors.find(i=>!i.companion&&nearby(w,i,reach))
 }
 portrait(frame){
   const {speaker,w,words}=this.tea
   if(!speaker?.street||speaker.companion||words.hidden||!frame?.walk||frame.seat||!nearby(w,speaker,2.7))return frame
   const cam=sharedLens(w,speaker)
   return {...frame,cam,walk:{...frame.walk,streetPortrait:speaker.street.key}}
 }
 async meet(key){
   const {tea}=this,{env,w}=tea
   const stop=this.cast.stops.find(s=>s.key===key)
   if(!stop||tea.editing||tea.out.adventures?.active)return
   if(tea.decor.companion.actor?.body3D===key){
     if(env.inAir())env.enterWalk()
     env.close()
     return tea.friends.companion.talk()
   }
   if(this.current.invitation.current?.key===key)return tea.friends.stay.travel(this.current.invitation.current.site,false)
   if(env.inAir())env.enterWalk()
   if(!w.city.line(stop.p,stop.front))return env.say('这段路暂时不通，请从另一侧靠近。')
   tea.dismiss();env.close();tea.out.hideTray()
   w.place(stop.p,stop.yaw+(stop.meetPan??-42))
   w.watchFrom=w.p.slice();w.range=3.35;w.pitch=stop.meetPan?12:7
   tea.out.show()
   const i=await this.cast.arrive(key)
   if(tea.editing||flat(w.p,stop.p)>1.2||env.inAir())return
   if(!i)return env.say(this.cast.warning||'会面处已有布景，移开后再来看看。')
   env.say(stop.name+' · 按 E 或点击旅人交谈')
 }
 async talk(i){
   const {tea}=this,{w,env}=tea
   if(!i?.street||this.cast.actor(i.body3D)!==i||tea.editing||tea.out.adventures.active)return
   if(i.companion)return tea.friends.companion.talk()
   const {key,place,title,p,yaw}=i.street
   if(this.current.invitation.current?.key===key)return
   if(!nearby(w,i,2.6))return tea.go({id:'npc.'+i.id,p,yaw:yaw-36,name:i.name,verb:'交谈'})
   const seen=this.current.street.met.includes(key)
   if(this.saving)await this.saving
   if(!seen&&!await tea.world.commit({type:'street',key,action:'talk'}))return
   if(!nearby(w,i,2.6)||this.cast.actor(key)!==i||env.inAir()||document.getElementById('nightPage').open)return
   const played=this.current.street.shows.includes(key)
   const recent=this.reply?.key===key&&this.reply.until>env.sky.town.street.time
   const text=streetLine(this.current,key,seen&&!recent)
   const visit='<button class="'+(played?'smallBtn':'smallGold')+'" data-city="watch/'+key+'">'+showLink(this.current,key,played)+'</button>'
   const mask=key==='megan_fox'&&!duetReady(this.current,key)
   const extra=!mask?'':this.current.purse.owned.includes(maskId)?btn('streetMask','戴上狐面','smallGold'):
     '<button class="smallBtn" data-range="go">去射靶</button>'
   const choices=extra+(played?btn('streetPhoto','一起合影',mask?'smallBtn':'smallGold'):'')+visit+tea.friends.companion.invite(i)+streetDetour(this.current,key)+btn('quiet','回头见')
   tea.speak(text,choices,seen?'return':'hello',i)
   const head=tea.words.querySelector('.npcHead')
   const result=streetResult(this.current.street,key)
   head.querySelector('small').textContent=result?title+'　'+result:place+' · '+title
   head.querySelector('.npcFace').outerHTML=seal(key)
   this.reply=null
   if(tea.world.warning)env.say(tea.world.warning)
 }
 async wear(){
   const {tea}=this,i=tea.speaker
   if(i?.street?.key!=='megan_fox'||!nearby(tea.w,i,2.6)||tea.editing)return
   if(await tea.commit({type:'purse',op:'wear',slot:'head',id:maskId})){
     await this.talk(i)
     tea.env.say('已戴上「狐面・蒼」 · 到纸窗前开幕')
   }
 }
 mirror(id){
   const {tea}=this,key='megan_fox',i=this.cast.actor(key)
   if(!i||!this.current.street.duet||!duetReady(this.current,key)||tea.editing||tea.out.adventures?.active)return
   if(['wave','rally','point'].includes(id)&&dist(tea.w.p,[i.x,i.y,i.z])<5.4)this.cast.react(key,id)
 }
 respond(spot){
   const {tea}=this,{env}=tea,s=env.sky.town.street
   const c=corners.find(q=>q.spot===spot.id)
   if(!c||tea.editing||tea.out.adventures?.active||this.current.invitation.current?.key===c.key)return
   const duo=duetReady(this.current,c.key)
   if(!this.cast.react(c.key,duo?'wave':'show'))return
   // Only the actual, manually opened performance can inherit a partner.
   // Rehearsals and the next unmasked performance have their own visit.
   const visit=s.visits.get(spot)
   if(visit)visit.partner=duo?maskId:c.key
   if(duo&&!env.inAir())tea.w.gesture('wave')
   const reply=this.reply={key:c.key,until:s.time+12}
   const perform=async()=>{
     const i=await this.cast.arrive(c.key)
     if(!i||this.current.invitation.current?.key===c.key||this.reply!==reply)return
     const first=!this.current.street.shows.includes(c.key)
     const fresh=first||duo&&!this.current.street.duet
     if(fresh&&!await tea.world.commit({type:'street',key:c.key,action:'show',spot:c.spot})){
       if(!this.current.street.shows.includes(c.key)||duo&&!this.current.street.duet)env.say('保存中，请稍后再参与一次。')
       return
     }
     if(this.cast.actor(c.key)!==i||this.reply!==reply)return
     const title=c.key==='megan_fox'&&!duo?spot.name:c.title
     const watch=duo?(env.inAir()?'认出你啦！落地再一起挥手吧。':'我跟上啦！再试试「动作」里的指路、加油。'):
       c.key==='anna'&&i.carries?'这阵风还认得我们，风车也跟着转起来了！':lines[c.key].watch
     const result=first&&streetResult(this.current.street,c.key)
     const tag=result||(fresh?'新回忆 · '+title:'')
     const returning=c.key==='lady_koi'&&pondFriend(this.current.pond)
     const line=returning?'是你放归的「'+returning.name+'」！它又认出你了。':watch
     env.say((tag?tag+'　':'')+c.name+'「'+line+'」',4100)
   }
   this.saving=perform().catch(e=>tea.error(e.message))
 }
 follow(){
   const {env}=this.tea,town=env.sky.town
   if(!this.reply||this.reply.until<town.street.time)return
   const i=this.cast.actor(this.reply.key)
   if(i&&dist(env.inAir()?env.pilot.p:this.tea.w.p,[i.x,i.y,i.z])<13)return i
 }
}
