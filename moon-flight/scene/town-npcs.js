import {angle,coords,dist,flat,wrap} from '../sim.js'
import {approachSpan} from '../invitation.js'

// Anchors use the promenade's occupied grid. The guest and the visitor stand
// beside an attraction, never at the centre of the prop or on its original seat.
export const corners=[
 {key:'anna',name:'安娜',spot:'wagasa1',place:'和伞参道',title:'伞下的风车',at:[-3.35,10.7],seat:[-1.91,10.7],mode:'wander',stride:'natural'},
 {key:'fawn',name:'小鹿小姐',spot:'crane3',place:'登云南廊',title:'纸鹤过桥',at:[87.4,52.45],seat:[88.6,53.17],
  // Look back along the deck, past the folded crane and away from the lantern post.
  watch:[88.85,63.65],pan:9,pitch:17,meetPan:-56,mode:'still',stride:'quiet'},
 {key:'pixie',name:'蓝精灵',spot:'snow2',place:'樱渡北阶',title:'肩头的樱雪',at:[-81.3,117.65],seat:[-81.3,116.21],mode:'greet',stride:'spring'},
 {key:'megan_fox',name:'狐狸少女',spot:'shadow1',place:'北廊西巷',title:'双狐影戏',at:[-54.02,212.4],seat:[-55.22,213.19],
  watch:[-51.68,214.26],pan:12.85,pitch:10,mode:'wander',stride:'spring'}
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
export function selectStops(stops,p,world,active,held,yaw){
 const reserved=world.invitation.current
 const list=[]
 for(const s of stops){
   if(s.key===reserved?.key)continue
   const d=dist(s.front,p)
   if(d>(active.has(s.key)?52:45))continue
   // Do not decode far-away travellers behind the initial camera. Once
   // visible, keep them loaded through turns and until they cross 52 m.
   if(!active.has(s.key)&&d>18&&Number.isFinite(yaw)&&Math.abs(wrap(angle(p,s.front)-yaw))>100)continue
   const blocked=world.items.some(i=>i.role!=='reserve'&&i.z<s.front[2]+2&&i.z+i.size>s.front[2]-.12&&
     [s.front,s.back,s.p].some(at=>flat(at,[i.x,i.y])<Math.max(.78,.35*i.size+.36)))
   if(!blocked)list.push({s,cost:s.key===held?-1:d})
 }
 return list.sort((a,b)=>a.cost-b.cost).slice(0,reserved?3:4).map(q=>q.s)
}

export function streetDisplay(paths,world,load){
 const stops=streetStops(paths),live=new Map()
 let warning='',visible=[]
 function release(k){
   const item=live.get(k)
   live.delete(k)
   item.controller.abort()
   item.mesh?.dispose()
 }
 function reset(){for(const k of live.keys())release(k);visible=[];warning=''}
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
 function locate(p,held,yaw){
   const next=selectStops(stops,p,world.data,live,held,yaw)
   for(const k of live.keys())if(!next.some(s=>s.key===k))release(k)
   for(const s of next){
     const entry=live.get(s.key)
     if(!entry)add(s)
     else sync(entry)
   }
 }
 function hit(point){
   for(const {mesh} of live.values()){
     if(!mesh)continue
     const i=mesh.actor,h=point[2]-i.z,fly=i.body3D==='pixie'
     if(h>(fly?.13:.045)&&h<i.size+(fly?.36:.12)&&flat(point,[i.x,i.y])<(fly?.6:.46))return i
   }
 }
 return {
   stops,locate,clear:reset,hit,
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
       const d=dist(p,item.stop.front)
       if(item.dt<(d>24?.14:d>9?.065:0))continue
       item.mesh.step(item.dt,p);item.dt=0
     }
   },
   frame(f){
     // A file completing while the shutter is open belongs to the next live frame.
     if(!f.photo)visible=Array.from(live.values(),v=>v.mesh).filter(Boolean)
     return visible.map(mesh=>mesh.pose(f))
   },
   draw(s,f){for(const i of f.travellers||[])live.get(i.body3D)?.mesh?.draw(s,f,i)}
 }
}
