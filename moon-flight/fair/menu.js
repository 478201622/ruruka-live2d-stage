import {songs} from './songbook.js'
import {foyer} from './foyer.js'
import {meal} from './tray.js'
import {restore,highTides,photoMarks,look,wear,route,lampNames,modeNames,persistent,summaries} from './pass.js'
import {recommendations,renderBulletin,mountClimate,reflectClimate,emblems} from './bulletin.js'
import {nightNote} from '../town/night-note.js'
import {titleRecord} from '../town/events.js'
import {bySky,weatherAt,readFairSky,saveFairSky} from '../atmosphere/weather.js'
import {bySeason,defaultSeason} from '../atmosphere/seasons.js'
import {signs} from '../stalls/omikuji.js'
import {forms} from './forms.js'
import {album} from '../album.js'
import {Gallery} from '../gallery.js'
import {plate,pondSeal,roomSeal} from '../tarot-art.js'

const $=id=>document.getElementById(id)
const icons={
 sky:'<path d="M3 6h7m4 0h7M3 12h12m4 0h2M3 18h3m4 0h11"/><circle cx="12" cy="6" r="2"/><circle cx="17" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
 music:'<path d="M9 17V5l12-3v12M9 9l12-3"/><ellipse cx="5.8" cy="17.8" rx="3.2" ry="2.6"/><ellipse cx="17.8" cy="14.8" rx="3.2" ry="2.6"/>',
 silent:'<path d="M10 17V5l10-2v7M3 4l18 17"/><ellipse cx="6.8" cy="17.8" rx="3.2" ry="2.6"/>',
 pause:'<circle cx="12" cy="12" r="9.5"/><path d="M9.5 8v8m5-8v8"/>',
 play:'<circle cx="12" cy="12" r="9.5"/><path d="M10 8v8l6-4z"/>',
 reply:'<path d="M7 18l-4 3 1.5-6A8.5 8.5 0 0 1 3 10C3 5.6 7 3 12 3s9 3 9 7.5S17 18 12 18H7Z"/><path d="M8 10.5h.2m3.7 0h.2m3.7 0h.2" stroke-width="2.2"/>',
 gate:'<path d="M2 4q10 3 20 0M4 8q8 2 16 0M7 5 5 21M17 5l2 16M12 6v3M4 18h3m10 0h3"/>',
 plane:'<path d="M2 11 22 3l-6 18-5-7-9-3Zm20-8L11 14l-2 5-.5-5"/>',
 place:'<path d="M19 10c0 6-7 12-7 12S5 16 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2.5"/>',
 album:'<path d="M5 2h16v15H5zM2 6v15h15M6 15l4-5 3 3 3-4 5 6"/><circle cx="10" cy="7" r="1.5"/>',
 lamp:'<path d="M8 4h8M8 19h8M12 1v3m0 15v4M9 4C3 5 3 17 9 19h6c6-2 6-14 0-15ZM11 4c-3 4-3 11 0 15m2 0c3-4 3-11 0-15M5 11.5h14"/>',
 dress:'<path d="M9 4a3 3 0 1 0 6 0l6 3-2 5-3-1 2 10H6l2-10-3 1-2-5ZM8 12h8M9 15l-.8 5m6.8-5 .8 5"/>',
 arrow:'<path d="M2 12h19M14 5l7 7-7 7"/>',
 close:'<path d="m5 5 14 14M5 19 19 5"/>',
 check:'<path d="M3 12l5 5L21 5"/>'
}
const symbol=key=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[key]+'</svg>'
for(const n of document.querySelectorAll('i[data-icon]'))n.innerHTML=symbol(n.dataset.icon)
document.querySelector('#pondGo img').src=pondSeal()
document.querySelector('#anglingGo img').src=pondSeal(true)
const scene=foyer($,symbol,tonight)

const costumes={white:'白色礼装',shadow:'黑色礼装',daily:'日常装'}
let skin=Object.hasOwn(forms,look())?look():'white'
let savedLook=true
const from=new URLSearchParams(location.search).get('from')
const game=window.frameElement?.id==='fairOverlay'?window.frameElement:null
const photos=album()

