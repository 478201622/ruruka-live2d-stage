// The card, prop and simulation all read the same equipment data.
export const kits=[
 {name:'薄荷双枪',bonus:'左右连发',color:'#55edcc',tone:[.038,.83,.57],tank:18,range:13.8,speed:19,r:.078,delay:.305,fan:[0],length:.237,gravity:3.7},
 {name:'流星长枪',bonus:'远射快弹',color:'#b6b5ff',tone:[.37,.31,1.11],tank:10,range:24,speed:32,r:.064,delay:.72,fan:[0],length:.501,gravity:2.1},
 {name:'金鱼花洒',bonus:'扇形三束',color:'#ffac79',tone:[1.25,.21,.068],tank:11,range:12.5,speed:17.6,r:.094,delay:.62,fan:[-.145,0,.145],length:.313,gravity:4.3},
 {name:'鲸鱼水炮',bonus:'重型水团',color:'#7ddfff',tone:[.069,.5,1.08],tank:9,range:16.5,speed:16.8,r:.256,delay:.86,fan:[0],length:.346,gravity:5.1}
]
const {sin,cos,max,min,atan2,hypot}=Math
export const nextHand=a=>a.kit===0&&a.shotCount%2?-1:1
export const heading=(a,b)=>atan2(b.x-a.x,b.y-a.y)
export const wrap=a=>atan2(sin(a),cos(a))
export const xyz=p=>[p.x,p.y,p.z]
export const clamp=(x,l=0,h=1)=>max(l,min(h,x))
export function weapon(a,hand=1,recoil=0,lower=0,cheer=0){
 const dual=a.kit===0,s=sin(a.yaw),c=cos(a.yaw)
 const along=(dual?.324:.274)-.029*recoil-.061*lower-.06*cheer
 const side=dual?hand*(.202+.045*lower+.151*cheer):.058+.028*lower+.031*cheer
 const grip={
  x:a.x+s*along+c*side,y:a.y+c*along-s*side,
  z:a.z+1.163+.016*recoil-.264*lower+.105*cheer
 }
 const yaw=(a.aimYaw??a.yaw)+hand*(lower*.15+(dual?.49:.08)*cheer)
 const pitch=(a.pitch||0)+recoil*.128-lower*.63+cheer*(dual?.67:.56)
 return barrel(a.kit,grip,yaw,pitch,hand,recoil)
}
export function barrel(kit,grip,yaw,pitch,hand,recoil){
 const k=kits[kit]
 const x=sin(yaw),y=cos(yaw),h=sin(pitch),v=cos(pitch)
 function point(t,l=.084,r=0){
  const d=t*v-l*h
  return {x:grip.x+d*x+r*y,y:grip.y+d*y-r*x,z:grip.z+t*h+l*v}
 }
 const outlet=i=>point(k.length,.084,kit===2?i*.064:0)
 return {point,grip,outlet,yaw,pitch,hand,press:recoil}
}
// Aim from each actual outlet, compensating for gravity at the chosen range.
export function aim(a,b){
 const hand=nextHand(a),k=kits[a.kit]
 const yaw=heading(a,b),pose=weapon({...a,aimYaw:yaw,pitch:0},hand)
 const x=b.x-pose.grip.x,y=b.y-pose.grip.y
 const d=max(.25,hypot(x,y)-k.length),t=min(d,k.range)/k.speed
 const z=b.z+1.026-pose.grip.z-.084+.5*k.gravity*t*t
 return {yaw:atan2(x,y),pitch:clamp(atan2(z,d),-.32,.23)}
}
export function jets(a,held){
 const k=kits[a.kit],hand=nextHand(a),gun=held||weapon(a,hand)
 return k.fan.map((spread,i)=>{
  const start=gun.outlet(i-((k.fan.length-1)/2)),yaw=gun.yaw+spread
  return {...start,start,id:a.id,team:a.team,kit:a.kit,hand,age:0,travel:0,
   dx:sin(yaw),dy:cos(yaw),rise:Math.tan(gun.pitch),range:k.range}
 })
}
export function trajectory(p,d){
 const k=kits[p.kit],t=d/k.speed
 return {x:p.start.x+p.dx*d,y:p.start.y+p.dy*d,z:p.start.z+p.rise*d-.5*k.gravity*t*t}
}
