import {dailySign,dayKey} from '../stalls/omikuji.js'
import {giftWishes,snackById} from '../stalls/snacks.js'
import {dailyCards} from '../photo/viewfinder.js'
import {todayOutdoors} from '../toys/outdoors.js'

// The next page is derived from the player's real counters, including saves
// made before the notebook existed. No parallel tutorial progress is saved.
const step=(n,act,text,label='前往',id='')=>({n,act,text,label,id})
const photo=(id,text)=>step(7,'photo',text,'取景',id)
export const marketWishes=giftWishes
export function tonight({p,pond,progress,weather,reply=false,day=dayKey(),partner}){
 const {food,book}=p
 const wishes=marketWishes(food)
 const canBuy=(cost,id)=>p.snack>0||p.coins>=cost||id==='seasalt_dango'&&p.parlor?.dango>0
 const cash=()=>pond.bag?step(2,'bank','带这尾金鱼去放生，收下星币谢礼'):step(2,'stall','到蛍鱗庵捞金鱼，放生赚星币')
 const want=wishes.find(w=>!w.likes)
 const courier=()=>{
   const dish=snackById(food.gift.id)
   const cells=wishes.filter(w=>w.id===dish.id)
   const to=cells.find(w=>w.npc===partner)||cells.sort((a,b)=>a.likes-b.likes)[0]
   return to?step(4,'visit',to.name+' 在等你带来的 '+dish.name,'去送礼',to.npc):
     step(4,'gifts','礼袋已装好，挑一位旅伴一起品尝','选旅伴')
 }
 // Do not put an errand in the way of a parcel the player has just packed.
 if(food.gift)return courier()
 if(!dailySign(p,day))return step(1,'fortune','先摇一支免费御神签，看看今日运势')
 if(!pond.river.length&&p.coins<120)return cash()
 if(progress===0)return step(3,'tree','到霞樱汀摇落夜樱，用一枝花叩开茶室')
 if(progress===1)return step(3,'take','挑一枝夜樱，带给北门的店主','收下樱枝')
 if(progress===2)return step(3,'north','带着樱枝去北门，开启茶室和鱼缸','去送花')
 const first=!Object.keys(book.best).length
 if(first&&food.held)return step(5,'photo','带着小吃去樱树下停三秒，按 P 抓拍','去树下','sakura_tea_thief')
 if(want){
   if(!canBuy(want.price,want.id))return cash()
   return step(4,'shop',want.name+' 正想吃 '+want.dish,'去挑选',want.npc)
 }
 if(first){
   if(!canBuy(18))return cash()
   return step(5,'eat','带一份手持小吃，去樱树下等纸鹤','选小吃','mint_cone')
 }
 if(reply)return step(7,'boats','河边的漂流纸船有一封回信','去拆信')
 const cards=dailyCards(p.cards,day),done=cards.filter(id=>p.cards.stamps[id]).length
 const bell=todayOutdoors(p,day).runs.includes('harbour')
 if(!bell&&done>0)return step(6,'bells','从太鼓桥起飞，穿过八道风铃','去试飞')
 if(done<3)return step(6,'cards','循明信片找机位，今日已盖章 '+done+' / 3','看明信片')
 if(weather==='fox_rain')return photo('fox_wedding_line','太阳雨里去表参道，找迎亲的红伞')
 if(weather==='lantern_rain')return photo('sky_lantern_dragon','从太鼓桥抬头看流光排成长队')
 if(weather==='aurora')return photo('aurora_whale','乘着极光升到屋檐，寻一头天空之鲸')
 if(weather==='tears')return todayOutdoors(p,day).taken.length<5?
   step(7,'shore','蓝眼泪退潮了，去浅滩拾星砂'):photo('tear_jellyfish','到海上鸟居拍蓝眼泪水母')
 if(p.season==='goldfish')return step(7,'stall','金鱼纳凉祭，池里正有双倍鱼群')
 if(p.season==='autumn')return photo('shadow_moon_deer','满月照桥，穿黑衣去找影界月鹿')
 if(p.season==='tanabata')return step(7,'boats','七夕河畔有三只纸船，写封信吧')
 return photo('sakura_finch','趁落樱还在，拍一只衔着花瓣的樱雀')
}
export function signShort(s,tipped=false){
 return s?s.rank+' · '+({
  great:'奇景动作 +25%',lucky_fair:'谢礼 +20%',lucky_photo:'拍照 +10%',
  medium:'风铃 +20%',small:'小吃券已领',gentle:tipped?'茶室谢礼已领':'茶室 +15'
 })[s.id]:''
}
