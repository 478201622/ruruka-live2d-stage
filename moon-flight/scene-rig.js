// Art-space retargeting. No writes to the MOC, animator, render order or
// evaluation buffers. Only the current draw receives the posed vertex view.
import {clamp,smooth} from './sim.js'
const mix=(a,b,k)=>a+(b-a)*k
const mid=(a,b)=>(a+b)/2

// Optional adjacent npc.walk.json. IDs refer only to the already loaded
// model. Left/right are the character's left/right, as in Cubism.
export function walkMap(data){
 const fail=()=>{throw Error('请检查 npc.walk.json 的版本、关节对和分件 ID')}
 const record=v=>v&&typeof v==='object'&&!Array.isArray(v)
 const valid=id=>typeof id==='string'&&id.length>0&&id.length<=160&&!/[\0:/\\]/.test(id)
 if(data?.version!==1||Object.keys(data).some(k=>!['version','joints','meshes'].includes(k)))fail()
 const {joints={},meshes={}}=data
 if(!record(joints)||!record(meshes))fail()
 const aliases=new Map(),groups=new Map(),used=new Set()
 for(const [key,pair] of Object.entries(joints)){
   if(!['arm','elbow','wrist','leg','knee','ankle'].includes(key)||!Array.isArray(pair)||pair.length!==2)fail()
   aliases.set(key,pair.map(entry=>{
     if(Array.isArray(entry)&&entry.length!==2)fail()
     const [id,scale]=Array.isArray(entry)?entry:[entry,1]
     if(!valid(id)||used.has(id)||!Number.isFinite(scale)||!scale||Math.abs(scale)>10)fail()
     used.add(id)
     return {id,scale}
   }))
 }
 for(const [kind,list] of Object.entries(meshes)){
   if(!['leg','shoe','arm','ignore'].includes(kind)||!Array.isArray(list)||!list.length)fail()
   for(const id of list){
     if(!valid(id)||groups.has(id)||groups.size>=256)fail()
     groups.set(id,kind)
   }
 }
 return {aliases,groups}
}

// Auto-detect angle channels only, never equally named expression toggles.
export function bindParameters(model,map){
 const pairs=[]
 const channels=new Map(model.parameters.map(p=>[p.id,p]))
 const pair=(key,name,suffix,apply)=>{
   const explicit=map?.aliases.get(key)
   const ids=explicit||['L','R'].map(side=>({id:'Param'+name+side+suffix,scale:1}))
   const axes=ids.map(({id,scale})=>({...channels.get(id),scale}))
   if(!axes.every(p=>p.min<p.default&&p.max>p.default&&(explicit||p.max-p.min>=20))){
     if(explicit)throw Error('请检查 npc.walk.json 中 '+key+' 的关节 ID 和中立值')
     return false
   }
   pairs.push({axes,apply,lower:['leg','knee','ankle'].includes(key)})
   return true
 }
 const arms=pair('arm','Arm','A',(p,f,s)=>s*f.arm*9-p.energy*2)||
   pair('arm','Arm','',(p,f,s)=>s*f.arm*10)
 if(arms){
   pair('elbow','Arm','B',(p,f,s)=>s*f.arm*3.8+s*p.weight*1.5)
   pair('wrist','Hand','',(p,f,s)=>-s*f.arm*3)
 }
 const legs=pair('leg','Leg','A',(p,f,s)=>s*(f.x*96+f.lift*135*p.facing))||
   pair('leg','Leg','',(p,f,s)=>s*f.x*102)
 if(legs){
   pair('knee','Leg','B',(p,f,s)=>-s*f.lift*304*p.facing)
   pair('ankle','Foot','',(p,f,s)=>-s*f.roll*14)
 }
 let active=false
 return {arms,legs,apply(p,skin){
   if(!p&&!active)return
   for(const {axes,apply,lower} of pairs)axes.forEach((a,k)=>{
     // When a foot can be planted exactly, the mesh solver owns that chain.
     if(skin?.legs&&lower)return
     const delta=p?apply(p,p.legs[k],k?-1:1):0
     model.setParameter(a.id,clamp(a.default+delta*a.scale,a.min,a.max))
   })
   active=!!p
 }}
}

