// Keyed wrist paths in the body's drawing units. The same two-bone solve
// drives the interactive viewer and the standard joint tracks in both GLBs.
import {flightPose,inspectionPose,seconds} from './flight.js'
import {digits,handPoses,handWeights} from './handpose.js'
export const upperLength=110,foreLength=102
export const responses=[
 ['wave','挥手','Wave hello',3.2,'抬起右手，手腕带着指尖摆动两次'],
 ['point','指路','Show the way',3.0,'视线先转向目标，左手再伸向斜前方'],
 ['think','思考','A little clue',3.6,'食指靠近下巴，停一下再抬头'],
 ['peace','比 V','Victory sign',3.2,'食指先竖起，中指随后打开'],
 ['rally','加油','Cheer on',2.8,'双拳交替收起，膝盖随节拍弯曲'],
 ['promise','拉钩','Pinky promise',3.2,'右手递向前方，伸出小指'],
 ['thumb','点赞','Thumbs up',2.8,'握拳向前，抬起拇指并点头'],
 ['clap','鼓掌','Applause',3.4,'两手在胸前合拢三次，再自然落下']
]
// The original eight have tracks in the supplied GLBs. Overlay-only
// takes are solved live and never change the exported clip catalogue.
export const liveGestures=[...responses,
 ['cheek','托腮','Rest cheek',3.8,'掌心托着脸颊，另一只手轻扶手肘']
]
const {cos,sin,PI,min,max,abs,sqrt}=Math
const clamp=x=>min(1,max(0,x)),ease=x=>.5-.5*cos(PI*clamp(x))
const blend=(x,y,u)=>x+(y-x)*u
const mix=(a,b,u)=>a.map((x,k)=>blend(x,b[k],u))
const diff=(a,b)=>a.map((x,i)=>x-b[i])
const add=(a,b,t=1)=>a.map((x,i)=>x+t*b[i])
const mul=(a,t)=>a.map(x=>x*t)
const norm=v=>Math.hypot(...v)
const unit=a=>mul(a,1/(norm(a)||1))
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a]
const reject=(v,n)=>unit(add(v,n,-dot(v,n)))
const relative=(a,b)=>b.map(v=>a.map(ax=>dot(v,ax)))
function quaternion([[a,d,g],[b,e,h],[c,f,i]]){
 const trace=a+e+i
 if(trace>0)return unit([h-f,c-g,d-b,1+trace])
 if(a>e&&a>i)return unit([1+a-e-i,d+b,c+g,h-f])
 if(e>i)return unit([d+b,1+e-a-i,f+h,c-g])
 return unit([c+g,f+h,1+i-a-e,d-b])
}
function limb(from,to,air,s){
 const y=unit(diff(from,to)),x=reject(air?[1,s*.33,-s*.69]:[1,0,0],y)
 return [x,y,cross(x,y)]
}
// Both fixed grips and free arms use the same two segments. The pole
// and endpoints are supplied in the caller's coordinate system.
export function elbowAt(shoulder,wrist,guide){
 const axis=diff(wrist,shoulder),d=norm(axis)
 const a=upperLength,b=foreLength,t=unit(axis)
 if(d>=a+b||d<=abs(a-b))throw Error('Wrist out of reach '+d)
 const u=(a*a+d*d-b*b)/(2*d)
 return add(add(shoulder,t,u),reject(guide,t),sqrt(max(0,a*a-u*u)))
}
export function solveArm(s,wrist,up,normal,air=false,flare=0,brace=0){
 const shoulder=[s*63,0,-18]
 // Bring the lifted elbow in and the supporting elbow forward before
 // the open hand reaches across the chest.
 const pole=Array.isArray(flare)?mix(flare,s<0?[-.475,-1,.45]:[1,-.28,.55],brace):air?[s*.78,-1,.16+.43*ease((wrist[1]-21)/78)]:
   mix([s*(.65+flare),-1,.45-.36*flare],s<0?[-.475,-1,.45]:[1,-.28,.55],brace)
 const elbow=elbowAt(shoulder,wrist,pole)
 const upper=limb(shoulder,elbow,air,s),lower=limb(elbow,wrist,air,s)
 const y=unit(typeof up==='function'?up(mul(lower[1],-1)):up),z=reject(normal,y),palm=[cross(y,z),y,z]
 return {shoulder,elbow,wrist,palm,upper,lower,rotations:[upper,relative(upper,lower),relative(lower,palm)].map(quaternion)}
}
// Rotate a local joint frame around the shortest arc between two poses.
const transform=(basis,v)=>basis.reduce((p,col,k)=>add(p,col,v[k]),[0,0,0])
export function turnBasis(a,b,amount){
 const [x,y,z,w]=quaternion(relative(a,b))
 const n=Math.hypot(x,y,z)
 const t=2*amount*Math.atan2(n,abs(w))
 const axis=transform(a,mul([x,y,z],(w<0?-1:1)/(n||1)))
 const c=cos(t),s=sin(t)
 return a.map(v=>add(add(mul(v,c),axis,(1-c)*dot(v,axis)),cross(axis,v),s))
}
export function turnPalm(arm,from,to,amount){
 const a=relative(from.lower,from.palm),b=relative(to.lower,to.palm)
 const local=turnBasis(a,b,amount)
 arm.palm=local.map(v=>transform(arm.lower,v))
 arm.rotations[2]=quaternion(local)
}
function digitChannels(values,channel){
 const shape=handWeights(values),extra={Thumb:[shape.brace,shape.tuck],Index:[shape.point,shape.vsign],Middle:[shape.vsign]}
 for(const [i,digit] of digits.entries()){
   const extraWeights=extra[digit]||[],factor=1-extraWeights.reduce((a,b)=>a+b,0)
   const w=Array.from({length:6},(_,j)=>factor*max(0,1-abs(6*values[i]-j-1)))
   channel(digit,[...w,...extraWeights])
 }
}
const sequence=(p,a,b,c,d)=>ease((p-a)/(b-a))*ease((d-p)/(d-c))
export function gesturePose(id,progress){
 const p=clamp(progress),u=2*PI*p
 const pulse=(t,w)=>ease(1-abs(p-t)/w)
 const hold=(a=.035,b=.325,c=.735,d=.97)=>sequence(p,a,b,c,d)
 const wind=hold(.105,.42,.79,1),body=hold(0,.27,.74,.988),sway=sin(u)*sin(PI*p)
 const r=hold(),l=hold(.082,.35,.69,.939)
 const pose={}
 let pitch=.012*sway,yaw=0,lean=0,lift=0,neck=0,look=0,tip=.012*sway,step=0,smile=0
 let blink=pulse(.19,.038)
 const hands={}
 function set(s,w,position,up,facing,grip,spread=w,brace=0){
   const wrist=mix([s*145,-121,122],position,w)
   // The hand sweeps through the front of the shoulder on the way up.
   wrist[2]+=sin(w*PI)*10
   const direction=mix([s*.15,-.84,.56],up,w)
   direction[2]+=sin(PI*w)*(s<0&&id==='think'?.81:.68)
   const normal=mix([-s*.91,-.29,.21],facing,w)
   const desired=typeof grip==='string'?handPoses[grip]:grip
   const val=mix(handPoses.rest,desired,spread)
   // Carry the palm with the forearm while at rest. Return the full
   // authored direction as the gesture takes over (including applause).
   const follow=fore=>mix(fore,unit(direction),.37+.63*ease(w))
   hands[s]={...solveArm(s,wrist,follow,normal,false,0,brace),val,brace}
 }
 const right=(...args)=>set(-1,...args),left=(...args)=>set(1,...args)
 const support=s=>set(s,.72*l,[s*97,-90,121],[-s*.68,.11,.82],[-s*.31,.9,.12],[.46,.61,.46,.35,.31])
 switch(id){
 case 'wave':{
   const wave=sin((p-.28)*PI*8.9)*hold(.2,.305,.681,.8)
   right(r,[-154-wave*11,33+5*sin(u*3),113],[-.11-.48*wave,1,.11],[.19+.28*wave,.11,1],
         [1,1,.98,.935-.04*wave,.874-.068*wave],hold(.13,.34,.696,.911))
   support(1);tip=.117*body+.035*wave;look=-.116*body;lean=.038*body
   smile=hold(.235,.332,.586,.66);step=.16*body
   break
 }
 case 'point':{
   const lead=hold(0,.244,.69,.94)
   const arm=hold(.105,.41,.707,.96)
   left(arm,[232,24+5*sway,81],[.84,.49,.39],[-.59,-.61,.81],'point',r)
   support(-1);yaw=.245*body;look=.272*lead;neck=-.086*lead;lean=.041*body
   pitch=.057*lead;step=-.137*body;smile=pulse(.427,.124)
   break
 }
 case 'think':{
   const thought=hold(.018,.354,.699,.998),ah=pulse(.718,.144)
   right(thought,[-33.67,35.12+2*ah,83.8],[.63,.92,-.33],[.805,-.035,-.7],'point',hold(.12,.33,.742,.91),thought)
   // Set the fingertip by the chin first. Cup the elbow a beat later.
   const w=hold(.117,.382,.665,.914)
   left(w,[-54.8,-66.66,97.82],[-1,.06,-.32],[0,1,-1.45],[.85,.89,.88,.864,.825],w,w)
   tip=-.156*body;neck=.129*body-.193*ah;look=.14*body+.102*ah;lean=-.046*body
   blink=max(pulse(.414,.044),pulse(.594,.042));smile=ah
   break
 }
 case 'cheek':{
   const settle=hold(.025,.358,.744,.985)
   right(settle,[-59,46,76],[.19,.89,-.41],[.97,-.07,-.21],[.62,.94,.90,.85,.76],r,settle)
   left(l,[-54.8,-66.66,97.82],[-1,.13,-.23],[0,1,-1.45],[.78,.89,.84,.76,.69],l,l)
   tip=.134*body;neck=.074*body;look=-.073*body;smile=.59*body
   blink=max(pulse(.453,.055),pulse(.63,.038))
   break
 }
 case 'peace':{
   const v=hold(.337,.498,.705,.815)
   left(l,[103,48,110],[.12,.98,.048],[-.086,.032,1],[0,1,v,0,0],hold(.142,.342,.733,.9))
   support(-1);tip=-.174*body;look=.133*body;lean=-.052*body;lift=.038*pulse(.515,.26)
   step=-.324*body;smile=hold(.397,.51,.659,.78);blink=pulse(.524,.058)
   break
 }
 case 'rally':{
   const a=pulse(.38,.158),b=pulse(.628,.166),d=pulse(.243,.144)+pulse(.509,.139)
   right(r,[-82,1+33*a,136-11*a],[-.12,.88,.52],[.88,.07,-.5],'fist',hold(.063,.255,.76,.893))
   left(l,[82,1+33*b,136-11*b],[.12,.88,.52],[-.88,.07,-.5],'fist',hold(.091,.263,.704,.899))
   lift=.048*(a+b)-.024*d;pitch=.07*body;neck=-.083*(a+b);lean=.05*(a-b);tip=.091*(a-b)
   step=.131*(a-b);smile=a+b;break
 }
 case 'promise':{
   const offer=hold(.274,.507,.679,.832)
   right(r,[-116+12*offer,26-15*offer,111+55*offer],[-.036,.901,.42],[.9,-.34,.63],[0,0,0,0,offer],r)
   support(1);tip=.141*body;look=-.158*body;pitch=.073*offer;neck=.038*r;smile=pulse(.58,.17)
   break
 }
 case 'thumb':{
   const show=hold(.298,.45,.725,.842)
   right(r,[-173+9*show,18,111+16*show],[-.56,.78,.24],[.21,-.28,1],[show,0,0,0,0],r)
   support(1);look=-.137*body;tip=.068*body;neck=.166*pulse(.626,.121)-.047*r
   smile=hold(.362,.466,.649,.72);break
 }
 case 'clap':{
   const beat=pulse(.364,.097)+pulse(.526,.095)+pulse(.688,.092)
   const holdHands=hold(.032,.278,.758,.98)
   for(const s of [-1,1])set(s,holdHands,[s*(68-51.33*beat),-24+6*beat,145-6*beat],
     [-s*(.32-.14*beat),.84,.57],[-s,0,.01],[.98,1,1,1,.996],r)
   tip=.055*body;lift=.016*beat;neck=.05*beat;blink=pulse(.524,.066);smile=l;break
 }
 default:throw Error('Unknown interaction '+id)
 }
 const addNode=(name,x=0,y=0,z=0,t=null)=>{pose[name]={x,y,z,t}}
 addNode('Body',pitch,yaw,lean,[.017*sway,lift,0])
 addNode('Head',neck-.37*pitch,look,tip)
 addNode('15_brow_L',0,0,0,[0,.0032*smile,0])
 addNode('16_brow_R',0,0,0,[0,.0032*smile,0])
 addNode('01_back_veil',.085*wind+.034*sway,-.4*look,-.39*tip)
 addNode('02_back_hair',.097*wind+.024*sway,-.58*look,-.59*tip)
 addNode('04c_skirt',.028*wind-.22*max(0,-lift),-.18*yaw,-.12*lean+.024*sway)
 addNode('Back bow',.084*wind,-.18*yaw,.024*sway)
 for(const s of [-1,1]){
   const suffix=s<0?'L':'R'
   const liftKnee=max(0,-step*s),bend=max(0,-lift)
   addNode(s<0?'04a_leg_L':'04b_leg_R',-.34*liftKnee-1.62*bend,0,s*.12*liftKnee+.014*sway)
   addNode('Knee '+suffix,liftKnee*1.98+3.7*bend)
   addNode('Train '+s,.054*wind,0,s*.073*wind)
   addNode('Petal '+s,.028*wind,0,s*.037*wind)
   addNode(s<0?'20_side_lock_L':'21_side_lock_R',.061*wind,-.23*look,.048*wind*s-.037*tip)
 }
 return attachHands(pose,hands,body,blink,smile>.5)
}
function attachHands(pose,hands,body,blink,mouth){
 const fingers={},joints={},cape=[0,0]
 pose.Wand={x:0,y:0,z:0,scale:.0001}
 for(const s of [-1,1]){
   const side=s<0?'Right':'Left',j=hands[s]
   // Guide the cloth by elbow depth and elevation, not by the action name.
   const elbowUp=ease((j.elbow[1]+91)/42)
   const forward=ease((j.elbow[2]-9)/46)
   cape[+(s>0)]=clamp(.14*body+.54*elbowUp+.49*forward)
   for(const [i,k] of ['shoulder','elbow','wrist'].entries())pose[side+' '+k]={q:j.rotations[i]}
   pose[side+' shoulder'].scale=1
   digitChannels(j.val,(digit,v)=>{fingers[side+' '+digit]=v})
   joints[side]=j
 }
 const grip=!!hands[-1].socket
 pose['Right grip']={q:grip?hands[-1].rotations[2]:[0,0,0,1],scale:grip?1:.0001}
 pose['Right wrist'].scale=grip?.0001:1
 return {pose,fingers,joints,cape,reach:0,blink,mouth}
}

