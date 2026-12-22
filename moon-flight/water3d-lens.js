import {focus,dist,visible} from './water3d-rules.js'
import {clamp} from './water3d-guns.js'
const {sin,cos,min,max,abs,atan2,hypot,PI}=Math
const probes=[[0,0],[-.225,.26],[.225,.26],[0,.49],[0,-.59],[-.129,.39],[.129,.39],[-.18,-.18],[.18,-.18]]

// The intake and the water surface both have to be in view. Choose the
// clear side of a bank once per draw, so a swaying branch cannot flip it.
function drawView(s,p,aspect){
 const w=p.fill.w,aim=atan2(w.x-p.x,w.y-p.y)
 const target={x:.55*p.x+.45*w.x,y:.55*p.y+.45*w.y,z:p.z+.75}
 const points=[{...p,z:p.z+1.62},{...p,z:p.z+1.12},{...p,z:p.z+.29},{...w,z:w.z+.12},
  {...target,z:p.z+.95},{...p,z:p.z+1.7},{...p,z:p.z+1.24},{...w,z:w.z+.08}]
 let best=null,price=Infinity
 for(const d of [3.05,2.46,1.97])for(const side of [-1.1,1.1,-1.5,1.5,-.69,.69,2.01,-2.01,2.43,-2.43]){
  const a=aim+side
  const q={x:target.x-sin(a)*d,y:target.y-cos(a)*d,z:p.z+1.98+.25*(3.05-d)}
  let cost=Math.abs(side+1.1)*.22+(3.05-d)*.86
  for(let i=0;i<points.length&&cost<price;i++){
   const hit=s.area.surface.cast(points[i],q,s.time)
   if(hit)cost+=i===1?52:i===2?4:12
  }
  if(cost<price){best={q,d,a};price=cost}
  if(!cost)return best
 }
 return best
}

