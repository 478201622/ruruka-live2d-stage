import {angle,clamp,flat,rad,wrap} from '../sim.js'

// The model faces +Z, with its local +X pointing to the player's left.
// Work on a fresh head/iris layer so reflection, still and movie passes
// can share a frozen recital without accumulating successive rotations.
export function lensGaze(key,p,yaw,eye,size=1){
 const src=key?.pose,head=src?.Head
 if(!head||head.q)return key
 const body=src.Body||{},pose={...src}
 const level=p[2]+size*(.49+(body.t?.[1]||0))
 const bearing=wrap(yaw-angle(p,eye))*rad-(body.y||0)
 const pitch=Math.atan2(level-eye[2],flat(p,eye))-(body.x||0)
 const dx=clamp(bearing-(head.y||0),-.43,.43)
 const dy=clamp(pitch-(head.x||0),-.155,.155)
 const x=(head.x||0)+dy*.77,y=(head.y||0)+dx*.87
 pose.Head={...head,x,y}
 const opened=1-(key.blink||0)
 const right=.0043*opened*clamp((bearing-y)*3.7,-1,1)
 const up=-.00245*opened*clamp((pitch-x)*4.3,-1,1)
 for(const s of [-1,1]){
   const id=s<0?'11_iris_L':'12_iris_R'
   pose[id]={...src[id],t:[right,up,-s*.31*right]}
 }
 return {...key,pose}
}
