// Movement for local VRM travellers. Rest space is right-handed, Y up,
// looking along -Z. Footprints live on the actual walkable ground in metres.
import {angle,clamp,coords,flat,rad,smooth,wrap} from './sim.js'
import {approachSpan,guestNames} from './invitation.js'
import {strides} from './stride.js'

export const visitors={
 anna:{name:guestNames.anna,size:1.64,tempo:1.04},
 fawn:{name:guestNames.fawn,size:1.79,tempo:.94},
 pixie:{name:guestNames.pixie,size:1.55,tempo:1.02},
 megan_fox:{name:'狐狸少女',size:1.62,tempo:1.03},
 moongirl:{name:'观星书生',size:1.65,tempo:0.92},
 lantern_cap:{name:'灯堂巡夜长',size:1.74,tempo:0.91},
 lady_koi:{name:'锦鲤池主',size:1.79,tempo:0.89},
 bao_samurai:{name:'中门护卫',size:1.61,tempo:0.98},
 cool_ramen:{name:'拉面叔',size:1.53,tempo:1.05},
 cool_udon:{name:'风筝埠摊友',size:1.62,tempo:0.96},
 cool_sushi:{name:'锦灯市食客',size:1.5,tempo:1.04},
 berry_princess:{name:'茶屋糖客',size:1.61,tempo:1.09},
 stitch_witch:{name:'八千代巧匠',size:1.72,tempo:0.93},
 shroom_fairy:{name:'庭院花灵',size:1.43,tempo:1.1},
 cat_moth:{name:'宵音阁听琴人',size:1.6,tempo:0.95}
}
const {sin,cos,atan2,hypot,PI,sqrt}=Math
const sum=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]]
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]]
const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=v=>mul(v,1/Math.max(1e-9,hypot(...v)))
const blend=(a,b,t)=>a+(b-a)*t
const turn=a=>atan2(sin(a),cos(a))
const I=[1,0,0,0,1,0,0,0,1]
const rx=t=>[1,0,0, 0,cos(t),-sin(t), 0,sin(t),cos(t)]
const ry=t=>[cos(t),0,sin(t), 0,1,0, -sin(t),0,cos(t)]
const rz=t=>[cos(t),-sin(t),0, sin(t),cos(t),0, 0,0,1]
function apply(m,[x,y,z]){
 return [m[0]*x+m[1]*y+m[2]*z,m[3]*x+m[4]*y+m[5]*z,m[6]*x+m[7]*y+m[8]*z]
}
function product(a,b){
 const m=[]
 for(let i=0;i<9;i+=3)for(let j=0;j<3;j++)m.push(a[i]*b[j]+a[i+1]*b[3+j]+a[i+2]*b[6+j])
 return m
}
function align(a,b){
 const d=unit(a),e=unit(b),[x,y,z]=cross(d,e)
 const v=[0,-z,y,z,0,-x,-y,x,0],w=product(v,v),k=1/(1+dot(d,e))
 return I.map((c,i)=>c+v[i]+w[i]*k)
}

// Follow an ellipse or turn on the spot between two straight stretches.
// The position is periodic, including the planted footprint across a loop.
export function track(phase,route){
 if(route==='meet')return {x:0,y:approachSpan*(smooth(phase/2)-1),yaw:0}
 if(route==='circle'){
   const t=phase*PI/8
   return {x:1.03*cos(t),y:-.78*sin(t),yaw:atan2(-1.03*sin(t),-.78*cos(t))}
 }
 const leg=Math.floor(phase/10),t=phase-10*leg,sign=leg%2?-1:1
 const progress=sign*(2*clamp(t/7,0,1)-1)
 return {x:1.08*progress,y:-.66*progress,yaw:atan2(1.08,-.66)+PI*(leg+smooth((t-7)/3))}
}