// Trace the camera boom at the chest, the shoulders and the near plane.
// Retract at once, extend with damping. A second shoulder is preferable
// to putting the lens inside a lantern at the edge of the path.
// At the inside of a corner, a short forward boom puts the lens inside
// the hair. Test a fan around the actor before choosing a close angle.
function refuge(s,p,theta,aspect,prior){
 const surface=s.area.surface
 const chest={...p,z:p.z+1.24}
 let best=null,price=Infinity
 for(const yaw of [prior,0,.7,-.7,1.29,-1.29,1.94,-1.94,2.62,-2.62,PI]){
  if(yaw==null)continue
  const a=theta+yaw,x=sin(a),y=cos(a)
  for(const [back,dz] of [[2.78,.96],[2.41,1.83],[1.66,2.11],[1.68,.89]]){
   // Obstructions can only add cost. Reject inferior angles before casting.
   let cost=Math.abs(yaw)*.51+Math.abs(2.78-back)+Math.abs(dz-.96)*.45
   if(yaw===prior)cost-=.38
   if(cost>=price)continue
   const q={x:p.x-x*back,y:p.y-y*back,z:chest.z+dz}
   const near={x:q.x-x*.15,y:q.y-y*.15,z:q.z+.081}
   if(surface.cast(chest,q,s.time)||surface.cast(chest,near,s.time)||surface.cast({...p,z:p.z+1.7},q,s.time))continue
   if(surface.cast({...p,z:p.z+.38},q,s.time))cost+=.88
   if(cost>=price)continue
   for(const shift of [-.14,.14]){
    const offset={x:q.x+y*shift,y:q.y-x*shift,z:q.z}
    if(surface.cast(chest,offset,s.time))cost+=.55
   }
   if(cost>=price)continue
   const target={x:p.x+sin(theta)*.43,y:p.y+cos(theta)*.43}
   price=cost
   best={yaw,cam:{p:[q.x,q.y,q.z],yaw:atan2(target.x-q.x,target.y-q.y)*180/PI,
    pitch:atan2(p.z+.998-q.z,back+.17)*180/PI,roll:0,
    fov:(aspect<1?67:56)+max(0,2.21-back)*13,distance:hypot(back,dz)}}
  }
 }
 return best
}
// Frame the actual player from a clear point at the match location. Keep
// the result panel at the right, or below the portrait on narrow screens.
function podium(s,p,aspect){
 const portrait=aspect<=1
 const fov=portrait?68:49
 const half=Math.tan(fov*PI/360)
 let best,price=Infinity
 const facing=p.kit===0?-.12:-.74
 for(const turn of [facing,.12,-.74,.79,-1.1,1.18,-.33,.31,-1.63,1.7,2.32,-2.42,PI]){
  const a=p.yaw+turn,dx=sin(a),dy=cos(a)
  for(const [d,h] of [[3.02,1.42],[2.54,2.25],[1.91,1.61],[1.81,2.9]]){
   const q={x:p.x+dx*d,y:p.y+dy*d,z:p.z+h}
   let cost=Math.abs(turn-facing)*.33+Math.abs(3.02-d)*1.9+(h-1.42)*.57
   if(cost>=price)continue
   for(const [side,z] of [[0,1.7],[0,1.24],[0,1.58],[0,1.09],[-.24,1.44],[.24,1.44],[0,.43],[0,.12]]){
    if(s.area.surface.cast({x:p.x+dy*side,y:p.y-dx*side,z:p.z+z},q,s.time))cost+=z<.57?1.3:side?5:60
    if(cost>=price)break
   }
   for(const b of s.players.slice(1)){
    const x=b.x-p.x,y=b.y-p.y,depth=x*dx+y*dy
    if(depth>.12&&depth<d+.2&&Math.abs(x*dy-y*dx)<.67)cost+=19
   }
   if(cost>=price)continue
   price=cost
   const size=fov+max(0,2.92-d)*18
   const shift=portrait?0:Math.atan(min(1.81,aspect)*half*.44)
   const pitch=atan2((portrait?1.22:1)-h,d*cos(shift))-(portrait?Math.atan(.51*half):0)
   best={p:[q.x,q.y,q.z],yaw:(a+PI+shift)*180/PI,pitch:pitch*180/PI,
    roll:0,fov:size,distance:hypot(d,h-1.24)}
  }
 }
 return best
}
export function boom(){
 let lastEnd
 let length=0,sideways=0,prior=null,above=0,dip=null,safe=null
 return (f,aspect)=>{
  const s=f.state,p=s.players[0],a=f.angle-p.raise*.64,right=cos(a),front=sin(a)
  if(s.winner!=null){
   if(lastEnd?.s!==s||lastEnd.aspect!==aspect)lastEnd={s,aspect,cam:podium(s,p,aspect)}
   return lastEnd.cam
  }
  lastEnd=null
  const portrait=aspect<1,walk=s.roam
  if(p.fill&&p.raise>.6){
   if(dip?.fill!==p.fill)dip={fill:p.fill,...drawView(s,p,aspect)}
   const {q,d,a}=dip
   prior=null
   return {p:[q.x,q.y,q.z],yaw:a*180/PI,pitch:atan2(p.z+.75-q.z,d)*180/PI,
    roll:0,fov:(portrait?64:53)+max(0,2.8-d)*12-clamp(p.fill.elapsed)*2.8,distance:d}
  }
  dip=null
  const base={x:p.x,y:p.y,z:p.z+1.24}
  const offset=portrait?.46:walk?1.05:min(1.53,aspect*.96)+.41*p.raise
  const back=portrait?4.09:walk?3.27:3.49
  const height=walk?.94:1.12+.49*p.raise
  const angle=f.look||0
  const eye=(side,dz)=>({x:p.x-front*back+right*side,y:p.y-right*back-front*side,z:base.z+dz+angle})
  const clear=(q,goal=-1,left=0,up=0)=>{
   let t=1
   if(t-left-up<=goal)return t
   for(const [h,d] of probes){
    const v={x:h*right,y:-h*front}
    const hit=s.area.surface.cast({x:base.x+v.x,y:base.y+v.y,z:base.z+d},
      {x:q.x+v.x*.39,y:q.y+v.y*.39,z:q.z},s.time)
    if(hit){
     t=min(t,max(0,hit.t-.056))
     // Remaining rays can only shorten an already inferior boom.
     if(t-left-up<=goal)break
    }
   }
   return t
  }
  let choice=offset,dz=height,reach=clear(eye(offset,height)),best=reach
  if(best<.93){
   for(const [side,high] of [[-.53,height],[0,.48],[-offset,.75],[offset+.76,.84],[-1.55,1.27],[0,1.91]]){
    const left=.038*Math.abs(side-offset),up=.05*Math.abs(high-height)
    const limit=clear(eye(side,high),best,left,up),t=limit-left-up
    if(t>best){best=t;choice=side;dz=high;reach=limit}
   }
  }
  const cut=prior!==s||f.snap
  prior=s
  const move=1-Math.exp(-f.elapsed*9.2)
  sideways=cut?choice:sideways+move*(choice-sideways)
  above=cut?dz:above+move*(dz-above)
  // A smoothed position still needs its own sweep. On a cut, reuse the
  // winning candidate, which always has the complete nine-probe result.
  let q=eye(sideways,above),limit=sideways===choice&&above===dz?reach:clear(q)
  if(limit<.46&&best>.64){
   sideways=choice;above=dz;q=eye(choice,dz);limit=reach
  }
  const len=hypot(back,sideways,dz+angle)
  length=cut?limit:min(limit,length+move*(1-length))
  const scale=max(.04,length)
  if(scale*len<(safe&&!cut?2.12:1.57)){
   safe=refuge(s,p,a,aspect,cut?null:safe?.yaw)
   if(safe)return safe.cam
  }else safe=null
  const x=base.x+(q.x-base.x)*scale,y=base.y+(q.y-base.y)*scale,z=base.z+(q.z-base.z)*scale
  const forward=walk?1.47:min(6.8,max(1.45,dist(p,focus(s))*.76))
  const pitch=atan2(p.z+1.018-z,back*scale+forward*.28)-.023
  return {p:[x,y,z],yaw:(a-atan2(sideways*scale,back*scale+forward))*180/PI,
   pitch:pitch*180/PI,roll:0,fov:(portrait?62:walk?53:52)+clamp((2.78-scale*len)*15,0,30)+p.dash*17,
   distance:scale*len}
 }
}

