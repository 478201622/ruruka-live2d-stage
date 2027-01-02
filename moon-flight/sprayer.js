// The free-play prop borrows the arena's actual four meshes, finger rig,
// muzzle spacing, timing, gravity, splash renderer and sound bank. It has no
// players, rounds, resources or write access to the match profile.
import {add,sub,blend,clamp,dist,flat,smooth,mix,wrap,angle,tilt,rad,unit} from './sim.js'
import {rideBase} from './paper-ride.js'
import {onGround} from './grounds.js'
import {airborne,attachHands} from './gestures.js'
import {bodyMatrix,rigid,transform} from './pilot.js'
import {playTools} from './spray-tools.js'
import {meshes} from './water3d-mesh.js'
import {kits,barrel,jets,trajectory,nextHand,xyz} from './water3d-guns.js'
import {gunArm} from './water3d-grip.js'
import {gunArt} from './water3d-gun-art.js'
import {sprayEffects} from './water3d-jets.js'
import * as sounds from './water3d-sound.js'

const {sin,cos,tan,atan2,min,max,abs,ceil}=Math
const world=(m,x,y,z)=>[0,1,2].map(i=>m[12+i]+x*m[i]+y*m[i+4]+z*m[i+8])
const point=([x,y,z])=>({x,y,z})
const up=[0,0,1]
const blocked=(city,p)=>p[2]<=.046||city.solid(...p)
export function aimPoint(city,cam,hero,uv,range,aspect,audience=[],rack=null){
 const y=cam.yaw*rad,p=cam.pitch*rad,r=(cam.roll||0)*rad
 const f=tan(cam.fov*rad*.5),a=(uv[0]*2-1)*f*aspect,b=(1-uv[1]*2)*f
 const forward=[sin(y)*cos(p),cos(y)*cos(p),sin(p)]
 const right=[cos(y),-sin(y),0],top=[-sin(y)*sin(p),-cos(y)*sin(p),cos(p)]
 const dir=unit(add(add(forward,right,a*cos(r)-b*sin(r)),top,b*cos(r)+a*sin(r)))
 const start=dist(hero.p,cam.p)
 let end=start+range*.86
 const board=rack?.hit(cam.p,dir,end)
 if(board&&board.u>start)end=board.u
 // Resolve the depth under the reticle before correcting for the offset
 // between the camera and the hand. A closer wall still stops the stream.
 for(const t of audience){
   const q=sub(t.p,cam.p),d=q[0]*dir[0]+q[1]*dir[1]+q[2]*dir[2]
   if(d>start+.45&&d<end&&dist(add(cam.p,dir,d),t.p)<t.r)end=d
 }
 for(let i=start+.8;i<end;i+=.07){
   const q=add(cam.p,dir,i)
   if(blocked(city,q))return q
 }
 return add(cam.p,dir,end)
}

