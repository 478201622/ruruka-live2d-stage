import {bySeason} from '../atmosphere/seasons.js'
import {bySky} from '../atmosphere/weather.js'
import {dailySign} from '../stalls/omikuji.js'
import {snackById} from '../stalls/snacks.js'
import {byId} from '../trinkets/catalog.js'

const label=(s,n=20)=>typeof s==='string'?[...s.replace(/\s+/gu,' ').trim()].slice(0,n).join(''):''
const outfits={shadow:'黑衣',white:'白衣',daily:'日常'}
function holding(sky,market,purse,bag,preview){
 if(byId[preview]?.name)return byId[preview].name+(preview==='mint_cone'?'（试摆，不可食用）':'（试摆）')
 const {wardrobe,water}=sky
 if(water?.active)return '水枪'
 if(wardrobe.grip&&wardrobe.grip!=='free')
   return ({shadow:'黑杖',white:'白杖',daily:'折伞'})[wardrobe.accessory||wardrobe.id]||'法杖'
 const hand=market.hand||purse.hand
 const visible=byId[hand]?.name
 if(visible&&wardrobe.showing?.(hand))return visible
 const meal=purse.food?.held,snack=snackById(meal?.id)
 if(snack)return snack.name+' · 剩'+(3-meal.bites)+'口'
 if(sky.snacking)return '正吃最后一口'
 if(bag)return '鱼袋里的'+label(bag.name,12)
 return visible||'空手'
}

const names={glow:'表参道',gate:'海上鸟居',fireworks:'海上舞殿',parasol:'和伞参道',
 wish:'花灯街',chime:'太鼓桥',sakura:'霞樱汀',river:'月读川床'}
// This whitelist describes only the active outing. Omit the ID of a local
// avatar: it may be a reference into an imported file or the world store.
export function outingContext(trip,answer=trip?.answer){
 if(!trip)return null
 const {actor,id,story,stops=[],encounter}=trip
 const mode=trip.travelMode||(actor?.floating?'fly':actor?.body3D?'walk':'live2d')
 return {id:id||'',name:label(trip.name),mode,isCustom:!id,
   topic:label(story?.topic,24),chosenAnswer:label(answer?.say,40),
   recentSpots:stops.filter(k=>Object.hasOwn(names,k)).slice(-4).map(k=>names[k]),
   encounter:label(encounter?.title,30)}
}

// Build a small whitelist. No save, album IDs, coordinates or raw DOM text
// enter the prompt. Ground coordinates are feet, flight coordinates are pilot.
export function snapshot(walk){
 const {env,tea,market,motion}=walk
 const {sky}=env,air=env.inAir()
 const p=air?env.pilot.p:walk.trip.p
 const roof=air?null:motion?.roof
 const seated=air&&motion?.id==='hover_sit'&&!sky.water?.active
 const {purse,pond}=tea.world.data,lot=dailySign(purse)
 const party=sky.decor?.companion,friend=party?.actor
 const near=friend&&Math.hypot(friend.x-p[0],friend.y-p[1],friend.z-p[2])<=8
 const diary=near&&!party.waiting&&party.diary,trip=diary?.active||null
 const outing=trip&&trip.actor===friend?outingContext(trip,diary.menu?.route||null):null
 return {
   place:label(air?sky.locationTitle(p):tea.here&&tea.here===tea.points?.room?'茶寮・風月間':walk.name)||'月读湾',
   roof:label(roof?.name),altitude:Math.round((roof?.z??p[2])*10)/10,
   pose:air&&env.pilot.lookout?label((motion?.id==='hover_sit'?'空中侧坐观赏':'弦月环飞观赏')+env.pilot.lookout.name):
     air&&(!motion?.id||motion.id==='stand')?'自由飞行':label(motion?.name)||'站立',
   form:outfits[sky.wardrobe.id]||'白衣',hand:seated&&sky.wardrobe.grip!=='free'&&!motion.preview?'空手':
     holding(sky,market,purse,seated?null:pond?.bag,motion?.preview),
   weather:bySky[market.weather]?.name||'晴夜星湾',season:bySeason[purse.season]?.name||'',
   fortune:lot?lot.rank+' · '+lot.title:'未抽签',companion:near&&!party.waiting?label(friend.name):'',
   ...(outing?{outing}:{})
 }
}
function keep(list,item,limit){
 if(!item||list.at(-1)===item)return
 const i=list.indexOf(item)
 if(i>=0)list.splice(i,1)
 list.push(item)
 if(list.length>limit)list.shift()
}

// A list of visited roofs says nothing about where the player actually sat.
// Use the pose shown in the scene, never a menu click or a requested reply.
const seats=new Map([['悬腿坐屋檐','悬腿坐'],['侧坐','侧坐'],['撑手仰望','坐下仰望']])

export class WalkContext{
 constructor(){
   this.weather=[]
   this.places=[]
   this.roofs=[]
   this.events=[]
   this.highlights=[]
   this.recentUntil=0
   this.lastSeat=null
 }
 note(text,highlight=true){
   const s=label(text)
   if(s&&this.events.at(-1)!==s)this.events=this.events.slice(-4).concat(s)
   if(highlight)keep(this.highlights,s,3)
 }
 photo(name,now=Date.now()){
   this.note('拍到'+(label(name,16)||'新风物'))
   this.recentUntil=now+60000
 }
 update(s,now=Date.now()){
   const old=this.last
   keep(this.weather,s.weather,2)
   keep(this.places,s.place,4)
   const place=s.roof||s.place
   if(place&&seats.has(s.pose)&&(old?.pose!==s.pose||(old?.roof||old?.place)!==place)){
     this.lastSeat={place,pose:seats.get(s.pose),weather:s.weather}
   }
   if(s.roof&&old?.roof!==s.roof){
     this.recentUntil=now+60000
     keep(this.roofs,s.roof,2)
     this.note('登上'+s.roof,false)
   }
   if(old){
     if(old.place!==s.place&&!s.roof)this.note('到达'+s.place,false)
     if(old.weather!==s.weather)this.note('天色变为'+s.weather,false)
     if(old.form!==s.form)this.note('换上'+s.form)
     if(old.hand!==s.hand&&s.hand!=='空手'&&!s.hand.includes('（试摆'))this.note('手持'+s.hand)
     if(old.fortune!==s.fortune&&s.fortune!=='未抽签')this.note('抽到'+s.fortune)
     if(old.companion!==s.companion&&s.companion)this.note('与'+s.companion+'同行')
   }
   this.last=s
   return {...s,events:this.events.slice()}
 }
 summary(){
   if(!this.last)return ''
   const stops=[...this.roofs,...this.places.filter(x=>!this.roofs.includes(x))]
   const seat=this.lastSeat
   const seated=seat?'最后'+(seat.pose==='坐下仰望'?'在'+seat.place+seat.pose:seat.pose+'在'+seat.place)
     +(seat.weather?'（'+seat.weather+'）':''):''
   const weather=seat&&this.weather.length===1&&seat.weather===this.weather[0]?'':this.weather.join('转')
   const places=stops.filter(p=>p!==seat?.place)
   const detail=seat?[seated,weather,this.highlights.join('，'),places.length?'还去过'+places.join('、'):'']
     :[weather,places.join('、'),this.highlights.join('，')]
   return label(detail.filter(Boolean).join(' · '),240)
 }
}