// Put the wrist outside the hip, then solve the elbow. The staff follows
// the hand. Neither the torso nor the camera is parented to the staff.
function carryArm(o,f,beat){
 const {drive=.43,bank=0,drift=0,climb=0,dip=0,sweep=0,dart=0,inside=0,
   fold=0,charge=0,burst=0,coil=0,lift=0,gather=0,depart=0,brake=0,cheer=0}=o
 let wrist=[-196,-70+beat*3,90],tilt=.124,side=.24
 const move=(amount,v,t,s)=>{
   const w=clamp(amount)
   wrist=mix(wrist,v,w);tilt=blend(tilt,t,w);side=blend(side,s,w)
 }
 move(f,[-209,-71+9*beat,80],.33+.044*beat,.12)
 move(f*max(drive,dart),[-211,-43,29],-.34,.138)
 move(f*inside*abs(bank)*2.6,bank>0?[-189,-61,112]:[-232,-32,57],bank>0?.3:.26,.18)
 move(f*drift,[-225,-62+8*beat,64],.35+.05*beat,.145)
 move(f*climb,[-199,-83,95],.11,.118)
 move(f*dip,[-218,-59,41],-.24,.135)
 move(f*sweep,[-214,-48,85],.33,.113)
 move(f*fold,[-186,-45,108],.297,.203)
 move(max(depart,f*max(charge,coil)),[-187,-54,110],.294,.18)
 move(f*burst,[-204,-42,14],-.45,.153)
 move(f*lift,[-204,-26,87],.24,.103)
 move(f*gather,[-204,-76,100],.149,.114)
 move(brake,[-232,-26,65],.38,.153)
 move(cheer,[-187,-66,115],.185,.149)
 const j=solveArm(-1,wrist,[0,1,0],[0,0,1],true)
 const fore=mul(j.lower[1],-1)
 const desired=unit([side,cos(tilt),sin(tilt)])
 // Limit radial deviation while allowing forearm roll. The local X axis
 // points towards the blossom. Local Y passes through the knuckles.
 const c=max(.08,min(.778,dot(desired,fore)))
 const x=add(mul(fore,c),reject(desired,fore),sqrt(1-c*c)),y=reject(fore,x)
 j.palm=[x,y,cross(x,y)]
 j.rotations[2]=quaternion(relative(j.lower,j.palm))
 j.val=handPoses.fist
 j.socket=true
 return j
}

