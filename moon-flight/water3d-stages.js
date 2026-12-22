// Local challenges in the same piece of the world. A checkpoint has no
// collision of its own. All progress comes from real steps, shots, or draws.
import {distance as dist} from './water3d-path.js'
import {kits} from './water3d-guns.js'
const {max,min,round}=Math

export const stages=[
 {id:'bamboo',title:'竹泉初战',place:'樱汀桥 → 竹泉',duel:true,limit:6,
  intro:'命中一次，到竹泉取水，再命中一次。',tip:'红线亮起时横移。带着余水也能取水。'},
 {id:'parasol',title:'绯伞三径',place:'低岸 · 西坡 · 茶席',duel:true,limit:9,
  intro:'从三个高低不同的灯圈各命中一次，顺序自由。',tip:'认准脚下的金色灯圈，借树干挡水，换个角度再打。'},
 {id:'lantern',title:'护灯过汀',place:'竹泉石径 → 登云南廊',limit:11,
  intro:'守在花灯旁护送到北廊。对手靠近时，命中她放行。',tip:'走到花灯旁它才会前进。金色脚印指向北廊。'},
 {id:'springs',title:'三泉争流',place:'竹泉 · 绯伞 · 东岸',limit:8,
  intro:'主动取水夺下泉灯。每盏每轮点亮一颗星，先得 8 星。',tip:'到对方的水源取水能夺回灯。命中可以打断取水。'},
 {id:'passage',title:'北廊守夜',place:'樱林 → 东岸 → 北廊',limit:12,
  intro:'在林间打开缺口，汲水点亮东坡，再回北廊守灯。',tip:'用掩体避开两条红线。最后在北廊圈内命中一次，再守住花灯。'}
]
export const byId=id=>stages.find(c=>c.id===id)
const next=id=>stages[stages.findIndex(c=>c.id===id)+1]
export function nextStage(id){return byId(id)&&next(id)?.id}
export function planFor(id,partner,kit,tool){
 const level=byId(id)
 if(!level)throw Error('未找到水战关卡')
 return {kit,rival:partner,ally:level.duel?0:partner,stage:id,tool}
}
const mark=(area,name,x,y,r,low=-Infinity,high=Infinity)=>area.position({name,x,y,r,low,high})
export const within=(p,m)=>dist(p,m)<m.r&&p.z>=m.low&&p.z<=m.high
const eye=(a,h)=>({x:a.x,y:a.y,z:a.z+h})
const clear=(s,a,b)=>!s.area.surface.cast(eye(a,1.01),eye(b,1.05),s.time)
function course(area,stops){
 let p=stops[0],length=0
 const line=[]
 for(const stop of stops.slice(1)){
  const route=area.nav.route(p,stop)
  if(!route)throw Error('护灯石径不通')
  for(const q of route){
   const d=dist(p,q)
   if(d<.01)continue
   line.push({...area.position({x:q.x,y:q.y}),name:stop.name,d})
   p=q;length+=d
  }
 }
 return {light:{...stops[0]},line,stops,index:0,walked:0,length}
}

