import {add,angle,blend,dist,smooth} from '../sim.js'
import {rod,star,tau,Y,Z} from '../revel/stagecraft.js'
import {box,lathe,scale} from '../revel/pavilions.js'
import {sides,ink,wine,red,night,brass,gold,cream,ice} from '../revel/market-craft.js'
import {joint,burst} from '../revel/vignette-craft.js'
import {koiDeck} from './setpiece-anchors.js'
import {ivory,plum,orange,vermilion,slate,rose,foam,soda,up,beam,hanging,glitter,deck,cue} from './setpiece-craft.js'
const {sin,cos,abs,max}=Math

function wheel(s,x,y,z,spin){
 const r=.424
 const at=(a,w,d)=>[x+d,y+w*cos(a),z+w*sin(a)]
 rod(s,[x-.067,y,z],[x+.067,y,z],r,r,wine,14)
 const sign=Math.sign(x)
 for(const [size,k,d] of [[r,.022,.071],[.337,.019,.074],[.187,.014,.076]]){
   s.ring([x+d*sign,y,z],[0,size,0],[0,0,size],k,brass,1,14)
 }
 for(let i=0;i<10;i++){
   const a=spin+tau*i/10
   const outer=at(a,r-.052,.073*sign)
   s.line(at(a,.061,.073*sign),outer,.028,vermilion)
   s.tri(outer,at(a+.114,r,.073*sign),at(a-.114,r,.073*sign),gold)
 }
 rod(s,[x,y,z],[x+.111*sign,y,z],.127,.073,gold,9)
 star(s,[x+.114*sign,y,z],.077,cream,1,spin,.47,5,[Y,Z])
}

function carriage(s,floor){
 const z=floor+.426
 for(const e of sides){
   for(const y of [-.839,.839])wheel(s,.583*e,y,z,-s.t*2.02)
 }
 box(s,0,0,z+.076,.487,1.19,.364,vermilion)
 deck(s,0,0,z+.541,.736,1.329,wine)
 const top=-2.431,low=z+.516
 for(const e of sides){
   const x=e*.52
   for(const side of sides){
     const y=side*1.078
     box(s,x,y,low,.059,.059,top-low,vermilion)
     for(let j=0;j<3;j++)box(s,x,y,low+.123+.814*j,.077,.079,.072,brass)
     hanging(s,x,y,top-.254,.169,orange)
   }
   for(let j=0;j<4;j++){
     const y=-.888+.445*j,a=[x,y,low],b=[x,y+.446,low+.726]
     s.quad(a,[x,y+.451,low],b,[x,y,low+.723],j%2?night:wine)
     s.line(a,b,.016,brass)
     s.line([x,y+.446,low],[x,y,low+.723],.016,brass)
   }
   beam(s,[x,-1.11,top-.468],[x,1.11,top-.468],.045,brass)
 }
 box(s,0,0,low,.313,.795,top-low,night)
 for(const e of sides){
   // A star medallion and half-circle crests on each indigo fabric panel.
   const emblazon=(panel,w)=>{
     const at=joint(panel,[0,0,top-.882])
     at.ring([0,0,0],[.293,0,0],[0,0,.293],.016,brass,1,17)
     star(at,[0,0,0],.248,gold,1,.321,.471,5)
     star(at,[0,-.009,0],.14,ice)
     if(s.low)return
     for(const side of sides)for(let i=0;i<3;i++){
       const pts=[]
       for(let j=0;j<=9;j++){
         const a=tau*j/18,r=.127+.044*i
         pts.push([side*(w+.86*r*cos(a)),0,-.126+r*sin(a)])
       }
       at.path(pts,.007,i%2?gold:ice)
     }
   }
   emblazon(joint(s,[.322*e,0,0],0,0,e*Math.PI/2),.525)
   emblazon(joint(s,[0,.818*e,0],0,0,e>0?Math.PI:0),.16)
   for(const side of sides)beam(s,[.42*e,.684*side,top],[.193*e,.493*side,-1.574],.061,brass)
 }
 deck(s,0,0,top,.68,1.165,vermilion)
}

