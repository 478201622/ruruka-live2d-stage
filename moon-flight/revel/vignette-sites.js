// p is the walkable approach. aim is always the centre of the actual prop
// in metres, including for the two objects approached by free flight. Pitch
// is a suggested shoulder camera angle, not the flight stick input.
import {angle} from '../sim.js'
import {tideFloor,tideWorld} from './tide-sites.js'

export function vignetteSites(city){
 const here=(x,y)=>[x,y,city.height(x,y)]
 const sand=(u,v,h=0)=>tideWorld(u,v,tideFloor(u,v)+h)
 const spot=(id,p,aim,pitch=0)=>({id,p,aim,yaw:angle(p,aim),pitch})
 const carriage=here(2.42,137)
 return [
   spot('hat',here(-1.26,-13.92),[-3.97,-4.92,7.565],-21),
   spot('net',here(-35.46,43.48),[-37.044,43.51,7.092],8),
   spot('duet',here(40.02,29.38),[40.145,31.39,8.196],4),
   spot('bell',here(52.84,30.16),[52.848,28.214,8.316],-6),
   spot('mochi',here(79.8,32.32),[80.53,34.53,2.164],8),
   spot('count',here(1.11,22.52),[.84,26.514,8.957],-11),
   spot('shell',sand(33.14,.98),sand(34.52,.98,.166),23),
   spot('tanuki',here(80.51,15.6),[80.433,13.729,.963],17),
   spot('kite',here(-36,79.6),[-36,83.21,9.64],-16),
   spot('twins',here(6.46,34.91),[6.94,36.92,7.37],4),
   // Initial anchor only. The controller tracks the chosen live float
   // and passes its current p, yaw and p + 3.6 m for every subsequent view.
   {id:'float',p:carriage,aim:[carriage[0],carriage[1],carriage[2]+3.6],yaw:0,pitch:-11},
   spot('sketch',here(53.74,-11.81),[53.63,-10.29,1.723],8)
 ]
}

// A passer-by is a vertical capsule in the horizontal sightline to a prop.
// Compare against the height at the actual intersection, so people walking
// beneath a high lantern or on a lower street need not disappear. Include
// the small patch just behind the prop where a sleeve can poke through it.
function masks(p,eye,target,up,halfHeight,radius,shade){
 const dx=target[0]-eye[0],dy=target[1]-eye[1],d2=dx*dx+dy*dy
 if(d2>13.5*13.5)return false
 const x=p[0]-eye[0],y=p[1]-eye[1],along=x*dx+y*dy
 if(along<=0&&d2>.01)return false
 const u=d2<.01?1:Math.min(1,along/d2)
 const h=eye[2]+(target[2]+up-eye[2])*u-p[2]
 const margin=.12+halfHeight*u
 if(h< -margin||h>(shade?2.25:1.97)+margin)return false
 const width=(shade?.794:.399)+radius*u
 return (x-u*dx)**2+(y-u*dy)**2<width*width
}

// A parade may cross the lens on both the live view and the high-resolution
// shutter frame. Only leave a gap along the two subjects' view rays.
export function crossesPortrait(member,eye,walk){
 const subject=walk?.companionPortrait||walk?.speakerFoot||walk?.encounter?.aim
 const partner=walk?.companionFoot
 if(!walk?.p||!subject&&!partner)return false
 const p=member.p,wide=member.role==='float'||member.role==='lion'
 if(partner&&(Math.abs(partner[2]-p[2])<1.45&&Math.hypot(p[0]-partner[0],p[1]-partner[1])<(wide?1.54:.87)||
    masks(p,eye,partner,.98,.77,wide?1.2:.53,wide)))return true
 return subject&&masks(p,eye,subject,walk.encounter?.id==='tanuki'?0:1.07,.87,wide?1.3:.76,true)||
   masks(p,eye,walk.p,1.1,1,wide?1.42:.8,true)
}

// speakerFoot deliberately remains separate from companionPortrait; talking
// to a shopkeeper must not force the camera into the gift-photo workflow.
export function obscuresVignette(p,eye,frame,shade=false){
 const speaker=frame.walk?.speakerFoot
 if(speaker&&masks(p,eye,speaker,1.084,.756,.386,shade))return true
 const list=frame.vignettes
 if(!list?.length||frame.watch)return false
 for(const q of list){
   if(!q.aim)continue
   const wide=q.id==='twins'||q.id==='duet'||q.id==='kite'
   const tiny=q.id==='shell'&&q.phase!=='done'
   if(masks(p,eye,q.aim,0,tiny?.221:.518,wide?.674:tiny?.213:.407,shade))return true
 }
 return false
}
