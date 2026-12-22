import {seat,serve,receipt} from './treats-rules.js'
import {guests} from './treats-data.js'

export const saveKey='moon.treats.v1'

function decode(raw){
 if(typeof raw!=='string'||raw.length>65536)return null
 try{
  const data=JSON.parse(raw)
  return data?.version===1?data:null
 }catch{return null}
}

function replay(last){
 if(!Number.isInteger(last?.index)||!Array.isArray(last.turns)||last.turns.length!==3)return null
 let s=seat(last.guestId,last.index)
 for(const move of last.turns){
  if(!s||!Array.isArray(move)||move.length!==3)return null
  s=serve(s,move.slice(0,2),move[2])
 }
 return s
}

// Public tea-room interface. Reading a raw string never touches the DOM,
// storage or audio. Only reconstruct the last three actual divisions.
export function readLastTreats(raw){
 return receipt(replay(decode(raw)?.last))
}
const count=n=>Number.isSafeInteger(n)&&n>0&&n<1e9?n:0
const moves=s=>({guestId:s.guestId,index:s.index,turns:s.turns.map(t=>[...t])})

export function readBook(raw){
 const data=decode(raw)
 const played=replay(data?.last)
 const book={version:1,taught:data?.taught===true,last:played?moves(played):null,guests:{}}
 for(const g of guests){
  const r=data?.guests?.[g.id]
  if(count(r?.plays)&&Number.isInteger(r.index)&&g.menus[r.index]){
   book.guests[g.id]={plays:r.plays,both:Math.min(r.plays,count(r.both)),index:r.index}
  }
 }
 return book
}

export function recordMeal(book,s){
 const result=receipt(s)
 if(!result)return book
 const {guestId:id,index}=s
 const row=book.guests[id]
 const stats={plays:(row?.plays||0)+1,both:(row?.both||0)+Number(result.guestWish&&result.playerWish),index}
 return {version:1,taught:true,last:moves(s),guests:{...book.guests,[id]:stats}}
}
