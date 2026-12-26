// Only the local preset nearest its chosen clearing is resident on the GPU.
// A late load can finish after a teleport, an import, or a new invitation.
import {guestStop} from './invitation.js'
import {flat,rad} from './sim.js'

export function guestDisplay(city,world,load){
 let data,stop,mesh,anchor,request,warning='',wheel=false,elapsed=0
 function clear(){
   request?.abort()
   request=null
   mesh?.dispose()
   mesh=anchor=null;warning='';elapsed=0
 }
 function adopt(next){
   clear()
   mesh=next
 }
 function prepare(){
   if(anchor!==stop){
     mesh.meet(stop)
     anchor=stop
   }
   mesh.souvenir(wheel)
 }
 function locate(w,retry=false,companion){
   const {current,memories}=world.data.invitation
   if(!current||current.key===companion){
     if(request||mesh||warning)clear()
     data=stop=null
     return
   }
   const {key,site}=current
   if(data!==world.data){
     data=world.data
     const at=guestStop(city,w.list.find(s=>s.id===site),data.items)
     if(!at||stop?.id!==site||flat(stop.p,at.p)>.01)stop=at
     wheel=!!memories[key]?.wheel
     warning=''
   }
   if(!stop){
     if(request||mesh)clear()
     warning='会面处已被布景占用，可在八景旅伴里换地点'
     return
   }
   if(mesh&&mesh.actor.body3D!==key||request&&request.key!==key)clear()
   if(flat(w.p,stop.front)>(mesh||request?24:19)){
     if(request||mesh||warning)clear()
     return
   }
   if(mesh){prepare();return}
   if(request||warning&&!retry)return
   warning=''
   const next=request=new AbortController()
   next.key=key
   next.loading=load(key,next.signal).then(result=>{
     if(next!==request){result.dispose();return}
     mesh=result
     prepare()
   }).catch(()=>{
     if(next===request){
       clear()
       warning='旅客未到场，请在八景旅伴里重新赴约'
     }
   }).finally(()=>{if(next===request)request=null})
 }
 function hit(point){
   if(!mesh||!anchor)return null
   const i=mesh.actor,h=point[2]-i.z,flying=i.body3D==='pixie'
   if(wheel){
     const [x,y,z]=anchor.wind,yaw=anchor.yaw*rad
     const distance=(point[0]-x)*Math.sin(yaw)+(point[1]-y)*Math.cos(yaw)
     if(Math.abs(distance)<.11&&Math.hypot(point[0]-x,point[1]-y,point[2]-z-1.15)<.34)return {windmill:i}
   }
   if(h>(flying?.13:.055)&&h<i.size+(flying?.36:.12)&&
     flat(point,[i.x,i.y])<(flying?.58:.46))return i
   return null
 }
 return {
   locate,clear,adopt,hit,
   take(){
     const held=mesh
     mesh=null;clear();data=stop=null
     return held
   },
   get actor(){return anchor?mesh.actor:null},
   get loading(){return request?.loading},
   get warning(){return warning},
   step(dt,w){
     if(!anchor)return
     elapsed+=dt
     if(flat(w.p,anchor.front)>7&&elapsed<1/15)return
     mesh.step(elapsed,w.p);elapsed=0
   },
   react(type){if(anchor)mesh.react(type)},
   draw(s,f){if(anchor)mesh.draw(s,f)}
 }
}
