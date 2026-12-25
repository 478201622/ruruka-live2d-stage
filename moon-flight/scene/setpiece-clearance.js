import {smooth} from '../sim.js'

// Only the school following the original high tide trajectory crosses the
// new torii seat. Each fish retains its timing, orientation, lateral spacing
// and wake. Within the approach to the torii the school rises together and
// fans back out beyond it. The raw asset and original track remain intact.
const reserved=new WeakMap()

function divert(source,kind){
 const raw=source.track
 if(!raw?.length)return source
 const lead=kind===1?24:kind===2?14:8
 let copy=null
 for(let i=0;i<raw.length;i+=6){
   const x=Math.abs(raw[i]-1),y=Math.abs(raw[i+1]+72),h=raw[i+2]
   if(x>=lead+15||y>=19||h<4||h>=28)continue
   const w=smooth((lead+15-x)/15)*smooth((19-y)/12)
   const lift=kind===1?5.72:Math.max(1.6,17.359-.812*h,13.461-.524*h)
   if(!copy)copy=raw.slice()
   copy[i+2]=h+w*lift
 }
 return copy?{...source,track:copy}:source
}

export function reserveSetpieceSeats(life,data){
 if(!life?.models?.length)return
 const on=data?.site?.id==='owl'||data?.site?.id==='koi'||data?.seats?.some(q=>q?.id==='owl')
 const previous=reserved.get(life)
 if(!on){
   if(!previous)return
   for(const [b,prior,held] of previous)if(b.path===held)b.path=prior
   reserved.delete(life)
   return
 }
 if(previous)return
 const restore=[]
 for(const b of life.models){
   if(!b.path||b.kind<1||b.kind>3)continue
   const path=b.path.map(p=>divert(p,b.kind))
   if(path.some((p,i)=>p!==b.path[i])){
     restore.push([b,b.path,path])
     b.path=path
   }
 }
 reserved.set(life,restore)
}
