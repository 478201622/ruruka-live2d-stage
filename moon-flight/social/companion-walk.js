// A temporary invitation, never a saved home or an extra resident. Walk on
// the same private navigation surface as the player, including stall detours.
import {angle,clamp,coords,dist,flat,rad,tilt,wrap} from '../sim.js'
import {pos} from '../npc.js'
import {rambleStories,travelerId} from './ramble.js'
import {Steps} from '../stride.js'
import {shows} from '../revel/program.js'
import {performer,residentStride} from '../residents.js'
import {roofSidePerch} from './roof-companion.js'

export const partners={
 'hiakari-inori':{
   places:['gateTea'],loves:['fortune','tea'],pose:'promise',title:'并肩提灯',where:'风月间北门',
   tip:'签筒响过三声，北门的茶也快煮好了。',quote:'能这样并排吹吹夜风，真好。'},
 'kirishima-mio':{
   places:['gate','chime'],loves:['range'],pose:'wave',title:'敬礼看潮',where:'海上鸟居或太鼓桥',
   tip:'射靶时看准靶子停下来的那一刻，我帮你盯着。',quote:'看潮水涨起来了，快按快门！'},
 arch:{
   places:['glow','wish'],loves:['capsule','snack'],pose:'peace',title:'凑近比 V',where:'表参道或花灯街',
   tip:'先去转扭蛋，还是去小吃摊？我已经闻到甜味了！',quote:'嘿嘿，这次要把星星也框进来！'},
 ds:{
   places:['river'],loves:['stall'],pose:'think',title:'小鲸抱抱',where:'月读川床',
   tip:'金鱼摊那几条圆滚滚的小家伙，像不像我的小鲸灯？',quote:'拍完这张，我们去买海塩クリーム団子吧？'},
 star_lan:{
   places:['fireworks'],loves:['fireworks','range'],pose:'rally',title:'星纱欢呼',where:'海上舞殿',
   tip:'每打中一个靶子，就当作是舞殿亮起的一束花火。',quote:'准备好啦，和下一朵花火一起笑！'},
 tml:{
   places:['sakura'],loves:['stall'],pose:'promise',title:'回眸接花',where:'霞樱汀',
   tip:'去金鱼摊找找樱花斑吧，听说像一片游动的花瓣。',quote:'春天的风一直留在这里呢。'}
}

export function eligible(i){
 return !!i&&!i.rareGuest&&(!!travelerId(i)||!!(i.id&&['rig','cubism'].includes(i.asset?.kind)&&['guest','keeper'].includes(i.role)))
}
const ease=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt))
const space=1.6
const open=(city,p)=>!city.cell||(city.cell(...p)>>10)>=9
// The bridge lion's plinth and the skirts of the three round stages
// overhang the pedestrian grid. Allow room for ankles and the hem at rest.
const stages=shows.filter(s=>['lion','umbrella','fan','drum'].includes(s.id))
export function besideStage(p){
 for(const s of stages){
   const x=Math.abs(p[0]-s.p[0]),y=Math.abs(p[1]-s.p[1])
   if(x>2.1||y>2.1||Math.abs(p[2]-s.p[2])>1.06)continue
   if(s.id==='lion'?x<1.56&&y<1.99:x*x+y*y<(s.id==='fan'?1.42:1.54)**2)return false
 }
 return true
}
function clear(a,others,range){
 return !others.some(i=>Math.abs(i.z-a[2])<.93&&flat(a,pos(i))<range)
}
export function landing(city,p,q,others=[],range=.78){
 if(!open(city,q))return null
 const h=city.height(...q)
 if(!(h>0&&Math.abs(h-p[2])<.95))return null
 const point=[q[0],q[1],h]
 return besideStage(point)&&clear(point,others,range)&&city.line(p,point)?point:null
}
export function rambleDestination(city,site){
 // Leave room beside the lion's plinth and the spinning parasol. The pair
 // stays in reach of the original landmark and its E interaction.
 const shift=site.id==='chime'?[-1.74,.25]:site.id==='wish'?[-1.35,.18]:null
 return shift&&landing(city,site.p,coords(site.p,site.yaw,...shift))||site.p
}
// Try both shoulders before falling in behind. A very narrow pier may
// only admit the centre line of the last stretch that was actually walked.
export function sideSpot(w,side,others=[],at=null,trail=[],moving=false){
 const {p,yaw,city}=w
 let best,score=Infinity
 const bearing=at&&flat(at,p)>.1?angle(p,at):yaw+side*107
 const tryAt=(dir,cost,d=space)=>{
   const q=landing(city,p,coords(p,dir,d),others,d<1.2?.52:.76)
   if(!q)return
   const price=cost+Math.abs(wrap(dir-bearing))*.004+(!moving&&at&&!city.line(at,q) ? .78 : 0)
   if(price<score){score=price;best=q}
 }
 for(const k of [1,-1]){
   const base=k===1?0:.32
   for(const [offset,cost,d] of [[103,0],[87,.06],[115,.16,1.44],
     [126,.24],[132,.32,1.42],[146,.46],[149,.49,1.43],[69,.55]]){
     tryAt(yaw+side*k*offset,base+cost,d)
   }
   if(moving){
     tryAt(yaw+side*k*105,base+.205,1.09)
     tryAt(yaw+side*k*132,base+.34,1.16)
   }
 }
 // At a stop the chosen shoulder may be across a prop or the player.
 // Look on the arrival side before attempting a wide detour round them.
 if(!moving&&at&&(!best||flat(at,best)>1.8||!city.line(at,best))){
   for(const d of [space,1.8])for(const offset of [0,17,-17,35,-35]){
     tryAt(bearing+offset,.28+(d-space)*.65,d)
   }
 }
 if(best)return best
 for(const q of trail){
   if(flat(p,q)<1.38||flat(p,q)>1.96)continue
   const spot=landing(city,p,q,others)
   if(spot)return spot
 }
 for(const d of [space,1.25,.99]){
   for(const k of [180,165,-165,54,-54,20,-20,0,90,-90]){
     tryAt(yaw+side*k,Math.abs(180-Math.abs(k))*.006,d)
   }
   if(best)return best
 }
 return null
}

