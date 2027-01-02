import {angle,coords,dist,flat,wrap} from '../sim.js'
import {approachSpan} from '../invitation.js'

// Anchors use the promenade's occupied grid. The guest and the visitor stand
// beside an attraction, never at the centre of the prop or on its original seat.
export const corners=[
 {key:'anna',name:'安娜',spot:'wagasa1',place:'和伞参道',title:'伞下的风车',at:[-3.35,10.7],seat:[-1.91,10.7],
  watch:[-0.3,10.9],pan:42,pitch:13,range:3.85,mode:'wander',stride:'natural'},
 {key:'fawn',name:'小鹿小姐',spot:'crane3',place:'登云南廊',title:'纸鹤过桥',at:[87.4,52.45],seat:[88.6,53.17],
  // Look back along the deck, past the folded crane and away from the lantern post.
  watch:[88.85,63.65],pan:9,pitch:17,meetPan:-56,mode:'still',stride:'quiet'},
 {key:'pixie',name:'蓝精灵',spot:'snow2',place:'樱渡北阶',title:'肩头的樱雪',at:[-81.3,117.65],seat:[-81.3,116.21],
  watch:[-79,116.41],pan:82,pitch:13,mode:'greet',stride:'spring'},
 {key:'megan_fox',name:'狐狸少女',spot:'shadow1',place:'北廊西巷',title:'双狐影戏',at:[-54.02,212.4],seat:[-54.95,213.5],
  watch:[-51.68,214.26],pan:12.85,pitch:10,mode:'wander',stride:'spring'},
 {key:'moongirl',name:'观星书生',spot:'stars1',place:'星图书房',title:'月亮的书签',at:[8.64,144.13],seat:[8.65,145.57],
  watch:[6.98,147.17],pan:18,pitch:7,mode:'still',stride:'quiet'},
 {key:'lantern_cap',name:'灯堂巡夜长',spot:'lantern1',place:'月灯堂',title:'第一百盏灯',at:[-9.32,124.91],seat:[-7.97,125.4],
  watch:[-8.68,122.21],pan:26,pitch:7,range:3.85,mode:'patrol',stride:'natural'},
 {key:'lady_koi',name:'锦鲤池主',spot:'fish3',place:'镜水间',title:'逆流的红鳞',at:[43.8,8.45],seat:[42.84,7.37],
  watch:[42.16,6.55],pan:22,pitch:7,mode:'greet',stride:'quiet'},
 {key:'bao_samurai',name:'中门护卫',spot:'crane1',place:'月夜见中门',title:'纸鹤通行证',at:[-1.96,49.61],seat:[-0.88,50.57],
  watch:[0.82,49.61],pan:54,pitch:7,range:3.85,mode:'patrol',stride:'natural'},
 {key:'cool_ramen',name:'拉面叔',spot:'pinwheel2',place:'灯市北街',title:'一碗晚风',at:[-3.1,170.3],seat:[-3.01,171.74],
  watch:[-0.91,173.58],pan:74,pitch:7,mode:'greet',stride:'spring'},
 {key:'cool_udon',name:'风筝埠摊友',spot:'kite1',place:'风筝埠',title:'游上天的鱼',at:[-34.68,69.49],seat:[-35.93,70.21],
  watch:[-36.12,68.89],pan:62,pitch:13,mode:'still',stride:'natural'},
 {key:'cool_sushi',name:'锦灯市食客',spot:'candy2',place:'锦灯市',title:'糖纸里的海',at:[40.79,162.06],seat:[40.92,160.63],
  watch:[39.81,160.64],pan:70,pitch:7,mode:'wander',stride:'natural'},
 {key:'berry_princess',name:'茶屋糖客',spot:'candy1',place:'花见茶屋',title:'花糖双生',at:[-4.22,40.07],seat:[-3.61,38.76],
  watch:[-1.22,39.67],pan:22,pitch:13,range:3.85,mode:'greet',stride:'spring'},
 {key:'stitch_witch',name:'八千代巧匠',spot:'magic1',place:'八千代之间',title:'缝月的针',at:[-55.16,28.08],seat:[-54.08,29.04],
  watch:[-52.8,31.44],pan:50,pitch:13,range:3.85,mode:'still',stride:'quiet'},
 {key:'shroom_fairy',name:'庭院花灵',spot:'cat5',place:'月白庭',title:'竹影猫爪',at:[-29.34,159.28],seat:[-30.3,158.2],
  watch:[-30.98,156.96],pan:30,pitch:13,mode:'wander',stride:'spring'},
 {key:'cat_moth',name:'宵音阁听琴人',spot:'music1',place:'宵音阁',title:'风铃的尾音',at:[-10.04,157.95],seat:[-8.65,157.58],
  watch:[-7.3,158.33],pan:42,pitch:13,range:3.85,mode:'patrol',stride:'quiet'}
]
const byKey=new Map(corners.map(c=>[c.key,c]))
export function streetFriend(key){return byKey.get(key)}
export const emptyStreet=()=>({v:1,met:[],shows:[]})
export const maskId='fox_mask_blue'
export function duetReady(world,key){return key==='megan_fox'&&world.purse.head===maskId}
export function checkStreet(raw,purse){
 if(raw===undefined)return emptyStreet()
 const valid=keys=>Array.isArray(keys)&&keys.length<=corners.length&&new Set(keys).size===keys.length&&keys.every(k=>byKey.has(k))
 if(raw?.v!==1||!valid(raw.met)||!valid(raw.shows))throw Error('街巷旅人记录不完整，已保留当前世界')
 if(raw.duet!==undefined&&(raw.duet!==true||!raw.shows.includes('megan_fox')||!purse?.owned.includes(maskId)))
   throw Error('双狐影戏记录与物品栏不符，已保留当前世界')
 return {v:1,met:raw.met.slice(),shows:raw.shows.slice(),...(raw.duet?{duet:true}:{})}
}