function brocade(s){
 // The white shell and red hi patches are one lofted surface. Gold scale
 // seams share the shell vertices, including the taper into the tail.
 const cells=[[-1.109,.136,.184,-1.283],[-.859,.339,.421,-1.36],[-.572,.517,.676,-1.403],
   [-.319,.619,.836,-1.333],[-.012,.649,.941,-1.27],[.301,.65,.974,-1.251],
   [.603,.641,.89,-1.277],[.849,.588,.757,-1.242],[1.084,.463,.567,-1.23],
   [1.269,.292,.396,-1.199],[1.345,.071,.132,-1.236]]
 const n=s.low?8:14
 const row=(i,j,k=1)=>{
   const [y,w,h,z]=cells[i],a=j*tau/n
   return [w*cos(a)*k,y,z+h*sin(a)*k*.871]
 }
 for(let i=1;i<cells.length;i++)for(let j=0;j<n;j++){
   const a=tau*(j+.5)/n
   const hi=cos(i*1.567+.8*cos(a))+sin(2.52*a+1.14*i)+.49*sin(a)>0
   const sumi=i>1&&i<8&&cos(i*2.56-2*a)>.681&&sin(3*a+i)>.24
   const c=sumi?ink:hi?vermilion:ivory
   const shade=.842+.197*sin(a)+.182*cos(a)
   const p=row(i-1,j),b=row(i,j),d=row(i-1,j+1),e=row(i,j+1)
   s.quad(p,b,e,d,scale(c,shade))
   if(i<=7&&!s.low){
     const m=blend(blend(row(i-1,j,1.034),row(i-1,j+1,1.034),.5),blend(row(i,j,1.056),row(i,j+1,1.056),.5),.247)
     s.path([b,m,e],.006,brass)
   }
 }
 for(const e of sides){
   // Paired lacquer fins with gilt rays, fully inside the cart's swept width.
   const base=[e*.541,.733,-1.411],tip=[e*.727,-.28,-1.875]
   for(let i=0;i<5;i++){
     const v=[e*.725,.35-.15*i,-1.723-.175*sin(i*.86)]
     s.tri(base,tip,v,i%2?vermilion:orange)
     s.line(base,v,.011,gold)
   }
   const eye=[e*.435,1.029,-1.064]
   s.ball(eye,[.109,.121,.143],gold,10)
   s.ball(add(eye,[e*.027,.035,0]),[.092,.105,.126],ink,11)
   s.ball(add(eye,[e*.062,.104,.048]),[.034,.03,.039],cream,8)
   const foot=[e*.239,1.289,-1.324]
   s.path([foot,[e*.44,1.381,-1.397],[e*.567,1.491,-1.278]],.011,gold)
   const fin=joint(s,[0,-1.061,-1.264],0,.13*sin(s.t*2.841),.129*cos(s.t*2.841))
   const ends=[[e*.407,-.339,.635],[e*.511,-.438,.487],[e*.441,-.443,.115],[e*.291,-.437,-.034],[e*.086,-.439,-.153]]
   for(let j=0;j<ends.length-1;j++){
     fin.tri([0,0,0],ends[j],ends[j+1],j%2?ivory:red)
     fin.line([0,0,0],ends[j],.012,gold)
   }
 }
 s.ring([0,1.346,-1.232],[.119,0,0],[0,0,.091],.023,red,1,12)
 for(const e of sides){
   box(s,0,.525*e,-.826,.431,.065,.66,wine)
   box(s,0,.525*e,-.381,.449,.079,.079,brass)
 }
}

