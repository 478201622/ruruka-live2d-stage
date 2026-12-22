// Everyday skirt and shoulder cape. The same armature still owns the feet,
// both hands, facial animation and accessory sockets.
// In pilot.js the lower-limb morph bank is named soles, with extras.boot on
// the driven nodes. The hem uses the same bank and its own 04c_skirt slot.
const {sin,cos,max,min,abs}=Math
const smooth=x=>{const v=min(1,max(0,x));return v*v*(3-2*v)}
function local(pose={},p,inverse=false){
  let [x,y,z,w]=pose.q||[]
  if(!pose.q){
    const a=cos((pose.x||0)/2),b=cos((pose.y||0)/2),c=cos((pose.z||0)/2)
    const d=sin((pose.x||0)/2),e=sin((pose.y||0)/2),f=sin((pose.z||0)/2)
    x=d*b*c-a*e*f;y=a*e*c+d*b*f;z=a*b*f-d*e*c;w=a*b*c+d*e*f
  }
  const [a,b,c]=p
  const i=2*(y*c-z*b),j=2*(z*a-x*c),k=2*(x*b-y*a)
  if(inverse)w=-w
  return [a+w*i+y*k-z*j,b+w*j+z*i-x*k,c+w*k+x*j-y*i]
}
const name='04c_skirt'
export function hemWeights(take){
  // Work in skirt space. This works on planted, blended, mid-turn and
  // airborne poses without testing an action label or a timestamp.
  const p=take.pose
  const knee=right=>{
    const offset=right?[7.7,-192,18]:[-25.5,-192,2]
    const [x,y,z]=local(p[right?'04a_leg_L':'04b_leg_R'],offset)
    return local(p[name],[x+(right?-36:37),y-102,z+(right?5:-6)],true)
  }
  const r=knee(true),l=knee(false)
  const front=([x,y,z])=>smooth((z+max(0,242+y)*.59-114)/68)*smooth((119-abs(x))/37)
  const right=front(r),left=front(l),total=max(1,right+left)
  const wide=smooth((-r[0]-57)/47)*smooth((r[2]-37)/58)
  const back=smooth((-l[2]-94)/54)
  return [right/total,left/total,wide,back]
}
export function dailyPose(take){
  if(!take||take.soles?.[name])return take
  let {pose}=take
  if(take.twoHanded){
    // Give the longer curls room over the puff sleeves when carrying the umbrella.
    pose={...pose}
    for(const id of ['01_back_veil','02_back_hair']){
      const channel=pose[id]||{}
      pose[id]={...channel,x:Math.min(.66,(channel.x||0)+.375)}
    }
  }
  return {...take,pose,soles:{...take.soles,[name]:hemWeights(take)}}
}

// Work in drawing units, with Y zero at the shoulder. Both the real-time
// arm solve and the two-handed baked sleeve use this frame.
const unit=.00192
function sleeve(side,take){
  const id=side<0?'Right':'Left',joint=take.pose[id+' shoulder']
  let arm,fold=0
  if(joint&&!take.twoHanded){
    arm=local(joint,[0,-110,0])
    // Transition clips can contain rotations without joint positions.
    const fore=local(joint,local(take.pose[id+' elbow'],[0,-102,0]))
    const x=side*63+arm[0]+fore[0],z=-18+arm[2]+fore[2]
    fold=smooth((97-abs(x))/52)*smooth((164-z)/41)
  }else{
    // Centre lines measured between the pole rings of upperSleeve in the
    // everyday GLB, at rest and at full Reach, relative to the prop.
    const t=take.reach||0
    const axis=side<0?[-48.33+13.26*t,-76.88-5.71*t,62.08+1.56*t]:
       [14.62+21.64*t,-70.42+23.52*t,83.24+9.43*t]
    arm=local(take.pose.Wand,axis)
  }
  const [x,y,z]=arm,h=Math.hypot(x,z),length=Math.hypot(h,y)
  return {center:side*63,a:h?x/h:side,b:h?z/h:0,h:h/length,c:y/length,fold}
}
const ramp=v=>v<-12?0:v>12?v:(v+12)**2/48