export function streetMarks(memory){
 const marks=new Map()
 for(const c of corners)if(memory?.met.includes(c.key)&&memory.shows.includes(c.key))marks.set(c.spot,c)
 return marks
}

export function streetMemory(world,{action,spot,key}){
 const here=byKey.get(key),old=world.street
 if(!here||world.invitation.current?.key===key)return old
 const field=action==='talk'?'met':action==='show'&&spot===here.spot?'shows':null
 if(!field)return old
 const next=old[field].includes(key)?old:{...old,[field]:[...old[field],key]}
 if(field==='shows'&&!old.duet&&duetReady(world,key))return {...next,duet:true}
 return next
}

// Include pending requests in the same budget as uploaded meshes. Reserving a
// slot for the invitation also covers the frame in which its upload finishes.
export function streetStops(paths){
 const ground=([x,y])=>[x,y,paths.height(x,y)]
 return corners.map(c=>{
   const p=ground(c.seat),front=ground(c.at),face=angle(front,p)
   const back=c.mode==='still'?front:ground(coords(front,face,-approachSpan))
   return {...c,p,front,face,back,yaw:angle(p,front),id:'street.'+c.key}
 })
}
export function selectStops(stops,p,world,active,held,yaw,partner=null,party=[]){
 // A scheduled guest can return after tea. Until then its slot is available
 // for a seated visitor. A companion already on the list uses just one mesh.
 const reserved=party.length?null:world.invitation.current
 const list=[],invited=party.filter(k=>k!==partner).map(key=>stops.find(s=>s.key===key)).filter(Boolean)
 for(const s of stops){
   if(s.key===reserved?.key||s.key===partner||party.includes(s.key))continue
   const d=dist(s.front,p)
   if(d>(active.has(s.key)?52:45))continue
   // Do not decode far-away travellers behind the initial camera. Once
   // visible, keep them loaded through turns and until they cross 52 m.
   if(!active.has(s.key)&&d>18&&Number.isFinite(yaw)&&Math.abs(wrap(angle(p,s.front)-yaw))>100)continue
   const blocked=world.items.some(i=>i.role!=='reserve'&&i.z<s.front[2]+2&&i.z+i.size>s.front[2]-.12&&
     [s.front,s.back,s.p].some(at=>flat(at,[i.x,i.y])<Math.max(.78,.35*i.size+.36)))
   if(!blocked)list.push({s,cost:s.key===held?-1:d})
 }
 const slots=4-new Set([reserved?.key,partner].filter(Boolean)).size
 return [...invited,...list.sort((a,b)=>a.cost-b.cost).map(q=>q.s)].slice(0,slots)
}

