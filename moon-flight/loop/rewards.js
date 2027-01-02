// The show serial is shared by all stages. A replay of a stale finish cannot
// award money again. Tuning the offset is intentionally independent of it.
import {house} from '../sim/service.js'
import {requestDish} from '../sim/menu.js'
import {chart,encoreStamps} from '../rhythm/charts.js'
import {award,validateResult} from '../rhythm/judge.js'

export const musicBook=w=>w.rhythm||{v:1,shows:0,offsetMs:0,stamps:0,best:{}}
const whole=n=>Number.isSafeInteger(n)&&n>=0
const tuning=n=>Number.isInteger(n)&&Math.abs(n)<=150
const record=q=>q&&typeof q==='object'&&!Array.isArray(q)
const bad=()=>{throw Error('演出手帐无法读取，原来的印章已保留')}
export function checkMusic(raw){
 if(raw===undefined)return {}
 const {v,shows,offsetMs,stamps,best}=raw||{}
 if(v!==1||!whole(shows)||!tuning(offsetMs)||!whole(stamps)||stamps<shows||stamps>3*shows||!record(best))bad()
 const book={}
 let count=0,minStamps=0
 for(const [stage,difficulties] of Object.entries(best)){
   if(!record(difficulties)||!Object.keys(difficulties).length)bad()
   const rows={}
   for(const [level,q] of Object.entries(difficulties)){
     if(!chart(stage,level)||!whole(q?.score)||!q.score||q.score>1000000||
       q.grade!==(q.score>=940000?'S':q.score>=800000?'A':'B')||
       level==='encore'&&stamps<encoreStamps+award(q.grade).stamps)bad()
     rows[level]={score:q.score,grade:q.grade}
     minStamps+=award(q.grade).stamps
     count++
   }
   book[stage]=rows
 }
 if(count>shows||!count!==!shows||minStamps+shows-count>stamps)bad()
 return {rhythm:{v,shows,offsetMs,stamps,best:book}}
}
export function performanceReward(w,{op,seq,result,offsetMs}){
 const book=musicBook(w)
 if(op==='offset')return tuning(offsetMs)&&book.offsetMs!==offsetMs?{...w,rhythm:{...book,offsetMs}}:w
 if(op!=='finish'||seq!==book.shows||!validateResult(result)||
   result.level==='encore'&&book.stamps<encoreStamps)return w
 const {stage,level,grade,score}=result,{stamps,fans,coins}=award(grade)
 const records=book.best[stage]||{}
 const best=records[level]?.score>=score?book.best:{...book.best,[stage]:{...records,[level]:{score,grade}}}
 const rhythm={...book,shows:seq+1,best,stamps:book.stamps+stamps}
 const tea=house(w),from=tea.from||stage
 return {...w,rhythm,purse:{...w.purse,coins:w.purse.coins+coins},
   ...(tea.fans<fans?{teahouse:{...tea,fans,from,fanDish:tea.fanDish||requestDish(w,from)}}:{})}
}
