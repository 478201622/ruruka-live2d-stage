import {chart} from './charts.js'

export const windowSec=.145
export function offsetMs(value){
 return Number.isFinite(value)?Math.max(-150,Math.min(150,Math.round(value))):0
}
// A positive offset compensates for delayed sound. Apply it once to both
// the moving targets and the input clock, leaving the backing track alone.
export function calibrated(elapsed,offset){
 return elapsed-offsetMs(offset)/1000
}
export function judge(delta){
 // Tolerate sub-nanosecond floating point error at an inclusive edge.
 const error=Math.abs(delta)
 return error<=.075+1e-9?'perfect':error<=windowSec+1e-9?'great':'miss'
}
export function award(grade){
 if(grade==='S')return {coins:120,stamps:3,fans:2}
 if(grade==='A')return {coins:70,stamps:2,fans:1}
 if(grade==='B')return {coins:40,stamps:1,fans:0}
 return {coins:0,stamps:0,fans:0}
}

const accuracyFor=({perfect,great},total)=>(10*perfect+7*great)/(10*total)
export const scoreFor=(counts,total)=>Math.round(accuracyFor(counts,total)*1000000)
export function resultFor(stage,level,counts){
 const total=chart(stage,level)?.notes.length
 if(!total||!counts)return null
 const {perfect,great,miss,maxCombo}=counts
 if(![perfect,great,miss,maxCombo].every(n=>Number.isInteger(n)&&n>=0&&n<=total))return null
 const hits=perfect+great
 // Misses divide all hits into at most miss+1 consecutive runs.
 if(hits+miss!==total||maxCombo>hits||maxCombo*(miss+1)<hits)return null
 const accuracy=accuracyFor(counts,total)
 const grade=accuracy>=.94?'S':accuracy>=.8?'A':'B'
 return {stage,level,perfect,great,miss,maxCombo,total,score:scoreFor(counts,total),accuracy,grade}
}
export function validateResult(result){
 if(!result||typeof result!=='object')return false
 const expected=resultFor(result.stage,result.level,result)
 return !!expected&&expected.score>0&&Object.keys(expected).every(key=>result[key]===expected[key])
}
