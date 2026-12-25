const places=new Map()
for(const [group,labels] of Object.entries({
 Glow:'表参道',Gate:'海上鸟居',Fireworks:'海上舞殿',Parasol:'和伞参道',Wish:'花灯街',
 Chime:'太鼓桥',Sakura:'霞樱汀',River:'月读川床 花汀 两人席',Tea:'风月间',Sky:'月读上空',
 Sea:'万灯之海 北湾 流灯浅湖',Market:'东市 西市 锦灯市 渡船夜市 灯市北街 おみくじ処 星軌ガチャ 祭典小吃 甘味屋台・月見亭 射的屋・星的堂 金魚すくい・蛍鱗庵 灯籠流し桟橋',
 Steps:'登云南阶 登云北阶 樱渡南阶 樱渡北阶 东岸石阶',Night:'不夜京 不夜京南门'
}))for(const label of labels.split(' '))places.set(label,'At'+group)
export const region=label=>places.get(label)
const capital=id=>id[0].toUpperCase()+id.slice(1)
export const show=s=>s?.act?'See'+capital(s.id):s?.kind==='procession'?'Parade':null

// A bag per subject keeps repeat actions varied, also at the boundary between bags.
export function remarks(keys,random=Math.random){
 const groups=new Map()
 for(const key of keys){
   const group=/^talk([A-Za-z]+)\d\d$/.exec(key)?.[1]
   if(!group)continue
   if(!groups.has(group))groups.set(group,{all:[],bag:[]})
   groups.get(group).all.push(key)
 }
 function choose(group){
   const q=groups.get(group)
   if(!q)return
   if(!q.bag.length){
     q.bag=q.all.slice()
     if(q.last&&q.all.length>1){
       q.bag.splice(q.bag.indexOf(q.last),1)
       const fresh=q.bag.splice(Math.floor(random()*q.bag.length),1)[0]
       q.bag.push(q.last)
       return q.last=fresh
     }
   }
   return q.last=q.bag.splice(Math.floor(random()*q.bag.length),1)[0]
 }
 let worn=null,pending=null
 // Keep the last visible loadout across the inventory. Async outfit loading,
 // including cancellation, must settle before we acknowledge a change.
 function equipment(s){
   if(s.loading){pending=null;return}
   const {form,kit,prop,bag}=s
   if(!worn){worn={form,kit,prop,bag};return}
   // Freeing the hand for a fish and automatically restoring the saved grip
   // are not deliberate prop selections. T, U and wardrobe changes still are.
   const group=form!==worn.form?form:bag!==worn.bag?null:kit!==worn.kit?(kit||'Stow'):!kit&&prop!==worn.prop?prop:null
   if(!group){pending=null;worn={form,kit,prop,bag};return}
   if(pending?.group!==group)pending={group,at:time+.31,until:time+5}
   if(time<pending.at)return
   if(time<pending.until){
     if(s.busy||time<after)return
     offer(group,5,0,.3)
   }
   worn={form,kit,prop,bag};pending=null
 }
 let time=0,last=null,prior=null,waiting=null,wasBusy=false,after=0,seen=null
 const recent=new Map()
 let observed=-Infinity
 function offer(group,priority,delay,lifetime,cooldown=0){
   if(!groups.has(group)||waiting?.priority>priority||time-recent.get(group)<cooldown)return
   waiting={group,priority,at:time+delay,until:time+lifetime}
 }
 // A troupe walking past the stationary player isn't a visit. A new viewpoint
 // or an actual response, even with both feet still, can be one.
 function arrival(s,moved){
   const was=seen
   seen=s
   if(!was)return
   const selected=!!s.attention&&s.attention!==was.attention
   if(waiting?.priority===3&&waiting.group!==s.place&&waiting.group!==s.venue)waiting=null
   if(s.splash&&!was.splash){
     offer('Splash',4,.1,3.7,14)
     return
   }
   if(s.card||s.landing||s.takeoff||s.splash)return
   // The street and nearby performer can move independently. A parade
   // crossing a district boundary with us must not hide an arrival.
   const street=moved&&s.place!==was.place&&s.place
   const venue=(selected||moved&&s.venue!==was.venue)&&s.venue
   const place=!selected&&venue==='Parade'&&street?street:venue||street
   if(place)offer(place,3,selected?.42:1,5.8,42)
 }
 function pause(reset=false){
   last=null;prior=null;waiting=null;pending=null;wasBusy=false
   if(reset)worn=seen=null
 }
 function tick(dt,s){
   time+=dt
   if(wasBusy&&!s.busy)after=time+.62
   wasBusy=s.busy
   if(waiting&&waiting.until<time)waiting=null
   const prev=prior
   prior=s
   equipment(s)
   const air=s.mode==='air'
   const switched=prev&&prev.mode!==s.mode
   if(switched){
     last=null;waiting=null
     if(air)offer('Takeoff',4,.1,1.8,6)
     else if(prev.landing)offer('Land',4,.12,3,6)
   }
   const from=seen?.p||s.p
   const d=Math.hypot(s.p[0]-from[0],s.p[1]-from[1],s.p[2]-from[2])
   arrival(s,!switched&&d>dt*.16)
   // Use real displacement, not animation cycles or incoming key repeats.
   // Moving the camera, automatic takeoff and blocked movement are not steps.
   const jump=d>Math.max(1,dt*48)
   if(s.card&&s.card!==prev?.card)offer(capital(s.card.move.card),4,0,.75,3)
   if(!prev||s.card||s.landing||s.takeoff||jump||switched){
     last=null
     if(s.landing||waiting?.priority<=2)waiting=null
   }else if(d>dt*.16){
     if(waiting?.priority===2)waiting=null
     last??={span:0,metres:0,still:0,fast:0,said:false}
     last.still=0
     last.span+=dt
     last.metres+=d
     last.fast=s.fast?last.fast+dt:0
     if(!last.said&&last.span>=.43&&last.metres>(air?1.4:.54)){
       last.said=true;last.dashed=s.fast
       offer(air?(s.fast?'Dash':'Fly'):(s.fast?'Run':'Walk'),1,0,1.5,11)
     }else if(last.said&&!last.dashed&&last.fast>.56){
       last.dashed=true
       offer(air?'Dash':'Run',1,0,1.1,11)
     }
   }else if(last){
     last.still+=dt
     if(last.still>.18&&waiting?.priority===1)waiting=null
     if(last.still>.93){
       if(time-observed>3.6&&last.metres>=(air?3:1.6))offer(air?'Hover':'Rest',2,0,4.8,11)
       last=null
     }
   }
   if(pending||!waiting||s.busy||time<Math.max(after,waiting.at))return
   const {group}=waiting
   if(waiting.priority===3)observed=time
   waiting=null
   recent.set(group,time)
   return choose(group)
 }
 return {pause,tick}
}
