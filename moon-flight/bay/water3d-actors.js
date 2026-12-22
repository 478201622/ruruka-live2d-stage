import {bodyMatrix,rigid,transform,blendDigit} from './pilot.js'
import {groundPivot,groundPose} from './gait.js'
import {attachHands,solveArm} from './gestures.js'
import {kits,shield} from './water3d-rules.js'
import {gunArm} from './water3d-grip.js'
import {gunArt} from './water3d-gun-art.js'
import {weapon,xyz,clamp} from './water3d-guns.js'
import {orientFeet,contact,terrainFeet,surveyBoots} from './water3d-feet.js'
import {paint} from './water3d-mesh.js'

const {cos,sin,PI,min,max}=Math
const tint=[[1,1,1],[1.11,.36,.48],[.48,1.06,.75],[.61,.48,1.14]]
const team=[[.056,1.5,2.12],[2.16,.113,.189]]
export const signal=a=>a.team===null?[1.01,.81,.61]:team[a.team]
const unit=.00192
const world=(m,v)=>[0,1,2].map(i=>m[12+i]+m[i]*v[0]+m[4+i]*v[1]+m[8+i]*v[2])
// Share immutable vertex buffers across all four actors. Re-uploading the
// full cape after each draw serialized the CPU and GPU on D3D11. Store
// the two finger poses in the otherwise unused blink attributes of each digit.
export function readyModel(data){
 const pose=attachHands({},Object.fromEntries([-1,1].map(s=>[s,{
  ...solveArm(s,[s*90,-12,140],[0,.08,1],[-s,0,0]),
  val:[.19,.52,.14,.14,.17]
 }])),.58,0,0)
 const free=attachHands({},Object.fromEntries([-1,1].map(s=>[s,{
  ...solveArm(s,[s*90,-12,140],[0,.08,1],[-s,0,0]),val:[.69,.31,.84,.83,.75]
 }])),.58,0,0)
 data.flexes=data.fingers.filter(part=>part.boot)
 data.flexKnees=data.fingers.filter(part=>part.knee)
 surveyBoots(data.flexes)
 for(const part of data.fingers){
  if(part.boot||part.knee)continue
  const w=part.cape?[.62,.62]:pose.fingers[part.id]
  const v=data.V
  if(!part.cape){
   blendDigit(v,part,free.fingers[part.id])
   for(let j=0,i=part.start;j<part.src.length;j+=12,i+=19)
    for(let k=0;k<6;k++)v[i+13+k]=v[i+k]
  }
  blendDigit(v,part,w)
  if(!part.cape)
   for(let j=0,i=part.start;j<part.src.length;j+=12,i+=19)
    for(let k=0;k<6;k++)v[i+13+k]-=v[i+k]
 }
 data.fingers=[]
 // Merge adjacent opaque index ranges after omitting the wand, staff hands
 // and socket. The mouth switch lives in the pose matrices, not draw spans.
 const ranges=[]
 for(const v of data.ranges){
  if(v.socket||!v.free&&['06c_staff','06a_arm_L','06b_arm_R'].includes(v.id))continue
  const prev=ranges.at(-1)
  if(prev&&!v.sheer&&!prev.sheer&&prev.start+4*prev.n===v.start)prev.n+=v.n
  else ranges.push({...v,id:'squad'})
 }
 data.ranges=ranges
 return data
}

