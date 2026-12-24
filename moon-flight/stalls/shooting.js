// Rack coordinates in metres. x goes right, z rises from the pavement.
export const RANGE_SHOTS=5, RANGE_FEE=25
export const TARGETS=Object.freeze([
 {slot:1,name:'纸鹤小袋',x:-1,z:.74,r:.24,maxHp:1,coins:15},
 {slot:2,name:'糖果签盒',x:0,z:.74,r:.24,maxHp:1,snack:1},
 {slot:3,name:'星币锦囊',x:.95,z:.74,r:.22,maxHp:1,coins:40,bonus:15},
 {slot:4,name:'红白狐狸面具',x:-.70,z:1.36,r:.235,maxHp:2,item:'fox_mask_red',duplicate:55},
 {slot:5,name:'彩绘折扇',x:.70,z:1.36,r:.24,maxHp:2,item:'festival_fan',duplicate:60},
 {slot:6,name:'扭蛋代用币',x:-.68,z:1.98,r:.20,maxHp:1,capsule:1},
 {slot:7,name:'蓝狐半面',x:.62,z:1.98,r:.21,maxHp:2,item:'fox_mask_blue',duplicate:85},
 {slot:8,name:'祭典金铃熊',x:0,z:2.60,r:.22,maxHp:3,coins:120,item:'bell_charm'}
].map(Object.freeze))

export function rangeRound(seed=1){
 let n=1779033703
 for(const c of String(seed))n=Math.imul(n^c.charCodeAt(0),16777619)
 const phase=TARGETS.map(()=>{
  n=(Math.imul(n,1664525)+1013904223)>>>0
  return n/4294967296
 })
 return {seed,phase,hp:TARGETS.map(t=>t.maxHp),shots:0,hits:0,log:[]}
}

const seconds=t=>Number.isFinite(t)&&t>0?t:0
const onPlane=point=>Number.isFinite(point?.x)&&Number.isFinite(point?.z)
const tolerance=tool=>tool==='star'?1:1.35
const token=TARGETS.find(t=>t.capsule)
const tokenTime=(round,t)=>seconds(t)+round.phase[token.slot-1]*1.1
function smooth(t){
 return t*t*(3-2*t)
}
// Fold from the bottom edge. The render and the hit test share the same plateau.
function tokenReveal(t){
 const u=t%4.6
 if(u<2.5)return 1
 if(u<2.92)return smooth((2.92-u)/.42)
 if(u<4.18)return 0
 return smooth((u-4.18)/.42)
}

// Tell the player about the hinge just before it folds. A jet in flight still
// has to reach a fully raised token, while the wand resolves immediately.
export function tokenCue(round,t,point,tool='water'){
 if(!round.hp[token.slot-1]||!onPlane(point)||
   Math.hypot(point.x-token.x,point.z-token.z)>token.r*tolerance(tool)+1e-12)return ''
 const clock=tokenTime(round,t)
 if(tokenReveal(clock)<1)return 'wait'
 return tokenReveal(clock+.5)<1?'closing':''
}

export function rangeTargets(round,timeSeconds){
 const t=seconds(timeSeconds)
 return TARGETS.map((target,i)=>{
  const {slot}=target,hp=round.hp[i],p=round.phase[i]
  let x=target.x,reveal=1
  if(!hp){
   // Preserve the point of impact for the fall, even on a moving rail.
   x=round.log.find(e=>e.slot===slot&&e.down).cx
  }else{
   const angle=period=>2*Math.PI*(t%period/period+p)
   switch(slot){
   case 3:x+=.28*Math.sin(angle(7.6));break
   case 4:x+=.39*Math.sin(angle(5.2));break
   case 5:x+=.39*Math.asin(.96*Math.sin(angle(3.8)))/Math.asin(.96);break
   case 6:reveal=tokenReveal(tokenTime(round,t));break
   case 7:{
    const a=angle(3.35)
    x+=.44*Math.sin(a+.52*Math.sin(a+Math.PI/3))
    break
   }
   case 8:x+=.30*Math.sin(angle(2.5));break
   }
  }
  return {...target,x,hp,reveal,visible:hp>0&&reveal===1,down:hp===0}
 })
}

export function aimTarget(round,timeSeconds,point,tool='water'){
 if(round.shots>=RANGE_SHOTS||!onPlane(point))return null
 const scale=tolerance(tool)
 let nearest=null,best=Infinity
 for(const target of rangeTargets(round,timeSeconds)){
  if(!target.visible)continue
  const d=Math.hypot(point.x-target.x,point.z-target.z)
  if(d<=scale*target.r+1e-12&&d<best){
   nearest=target
   best=d
  }
 }
 return nearest
}

export function shootTarget(round,timeSeconds,point,tool='water'){
 if(round.shots>=RANGE_SHOTS)return null
 const t=seconds(timeSeconds),target=aimTarget(round,t,point,tool)
 const slot=target?.slot??0,valid=onPlane(point)
 const hp=target?--round.hp[slot-1]:0
 if(target)round.hits++
 const event=Object.freeze({
  shot:++round.shots,t,slot,hit:!!target,down:!!target&&hp===0,hp,
  name:target?.name??'',tool:tool==='star'?'star':'water',
  x:valid?point.x:null,z:valid?point.z:null,cx:target?.x??null,cz:target?.z??null
 })
 round.log.push(event)
 return event
}

// A receipt can be previewed repeatedly. The world transaction owns payment and redemption.
export function rangeRewards(round,owned=[]){
 const won=new Set(),reward={coins:0,snack:0,capsule:0,items:[],bonus:0}
 for(const e of round.log){
  if(!e.hit||!e.down||won.has(e.slot))continue
  won.add(e.slot)
  const prize=TARGETS[e.slot-1]
  reward.coins+=prize.coins??0
  reward.snack+=prize.snack??0
  reward.capsule+=prize.capsule??0
  if(e.tool==='star')reward.bonus+=prize.bonus??0
  if(prize.item){
   if(owned.includes(prize.item))reward.coins+=prize.duplicate??0
   else reward.items.push(prize.item)
  }
 }
 reward.coins+=reward.bonus
 return reward
}