const purple=[.882,.277,2.624],paperNight=[.199,.061,.414]
function spirit(s,index){
 const e=joint(s,[0,0,0],.221*sin(s.t*2.541+index))
 const n=s.low?8:16
 lathe(e,0,0,[[.257,-.493,ink],[.299,-.395,paperNight],[.433,-.221,paperNight],
   [.42,.276,paperNight],[.273,.422,ink],[.267,.493]],n,brass)
 for(const h of [-.322,-.17,.034,.231,.337]){
   const r=abs(h)>.29?.362:.427
   e.ring([0,0,h],[r,0,0],[0,r,0],.008,plum,1,n)
 }
 for(const side of sides){
   const x=side*.176
   e.ball([x,-.389,.074],[.087,.04,.103],purple,9)
   e.path([[x-side*.069,-.434,.026],[x,-.452,.101],[x+side*.047,-.438,.028]],.018,cream)
   const ear=[side*.41,.031,.668]
   e.tri([side*.131,0,.372],[side*.344,0,.272],ear,purple)
   const hand=[side*.731,.071,.237+.119*sin(s.t*4.37)]
   e.path([[side*.382,0,.144],[side*.57,0,-.011],hand],.038,plum)
   star(e,hand,.12,gold,1,1.41,.478,5)
 }
 e.path([[-.145,-.429,-.087],[0,-.442,-.146],[.157,-.429,-.081]],.016,rose)
 e.line([0,0,-.444],[.017,-.011,-.625],.027,brass)
 const tip=joint(e,[.017,-.011,-.627],.379*sin(s.t*3.37+index))
 for(let j=-2;j<=2;j++)tip.line([0,0,0],[.032*j,0,-.223],.019,red)
 e.glow([0,-.096,0],1.231,purple,.71)
 glitter(s,[0,0,0],purple,6,1.077)
}

function fuse(s){
 const w=.763+.087*sin(4.151*s.t)
 s.ball([0,0,0],[.314,.316,.314],soda,12)
 s.ring([0,0,0],[w,0,0],[0,0,w],.027,gold,1,28)
 star(s,[0,-.423,0],.581,gold,1,tau*.25,.483,5)
 star(s,[0,-.427,0],.451,cream,1,tau*.25,.483,5)
 s.path([[0,0,.314],[.216,0,.742],[.66,0,.821]],.042,brass)
 glitter(s,[.691,0,.811],gold,11,.596)
 s.glow([0,0,0],1.19,ice,.91)
}

// Two staggered bouquets and a final five-point salvo, in a deterministic
// ten-second loop. A photo freezes the same star tips and ballistic tails.
function bouquet(g,o,t,r,scaleTint,starfish,budget){
 const rise=.751
 if(t<0||t>rise+2.407)return
 if(t<rise){
   const f=t/rise,h=-9.347*(1-f)**1.49,p=add(o,up,h)
   star(g,p,.174,cream,1,4*t)
   g.glow(p,.934,scaleTint,.819)
   for(let j=0;j<10;j++){
     const v=j*.158
     g.line(add(p,up,-v),add(p,up,-v-.18),.031,gold,(1-j*.091)*.741)
   }
   return
 }
 const age=t-rise,k=1-smooth((age-.826)*.667)
 if(k<.002)return
 const n=budget?40:80
 // Lay the main shell across the stage, not across a fixed screen plane.
 // The three-dimensional spray behind it still reads from either side.
 const spread=(x,y,z)=>[-.687*x+.665*y+.288*z,.727*x+.629*y+.269*z,.39*y+.92*z]
 const tip=j=>{
   const u=j*tau/10+tau/4,m=r*(j%2?.477:1)
   return spread(m*cos(u),0,m*sin(u))
 }
 for(let j=0;j<n;j++){
   const a=tau*j/n
   const f=j*10/n,i=Math.floor(f)
   const d=starfish?blend(tip(i),tip(i+1),f-i):spread(r*cos(a),r*.61*sin(5*a),r*sin(a))
   const speed=starfish?1:.731+.235*sin(j*2.379)
   const tint=j%11===0?gold:j%4===1?cream:scaleTint
   const position=u=>{
     const v=max(0,u),h=1-Math.exp(-v*2.67)
     return add(add(o,d,h*speed),up,-.756*v*v)
   }
   const p=position(age)
   star(g,p,k*(starfish?.151:.092),tint,1,j*.647+age)
   if(j%2===0)g.glow(p,.57+cos(j)*.091,tint,.946*k)
   for(let h=0;h<3;h++){
     const time=age-h*.083
     if(time>0)g.line(position(time),position(time-.083),.039-h*.01,tint,(.731-h*.209)*k)
   }
 }
 if(starfish){
   const h=1-Math.exp(-age*2.67)
   for(let i=0;i<10;i++){
     const p=add(o,up,-.756*age*age)
     const x=add(p,tip(i),h),y=add(p,tip(i+1),h)
     g.line(x,y,.028,scaleTint,.858*k)
     g.line(blend(p,x,.878),blend(p,y,.878),.015,foam,.443*k)
     if(!(i%2))g.glow(x,.712,ice,.961*k)
   }
   for(let i=0;i<(budget?13:29);i++){
     const u=i*2.391,v=r*h*(.267+.059*sin(i*2.617))
     const p=add(o,spread(v*cos(u),.513*sin(u*6),v*sin(u)))
     p[2]-=.349*age*age
     g.line(blend(o,p,.613),p,.024,i%3?ice:gold,.764*k)
     star(g,p,.083*k,i%2?gold:cream,1,t+.46*i)
   }
 }
 g.glow(o,r*.612,scaleTint,max(.153*k,1-age*3.4)*.821)
}

