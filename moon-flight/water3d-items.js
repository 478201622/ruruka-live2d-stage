import {distance as dist} from './water3d-path.js'
import {kits} from './water3d-guns.js'
const {max,min,cos,sin,abs,hypot}=Math
export const items=[
 {id:'screen',name:'水帘伞',cd:10,hint:'正面挡三束水，持续 4 秒。双方都要绕到侧面。'},
 {id:'skates',name:'踏浪履',cd:8,hint:'3 秒内加速四成。被打中会停下来。'},
 {id:'scoop',name:'竹水勺',cd:6,hint:'水边先用勺，再按取水。动作缩短至 0.7 秒，仍会被打断。'},
 {id:'chime',name:'同心铃',cd:12,hint:'给自己和 7 米内看得见的队友套上 1.6 秒泡泡。'},
 {id:'froth',name:'缚足泡',cd:7,hint:'下一发命中会拖慢脚步 2.6 秒。冲刺能挣脱。'},
 {id:'flash',name:'流萤灯',cd:9,hint:'打断 9 米内看得见的红线。已射出的水仍会飞来。'}
]
export const item=id=>items.find(i=>i.id===id)
const gardenKey='moon.water3d.equipment.v1'
export function readGardenTool(){
 try{return item(localStorage.getItem(gardenKey))?.id??null}catch{return null}
}
export function storeGardenTool(id){
 if(id!==null&&!item(id))return false
 try{
   if(id===null)localStorage.removeItem(gardenKey)
   else localStorage.setItem(gardenKey,id)
   return true
 }catch{return false}
}
export function equip(s,stage){
 s.screens=[]
 for(const a of s.players){
  let id=null
  if(!a.id)id=s.tool
  else if(stage==='lantern')id=!a.team?'chime':'skates'
  else if(stage==='springs')id=a.team?'scoop':'skates'
  else if(stage==='passage')id=!a.team?'chime':a===s.players.find(b=>b.team)?'froth':'skates'
  else if(s.tool&&!stage)id=(!a.team?'chime':a.id===2?'skates':'froth')
  a.item=item(id)
  a.charge=a.boost=a.snare=a.primed=a.ladle=a.pulse=0
 }
}
function clear(s,a,b){
 return !s.area.surface.cast({...a,z:a.z+1.14},{...b,z:b.z+1.14},s.time)
}
function pulseTargets(s,a){
 return s.players.filter(b=>b.team!==a.team&&b.lock&&dist(a,b)<=9&&clear(s,a,b))
}
export function toolHint(s,a){
 if(!a.item)return ''
 if(a.fill)return '正在取水'
 if(a.item.id==='flash'&&!pulseTargets(s,a).length)return '等附近亮红线'
 if(a.item.id==='scoop'){
  if(a.water>=kits[a.kit].tank)return '水箱已满'
  if(!s.area.waterAt(a,s.time))return '到水边用勺'
 }
 if(a.item.id==='froth'&&!a.water)return '请先取水'
 return ''
}
export function activate(s,a){
 if(!a.item||a.charge>0)return
 const {id,cd}=a.item,reason=toolHint(s,a)
 if(reason){if(!a.id)s.events.push({type:'hint',id:0,msg:reason});return}
 if(id==='screen'){
  const dx=sin(a.yaw),dy=cos(a.yaw)
  const screen={x:a.x+dx*1.22,y:a.y+dy*1.22,z:a.z+1.09,dx,dy,
   left:4,hp:3,team:a.team,r:1.073}
  if(!clear(s,a,{...screen,z:a.z})){
   s.events.push({type:'hint',id:a.id,msg:'前面没有撑伞的空间'});return
  }
  s.screens.push(screen)
 }else if(id==='skates')a.boost=3
 else if(id==='scoop')a.ladle=4
 else if(id==='chime'){
  for(const b of s.players)if(b.team===a.team&&dist(a,b)<=7.01&&(a===b||clear(s,a,b))){
   b.guard=max(b.guard,1.6);b.pulse=.7
  }
 }else if(id==='froth')a.primed=5
 else if(id==='flash'){
  for(const b of pulseTargets(s,a)){b.lock=null;b.cool=max(1.07,b.cool);b.pulse=.49}
 }
 a.pulse=.77;a.charge=cd
 s.events.push({type:'item',id:a.id,tool:id,msg:id==='scoop'?'水勺就绪 · 再按取水':a.item.name})
}
export function tickItems(s,dt,input){
 for(const shield of s.screens)shield.left-=dt
 if(s.screens.length)s.screens=s.screens.filter(b=>b.hp>0&&b.left>0)
 for(const a of s.players){
  for(const k of ['charge','boost','snare','primed','ladle','pulse'])a[k]=max(0,a[k]-dt)
  if(!a.item||a.charge||a.fill)continue
  if(!a.id){
   if(input.tool&&!s.holdingTool)activate(s,a)
   continue
  }
  if(a.item.id==='scoop'&&a.water<kits[a.kit].tank&&
   (a.delivery||a.water===0)&&s.area.waterAt(a,s.time))activate(s,a)
  if(a.item.id==='chime'&&s.players.some(b=>b.team!==a.team&&b.lock&&b.lock.left<.39)&&
   dist(a,s.players[0])<6.9&&clear(s,a,s.players[0]))activate(s,a)
  if(a.item.id==='froth'&&a.lock)activate(s,a)
  if(a.item.id==='skates'&&a.motion>.4&&!a.lock&&s.tick>172)activate(s,a)
 }
 s.holdingTool=!!input.tool
}
export function strideFactor(a){
 return (a.boost?1.4:1)*(a.snare?.47:1)
}
export function screenHit(s,a,b){
 let nearest=null
 for(const wall of s.screens){
  if(wall.hp<=0||wall.left<=0)continue
  const {x,y,z,dx,dy,r}=wall
  const delta=(b.x-a.x)*dx+(b.y-a.y)*dy
  if(abs(delta)<1e-6)continue
  const t=((x-a.x)*dx+(y-a.y)*dy)/delta
  if(t<0||t>1||nearest&&t>=nearest.t)continue
  const q={x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t}
  if(hypot(q.x-x,q.y-y,q.z-z)>r)continue
  nearest={...q,t,wall,material:'bubble'}
 }
 return nearest
}