const intro=$('notice').textContent
const plane=document.querySelector('[data-id=flight]')
let suggested=intro
let persisted=true
const selectors=[...document.querySelectorAll('.climate')]
for(const el of selectors){
 const dialog=el.closest('dialog')
 mountClimate(el,patch=>{
   const chosen=readFairSky()||{mode:'auto',season:null}
   persisted=saveFairSky({...chosen,...patch})
   if(game)game.dataset.climate=JSON.stringify(readFairSky())
   dialog.dataset.changed=patch.mode?'weather':'season'
   tonight()
 })
 dialog.addEventListener('close',()=>{
   const kind=dialog.dataset.changed
   delete dialog.dataset.changed
   if(kind&&!document.hidden)scene.greet(kind)
 })
}
function refreshPanel(n,sky,season,sign,picks){
 const panel=$('bulletin'),focus=document.activeElement?.dataset.via
 renderBulletin(panel,n,bySky[sky],season,sign,picks,id=>route('walk',skin,id))
 if(focus&&panel.open)panel.querySelector('[data-via="'+focus+'"]')?.focus({preventScroll:true})
}
function tonight(){
 const chosen=readFairSky(),n=titleRecord(),sky=n?.sky||weatherAt({})
 const season=bySeason[chosen?.season||n?.season||defaultSeason]
 const sign=signs.find(s=>s.id===n?.sign),line=$('tonight')
 line.firstElementChild.innerHTML='<svg viewBox="0 0 24 24"><path d="'+emblems[sky]+'"/></svg>'
 line.querySelector('span').textContent=season.name+'　·　'+bySky[sky].name
 line.querySelector('small').textContent=sign?sign.rank+' · '+sign.title:'今日首签免费'
 line.setAttribute('aria-label','今夜播报 · '+season.name+' · '+bySky[sky].name+' · '+line.querySelector('small').textContent)
 line.hidden=false
 scene.evening(sky,season.id)
 for(const el of selectors)reflectClimate(el,chosen?.mode||'auto',season.id,sky,persisted,!chosen&&n?.temporarySky)
 $('skyMenu').querySelector('.climateStory').textContent=bySky[sky].desc+'\n'+season.note
 const picks=recommendations(n,sky,season.id)
 suggested=scene.moving?'点夜空放烟花　·　点露露卡说话':picks[0].detail
 hint()
 if($('arcade').open)updateDoors(n,sky,sign)
 if($('bulletin').open)refreshPanel(n,sky,season,sign,picks)
 return {n,sky,season,sign,picks}
}
function hint(){
 if(game){
   const via=from==='flight'?'自由飞行':'八景漫步'
   $('notice').textContent=game.dataset.place+'　·　'+via+'　·　Esc 返回'
   return
 }
 if($('tourLink').matches(':hover,:focus-visible')){
   $('notice').textContent='听露露卡讲一晚的故事，随时可以跳章。'
   return
 }
 const flying=plane.matches(':hover')||plane.matches(':focus-visible')&&!$('start').matches(':hover')
 const walking=$('start').matches(':hover,:focus-visible')
 $('notice').textContent=flying?'用六张飞行牌穿越鸟居，随时落地漫步。':walking?'和旅伴一起放灯，收集八景的 16 件信物。':$('pondGo').matches(':hover,:focus-visible')?intro:suggested
}
for(const a of [$('pondGo'),$('tourLink'),...$('depart').children]){
 for(const event of ['pointerenter','pointerleave','focus','blur'])a.addEventListener(event,hint)
}

// The title only requests the selected costume.
const fan=document.querySelector('#games .fan')
for(let i=0;i<3;i++)fan.append(create('img',{alt:'',src:plate('back')}))
document.querySelector('#shows img').src=roomSeal('revel')
document.querySelector('[data-id=night] img').src=roomSeal('night')
function create(tag,props={}){
 return Object.assign(document.createElement(tag),props)
}
function destination(id){
 if(id==='challenge')return route('flight',skin)+'&mode=challenge'
 if(id==='crane')return route('walk',skin)+'&parade=crane'
 if(id==='tea')return route('walk',skin,'tea')
 if(['pond','angling','starfish','nightnote','service','rhythm','alley','range','fortune','capsule','snack','streets'].includes(id))return route('walk',skin,id)
 return route(id,skin)
}
function updateLook(){
 scene.dress(skin)
 for(const a of document.querySelectorAll('a[data-id]'))a.href=destination(a.dataset.id)
}

