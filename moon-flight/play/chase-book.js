// Only successful finishes leave a permanent record. Seats, replays and the
// festival opener are unlocked by the corresponding key in done.
export const setpieceRewards=Object.freeze({
 hat:Object.freeze({coins:45,snack:1}),crane:Object.freeze({coins:55}),
 owl:Object.freeze({coins:60}),koi:Object.freeze({coins:65}),
 whale:Object.freeze({coins:55,dango:1}),tea:Object.freeze({coins:70})
})
export const emptySetpieces=()=>({v:1,seq:0,done:{}})
const whole=n=>Number.isSafeInteger(n)&&n>=0
const time=n=>whole(n)&&n>0
const record=x=>x&&typeof x==='object'&&!Array.isArray(x)
const fail=()=>{throw Error('冒险计时记录不完整，已保留当前进度')}
const known=id=>typeof id==='string'&&Object.hasOwn(setpieceRewards,id)

export function checkSetpieces(raw){
 if(raw===undefined)return emptySetpieces()
 if(!record(raw)||raw.v!==1||!whole(raw.seq)||!record(raw.done))fail()
 const done={}
 let seq=0
 for(const [id,entry] of Object.entries(raw.done)){
   if(!known(id)||!record(entry))fail()
   const {best,count,last}=entry
   if(!time(best)||!time(last)||!whole(count)||!count||best>last||count===1&&best!==last)fail()
   done[id]={best,count,last}
   seq+=count
 }
 if(seq!==raw.seq)fail()
 return {v:1,seq,done}
}

export const goldCrane=ms=>time(ms)&&ms<=28000

// Use the sequence at the start of the commit. Repeated frames, failed
// retries and stale windows cannot mint a second first-clear reward.
export function settleSetpiece(purse,event){
 const state=purse.setpieces??emptySetpieces()
 if(event?.type!=='purse'||event.op!=='setpiece'||!known(event.id)||
    !time(event.ms)||event.seq!==state.seq||!whole(state.seq+1))return purse
 const {id,ms}=event,prior=state.done[id]
 const entry={best:Math.min(ms,prior?.best??ms),count:(prior?.count??0)+1,last:ms}
 const next={...purse,setpieces:{v:1,seq:state.seq+1,done:{...state.done,[id]:entry}}}
 if(prior)return next
 const {coins,snack=0,dango=0}=setpieceRewards[id]
 next.coins+=coins
 next.snack+=snack
 if(!whole(next.coins)||!whole(next.snack))return purse
 if(dango&&purse.parlor){
   const amount=purse.parlor.dango+dango
   if(!whole(amount))return purse
   next.parlor={...purse.parlor,dango:amount}
 }
 return next
}
