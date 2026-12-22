// Read the tabletop's own record. Returning to the fair never writes to it.
// A bell represents a finished layout, not a click on the travel button.
import {readBook,saveKey} from '../chimes-rules.js'
import {tables} from '../chimes-tables.js'
export {saveKey as bellKey}
const sorted=notes=>[...notes].sort((a,b)=>a-b).join('/')
export function songs(access=()=>globalThis.localStorage){
 let raw
 try{raw=access().getItem(saveKey)}catch{return []}
 const book=readBook(raw),list=[]
 for(const t of tables){
   const row=book.tables[t.id]
   if(!row||sorted(row.notes)!==sorted(t.bells.map(b=>b.note)))continue
   list.push({id:t.id,title:t.title,season:t.season,...row})
 }
 // The keeper replays the player's last table. Windows keep their own order.
 return list.sort((a,b)=>Number(a.id===book.last)-Number(b.id===book.last))
}
