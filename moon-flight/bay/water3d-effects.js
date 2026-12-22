import {festivalProps} from './water3d-festival.js'
import {paint} from './water3d-mesh.js'
import {sprayEffects} from './water3d-jets.js'
import {warning} from './water3d-rules.js'
import {xyz} from './water3d-guns.js'
const {sin,cos,min,max,PI}=Math
const {ivory,ink,gold,wood,warm}=paint
const blue=[.037,1.54,2.62],red=[2.34,.202,.325]
function lantern(d,x,y,z,c){
 d.tube(x,y,z,.056,.43,ink)
 d.ball(x,y,z+.23,.137,.137,.164,c,5)
 for(const h of [.084,.376])d.tube(x,y,z+h,.098,.036,gold,3)
}
export function stalls(d,area){
 for(const {x,y,z,span} of area.spec.exits){
  for(const sign of [-1,1]){
   const u=x+sign*(span+.36)
   d.rod([u,y,z-.13],[u,y,z+1.13],.032,wood)
   lantern(d,u,y,z+.97,sign>0?[.16,1.45,2.17]:[2.78,.47,.21])
   for(let j=0;j<4;j++)d.box(u,y,z+.82-.14*j,.16,.028,.122,j%2?ivory:[.036,.41,.56])
  }
 }
 for(const w of area.wells)if(w.type==='tub'){
  const {x,y,r,floor:h,z}=w
  d.tube(x,y,h+.217,r-.008,.48,[.241,.104,.038])
  for(let i=0;i<20;i++){
   const a=i*PI/10
   d.box(x+(r-.02)*sin(a),y+(r-.02)*cos(a),h+.281,.125,.036,.61,
    i%3?[.462,.218,.075]:[.553,.294,.122],2,a)
  }
  for(const t of [.067,.435,.559])d.ring(x,y,h+t,r+.002,t>.5?.014:.021,t>.5?gold:ink,3,20)
  for(const j of [-1,1]){
   d.rod([x+j*r,y,h+.398],[x+j*r,y,z+.145],.029,wood)
   d.ball(x+j*r,y,z+.127,.038,.04,.038,gold)
  }
  d.tube(x,y,z-.021,r-.032,.045,[.049,.577,.89],1)
  // Shallow brass dipper hanging against one stave.
  d.rod([x-.163,y-r-.034,h+.037],[x+.122,y-r-.038,z+.08],.019,gold,3)
  d.rod([x+.12,y-r-.07,z+.08],[x+.12,y-r+.006,z+.08],.084,gold,3)
  d.rod([x+.12,y-r-.073,z+.08],[x+.12,y-r-.069,z+.08],.069,[.37,.174,.046])
 }
}
function ripples(d,g,f,t){
 const s=f.state
 for(const w of s.area.wells){
  const {x,y,z}=w
  if(w.type==='spring')g.ball(x,y,z+.003,.389,.389,.011,[.11,.819,1.12,.54],1)
  for(let i=0;i<2;i++){
   const k=(t*.56+.5*i)%1
   g.ring(x,y,z+.014,.04+.31*k,.007,[.55,1.85,2.21,.92*(1-k)],0,21)
  }
  for(let i=0;i<4;i++){
   const a=t*.9+PI/2*i
   const r=.245+.038*cos(4*a)
   d.drop(x+r*sin(a),y+r*cos(a),z+.028,.009+.006*sin(3*t+i),ivory)
  }
 }
 if(s.winner!=null)return
 for(const a of s.players){
  if(a.dash>0)for(let i=0;i<11;i++){
   const k=i*.097
   d.drop(a.x-a.dashX*k+(i%2?.12:-.12),a.y-a.dashY*k,a.z+.08+.21*sin(i*t)**2,.055*(1-k),ivory,4)
  }
  if(!a.fill)continue
  const {w,elapsed}=a.fill
  for(let i=0;i<3;i++){
   const u=(elapsed*1.9+i/3)%1
   g.ring(w.x,w.y,w.z+.022,u*(w.type==='shore'?.83:.388),.014,[...blue,1-u])
   d.drop(w.x+.17*cos(9*u),w.y+.17*sin(9*u),w.z+.04+.18*sin(u*PI),.021,ivory,4)
  }
 }
}
export function effects(d,g,f,t){
 const s=f.state
 ripples(d,g,f,t)
 if(s.winner!=null){
  for(const a of s.players)if(a.team===s.winner){
   for(let j=0;j<29;j++){
    const u=f.finish*1.08-j*.0085
    if(u<0||u>1)continue
    const v=PI*2*j/29+u*.55,r=.27+u*.95
    const rise=1.08+u*(4.64+.69*sin(j*2.183))-5.3*u*u
    if(rise>.02)d.drop(a.x+r*sin(v),a.y+r*cos(v),a.z+rise,.032*(1-u),j%3?ivory:gold,4)
   }
  }
  return
 }
 festivalProps(d,g,s,t)
 for(const a of s.players)if(a.lock&&a.team){
  const k=1-a.lock.left/a.lock.delay
  const c=[...paint.red,.62+.33*sin(30*t)**2]
  for(const points of warning(s,a)){
   for(let j=1;j<points.length;j++)g.rod(xyz(points[j-1]),xyz(points[j]),.012+.013*k,c,0)
   const b=points.at(-1)
   d.ball(b.x,b.y,b.z,.04,.04,.04,red,0)
  }
 }
 sprayEffects(d,g,s.shots,f.splashes,t)
}
