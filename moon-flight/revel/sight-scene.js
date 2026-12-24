// World positions are the middle of the moving subject, not its perch.
// Local x runs across the photograph, y towards the scenery, z upwards.
import {flat,smooth} from '../sim.js'
import {spotList} from '../grounds.js'
import {sights} from '../photo/sights.js'

const {sin,cos,abs}=Math
const landmarks={
 torii_tanuki:[-6.16,-74.21,4.274,.873,-126],
 glow_sparrow:[-2.564,-23.789,3.692,.493,-137],
 stage_crane:[-4.113,-81.027,3.183,.81,-26],
 parasol_cat:[2.398,6.61,4.981,.665,38],
 wish_lantern_imp:[-5.05,35.891,8.213,.941,-29],
 chime_moth:[44.523,31.396,9.714,.618,-33],
 sakura_finch:[78.985,36.235,2.933,.487,81],
 river_frog:[59.44,-14.841,.262,.414,157],
 bridge_chord_bells:[45.944,29.617,11.394,1.378,-55],
 tear_jellyfish:[-3.537,-71.372,2.034,1.023,-133],
 fox_wedding_line:[1.017,-24.591,1.938,1.759,165],
 aurora_whale:[13.94,-83.81,17.692,4.609,118],
 sky_lantern_dragon:[30.374,29.748,16.932,4.381,-84],
 gate_owl:[6.19,-74.731,4.241,.944,137],
 rainbow_sprayer:[-.7,8.145,6.433,1.653,-11],
 wish_peace_imp:[-3.392,34.667,7.783,.924,-12],
 crane_chase:[1.925,-26.66,4.979,1.864,158],
 stage_firework_fox:[-2.245,-81.11,5.237,1.078,-12],
 river_heart_whales:[59.774,-8.172,1.158,2.036,34],
 shadow_moon_deer:[40.71,31.039,11.149,2.384,-65],
 tana_wish_koi:[60.067,-15.781,1.401,1.868,153],
 rare_guest_nap:[85.18,7.79,1.41,.713,90]
}
// The field guide groups the guest with the garden. Its actual home is the
// window inside the tea room, across the water from the sakura navigation pin.
const teaSeat=[81.82,8.68,.48]
const orbit={
 sakura_tea_thief:[.707,36],
 shadow_star_butterflies:[1.267,36]
}
const respond={
 gate_owl:'gate',rainbow_sprayer:'parasol',wish_peace_imp:'wish',
 crane_chase:'glow',stage_firework_fox:'fireworks',river_heart_whales:'river'
}

// Regular subjects hold their pose longer. Rare subjects keep the original
// pose length and repeat it five times in four cycles. The bonuses never stack.
export function sightBeat(t,index,lucky,rare){
 const cycle=(6.4+(index%4)*.67)/(rare&&lucky?1.25:1)
 const u=(t+(rare?0:index*3.717))%cycle
 const duration=rare?2.864:1.77*(lucky?1.25:1)
 const start=rare?0:1.148
 const special=u>=start&&u<start+duration
 const k=rare?Math.max(smooth((duration+.381-u)/.381),smooth((u-cycle+.381)/.381)):
   smooth((u-start+.38)/.38)*smooth((start+duration+.38-u)/.38)
 return {u,k,actionState:special?'special':u<cycle*.72?'move':'idle'}
}

