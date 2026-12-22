// A Live2D portrait keeps its ground anchor. Only the light travels. The route,
// dialogue and saved home use the same planner as the optional walking mode.
import {clamp,flat,smooth,coords} from './sim.js'
import {pos} from './npc.js'
import {Routine} from './routines.js'

// Links select a local preset. No query value is used as a file or command.
const trials=new Map([
 ['travel=1',{model:'kirishima-mio',spot:'glow'}],
 ['stride=1',{model:'kirishima-mio',spot:'glow',action:'showSteps'}],
 ['vrm=1',{visitor:'anna',spot:'glow'}],
 ['travel=petals',{model:'hiakari-inori',spot:'gate'}],
 ['travel=tide',{model:'kirishima-mio',spot:'glow'}],
 ['travel=stars',{model:'star_lan',spot:'fireworks'}],
 ['vrm=anna',{visitor:'anna',spot:'glow',action:'swapPath'}],
 ['vrm=fawn',{visitor:'fawn',spot:'parasol',action:'pace/spring'}],
 ['vrm=pixie',{visitor:'pixie',spot:'fireworks'}]
])
export function trialAt(params){
 for(const k of ['vrm','travel','stride']){
   const item=trials.get(k+'='+params.get(k))
   if(item)return item
 }
 return null
}

export const travelTypes={
 stars:{name:'流萤',tone:[1.98,1.24,.24],shine:[.58,1.93,1.51]},
 petals:{name:'落樱',tone:[2.18,.35,.61],shine:[2.3,1.15,.78]},
 tide:{name:'水镜',tone:[.22,1.38,2.25],shine:[.74,.62,2.6]},
 walk:{name:'原步态'}
}
export function travelName(value,model){
 if(value===undefined){
   if(model==='hiakari-inori'||model==='tml')return 'petals'
   if(model==='kirishima-mio'||model==='ds')return 'tide'
   return 'stars'
 }
 if(typeof value!=='string'||!Object.hasOwn(travelTypes,value))throw Error('请检查旅人的移动方式')
 return value
}
export function stagePoint(city,site){
 const advance=site.id==='parasol'?7:site.id==='fireworks'?.5:0
 const [x,y]=coords(site.p,site.yaw,advance)
 return {...site,p:[x,y,city.height(x,y)]}
}
export const passage=i=>i.rhythm?.passage
export function activity(city,item,options){
 const travel=travelName(item.travel,item.model)
 if(travel==='walk')return new Routine(city,item,options)
 return new Transfer(city,{...item,travel},options)
}

const depart=.54,arrive=.47
function compose(f){
 const t=f.time
 f.progress=clamp((t-depart)/f.span,0,1)
 f.fade=smooth((t-.11)/(depart-.11))
 f.reveal=smooth((t-depart-f.span-.085)/arrive)
 f.visibility=1-f.fade+f.reveal
 f.end=depart+f.span+arrive+.085+.36
}
class Transfer extends Routine{
 constructor(city,item,options){
   super(city,item,options)
   this.pause=this.rehearsal?.2:.54
   this.followRange=Math.max(4.6,this.range+2.1)
 }
 clear(q,player,neighbors){
   if(!this.safe(q))return false
   const z=this.city.height(...q)+this.lift
   if(Math.abs(z-player[2])<1.14&&flat(q,player)<1.16)return false
   // Reserve the destination until landing. Never strand a figure in another
   // traveller, behind a closed door or directly inside the player.
   return !neighbors.some(other=>{
     if(other.id===this.actor.id)return false
     const dest=passage(other)?.to
     return Math.abs(other.z-z)<1&&flat(q,pos(other))<.8||
       dest&&Math.abs(dest[2]-z)<1&&flat(q,dest)<.8
   })
 }
 advance(dt,player,hold,neighbors,at,d,seen){
   const i=this.actor,r=i.rhythm,f=r.passage,mode=i.behavior.mode
   if(f){
     if(hold&&!f.landed)f.returning=true
     f.time+=Math.min(dt,.085)*(f.returning?-1.48:1)
     compose(f)
     if(!f.landed&&!f.returning&&f.progress>=.78){
       if(!this.clear(f.to,player,neighbors))f.returning=true
       else{
         // Both anchors are completely transparent at this point.
         i.x=f.to[0];i.y=f.to[1];i.z=f.to[2]
         f.landed=true
       }
     }
     if(f.time<=0||f.time>=f.end){
       r.passage=null
       this.target=null
       this.pause=f.returning?1.65:this.rehearsal?.96:mode==='escort'?1.05:mode==='greet'?1.75:3.3+this.rand()*2.4
     }
     return
   }
   this.pause=Math.max(0,this.pause-dt)
   if(hold||this.pause||mode==='still')return
   if(!this.rehearsal&&seen&&d<(mode==='escort'&&i.role!=='resident'?1.95:2.6))return
   const q=this.goal(player,d,seen,dt)
   if(!q)return
   const gap=flat(at,q)
   if(gap<Math.min(.43,this.range*.65)||!this.clear(q,player,neighbors)){
     this.target=null;this.pause=.38;return
   }
   const to=[q[0],q[1],this.city.height(...q)+this.lift]
   r.passage={kind:i.travel,from:at,to,span:clamp(.32+gap*.184/i.behavior.speed,.48,1.49),
     time:0,landed:false,returning:false}
   compose(r.passage)
 }
}
