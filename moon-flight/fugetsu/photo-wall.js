// The album owns the pixels. World saves and their undo record only contain
// a layout of six opaque photo ids, even for a 4K exposure.
export const blankWall=()=>Array(6).fill('')
const idOK=id=>typeof id==='string'&&/^[\w-]{0,80}$/.test(id)
export function checkWall(wall,open){
 if(wall===undefined)return blankWall()
 const fail=()=>{throw Error('照片墙记录有误，原来的相框已保留')}
 if(!Array.isArray(wall)||wall.length!==6)fail()
 const ids=Array.from(wall)
 if(ids.some(id=>!idOK(id)))fail()
 const used=ids.filter(Boolean)
 if(used.length&&!open||used.length!==new Set(used).size)fail()
 return ids
}
export function placePhoto(ids,{index,photoId,before}){
 if(!Number.isInteger(index)||index<0||index>=6||!idOK(photoId)||
   ids[index]!==before||photoId===before)return ids
 const next=ids.slice(),from=photoId?ids.indexOf(photoId):-1
 if(from>=0)next[from]=before
 next[index]=photoId
 return next
}
export const board={x:85.765,y:5.568,z:2.694,w:2.23,h:1.33}
export const wallSpot={name:'風月間 · 照片墙',verb:'整理照片墙',yaw:90,p:[83.62,board.y,.48],aim:[board.x,board.y,board.z+.5]}
export function hitWall(eye,ray,depth=Infinity){
 if(ray[0]<.01)return -1
 const t=(board.x-eye[0])/ray[0]
 if(t<=0||t>depth+.075)return -1
 const u=.5-(eye[1]+ray[1]*t-board.y)/board.w,v=.5-(eye[2]+ray[2]*t-board.z)/board.h
 if(u<0||u>=1||v<0||v>=1)return -1
 // Six photo frames above the narrow row of 21 keepsakes.
 if(v>=837/916&&v<895/916){
   const index=Math.round((u*1536-768)/54)+10
   if(index>=0&&index<21)return 6+index
 }
 return Math.floor(u*3)+3*Math.floor(v*2)
}
export function stillInfo(e){
 if(!e?.thumb||e.temporary||e.video)return null
 return {id:e.id,where:e.where,site:e.site||({'海上鸟居':'gate','花灯街':'wish'})[e.where]||'',weather:e.weather||'',outfit:e.outfit||''}
}
