import {skies,bySky} from '../atmosphere/weather.js'
import {seasons} from '../atmosphere/seasons.js'

const names={fox_rain:'狐狸嫁女 · 太陽雨',tears:'藍眼淚退潮',aurora:'極光之夜'}
export const emblems={
 auto:'M4 9a8 8 0 0 1 14-3l2 3m0-6v6h-6m6 6a8 8 0 0 1-14 3l-2-3m0 6v-6h6',
 clear:'M19 15A9 9 0 0 1 9 4a8.8 8.8 0 1 0 10 11Zm-3-12v6m-3-3h6m1 4v3m-1.5-1.5h3',
 tears:'M12 2C9 7 5 10 5 14a7 7 0 1 0 14 0c0-4-4-7-7-12ZM8 14a4 4 0 0 0 4 4',
 fox_rain:'M2 12a10 10 0 0 1 20 0H2m10 0v7a2 2 0 1 1-4 0m4-17V1m-5 11c0-4 2-8 5-10 3 2 5 6 5 10M4 15l-1 2m17-2-1 2',
 aurora:'M2 14C9 13 5 4 11 3 9 6 13 7 11 12c7-1 4-6 11-7-6 4-1 12-11 16 2-6-2-6-1-9-2 4-5 5-8 5',
 lantern_rain:'M7 4V2h10v2M6 5h12c3 3 3 8 0 11H6C3 13 3 8 6 5Zm4 0c-2 3-2 8 0 11m4-11c2 3 2 8 0 11m-6 2h8m-4 0v4'
}
export function mountClimate(el,onChange){
 const icon=id=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+emblems[id]+'"/></svg>'
 const option=(id,name)=>`<button type="button" data-sky="${id}" aria-pressed="false">${icon(id)}${names[id]||name}</button>`
 el.innerHTML=`
   <div class="skyGroup" role="group" aria-label="选择天象">${option('auto','自动轮换')}${skies.map(s=>option(s.id,s.name)).join('')}</div>
   <div class="seasonGroup" role="group" aria-label="选择祭典季">${seasons.map(s=>`<button type="button" data-season="${s.id}" aria-pressed="false">${s.name}</button>`).join('')}</div>
   <div class="skyNote" role="status"></div>`
 el.addEventListener('click',e=>{
   const key=e.target.closest('[data-sky],[data-season]')
   if(!key||key.getAttribute('aria-pressed')==='true')return
   const {sky,season}=key.dataset
   onChange(sky?{mode:sky}:{season})
 })
 el.addEventListener('keydown',e=>{
   if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight'&&e.key!=='ArrowUp'&&e.key!=='ArrowDown')return
   const b=e.target.closest('button')
   if(!b)return
   const keys=[...b.parentNode.children]
   const cols=getComputedStyle(b.parentNode).gridTemplateColumns.split(' ').length
   const stride=e.key==='ArrowLeft'?-1:e.key==='ArrowRight'?1:e.key==='ArrowDown'?cols:-cols
   e.preventDefault()
   keys[(keys.indexOf(b)+keys.length+stride)%keys.length].focus()
 })
}
export function reflectClimate(el,mode,season,sky,saved,temporary=false){
 for(const b of el.querySelectorAll('[data-sky],[data-season]')){
   b.setAttribute('aria-pressed',String(!temporary&&b.dataset.sky===mode||b.dataset.season===season))
 }
 const note=el.querySelector('.skyNote')
 const status=!saved?'浏览器未允许保存，当前页预览':temporary?'临时天象 · 选自动轮换可提前结束':mode==='auto'?'每 25 分钟轮换，当前为'+bySky[sky].name:'免费切换，进城后保持当前选择'
 if(note.textContent!==status)note.textContent=status
}

