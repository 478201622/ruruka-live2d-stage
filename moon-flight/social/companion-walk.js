// A temporary invitation, never a saved home or an extra resident. Walk on
// the same private navigation surface as the player, including stall detours.
import {angle,coords,flat,wrap} from '../sim.js'
import {hosts,pos} from '../npc.js'
import {Steps} from '../stride.js'
import {performer,residentStride} from '../residents.js'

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

const ease=(a,b,k,dt)=>a+(b-a)*(1-Math.exp(-k*dt))
const space=1.6
const open=(city,p)=>!city.cell||(city.cell(...p)>>10)>=9
function clear(a,others,range){
 return !others.some(i=>Math.abs(i.z-a[2])<.93&&flat(a,pos(i))<range)
}
export function landing(city,p,q,others=[],range=.78){
 if(!open(city,q))return null
 const h=city.height(...q)
 if(!(h>0&&Math.abs(h-p[2])<.95))return null
 const point=[q[0],q[1],h]
 return clear(point,others,range)&&city.line(p,point)?point:null
}
// Try both shoulders before falling in behind. A very narrow pier may
// only admit the centre line of the last stretch that was actually walked.
export function sideSpot(w,side,others=[],at=null,trail=[]){
 const {p,yaw,city}=w
 let best,score=Infinity
 const bearing=at&&flat(at,p)>.1?angle(p,at):yaw+side*107
 const tryAt=(dir,cost,d=space)=>{
   const q=landing(city,p,coords(p,dir,d),others,d<1.2?.52:.76)
   if(!q)return
   const price=cost+Math.abs(wrap(dir-bearing))*.004
   if(price<score){score=price;best=q}
 }
 for(const k of [1,-1]){
   const base=k===1?0:.32
   for(const [offset,cost] of [[103,0],[87,.06],[126,.23],[146,.46],[69,.48]]){
     tryAt(yaw+side*k*offset,base+cost)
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

export class CompanionWalk{
 constructor(){
   this.member=null
   this.surroundings=()=>null
 }
 get actor(){return this.member}
 get model(){return this.member?.model||null}
 get profile(){return this.model&&partners[this.model]}
 matches(i){return !!this.model&&i.model===this.model}
 join(w,i,keeper){
   if(!i||!Object.hasOwn(partners,i.model)||this.matches(i))return false
   const actor=this.member={id:i.id,model:i.model,name:hosts[i.model][0],size:i.size,yaw:null,
     stride:residentStride(i.model),behavior:{mode:'escort',speed:1.6,radius:4},
     label:hosts[i.model][0],companion:true}
   this.keeper=keeper
   this.side=wrap(angle(w.p,pos(i))-w.yaw)<0?-1:1
   this.age=0
   this.reaction=null
   this.trail=[]
   this.last=w.p.slice()
   this.place(landing(w.city,w.p,pos(i))||sideSpot(w,this.side)||w.p)
   this.locate(w)
   return true
 }
 leave(){
   this.member=null
   this.feet=this.w=this.reaction=this.last=this.trail=this.goal=null
 }
 place(p){
   const i=this.actor
   ;[i.x,i.y,i.z]=p
   i.rhythm={offset:.41,phase:0,dx:0,dy:0,amount:0,attention:1,scan:0}
   this.feet=new Steps(i)
   this.speed=this.blocked=this.replan=0
   this.goal=null
 }
 locate(w,others=[]){
   const i=this.actor
   if(!i)return
   this.w=w
   if(flat(w.p,this.last)>3.6||flat(w.p,pos(i))>6.4||Math.abs(w.p[2]-i.z)>2.25){
     this.trail=[]
     this.place(sideSpot(w,this.side,others)||sideSpot(w,this.side)||w.p)
     this.last=w.p.slice()
   }
   // Keep gifts and choices at their own landmark, including a second
   // stop by the same model. Elsewhere this is a normal travelling guest.
   const near=w.nearby(4.25)
   i.site=near&&performer(near.id,this.keeper)===i.model?near.id:null
   i.role=i.site?'resident':'guest'
 }
 step(w,dt,hold=false,others=[]){
   if(!this.actor||dt<=0)return
   this.locate(w,others)
   const i=this.actor,r=i.rhythm,at=pos(i),p=w.p
   const d=flat(p,at),moved=flat(this.last,p)
   const pace=Math.min(4.5,moved/dt)
   this.last=p.slice()
   this.age+=dt
   if(!this.trail.length||flat(this.trail[0],p)>.108){
     this.trail.unshift(p.slice())
     if(this.trail.length>46)this.trail.pop()
   }
   const key=this.surroundings(w)
   if(key!==this.reaction?.key)this.reaction=key?{key,time:0}:null
   if(this.reaction)this.reaction.time+=dt
   const rest=pace<.05&&Math.abs(d-space)<.07&&clear(at,others,.71)&&w.city.line(p,at)
   if(hold||rest)this.goal=null
   else if((this.replan-=dt)<=0||!this.goal){
     this.replan=.09
     this.goal=sideSpot(w,this.side,others,at,this.trail)||sideSpot(w,this.side,[],at,this.trail)
     if(this.goal){
       const bearing=wrap(angle(p,this.goal)-w.yaw)
       if(Math.abs(bearing)<155)this.side=bearing<0?-1:1
     }
   }
   let q=this.goal
   if(q&&!w.city.line(at,q)){
     q=this.trail.find(a=>flat(a,p)>.94&&flat(a,at)>.1&&w.city.line(at,a))||null
   }
   const gap=q?flat(q,at):0
   const dx=gap?(q[0]-i.x)/gap:0,dy=gap?(q[1]-i.y)/gap:0
   let traveled=0
   const turn=dt*(1+Math.min(1,pace*.4+gap*.2))
   if(gap>.028&&this.feet.steer(dx,dy,turn)){
     const v=Math.min(5.66,Math.sqrt(12*gap+pace*pace),pace+gap*3.46)
     this.speed=ease(this.speed,v,11,dt)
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
   if(!traveled)this.speed=0
   this.blocked=hold||rest||traveled>.0001||!this.goal?0:this.blocked+dt
   if(!hold&&this.goal&&(d>5.32||this.blocked>.91||d<.65)){
     // Reset both soles, not only the body. Nothing is left planted on the
     // opposite shore after a quick travel, a hairpin turn or a narrow gate.
     this.place(this.goal)
     return
   }
   r.amount=ease(r.amount,Math.min(1,this.speed/1.7),11,dt)
   r.scan=.27*Math.sin(this.age*.73)
   r.attention=ease(r.attention,hold?1:.72-.5*r.amount,4,dt)
   this.feet.step(traveled?dt:turn,traveled,gap,(x,y)=>w.city.height(x,y),hold)
 }
}