// Exporters often put both shoes in one drawable. Connected triangles, not
// the filename or a cut through a texture, tell us what may move separately.
function islands(vertices,tri,ceiling){
 const count=vertices.length/2
 if(count>65536||!tri?.length)return []
 const parent=Int32Array.from({length:count},(_,j)=>vertices[2*j+1]<=ceiling?j:-1)
 function root(k){
   while(k!==parent[k]){parent[k]=parent[parent[k]];k=parent[k]}
   return k
 }
 for(let k=0;k<tri.length;k+=3){
   for(let n=0;n<3;n++){
     const a=tri[k+n],b=tri[k+(n+1)%3]
     if(parent[a]>=0&&parent[b]>=0)parent[root(b)]=root(a)
   }
 }
 const groups=new Map()
 for(let j=0;j<count;j++){
   if(parent[j]<0)continue
   const id=root(j),x=vertices[j*2],y=vertices[j*2+1]
   if(!groups.has(id))groups.set(id,{l:x,r:x,b:y,t:y,indices:[]})
   const g=groups.get(id)
   g.indices.push(j*2)
   g.l=Math.min(g.l,x);g.r=Math.max(g.r,x);g.b=Math.min(g.b,y);g.t=Math.max(g.t,y)
 }
 return [...groups.values()].filter(g=>g.indices.length>=3)
}

function indexArt(meshes,src,{height:h,base,center},map){
 const named=[],joined=[],arms=[],ornaments=[]
 meshes.ids.forEach((id,i)=>{
   const u=src[i]
   id=map?.groups.get(id)||id
   if(id==='ignore')return
   const arm=/(?:^|mesh|upper|lower|fore|[lr]|[_-])arm|handwear|sleeve|glove/i.test(id),extra=/objects[lr]/i.test(id)
   const leg=/leg|thigh|shin|ankle|shoe|boot|foot|sock/i.test(id)
   if(!leg&&!arm&&!extra){
     // A full-body mesh may have two separate leg chains below shorts.
     // Require a clear gap over both shins, excluding dresses and busts.
     if(u.length<130||!u.some((v,k)=>k%2&&v<base+h*.08)||
       !u.some((v,k)=>k%2&&v>base+h*.72))return
     const lower=islands(u,meshes.triangles[i],base+h*.385)
       .filter(g=>g.b<base+h*.055&&g.t>base+h*.302&&g.indices.length>=12&&g.r-g.l<h*.158)
       .sort((a,b)=>a.l-b.l)
     if(lower.length===2&&lower[0].r<center&&lower[1].l>center)
       for(const g of lower)joined.push({...g,i,joined:true})
     return
   }
   const groups=islands(u,meshes.triangles[i],Infinity)
   // Some shoe tips cross the centre line. A disjoint bilateral pair
   // is stronger evidence than the bounding box of a single boot.
   const bilateral=groups.length===2&&(mid(groups[0].l,groups[0].r)-center)*(mid(groups[1].l,groups[1].r)-center)<0
   for(const g of groups){
     const x=mid(g.l,g.r)
     if(leg){
       if(g.t>base+.71*h||g.r-g.l>h*.235||!bilateral&&g.l<center-.017*h&&g.r>center+.017*h)continue
       named.push({...g,i})
     }else if(arm||extra){
       if(g.b<base+.21*h||g.l<center-.025*h&&g.r>center+.025*h)continue
       ;(extra?ornaments:arms).push({...g,i,side:x>center?0:1})
     }
   }
 })
 const legs=named.length?named:joined
 const sides=[0,1].map(k=>{
   const leg=legs.filter(g=>(mid(g.l,g.r)>center?0:1)===k)
   const arm=arms.filter(g=>g.side===k)
   const shoe=leg.slice().sort((a,b)=>a.b-b.b)[0]
   const top=Math.max(...leg.map(g=>g.t)),high=Math.max(...arm.map(g=>g.t)),low=Math.min(...arm.map(g=>g.b))
   const limb=arm.slice().sort((a,b)=>(b.t-b.b)-(a.t-a.b))[0]
   return {leg,arm:[...arm,...ornaments.filter(g=>g.side===k)],shoe,top,high,low,limb}
 })
 const hasLegs=sides.every(({shoe,top})=>shoe?.b<base+h*.09&&top-shoe.b>h*.18)
 const hasArms=sides.every(({limb,high,low})=>limb&&high-low>h*.093&&high>base+h*.51)
 return {sides,legs:hasLegs,arms:hasArms,partial:!named.length&&hasLegs}
}

// Map a point from one bone to another. Length changes with foreshortening,
// while the transverse thickness of a shin or wrist remains constant.
function bone(x0,y0,x1,y1,dx0,dy0,dx1,dy1){
 const ax=x1-x0,ay=y1-y0,bx=ax+dx1-dx0,by=ay+dy1-dy0
 const al=Math.max(1e-6,Math.hypot(ax,ay)),bl=Math.max(1e-6,Math.hypot(bx,by))
 const c=ax/al,s=ay/al
 return (x,y,out)=>{
   const u=((x-x0)*c+(y-y0)*s)/al,v=(y-y0)*c-(x-x0)*s
   out[0]=x0+dx0+u*bx-v*by/bl
   out[1]=y0+dy0+u*by+v*bx/bl
 }
}

