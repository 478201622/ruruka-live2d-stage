// The world already owns the encounters, the tea invitation and the journey.
// The bag is a view of those records. Playing a keepsake never stamps a visit.
import {nightNote,nightProgress} from './town/night-note.js'
import {stories} from './residents.js'
import {plate} from './tarot-art.js'
import {heading} from './nightui.js'
import {btn} from './scene-editor.js'
import {showAt} from './fair/performances.js'
import {route,look} from './fair/pass.js'
import {meal} from './fair/tray.js'
import {fishBag,gameTile} from './town/pond-view.js'
import {collectionPage,marketTiles} from './town/lot-view.js'
import {rangeBag,rangeTile} from './town/range-view.js'
import {songs} from './fair/songbook.js'
import {items as street,available,saveKey,loadStory,readSlots,storeSlots} from './splash-stages.js'
import {playful} from './spray-tools.js'
import {kits} from './water3d-guns.js'
import {items as garden,readGardenTool,storeGardenTool} from './water3d-items.js'

const icons={
 glow:'M6 5h12M12 2v3m0 14v3M6 19h12M9 5C2 7 2 17 9 19M15 5c7 2 7 12 0 14M12 5c-4 4-4 10 0 14 4-4 4-10 0-14Z',
 gate:'M19 15A9 9 0 0 1 9 4a9 9 0 1 0 10 11Zm-3-11v6m-3-3h6',
 fireworks:'M12 2v5m0 10v5M2 12h5m10 0h5M5 5l4 4m6 6 4 4M5 19l4-4m6-6 4-4M11 12l1-1 1 1-1 1Z',
 parasol:'M2 12a10 9 0 0 1 20 0ZM12 2v17a2 2 0 0 1-4 0M12 3q-4 3-4 9m4-9q4 3 4 9',
 wish:'M8 7h8l2 4v10H6V11ZM12 11V4a2 2 0 1 0-4 0m2 11h4m-4 3h2',
 chime:'M3 16h18c-6-2-1-12-9-12S9 14 3 16ZM12 2v2m-3 15q3 5 6 0',
 sakura:'M12 8C7 0 2 6 7 11c-8 2-4 9 2 5 0 8 8 6 6 0 6 4 10-3 2-5 5-5 0-11-5-3Zm-1 4h2',
 river:'M3 11q5-8 12 1 5 0 6-5-5 0-3 5Q10 23 3 14Zm4 1h.1M9 7Q7 4 5 5m4 2q2-4 4-3',
 bag:'M5 8h14l2 13H3ZM8 9V6a4 4 0 1 1 8 0v3M8 14h8',
 games:'M5 6h14q2 0 3 10 0 5-6-1H8q-6 6-6 1Q3 6 5 6Zm2 3v4m-2-2h4m6 1h.5m2-2h.5',
 pals:'M8 13a5 5 0 1 0 0-10 5 5 0 1 0 0 10ZM1 21a7 7 0 0 1 14 0M16 4a4 4 0 0 1 0 8m1 3q5 1 5 6'
}
export const sign=k=>'<svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+icons[k]+'"/></svg>'

