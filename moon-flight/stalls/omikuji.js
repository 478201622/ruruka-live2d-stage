import {bySeason} from '../atmosphere/seasons.js'
import {collect,remaining,machine,dyes} from '../trinkets/catalog.js'

export const SIGN_COST=10,CAPSULE_COST=40,VEIL_AT=6
export const veil='shadow_veil_eye'
export const signs=Object.freeze([
 ['great',15,'大吉','星满月湾','今晚的风和星星，好像都在往我们这边靠呢。','获得落樱脚印，稀有奇景特殊动作频率提高 25%'],
 ['lucky_fair',20,'吉','夜市丰收','摊位老板今天笑得好开心，我们顺路多逛两圈吧。','射靶、放生与赠礼的星币谢礼增加 20%'],
 ['lucky_photo',20,'吉','绝佳快门','光线刚刚好，现在怎么拍都像电影画面。','风物志抓拍得分提高 10%'],
 ['medium',20,'中吉','顺风而行','不急着赶路，去屋檐上面听一会儿风铃吧。','滑翔升力略增，风铃感应范围增加 20%'],
 ['small',15,'小吉','甜点之约','运气藏在下一口薄荷冰淇淋里，我保证。','收到小吃免费券一张'],
 ['gentle',10,'ゆる吉','留白之夜','慢慢来的夜晚最舒服啦，先去喝杯热茶？','去风月间喂鱼或小憩一次，额外收到 15 星币']
].map(([id,weight,rank,title,line,detail])=>Object.freeze({id,weight,rank,title,line,detail})))
const signMap=new Map(signs.map(t=>[t.id,t]))
export function dayKey(d=new Date()){
 const pad=n=>String(n).padStart(2,'0')
 return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())
}
export const validDay=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&dayKey(new Date(s+'T12:00:00'))===s
export const dailySign=(p,day=dayKey())=>p.lot?.day===day?signMap.get(p.lot.tier):null
export const signCost=(p,day=dayKey())=>dailySign(p,day)?SIGN_COST:0
export const missingVeil=p=>p.owned.includes(veil)?0:Math.max(1,VEIL_AT-p.lot.spins)
export const bonus=(p,amount,day)=>dailySign(p,day)?.id==='lucky_fair'?Math.floor(amount/5):0
export const emptyLot=()=>({day:'',tier:'',total:0,today:0,tipped:false,spins:0,last:'',dyes:[],dye:''})
const whole=n=>Number.isSafeInteger(n)&&n>=0
const invalid=()=>{throw Error('御神签或扭蛋记录不完整，已保留当前进度')}
const inPool=new Set(machine.map(t=>t.id))
const dyeIds=Object.keys(dyes)
export function checkLot(raw,owned){
 if(raw===undefined)return emptyLot()
 if(!raw)invalid()
 const {day,tier,total,today,tipped,spins,last,dyes:unlocked,dye}=raw
 if(![total,today,spins].every(whole)||today>total||typeof tipped!=='boolean')invalid()
 if(total?(!validDay(day)||!signMap.has(tier)||!today):(day!==''||tier!==''||today!==0))invalid()
 if(tipped&&tier!=='gentle'||spins>=VEIL_AT&&!owned.includes(veil))invalid()
 if(!Array.isArray(unlocked)||new Set(unlocked).size!==unlocked.length||
   unlocked.some(d=>!dyeIds.includes(d))||dye!==''&&!unlocked.includes(dye))invalid()
 if(!spins?last!=='':inPool.has(last)?!owned.includes(last):
    !['coins','snack',...unlocked].includes(last)||machine.some(t=>!owned.includes(t.id)))invalid()
 if(unlocked.length&&machine.some(t=>!owned.includes(t.id)))invalid()
 return {day,tier,total,today,tipped,spins,last,dyes:[...unlocked],dye}
}
const validRoll=r=>Number.isFinite(r)&&r>=0&&r<1
export function pickSign(roll){
 if(!validRoll(roll))invalid()
 let n=0
 return signs.find(s=>(n+=s.weight)>roll*100)
}
export function drawSign(p,{seq,day,roll,cost}){
 if(seq!==p.lot.total||!validDay(day)||!validRoll(roll))return p
 const fee=signCost(p,day)
 if(fee!==cost||p.coins<fee)return p
 const tier=pickSign(roll).id
 const lot={...p.lot,day,tier,total:seq+1,today:fee?p.lot.today+1:1,tipped:false}
 let next={...p,coins:p.coins-fee,lot}
 if(tier==='great')next={...collect(next,'sakura_step'),aura:'sakura_step'}
 if(tier==='small')next.snack++
 return next
}
export function tip(p,day){
 if(dailySign(p,day)?.id!=='gentle'||p.lot.tipped)return p
 return {...p,coins:p.coins+15,lot:{...p.lot,tipped:true}}
}
export function pickCapsule(p,roll){
 if(!validRoll(roll))invalid()
 const bag=remaining(p)
 if(missingVeil(p)===1)return veil
 if(bag.length){
   const featured=bag.find(t=>t.id===bySeason[p.season]?.prize)
   const i=Math.floor((bag.length+Number(!!featured))*roll)
   return (bag[i]||featured).id
 }
 const ink=dyeIds.filter(d=>!p.lot.dyes.includes(d))
 if(ink.length&&roll<.4)return ink[Math.floor(roll/.4*ink.length)]
 return roll<(ink.length?.7:.5)?'snack':'coins'
}
export function spin(p,{seq,pay,roll,day}){
 if(seq!==p.lot.spins||!validRoll(roll))return p
 // A stale prompt for a ticket is never allowed to fall back to coins.
 const ticket=pay==='capsule'
 if(ticket?!p.capsule:pay!=='coins'||p.coins<CAPSULE_COST)return p
 const last=pickCapsule(p,roll)
 const lot={...p.lot,spins:seq+1,last}
 const next={...p,coins:p.coins-(ticket?0:CAPSULE_COST),capsule:p.capsule-Number(ticket),lot}
 if(inPool.has(last))return collect(next,last)
 if(last==='snack')next.snack++
 else if(last==='coins')next.coins+=50+bonus(p,50,day)
 else lot.dyes=[...lot.dyes,last]
 return next
}
