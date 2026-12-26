import {dayKey} from '../stalls/omikuji.js'
import {routes,todayOutdoors,tideMinutes} from '../toys/outdoors.js'
import {tideIds} from '../revel/tide-sites.js'
import {weatherAt,nextWeather} from '../atmosphere/weather.js'

// The menu doubles as a field guide. Buttons always take the player into
// the current town, and no reward is issued for just opening a page.
const rings=Array.from({length:12},(_,i)=>`<path transform="rotate(${i*30} 36 36)" d="M36 29q-3-8 0-14 3 6 0 14Z"/><circle transform="rotate(${i*30} 36 36)" cx="36" cy="10" r="1"/>`).join('')
const conch=`<path d="M30 49Q5 36 16 29q-1-7 6-7 2-6 9-3 5-6 10 0 7-3 9 3 7 0 6 7 11 7-14 20l1 5H29l1-5Q36 46 42 49M16 29l14 17M22 22l10 24M31 19l3 27m22-17L42 46m8-24L40 46m1-27-3 27"/><path d="M11 54q8 3 13 1m24 0q5 2 13-1M22 59q12 2 28 0"/>`
const icon=content=>`<svg aria-hidden="true" viewBox="0 0 72 72" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.33"><circle cx="36" cy="36" r="33" stroke-opacity=".35"/><path d="M2 36h4m60 0h4M36 2v4m0 60v4"/>${content}</svg>`
const button=(id,label,sub,aside='')=>`<button type="button" data-play="${id}">${aside}<span><strong>${label}</strong><small>${sub}</small></span></button>`
const kite='<path d="M36 11 13 30l20 24 24-24ZM36 11l-3 43m-20-24q22-9 44 0M33 54q-3 8-13 4m38-47v12m-6-6h12M11 44v10m-5-5h10"/>'
const boat=`<path d="M11 34l25-15 1 12 24 3-12 13H23ZM11 34l26 5 24-5M36 19l12 13M17 53q4-3 8 0t8 0 8 0 8 0 7 0"/><path d="M23 27l-2-5-5-2 5-2 2-5 2 5 5 2-5 2Z"/>`
const wave=(index)=>{
 const ys=[[17,16,15,14,13,12,11,10],[17,11,10,14,20,22,17,12],[16,22,16,8,10,18,22,15]][index]
 const marks=ys.map((y,i)=>`<path d="M${5+i*14} ${y-4}l2.6 4-2.6 4-2.6-4Z"/>`).join('')
 return `<svg aria-hidden="true" viewBox="0 0 108 29" class="lineBell"><polyline fill="none" stroke="currentColor" points="${ys.map((v,i)=>[5+i*14,v].join(',')).join(' ')}" opacity=".52"/>${marks}</svg>`
}
export function timeLeft(weather,at,pref){
 const until=nextWeather(weather,at,pref)
 return until===null?'保持至切换':'约余 '+Math.max(1,Math.ceil((until-at)/60000))+' 分钟'
}
export function streetsPage(tea,seats){
 const p=tea.world.data.purse,o=todayOutdoors(p),now=Date.now()
 const current=tea.out.vignettes?.ids||[],day=dayKey()
 const finished=current.filter(id=>p.vignettes?.done[id]?.day===day).length
 const summary=current.length?'　'+finished+' / '+current.length:''
 const low=weatherAt(p.weather,now)==='tears',locked=tea.out.market?.fixedSky||p.weather.until>now
 const total=tideIds.length,full=o.taken.length===total
 const desc=full?'今日已装瓶 · '+o.bottles+' 瓶留念':low?'浅滩开放 · '+timeLeft(p.weather,now):
   locked?'可在首页或祈愿铃切换蓝眼泪':o.called?'今日已唤潮 · 等待蓝眼泪':'抵达后按 E 免费唤潮 '+tideMinutes+' 分钟'
 const lines=routes.map(({id,name,from,to,style},i)=>{
   const done=o.runs.includes(id)
   return `<button type="button" data-play="trail:${id}" class="flightLeaf${done?' complete':''}">
     <small>${style} <em>${done?'今日已奏':'首通 +30'}</em></small><strong>${name}</strong>${wave(i)}
     <small>${from} → ${to}</small></button>`
 }).join('')
 const done=p.setpieces?.done||{},extra=['owl','tea'].filter(id=>done[id]),won=Object.keys(done).length
 const high=extra.map(id=>`<button type="button" data-play="high:${id}"><small>${id==='owl'?13:14}</small><span>${id==='owl'?'顶梁观海':'屋顶茶会'}<small>${id==='owl'?'海上鸟居':'風月間'}</small></span></button>`).join('')
 const chairs=seats.map((s,i)=>{
   const shut=s.requiresTea&&!tea.open
   return `<button type="button" data-play="seat:${s.id}" title="${shut?'先送樱枝，开启风月间':'前往'+s.place+'，按 E 坐下'}"><small>${String(i+1).padStart(2,'0')}</small><span>${s.name}<small>${s.place}${shut?' · 待赴约':''}</small></span></button>`
 }).join('')
 return `<section class="streetsPage">
   <button type="button" class="journeyLink" data-play="adventures"><b>旅伴邀约　${won} / 6</b><span>攀上屋脊、跃向花车、追逐纸鹤　›</span></button>
   <div class="nightPair">
     ${button('encounters','街头奇遇'+summary,summary&&finished===current.length?'今晚已走完 · 翻阅剪影或重游':'看今晚的地点 · 到现场帮忙',icon(kite))}
     ${button('shore','东岸拾星砂　'+o.taken.length+' / '+total,desc,icon(conch))}
     ${button('paint','手绘烟花　X','在夜空划一笔，松手绽放 · P 留影',icon(rings))}
     ${button('boats',tea.out.boats.ready?'纸船有回信':'漂流纸船',tea.out.boats.pending?'已寄出 · 下次进城再来':tea.out.boats.ready?'到岸边按 E 拆信，领取谢礼':'在河边写一封信，可附本地照片',icon(boat))}
   </div>
   <div class="streetsHeading"><strong>屋檐风铃</strong><small>按住 W 穿过八铃 · 每日每线一次星币奖励</small></div>
   <div class="bellGrid">${lines}</div>
   <div class="streetsHeading"><strong>${extra.length?'小憩坐席　'+(12+extra.length)+' / 14':'十二处小憩'}</strong><small>选座前往 · E 坐下或起身 · 每八秒换个动作</small></div>
   <div class="chairGrid">${chairs}${high}</div>
   <div class="sandFoot">${full?'收好这一瓶星砂。':'每天拾齐五枚星砂，可得一张扭蛋券。'}已藏 ${o.bottles} 瓶
     <button type="button" data-play="machine">去扭蛋机 · ${p.capsule} 券</button>
   </div>
 </section>`
}