const games=[
 ['fortune','fortune','おみくじ処','御神签','每日首签免费','抽签改变今日运势'],
 ['range','range','星的堂','水枪射靶','瞄准架上奖品','赢扭蛋券和小吃券'],
 ['capsule','capsule','星軌ガチャ','配饰扭蛋','投入扭蛋券或星币','收集十二件配饰'],
 ['snack','snack','月見亭','祭典小吃','带一份边走边吃','给旅伴送一份伴手礼'],
 ['pond','pond','蛍鱗庵','纸网捞金鱼','网圈变金再松手','提回家或放生'],
 ['challenge','ride','航线挑战','卡牌规划','组合飞行牌','依次穿过三道月门'],
 ['splash','street','花灯街','俯视水战','沿街取水迎战','护送锦鲤穿过灯街'],
 ['water3d','sakura','霞樱汀','第三人称水战','走近伙伴发出邀请','躲开水柱守住花灯'],
 ['chimes','chimes','一弹三响','风铃弹射','弹出玻璃片','借反弹敲响风铃'],
 ['treats','treats','留一口给你','分盘对弈','四块点心分两盘','客人先挑，怎么分？']
]
function teaMarks(){
 const tunes=songs().length,guests=meal().count
 $('kept').hidden=!(tunes||guests)
 $('teaMarks').textContent=tunes||guests?'旋律 '+tunes+'/3　·　同席客人 '+guests+'/3':''
}
function updateDoors(night,sky,sign){
 const mark=night?.afterDark
 const note=nightNote(mark,sky)
 $('nightNote').querySelector('span').textContent=note.text
 $('serviceGo').querySelector('small').textContent=mark?.guest?'接待第 '+mark.guest+' 位客人':
   mark?.fans?'慕名观众 ＋'+mark.fans:mark?.level?'茶寮 Lv.'+mark.level+' · 经营':'款待来客 · 翻新'
 $('rhythmGo').querySelector('small').textContent=mark?.seals?'演出印章 ×'+mark.seals:'跟拍 · 四处舞台'
 $('alleyGo').querySelector('small').textContent=mark?.lamp?'第 '+mark.lamp+' 灯 · '+mark.seen+'/24':'找异变 · 领鱼饵'
 const label=$('nightBalance')
 label.hidden=!night
 if(night)label.textContent=(sign?sign.rank+' · '+sign.title+'　 /　':'')+night.coins+' 星币　 /　扭蛋券 ×'+night.tickets
 return $(note.door+'Go')
}
function arcade(focus){
 const pack=$('gamesList')
 const night=titleRecord(),sign=signs.find(s=>s.id===night?.sign)
 const first=updateDoors(night,night?.sky||weatherAt({}),sign)
 if(!pack.childElementCount)games.forEach(([id,art,title,kind,action,goal],i)=>{
   const link=create('a',{href:destination(id)})
   link.dataset.id=id
   link.innerHTML='<span class="ticket"><img alt="" src="'+plate(art,i)+'"><b>'+title+'</b><small>'+kind+'</small></span><span class="goal">'+action+'<br>'+goal+'</span>'
   pack.append(link)
 })
 teaMarks()
 const recent=Array.from(pack.children).find(b=>b.dataset.id===from)
 openPanel('arcade',focus==='loop'?first:recent||first)
}
function outings(){
 for(const img of $('venues').querySelectorAll('img[data-src]')){
   img.src=img.dataset.src
   delete img.dataset.src
 }
 openPanel('outings',$('venues').firstElementChild)
}