const tokens={
 glow:['引路灯','双子灯'],gate:['上弦月','满月'],fireworks:['银蓝星雨','玫瑰金焰火'],parasol:['七星伞','朝霞伞'],
 wish:['星签','回信铃'],chime:['出港曲','归航曲'],sakura:['夜樱花雨','小雏菊'],river:['小鲸灯','海盐与奶霜']
}
const nextHint={
 glow:'到表参道，点灯后接下归灯',river:'请月读川床的小鲸带路',chime:'去太鼓桥听铃，按顺序回应',
 sakura:'去霞樱汀摇落夜樱',north:'把樱枝交给北门店主',tea:'去茶席安放归灯',finish:'到表参道把信交还给旅伴',done:'已送达，可在游记里重游'
}
export const owned=(records,id,n)=>!!(Object.hasOwn(stories,id)&&(n===0||n===1)&&(records[id]?.seen&(1<<n)))
export function souvenirs(records){
 return Object.keys(tokens).flatMap(id=>tokens[id].map((name,n)=>({id,n,name,got:owned(records,id,n),action:stories[id].choices[n][0]})))
}
export function token(tea,id,n){
 if(!owned(tea.friends.memories,id,n))return
 const site=tea.w.list.find(s=>s.id===id)
 const [,,,gesture,sound]=stories[id].choices[n]
 return {spot:{...site,gesture},sound,choice:n,name:tokens[id][n]}
}
export function playToken(tea,{spot,sound,choice,name}){
 const {w,out,env}=tea
 tea.dismiss();env.close();out.hideTray()
 if(env.inAir?.())env.useAir({spot,choice,name})
 else{
   w.interact(spot,choice)
   w.event.choice=choice;w.event.noteIndex=0
   out.notice=0;out.seal.hidden=true
   env.say('使用了「'+name+'」　·　可重复使用',2200)
 }
 env.sound.play(sound,spot.id==='chime'&&choice===1?2:choice)
}
export function choiceLabel(id,n,label,found){
 return '<span>'+label+'</span><small>'+(found?'已收下':'可获得')+' · '+tokens[id][n]+'</small>'
}
export function receipt(tea,id,n){
 const item=token(tea,id,n)
 if(!item)return
 const note=document.createElement('div')
 note.className='giftNotice';note.setAttribute('role','status')
 note.innerHTML=sign(id)+'<span>获得「'+item.name+'」'+(tea.world.warning?' · 仅本页':' · 已放入物品栏')+'</span>'+btn('bag','打开物品栏')
 tea.words.querySelector('.fuRow').before(note)
}
const line=(id,title,info,buttons)=>'<div class="questRow"><i>'+sign(id)+'</i><div><strong>'+title+'</strong><small>'+info+'</small></div>'+buttons+'</div>'
function errands(tea){
 const next=tea.homeward.next,atShop=tea.here&&!tea.env.inAir?.()
 const flower=tea.open?['已插在店主窗边','findHost','去茶席']:tea.hasFlower?['带给茶室北门的店主，开门后可以养鱼、陈列金铃熊、入席品茶',atShop?'gift':'sendBranch',atShop?'送给店主':'去送花']:
    tea.available?['挑一枝交给风月间店主','take','收下樱枝']:['去霞樱汀摇落夜樱，把花枝送到茶室北门，开启鱼缸与茶席','find/sakura','去领取']
 const reply=next==='finish'||next==='done'
 const stay=tea.friends.stay.record,wind=stay.current&&stay.memories[stay.current.key]?.wheel
 return '<div class="quests">'+line('sakura','夜樱枝',flower[0],btn(flower[1],flower[2]))+
   line(reply?'wish':'glow',reply?'店主的回信':'归灯',nextHint[next],btn(next==='done'?'trip':'trip/jump',next==='done'?'看游记':next==='glow'?'去接灯':'去交接'))+
   (wind?line('parasol','小风车','由同行旅人保管，见面后可拨动',btn('stay/meet','去赴约')):'')+'</div>'
}
function collection(tea){
 const list=souvenirs(tea.friends.memories)
 const found=list.filter(it=>it.got)
 const siteNames=Object.fromEntries(tea.w.list.map(s=>[s.id,s.name]))
 const tile=({id,n,name,got,action})=>{
   const call=got?'use/'+id+n:'find/'+id
   const hint=got?'使用':'去获取'
   return '<button class="tokenTile'+(got?' owned':'')+'" data-fu="'+call+'" title="'+action+'">'+sign(id)+
     '<span><strong>'+name+'</strong><small>'+siteNames[id]+' · '+action+'</small></span><em>'+hint+'</em></button>'
 }
 return errands(tea)+'<div class="bagTitle"><b>旅伴信物</b><span>'+found.length+' / 16</span></div>'+
 '<p class="bagHint">'+(found.length?'点「使用」重现相遇时的灯火与声音，再按 P 合影。信物可以反复使用。':'选「去获取」直达旅伴，交谈时选卡片上写的动作。')+'</p>'+
 '<div class="tokenGrid">'+found.map(tile).join('')+list.filter(it=>!it.got).map(tile).join('')+'</div>'
}
const gameLink=(mode,title,via)=>'<a class="smallBtn" href="'+route(mode,look(),via)+'">'+title+'</a>'
function freeKits(tea){
 const water=tea.env.sky.water
 if(!water||!tea.env.sky.town.active)return ''
 const tiles=kits.map((k,i)=>{
   const on=water.active&&i===water.kit
   return '<button class="gearItem" data-city="kit/'+i+'" aria-pressed="'+on+'"><b>'+k.name+'</b><small>'+(on?'收起':'拿出')+'</small><span>'+k.bonus+' · '+k.range+' 米</span></button>'
 }).join('')
 const tools=garden.map(it=>'<button class="gearItem" data-city="tool/'+it.id+'" aria-pressed="'+(it.id===water.gear.tool.id)+'"><b>'+it.name+
   '</b><small>'+(it.id===water.gear.tool.id?'已选':'带上')+'</small><span>'+playful[it.id]+'</span></button>').join('')
 return '<section class="bagSpray"><div class="bagTitle"><b>随身水枪 · 漫步和自由飞行</b></div>'+
   '<p class="bagHint">点一款带在手上，按住右键或 K 喷水。Z 换枪，U 收起。水量不限，独立于水战进度。</p><div class="gearGrid">'+tiles+'</div>'+
   '<div class="bagTitle"><b>自由模式配件 · 按 O 使用</b></div><p class="bagHint">选一件随枪带走，水战关卡的装备另选。</p><div class="gearGrid">'+tools+'</div></section>'
}
function equipment(){
 const tile=(item,game,index)=>'<button class="gearItem" data-loadout="'+game+'" data-gear="'+item.id+'" data-index="'+index+'">'+
   '<b>'+item.name+'</b><small></small><span>'+(item.help||item.hint)+'</span></button>'
 const group=(title,mode,via,tip,items)=>'<section class="gearGroup"><div class="bagTitle"><b>'+title+'</b>'+gameLink(mode,'带上去玩',via)+'</div>'+
   '<p class="bagHint">'+tip+'</p><p class="gearState" role="status"></p><div class="gearGrid">'+items.map((it,i)=>tile(it,mode,i)).join('')+'</div></section>'
 return group('花灯街水战','splash','wish','点卡片装入 Q、F 两格，再点卸下。开战按对应键或点道具。每局单独计次。',street)+
   group('霞樱汀水战','water3d','sakura','任选一件，再点卸下。走近伙伴按 F 邀请，开战按 E 或点道具。冷却后可再用。',garden)
}
function bindEquipment(root){
 let raw
 try{raw=localStorage.getItem(saveKey)}catch{}
 const profile=loadStory(raw),unlocked=available(profile)
 for(const group of root.querySelectorAll('.gearGroup')){
   const nodes=group.querySelectorAll('[data-gear]'),two=nodes[0].dataset.loadout==='splash'
   const items=two?street:garden
   const names=Object.fromEntries(items.map(it=>[it.id,it.name]))
   const state=group.querySelector('.gearState')
   function render(note=''){
     const ids=two?readSlots(profile):[readGardenTool()].filter(Boolean)
     const labels=two?['Q','F']:['E']
     state.textContent=note||labels.map((k,i)=>k+' · '+(names[ids[i]]||'空位')).join('　　')
     for(const b of nodes){
       const id=b.dataset.gear,k=ids.indexOf(id)
       b.disabled=two&&!unlocked.includes(id)
       b.setAttribute('aria-pressed',String(k>=0))
       b.querySelector('small').textContent=b.disabled?'通过第 '+b.dataset.index+' 关解锁':k>=0?labels[k]+' 已装备':'装备'
       b.onclick=()=>{
         const next=k>=0?ids.filter(key=>key!==id):two?[...ids,id]:[id]
         if(two&&next.length>2)return render('已带两件，先点一件卸下再换。')
         const saved=two?storeSlots(next,profile):storeGardenTool(next[0]??null)
         render(saved?'':'浏览器无法保存，请进入水战后选择装备。')
       }
     }
   }
   render()
 }
}
function teaRoom(tea){
 const songsAtTable=songs(),plate=meal()
 return '<p class="bagHint">茶寮・風月間收着玩过的曲子和上一桌点心。'+(tea.open?'入席后点窗边的风铃或桌上的点心。':'先送一枝夜樱给店主，打开北门。')+'</p><div class="quests">'+
   line('chime','窗边风铃 · '+songsAtTable.length+' / 3',songsAtTable.map(s=>s.title).join('、')||'完成一桌「一弹三响」留下曲子',gameLink('chimes','去弹奏','tea'))+
   line('parasol','同席点心 · '+plate.count+' 位',plate.last?'点心已在茶席上':'与客人玩「留一口给你」',gameLink('treats','去分盘','tea'))+
   (tea.open?line('gate','照片墙与祭典日历',tea.world.data.wallPhotos.filter(Boolean).length+' / 6 个相框 · 挂上照片，看看谁会来串门。','<button class="smallBtn" data-wall="jump">去东墙</button>'):'')+
   line('sakura','风月间',tea.open?'可以入席回味':'先去送花',btn(tea.open?'findHost':'bag',tea.open?'去茶席':'看樱枝'))+'</div>'
}
// Each route still names the original leaf. The bookshelf is navigation only.
const shelves=[
 ['prizes','逛街随身','bag','查星币与券，带金鱼去放生，或给旅伴挑一份惦记的点心。',[['prizes','夜市奖品'],['pond','鱼袋与鱼篓'],['snacks','祭典小吃']]],
 ['charms','穿搭图鉴','parasol','三套造型都能搭配。手上只展示一件物品，点被遮挡的配饰就能换上。',[['charms']]],
 ['wild','风物与天象','gate','拍下 24 种风物，照明信片找机位。到茶室北门可以换季、召回见过的天象。',[['wild','风物志'],['cards','明信片寻景'],['sky','祈愿铃与换季'],['streets','街头游玩']]],
 ['friends','旅伴与玩法','pals','查看信物与心愿，准备水战装备，或回茶室听铃、分享点心。',[['friends','旅伴信物'],['gear','水战道具'],['tea','茶席收藏']]]
]
export function bagRoute(page){
 if(page==='wallet')page='prizes'
 const group=shelves.findIndex(g=>g[4].some(t=>t[0]===page))
 return group<0?{group:3,section:'friends'}:{group,section:page}
}
function shelvesView(tea,group,section){
 const [active,,,intro,tabs]=shelves[group]
 const book=shelves.map(([id,label,icon],i)=>`<button type="button" data-fu="bag/${id}" aria-pressed="${i===group}">${sign(icon)}<span>${label}</span></button>`).join('')
 const leaf=tabs.map(([k,name])=>{
   const wild=['wild','cards','sky'].includes(k),fish=k==='pond'&&tea.world.data.pond.bag
   const attr=wild?'data-wild="'+k+'"':'data-fu="bag/'+(active===k?k==='prizes'?'wallet':'tokens':k)+'"'
   return `<button type="button" ${attr} aria-pressed="${section===k}">${name}${fish?' · '+fish.name:''}</button>`
 }).join('')
 const trail=group===2?'<button type="button" data-wild="trail" title="从太鼓桥起飞，跟着光环穿铃">風鈴の道 ↗</button>':''
 return `<nav class="bagTabs" aria-label="物品分组">${book}</nav><p class="shelfTip">${intro}</p>`+
    (tabs.length>1?`<nav class="shelfPages" aria-label="${shelves[group][1]}">${leaf}${trail}</nav>`:'')
}
export function openBag(tea,page=''){
 const {section,group}=bagRoute(page)
 tea.out.hideTray()
 tea.env.page('bag',heading('物品栏','close',tea.world.warning?'仅本页':'按 I 收起')+
   shelvesView(tea,group,section)+
   (section==='streets'?tea.out.play.bag():['wild','sky','cards'].includes(section)?tea.out.field.bag(section,true):section==='charms'?collectionPage(tea,tea.out.market.group):section==='snacks'?tea.out.market.snacks.bag():
     section==='pond'?fishBag(tea):section==='prizes'?rangeBag(tea):section==='gear'?freeKits(tea)+equipment():section==='tea'?teaRoom(tea):collection(tea))+'<p class="fuError" role="status"></p>')
 if(['wild','sky','cards'].includes(section))tea.out.field.show(section)
 if(section==='gear')bindEquipment(document.getElementById('nightPage'))
}
const games=[
 ['splash','花灯街水战','花灯街','选两件道具，和伙伴争灯、护送锦鲤。','wish'],
 ['water3d','霞樱汀水战','霞樱汀','第三人称水战，找伙伴发出邀请再选关。','sakura'],
 ['chimes','一弹三响','风月间','拖动玻璃片，试试一杆敲响几枚风铃。','tea'],
 ['treats','留一口给你','风月间','分点心给两个人，客人先挑。','tea'],
 ['flight','航线挑战','海上鸟居','规划每一步飞行卡，穿过三道月门。'],
 ['night','夜游纪念册','海上舞殿','寻找三处景色，定格你喜欢的瞬间。']
]
const gameStamps=[
 ['street',1,'锦鲤'],['sakura',2,'樱浪'],['chimes',3,'风铃'],['treats',4,'茶点'],
 ['ride',0,'纸翼'],['night',8,'花火'],['revel',7,'赤狐'],['pond',6,'灯影'],['range',5,'星靶'],['angling',10,'钓月'],['night',12,'星盏']
]
function stamp(n){
 const [id,index,word]=gameStamps[n]
 return '<i aria-hidden="true" class="gameArt"><img alt="" src="'+plate(id,index)+'"><b>'+word+'</b></i>'
}
export function gameMenu(tea){
 tea.out.hideTray()
 const via=tea.env.inAir?.()?'flight':tea.w.nearby()?.id||'walk'
 const stage=tea.env.sky.town?.current
 const show=stage?.act?{...stage,title:stage.name}:showAt(via)
 const cloud='<button type="button" class="gameTile" data-rod="map"><img alt="" src="fair/views/night.jpg">'+
   stamp(10)+'<div><small>屋顶　·　星海　·　水岸　›</small><strong>水面到天空</strong>'+
   '<span>云钓或高空抄网，带星鱼回家。</span></div></button>'
 const angling='<button type="button" class="gameTile anglingTile" data-rod="start"><img alt="" src="fair/views/sakura.jpg">'+
   stamp(9)+'<div><small>霞樱汀　·　茶寮風月間　›</small><strong>窗边的第一尾鱼</strong>'+
   '<span>养在窗边，或放生后重逢。</span></div></button>'
 const poster='<button type="button" class="gameTile tourTile" data-city="programme"><img alt="" src="revel/bill/'+(show?.id||'drum')+'.webp">'+
   stamp(6)+'<div><small>'+(show?show.place+' · '+show.title:'城市演出 · 17 场')+'　›</small><strong>月下巡演</strong>'+
   '<span>选一处演出，靠近后按 V 回应。</span></div></button>'
 const html=games.map(([mode,title,where,info,via],i)=>{
   const url=new URL(route(mode,look(),via))
   if(mode==='flight')url.searchParams.set('mode','challenge')
   return '<a class="gameTile" href="'+url.href+'"><img alt="" src="fair/views/'+['street','sakura','chimes','treats','ride','night'][i]+'.jpg">'+
     stamp(i)+'<div><small>'+where+'　›</small><strong>'+title+'</strong><span>'+info+'</span></div></a>'
 }).join('')
 const w=tea.world.data,note=nightNote(nightProgress(w),tea.out.market.weather)
 tea.env.page('games',heading('互动游戏','close','捕鱼 → 演出 → 茶席 → 八番街')+
    `<div class="routeMemo"><strong>✦ 四合一夜游主循环</strong><button type="button" data-fu="nightnote">${note.text}　›</button></div>`+
    '<div class="gameGrid nightStops"><div class="gameFishing">'+angling+cloud+'</div>'+
    '<button class="gameTile" data-loop="rhythm"><img alt="" src="revel/bill/drum.webp"><div><small>四处舞台　›</small><strong>同台演出</strong><span>跟着鼓点起舞，邀观众来喝茶。</span></div></button>'+
    '<button class="gameTile" data-loop="service"><img alt="" src="fair/views/night-tea.jpg"><div><small>茶寮・風月間　›</small><strong>深夜茶席</strong><span>'+(tea.world.data.teahouse?.shift?'还有客人在等你，继续上茶。':'看预约备三道茶点，翻新茶寮。')+'</span></div></button>'+
    '<button class="gameTile" data-loop="alley"><img alt="" src="fair/views/lantern-lane.jpg"><div><small>花灯街北口　›</small><strong>月读八番街</strong><span>找异变，点亮八盏灯领百鬼饵。</span></div></button></div>'+
    '<h3 class="sideGames">街巷摊位与独立挑战</h3>'+
    '<button class="playFold" type="button" data-fu="bag/streets"><strong>街头游玩</strong> 街头奇遇　·　拾星砂　·　画烟花　·　漂流纸船　·　风铃道 <span>打开手册　›</span></button>'+
    '<div class="gameGrid">'+marketTiles(tea.world.data.purse)+rangeTile(tea.world.data.purse,stamp(8))+gameTile(tea.world.data.pond,stamp(7),tea.env.sky.wardrobe.id)+poster+html+'</div>')
}
