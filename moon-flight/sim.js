// All distances are metres in Moon Bay's original Z-up world.
// Paths are integrated once. The flight, rewind and playback read the sampled path.
export const PI=Math.PI, rad=PI/180
export const mix=(a,b,t)=>a+(b-a)*t
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
export const smooth=t=>(t=clamp(t,0,1),t*t*(3-2*t))
export const blend=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)]
export const add=(a,b,s=1)=>[a[0]+b[0]*s,a[1]+b[1]*s,a[2]+b[2]*s]
export const sub=(a,b)=>add(a,b,-1)
export const norm=a=>Math.hypot(...a)
export const unit=a=>{const d=norm(a)||1;return a.map(x=>x/d)}
export const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
export const flat=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export const wrap=y=>((y%360+540)%360)-180
export const angle=(a,b)=>Math.atan2(b[0]-a[0],b[1]-a[1])/rad
export const tilt=(a,b)=>Math.atan2(b[2]-a[2],flat(a,b))/rad
export const forward=y=>[Math.sin(y*rad),Math.cos(y*rad),0]
export const coords=(p,yaw,along,right=0,up=0)=>[p[0]+Math.sin(yaw*rad)*along+Math.cos(yaw*rad)*right,p[1]+Math.cos(yaw*rad)*along-Math.sin(yaw*rad)*right,p[2]+up]
export function random(seed){
 let a=seed>>>0
 return ()=>{a+=0x6D2B79F5;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296}
}
export const courses=[
 {name:'海上鸟居',tag:'初航',hue:'sea',origin:[0,-16,5.15],yaw:180,
  stops:[['表参道',[0,-26,5.18]],['海上鸟居',[0,-68.1,5.32]],['海上舞殿',[0,-82,5.32]]],
  tip:'沿海面直飞，穿过朱门下方，飞到舞殿。',
  bells:[[0,-27,5.18],[6.6,-26.4,7.96],[-8.9,-30,2.25],[0,-38.8,6.9],[-6.8,-41,10.5],[9.2,-42,2.5],[14.1,-50.6,5.7],[-12.1,-49.9,3.15],[1.3,-51.7,4.88],[7.4,-59,9.9],[-5,-60.9,5.04],[0,-65.5,5.3],[0,-62.2,15.6],[-14,-66,8.5],[15,-67,4.5]]},
 {name:'樱汀川床',tag:'转弯',hue:'pink',origin:[52.4,-26,6.25],yaw:16,
  stops:[['月读川床',[57.77,-11.2,8.6]],['樱汀桥',[81.28,21.78,13]],['霞樱汀',[76.04,37.28,12.85]]],
  tip:'沿水道向右转，飞过桥再向左转进樱林。',
  bells:[[53.2,-15,7.4],[60.5,-20,2.57],[47.1,-13.75,9.93],[61,-7,10.9],[51,-2,5.22],[70.4,-9,12.93],[68.2,1,5.79],[56.24,10.3,11.5],[66.7,13.9,8.7],[78.3,8.1,11],[62.55,22.2,15.6],[76.4,22.6,9.3],[83,30.8,13],[67.7,34.1,11.9],[91.8,34.47,9.9]]},
 {name:'花灯街',tag:'高差',hue:'gold',origin:[0,-17.4,7.2],yaw:0,
  stops:[['和伞参道',[0,4.6,16]],['花灯街',[0,31,13.5]],['月夜见中门',[0,50.2,22.6]]],
  tip:'越过牌楼，沿街飞向高处的中门。',
  bells:[[0,-5.52,7.19],[6.8,-7.57,12.1],[-7,-6,4.5],[0,6.3,6.8],[-6.3,4.9,16.7],[5.6,7.4,17.8],[.5,18,8.96],[9.61,20.1,12.12],[-10.82,17.3,12.7],[0,31.26,8.56],[-9.9,31.25,16.47],[9.88,32.4,16.9],[2,43.18,13.7],[-6.9,46,15.78],[7.7,53.1,22.5],[-3,57.48,23.45],[.3,62.3,18.4]]}
]
export const cards={
 feather:{name:'流羽',color:'#81eee3',range:13,lift:0,bow:.63,tip:'平稳滑翔，适合瞄准地标',verb:'滑翔'},
 rise:{name:'云阶',color:'#b9a6ff',range:12,lift:6.4,bow:1.46,tip:'额外升高 6 米，越过屋檐',verb:'爬升'},
 tide:{name:'掠潮',color:'#8fd7ff',range:16,lift:-4.9,bow:-2.25,tip:'先俯冲，再沿水面滑行',verb:'俯冲'},
 comet:{name:'流光',color:'#ffd58a',range:19,lift:0,bow:.19,tip:'高速直飞，适合远距离',verb:'疾行'},
 curl:{name:'弦月',color:'#ffa7ca',range:13,lift:0,bow:.45,tip:'侧弯 5 米，再折回原方向',verb:'绕行'},
 lotus:{name:'花返',color:'#f8abfa',range:14,lift:1,bow:6.35,tip:'跨过高处，落回相近高度',verb:'跃过'}
}
export const devices={
 boost:{name:'加速环',color:'#74ecff',tip:'越早放，飞得越远',n:2},
 spring:{name:'弹射莲',color:'#ffaccf',tip:'触发后向上弹起，晚放抬高落点',n:2},
 magnet:{name:'引力星',color:'#ffda8b',tip:'在机关周围 6 米吸取星铃',n:1}
}
export const bellRadius=1.86, gateRadius=3.32
export function hand(seed,n){
 // A dependable all-rounder, a vertical option and one free draw.
 const rng=random(seed+n*731)
 const high=['rise','tide','lotus'][Math.floor(rng()*3)]
 const pool=['rise','tide','comet','curl','lotus','comet','curl'].filter(k=>k!==high)
 return ['feather',high,pool[Math.floor(rng()*pool.length)]]
}
export function clear(city,p){
 const [x,y,z]=p
 if(x< -108||x>108||y< -103||y>245||z>62||z<.94)return false
 if(!city)return true
 // Conservative body capsule. Flight centre is at the waist; voluminous
 // ribbons are decorative. The city grid has cells only 12.5 cm across.
 for(let i=-1;i<=1;i++){
   const zz=z+i*.57,r=i===0?.39:.25
   if(city.solid(x,y,zz)||city.solid(x-r,y,zz)||city.solid(x+r,y,zz)||
     city.solid(x,y-r,zz)||city.solid(x,y+r,zz))return false
 }
 return !city.solid(x,y,z+.88)&&!city.solid(x,y,z-.89)
}
export function makeBoard(city,id=0,seed=27){
 const course=courses[id],rand=random(seed)
 const bells=course.bells.map((home,i)=>{
   let p=home.slice()
   if(i!==0&&seed!==27){
     p=[home[0]+(rand()-.5)*3.8,home[1]+(rand()-.5)*2,Math.max(2.05,home[2]+(rand()-.5)*3.2)]
   }
   for(let j=0;j<32&&!clear(city,p);j++)p[2]+=.45
   return {id:i,p}
 })
 const stops=course.stops.map(([name,p],index)=>({
   id:-1,index,name,p,yaw:angle(index?course.stops[index-1][1]:course.origin,p)
 }))
 return {city,id,seed,course,bells,stops,gate:stops.at(-1)}
}
export function initial(board){
 const {course}=board
 return {p:[...course.origin],yaw:course.yaw,turn:0,score:0,reached:0,found:[],combo:0,distance:0,status:'plan',
    stock:Object.fromEntries(Object.entries(devices).map(([id,d])=>[id,d.n]))}
}
export function legal(board,s){return hand(board.seed,s.turn)}
export const focus=(board,s)=>board.stops[s.reached]
// Behind a wall is not an arrival. The body clearance check has already
// accepted the current sample. Check line of sight to the landmark, too.
function arrives(city,p,stop){
 const d=dist(p,stop.p)
 if(d>gateRadius)return false
 if(city)for(let k=.1;k<d;k+=.1)if(city.solid(...blend(p,stop.p,k/d)))return false
 return true
}
// A mixed pair converts the first card's motion into a modifier for the second.
export function resonance(s,m,linked){
 if(!links(s,m,linked))return null
 if(['feather','comet'].includes(s.last))return {name:'顺风',tip:'第二段多飞 4 米',span:4}
 if(['curl','tide'].includes(s.last))return {name:'引星',tip:'取铃半径扩大到 3.8 米',pull:3.8}
 return {name:'浮力',tip:'第二段中途抬高 4 米',lift:4}
}
export function aim(board,s,target=focus(board,s),card='feather',linked=false,prior=null){
 const def=cards[card],a=angle(s.p,target.p),d=Math.max(1,flat(s.p,target.p)),t=Math.min(1,d/def.range)
 const m={card,yaw:a,pitch:0,side:prior?.side||1,device:prior?.device||null,at:prior?.at??.43}
 const pair=resonance(s,m,linked)
 // Solve for a requested pickup at a given ground range. A lateral curve may
 // reach the target before its apex, so rotate the whole path into the ring.
 let lo=0,hi=1
 const origin={p:[0,0,30]}
 for(let j=0;j<14;j++){
   const k=(lo+hi)/2,p=curve(origin,m,k,pair)
   if(Math.hypot(p[0],p[1])<d)lo=k;else hi=k
 }
 const part=(lo+hi)*.5,base=curve(origin,m,part,pair)
 m.yaw+=wrap(a-angle(origin.p,base))
 const span=def.range*(part+(m.device==='boost'?.93*Math.max(0,part-m.at):0))+(pair?.span||0)*part**2
 const height=target.p[2]-s.p[2]-(base[2]-30)
 const pitch=Math.atan2(height,Math.max(span,d>Math.hypot(base[0],base[1])+.1?d:1))/rad
 m.pitch=clamp(pitch,-36,42)
 return m
}
function arc(def,t){
 return t*def.lift+def.bow*4*t*(1-t)
}
export function curve(s,m,t,pair=null){
 const def=cards[m.card],q=m.at
 let span=def.range*t,side=m.card==='curl'?m.side*4.9*Math.sin(t*PI)**2:0
 span+=(pair?.span||0)*t*t
 let h=arc(def,t)+(pair?.lift||0)*4*t*(1-t)
 if(t>q){
   if(m.device==='boost')span+=def.range*(t-q)*.93
   if(m.device==='spring'){
     const u=(t-q)/(.97-q*.5)
     h+=10.2*Math.sin(PI*clamp(u*.87,0,.92))
   }
 }
 const p=coords(s.p,m.yaw,span,side,span*Math.tan(m.pitch*rad)+h)
 if(p[2]<1.58){
   // Surface cushion fades in smoothly, like ground effect on the last half metre.
   p[2]=1.02+.56*Math.exp((p[2]-1.58)/.56)
 }
 return p
}
function actionName(r){
 if(r.advanced)return '抵达地标'
 if(r.blocked)return '避障停下'
 if(r.chain>=2)return '连携 ×'+r.chain
 if(r.hits.length>=2)return '一箭双星'
 if(r.skim)return '水镜滑行'
 if(r.hits.length)return '星铃入手'
 return '乘风'
}
export function trace(board,s,m,linked=false){
 if(s.status!=='plan'||!cards[m.card]||typeof m.at!=='number'||!Number.isFinite(m.at)||!legal(board,s).includes(m.card)||!Number.isFinite(m.pitch)||!Number.isFinite(m.yaw)||![-1,1].includes(m.side)||m.pitch< -36||m.pitch>42)throw Error('无效的飞行指令')
 if(m.device&&(!Object.hasOwn(devices,m.device)||!(s.stock[m.device]>0)||!(m.at>=.16&&m.at<=.84)))throw Error('机关无法使用')
 const pair=resonance(s,m,linked)
 const samples=[s.p],lengths=[0],hits=[],events=[],pending=board.bells.filter(b=>!s.found.includes(b.id))
 let total=0,blocked=null,mechanism=null,reached=s.reached,skim=0,shelf=false,points=0
 const {stops,city}=board
 const near=p=>p[2]<1.82&&(!city||city.floor(p[0],p[1])<=.08)
 const count=480
 const addHits=(p,r=bellRadius)=>{
   for(let i=pending.length-1;i>=0;i--){
     const b=pending[i]
     if(dist(b.p,p)>r)continue
     pending.splice(i,1)
     hits.push(b.id)
     const value=100+Math.min(3,hits.length-1)*35
     points+=value;events.push({kind:'bell',id:b.id,d:total,value,magnetic:r>bellRadius})
   }
 }
 for(let i=1;i<=count;i++){
   const t=i/count,p=curve(s,m,t,pair),prev=samples.at(-1)
   if(!clear(city,p)){blocked=p;break}
   const ds=dist(prev,p)
   total+=ds
   samples.push(p);lengths.push(total)
   if(near(p))skim+=ds
   if(!shelf&&Math.abs(p[1]+72.65)<.36&&Math.abs(p[0])<5.5&&p[2]<8.55&&p[2]>2.6)shelf=true
   if(!mechanism&&m.device&&t>=m.at){
     mechanism={id:m.device,p,d:total,dir:unit(sub(p,prev))}
     events.push({kind:m.device,d:total})
     if(m.device==='magnet')addHits(p,6)
   }
   addHits(p,pair?.pull||bellRadius)
   const stop=stops[reached]
   // Take the closest pass, including a card ending inside the ring.
   if(dist(p,stop.p)<=gateRadius){
     if(i<count){
       const next=curve(s,m,(i+1)/count,pair)
       if(dist(next,stop.p)<dist(p,stop.p)&&clear(city,next))continue
     }
     if(!arrives(city,p,stop))continue
     const value=stop===board.gate?200:100
     points+=value
     events.push({kind:'stop',id:reached,d:total,value})
     reached++
     if(reached===stops.length)break
   }
 }
 const won=reached===stops.length,advanced=reached>s.reached
 const end=samples.at(-1),pack={...s.stock}
 if(mechanism)pack[mechanism.id]--
 const chain=hits.length?s.combo+1:0,done=s.turn+1
 const scores=[]
 const reward=(label,value)=>{points+=value;scores.push([label,value])}
 // No turn limit: a loop without a new bell or stop cannot farm points.
 if(pair&&(hits.length||advanced))reward(pair.name+'连飞',50)
 if(hits.length&&mechanism)reward('机关取铃',25)
 if(chain>1)reward('连续取铃',Math.min(4,chain-1)*25)
 if(skim>1.5&&(hits.length||advanced))reward('掠过水面',40)
 if(shelf&& !s.torii)reward('穿越鸟居',90)
 const after={p:end,yaw:m.yaw,turn:done,score:s.score+points,reached,found:[...s.found,...hits],stock:pack,combo:chain,
   distance:s.distance+total,status:won?'won':'plan',torii:s.torii||shelf,last:m.card}
 const r={move:{...m},pair,before:s,after,samples,lengths,total,hits,chain,events,mechanism,blocked,advanced,points,scores,
   duration:clamp(total/(m.card==='comet'?8.9:6.9),1.02,3.52),skim:skim>1.5,linked}
 r.label=actionName(r)
 return r
}
function links(s,m,linked){return linked&&s.last&&s.last!==m.card}
export function position(r,d){
 if(d<=0)return r.samples[0]
 if(d>=r.total)return r.after.p
 let l=0,u=r.lengths.length-1
 while(u-l>1){const k=(l+u)>>1;if(r.lengths[k]>d)u=k;else l=k}
 return blend(r.samples[l],r.samples[u],(d-r.lengths[l])/(r.lengths[u]-r.lengths[l]))
}
export function recover(board,actions){
 if(!Array.isArray(actions))throw Error('无效的航线记录')
 let s=initial(board),out=[]
 for(const {move,linked} of actions){
   const r=trace(board,s,move,linked)
   out.push(r);s=r.after
 }
 return out
}
export const instructions=history=>history.map(({move,linked})=>({move,linked:!!linked}))

