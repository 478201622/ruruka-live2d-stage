// Stage gestures in the existing visitor rig. Derive every prop from the
// solved wrist rather than placing it independently in stage coordinates.
import {add,unit,clamp} from '../sim.js'
import {restPitch} from '../gait.js'
import {cross} from '../ornaments.js'
import {bodyMatrix,rigid,transform} from '../pilot.js'
import {visitorPose} from '../stance.js'
import {solveArm,attachHands} from '../gestures.js'

const {PI,sin,cos}=Math,S=.00192
const vec=(m,v)=>[0,1,2].map(i=>m[i]*v[0]+m[4+i]*v[1]+m[8+i]*v[2])
const pulse=q=>q.age>=0&&q.age<.42?Math.pow(1-q.age/.42,2):0
function timing(q){
 const shake=q.hit==='miss'?pulse(q):0
 const beat=q.beat-(q.hit==='great'?.14*pulse(q):0)
 return {beat,sway:sin(PI*beat/2),lift:.5-.5*cos(2*PI*beat),accent:q.hit==='miss'?0:pulse(q),shake}
}
// Resolve the pelvic turn and knee bend *before* planting the supporting
// foot. The free toe describes a small arc and lands on the next beat.
export function danceGait(act,q){
 const {beat,sway,lift,accent}=timing(q)
 const drum=act==='drum',fan=act==='fan'
 const size=drum?0:act==='flute'?.44:fan?.82:1
 const roll=(drum?.018:.054)*sway
 const steps=[-1,1].map(side=>{
   const free=Math.max(0,side*sin(beat*PI))**2*size
   return {side,t:0,u:0,lateral:side*((drum?.122:.073)+.078*free),
     forward:side*(drum?.061:.029)+.132*free,lift:free*(.083+.026*accent),
     pitch:restPitch+free*.237}
 })
 return {steps,roof:{},loop:true,phase:beat/4,
   posture:{lean:(drum?.037:.018)*(1-lift),twist:-.075*sway,balanceRoll:roll,
     dip:.012+.012*(1-lift)+.008*accent}}
}
// Screen right on one dancer is screen left on the other. The guide
// demonstrates, waits a bar for the answer and joins in on the third.
function reach(q,side,guide){
 const {sway,beat,lift}=timing(q)
 const phrase=q.phrase
 let size=1
 if(phrase){
   const bar=phrase.bar
   const atRest=bar<0||bar>2||bar===(guide?1:0)
   const ease=u=>.5-.5*cos(PI*clamp(u,0,1))
   const weight=atRest?0:ease(phrase.count*2)*ease((4-phrase.count)*2)
   size=.13+.87*weight
 }
 const open=.5-.5*cos(PI*beat/4)
 const arch=open**5
 return size*(.52+.48*(1-arch)*side*sway+.38*arch+.065*lift)
}
export function duetSteps(q){
 const {beat,sway,lift}=timing(q)
 const dance=[1,-1].map(sign=>{
   const toe=Math.max(0,-sign*sin(beat*PI))**2
   const up=reach(q,-sign,true)
   const lift=toe*.042
   return {
     leg:{x:sign*.041*toe,y:lift,lift,roll:-sign*.67*toe,gather:0,
       arm:sign*(.17+up),forward:.21*toe,depth:0},
     arm:[sign*(.14+1.11*up),sign*(.27+1.83*up)]
   }
 })
 return {duet:dance.map(f=>f.arm),legs:dance.map(f=>f.leg),energy:1,weight:-.91*sway,
   head:0,chest:-.126*sway,facing:0,rise:-.006*(1-lift),turn:0,handsFront:true}
}
export function duo(q){
 const {beat,sway,lift,accent}=timing(q)
 const nod=q.phrase&&(q.phrase.shared||q.phrase.lead)?pulse(q.phrase):0
 return {x:-14*sway,y:3-7*lift-10*nod,z:-9*sway,bodyX:-7*sway,bodyY:5*lift-3+5*nod,
   bodyZ:8*sway,look:-.53*sway,smile:.54+.46*accent,mouth:.09+.27*Math.max(0,sin(PI*beat))}
}
export function mimic(hero,skin,loop){
 const {act,cue}=loop,{beat,sway,lift,accent,shake}=timing(cue)
 const answer=cue.phrase?.shared?pulse(cue.phrase):accent
 const drum=act==='drum',fan=act==='fan',duet=act==='duet'
 const key=visitorPose(hero,skin,'free')
 const pose={...key.pose},body=pose.Body,head=pose.Head
 const lean=body.z
 pose.Head={...head,z:head.z-.34*lean+.17*shake,y:head.y+.081*sway+(shake?.3*shake*sin(cue.age*22):0),
   x:head.x+.037*cos(PI*2*beat)-.046*accent+.089*shake}
 if(loop.portrait!==undefined){
   pose.Head.y=loop.portrait?.42:0
   pose.Head.z=loop.portrait?-.09:.094
 }
 const pivot=add([0,566*S,0],body.t)
 const chest=transform(bodyMatrix(hero.p,hero.yaw,hero.size),rigid(pivot,pose.Body.x,pose.Body.y,pose.Body.z))
 const hands={}
 loop.props=[]
 for(const side of [-1,1]){
   const up=duet?reach(cue,side,false):.5+.5*side*sway
   let wrist,dir
   if(drum){
     const liftArm=clamp((.5+.5*side*cos(PI*beat))*(.91+.09*lift)-accent*.19,0,1)
     wrist=[side*(115+16*liftArm),-55+95*liftArm,148-39*liftArm]
     dir=unit([-side*.14,-.46+1.32*liftArm,.89-.42*liftArm])
   }else if(fan){
     const sweep=sin(beat*PI/3+.43*side)
     wrist=[side*(167+22*cos(beat*PI/3)),19+80*side*sweep+14*accent,93+21*lift]
     dir=unit([side*(.61-.22*up),.51+.44*side*sweep,.27])
   }else if(duet){
     wrist=[side*(193-62*up),-73+194*up+18*answer,69+24*lift]
   }else{
     wrist=[side*(135+23*lift),-85+122*up+21*accent,131-42*up]
     dir=unit([side*.33,.7+.26*up,.65-.41*up])
   }
   if(duet){
     const arm=solveArm(side,wrist,[side*(.79-.43*up),-.42+1.31*up,.42],[-side*.46,.23,.91],false,[side,-1,.28])
     arm.val=[.9,1,.97,.95,.83];hands[side]=arm
     continue
   }
   const normal=unit(cross(dir,[side*.2,-1,.35]))
   const solve=()=>solveArm(side,wrist,cross(normal,dir),normal,false,[side,-1,.16])
   let arm=solve()
   const [X,Y,Z]=arm.palm
   const spot=()=>{
     const grip=add(add(add(add(wrist,[0,97,0]),X,side<0?9.72:0),Y,side<0?22.895:25),Z,side<0?11.9:9)
     return add(chest.subarray(12,15),vec(chest,grip),S)
   }
   const axis=unit(vec(chest,X))
   if(drum){
     const tip=add(spot(),axis,.243)
     const strike=Math.max(0,-side*cos(PI*beat))**4
     const target=hero.p[2]-553*S+.945+.018
     // Lift the grip by the measured tip error, preserving stick length.
     // The small end cap meets the skin even as the torso dips.
     wrist[1]+=(target-tip[2])*(tip[2]<target?1:strike)/(chest[6]*S)
     arm=solve()
   }
   hands[side]=arm
   arm.val=[.2,.1,.08,.08,.09]
   // The right hand uses the fitted socket. The left has independent
   // finger channels, with a mirrored palm offset for its narrower grip.
   arm.socket=side<0
   loop.props.push({side,at:spot(),dir:axis,lift:up})
 }
 const blink=loop.portrait!==undefined?0:Math.max(key.blink||0,clamp(1-Math.abs((cue.time+.841)%3.93-1.24)*14,0,1))
 const arms=attachHands(pose,hands,.67,blink,false)
 return {...key,...arms,smile:.25+.5*accent,mouth:accent>.45}
}
