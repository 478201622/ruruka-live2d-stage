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
