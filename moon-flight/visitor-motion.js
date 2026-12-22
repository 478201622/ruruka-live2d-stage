// Movement for the three VRM samples. Rest space is right-handed, Y up,
// looking along -Z. Footprints live on the actual walkable ground in metres.
import {angle,clamp,coords,flat,rad,smooth,wrap} from './sim.js'
import {approachSpan,guestNames} from './invitation.js'
import {strides} from './stride.js'

export const visitors={
 anna:{name:guestNames.anna,size:1.64,tempo:1.04},
 fawn:{name:guestNames.fawn,size:1.79,tempo:.94},
 pixie:{name:guestNames.pixie,size:1.55,tempo:1.02}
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

// Two-link leg IK. Project the forward pole onto the plane perpendicular to
// hip-to-ankle so the knees continue to face forward through a turn.
function leg(a,b,c,hip,goal,side){
 const upper=sub(b,a),lower=sub(c,b),l=hypot(...upper),m=hypot(...lower)
 const ray=sub(goal,hip),axis=unit(ray),d=clamp(hypot(...ray),Math.abs(l-m)+.0001,l+m-.0001)
 const ankle=sum(hip,mul(axis,d)),along=(l*l-m*m+d*d)/(2*d)
 const pole=[side*.08,0,-1],away=unit(sub(pole,mul(axis,dot(pole,axis))))
 const knee=sum(sum(hip,mul(axis,along)),mul(away,sqrt(Math.max(0,l*l-along*along))))
 return {thigh:align(upper,sub(knee,hip)),shin:align(lower,sub(ankle,knee))}
}
const sides=['left','right']

export function animate(rig,actor,spot,city,phase,seconds,route){
 const {bones,rest,matrices}=rig,{size,body3D:key}=actor,stride=strides[actor.stride]
 const floating=key==='pixie',n=Math.floor(phase),u=phase-n
 const q=track(phase-.5,route),yaw=spot.yaw*rad+q.yaw
 const [x,y]=coords(spot.p,spot.yaw,q.y,q.x),z=city.height(x,y)
 const heading=turn(track(phase+.24,route).yaw-q.yaw)
 const feet=sides.map((name,k)=>footprint(n,k,u,spot,city,route,rest[name+'Foot'],size,stride))
 const local=feet.map((f,k)=>{
   const a=f.x-x,b=f.y-y
   return [(a*cos(yaw)-b*sin(yaw))/size,rest[sides[k]+'Foot'][1]+(f.z+f.lift-z)/size,-(a*sin(yaw)+b*cos(yaw))/size]
 })
 const meeting=route==='meet',glance=meeting?actor.look:0
 const greeting=meeting?actor.hello:0,gift=meeting?actor.gift:0,happy=meeting?actor.joy:0
 const motion=meeting?smooth(phase/.6)*smooth((3-phase)/.6):1
 const bow=key==='fawn'?.24*greeting+.34*gift:.075*gift
 const cycle=phase*PI,lateral=-sin(cycle),strideWave=cos(cycle)*motion,breath=sin(seconds*2.65)
 const ground=floating?z:(feet[0].z+feet[1].z)/2
 Object.assign(actor,{x,y,z:ground,yaw:yaw/rad,feet:floating?null:feet,phase})
 for(let k=0;k<2;k++)local[k][1]+=(z-ground)/size
 const gap=Math.abs(local[0][2]-local[1][2])
 const rise=floating?.126+.026*sin(seconds*3.8)+.067*happy:-.019-.032*gap-.0065*cos(2*cycle)*stride.sway
 const sway=lateral*(floating?.004:.012)*stride.sway
 const swing=floating?.14*sin(seconds*3.1):clamp((local[0][2]-local[1][2])*1.19,-.42,.42)*stride.arm
 const transforms=[],links=[]
 for(const [j,{name,parent,p}] of bones.entries()){
   const prev=transforms[parent],base=prev?prev.r:I
   let pivot=prev?sum(apply(base,p),prev.t):p,r=base
   if(name==='hips'){
     pivot=sum(p,[sway,rise,0])
     r=product(ry(-.083*strideWave),rz(.029*lateral))
   }else if(name==='spine'){
     r=product(base,product(ry(.14*strideWave-.28*heading-.3*glance),rx((floating?-.14:-.045)-bow)))
   }else if(name==='chest'){
     r=product(base,product(rx(.016*breath),rz(-.053*lateral+.095*heading)))
   }else if(name==='neck'){
     r=product(base,product(ry(-.06*strideWave-.42*heading-.7*glance),rx(.064+.029*breath-.35*bow)))
   }else if(name==='head'){
     r=product(base,rz(.029*lateral-.11*heading+.11*greeting-.14*gift))
   }else if(name.startsWith('left')||name.startsWith('right')){
     const k=name.startsWith('left')?0:1,side=k?1:-1,limb=name.slice(sides[k].length)
     if(limb==='UpperLeg'){
       if(floating)r=product(base,product(rx(-.19+.13*side*breath),rz(.05*side)))
       else{
         links[k]=leg(p,rest[sides[k]+'LowerLeg'],rest[sides[k]+'Foot'],pivot,local[k],side)
         r=links[k].thigh
       }
     }else if(limb==='LowerLeg'){
       r=floating?product(base,rx(-.33+.12*side*breath)):links[k].shin
     }else if(limb==='Foot'){
       r=floating?product(base,rx(-.31)):product(ry(yaw-feet[k].yaw),rx(feet[k].roll))
     }else if(limb==='UpperArm'){
       const wave=key==='anna'&&side>0?greeting:0
       const opening=floating?.66+.18*breath+happy:key==='fawn'?.29+.2*happy:.22+.69*wave
       const lift=key==='fawn'?.63*happy:.21*wave+.86*gift
       r=product(base,product(rx(-.075-side*swing+lift),rz(-side*(PI/2-opening))))
     }else if(limb==='LowerArm'){
       const wave=key==='anna'&&side>0?greeting:0
       const up=wave*(2.01+.32*sin(seconds*11))
       const bend=key==='fawn'?1.11*happy:.45*gift
       r=product(rx(.19+.25*Math.abs(swing)+bend),product(base,rz(up)))
     }else if(limb==='Hand'){
       r=product(base,rz(.045*side*breath))
     }
   }else if(name.endsWith('_Wing')){
     const side=name.includes('_L_')?-1:1
     const lag=name.startsWith('Lower')?.7:0
     r=product(base,ry(side*(.23+(.41+.29*happy)*sin(10.8*seconds-lag))))
   }else if(name.startsWith('Ear')||name.startsWith('Dynamic')){
     r=product(base,rx(.068*sin(cycle*2-.8)+.16*sin(seconds*10.5)*happy))
   }else if(name.startsWith('Hair')||name.startsWith('Tail')){
     r=product(base,ry(.092*sin(cycle-.7)-.085*heading))
   }
   const t=sub(pivot,apply(r,p))
   transforms.push({r,t})
   matrices.set([r[0],r[3],r[6],0,r[1],r[4],r[7],0,r[2],r[5],r[8],0,...t,1],16*j)
 }
 const blink=Math.max(0,1-Math.abs(seconds%3.86-2.8)*10)
 const joy=meeting?.12+.79*happy:.08+.42*smooth((-cos(q.yaw)-.55)/.44)
 return [blink,joy*(1-blink)]
}

// The same two foot contacts play forward and backward. Walking away mid-step
// reverses from the exact pose. Merely approaching never triggers a greeting.
export function receive(rig,actor,stop,city){
 const spot={p:stop.front,yaw:stop.face}
 const key=actor.body3D
 let seconds=0,phase=0,close=false,age=3,reply='',face
 Object.assign(actor,{route:'meet',stride:'quiet',look:0,hello:0,gift:0,joy:0})
 function update(){face=animate(rig,actor,spot,city,phase,seconds,'meet')}
 update()
 return {
   get face(){return face},
   react(type){age=0;reply=type},
   step(dt,player){
     const gap=flat(stop.front,player)
     if(gap<3.35)close=true
     if(gap>4.55)close=false
     seconds+=dt;age+=dt
     phase=clamp(phase+(close?1:-1)*dt*visitors[key].tempo*2.63,0,3)
     const yaw=wrap(angle([actor.x,actor.y],player)-stop.face)
     const look=clamp(yaw,-62,62)*rad*smooth((6-gap)/2)*smooth((gap-.2)/.56)
     actor.look+=clamp(look-actor.look,-dt*2.6,dt*2.6)
     const lift=smooth(age/.33)*(1-smooth((age-1.2)/.83)),ease=1-Math.exp(-dt*14)
     const hello=reply==='return'?.76*lift:reply==='hello'?lift:0
     actor.hello+=ease*(hello-actor.hello)
     actor.gift+=ease*((reply==='gift'?lift:0)-actor.gift)
     actor.joy=actor.hello+actor.gift
     update()
   }
 }
}