export function bindMesh(meshes,inst,frame,native={},map){
 if(map)for(const id of map.groups.keys()){
   if(!meshes.ids.includes(id))throw Error('npc.walk.json 中的分件不存在 · '+id)
 }
 const src=inst.drawableVertices,{height:h,center}=frame
 const info=indexArt(meshes,src,frame,map),{legs,arms,partial,sides}=info
 const buf=src.slice(),version=new Uint32Array(src.length)
 let poseVersion=0
 const changed=new Set()
 for(const side of sides){
   for(const g of [...(legs?side.leg:[]),...(arms&&!native.arms?side.arm:[])])changed.add(g.i)
 }
 // On layered outfits, project the torso and hands separately. Keep the
 // collar and shoulders attached. Avoid guessing through long kimono sleeves.
 const outfit=[]
 if(legs&&arms&&!native.arms){
   meshes.ids.forEach((id,i)=>{
     if(map?.groups.has(id))return
     if(/^ArtMesh(Topwear|Bottomwear|Neckwear)\d*$/i.test(id)){
       outfit.push(i);changed.add(i)
     }
   })
 }
 for(const i of changed)buf[i]=new Float32Array(src[i].length)
 const view=Object.assign(Object.create(inst),{drawableVertices:buf,drawableVertexVersion:version})
 // For a three-quarter walk, the near leg occludes the whole far leg.
 // Change only slots already occupied by these chains. Never change the
 // model order itself or move a drawable across a compositing group.
 const order=inst.drawableRenderOrder
 const stacks=sides.map(d=>[...new Set(d.leg.map(g=>g.i))])
 const hands=sides.map(d=>[...new Set(d.arm.map(g=>g.i))])
 const simple=order&&!inst.offscreenRenderOrder?.length
 const reorder=legs&&simple&&!stacks[0].some(i=>stacks[1].includes(i))
 const clothes=outfit.filter(i=>!meshes.ids[i].includes('Neckwear'))
 const turnArms=simple&&clothes.length&&sides.every(d=>d.high-d.low>h*.19)&&
   !hands[0].some(i=>hands[1].includes(i))
 if(reorder||turnArms)view.drawableRenderOrder=order.slice()
 const sorted=group=>group.slice().sort((a,b)=>order[a]-order[b])
 function overlap(groups){
   const ids=groups.flatMap(sorted),slots=sorted(ids)
   ids.forEach((id,k)=>view.drawableRenderOrder[id]=order[slots[k]])
 }
 const stance=sides.map(({shoe})=>legs?(mid(shoe.l,shoe.r)-center)/h:0)
 // Estimate the axes from the leg itself, not from where the artist drew
 // the toes. A wide stance and an inward-pointing boot need different axes.
 function axis(groups,y,fallback){
   let l=Infinity,r=-Infinity
   for(const g of groups)for(const j of g.indices){
     const u=src[g.i]
     if(Math.abs(u[j+1]-y)>.036*h)continue
     l=Math.min(l,u[j]);r=Math.max(r,u[j])
   }
   return r>l?mid(l,r):fallback
 }
 if(legs)for(const [k,side] of sides.entries()){
   const ax=center+h*stance[k],ay=side.shoe.b+h*.052,hy=side.top-(partial?0:.015*h),ky=mix(hy,ay,.51)
   const hx=axis(side.leg,hy-.06*h,center+h*stance[k]*.72)
   const kx=axis(side.leg,ky,mid(hx,ax))
   Object.assign(side,{ax,ay,hy,ky,hx,kx,drop:0})
 }
 const v=[0,0],w=[0,0]
 function leg(side,k,p){
   const {ax,ay,hy,ky,hx,kx}=side,f=p.legs[k]
   const profile=Math.abs(p.facing)*p.energy
   const hip=(center-hx)*profile*(partial?.2:.96)
   const dx=(f.x-stance[k]*f.gather-p.weight*.012)*h,dy=(f.y-p.rise-side.drop*p.energy)*h
   const toe=p.facing*f.gather*h*.013
   const length=Math.hypot(hx-ax,hy-ay),reach=Math.hypot(ax+dx-hx-hip,ay+dy-hy)
   // The knee projects toward travel only on the free leg. A support
   // knee never flips when the character passes through a frontal view.
   const bend=Math.min(h*.055,.34*Math.sqrt(Math.max(0,length*length-reach*reach)))
   const axisX=mix(hx+hip,ax+dx-toe,.51)+p.facing*profile*.011*h
   // A seated thigh is seen end-on. Keep the hanging shin close to full
   // length while leaving every ordinary stride on its original weighting.
   const kd=mix(dx*.51,axisX-kx,profile)+bend*p.facing*smooth(f.lift/.024),ku=dy*(p.seated?.87:.51)
   const thigh=bone(hx,hy,kx,ky,hip,0,kd,ku),shin=bone(kx,ky,ax,ay,kd,ku,dx-toe,dy)
   const angle=-f.roll*.26,cos=Math.cos(angle),sin=Math.sin(angle)
   for(const g of side.leg){
     const u=src[g.i],out=buf[g.i]
     for(const j of g.indices){
       const x=u[j],y=u[j+1]
       thigh(x,y,v);shin(x,y,w)
       const knee=smooth(.5+(ky-y)/(.065*h)),ankle=smooth((ay+.079*h-y)/(.047*h))
       const toeX=ax+dx+(x-ax)*cos-(y-ay)*sin-toe*smooth((y-ay+.044*h)/(.054*h)),toeY=ay+dy+(x-ax)*sin+(y-ay)*cos
       const influence=partial?smooth((hy-y)/(.068*h)):smooth((hy+.042*h-y)/(.071*h))
       out[j]=mix(x,mix(mix(v[0],w[0],knee),toeX,ankle),influence)
       out[j+1]=mix(y,mix(mix(v[1],w[1],knee),toeY,ankle),influence)
     }
   }
 }
 function arm(side,k,p){
   const {limb,high,low}=side,f=p.legs[k],sign=k?-1:1
   const height=high-low,raised=height<h*.19
   const sx=(k?limb.r:limb.l)+sign*h*.033,sy=high-height*(raised?.53:.115)
   const ex=mid(sx,mid(limb.l,limb.r)+sign*h*.045),ey=mix(sy,low,.49)
   const profile=p.chest*p.energy
   const close=sign*clamp(.075+(limb.r-limb.l)/h*1.52,.13,.43)*Math.abs(profile)
   // A posed companion can turn the forearm around the elbow instead of
   // extending the small pendulum used for an ordinary walking cycle.
   const duet=p.duet?.[k]
   const angle=duet?duet[0]:raised?.10*f.arm:.207*f.arm-close+sign*(f.forward*.015-p.energy*.018)+p.turn*.061
   const twist=duet?duet[1]:angle+.079*f.arm+p.weight*.038+(raised?0:.164*profile)
   const shoulder=outfit.length?(center-sx)*Math.abs(profile)*.24:0
   const foreshorten=(1-Math.abs(p.chest))*Math.abs(f.forward)*height*.069
   const c=Math.cos(angle),s=Math.sin(angle),a=Math.cos(twist),b=Math.sin(twist)
   const elbowX=sx+(ex-sx)*c-(ey-sy)*s,elbowY=sy+(ex-sx)*s+(ey-sy)*c
   for(const g of side.arm){
     const u=src[g.i],out=buf[g.i]
     for(const j of g.indices){
       const x=u[j],y=u[j+1]
       const bend=raised?0:smooth(.5+(ey-y)/(.056*h))
       const blend=raised?1:smooth((high-y)/(.091*h))
       out[j]=shoulder+mix(x,mix(sx+(x-sx)*c-(y-sy)*s,elbowX+(x-ex)*a-(y-ey)*b,bend),blend)
       out[j+1]=foreshorten*bend+mix(y,mix(sy+(x-sx)*s+(y-sy)*c,elbowY+(x-ex)*b+(y-ey)*a,bend),blend)
     }
   }
 }
 return {legs,arms,partial,stance,align(drops){
   sides.forEach((side,k)=>side.drop=clamp(drops[k],0,.022))
 },pose(p){
   if(reorder||turnArms)view.drawableRenderOrder.set(order)
   if(reorder&&Math.abs(p.facing)*p.energy>.14){
     const far=p.facing>0?0:1
     overlap([stacks[far],stacks[1-far]])
   }
   const yaw=p.chest*p.energy
   if(turnArms&&p.handsFront)overlap([clothes,...hands])
   else if(turnArms&&Math.abs(yaw)>.27){
     const far=yaw>0?0:1
     overlap([hands[far],clothes,hands[1-far]])
   }
   // Mochi2D caches each mesh separately. Keep changes from the animator
   // (eyes, hair, native joints), and refresh only our posed subset every tick.
   if(inst.drawableVertexVersion)version.set(inst.drawableVertexVersion)
   poseVersion++
   for(const i of changed){
     buf[i].set(src[i])
     version[i]=poseVersion
   }
   for(const i of outfit){
     const u=src[i],out=buf[i]
     const badge=meshes.ids[i].includes('Neckwear')
     for(let j=0;j<u.length;j+=2){
       const y=(u[j+1]-frame.base)/h
       const hem=smooth((y-.22)/.29)
       const depth=badge?.018:.009*hem
       out[j]=u[j]+(center-u[j])*(.065+.16*hem)*Math.abs(yaw)+h*depth*yaw
     }
   }
   for(let k=0;k<2;k++){
     if(legs)leg(sides[k],k,p)
     if(arms&&!native.arms)arm(sides[k],k,p)
   }
   return view
 }}
}