export function streetDisplay(paths,world,load){
 const stops=streetStops(paths),live=new Map()
 let warning='',visible=[],pinned=null,shown=[]
 function release(k){
   const item=live.get(k)
   live.delete(k)
   item.controller.abort()
   item.mesh?.dispose()
 }
 function reset(keep=false){
   if(!keep)pinned=null
   for(const k of live.keys())if(k!==pinned)release(k)
   visible=[];warning=''
 }
 // Transfer the one live mesh, including a visitor borrowed from a
 // pre-arranged windmill meeting. Neither path allocates a second VAO.
 function pin(i,borrowed=null){
   if(pinned)release(pinned)
   pinned=i?.body3D||null
   if(!pinned)return
   if(borrowed){
     const stop=stops.find(s=>s.key===pinned)
     i.street=stop
     live.set(pinned,{controller:new AbortController(),stop,mesh:borrowed,dt:0})
   }
   sync(live.get(pinned))
 }
 function sync(item){
   const {mesh,stop}=item
   if(!mesh)return
   const {invitation,street}=world.data
   mesh.actor.keepsake=street.shows.includes(stop.key)
   mesh.souvenir(stop.key==='anna'&&!!invitation.memories.anna?.wheel)
 }
 function add(stop){
   const {key}=stop,controller=new AbortController()
   const item={controller,stop,mesh:null,dt:0}
   live.set(key,item)
   item.ready=load(key,controller.signal).then(mesh=>{
     if(live.get(key)!==item){mesh.dispose();return}
     item.mesh=mesh
     Object.assign(mesh.actor,{street:stop,name:stop.name,label:stop.name,id:stop.id})
     mesh.meet(stop)
     sync(item)
     if(item.reaction)mesh.react(item.reaction)
   }).catch(()=>{
     if(live.get(key)!==item)return
     item.mesh?.dispose();item.mesh=null
     item.failed=true
     warning=stop.name+'暂时没能到场，请稍后再来'
   })
 }
 function locate(p,held,yaw,party=[]){
   const next=selectStops(stops,p,world.data,live,held,yaw,pinned,party)
   for(const k of live.keys())if(k!==pinned&&!next.some(s=>s.key===k))release(k)
   if(pinned)sync(live.get(pinned))
   for(const s of next){
     const entry=live.get(s.key)
     if(!entry)add(s)
     else sync(entry)
   }
 }
 function hit(point){
   for(const i of shown)if(i.partySeat&&point[2]-i.z>.14&&point[2]-i.z<i.size+.12&&flat(point,[i.x,i.y])<.55)return i
   for(const {mesh} of live.values()){
     if(!mesh||mesh.actor.obscured)continue
     const i=mesh.actor,h=point[2]-i.z,fly=!!i.floating
     if(h>(fly?.13:.045)&&h<i.size+(fly?.36:.12)&&flat(point,[i.x,i.y])<(fly?.6:.46))return i
   }
 }
 return {
   stops,locate,clear:reset,hit,pin,
   settleEscort(p){live.get(pinned)?.mesh?.step(1/60,p)},
   get warning(){return warning},
   get actors(){return Array.from(live.values()).flatMap(u=>u.mesh?[u.mesh.actor]:[])},
   actor:key=>live.get(key)?.mesh?.actor,
   async arrive(key){
     const item=live.get(key)
     if(!item)return
     if(item.failed){release(key);warning='';add(item.stop)}
     const target=live.get(key)
     await target.ready
     if(live.get(key)===target)return target.mesh?.actor
   },
   react(key,type){
     const item=live.get(key)
     if(!item||item.failed)return false
     if(item.mesh)item.mesh.react(type)
     else item.reaction=type
     return true
   },
   step(dt,p){
     for(const item of live.values()){
       if(!item.mesh)continue
       item.dt+=dt
       const d=item.stop.key===pinned?0:dist(p,item.stop.front)
       if(item.dt<(d>24?.14:d>9?.065:0))continue
       item.mesh.step(item.dt,p);item.dt=0
     }
   },
   frame(f){
     // A file completing while the shutter is open belongs to the next live frame.
     if(!f.photo)visible=Array.from(live.values(),v=>v.mesh).filter(Boolean)
     shown=visible.filter(({actor})=>{
       // The guest borrows the follower's mesh but poses on a separate seated rig.
       if(f.loop?.seat&&f.party?.bodies.includes(actor.body3D))return true
       return !actor.obscured&&(!actor.companion||!f.photo?.landscape&&!f.watchTank&&
         (!f.walk?.duet||f.walk.duet.id===actor.id))
     }).map(mesh=>mesh.pose(f)).filter(Boolean)
     return shown
   },
   draw(s,f){for(const i of f.travellers||[])live.get(i.body3D)?.mesh?.draw(s,f,i)}
 }
}