// Test a short segment in the private walking grid. The segment to a
// shoulder can cross the lead walker's feet even if both endpoints are free.
function steerAround(w,from,target,others,side,advance){
 const {city,p}=w
 const d=flat(from,p),gap=target?flat(from,target):0
 if(gap<.03&&!advance)return target
 const free=(q,limit=.87)=>{
   if(!open(city,q)||!city.line(from,q))return false
   const dx=q[0]-from[0],dy=q[1]-from[1]
   const t=clamp(((p[0]-from[0])*dx+(p[1]-from[1])*dy)/(dx*dx+dy*dy||1),0,1)
   if(Math.hypot(from[0]+t*dx-p[0],from[1]+t*dy-p[1])<Math.min(d,limit)-1e-6)return false
   return !others.some(i=>Math.abs(i.z-from[2])<.88&&flat(pos(i),q)<Math.min(flat(pos(i),from),.68))
 }
 if(advance){
   // Step out of the incoming line before a head-on start. An actor may
   // shuffle while pivoting, but neither shoe is carried through a wall.
   const [x,y]=advance
   const sign=Math.sign((from[0]-p[0])*y-(from[1]-p[1])*x)||side
   for(const k of [sign,-sign]){
     const q=[from[0]+k*y*.55+x*.2,from[1]-k*x*.55+y*.2,from[2]]
     if(free(q))return q
   }
 }
 if(!target||gap<.03)return target
 const reach=Math.min(gap,.64),yaw=angle(from,target)
 if(free(coords(from,yaw,reach))&&free(coords(from,yaw,Math.min(.16,reach))))return target
 const offset=wrap(angle(p,from)-yaw)
 const k=offset===0?side:Math.sign(offset)
 for(const v of [32,60,87,110]){
   for(const dir of [k,-k]){
     const q=coords(from,yaw+v*dir,reach)
     if(free(q)&&free(coords(from,yaw+v*dir,Math.min(.15,reach))))return q
   }
 }
 return target
}