export function beginTrial(s,id){
 const level=byId(id)
 if(!level)throw Error('无法开始水战关卡')
 const {area}=s,method=(...args)=>mark(area,...args)
 const t=s.trial={level,id,phase:0,stars:0,marks:[],stamp:0,spent:0}
 s.goal=level.limit
 if(id==='parasol')t.marks=[
  method('南侧低岸',74.6,28.6,2.18,0,.79),method('西坡',67.5,32.5,2.08,1.04),method('绯伞席',71,42,2.24,.91,1.04)]
 if(id==='lantern')Object.assign(t,course(area,[
  method('迎灯石',80.14,34.71,2.95),method('竹泉西径',77.5,39,2.95),
  method('樱花径',80.14,46.14,2.95),method('北廊',87.95,51.45,2.95)]))
 if(id==='springs'){
  t.owners=[null,null,null];t.grace=[0,0,0];t.points=[0,0];t.round=0;t.claims=[0,0,0,0]
 }
 if(id==='passage')t.marks=[
  method('樱林东侧',84.17,39.89,2.32),method('东岸高坡',94.75,48.5,2.18,1.09),method('北廊',87.95,51.45,1.73)]
 return t
}
function check(s,msg,team=0){
 s.events.push({type:'check',id:0,msg,team})
 s.trial.stamp=s.tick
 s.trail=null
}
function win(s){
 const t=s.trial,ratio=t.id==='springs'?t.points[1]/s.goal:s.score[1]/s.goal
 t.stars=ratio<=.36?3:ratio<=.7?2:1
 s.winner=0
}
function advanceLight(s,dt){
 const t=s.trial,b=t.light,p=s.players[0]
 t.here=within(p,b)&&clear(s,p,b)
 t.stopper=contesting(s,b)
 if(!t.here||t.stopper)return
 let travel=1.68*dt
 while(travel>1e-6){
  const q=t.line[t.index]
  const d=dist(q,b),step=min(travel,d)
  if(d>.00001){
   b.x+=(q.x-b.x)*step/d;b.y+=(q.y-b.y)*step/d
   b.z=s.area.height(b);travel-=step;t.walked+=step
  }
  if(d>step+.00001)return
  t.index++
  const station=t.stops.find(a=>dist(a,q)<.01)
  if(station){
   t.phase++
   check(s,'花灯到达'+station.name)
  }
  if(!t.line[t.index]){win(s);return}
 }
}
function contesting(s,b){
 return s.players.find(a=>a.team&&a.guard<.01&&dist(a,b)<1.92&&clear(s,a,b))
}
// Each acquisition is committed only by the same water transaction used
// throughout the game. Neither proximity nor remaining still earns a well.
function flow(s,dt){
 const t=s.trial
 for(let i=0;i<3;i++)t.grace[i]=max(0,t.grace[i]-dt)
 for(const e of s.events)if(e.type==='full'&&e.w.id!=null){
  const well=e.w.id,a=s.players.find(a=>a.id===e.id)
  if(t.grace[well]||a.team===t.owners[well])continue
  t.owners[well]=a.team;t.grace[well]=2.4;t.claims[e.id]++
  a.delivery=null;a.route=null;a.runRest=4.4
  check(s,(e.id?a.name:'你')+'点亮了'+e.w.name,a.team)
 }
 t.round+=dt
 if(t.round<3.6)return
 t.round-=3.6
 for(const team of [0,1])t.points[team]=min(s.goal,t.points[team]+t.owners.filter(v=>v===team).length)
 if(t.points[0]===s.goal&&t.points[1]===s.goal){
  // Odd number of reservoirs. A tie goes to the current majority.
  const n=t.owners.filter(v=>v===0).length,m=t.owners.filter(v=>v===1).length
  if(n===m){t.points[0]--;t.points[1]--;return}
  t.points[n>m?1:0]--
 }
 if(t.points[1]===s.goal)s.winner=1
 else if(t.points[0]===s.goal)win(s)
 else if(t.owners.some(v=>v!==null))s.events.push({type:'tally',id:0})
}
// A ring tests the shooter's actual position at trigger time. Walking
// inside it while a projectile is already in flight cannot satisfy it.
export function tickTrial(s,dt){
 const t=s.trial,p=s.players[0]
 if(t.id==='springs'){flow(s,dt);return}
 if(s.score[1]>=s.goal){s.winner=1;return}
 for(const e of s.events){
  if(e.id!==0)continue
  const hit=e.type==='hit',full=e.type==='full'
  if(t.id==='bamboo'){
   if(!t.phase&&hit){t.phase=1;check(s,'初次命中 · 去竹泉取水')}
   else if(t.phase===1&&full&&e.w.id===0){t.phase=2;check(s,'装满了 · 再命中一次')}
   else if(t.phase===2&&hit){t.phase++;win(s);return}
  }else if(t.id==='parasol'&&hit){
   const m=t.marks.find(q=>!q.done&&within(e.from,q))
   if(m){
    m.done=true;t.phase++;check(s,m.name+'亮灯  '+t.phase+'/3')
    if(t.phase===3){win(s);return}
   }
  }else if(t.id==='passage'){
   if(!t.phase&&hit&&within(e.from,t.marks[0])){
    t.marks[0].done=true;t.phase++;check(s,'林间开路 · 去东岸取水')
   }else if(t.phase===1&&full&&e.w.id===2){
    t.phase++;check(s,'带水上东坡')
   }else if(t.phase===2&&hit&&within(e.from,t.marks[1])){
    t.marks[1].done=true;t.phase++;check(s,'东坡亮灯 · 回北廊')
   }else if(t.phase===3&&hit&&!t.lit&&within(e.from,t.marks[2])){
    t.lit=true;check(s,'北廊亮灯 · 守住灯圈')
   }
  }
 }
 if(t.id==='lantern')advanceLight(s,dt)
 if(t.id==='passage'&&t.phase===3){
  const goal=t.marks[2]
  t.stopper=contesting(s,goal)
  if(t.lit&&within(p,goal)&&!t.stopper)t.spent+=dt
  else if(t.stopper&&!within(p,goal))t.spent=max(0,t.spent-.38*dt)
  if(t.spent>=5){t.phase++;win(s)}
 }
}