// Once per contact we choose the toe line and the floor at the future foot.
// During the entire support interval the foot keeps exactly this world frame.
function footAt(spot,city,route,phase,p,size){
 const q=track(phase,route),yaw=spot.yaw+q.yaw/rad
 const center=coords(spot.p,spot.yaw,q.y,q.x)
 const [x,y]=coords(center,yaw,-p[2]*size,p[0]*size*.81)
 return {x,y,z:city.height(x,y),yaw:yaw*rad}
}
function footprint(n,k,u,spot,city,route,p,size,stride){
 if(k===n%2||route==='meet'&&(n>=3||n===0&&u===0))return {...footAt(spot,city,route,n,p,size),lift:0,roll:0,planted:true}
 const start=footAt(spot,city,route,n-1,p,size),end=footAt(spot,city,route,n+1,p,size)
 const t=smooth((u-.05)/.9),arc=sin(PI*t),bend=turn(end.yaw-start.yaw)
 const gain=clamp(hypot(end.x-start.x,end.y-start.y)/.5+Math.abs(bend)*.31,.26,1)
 return {x:blend(start.x,end.x,t),y:blend(start.y,end.y,t),z:blend(start.z,end.z,t),
   yaw:start.yaw+bend*t,lift:size*stride.lift*arc*gain,roll:-.27*sin(2*PI*t)*gain,planted:false}
}

// Steps records sole centres in world space, before the width of a
// particular rig. Capture the yaw once per contact, including pivot steps.
function walkingFoot(f,hipYaw,p,size,city){
 if(!f.planted||f.bearing===undefined)f.bearing=hipYaw
 const [x,y]=coords([f.x,f.y,f.z],f.bearing/rad,-p[2]*size,p[0]*size*.81)
 const h=city.height(x,y)
 return {x,y,z:h>0&&Math.abs(h-f.z)<.16?h:f.z,yaw:f.bearing,
   lift:f.lift,roll:-.44*f.roll,planted:f.planted}
}

// Two rigid links, with the bend direction projected off the reach axis.
// A forward pole keeps knees steady, an outward/down pole frees the elbows.
function twoLink(a,b,c,root,goal,pole){
 const upper=sub(b,a),lower=sub(c,b),l=hypot(...upper),m=hypot(...lower)
 const ray=sub(goal,root),axis=unit(ray),d=clamp(hypot(...ray),Math.abs(l-m)+.0001,l+m-.0001)
 const tip=sum(root,mul(axis,d)),along=(l*l-m*m+d*d)/(2*d)
 const away=unit(sub(pole,mul(axis,dot(pole,axis))))
 const bend=sum(sum(root,mul(axis,along)),mul(away,sqrt(Math.max(0,l*l-along*along))))
 return {upper:align(upper,sub(bend,root)),lower:align(lower,sub(tip,bend))}
}
// Wide mascot rigs keep their own table. Other seated guests cradle the
// same 10 cm bowl with two hands. Normalized bone space is independent of
// the roof's height above the walking grid.
function teaPose(actor,rest,origin,height,breath){
 const {size,teaTime}=actor
 if(teaTime==null||!actor.partySeat||rest.rightUpperArm[0]*size>.235)return null
 const t=(teaTime+7.14)%8,lift=smooth((t-1.9)/1.22)*smooth((5.25-t)/1.35)
 const span=(rest.rightHand[0]-rest.rightUpperArm[0])*size
 const reach=clamp(span*.81,.222,.348)-.054*lift
 const y=rest.rightUpperArm[1]+height+(clamp(-span*.24,-.138,-.069)+.007*breath+.113*lift)/size
 actor.teaCup=coords(origin,actor.yaw,reach,0,y*size)
 return {lift,wrist:side=>[side*.07/size,y-.006/size,(.043-reach)/size]}
}
const sides=['left','right']