export function sodaSalute(ctx,p,age){
 const {g,v}=ctx
 if(ctx.mirror||dist(v.eye,p)>169)return
 g.flush(0)
 const t=age%10
 const low=ctx.frame.light||ctx.frame.calm
 const launch=(x,y,z,at,r,tint,starred)=>bouquet(g,add(p,[x,y,z]),t-at,r,tint,starred,low)
 launch(-1.1,-.6,3.21,0,5.38,foam,true)
 launch(6.47,1.16,1.39,1.094,3.98,soda,false)
 launch(-6.48,.648,2.013,1.93,3.596,foam,false)
 launch(.74,0,6.46,3.62,7.02,ice,true)
 launch(-4.71,.68,.576,4.95,3.33,foam,false)
 launch(5.631,.324,.418,5.38,3.74,ice,false)
 launch(-.33,.82,3.951,6.93,6.349,foam,true)
 g.flush(2)
}

export function carp(ctx,a){
 const q=a.site,done=a.phase==='done'
 const board=a.phase==='board'||(a.phase==='ride'&&a.stage!=='launch')
 const anchor=a.deck?.p?a.deck:koiDeck(q,ctx.t)
 const {p,yaw}=anchor
 if(!done||a.hero)ctx.local(p,yaw,5.72,s=>{
   carriage(s,q.loop.center[2]-p[2])
   brocade(s)
   deck(s,0,0,0,.664,.794,slate)
   for(const e of sides){
     s.line([e*.617,-.714,.004],[e*.617,.714,.004],.014,gold)
     s.line([-.607,e*.717,.004],[.607,e*.717,.004],.014,gold)
     for(const side of sides)star(s,[e*.501,side*.578,.012],.078,foam,1,.649,.471,5,[[1,0,0],Y])
   }
   s.ring([0,0,.008],[.463,0,0],[0,.463,0],.016,board?foam:gold,1,24)
   if(board)glitter(s,[0,0,.063],foam,9,.864)
 },63)
 if(board)cue(ctx,add(p,up,.427),foam,.177)
 const targets=a.targets||q.targets
 if(done){sodaSalute(ctx,targets[3],a.age);return}
 for(let i=0;i<3;i++){
   const o=targets[i]
   ctx.local(o,angle(o,p)+180,1.382,s=>{
     if(!a.hit(i))spirit(s,i)
     else{
       // Only the latest impact leaves a brief spray, never a looping reward.
       if(a.hitIds?.at(-1)!==i)return
       const age=a.hitAge??a.age
       for(let j=0;j<5;j++){
         const f=(age-.081*j)*.94
         if(f<0||f>1)continue
         const z=1.682*f-3.419*f*f
         const coin=joint(s,[.174*sin(s.t*4+f),0,z],0,0,s.t*4.931+j)
         coin.oval(0,0,0,.104,.104,gold,8)
         star(coin,[0,-.004,0],.078,cream)
       }
       burst(s,[0,0,0],age,1.612)
     }
   })
 }
 if(a.phase==='fuse'||(a.hit(0)&&a.hit(1)&&a.hit(2))){
   ctx.local(targets[3],angle(targets[3],p)+180,1.465,fuse,87)
 }
}