// Draw the cape, lining, piping and buttons as a single surface. Take
// ownership of its morph slot once so pilotDraw cannot reapply Raise
// over the fitted positions. The unmodified source stays in the GLB.
const fitted=new WeakMap()
function fitShawl(data){
  if(fitted.has(data))return fitted.get(data)
  const {V,fingers}=data
  const slot=fingers?.findIndex(b=>b.cape)??-1
  const cut=data.nodes.find(n=>n.name==='05_upper_bodice')?.extras?.cuts?.['双开襟披肩']
  if(!V||slot<0||!cut)return null
  const [{src,start,targets:[R,L]}]=fingers.splice(slot,1)
  const [first,end]=cut,begin=start+first*19,last=start+src.length/12*19
  let previous
  const fit=(take,changed)=>{
    const r=sleeve(-1,take),l=sleeve(1,take)
    const [right=0,left=0]=take.twoHanded?[]:take.cape||[]
    const reach=take.reach||0,press=max(r.fold,l.fold)
    // The main and reflected passes often share one exact pose.
    const state=[r.a,r.b,r.c,l.a,l.b,l.c,right,left,reach,press]
    if(previous&&state.every((v,k)=>previous[k]===v))return changed
    previous=state
    for(let i=first,j=first*12,a=begin;i<src.length/12;i++,j+=12,a+=19){
      for(let u=0;u<3;u++){
        const k=i*3+u
        V[a+u]=src[j+u]+right*R[0][k]+left*L[0][k]
        V[a+3+u]=src[j+3+u]+right*R[1][k]+left*L[1][k]
      }
      // Reach is applied by the vertex shader. Include it in the contact
      // calculation and write only the correction to the base position.
      const x=(V[a]+reach*V[a+13])/unit
      const y=(V[a+1]+reach*V[a+14])/unit+8
      const z=(V[a+2]+reach*V[a+15])/unit
      if(press&&z>25&&y<3)V[a+2]-=8*unit*press*smooth((z-25)/28)*smooth((3-y)/53)*smooth((80-abs(x))/38)
      if(i>=end)continue

      // The cross section spans the sleeve axis, the upward normal and
      // the transverse direction. A rounded support under each panel
      // frees the upper arm. Pull the lower edge back before the cuff.
      const q=x<0?r:l
      const u=x-q.center,w=z+18
      const radial=u*q.a+w*q.b,across=w*q.a-u*q.b
      const height=y*q.h-radial*q.c,t=radial*q.h+y*q.c
      const width=across*across
      const zone=smooth((abs(x)-21)/26)*smooth((radial+21)/33)
      const push=ramp(29+t*.052-height*.89-width/55)*zone
      const tuck=.88*ramp(t-57+10*press-width/(49+17*press))*zone
      const outward=-push*q.c-tuck*q.h
      V[a]+=outward*q.a*unit
      V[a+1]+=(push*q.h-tuck*q.c)*unit
      V[a+2]+=outward*q.b*unit
    }
    return changed?[min(begin,changed[0]),max(last,changed[1])]:[begin,last]
  }
  fitted.set(data,fit)
  return fit
}

export function dressDraw(draw,data,flight=null){
  if(!data.nodes.some(n=>n.name===name&&n.extras?.hem))return draw
  const fit=fitShawl(data)
  return (scene,model,o={})=>{
    if(!o.recital&&!flight)return draw(scene,model,o)
    // A flight without a live recital uses the fixed accessory assembly.
    const take=dailyPose(o.recital||flight(o))
    const params={...o,[o.recital?'recital':'flightTake']:take}
    if(fit)params.changed=fit(take,o.changed)
    return draw(scene,model,params)
  }
}
