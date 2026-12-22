// The fair keeps only receipts. Routes, the scene, the camera roll and both
// water games keep their own saves and can still be launched independently.
export const fairKey='moon.fair.v1'
export const ribbons=['walk','flight','night','splash','water3d']
const modes=new Set(ribbons)
const isRow=row=>row&&modes.has(row.mode)
 &&typeof row.id==='string'&&row.id.length>0&&row.id.length<=64
 &&typeof row.title==='string'&&row.title.length>0&&row.title.length<=80
 &&Number.isInteger(row.stars)&&row.stars>=1&&row.stars<=3
const same=(a,b)=>a.mode===b.mode&&a.id===b.id
export const emptyPage=()=>({version:1,marks:[]})
function decode(raw){
 if(raw===null)return emptyPage()
 const page=JSON.parse(raw)
 if(page?.version!==1||!Array.isArray(page.marks)
     ||page.marks.length>512||!page.marks.every(isRow))throw Error('保留其他版本的灯册')
 const seen=new Set()
 for(const m of page.marks){
   const k=m.mode+'/'+m.id
   if(seen.has(k))throw Error('保留已有的重复灯记')
   seen.add(k)
 }
 return page
}
export function addMark(page,detail){
 if(!isRow(detail))return page
 const index=page.marks.findIndex(m=>same(m,detail))
 if((index<0&&page.marks.length>=512)||(index>=0&&page.marks[index].stars>=detail.stars))return page
 const {mode,id,title,stars}=detail,marks=page.marks.slice()
 marks[index<0?marks.length:index]={mode,id,title,stars}
 return {...page,marks}
}
export function summarize({marks}){
 return ribbons.map(mode=>{
   const list=marks.filter(r=>r.mode===mode)
   return {mode,count:list.length,stars:list.reduce((s,r)=>s+r.stars,0),list}
 })
}
export function ledger(access=()=>globalThis.localStorage){
 let safe=true,latest=emptyPage()
 function refresh(){
   if(safe)try{latest=decode(access().getItem(fairKey))}
   catch{safe=false}
   return latest
 }
 function collect(events){
   const old=refresh()
   const page=events.reduce(addMark,old)
   if(page===old)return false
   latest=page
   if(safe)try{access().setItem(fairKey,JSON.stringify(page))}
   catch{safe=false}
   return true
 }
 refresh()
 return {refresh,collect,get current(){return latest},get saved(){return safe}}
}