// A bamboo pole right in front of the lens can hide an otherwise clear
// opponent. Shift the viewpoint only if the shooter has a clear body ray.
// No stage mesh is hidden or made transparent. All gameplay rays are intact.
const sightLines=[[-.25,0,0],[.25,0,0],[-.49,0,0],[.49,0,0],[-.76,0,0],[.76,0,0],[-1.02,0,0],[1.02,0,0],
 [0,.44,0],[0,-.3,0],[0,.82,0],[-.46,.55,0],[.46,.55,0],[0,.18,.21],[.36,.39,.26],[-.36,.39,.26],
 [-1,.55,0],[1,.55,0],[.16,.56,.2],[-.16,.56,.2],
 [0,.88,.25],[-.5,.77,.22],[.5,.77,.22],[0,.23,.35],[0,1.18,.1]]
export function follow(){
 const trail=boom()
 let shift=0,rise=0,push=0,prior
 const reset=q=>{shift=rise=push=0;prior=null;return q}
 return (f,aspect)=>{
  const q=trail(f,aspect),s=f.state,p=s.players[0]
  if(s.roam||s.winner!=null||p.fill||p.raise||!p.water||q.distance<2.3)return reset(q)
  const b=focus(s),[x,y,z]=q.p,d=dist(p,b)
  if(d<1.8)return reset(q)
  const vx=(b.x-p.x)/d,vy=(b.y-p.y)/d
  if(vx*sin(f.angle)+vy*cos(f.angle)<.91)return reset(q)
  const origin={x,y,z},cast=(a,b)=>s.area.surface.cast(a,b,s.time)
  // The near-plane sweep uses an offset; on a shortened, elevated boom
  // check the exact head ray as well before accepting a shot from the side.
  if(cast({x:p.x,y:p.y,z:p.z+1.7},origin)&&visible(s,p,b)){
   const other=refuge(s,p,f.angle,aspect,null)
   if(other)return reset(other.cam)
  }
  const chest={x:b.x,y:b.y,z:b.z+1.24}
  const near=cast(origin,chest)
  if(!near&&!shift&&!rise&&!push){prior=s;return q}
  const centre={x:p.x,y:p.y,z:p.z+1.24}
  if(!visible(s,p,b))return reset(q)
  const at=(u,h,k)=>({x:x+vy*u+(p.x-x)*k,y:y-vx*u+(p.y-y)*k,z:z+h+(centre.z-z)*k})
  const clear=v=>!cast(centre,v)&&!cast({...centre,z:p.z+1.7},v)&&
   !cast({...centre,z:p.z+.58},v)&&!cast(origin,v)
  const eye={x:b.x,y:b.y,z:b.z+1.61}
  let goal=0,high=0,close=0
  if(near){
   const right=(x-p.x)*vy-(y-p.y)*vx,sign=right>0?1:-1
   const limit=aspect<1?max(.52,1.01-abs(right)):1.06
   for(const [delta,h,k] of sightLines){
    const u=delta*sign
    if(abs(u)>limit||h<.4&&abs(right*(1-k)+u)<(aspect<1?.21:.42))continue
    const v=at(u,h,k)
    if(cast(v,chest)||cast(v,eye)||!clear(v))continue
    goal=u;high=h;close=k;break
   }
  }
  if(!goal&&!high&&!close&&!shift&&!rise&&!push){prior=s;return q}
  const blend=prior===s&&!f.snap?1-Math.exp(-f.elapsed*18):1
  shift+=blend*(goal-shift)
  rise+=blend*(high-rise)
  push+=blend*(close-push)
  if(abs(shift)+abs(rise)+abs(push)<.008&&!goal&&!high&&!close)return reset(q)
  prior=s
  const v=at(shift,rise,push)
  if(!clear(v))return reset(q)
  // Keep the original aim point on screen. Changing the view never steers
  // the avatar or touches the locked direction of an incoming red line.
  const yaw=q.yaw*PI/180,r=hypot(x-p.x,y-p.y)+min(5,.75*d)
  const X=sin(yaw)*r+x-v.x,Y=cos(yaw)*r+y-v.y
  return {...q,p:[v.x,v.y,v.z],yaw:atan2(X,Y)*180/PI,
   pitch:atan2(Math.tan(q.pitch*PI/180)*r+z-v.z,hypot(X,Y))*180/PI,
   fov:q.fov+push*37+(aspect<1?max(0,abs(shift)-.52)*14:0),distance:hypot(v.x-p.x,v.y-p.y,v.z-centre.z)}
 }
}
