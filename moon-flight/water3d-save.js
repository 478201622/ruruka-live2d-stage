// Only the challenge journal belongs to this mode. The caller supplies a
// storage adapter so embedded and offline sessions have identical semantics.
import {stages,byId,nextStage} from './water3d-stages.js'
export const saveKey='moon.water3d.v1'
const empty=()=>({v:1,stars:{},resume:stages[0].id})
export function journal(read,write,emit){
 let data=empty(),durable=true
 const settled=new WeakSet()
 function open(id){
  const i=stages.findIndex(t=>t.id===id)
  return i===0||i>0&&!!data.stars[stages[i-1].id]
 }
 try{
  const old=JSON.parse(read(saveKey)||'null')
  if(old?.v===1){
   for(const t of stages){
    const rating=old.stars?.[t.id]
    if(!Number.isInteger(rating)||rating<1||rating>3||!open(t.id))break
    data.stars[t.id]=rating
   }
   data.resume=open(old.resume)?old.resume:stages.find(t=>!data.stars[t.id])?.id||stages.at(-1).id
  }else if(old)durable=false
 }catch{durable=false}
 function save(){
  if(durable)try{write(saveKey,JSON.stringify(data))}catch{durable=false}
 }
 return {
  get durable(){return durable},
  get resume(){return data.resume},open,
  stars:id=>data.stars[id]||0,
  select(id){
   if(!open(id))return false
   data.resume=id;save();return true
  },
  finish(game){
   const t=game.trial
   if(!t||game.winner!==0||!open(t.id)||settled.has(game))return
   if(!Number.isInteger(t.stars)||t.stars<1||t.stars>3)return
   settled.add(game)
   data.stars[t.id]=Math.max(t.stars,data.stars[t.id]||0)
   data.resume=nextStage(t.id)||t.id
   save()
   emit({mode:'water3d',id:t.id,title:byId(t.id).title,stars:t.stars})
  }
 }
}
export function localJournal(){
 return journal(k=>window.localStorage.getItem(k),(k,v)=>window.localStorage.setItem(k,v),
  detail=>window.dispatchEvent(new CustomEvent('moon:clear',{detail})))
}