// Select a reachable intake. Reserving one approach discourages the two
// runners from walking into each other in front of a bucket.
function pickWell(s,a,order){
 const t=s.trial
 return order.find(i=>t.owners[i]!==a.team&&!t.grace[i])
}
export function orderBot(s,a,dt){
 const t=s.trial
 if(!t)return null
 if(t.id==='springs'){
  a.runRest=max(0,(a.runRest||0)-dt)
  const lead=s.players.find(b=>b.team===1)
  const courier=a.id===lead.id
  // Keep the teammate close while the player learns the first capture.
  if(!a.team&&!t.claims[0]||a.runRest>0)return null
  if(a.team&&!courier&&s.tick<490)return null
  const well=pickWell(s,a,courier?[2,0,1]:a.team?[0,1,2]:[1,0,2])
  if(well==null||a.water>=kits[a.kit].tank)return null
  if(a.delivery?.well!==well){
   a.delivery={well};a.route=a.goal=null
  }
  return {well}
 }
 const p=s.players[0]
 if(!a.team)return dist(p,a)>8.2?{mark:p,regroup:true}:null
 const first=a.id===s.players.find(b=>b.team===1).id
 if(t.id==='passage'){
  const post=t.phase===1?s.area.stations[2].spots[2]:t.phase===2?t.marks[1]:t.phase===3?t.marks[2]:t.marks[0]
  const objective=first?post:p
  if(dist(a,objective)>(first?4.7:7.5))return {mark:objective,regroup:true}
  if(t.phase===2&&!clear(s,a,p))return {mark:p,regroup:true}
 }
 const mark=t.id==='lantern'?t.light:t.id==='passage'&&t.phase===3?t.marks[2]:null
 if(mark&&first&&!a.guard&&dist(a,mark)>1.29)return {mark}
 return null
}
function nearest(p,list){
 let best=null
 for(const a of list)if(!best||dist(a,p)<dist(best,p))best=a
 return best
}
function wellTask(s,id,action){
 const w=s.area.wells[id],a=s.players[0],here=s.area.canDraw(a,w,s.time)
 const full=a.water===kits[a.kit].tank
 return {well:id,point:w,here,draw:true,text:here?(a.fill?'正在取水':full?'先喷出一发，再取水':action):'去'+w.name+'取水'}
}
function ringTask(p,point){
 const here=within(p,point)
 return {point,here,text:here?'在灯圈内命中对手':'去'+point.name+'的灯圈'}
}
export function mission(s){
 const t=s.trial,p=s.players[0]
 if(!t)return null
 switch(t.id){
 case 'bamboo':
  if(t.phase===1)return wellTask(s,0,'在竹泉取水')
  return {text:t.phase?'再命中一次':'先命中一次对手'}
 case 'parasol':{
  const point=nearest(p,t.marks.filter(a=>!a.done))
  return point?ringTask(p,point):{text:'三盏齐明'}
 }
 case 'lantern':{
  const here=t.here
  const text=!here?'靠近花灯护送':t.stopper?'击退灯旁的'+t.stopper.name:'跟着花灯到北廊'
  return {text,point:t.light,escort:true,here}
 }
 case 'springs':{
  const available=s.area.wells.filter(w=>t.owners[w.id]!==0&&!t.grace[w.id])
  const target=nearest(p,available.filter(w=>t.owners[w.id]===1))||nearest(p,available)
  return target?wellTask(s,target.id,'取水夺下泉灯'):{text:'守住蓝灯，阻止对手取水'}
 }
 case 'passage':
  if(t.phase===0||t.phase===2)return ringTask(p,t.marks[t.phase?1:0])
  if(t.phase===1)return wellTask(s,2,'装满东岸泉水')
  return {point:t.marks[2],here:within(p,t.marks[2]),text:!within(p,t.marks[2])?'回北廊的灯圈':
   !t.lit?'在廊前灯圈内命中一次':t.stopper?'击退'+t.stopper.name+'再守灯':'守灯中  '+round(t.spent*20)+'%'}
 }
}
export function progressText(s){
 const t=s.trial
 if(t.id==='lantern')return min(100,round(t.walked/t.length*100))+'%'
 if(t.id==='springs')return '先到 8 星'
 return t.phase+'/'+(t.id==='passage'?4:3)
}
export function goalText(s){
 const t=s.trial
 if(!t)return '先到 '+s.goal+' 分'
 return t.id==='springs'?'先到 8 星':t.level.title+' '+progressText(s)
}
export function markers(s){
 const t=s.trial
 if(!t)return []
 if(t.id==='springs')return s.area.wells.map(w=>({...w,r:.85,owner:t.owners[w.id],well:true}))
 if(t.id==='parasol')return t.marks
 const m=mission(s)
 return m?.point?[{...m.point,well:m.draw,light:m.escort}]:[]
}