// Hold the grip in torso space, even in a bank. The auxiliary hand goes on
// the foregrip. Aim and launch from the visible nozzle, never the camera.
export function holdKit(h,base,id,target,raise,kick,hand,draw=0,platform=null,daily=false){
 const pose={...base.pose},kit=kits[id],scale=h.size||1.07
 const b=pose.Body={...pose.Body}
 // A long gun rests across the body. Its muzzle clears the hair from the
 // usual chase camera. Walking legs have already been fitted to this twist.
 const twist=id?mix(-.27,.046,raise):0
 if(!h.gait&&!platform){
   b.x=(b.x||0)+.046*raise-.075*kick+.28*draw
   b.y=(b.y||0)+twist
 }
 pose.Head={...pose.Head,x:(pose.Head?.x||0)+.073*draw,y:(pose.Head?.y||0)-twist*.7}
 const t=b.t||[0,0,0]
 const body=rigid([t[0],566*.00192+t[1],t[2]],b.x,b.y,b.z)
 const root=transform(platform||bodyMatrix(h.p,h.yaw,scale),body)
 const dual=id===0,guns={},hands={}
 for(const which of dual?[1,-1]:[1]){
   const press=which===hand?kick:0
   // Keep the support elbow outside the thicker everyday blouse.
   const side=dual?which*mix(.299,.224,raise):daily?mix(.049,.056,raise):mix(.103,.064,raise)
   const grip=world(root,-side,mix(dual?-.068:-.017,.079,raise)+.021*press-.028*draw,
     mix(.201+(daily&&!dual?.024:0),dual?.316:.262,raise)-.034*press)
   const yaw=(h.yaw+clamp(wrap(angle(grip,target)-h.yaw),-41,41)*raise)*rad+which*(dual?.42:.62)*(1-raise)
   let pitch=tilt(grip,target)*rad
   for(let i=0;i<3;i++){
     const len=max(.2,flat(grip,target)-kit.length*cos(pitch)+.084*sin(pitch))
     const drop=.5*kit.gravity*(min(kit.range,len)/kit.speed)**2
     pitch=atan2(target[2]-grip[2]-kit.length*sin(pitch)-.084*cos(pitch)+drop,len)
   }
   pitch=mix((dual?-.37:-.28)-.42*draw,clamp(pitch,-1.26,1.19),raise)+press*(id===3?.182:.109)
   guns[which]=barrel(id,point(grip),yaw,pitch,which,press)
 }
 for(const side of [-1,1]){
   const owns=dual||side===-1,gun=guns[owns?-side:1]
   hands[side]=gunArm(side,gun,owns,root,body,scale,owns?gun.press:0,true,daily)
 }
 const arms=attachHands(pose,hands,.54,base.blink,base.mouth)
 return {recital:{...base,...arms,twoHanded:false},guns}
}