const progress={
 walk:['walk','在八景任一处完成一次互动','景',8],
 flight:['ride','依次抵达三站，完成一条航线','线',3],
 night:['night','确认收下第一张纪念照','张',3],
 splash:['street','在巡灯夜赢下任意一关','关',6],
 water3d:['sakura','在霞樱汀赢下一场闯关','关',5]
}
function updateLights(){
 const list=summaries(),lights=list.filter(d=>d.count).length
 $('count').textContent=lights+' / '+list.length
 $('journal').setAttribute('aria-label','打开夜游灯册，已点亮 '+lights+' 盏灯')
 if($('book').open)leaves()
}
function refresh(){
 restore()
 tonight()
 updateLights()
 if($('arcade').open)teaMarks()
}
function leaves(){
 const pages=summaries(),complete=pages.every(d=>d.count)
 $('invitation').textContent=complete?'五盏灯已亮齐。回到表参道再放飞心愿灯，看看五色星光。':'每种活动点亮一盏灯。点亮五盏，再去表参道放灯看五色星光。'
 $('leaves').replaceChildren()
 for(const [i,page] of pages.entries()){
   const [art,aim,unit,total]=progress[page.mode]
   const open=page.count>0
   const link=create('a',{href:destination(page.mode==='flight'?'challenge':page.mode),className:open?'on':''})
   const note=open?
    page.count===total?'已集齐 '+total+' '+unit:(page.mode==='night'||page.mode==='walk'?'已收集 ':'已完成 ')+page.count+' / '+total+' '+unit:aim
   const tide=page.mode==='splash'&&open?'　逆潮 '+highTides()+' / 6':''
   const rank=page.mode!=='night'&&page.mode!=='walk'&&open?'　★ '+page.stars:''
   link.innerHTML='<i class="lampStamp" aria-hidden="true"><img alt="" src="'+roomSeal(art)+'"></i><span><strong>'+lampNames[i]+'<b>'+(page.mode==='flight'?'航线挑战':page.mode==='night'?'心愿留影':modeNames[i])+'</b></strong><small>'+note+rank+tide+'</small></span><i>'+symbol('arrow')+'</i>'
   $('leaves').append(link)
 }
 $('book').querySelector('.storage').textContent=persistent()?'灯册随本机的浏览器保存。':'本地存储不可用，当前灯册仅在这页保留。'
}
function journal(){
 leaves()
 $('pier').href=destination('walk')
 openPanel('book',$('leaves').firstElementChild)
}
function dressing(){
 $('looks').replaceChildren()
 for(const id of Object.keys(forms)){
   const b=create('button',{type:'button'})
   b.setAttribute('aria-pressed',id===skin)
   b.innerHTML='<img alt="" src="fair/views/closet-'+id+'.jpg"><span>'+costumes[id]+'</span><i>'+symbol('check')+'</i>'
   b.onclick=()=>{
     savedLook=wear(id)
     skin=id
     if(game)game.dataset.outfit=id
     const url=new URL(location.href)
     url.searchParams.set('form',skin)
     history.replaceState(null,'',url)
     updateLook()
     $('dressing').close()
     scene.greet('dress')
   }
   $('looks').append(b)
 }
 $('dressing').querySelector('.storage').textContent=savedLook?'水战使用各自的队服和装备。':'造型只在本次游玩有效。'
 openPanel('dressing',$('looks').querySelector('[aria-pressed=true]'))
}

function openPanel(id,first){
 const dialog=$(id)
 if(dialog.open)return
 dialog.showModal()
 first.focus({preventScroll:true})
 dialog.scrollTop=0
}
// Open the same IndexedDB collection without loading the game or a WebGL scene.
const hall=$('hallAlbum')
const library=new Gallery({
 photos,
 emptyAlbum:'<div class="firstShot"><strong>相册还空着</strong><p>漫步或飞行时按 P 取景，空格拍照，R 录像。</p><a>去漫步拍摄</a></div>',
 page(tab,content){
   library.clear()
   hall.dataset.tab=tab
   hall.innerHTML=content
   hall.querySelector('.moonHead').classList.add('heading')
   const start=hall.querySelector('.firstShot a')
   if(start)start.href=destination('walk')
   if(!hall.open)hall.showModal()
   hall.scrollTop=0
   hall.querySelector('.heading button').focus({preventScroll:true})
 }
})
$('openAlbum').onclick=()=>library.browse()
hall.addEventListener('click',e=>{
 const cmd=e.target.closest('[data-night]')?.dataset.night
 if(!cmd)return
 if(cmd==='close')hall.close()
 else library.gallery(...cmd.split('/'))
})
hall.addEventListener('cancel',e=>{
 if(hall.dataset.tab==='print'){
   e.preventDefault()
   library.browse()
 }
})
hall.addEventListener('close',()=>{
 if(hall.open)return
 library.clear()
 hall.replaceChildren()
})
window.addEventListener('pagehide',()=>{if(hall.open)hall.close()})
$('skySwitch').onclick=()=>{
 tonight()
 openPanel('skyMenu',$('skyMenu').querySelector('[aria-pressed=true]'))
}
$('tonight').onclick=()=>{
 const {n,sky,season,sign,picks}=tonight()
 const panel=$('bulletin')
 refreshPanel(n,sky,season,sign,picks)
 openPanel('bulletin',panel.querySelector('a'))
}
$('closet').onclick=dressing
$('journal').onclick=journal
$('games').onclick=arcade
$('shows').onclick=outings
for(const el of document.querySelectorAll('dialog')){
 if(el!==hall)el.querySelector('[data-close]').onclick=()=>el.close()
 el.onclick=e=>{
   if(e.target!==el)return
   const box=el.getBoundingClientRect()
   if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)el.close()
 }
}