export class CompanionWalk{
 constructor(){
   this.member=null
   this.surroundings=()=>null
 }
 get actor(){return this.member}
 get model(){return this.member?.model||null}
 get id(){return travelerId(this.member)}
 get profile(){return this.model?partners[this.model]:null}
 get waiting(){return !!this.pause&&this.pause!=='air'}
 matches(i){
   return !!this.actor&&!!i&&(i===this.actor||(this.id?travelerId(i)===this.id:i.id===this.actor.id))
 }
 join(w,i,keeper){
   if(!eligible(i)||this.matches(i))return false
   const name=rambleStories[travelerId(i)]?.name||i.label||i.name||'旅人'
   // A street invitation retains the original skinned mesh. Imported 2D art
   // keeps its local asset ID and binding, with a separate temporary transform.
   const actor=this.member=i.body3D?i:{id:i.id,model:i.model,asset:i.asset,size:i.size,line:i.line,yaw:null}
   Object.assign(actor,{name,label:name,companion:true,stride:i.stride||residentStride(i.model),
     behavior:{mode:'escort',speed:1.6,radius:4}})
   this.pause=''
   this.rejoined=false
   this.keeper=keeper
   this.side=wrap(angle(w.p,pos(i))-w.yaw)<0?-1:1
   this.age=this.distance=this.margin=this.reframe=0
   this.lensAt=w.time
   this.reaction=this.localAnswer=this.swap=this.celebration=null
   this.trail=[]
   this.last=w.p.slice()
   this.place(landing(w.city,w.p,pos(i))||sideSpot(w,this.side)||w.p)
   this.locate(w)
   return true
 }
 leave(){
   this.clearPerch()
   this.member=null;this.pause=''
   this.localAnswer=this.feet=this.w=this.reaction=this.last=this.trail=this.goal=this.swap=this.celebration=null
 }
 clearPerch(){
   this.ledge=this.perch=null
   if(this.actor)this.actor.perched=0
 }
 place(p){
   this.clearPerch()
   const i=this.actor
   ;[i.x,i.y,i.z]=p
   i.obscured=false
   i.rhythm={offset:.41,phase:0,dx:0,dy:0,amount:0,attention:1,scan:0}
   this.feet=new Steps(i)
   if(i.body3D){
     i.rhythm.hips=i.rhythm.head=i.rhythm.chest=i.yaw??0
     this.feet.started=true
   }
   this.speed=this.blocked=this.replan=0
   this.bend=null
   this.checkBend=0
   this.goal=null
 }
 locate(w,others=[]){
   const i=this.actor
   if(!i)return
   this.w=w
   if(w.roof||w.actor?.aboard){
     if(i.floating){
       const ledge=w.roof&&w.motion?.ledge
       if(ledge!==this.ledge){
         this.ledge=ledge
         this.perch=ledge?roofSidePerch(w.city,w.roof,w.p,w.yaw,this.side):null
       }
       this.aerial(w.p,w.yaw,0,w.city,true)
     }
     else this.pause=w.roof?'roof':'boat'
     return
   }
   const returning=!!this.pause
   if(this.waiting)this.rejoined=true
   this.pause=''
   if(returning||flat(w.p,this.last)>3.6||flat(w.p,pos(i))>9.6||Math.abs(w.p[2]-this.last[2])>1.4){
     this.trail=[]
     this.swap=null
     this.place(sideSpot(w,this.side,others)||sideSpot(w,this.side)||w.p)
     this.last=w.p.slice()
   }
   // Keep gifts and choices at their own landmark, including a second
   // stop by the same model. Elsewhere this is a normal travelling guest.
   const near=w.nearby(4.25)
   i.site=i.model&&near&&performer(near.id,this.keeper)===i.model?near.id:null
   i.role=i.site?'resident':'guest'
 }
 // Only visitors with a hovering rig can leave the boardwalk. Keep the
 // rest on real ground until the next landing, including stand-only roofs.
 aerial(p,yaw,dt,city,roof=false){
   const i=this.actor
   if(!i)return
   if(!roof)this.clearPerch()
   if(!i.floating){this.pause='ground';return}
   const first=this.pause!=='air'
   this.pause='air'
   const from=pos(i),height=roof?.09:-i.size*.47
   const clear=q=>!city?.solid||[.22,.78,1.35].every(z=>!city.solid(q[0],q[1],q[2]+z))
   const targets=[this.side,-this.side,0].map(k=>coords(p,yaw,k?-.18:-1.7,1.52*k,height))
   let target=targets.find(clear)||coords(p,yaw,-.6,this.side*1.36,height+.94)
   const seat=this.perch,k=seat?this.w.motion.weights.sit_ledge||0:0
   if(k){
     // Ease over the lip first; the second seat does not move with the lens.
     target=target.map((v,j)=>v+(seat.p[j]-v)*k)
     target[2]+=.19*Math.sin(k*Math.PI)
   }
   i.perched=k
   if(!clear(target)){i.obscured=true;return}
   i.obscured=false
   const d=dist(from,target),t=d>7||first&&roof?1:1-Math.exp(-dt*7.8)
   const q=from.map((v,j)=>v+(target[j]-v)*t)
   if(!clear(q)){i.obscured=true;return}
   ;[i.x,i.y,i.z]=q
   const r=i.rhythm
   const inward=seat?seat.side: this.side
   r.hips+=clamp(wrap(yaw-inward*(19-13*k)-r.hips),-dt*235,dt*235)
   r.head=r.chest=r.hips
   r.amount=ease(r.amount,Math.min(1,d),8,dt)
 }
 // A companion in single file is closer to the lens than the player. Ease
 // the lower frame edge toward their feet without moving the camera through
 // railings or changing the player's zoom, orbit, or photographic settings.
 frame(w,f,ratio=16/9){
   if(!this.actor||this.pause||f.photo)return
   const foot=f.walk.companionFoot=pos(this.actor),{cam}=f
   const dt=clamp(w.time-this.lensAt,0,.12)
   this.lensAt=w.time
   const auto=!w.pan&&w.range>=3.5&&!w.watchFrom
   const margin=auto?clamp(cam.pitch-cam.fov*.5-tilt(cam.p,foot)+4,0,15):0
   this.margin=ease(this.margin,margin,margin>this.margin?6:3.6,dt)
   cam.pitch-=.55*this.margin
   cam.fov+=Math.min(Math.max(0,69-cam.fov),.9*this.margin)
   // Leave the fixed dialogue lane free in a tight two-shot. Bias only the
   // automatic lens, never the player's steering or the camera position.
   const a=wrap(angle(cam.p,foot)-cam.yaw)
   const limit=Math.atan(Math.tan(cam.fov*.5*rad)*ratio*(a<0 ? .52 : .78))/rad
   const bias=auto&&ratio>=1&&Math.abs(a)<61?clamp(a-clamp(a,-limit,limit),-9,6):0
   this.reframe=ease(this.reframe,bias,5.6,dt)
   cam.yaw=wrap(cam.yaw+this.reframe)
 }
 switchSide(){
   if(!this.w||!this.actor||this.waiting)return
   this.side*=-1
   this.goal=null
   this.swap={via:true,until:this.age+3.8}
 }
 step(w,dt,hold=false,others=[]){
   if(!this.actor||dt<=0)return
   this.locate(w,others)
   if(this.pause){
     if(this.pause==='air')this.aerial(w.p,w.yaw,dt,w.city,true)
     return
   }
   const i=this.actor,r=i.rhythm,at=pos(i),p=w.p
   const d=flat(p,at),moved=flat(this.last,p)
   const pace=Math.min(4.5,moved/dt)
   let incoming
   if(d<2.08&&moved>.001){
     const x=(p[0]-this.last[0])/moved,y=(p[1]-this.last[1])/moved
     const dx=i.x-p[0],dy=i.y-p[1]
     if(dx*x+dy*y>0&&Math.abs(dx*y-dy*x)<.86)incoming=[x,y]
   }
   this.last=p.slice()
   this.age+=dt
   if(!this.trail.length||flat(this.trail[0],p)>.108){
     this.trail.unshift(p.slice())
     if(this.trail.length>72)this.trail.pop()
   }
   const key=this.model&&this.surroundings(w)
   if(key!==this.reaction?.key)this.reaction=key?{key,time:0}:null
   if(this.reaction)this.reaction.time+=dt
   if(this.celebration&&(this.celebration.time+=dt)>5.2)this.celebration=null
   if(this.swap){
     // Walk around the player's back. Never run through the middle or force
     // a side change when a rail, a stall or another person fills the slot.
     const mid=landing(w.city,p,coords(p,w.yaw,-1.44),others)
     const next=landing(w.city,p,coords(p,w.yaw,-.38,1.55*this.side),others)
     if(!mid||!next||hold||this.age>=this.swap.until||!w.city.line(mid,next))this.swap=null
     else {
       if(flat(mid,at)<.22)this.swap.via=false
       this.goal=this.swap.via?mid:next
       if(!this.swap.via&&flat(at,next)<.09)this.swap=null
     }
   }
   const settled=Math.abs(d-space)<.07||this.goal&&flat(this.goal,at)<.05&&d>1.36&&d<1.84
   const rest=!this.swap&&pace<.05&&settled&&besideStage(at)&&clear(at,others,.71)&&w.city.line(p,at)
   if(hold)this.goal=null
   else if(rest)this.goal=at
   else if(!this.swap&&((this.replan-=dt)<=0||!this.goal)){
     this.replan=.09
     this.goal=sideSpot(w,this.side,others,at,this.trail,pace>.12)||sideSpot(w,this.side,[],at,this.trail,pace>.12)
     if(this.goal){
       const bearing=wrap(angle(p,this.goal)-w.yaw)
       if(Math.abs(bearing)<155)this.side=bearing<0?-1:1
     }
   }
   let q=rest?null:this.goal
   if(q&&!w.city.line(at,q)){
     // If a shoulder is behind a corner, steer for the last visible point
     // *ahead*. Turning back for a passed point makes tight bends oscillate.
     q=this.trail.find(a=>flat(a,p)>.94&&flat(a,p)<d-.05&&flat(a,at)>.1&&w.city.line(at,a))||null
     if(!q&&(d>1.85||!w.city.line(at,p))){
       if(this.bend&&(flat(at,this.bend)<.07||!w.city.line(at,this.bend)))this.bend=null
       if(!this.bend&&this.age>=this.checkBend){
         const route=w.city.route?.(at.slice(0,2),p.slice(0,2))
         this.bend=route?.findLast(a=>flat(at,a)>.05&&w.city.line(at,a))
         this.checkBend=this.age+(this.bend ? .1 : .44)
       }
       q=this.bend
     }else this.bend=null
   }
   if(!hold&&!rest&&(incoming||d<1.85||this.blocked>.12))
     q=steerAround(w,at,q,others,this.side,incoming)
   const gap=q?flat(q,at):0
   const dx=gap?(q[0]-i.x)/gap:0,dy=gap?(q[1]-i.y)/gap:0
   let traveled=0
   // Catch the next straight segment before the player disappears around
   // a second corner. Only the settling turn is shortened, not the stride.
   const turn=dt*(1+Math.min(1,pace*.4+gap*.2)+clamp((d-2.45)*.47,0,1.75))
   // Hovering visitors can turn in the air without planting two feet first.
   if(gap>.028&&(this.feet.steer(dx,dy,turn)||incoming||i.floating)){
     const v=Math.min(d>3?6.15:5.66,Math.sqrt(12*gap+pace*pace),pace+gap*3.46)
     this.speed=ease(this.speed,v,incoming?26:11,dt)
     const step=Math.min(gap,this.speed*dt)
     const next=[i.x+dx*step,i.y+dy*step]
     const blocked=(a,radius)=>flat(a,next)<radius&&flat(a,next)<flat(at,a)
     if(!blocked(p,.85)&&!others.some(j=>Math.abs(j.z-i.z)<.88&&blocked(pos(j),.66))
       &&open(w.city,next)&&w.city.line(at,next)){
       i.x=next[0];i.y=next[1];i.z=w.city.height(...next)
       r.dx=dx;r.dy=dy
       traveled=step
     }
   }
   this.distance+=traveled
   if(!traveled)this.speed=0
   this.blocked=hold||rest||traveled>.0001||!this.goal||gap<.06&&q?0:this.blocked+dt
   if(!hold&&this.goal&&this.blocked>1.55){
     // Reset both soles, not only the body. Nothing is left planted on the
     // opposite shore after a quick travel, a hairpin turn or a narrow gate.
     this.place(this.goal)
     return
   }
   r.amount=ease(r.amount,Math.min(1,this.speed/1.7),11,dt)
   r.scan=.27*Math.sin(this.age*.73)
   r.attention=ease(r.attention,hold?1:.72-.5*r.amount,4,dt)
   if(i.body3D&&!traveled&&(rest||hold||!q)){
     const yaw=angle(at,p)
     // Finish the turn on the planted side even when a conversation holds
     // the route. The head can glance farther than the shoulders.
     const turn=wrap(yaw-r.hips)
     const target=hold?turn:turn-clamp(turn,-34,34)
     if(Math.abs(target)>.75){
       this.feet.steer(Math.sin((r.hips+target)*rad),Math.cos((r.hips+target)*rad),dt)
     }
   }
   this.feet.step(traveled?dt:turn,traveled,gap,(x,y)=>w.city.height(x,y),hold)
 }
}