function impact(city,p,from){
 if(p[2]<=.046)return {...point([p[0],p[1],.047]),material:'water',nx:0,ny:0,nz:1}
 const normal=[0,0,0]
 for(let i=0;i<3;i++){
   const d=p[i]-from[i]
   if(!d)continue
   const q=p.slice();q[i]=from[i]
   if(!city.solid(...q)){normal[i]=-Math.sign(d);break}
 }
 const n=normal.some(Boolean)?normal:unit(sub(from,p))
 return {...point(from),material:'stone',nx:n[0],ny:n[1],nz:n[2]}
}
// Sample at least twice in each 12.5 cm voxel, including steep downward shots.
export function advanceJet(city,p,dt,targets=[],gear=null,rack=null,encounter=null){
 const k=kits[p.kit],delta=min(k.speed*dt,p.range-p.travel)
 const steps=max(1,ceil(delta*(1+abs(p.rise)+.36)/.055))
 // The chase validates the entire ray from the nozzle, not the last
 // integration slice (often less than 4 cm at high frame rates).
 const origin=encounter&&!p.gallery?xyz(p.start):null
 let last=xyz(p)
 for(let i=1;i<=steps;i++){
   const q=xyz(trajectory(p,p.travel+delta*i/steps))
   if(gear?.shields.length){
     const hit=gear.block(point(last),point(q))
     if(hit)return hit
   }
   if(blocked(city,q))return impact(city,q,last)
   if(rack){
     const hit=rack.cross(last,q)
     if(hit)return hit
   }
   if(origin&&encounter(origin,q))return {...point(q),material:'bubble'}
   for(const t of targets)if(dist(q,t.p)<k.r+t.r)return {...point(q),material:'bubble',actor:t.actor}
   last=q
 }
 p.travel+=delta;p.age+=dt
 Object.assign(p,point(last))
 if(p.travel>=p.range-1e-6)return {...point(last),material:'mist'}
}
export function targets(town,hero){
 const items=[]
 function addTarget(actor,p,h,r){
   if(dist(hero.p,p)<25)items.push({actor,p:add(p,up,h),r})
 }
 for(const s of town.street.spots)if(!s.floor)addTarget(s,s.p,s.height*.53,clamp(s.height*.39,.36,.83))
 for(const m of town.street.parades.teams)for(const a of m.members)addTarget(m,a.p,1.18,.61)
 const s=town.reel.stage
 if(s&&!s.large)addTarget(s,s.p,s.aim||1.1,.81)
 return items
}
export function sprayer(g,city,sound,town){
 let batch,solid,glass,stream,foam,visible=false,scenery=false
 let active=false,held=false,tap=false,uv=[.5,.5],raise=0,ready=0,delay=0,kick=0,hand=1
 let useQueued=false,bearing=null,time=0,pending=0,aim=null,rig=null,shots=[],splashes=[],echo=null
 const actor={id:0,team:0,kit:0,shotCount:0}
 let encounter=null,guide=null,auto=false,rack=null,onSplash=null,stance=null,request=null
 const hitAt=new Map(),gear=playTools(city,town,play)
 function play(kind,item){
   if(!sound.enabled||!sound.context||document.hidden)return
   sounds.unlock(sound)
   sounds.sound(kind,0,item)
 }
 function release(cancel=true){
   held=false
   if(cancel){tap=useQueued=false;ready=0}
 }
 function equip(id){
   if(!Number.isInteger(id)||!kits[id])return
   actor.kit=id;actor.shotCount=0;delay=kick=raise=0
   active=true;bearing=null;release();sound.unlock()
   ready=0;uv=[.5,.5]
   play('tap',actor)
 }
 function stow(){
   stance=request=null
   release()
   active=false;raise=kick=0;bearing=echo=null;gear.reset()
 }
 function trigger(point){
   if(!active)return
   sound.unlock()
   held=tap=true
   auto=!point;uv=point||[.5,.5]
 }
 function burst(hit,kit){
   const {actor:s,...splash}=hit
   if(s&&time-(hitAt.get(s.id)??-1)>.46){
     hitAt.set(s.id,time)
     if(town.join(s))echo={s,until:time+1.05}
   }
   if(hit.material==='water')town.street.water(xyz(hit))
   splashes.push({...splash,kit,team:0,age:0})
   if(splashes.length>24)splashes.shift()
   play('splash',hit)
 }
 function move(dt,f){
   time+=dt
   delay=max(0,delay-dt);kick=max(0,kick-dt/.19)
   ready=max(0,ready-dt)
   const lifting=!!stance||!gear.scoop&&(held||tap||ready>0)
   raise=clamp(raise+(lifting?7:-3.1)*dt,0,1)
   for(const q of splashes)q.age+=dt
   splashes=splashes.filter(q=>q.age<(q.material==='stone'?4.7:.75))
   if(!shots.length)return
   const audience=targets(town,f.hero)
   const board=rack?.near(f.hero.p)?rack:null
   shots=shots.filter(p=>{
     const hit=advanceJet(city,p,dt,audience,gear,board,encounter)
     if(!hit)return true
     if(p.resolve)p.resolve(hit.rack||null)
     else if(hit.rack&&!p.gallery)onSplash?.(hit.rack)
     if(p.froth)gear.impact(hit)
     burst(hit,p.kit)
     return false
   })
 }
 function fire(gun,h){
   const streams=jets(actor,gun)
   if(request){
     // Only the centre jet spends a shot. The two outer nozzles of the
     // sprinkler still fly, collide with the wood and produce spray.
     for(const p of streams)p.gallery=true
     streams[streams.length>>1].resolve=request.resolve
     request=null
   }else gear.prime(streams)
   // A thin wall between the shoulder and the muzzle must stop this shot too.
   for(const p of streams){
     const end=xyz(p),start=add(h.p,up,.13)
     const n=ceil(dist(start,end)/.05)
     let last=start,stop=false
     for(let j=1;j<=n;j++){
       const q=blend(start,end,j/n)
       if(blocked(city,q)){burst(impact(city,q,last),p.kit);stop=true;break}
       last=q
     }
     if(!stop)shots.push(p)
     else p.resolve?.(null)
   }
   hand=gun.hand
   actor.shotCount++
   play('fire',{kit:actor.kit,hand})
   tap=false;kick=1;ready=.51;delay=kits[actor.kit].delay*(gear.quick?.56:1)
 }
 function prepare(f,ride=null,daily=false){
   const dt=f.photo?0:pending
   pending=0;visible=scenery=false;rig=null
   if(f.loop||!(f.free||f.walk)||f.walk?.audition){
     release()
     if(shots.length||splashes.length){shots=[];splashes=[]}
     return
   }
   if(!active&&!shots.length&&!splashes.length)return
   if(!batch){
     batch=meshes(g);solid=batch();glass=batch();stream=batch();foam=batch()
   }
   if(active){
     gear.tick(dt,f)
     if(useQueued&&!f.photo)gear.use()
     useQueued=false
   }
   if(dt)move(dt,f)
   solid.clear();glass.clear();stream.clear();foam.clear()
   const h=f.hero
   if(active&&!f.photo?.landscape&&!h.gait?.action?.weight&&(h.gait||!h.recital)){
     const k=actor.kit,draw=gear.dip
     const facing=f.photo?.bodyYaw||f.photo?.facing
     if(!f.photo||!aim)aim=request?.target||stance||((held||tap)&&guide?.(auto?null:uv))||aimPoint(city,f.cam,h,uv,kits[k].range,innerWidth/innerHeight,raise?targets(town,h):[],rack?.near(h.p)?rack:null)
     const level=facing?0:smooth(raise)
     const desired=level?angle(h.p,aim):h.yaw
     if(bearing==null)bearing=h.yaw
     const delta=wrap(desired-bearing)
     if(!f.photo)bearing=wrap(bearing+clamp(delta,-dt*550,dt*550))
     const yaw=facing?h.yaw:bearing
     const recoil=facing?0:kick*kick
     const posture={lean:.046*level-.075*recoil+.39*draw,twist:k?mix(-.27,.046,level):0,dip:.061*draw}
     const base=ride?rideBase(ride,posture):h.gait?onGround(city,f.walk.p,yaw,{...h.gait,posture}).recital:
       airborne({...h.cues,time:h.poseTime,lean:h.lean,flight:h.flight,drive:h.drive,bank:h.bank,turn:h.turn})
     rig=holdKit({...h,yaw},base,k,aim,level,recoil,hand,draw,ride?.model(yaw),daily)
     rig.yaw=yaw
     if(dt&&(request||held||tap)&&delay<=0&&raise>.993&&abs(wrap(desired-yaw))<1)fire(rig.guns[nextHand(actor)],h)
     for(const gun of Object.values(rig.guns))gunArt(solid,glass,gun,k,.82+.14*sin(time*2.6))
     gear.draw(solid,glass,time,rig,actor)
     visible=true
   }else if(!f.photo){release();raise=0;bearing=null}
   if(shots.length||splashes.length){
     sprayEffects(stream,foam,shots,splashes,time)
     scenery=true
   }
 }
 function draw(s,body){
   if(visible&&body)solid.draw(s,time)
   if(scenery)stream.draw(s,time)
   if(visible&&body)glass.draw(s,time,true)
   if(scenery)foam.draw(s,time,true)
 }
 return {equip,stow,release,trigger,prepare,draw,gear,
   travelHit(callback,aimAt=null){encounter=callback;guide=aimAt},
   rangeBoard(plane,onHit){rack=plane;onSplash=onHit},
   rangeAim(target){stance=target;if(!target)request=null},
   rangeShot(target,resolve){
     if(!active||!stance||request||delay>0)return false
     request={target,resolve}
     return true
   },
   get cooling(){return delay},
   useTool(){if(active){sound.unlock();useQueued=true}},
   advance(dt){pending=dt},move(point){uv=point},
   get active(){return active},get held(){return held},get kit(){return actor.kit},
   get rig(){return rig},get position(){return uv},get response(){return echo?.until>time?echo.s:null},
   get shots(){return shots},get count(){return actor.shotCount},get splashes(){return splashes}}
}
