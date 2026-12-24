// The sky is rendered several times per frame (reflection, still samples).
// Advance footsteps and trails once in prepare, then replay the same batch.
import {rigid,matrix,transform,bodyMatrix} from '../pilot.js'
import {add,dist,coords,smooth} from '../sim.js'
import {TAU,times} from '../ornaments.js'
import {fits,headMatrix,point,S} from './poses.js'

const {sin,cos}=Math
const sparks=[3.37,1.74,.41]
const cyan=[.13,1.88,3.17]
const lilac=[1.83,.82,3.12]
const offset=(m,p,rx,ry,rz)=>transform(m,rigid(times(p,S),rx,ry,rz))
function enlarged(model,k){
 const m=model.slice()
 for(let i=0;i<12;i++)m[i]*=k
 return m
}

export function attachments(){
 let id='',time=0,spin=0,amount=0,previous,raised=0,air=false,lamp='',count=0
 let tip=null,items=[],trailTick=0,lights=[],spots
 const emit=(p,life)=>items.push({p,age:0,life,seed:count++*2.413})
 function prepare(f,closet,prizes,fan,dt,t){
   const {hero:h,walk,photo}=f
   const next=fits(prizes.aura,closet.id)?prizes.aura:''
   const moved=previous?dist(h.p,previous):0
   const warp=moved>Math.max(2.5,dt*40)
   if(id!==next||warp){
     id=next
     raised=0;air=false;lamp='';trailTick=0;items=[]
   }
   tip=null;lights=[]
   time=(h.poseTime??h.gait?.time??photo?.poseTime??t)+(photo?.drift||0)
   if(walk?.spots)spots=walk.spots
   const motion=h.gait?.armMotion||h.gait
   amount=motion?.amount||0
   if(!dt)return
   previous=h.p.slice()
   const speed=warp?0:Math.min(21,moved/dt)
   if(fan?.id==='glow_pinwheel')spin=(spin+dt*(1.44+Math.min(22,1.68*speed+3.4*amount)))%TAU
   if(!id)return
   items=items.filter(v=>(v.age+=dt)<v.life)
   if(f.trial||walk?.audition||f.watchTank)return
   const model=bodyMatrix(h.p,h.yaw,h.size||1.07)
   const airborne=!!(h.flight>.28||h.gait?.landing?.air>.15)
   if(walk&&(id==='sakura_step'||id==='tear_ripple')){
     // One petal imprint per pair of footfalls. Both feet make ripples.
     const feet=h.recital?.feet||[]
     const current=feet.reduce((bits,q)=>bits|(q.lift>1.1?(q.side<0?1:2):0),0)
     for(const foot of feet){
       const bit=foot.side<0?1:2
       if(!(raised&bit)||current&bit||!amount||airborne)continue
       if(id==='sakura_step'&&bit===2)continue
       const {ankle,floor}=foot
       // Paving stones and bridge planks extend a few centimetres above
       // the navigation grid. Float the thin water film above that relief.
       emit(point(model,[ankle[0],floor+19,ankle[2]+12]),id==='sakura_step'?2.32:1.1)
     }
     raised=current
   }else if(id==='gold_bell_note'){
     const nearby=spots?.find(q=>dist(coords(q.p,q.yaw,.13,.76,1.04),h.p)<1.72)?.id||''
     if(air!==airborne||nearby&&nearby!==lamp){
       emit(point(model,[144,714,12]),1.22)
       emit(point(model,[157,681,20]),.97)
     }
     lamp=nearby
   }else if(id==='star_trail'&&(airborne||amount>.56&&motion.run>.23)){
     trailTick-=dt
     if(trailTick<=0&&speed>.18){
       trailTick=.065
       emit(point(model,[sin(time*25)*121,510+76*cos(time*21),-134]),.92)
     }
   }
   air=airborne
 }
 function paint(s,draw,model,pose,skin,prizes,fan){
   const {dye,head}=prizes
   const mount=headMatrix(model,pose,skin,head)
   if(mount){
     draw(s,head,mount,dye)
     if(head==='goldfish_clip'){
       draw(s,'goldfish_tail',offset(mount,[8,0,7],0,.41*sin(time*4.2),.21*sin(time*3.7)),dye)
     }else if(head==='star_beret'){
       const swing=.11*sin(time*2.7)+amount*.41*sin(time*9)
       draw(s,'beret_charm',offset(mount,[27,2.1,47.2],-.18,0,.47+swing),dye)
     }else if(head==='sakura_pin'){
       for(const side of [-1,1]){
         const swing=.19*sin(time*3.7)+amount*.43*sin(time*15+side)
         draw(s,'petal',offset(mount,[side*13,-12,9],swing,0,swing+side*.32),dye)
       }
     }
   }
   if(fan?.id){
     const handle=transform(model,fan.local)
     draw(s,fan.id,handle,dye)
     if(fan.id==='glow_pinwheel')draw(s,'spinner',offset(handle,[0,105,12],0,0,spin),dye)
     if(fan.id==='sparkler_stick')tip=point(handle,[0,117,0])
   }
   if(id==='firefly_orbit'){
     lights=[]
     for(const side of [-1,1]){
       const a=time*1.39+side*.58
       const m=offset(model,[side*(159+39*sin(a)),693+21*side+30*sin(a*1.63),95*cos(a)],0,a,-.41*cos(a))
       draw(s,'mote',enlarged(m,1.48),dye)
       lights.push(point(m,[0,0,0]))
     }
   }else if(id==='moon_petal_halo'){
     lights=[]
     for(let i=0;i<14;i++){
       const a=time*.86+TAU*i/14
       lights.push(point(model,[208*sin(a),366+26*cos(a*2+time),186*cos(a)]))
     }
   }else if(id==='sakura_step'||id==='gold_bell_note'){
     for(const {p,age,life,seed} of items){
       const u=age/life
       const fade=1-smooth((u-.58)/.42)
       if(id==='sakura_step'){
         const m=rigid(p,0,0,seed)
         draw(s,'footfall',enlarged(m,.67+.39*smooth(u*6)),dye,.84*fade)
       }else{
         const pos=add(p,[.123*sin(seed+age*3),.069*cos(seed+age*4),.31*age])
         const facing=matrix(s.R,s.U,[0,0,1],pos)
         const m=transform(facing,rigid([0,0,0],0,0,.26*sin(5*age+seed)))
         draw(s,'tone',enlarged(m,2.26+sin(u*Math.PI)),dye,fade)
       }
     }
   }
 }
 function glow({spark,ring,ribbon,star}){
   if(tip){
     spark(tip,.106,sparks,.48)
     for(let i=0;i<13;i++){
       const a=i*2.49+Math.floor(time*3+i*.312)*.76
       const u=(i*.312+time*3)%1
       const ray=[.095*cos(a),.075*sin(4*a),.113*sin(a)]
       const p=add(add(tip,ray,u),[0,0,-.106*u*u])
       star(p,(1-u)*.026,sparks,.9,-8)
       ribbon(.037,1,(_,f)=>add(p,ray,-f*.27*u),.003,sparks,f=>(1-u)*(1-f))
     }
   }
   if(id==='firefly_orbit'){
     lights.forEach((p,i)=>{
       spark(p,.093,[1.67,2.12,.42],.57+.23*sin(time*4.2+i*3))
       spark(p,.021,[2.88,3.25,.89])
     })
   }else if(id==='moon_petal_halo'){
     lights.forEach((p,i)=>{
       const flash=(sin(i*8+time*3.3)+1)/2
       spark(p,.083,lilac,.19*flash)
       star(p,.014+.036*flash,lilac,.54+.39*flash,-8)
     })
   }else if(id==='tear_ripple'){
     for(const {p,age,life} of items){
       const u=age/life
       for(const q of [u,u-.24])if(q>=0){
         ring(p,.041+.24*q,cyan,(p[2]<1.2?.92:.68)*(1-u),.0145,true)
       }
     }
   }else if(id==='star_trail'){
     for(const {p,age,life,seed} of items){
       const q=add(p,[.087*cos(seed),.082*sin(seed),-.224],age)
       const k=1-age/life
       spark(q,.059,sparks,.172*k)
       star(q,(.019+.044*k)*(.71+.29*cos(seed)),sparks,k,-8)
     }
   }
 }
 return {prepare,paint,glow,get glowing(){return !!tip||!!lights.length||
   items.length>0&&(id==='tear_ripple'||id==='star_trail')}}
}