export function sightScene(city){
 const spots=Object.fromEntries(spotList(city).map(s=>[s.id,s.p]))
 const active=new Map(),replies=new Map()
 let input={},now=[],rest=null,still=0,echo=0,last=null
 function setSights(next){
   input=next?{...next,p:next.p?.slice()}:{}
   if(!next){last=rest=null;still=echo=0;active.clear();replies.clear();now=[]}
 }
 // The equipment controller has already validated the gesture. A continuous
 // spray refreshes the same arc rather than creating a new subject per drop.
 function sightPulse(event){
   const key=event?.key,p=event?.p||input.p||last
   if(!Object.hasOwn(respond,key)||!p||p.length!==3||!Number.isFinite(p[0]+p[1]+p[2]))return false
   const a=spots[respond[key]]
   if(flat(p,a)>9.6||abs(p[2]-a[2])>9.6)return false
   if(!replies.has(key)||!now.some(q=>q.id===key&&q.actionState==='special'))active.delete(key)
   replies.set(key,16)
   return true
 }
 function sample(t,dt=0,walker,calm=false){
   const p=input.p||walker?.p
   if(!p)return now=[]
   last=p
   const air=input.air??walker?.actor?.aboard??false
   const garden=flat(p,spots.sakura)<8.1&&abs(p[2]-spots.sakura[2])<5
   const bridge=flat(p,spots.chime)<6.81&&abs(p[2]-spots.chime[2])<13
   const snack=garden&&!air&&input.held
   // The original world clock freezes during a still. A mirrored view and a
   // moving-photo preview may sample the pose but cannot consume another tick.
   if(!snack){still=0;rest=null}
   else if(!rest||flat(p,rest)>.106||abs(p[2]-rest[2])>.136){
     still=0;rest=p.slice()
   }else still+=dt
   echo=bridge&&air?11:Math.max(0,echo-dt)
   const extra={
     sakura_tea_thief:still>=3,
     shadow_star_butterflies:garden&&input.form==='shadow',
     bridge_chord_bells:echo>0,
     tear_jellyfish:input.weather==='tears',
     fox_wedding_line:input.weather==='fox_rain',
     aurora_whale:input.weather==='aurora'&&air,
     sky_lantern_dragon:input.weather==='lantern_rain',
     shadow_moon_deer:input.season==='autumn'&&input.form==='shadow',
     tana_wish_koi:input.season==='tanabata',
     rare_guest_nap:input.hasGuest===true&&flat(p,teaSeat)<8&&abs(p[2]-teaSeat[2])<5
   }
   for(const [id,left] of replies){
     const spot=spots[respond[id]]
     if(left<=dt||flat(p,spot)>14||abs(p[2]-spot[2])>12)replies.delete(id)
     else{replies.set(id,left-dt);extra[id]=true}
   }
   now=[]
   for(let i=0;i<sights.length;i++){
     const {id,spot,rare}=sights[i]
     const home=id==='rare_guest_nap'?teaSeat:spots[spot]
     if(flat(p,home)>24||abs(p[2]-home[2])>19||rare&&!extra[id]){
       active.delete(id)
       continue
     }
     if(!active.has(id))active.set(id,t)
     const elapsed=Math.max(0,t-active.get(id))
     const beat=sightBeat(rare?elapsed:t,i,input.fortune==='great',rare)
     const follow=orbit[id]
     const [x,y,z,h,yaw]=landmarks[id]||[...p,...follow]
     const phase=t*(calm?.4:1)+i*4.535
     let point=[x,y,z]
     if(id==='sakura_tea_thief'){
       const angle=phase*.953,r=.581+.421*(1-beat.k)
       point=[x+r*cos(angle),y+r*sin(angle),z+2.386+.092*sin(phase*2.174)]
     }
     if(id==='shadow_star_butterflies')point=[x,y,z+.793]
     if(id==='tear_jellyfish')point[2]+=.176*sin(phase*1.56)
     if(id==='wish_peace_imp')point[2]+=.119*sin(phase*1.841)
     if(id==='crane_chase'){
       point[0]+=.417*sin(phase*1.036)
       point[2]+=.147*cos(phase*1.734)
     }
     if(id==='stage_firework_fox')point[2]+=.323*beat.k*sin(phase*2.809)**2
     if(id==='fox_wedding_line')point[0]+=.131*sin(phase*.93)
     if(id==='sky_lantern_dragon')point[2]+=.617*sin(phase*.636)
     if(id==='aurora_whale'){
       point[0]+=2.383*sin(phase*.479)
       point[2]+=.473*sin(phase*1.07)+.662*beat.k
     }
     if(id==='chime_moth'){
       point[1]-=.153*(1+cos(phase*2.126))
       point[2]+=.131*sin(phase*1.511)
     }
     now.push({id,p:point,h,yaw,phase,elapsed,anchor:[x,y,z],...beat})
   }
   return now
 }
 function sightings(){
   return now.map(({id,p,h,actionState})=>({id,p:p.slice(),h,actionState}))
 }
 return {setSights,sightPulse,sightings,sample}
}
