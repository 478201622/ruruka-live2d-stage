import {footpaths,distance} from './water3d-path.js'
import {wetTag} from './water3d-surface.js'

const {cos,sin,abs,min,max,PI}=Math
const circle=(p,angle,d)=>({x:p.x+sin(angle)*d,y:p.y+cos(angle)*d})
export const sakura={
 id:'sakura',name:'霞樱汀',bounds:[58,19,103,65],bamboo:true,
 pages:['bay','main-garden','fine-garden'],
 entry:{x:81.28,y:27.18,yaw:0},
 companions:[{x:80.54,y:31.53},{x:82.47,y:32.6},{x:78.79,y:33.48}],
 // The only connections to the rest of the world are the two bridge mouths.
 // The banks themselves are bounded by the original walkable cells.
 inside({x,y},roam=false){
  if(x<62.25||x>98.8||y<22||y>59.3)return false
  if(y>55.65&&abs(x-87.99)>1.78)return false
  return roam||y>=27.6&&(y<=52.45||abs(x-87.99)>1.78)
 },
 exits:[{x:81.28,y:27.6,z:1.08,span:1.57},{x:87.99,y:52.45,z:.95,span:1.66}],
 wells:[
  {name:'竹泉石钵',type:'spring',x:79.59,y:37.715,r:.54},
  {name:'绯伞水桶',type:'tub',x:71.92,y:42.86,r:.42},
  {name:'东岸水桶',type:'tub',x:89,y:46.8,r:.42}
 ],
 shores:[[74.6,28.6],[88,28.6],[92.4,37.2],[96,44.4],[92,52.2],[82.6,54.8],[73.6,53],[67.6,50.2],[67,33.2]]
}
function tub(surface,w){
 const p=(i,z,r=w.r)=>[w.x+r*sin(PI*i/10),w.y+r*cos(PI*i/10),z]
 const h=w.z+.046
 for(let i=0;i<20;i++){
  const a=p(i,w.floor),b=p(i+1,w.floor),c=p(i+1,h),d=p(i,h)
  surface.add(a,b,c,900);surface.add(a,c,d,900)
  surface.add(p(i,w.z),p(i+1,w.z),[w.x,w.y,w.z],wetTag)
 }
}
export function prepareArea(city,surface,spec=sakura){
 const wells=spec.wells.map((s,i)=>{
  const w={...s,id:i}
  if(w.type==='tub'){
   const h=city.height(w.x,w.y)
   w.floor=surface.cast({...w,z:h+.24},{...w,z:h-.24})?.z??h
   w.z=w.floor+.54
   tub(surface,w)
  }else{
   const top=surface.cast({...w,z:1.35},{...w,z:.7})
   if(top?.tag!==wetTag)throw Error('石钵水位缺失')
   w.z=top.z
  }
  return w
 })
 const triangles=surface.seal()
 const nav=footpaths(city,spec,wells.map(w=>({...w,r:w.r+.305})))
 const height=p=>city.height(p.x,p.y)
 const position=p=>({...p,z:height(p)})
 // A clear reach from the waist to actual open water, plus a shoulder
 // clearance check. This rejects high banks, the next floor and railings.
 function canDraw(a,w,time=0){
  if(!w||!Number.isFinite(a.z)||!nav.valid(a)||abs(height(a)-a.z)>.15)return false
  const shore=w.type==='shore',d=distance(a,w)
  if(d>(shore?1.13:w.r+1.02)||abs(a.z-w.z)>(shore?.88:.74))return false
  const {x,y,z}=w
  const top=surface.cast({x,y,z:z+.075},{x,y,z:z-.05},time)
  if(top?.tag!==wetTag||abs(top.z-z)>.02)return false
  if(shore&&(city.solid(x,y,-.06)||city.height(x,y)>.1))return false
  return !surface.cast({...a,z:a.z+.89},{x,y,z:z+.065},time)&&
         !surface.cast({...a,z:a.z+1.16},{x,y,z:z+.33},time)
 }
 // Every low, exposed bank is usable. Navigation markers are only hints.
 function shoreAt(a,t=0){
  if(a.z>.88)return null
  for(let i=0;i<20;i++){
   const angle=i*PI/10
   const p=circle(a,angle,1.08)
   if(city.solid(p.x,p.y,-.06)||city.height(p.x,p.y)>.1)continue
   const w={...p,z:0,type:'shore',name:'河沿'}
   if(canDraw(a,w,t))return w
  }
  return null
 }
 function waterAt(a,t=0){
  for(const w of wells)if(distance(a,w)<1.6&&canDraw(a,w,t))return w
  return shoreAt(a,t)
 }
 const stations=[]
 function station(w,spots){
  spots=spots.filter(p=>nav.near(p,.9,true))
  if(spots.length)stations.push({w,spots})
 }
 for(const w of wells){
  const spots=[]
  for(let i=0;i<12;i++){
   const p=position(circle(w,i*PI/6,w.r+.68))
   if(canDraw(p,w)&&canDraw(p,w,8.5))spots.push(p)
  }
  station(w,spots)
 }
 for(const [x,y] of spec.shores){
  const spots=[]
  for(let i=0;i<=32;i++){
   const p=position(circle({x,y},i*PI/8,i===0?0:i<=16?.24:.48))
   if(!nav.valid(p)||!shoreAt(p)||spots.some(s=>distance(p,s)<.35))continue
   spots.push(p)
  }
  if(spots.length)station(shoreAt(spots[0]),spots)
 }
 function guide(a,others=[],skip=null,well=null){
  let best=null,price=Infinity
  const choices=stations.filter(s=>well==null||s.w.id===well).flatMap(s=>s.spots.map(p=>{
   const crowd=others.reduce((cost,b)=>cost+(distance(p,b)<1.12?4:0)+(b.goal&&distance(p,b.goal)<1.32?6:0),0)
   const penalty=crowd+(skip&&distance(skip,p)<1?8:0)
   return {p,penalty,near:penalty+distance(a,p),name:s.w.name}
  })).sort((a,b)=>a.near-b.near)
  for(const {p,penalty,near,name} of choices){
   if(near>=price)break
   const route=nav.route(a,p)
   if(!route)continue
   let d=0,at=a
   for(const q of route){d+=distance(at,q);at=q}
   if(d+penalty<price){
    best={name,goal:p,route,d};price=d+penalty
   }
  }
  return best
 }
 return {spec,city,nav,surface,triangles,wells,stations,position,height,canDraw,waterAt,guide}
}