// The upper body leads the change of direction. The lead thigh lifts first,
// then the knee extends while the other leg stays folded. Sweep the skirt
// and hair back with a slower recovery to leave room for both boots.
function acrobatics(pose,a,b,e,k,h,r){
 const turn=a-b,tuck=k+.64*r
 const set=(id,x,y=0,z=0)=>{
   const node=pose[id]
   node.x+=x;node.y+=y;node.z+=z
 }
 set('Body',.075*e-.19*k-.223*h-.103*r,-.37*turn-.32*k+.33*h,.48*turn+.16*k-.153*h-.11*r)
 set('Head',-.03*e+.224*k+.417*h+.12*r,.21*turn+.20*k-.235*h,-.153*turn-.126*k+.093*h)
 set('04a_leg_L',-.38*e-.937*k-1.042*h-.39*r,-.19*turn-.213*h,-.198*e-.19*k-.18*h)
 set('04b_leg_R',.212*e+.392*k+.449*h+.142*r,.127*turn,.09*e+.14*tuck+.072*h)
 const k1=pose['Knee L'],k2=pose['Knee R']
 k1.x=blend(k1.x,1.75,clamp(.53*e+k+.83*r))
 k1.x=blend(k1.x,-.047,h)
 k2.x=blend(k2.x,1.21,clamp(.6*e+.8*tuck+.98*h))
 // Start to clear the rear pendant while the knee is drawing up.
 const gather=.143*k
 set('04c_skirt',-.322*k-.434*h-.134*r,-.13*turn+.073*k,-.098*turn+gather+.177*h)
 set('01_back_veil',.135*e+.208*tuck+.257*h+.115*r,.19*turn-.14*h,-.24*turn-.087*h)
 set('02_back_hair',.158*e+.158*tuck+.318*h+.121*r,.23*turn-.091*h,-.216*turn-.104*h)
 set('Back bow',.105*e+.194*tuck+.294*h+.096*r,-.12*turn,-.174*turn)
 for(const s of [-1,1]){
   // Let the inner fold lift and open instead of trailing into the boot.
   const inner=max(0,s*turn)
   const lift=s<0?gather+.015*k:0
   set('Train '+s,.254*e+.206*k+.42*h+.18*r+.114*inner,-.14*turn,.086*s*e-.23*turn+s*.19*inner-lift)
   set('Petal '+s,-.09*k-.16*h,-.11*turn,.089*s*e)
 }
 if(e||k||h||r)pose.Body.t=[-.131*a+.084*b,.024*e-.016*r,.038*b-.038*k+.083*h]
}

