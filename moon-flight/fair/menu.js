import {songs} from './songbook.js'
import {meal} from './tray.js'
import {restore,highTides,photoMarks,look,wear,route,lampNames,modeNames,persistent,summaries} from './pass.js'
import {recommendations,renderBulletin} from './bulletin.js'
import {titleRecord} from '../town/events.js'
import {bySky,weatherAt} from '../atmosphere/weather.js'
import {bySeason,defaultSeason} from '../atmosphere/seasons.js'
import {signs} from '../stalls/omikuji.js'
import {forms} from './forms.js'
import {album} from '../album.js'
import {Gallery} from '../gallery.js'
import {plate,moonSeal,pondSeal,roomSeal,cornerFrame} from '../tarot-art.js'

const $=id=>document.getElementById(id)
const icons={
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
document.querySelector('.crest img').src=moonSeal()
document.querySelector('#pondGo img').src=pondSeal()
document.querySelector('main').insertAdjacentHTML('afterbegin',cornerFrame)

const costumes={white:'白色礼装',shadow:'黑色礼装',daily:'日常装'}
let skin=Object.hasOwn(forms,look())?look():'white'
let savedLook=true
const from=new URLSearchParams(location.search).get('from')
const photos=album()

const intro=$('notice').textContent
const plane=document.querySelector('[data-id=flight]')
let suggested=intro
const emblems={
 clear:'M19 15A9 9 0 0 1 9 4a8.8 8.8 0 1 0 10 11Zm-3-12v6m-3-3h6m1 4v3m-1.5-1.5h3',
 tears:'M12 2C9 7 5 10 5 14a7 7 0 1 0 14 0c0-4-4-7-7-12ZM8 14a4 4 0 0 0 4 4',
 fox_rain:'M2 12a10 10 0 0 1 20 0H2m10 0v7a2 2 0 1 1-4 0m4-17V1m-5 11c0-4 2-8 5-10 3 2 5 6 5 10M4 15l-1 2m17-2-1 2',
 aurora:'M2 14C9 13 5 4 11 3 9 6 13 7 11 12c7-1 4-6 11-7-6 4-1 12-11 16 2-6-2-6-1-9-2 4-5 5-8 5',
 lantern_rain:'M7 4V2h10v2M6 5h12c3 3 3 8 0 11H6C3 13 3 8 6 5Zm4 0c-2 3-2 8 0 11m4-11c2 3 2 8 0 11m-6 2h8m-4 0v4'
}
function tonight(){
 const n=titleRecord(),sky=n?.sky||weatherAt({}),season=bySeason[n?.season||defaultSeason]
 const sign=signs.find(s=>s.id===n?.sign),line=$('tonight')
 line.firstElementChild.innerHTML='<svg viewBox="0 0 24 24"><path d="'+emblems[sky]+'"/></svg>'
 line.querySelector('span').textContent=season.name+'　·　'+bySky[sky].name
 line.querySelector('small').textContent=sign?sign.rank+' · '+sign.title:'今日首签免费'
 line.hidden=false
 const picks=recommendations(n,sky,season.id)
 suggested=picks.map(p=>p.action).join('　›　')
 hint()
 return {n,sky:bySky[sky],season,sign,picks}
}
function hint(){
 const flying=plane.matches(':hover')||plane.matches(':focus-visible')&&!$('start').matches(':hover')
 const walking=$('start').matches(':hover,:focus-visible')
 $('notice').textContent=flying?'用六张飞行牌穿越鸟居，随时落地漫步。':walking?'和旅伴一起放灯，收集八景的 16 件信物。':$('pondGo').matches(':hover,:focus-visible')?intro:suggested
}
for(const a of [$('pondGo'),...$('depart').children]){
 for(const event of ['pointerenter','pointerleave','focus','blur'])a.addEventListener(event,hint)
}

// Walking and flying share the street. Load just the current portrait.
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
 if(['pond','range','fortune','capsule','snack','streets'].includes(id))return route('walk',skin,id)
 return route(id,skin)
}
function updateLook(){
 $('scenery').src='fair/views/ferry-'+skin+'.jpg'
 for(const a of document.querySelectorAll('a[data-id]'))a.href=destination(a.dataset.id)
}

const games=[
 ['fortune','fortune','おみくじ処','御神签','每日首签免费','抽签改变今日运势'],
 ['range','range','星的堂','水枪射靶','瞄准架上奖品','赢扭蛋券和小吃券'],
 ['capsule','capsule','星軌ガチャ','配饰扭蛋','投入扭蛋券或星币','收集十二件配饰'],
 ['snack','snack','月見亭','祭典小吃','带一份边走边吃','给旅伴送一份伴手礼'],
 ['pond','pond','蛍鱗庵','捞金鱼','网圈变金再松手','提回家或放生'],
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
function arcade(){
 const pack=$('gamesList')
 const night=titleRecord(),sign=signs.find(s=>s.id===night?.sign)
 const label=$('nightBalance')
 label.hidden=!night
 if(night)label.textContent=(sign?sign.rank+' · '+sign.title+'　 /　':'')+night.coins+' 星币　 /　扭蛋券 ×'+night.tickets
 if(!pack.childElementCount)games.forEach(([id,art,title,kind,action,goal],i)=>{
   const link=create('a',{href:destination(id)})
   link.dataset.id=id
   link.innerHTML='<span class="ticket"><img alt="" src="'+plate(art,i)+'"><b>'+title+'</b><small>'+kind+'</small></span><span class="goal">'+action+'<br>'+goal+'</span>'
   pack.append(link)
 })
 teaMarks()
 const recent=Array.from(pack.children).find(b=>b.dataset.id===from)
 openPanel('arcade',recent||pack.firstElementChild)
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
     const url=new URL(location.href)
     url.searchParams.set('form',skin)
     history.replaceState(null,'',url)
     updateLook()
     $('dressing').close()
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
$('tonight').onclick=()=>{
 const {n,sky,season,sign,picks}=tonight()
 const panel=$('bulletin')
 renderBulletin(panel,n,sky,season,sign,picks,id=>route('walk',skin,id))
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

const doors=[...document.querySelectorAll('#depart a,#activities>*'),$('pondGo')]
const landing=from==='streets'?$('games'):from==='revel'?$('shows'):from==='night'?doors[4]:from==='flight'?doors[1]:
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
 if(!items.length)return
 const current=items.indexOf(e.target)
 let i=current<0?(panel?0:doors.indexOf(landing)):current
 if(!panel&&(up||down))i=(up?[5,5,0,1,1,3]:[2,4,5,5,5,0])[i]
 else if(panel===$('arcade')&&(up||down)&&i<games.length&&getComputedStyle($('gamesList')).display==='grid')i=(i+5)%games.length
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
if(from)landing.focus({preventScroll:true})
document.body.dataset.ready='1'
loadPictures()
