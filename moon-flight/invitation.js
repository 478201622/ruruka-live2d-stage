// One standing invitation, identified entirely by local catalogue and landmark
// keys. Do not serialize runtime meshes, arbitrary positions or camera state.
import {angle,coords,flat,wrap} from './sim.js'

export const guestNames={anna:'Anna',fawn:'Lady Fawn',pixie:'Blue Pixie'}
export const guestStories={
 glow:['表参道','桥栏旁','灯刚离手时，影子还会在石板上跟几步。'],
 gate:['海上鸟居','鸟居前','从两根朱柱之间望过去，能看见海上的月亮。'],
 fireworks:['海上舞殿','舞台边','花火落下来之前，海面先亮了一下。'],
 parasol:['和伞参道','台阶上方','顺着伞下的缝隙看，花瓣比星星还多。'],
 wish:['花灯街','街口','笺纸沙沙响，好像有人在小声读愿望。'],
 chime:['太鼓桥','西桥头','风一过桥，三只铃就轮流应声。'],
 sakura:['霞樱汀','樱树旁','樱花沿着水边打转，连风都舍不得走。'],
 river:['月读川床','临水平台','河面把灯拉成细细一条，又被小鱼碰散了。']
}
const isKey=(catalog,key)=>typeof key==='string'&&Object.hasOwn(catalog,key)
const person=k=>isKey(guestNames,k),place=k=>isKey(guestStories,k)
const object=o=>o&&typeof o==='object'&&!Array.isArray(o)
function invalid(){throw Error('旅客邀约记录不完整，已保留当前世界')}
export const blankInvitation=()=>({v:1,current:null,memories:{}})
export function checkInvitation(data){
 if(data===undefined)return blankInvitation()
 if(!object(data)||data.v!==1||!object(data.memories))invalid()
 const {current}=data,memories={}
 if(current!==null&&(!object(current)||!person(current.key)||!place(current.site)))invalid()
 for(const [key,note] of Object.entries(data.memories)){
   if(!person(key)||!object(note)||!place(note.first)||note.wheel!==null&&!place(note.wheel))invalid()
   memories[key]={first:note.first,wheel:note.wheel}
 }
 return {v:1,current:current&&{key:current.key,site:current.site},memories}
}
export function updateInvitation(invitation,{action,key,site}){
 if(!person(key)||!place(site))invalid()
 const {current,memories}=invitation
 const same=current?.key===key&&current.site===site
 if(action==='invite')return same?invitation:{...invitation,current:{key,site}}
 if(!same)return invitation
 if(action==='dismiss')return {...invitation,current:null}
 const prev=memories[key]
 let note
 if(action==='greet'&&!prev)note={first:site,wheel:null}
 else if(action==='craft'&&prev&&!prev.wheel)note={...prev,wheel:site}
 else return invitation
 return {...invitation,memories:{...memories,[key]:note}}
}

// Two surveyed sites per landmark. Offsets are relative to the original view.
// Use the landing above the parasol stairs and the flat end of the drum bridge.
// The front of the drum platform and the fan dancer's folding screen occupy
// the original sightlines. Both alternates also work with festival stalls up.
const clearings={
 glow:[[5.75,0,0,1],[7.5,1.55,40,-1]],
 gate:[[3,1.7,0,1],[4.5,1.7,0,1]],
 fireworks:[[-.2,5.7,-40,1],[5.8,1.6,90,-1]],
 parasol:[[6.9,.4,0,1],[6.9,-1.1,0,1]],
 wish:[[-4,2.2,0,1],[-4,3.7,0,1]],
 chime:[[10.6,.2,0,1],[10.6,-1.3,-40,-1]],
 sakura:[[6,-1.35,-50,1],[4.5,-1.35,-70,1]],
 river:[[8.18,1.75,90,-1],[8.18,.25,90,-1]]
}
export const approachSpan=.46
export function guestStop(city,site,items=[]){
 if(!site||!place(site.id))return null
 const floor=([x,y])=>[x,y,city.height(x,y)]
 for(const [forward,right,turn,side] of clearings[site.id]){
   const p=floor(coords(site.p,site.yaw,forward,right)),yaw=wrap(site.yaw+turn)
   const front=floor(coords(p,yaw,1.36,1.08*side)),face=angle(front,p)
   const back=floor(coords(front,face,-approachSpan))
   const wind=floor(coords(front,yaw,-.11,.76*side))
   const points=[front,back,p,wind]
   if(points.some(v=>v[2]<=0||(city.cell(...v)>>10)<9)||!city.line(p,back))continue
   const blocked=items.some(i=>i.role!=='reserve'&&points.some(q=>
     i.z<q[2]+1.95&&i.z+i.size>q[2]-.1&&flat(q,[i.x,i.y])<Math.max(.72,Math.min(1.26,.32*i.size+.34))))
   if(!blocked)return {id:site.id,p,yaw,front,back,face,wind,side}
 }
 return null
}