export function animate(rig,actor,spot,city,phase,seconds,route){
 const {bones,rest,matrices}=rig,{size,body3D:key}=actor,stride=strides[actor.stride]
 const floating=key==='pixie'||key==='lady_koi'||key==='cat_moth',n=Math.floor(phase),u=phase-n
 const step=route==='escort'?actor.rhythm:null
 const sitting=actor.partySeat?1:floating&&step?actor.perched||0:0
 const q=step?null:track(phase-.5,route)
 const yaw=step?step.hips*rad:spot.yaw*rad+q.yaw
 const [x,y]=step?[actor.x,actor.y]:coords(spot.p,spot.yaw,q.y,q.x),z=step?actor.z:city.height(x,y)
 const heading=step?clamp(wrap(step.chest-step.hips)*rad,-.35,.35):turn(track(phase+.24,route).yaw-q.yaw)
 const feet=sides.map((name,k)=>step?walkingFoot(step.feet[k],yaw,rest[name+'Foot'],size,city):
   footprint(n,k,u,spot,city,route,rest[name+'Foot'],size,stride))
 const local=feet.map((f,k)=>{
   const a=f.x-x,b=f.y-y
   return [(a*cos(yaw)-b*sin(yaw))/size,rest[sides[k]+'Foot'][1]+(f.z+f.lift-z)/size,-(a*sin(yaw)+b*cos(yaw))/size]
 })
 const meeting=!!step||route==='meet',glance=meeting?actor.look*(1-.84*sitting):0
 const greeting=meeting?actor.hello:0,gift=meeting?actor.gift:0,happy=meeting?actor.joy:0
 const motion=step?step.amount:meeting?smooth(phase/.6)*smooth((3-phase)/.6):1
 const show=actor.street?actor.show||0:0
 const crane=key==='fawn'?show:0,catching=key==='anna'?show:0,snow=key==='pixie'?show:0
 const fox=key==='megan_fox',echo=actor.echo||''
 const mirror=fox&&echo==='wave'?show:0,point=fox&&echo==='point'?show:0
 const cheer=fox&&echo==='rally'?show:0,curtain=fox&&!echo?show:0
 const watch=key==='moongirl'||key==='cool_udon'||key==='lantern_cap'
 const offer=key==='cool_ramen'||key==='cool_sushi'||key==='berry_princess'
 const cue=key==='bao_samurai'||key==='stitch_witch'||key==='shroom_fairy'
 const floatShow=key==='lady_koi'||key==='cat_moth'
 const guest=watch||offer||cue||floatShow
 const bow=key==='fawn'?.24*greeting+.34*gift:guest?(offer?.26:.13)*greeting+.12*show:.075*gift
 const greet=guest?greeting:0
 const high=watch?show:0,serve=offer?show:0,guide=cue?show:0,dance=floatShow?show:0
 const beat=key==='cat_moth'?.16*Math.sin(seconds*6)*show:0
 const cycle=phase*PI,lateral=-sin(cycle)*(step?motion:1),strideWave=cos(cycle)*motion,breath=sin(seconds*2.65)
 const ground=floating||step?z:(feet[0].z+feet[1].z)/2
 Object.assign(actor,{x,y,z:ground,yaw:yaw/rad,floating,feet:floating?null:feet,phase})
 for(let k=0;k<2;k++)local[k][1]+=(z-ground)/size
 const gap=Math.abs(local[0][2]-local[1][2])
 const rise=floating?.126+.026*sin(seconds*3.8)+.067*happy:-.019-.032*gap-.0065*cos(2*cycle)*stride.sway
 const sway=lateral*(floating?.004:.012)*stride.sway
 const pelvis=product(ry(-.083*strideWave),rz(.029*lateral))
 let height=rise-(fox?.005*motion:0),standing=Infinity
 // Follow the shorter support leg through turns. Once the knee straightens
 // the pelvis must settle, otherwise the two-link IK lifts the planted foot.
 if(!floating)for(const [k,side] of sides.entries()){
   const a=rest[side+'UpperLeg'],b=rest[side+'LowerLeg'],c=rest[side+'Foot']
   const reach=hypot(...sub(a,b))+hypot(...sub(b,c))-.0002
   const base=sum(rest.hips,apply(pelvis,sub(a,rest.hips)))
   const [x,y,z]=sub(local[k],base)
   const ceiling=y+sqrt(Math.max(0,reach*reach-(x-sway)**2-z*z))
   if(step)standing=Math.min(standing,ceiling-reach*(.0047+.0008*breath+.009*step.bounce))
   const ease=Math.max(0,.006-Math.abs(height-ceiling))
   height=Math.min(height,ceiling)-ease*ease/.024
 }
 // Normalise the small standing bend to each visitor's leg length. Keeping
 // the gait's lowest pelvis height after stopping produces a permanent squat.
 if(step&&!floating)height=blend(standing,height,smooth(motion))
 if(actor.partySeat)height=(actor.partySeat.top[2]-ground+.085)/size-rest.leftUpperLeg[1]
 else if(sitting)height=blend(height,(key==='pixie'?.061:.094)-rest.leftUpperLeg[1],sitting)
 const swing=floating?.14*sin(seconds*3.1)*(1-sitting):clamp((local[0][2]-local[1][2])*1.19,-.42,.42)*stride.arm
 const drink=teaPose(actor,rest,[x,y,ground],height,breath)
 const transforms=[],links=[],arms=[]
 for(const [j,{name,parent,p}] of bones.entries()){
   const prev=transforms[parent],base=prev?prev.r:I
   let pivot=prev?sum(apply(base,p),prev.t):p,r=base
   if(name==='hips'){
     pivot=sum(p,[sway,height,-sitting*(key==='cat_moth'?.097:.025)])
     r=pelvis
   }else if(name==='spine'){
     r=product(base,product(ry(.14*strideWave-.28*heading-.3*glance),rx((floating?-.14:-.045)-bow)))
   }else if(name==='chest'){
     r=product(base,product(rx(.016*breath),rz(-.053*lateral+.095*heading)))
   }else if(name==='neck'){
     r=product(base,product(ry(-.06*strideWave-.42*heading-.7*glance),rx(.064+.029*breath-.35*bow+.32*crane+.22*catching+.14*snow+.27*high+.09*dance+(drink?.lift||0)*.086)))
   }else if(name==='head'){
     r=product(base,rz(.029*lateral-.11*heading+.11*greeting-.14*gift+.15*curtain-.14*mirror+.078*cheer*breath))
   }else if(name.startsWith('left')||name.startsWith('right')){
     const k=name.startsWith('left')?0:1,side=k?1:-1,limb=name.slice(sides[k].length)
     if(limb==='UpperLeg'){
       if(floating||actor.partySeat)r=product(base,product(rx(blend(-.19+.13*side*breath,1.47+.015*side,sitting)),rz(.05*side)))
       else{
         links[k]=twoLink(p,rest[sides[k]+'LowerLeg'],rest[sides[k]+'Foot'],pivot,local[k],[side*.08,0,-1])
         r=links[k].upper
       }
     }else if(limb==='LowerLeg'){
       r=floating||actor.partySeat?product(base,rx(blend(-.33+.12*side*breath,-1.52+(actor.partySeat?.018:.116)*side*sin(seconds*2.35),sitting))):links[k].lower
     }else if(limb==='Foot'){
       r=actor.partySeat?rx(-.08):floating?product(base,rx(-.31)):product(ry(yaw-feet[k].yaw),rx(feet[k].roll))
     }else if(drink&&limb==='UpperArm'){
       arms[k]=twoLink(p,rest[sides[k]+'LowerArm'],rest[sides[k]+'Hand'],pivot,drink.wrist(side),[side*.57,-1,.055])
       r=arms[k].upper
     }else if(drink&&limb==='LowerArm')r=arms[k].lower
     else if(drink&&limb==='Hand')r=align([side,0,0],[-.16*side,.13,-1])
     else if(limb==='UpperArm'){
       const right=side>0,holding=actor.carries&&right
       const wave=right?(key==='anna'?greeting:fox?Math.max(greeting,mirror):0):0
       const open=fox?((right?.56:.15)*curtain+(right?.07:.58)*point+.35*cheer):0
       const opening=floating?.62+.14*breath+(actor.street ? .54*happy : happy)-.47*snow:key==='fawn'?.29+.2*happy:
         .22+.69*wave+(right?.18*catching:0)+(holding?.25:0)+open
       const lift=key==='fawn'?.63*happy+(right?.98*crane:0):
         .21*wave+.86*gift+(right?(holding?.57+.63*catching:1.1*catching):.21*catching)+snow*(right?1.04:.78)
       const reach=(right?.65:.12)*curtain+(right?.12:1.48)*point+(.83+.22*side*sin(seconds*9))*cheer
       // Trace the shooting star above the face, offer a gift on two
       // palms, conduct the trick, or circle a floating lantern.
       const signal=right?.48*greet+1.5*high+1.13*guide:.16*greet+.27*high+.55*guide
       const spread=blend(opening+(right?.22:.08)*greet+guide*(right?.37:.19)-dance*.77,.19,sitting)
       const arc=signal+serve*(right?.95:.76)+dance*(right?1.23+beat:.64-beat)
       r=product(base,product(rx(blend(-.075-side*swing+lift+reach+arc,.32+.022*breath,sitting)),rz(-side*(PI/2-spread))))
     }else if(limb==='LowerArm'){
       const wave=side>0?(key==='anna'?greeting:fox?Math.max(greeting,mirror):0):0
       const up=wave*(2.01+.32*sin(seconds*11))
       const bend=key==='fawn'?1.11*happy-(side>0?.93*crane:0):
         .45*gift+(side>0?(actor.carries?.63:.46*catching):0)+.52*snow
       const fold=(side>0?.65:.14)*curtain+1.21*cheer
       const cup=(side>0?.55:.27)*greet+.69*serve+(side>0?.42:.17)*(guide+high+dance)
       r=product(rx(blend(.19+.25*Math.abs(swing)+bend+fold+cup,.79+.036*breath,sitting)),product(base,rz(up)))
     }else if(limb==='Hand'){
       r=product(base,rz(.045*side*breath+side*(.27*snow+.13*catching-.18*crane)))
     }
   }else if(name.endsWith('_Wing')){
     const side=name.includes('_L_')?-1:1
     const lag=name.startsWith('Lower')?.7:0
     r=product(base,ry(side*(.23+(.41+.29*happy)*(1-.73*sitting)*sin(10.8*seconds-lag))))
   }else if(name.startsWith('Ear')||name.startsWith('Dynamic')){
     r=product(base,rx(.068*sin(cycle*2-.8)+.16*sin(seconds*10.5)*happy))
   }else if(fox&&name.startsWith('Tail')){
     const lag=(Number(name.slice(4))-1)*.51
     const wag=.068*sin(seconds*2-lag)+.081*happy*sin(seconds*5-lag)
     r=product(base,product(ry(wag),rx(-.045*happy+.032*sin(seconds*2.9-lag))))
   }else if(name.startsWith('Hair')||name.startsWith('Tail')){
     r=product(base,ry(.092*sin(cycle-.7)-.085*heading))
   }
   if(actor.street&&name==='rightHand'){
     const palm=sum(pivot,apply(r,[.019,0,0]))
     actor.palm=coords([x,y,ground],actor.yaw,-palm[2]*size,palm[0]*size,palm[1]*size)
   }
   const t=sub(pivot,apply(r,p))
   transforms.push({r,t})
   matrices.set([r[0],r[3],r[6],0,r[1],r[4],r[7],0,r[2],r[5],r[8],0,...t,1],16*j)
 }
 const blink=Math.max(0,1-Math.abs(seconds%3.86-2.8)*10)
 const joy=meeting?Math.min(1,.12+.79*happy+.32*sitting):.08+.42*smooth((-cos(q.yaw)-.55)/.44)
 return [blink,joy*(1-blink)]
}