function adorn(a,d,head,time){
 const tau=2*PI
 const pt=(x,h,z)=>world(head,[x,h,z])
 const ball=(x,h,z,r,c,style=4)=>d.ball(...pt(x,h,z),r,r,r,c,style)
 const rod=(p,q,w,c,k=4)=>d.rod(pt(...p),pt(...q),w,c,k)
 const petal=(at,width,height,depth,angle,c,k=4)=>{
  const o=pt(...at),x=cos(angle),y=sin(angle)
  const v=(i,j,l)=>[0,1,2].map(n=>head[n]*i+head[4+n]*j+head[8+n]*l)
  d.add('ball',o,v(width*x,width*y,0),v(-height*y,height*x,0),v(0,0,depth),c,k)
 }
 const {gold,ivory}=paint
 const pink=[1.06,.045,.139],green=[.055,.47,.29],violet=[.314,.17,.99]
 const v=sin(time*4+a.steps*.21)*.026
 function bell(x,h,z){
  ball(x,h,z,.028,gold,3)
  rod([x,h-.01,z],[x,h-.014,z],.026,paint.ink)
  ball(x,h-.026,z,.008,paint.ink)
  ball(x-.012,h+.012,z+.021,.007,ivory)
 }
 if(a.id===1){
  // A folded red knot, tipped with bells that trail behind the head.
  for(const s of [-1,1]){
   petal([s*.104,.352,-.079],.117,.063,.038,s*.46,pink)
   petal([s*.129,.362,-.062],.086,.048,.028,s*.55,[1.4,.13,.23])
   petal([s*.142,.335,-.064],.077,.019,.034,s*.38,[.32,.011,.04])
   petal([s*.074,.32,-.022],.072,.028,.025,s*.13,pink)
   petal([s*.16,.235,-.117],.033,.14,.015,s*.64,pink)
   rod([s*.121,.308,-.1],[s*.233,.143,-.102],.005,gold,3)
   rod([s*.233,.143,-.102],[s*(.251+v),.067+.03*s,-.122],.004,gold,3)
   bell(s*(.251+v),.067+.03*s,-.122)
  }
  petal([0,.332,-.032],.057,.068,.052,0,pink)
  ball(0,.337,.016,.033,gold,3)
 }else if(a.id===2){
  // A woven straw crown and jade band. The top covers the loose hair.
  const straw=[.86,.521,.193]
  rod([0,.276,-.025],[0,.291,-.025],.316,straw,13)
  rod([0,.282,-.025],[0,.286,-.025],.321,gold,3)
  petal([0,.305,-.031],.204,.117,.203,0,straw,14)
  rod([0,.287,-.025],[0,.321,-.025],.207,green)
  rod([0,.319,-.025],[0,.324,-.025],.206,gold,3)
  for(const s of [-1,1]){
   petal([s*.193,.228,-.129],.023,.112,.018,s*.36,green)
   petal([s*(.231+v*.61),.068,-.132],.019,.098,.011,s*.15,green)
  }
  for(let i=0;i<5;i++){
   const t=i*tau/5
   petal([.151+.041*cos(t),.325+.041*sin(t),.129],.042,.027,.026,t,ivory)
  }
  ball(.15,.325,.152,.023,gold)
 }else if(a.id===3){
  // Violet and white feather pins with a silk tassel on one side.
  for(const s of [-1,1]){
   petal([s*.206,.327,-.079],.033,.143,.019,-s*.315,violet)
   petal([s*.236,.298,-.052],.026,.112,.016,-s*.57,ivory)
   petal([s*.24,.255,-.047],.022,.1,.017,-s*.88,[.45,.31,1.24])
   rod([s*.171,.227,-.048],[s*.246,.449,-.082],.0048,gold,3)
   rod([s*.171,.227,-.048],[s*.285,.379,-.044],.0046,gold,3)
   ball(s*.178,.226,-.001,.044,gold,3)
   ball(s*.182,.232,.015,.035,violet)
   ball(s*.187,.249,.041,.009,ivory)
  }
  const x=.235+v
  rod([.191,.203,-.053],[x,.042,-.064],.007,gold,3)
  ball(x,.041,-.064,.017,gold)
  for(let i=-2;i<3;i++)rod([x+.003*i,.031,-.064],[x+.008*i+v,-.084+.006*i,-.069],.0055,i? violet:ivory)
 }
}
export function actor(a,time,f,solid,glass){
 const {state:s}=f,stroll=s.roam&&!f.preview
 const settle=s.winner==null?0:clamp((f.finish||0)*3.7)
 if(s.winner!=null){
  const k=1-settle
  a={...a,guard:0,fill:null,raise:a.raise*k,motion:a.motion*k,soak:a.soak*k,
   kick:a.kick*k,aimYaw:a.yaw+((a.aimYaw??a.yaw)-a.yaw)*k,pitch:a.pitch*k-(a.team===s.winner?0:.24*settle)}
 }
 const yaw=a.yaw,model=bodyMatrix([a.x,a.y,a.z+groundPivot],yaw*180/PI,1)
 const amount=a.motion,beat=time*(1+[0,.14,-.08,.04][a.id])+a.id*1.07
 const kick=a.kick/.156,hurt=clamp(a.soak/.32),draw=a.raise
 const win=s.winner!==null&&s.winner===a.team?clamp((f.finish||0)*2.3):0
 const lost=a.team!==s.winner?settle:0
 const cheer=win*(.76+.15*sin(beat*5.1)),stride=a.stride*amount
 const wave=stroll&&a.id&&a.greeting?{id:['','wave','peace','thumb'][a.id],p:.5-.38*cos(time*2.48),weight:1-amount}:null
 const ground=terrainFeet(s.area,a,stride,time)
 const solve=()=>groundPose({phase:a.steps,time:beat,amount,run:clamp((Math.hypot(a.vx,a.vy)-1.57)/1.68),travel:true,ground,action:wave,
  posture:{lean:draw*.61-hurt*.165-.06*kick-.085*cheer+.077*lost,
   twist:stroll?0:(a.kit?.135:.046)*(1-draw)+.047*sin(2.31*beat),
   dip:draw*.087+.025*hurt}})
 let recital=solve()
 for(let pass=0;pass<3&&ground.refine(recital);pass++)recital=solve()
 const {pose}=recital,b=pose.Body
 pose.Head.x+=draw*.06+.105*hurt-.108*cheer+.157*lost
 pose.Head.z+=sin(beat)*.024
 const body=rigid([b.t[0],566*unit+b.t[1],b.t[2]],b.x,b.y,b.z)
 orientFeet(recital,body,stride)
 contact(glass,a,recital,stride,s.area,time,stroll?null:signal(a))
 const root=transform(model,body),head=pose.Head
 if(a.id)adorn(a,solid,transform(root,rigid([0,.32256,0],head.x,head.y,head.z)),beat)
 const hands={},muzzles={},gesture=stroll?[-.28,-.28,wave?.99:.47,.49]:[0,0,0,0]
 if(!stroll){
  const dual=a.kit===0,lower=max(draw,f.preview?.47:0)
  for(const side of [-1,1]){
   const owns=dual||side===-1,hand=owns?-side:1
   const recoil=kick*(!dual||(a.shotCount%2===1)===(hand===1)?1:0)
   const gun=weapon(a,hand,recoil,lower,cheer)
   hands[side]=gunArm(side,gun,owns,root,body)
   if(!owns){gesture[3]=.21;continue}
   gesture[side<0?0:1]=recoil*.94
   gunArt(solid,glass,gun,a.kit,a.water/kits[a.kit].tank)
   muzzles[hand]=xyz(gun.outlet(0))
   if(a.fill&&hand===1){
    const {w,elapsed,duration}=a.fill
    const start=xyz(gun.point(-.062,.142)),end=[w.x,w.y,w.z+.011]
    const k=clamp(elapsed*5)*clamp((duration-elapsed)*6)
    const at=t=>start.map((v,j)=>v+(end[j]-v)*t*k+(j===2?.24*sin(t*PI)*k:0))
    for(let j=1;j<=10;j++)solid.rod(at((j-1)/10),at(j/10),.013,[.035,.38,.45],4)
    for(let j=0;j<5;j++)solid.drop(...at(1-(elapsed*1.9+j/5)%1),.022,paint.aqua,4)
   }
  }
  Object.assign(recital,attachHands(pose,hands,.58,recital.blink,hurt>.5||win>.1))
 }
 const col=signal(a)
 if(!stroll){
  if(a.guard>0){
   const opacity=min(.89,a.guard*3)
   glass.ball(a.x,a.y,a.z+.903,.649,.649,1.012,[...col,opacity],6)
   glass.ring(a.x,a.y,a.z+.035+1.65*a.guard/shield,.586,.009,[...col,opacity*.66])
  }
 }
 return {model,recital,muzzles,gesture,tint:tint[a.id]}
}