// Shoulder-local wrist targets. Each key is within both bone lengths. All
// path, card and device blends happen before the solve, so the elbow never
// telescopes. Positive X below is outwards, mirrored for the right arm.
export function airborne(o){
 const {pose}=flightPose(o),hands={}
 const {time=0,still=false,drift=0,climb=0,dip=0,sweep=0,dart=0,inside=0,fold=0,
   charge=0,burst=0,coil=0,lift=0,gather=0,glance=0,depart=0,brake=0,cheer=0}=o
 const f=clamp(o.flight||0),drive=clamp(o.drive??.43),bank=o.bank||0
 const u=time*2*PI/seconds,flap=t=>still?0:sin(u-t)
 const relaxed=[.65,.92,.84,.79,.68],fan=[.95,1,.99,.96,.91],curl=[.27,.41,.29,.19,.14]
 const {fist,rest}=handPoses
 // A continuous envelope keeps the wrist from snapping back to the dodge
 // in the few frames between compression and release at a mechanism.
 const weight=o.carry?0:f*(1-clamp(max(burst+charge,lift+coil,gather,cheer,brake)))
 const a=weight*(o.feint||0),b=weight*(o.cut||0),e=weight*(o.evade||0)
 const h=weight*(o.strike||0),k=weight*(o.chamber||0)*(1-h),r=weight*(o.recover||0)*(1-h)
 if(e||k||h||r||a||b)acrobatics(pose,a,b,e,k,h,r)
 for(const s of [-1,1]){
   const lead=o.carry||s<0,beat=flap(.26+.24*s)
   if(o.carry&&s<0){hands[s]=carryArm(o,f,beat);continue}
   let wrist=[145,-121,122],dir=[.15,-.84,.56],normal=[-.91,-.29,.21],val=rest
   function aim(w,pos,facing,palm,fingers=relaxed){
     w=clamp(w)
     if(!w)return
     wrist=mix(wrist,pos,w);dir=mix(dir,facing,w);normal=mix(normal,palm,w);val=mix(val,fingers,w)
   }
   const low=[-.45,-1,.27],open=[-.37,-.42,1],inward=[-1,-.24,.35]
   // Coasting, with a different arm leading as the pilot rolls into a turn.
   aim(f,[233,-66+9*beat,57],[.95,-.28,.35],low)
   aim(f*(.62*drive+.66*dart),lead?[102,124+9*beat,133]:[218,-110,46],
     lead?[.06,.91,.94]:[.78,-.72,.09],lead?[-.38,-1,.13]:inward,lead?relaxed:curl)
   const inner=clamp(-s*bank*2.7),outer=clamp(s*bank*2.7)
   const bend=f*(.63+.37*inside)
   aim(bend*inner,[110,-46,121],[-.48,.24,1],inward,curl)
   aim(bend*outer,[251,16+8*beat,48],[.94,.26,.12],low,fan)
   aim(f*drift,[249,-23+21*beat,53+4*s],[1,-.06+.14*beat,.28],low,fan)
   aim(f*climb,lead?[149,109,132]:[206,-125,42],
     lead?[.27,.83,.56]:[.71,-.76,.14],lead?open:inward,fan)
   aim(f*dip,lead?[172,-131,96]:[247,21,48],
     lead?[.52,-.94,.22]:[1,.18,.28],lead?inward:low,fan)
   aim(f*sweep,lead?[241,15,61]:[104,-23,174],
     lead?[1,.26,.24]:[-.04,.14,1],low,relaxed)
   aim(f*fold,lead?[114,-18,159]:[197,-105,81],
     lead?[-.48,.51,.88]:[.77,-.61,.28],inward,lead?curl:relaxed)
   aim(f*lift,lead?[154,115,121]:[224,7,92],
     lead?[.41,.99,.36]:[.97,.17,.29],lead?open:low,fan)
   // Compress before launch. Release the leading hand through the ring.
   aim(depart,lead?[90,-12,143]:[173,-116,81],
      lead?[-.39,.57,.8]:[.24,-.72,.63],inward,lead?fist:relaxed)
   aim(f*max(charge,coil*(lead?1:.52)),[87,-27,127],[-.35,.63,.82],inward,fist)
   aim(f*burst,lead?[104,140,126]:[104,-69,123],
     lead?[.035,1,.97]:[-.44,.12,1],inward,fist)
   const take=o.carry?.93:.5+.5*s*max(-1,min(1,glance*1.9))
   aim(f*gather,[blend(68,169,take),blend(-54,22,take),blend(119,146,take)],
     mix([-.6,.29,.8],[.63,.41,.74],take),mix(inward,[-.27,.74,.7],take),mix(curl,fan,take))
   aim(brake,[243,-19,66],[1,.13,.28],open,fan)
   aim(cheer,lead?[151,56,117]:[76,-53,122],
     lead?[.04+.45*flap(.62),1,.14]:[-.72,.21,.76],lead?open:inward,lead?fan:relaxed)
   // In the feint the inner arm guards the chest and the outer arm
   // stretches out. Swap them only after the hips begin to reverse.
   const guard=clamp(s*(a-b))
   aim(e,[221,-59,77],[.84,-.32,.46],low,relaxed)
   aim(guard,[98,13,145],[-.31,.59,.92],inward,curl)
   aim(clamp(-s*(a-b)),[226,61,71],[.87,.5,.16],low,fan)
   aim(k,lead?[167,-57,117]:[110,47,138],lead?[.64,-.57,.46]:[-.43,.71,.69],inward,lead?curl:fist)
   aim(h,lead?[211,-76,-27]:[153,46,118],lead?[.84,-.47,-.24]:[-.38,.69,.77],lead?low:inward,lead?fan:fist)
   aim(r,[226,-18,92],[.91,-.13,.33],low,relaxed)
   // As an arm comes above the shoulder the wind carries the long lock
   // clear of the sleeve. The outside of a bank needs extra clearance.
   const lock=pose[s<0?'20_side_lock_L':'21_side_lock_R']
   const high=ease((wrist[1]-16)/65)
   lock.x+=high*(.093+.069*outer)
   lock.y+=high*s*(.04+.086*outer)
   const mirror=([x,y,z])=>[s*x,y,z]
   // Ease into forearm alignment when the wind pulls a hand sideways.
   const aimDir=unit(mirror(dir))
   const follow=fore=>mix(fore,aimDir,.7-.22*ease((.81-dot(fore,aimDir))/.29))
   hands[s]={...solveArm(s,mirror(wrist),follow,mirror(normal),true),val}
 }
 const blink=o.blink??(still?0:clamp(1.23-abs((time+1.3)%4.15-2.12)*10.4)*(1-clamp(max(e,k,h)*2)))
 return attachHands(pose,hands,f,blink,cheer>.3)
}
// Blink on recovery, clear of the cut or the kick itself.
export function takeBlink(style,time){
 const t=(time%seconds+seconds)%seconds
 const at=style==='slip'||style==='kick'?2.37:1.67
 return clamp(1.2-abs(t-at)*10.4)
}
// An inspectable loop. In the game these same controls come from the route.
export function airTake(style,time,carry=false){
 const curve=inspectionPose(time,style)
 const key=airborne({flight:1,time,carry,...curve,blink:takeBlink(style,time)})
 key.pose.Body.t=add(key.pose.Body.t||[0,0,0],[0,(style==='loop'?.087:.062)+curve.rise,0])
 return key
}

// The on-foot rig uses the same shoulder solver and ten finger channels.
export {attachHands,limb,relative,quaternion}
