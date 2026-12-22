import examples from './examples.js'
import {aim,clamp,devices,dist,focus,initial,instructions,legal,makeBoard,recover,trace,wrap} from './sim.js'
export const empty=()=>({id:0,seed:27,actions:[],records:{}})
export function medals(b,history){
 const won=history.at(-1)?.after.status==='won',s=history.at(-1)?.after||initial(b)
 const assist=history.some(r=>r.advanced&&(r.pair||
   r.events.some(e=>e.kind==='stop'&&r.mechanism?.d<=e.d)))
 return [['按顺序飞过全部地标',won],['沿途收集至少 3 枚星铃',won&&s.found.length>=3],['用机关或异牌连飞抵达地标',won&&assist]]
}
export class Race{
 constructor(city,saved){
   this.city=city;this.records={}
   try{
     const {id,seed,actions,records,rules,classic}=saved
     if(Number.isInteger(id)&&id>=0&&id<=2&&Number.isInteger(seed)&&seed>0&&seed<1e7){
       // Keep the former bell race intact. Its actions and high scores
       // belong to a different set of goals and cannot be replayed as stops.
       if(rules==='stops-v1'){
         this.classic=classic
         if(records&&typeof records==='object')this.records=records
         this.reset(id,seed,actions)
       }else{
         if(actions?.length||Object.keys(records||{}).length)this.classic={id,seed,actions,records}
         this.reset(id,seed)
       }
       return
     }
   }catch{}
   this.reset(0,27)
 }
 reset(id=this.board.id,seed=this.board.seed,actions=[]){
   this.board=makeBoard(this.city,id,seed)
   this.history=recover(this.board,actions)
   this.s=this.history.at(-1)?.after||initial(this.board)
   this.resetPlan()
 }
 get base(){return this.lead?.after||this.s}
 get hand(){return legal(this.board,this.base)}
 get plans(){return this.lead?[this.lead,this.r]:[this.r]}
 get example(){
   const route=examples[this.board.seed+'/'+this.board.id]
   if(!route||this.done||this.s.turn%2!==0||this.s.turn>=route.length)return null
   let s=initial(this.board)
   const pair=[]
   for(let i=0;i<Math.min(route.length,this.s.turn+2);i++){
     const [id,card,device,at]=route[i],second=i%2===1
     const b=id===-1?focus(this.board,s):this.board.bells[id]
     const m=aim(this.board,s,b,card,second,{device,at})
     if(i<this.s.turn){
       const prev=this.history[i]
       if(prev.linked!==second||Object.keys(m).some(k=>m[k]!==prev.move[k]))return null
       s=prev.after;continue
     }
     const piece=trace(this.board,s,m,second)
     piece.target=b
     pair.push(piece);s=piece.after
   }
   return pair
 }
 tryExample(){
   const pair=this.example
   if(!pair)return false
   const last=pair.at(-1)
   this.lead=pair.length===2?pair[0]:null
   this.target=last.target;this.m={...last.move}
   this.refresh()
   return true
 }
 get playable(){return !this.done&&(this.r.total>.84||this.r.advanced)}
 get mayLink(){return !this.lead&&this.playable&&this.r.after.status==='plan'}
 get done(){return this.s.status!=='plan'}
 get next(){return focus(this.board,this.base)}
 get bells(){return this.board.bells.filter(b=>!this.base.found.includes(b.id))}
 get book(){return this.records[this.board.id]||{best:0,stars:0}}
 save(){return {rules:'stops-v1',...(this.classic?{classic:this.classic}:{}),id:this.board.id,seed:this.board.seed,actions:instructions(this.history),records:this.records}}
 resetPlan(){
   this.lead=null;this.target=null
   if(this.done){
     this.r=this.history.at(-1);this.m=this.r.move;return
   }
   this.suggest()
 }
 suggest(){
   this.target=this.next
   this.m=aim(this.board,this.base,this.target,'feather',!!this.lead)
   this.refresh()
   this.detour()
 }
 // Only assist an otherwise unlaunchable aim. Never choose a card or
 // spend a device on the player's behalf, and leave manual steering alone.
 detour(){
   if(this.playable||this.target!==this.next||this.m.device)return
   let best=null,cost=Infinity
   for(const offset of [0,35,-35,70,-70,105,-105,145,-145,180]){
     for(const pitch of [this.m.pitch,35,-25]){
       const move={...this.m,yaw:wrap(this.m.yaw+offset),pitch}
       const leg=trace(this.board,this.base,move,!!this.lead)
       if(leg.blocked)continue
       const d=dist(leg.after.p,this.next.p)+Math.abs(offset)*.01
       if(d<cost){best=leg;cost=d}
     }
   }
   if(best){
     this.m=best.move
     this.r=best
     this.r.detour=true
   }
 }
 refresh(){
   this.r=trace(this.board,this.base,this.m,!!this.lead)
   this.baseline=this.m.device?trace(this.board,this.base,{...this.m,device:null},!!this.lead):null
 }
 point(target){
   if(this.done)return
   this.target=target||this.next
   this.m=aim(this.board,this.base,this.target,this.m.card,!!this.lead,this.m)
   this.refresh()
   this.detour()
 }
 turn(yaw,pitch){
   if(this.done)return
   this.target=null
   this.m={...this.m,yaw:wrap(yaw),pitch:clamp(pitch,-36,42)}
   this.refresh()
 }
 pick(card){
   if(this.done||!this.hand.includes(card))return
   const old=this.m.card
   this.m={...this.m,card}
   if(card==='curl'&&old===card)this.m.side*=-1
   if(this.target===this.next)this.point(this.next)
   else this.refresh()
 }
 use(id){
   if(this.done||!Object.hasOwn(devices,id)||this.base.stock[id]<1)return
   this.m={...this.m,device:this.m.device===id?null:id}
   this.refresh()
 }
 slide(k){
   if(this.done||!this.m.device)return
   this.m={...this.m,at:clamp(k,.16,.84)};this.refresh()
 }
 link(){
   if(this.lead){
     this.m={...this.lead.move};this.target=this.lead.target
     this.lead=null;this.refresh();return true
   }
   if(!this.mayLink)return false
   this.lead=this.r;this.lead.target=this.target
   this.suggest()
   return true
 }
 finish(steps){
   // Commit after animation. Navigating away mid-flight leaves the last checkpoint intact.
   this.history.push(...steps)
   this.s=this.history.at(-1).after
   if(this.s.status==='won'){
     const stars=medals(this.board,this.history).filter(k=>k[1]).length
     const r=this.book
     if(!r.best||r.best<this.s.score){
       this.records[this.board.id]={stars:Math.max(stars,r.stars||0),best:this.s.score,
        seed:this.board.seed,actions:instructions(this.history)}
     }else if(stars>r.stars)r.stars=stars
   }
   this.resetPlan()
 }
 undo(){
   if(this.lead)return this.link()
   if(!this.history.length)return false
   const r=this.history.pop()
   const prev=r.linked?this.history.pop():null
   this.s=(prev||r).before;this.lead=prev
   this.target=null;this.m={...r.move};this.refresh()
   return true
 }
}
