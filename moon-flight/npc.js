// World NPC roles. Built-in shopkeepers are referenced by a stable catalog key.
// Their meshes and textures never need to be copied into the player's save.
import {flat,clamp,rad,smooth} from './sim.js'
export const defaultKeeper='hiakari-inori'
export const hosts={
 arch:['Arch-chan','2.3','蓝帽与星光'],
 'hiakari-inori':['绯灯祈','28.0','狐尾与铃声'],
 'kirishima-mio':['雾岛澪','4.6','海风与水手领'],
 ds:['大肥鱼','2.4','蓝鲸与茶点'],
 star_lan:['Star Lan','15.8','银发与星纱'],
 tml:['TML','2.3','白发与雏菊']
}
export const windowSeat=[79.72,10.94]
export const atWindow=i=>Math.hypot(i.x-windowSeat[0],i.y-windowSeat[1])<.63
export const inRoom=i=>Math.hypot(i.x-81.28,i.y-9.72)<3.16&&Math.abs(i.z-.48)<.8
export const guestLine='刚从桥上过来，风里还带着花香。'
export const pos=i=>[i.x,i.y,i.z]
export const builtin=(key,city)=>({
 id:'host.'+key,name:hosts[key][0],role:'keeper',model:key,
 x:windowSeat[0],y:windowSeat[1],z:city.height(...windowSeat),size:1.7,yaw:null
})
export function nearby(w,i,reach){
 if(!i||i.rhythm?.passage?.visibility<.72)return false
 const p=pos(i)
 return flat(w.p,p)<=reach&&Math.abs(w.p[2]-i.z)<1.05&&(w.sky?.city||w.city).line(w.p,p)
}
// Intersect the picked scene depth with the actual rendered billboard. Occluders
// and transparent texels don't have this depth, unlike a screen-space box.
export function hitsNPC(i,point,width,yaw,heightScale=1){
 const a=(i.yaw??yaw)*rad,dx=point[0]-i.x,dy=point[1]-i.y,h=point[2]-i.z
 return h>.035&&h<i.size*heightScale+.02&&Math.abs(dx*Math.cos(a)-dy*Math.sin(a))<=width*.5+.02&&
   Math.abs(dx*Math.sin(a)+dy*Math.cos(a))<.055
}
const wave=(time,start,duration)=>Math.sin(Math.PI*clamp((time-start)/duration,0,1))**2
export function expression(t,scene='idle',age=0,look=0){
 const {sin,cos,min,abs}=Math
 const a=Math.max(0,age),gain=smooth(a/.26)*(1-smooth((a-2.6)/1.15))
 const gift=scene==='gift',again=scene==='return',hello=scene==='hello'
 const bow=gift?wave(a,.36,2.04):hello?.43*wave(a,.06,1.48):0
 const delight=again?wave(a,.1,2.23):0,surprise=gift?wave(a,0,.88):0
 const warm=gift||again?1:hello?.36:scene==='reply'?.55:0
 const smile=warm*(.22+.78*gain)
 const blink=min(1,abs(t%4.2-2)*8)
 const eyes=min(blink,1-1.17*bow*(gift?1:.52))
 const x=4.2*sin(.94*t)+look*15+gain*(again?-8*sin(a*4.4):hello?-5:0)
 const y=3.5*cos(.72*t)-bow*26+surprise*12+delight*5
 const z=2.8*sin(1.21*t)+(hello?10*gain:again?-15*delight+5*sin(a*5)*gain:-6*bow)
 return {x,y,z,bodyX:x*.37,bodyY:-9*bow+2*surprise,bodyZ:z*.43,
   left:clamp(eyes-(again?1.25*wave(a,.5,.81):0),0,1),right:clamp(eyes,0,1),
   smile,blush:gift?.94*gain:again?.45*gain:0,brow:surprise*.9+gain*.33-bow*.45,
   mouth:scene!=='idle'&&a<3.2?(.06+.42*sin(a*12)**2)*smooth((3.2-a)/.55)+.22*surprise:0,
   gaze:look*.65+.11*sin(t*.85),breath:.5+.43*sin(2.2*t)}
}