// The same two foot contacts play forward and backward. Walking away mid-step
// reverses from the exact pose. Merely approaching never triggers a greeting.
export function receive(rig,actor,stop,city){
 const spot={p:stop.front,yaw:stop.face}
 const key=actor.body3D
 const still=stop.mode==='still'
 let seconds=0,phase=still?3:0,close=false,age=4,reply='',face
 Object.assign(actor,{route:'meet',stride:stop.stride||'quiet',look:0,hello:0,gift:0,joy:0,show:0})
 function update(){
   face=actor.companion?animate(rig,actor,spot,city,actor.rhythm.phase/PI,seconds,'escort'):
     animate(rig,actor,spot,city,phase,seconds,'meet')
 }
 update()
 return {
   get face(){return face},
   react(type){age=0;reply=type},
   step(dt,player){
     const escort=actor.companion
     const gap=flat(escort?[actor.x,actor.y]:stop.front,player)
     if(gap<3.35)close=true
     if(gap>4.55)close=false
     seconds+=dt;age+=dt
     if(!still)phase=clamp(phase+(close?1:-1)*dt*visitors[key].tempo*2.63,0,3)
     const yaw=wrap(angle([actor.x,actor.y],player)-(escort?actor.rhythm.hips:stop.face))
     let look=clamp(yaw,-62,62)*rad*smooth((6-gap)/2)*smooth((gap-.2)/.56)
     if(escort)look*=1-.88*actor.rhythm.amount
     if(!escort&&key==='fawn'&&stop.watch){
       const across=wrap(angle(stop.front,stop.watch)-stop.face)*rad
       look=blend(look,across,actor.show)
     }
     actor.look+=clamp(look-actor.look,-dt*2.6,dt*2.6)
     const lift=smooth(age/.33)*(1-smooth((age-1.2)/.83)),ease=1-Math.exp(-dt*14)
     const hello=reply==='return'?.76*lift:reply==='hello'?lift:reply==='reply'?.55*lift:0
     actor.hello+=ease*(hello-actor.hello)
     actor.gift+=ease*((reply==='gift'?lift:0)-actor.gift)
     const echo=key==='megan_fox'&&['wave','point','rally'].includes(reply)
     if(echo||reply==='show')actor.echo=echo?reply:''
     const beat=reply==='show'||echo?smooth((age-(echo?.16:0))/.45)*(1-smooth((age-1.95)/1.05)):0
     actor.show+=ease*(beat-actor.show)
     actor.joy=clamp(actor.hello+actor.gift+.92*actor.show,0,1)
     update()
   }
 }
}