// The title reads only counts and flags. The walk always re-opens the world
// before following a link; opening this page can't spend a ticket or parcel.
const scenery={
 tears:['shore','潮间的星砂','去鸟居东岸，沿浅滩拾起五枚星砂','去浅滩'],
 fox_rain:['wedding','细雨里的红伞','去表参道等迎亲队伍，按 P 留影','找红伞'],
 aurora:['whaleSky','追光的鲸','在高空转身，等鲸影穿过极光','去取景'],
 lantern_rain:['dragon','灯火成龙','到太鼓桥抬头，看天灯结成长队','去桥上']
}
export const destinations={
 wedding:'fox_wedding_line',whaleSky:'aurora_whale',dragon:'sky_lantern_dragon',
 finch:'sakura_finch',deer:'shadow_moon_deer'
}
const seasonal={
 sakura:['finch','樱枝上的访客','到霞樱汀，找一只衔花的小雀','去取景'],
 goldfish:['pond','双倍鱼群','金鱼纳凉祭正热闹，网圈变金再松手','去捞鱼'],
 tanabata:['boats','月光下的纸船','在河畔拆一封信，或写下今晚的心愿','去河边'],
 autumn:['deer','月下的鹿影','换上黑衣，在桥边寻找一对银角','去取景']
}
export function recommendations(record,sky,season){
 const n=record||{},p=n.progress||{}
 const first=!n.sign?['fortune','求一支御神签','今天第一签免费，运势可带回街上','去求签']:
   n.tickets?['capsule','用掉一张扭蛋券','看看星軌ガチャ里有什么新配饰','去扭蛋']:
   n.snack?['snack','带一份手信','月見亭的小吃券可换一份甘味','去挑选']:
   ['range','瓶罐里的奖券','水枪击倒左上代用币，赢一张扭蛋券','去射靶']
 const outside=scenery[sky]||seasonal[season]||seasonal.sakura
 const friend=p.parcel?['parcel','礼袋里还有点心','找旅伴聊聊，亲手把这份心意送出去','选旅伴']:
   p.letter&&outside[0]!=='boats'?['boats','纸船漂回来了','河岸有一封给你的回信','去拆信']:
   p.bonded&&p.adventures<6?['adventures','旅伴捎来一封邀约','攀上屋脊、追逐纸鹤，聊聊今晚去哪儿','读邀约']:
   p.bonded?['friends','一起去逛逛','请熟悉的旅伴同行，靠近后按 P 合影','找旅伴']:
   !p.room?['tea','送一枝夜樱','把霞樱汀的花枝带给店主，开启茶室','去赴约']:
   first[0]!=='snack'?['snack','给旅伴带点甘味','在月見亭选「送旅伴」，看看她喜欢什么','去挑选']:
   ['encounters','街上的小插曲','挑一处近旁的奇遇，收下今晚的剪影','看地点']
 return [first,friend,outside].map(([id,name,detail,action],i)=>({id,name,detail,action,type:i}))
}
const marks=[
 '<path d="m12 13 28-6 5 31-26 5zM14 18l27-5M16 23l26-5M32 7l-2-5M23 10l-1-5M29 22v12m-6-6h12M6 36l7 10m-5-5 5-4"/>',
 '<path d="M26 43 9 26C-3 12 16 2 26 16 36 2 55 12 43 26ZM25 26q-9-7-12 0 0 8 12 0Zm2 0q9-7 12 0 0 8-12 0Zm-1 2-5 6m5-6 5 6"/>',
 '<path d="M29 5A20 20 0 1 0 47 32 18 18 0 0 1 29 5ZM39 9l2 6 6 2-6 2-2 6-2-6-6-2 6-2ZM14 26l4 4 4-4m-6 9 7 2"/>'
]
function glyph(i){
 return `<svg aria-hidden="true" viewBox="-6 -6 64 64" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">
   <circle cx="26" cy="26" r="30" stroke-opacity=".42"/>${marks[i]}</svg>`
}
export function renderBulletin(panel,record,sky,season,sign,choices,url){
 const n=record||{},p=n.progress||{}
 panel.querySelector('.eveningSky').textContent=season.name+'　·　'+sky.name
 panel.querySelector('.eveningSign').textContent=sign?sign.rank+' · '+sign.title:'今日首签免费'
 panel.querySelector('.eveningPurse').textContent=record?record.coins+' 星币　·　小吃券 '+n.snack+'　·　扭蛋券 '+n.tickets:'第一次来，入城可领 120 星币和一张小吃券'
 panel.querySelector('.eveningRoute').innerHTML=choices.map(({id,name,detail,action,type})=>
   `<a data-via="${id}" href="${url(id)}">${glyph(type)}
     <span><strong>${name}</strong><small>${detail}</small></span><b>${action}　›</b></a>`).join('')
 const links=[['wild','风物志',p.wild||0,' / 24'],['cards','明信片寻景',p.stamps||0,' / 3'],['collage','拼贴游记','选本机照片',''],['encounters','街头奇遇',p.moments||0,' / 12'],['adventures','旅伴邀约',p.adventures||0,' / 6']]
 panel.querySelector('.eveningPages').innerHTML=links.map(([id,label,value,unit])=>
  `<a data-via="${id}" href="${url(id)}">${label}<small>${value}${unit}</small></a>`).join('')
}