function continueGame(mode){
 game.dispatchEvent(new CustomEvent('moon:continue',{detail:mode}))
}
if(game){
 // Keep ordinary title links for separate destinations out of this frame.
 const base=create('base',{target:'_top'})
 document.head.append(base)
 // Leave the paused map and its private conversation in their original tab.
 $('tourLink').target='_blank'
 $('tourLink').rel='noopener'
 const here=from==='flight'?plane:$('start')
 here.replaceChildren(here.firstElementChild,'继续游玩',here.lastElementChild)
 here.setAttribute('aria-label','继续游玩，返回'+game.dataset.place)
 $('depart').prepend(here)
 // Resume the paused visit in the parent for the four stops and the note.
 // Keep normal URLs for a cold start, a new tab and unrelated activities.
 for(const door of document.querySelectorAll('#depart a,#nightNote,.fishDoors a')){
   door.onclick=e=>{
     if(e.button||e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return
     e.preventDefault()
     const id=door.dataset.id
     continueGame(door.closest('#arcade')?'night/'+id:id===from?'':id)
   }
 }
}
const doors=[...document.querySelectorAll('#depart a,#activities>*'),$('pondGo'),$('tourLink')]
const landing=game?doors[0]:from==='streets'?$('games'):from==='revel'?$('shows'):from==='night'?doors[4]:from==='flight'?doors[1]:
 games.some(([id])=>id===from)?$('games'):$('start')
// Arrow keys move real focus. Enter follows the focused link natively,
// including the return path from a dismissed dialog.
window.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.defaultPrevented)return
 const panel=document.querySelector('dialog[open]')
 if(panel===hall){
   // Handle Escape on keydown, before the browser's dialog close request.
   if(e.key==='Escape'&&hall.dataset.tab==='print'&&!document.fullscreenElement){
     e.preventDefault()
     if(!e.repeat)library.browse()
   }
   return
 }
 if(game&&!panel&&e.key==='Escape'){
   e.preventDefault()
   if(!e.repeat)continueGame('')
   return
 }
 if(!panel&&e.key.toLowerCase()==='l'){
   e.preventDefault()
   if(!e.repeat)$('openAlbum').click()
   return
 }
 if(e.key==='Enter'){
   if(e.repeat)e.preventDefault()
   else if(!panel&&e.target===document.body){e.preventDefault();landing.click()}
   return
 }
 const left=e.key==='ArrowLeft',right=e.key==='ArrowRight',up=e.key==='ArrowUp',down=e.key==='ArrowDown'
 if(!(left||right||up||down))return
 const items=panel?Array.from(panel.querySelectorAll('nav a,#leaves a,#pier,#looks button,#kept:not([hidden]) a')):doors
 const deck=panel===$('arcade'),start=items.length
 if(deck)items.push(...panel.querySelectorAll('.fishDoors a'))
 if(!items.length)return
 const current=items.indexOf(e.target)
 let i=current<0?(panel?0:doors.indexOf(landing)):current
 if(!panel&&(up||down))i=(up?[5,0,6,6,6,6,1]:[1,6,0,0,0,0,2])[i]
 else if(deck&&getComputedStyle($('gamesList')).display==='grid'&&(i<games.length||i>=start)){
   if(up||down){
     const n=i>=start?i-start:i+5,row=Math.floor(n/5)
     const to=(row+(up?2:1))%3
     i=(to?5*(to-1):start)+n%5
   }else if(i<games.length)i=(i+(left?games.length-1:1))%games.length
   else i=start+(i-start+(left?4:1))%5
 }
 else i=(i+(left||up?-1:1)+items.length)%items.length
 e.preventDefault()
 items[i].focus()
})
window.addEventListener('storage',refresh)
window.addEventListener('focus',tonight)
setInterval(()=>{if(!document.hidden)tonight()},30000)
window.addEventListener('pageshow',e=>{if(e.persisted){refresh();loadPictures()}})
async function loadPictures(){
 // Read metadata for legacy postcards. Never use personal pictures as cover art.
 if(!summaries().find(d=>d.mode==='night'&&d.count===3)){
   const {items}=await photos.all()
   photoMarks(items)
   updateLights()
 }
}
updateLook()
refresh()
scene.greet(from?'back':'arrival')
if(from)landing.focus({preventScroll:true})
else if(!game&&new URLSearchParams(location.search).get('games')==='loop')arcade('loop')
document.body.dataset.ready='1'
game?.dispatchEvent(new Event('moon:ready'))
loadPictures()
