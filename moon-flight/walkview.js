// The automatic walking camera may seek a clearer angle. Photography
// uses lensAt directly and always retains the chosen composition.
import {coords,angle,tilt,mix,clamp,smooth,flat,wrap,blend,dist,rad} from './sim.js'
const {sin,cos,min,max,abs,hypot,exp}=Math
export function lensAt(city,focus,yaw,elevation,range,fov,shift=0,roll=0,walking=false){
 const target=coords(focus,yaw,0,shift)
 const d=max(.25,range),a=elevation*rad
 const end=coords(target,yaw,-d*cos(a),0,d*sin(a))
 end[2]=max(end[2],.235)
 let stop=end
 const n=Math.ceil(dist(focus,end)/.092)
 // Test the full segment including the shoulder offset. Stay on the
 // near side of doors and pillars, even when zooming out in an alley.
 for(let i=1;i<=n;i++){
   const p=blend(focus,end,i/n)
   // A column may graze the padded focus while the sight line itself is
   // clear. Keep solid tests at the character, full lens clearance beyond.
   const blocked=walking&&i*d<.42*n ? city.solid(...p) : !city.airFree(...p)
   if(!blocked)continue
   stop=blend(focus,end,max(.025,(i-1.5)/n));break
 }
 const span=dist(focus,stop)
 // A retracted walking camera scales the shoulder offset by the
 // same factor as its distance. A fixed offset would yaw on contact.
 const from=walking?end:stop
 return {p:stop,yaw:angle(from,target),pitch:tilt(from,target),fov,roll,span}
}
// Predict the next part of the sight line in map space. On a bend the
// camera is following the route, not the bearing of the inside foot.
function predictView(w,focus,yaw,sample){
 const a=w.actor,auto=a.auto
 let p=focus,v=hypot(a.vel[0],a.vel[1]),i=auto?.i
 const dest=w.destination,offset=p[2]-w.height
 if(v<.03)return
 const dt=1/30
 for(let j=1;j<=14;j++){
   let heading=yaw,x,y
   if(auto){
     const r=auto.route
     while(i+1<r.length&&flat(p,r[i])<=.13)i++
     const end=r[i],gap=flat(p,end)
     if(gap<=.13)break
     const d=min(gap,v*dt)
     x=mix(p[0],end[0],d/gap);y=mix(p[1],end[1],d/gap)
     let aim=angle(p,end)
     if(i+1<r.length&&gap<1.55){
       aim+=wrap(angle(end,r[i+1])-aim)*.38*smooth((1.55-gap)/1.42)
     }
     if(dest?.arrivalYaw!=null)aim=dest.arrivalYaw+wrap(dest.yaw-dest.arrivalYaw)*smooth((5-w.left+v*dt*j)/4.44)
     heading=wrap(yaw+clamp(wrap(aim-yaw)*(1-exp(-7*dt)),-215*dt,215*dt))
   }else{
     x=p[0]+a.vel[0]*dt;y=p[1]+a.vel[1]*dt
   }
   const height=w.city.height(x,y)+offset
   p=[x,y,abs(height-p[2])<.62?mix(p[2],height,1-exp(-12*dt)):p[2]]
   yaw=heading
   if(sample(p,yaw,dt*j))break
 }
}
export function follow(w,target,yaw,range,fov,shift){
 const prev=w.viewAssist
 const dt=prev?max(0,w.time-prev.time):0
 const assist=range>=2.5&&!w.pan
 const continuous=assist&&prev&&dt<.2
 const desired=min(range,3.18),clearance=min(1.685,range*.82)
 const eye=(dy,up,p=target)=>lensAt(w.city,p,yaw+dy,w.pitch+up,range,fov,shift,0,true)
 let cam=eye(0,0),dy=0,up=0
 if(continuous){
   // Avoid a cut at the start of an automatic turn. If the requested
   // angle is already behind a post, keep the last clear side while
   // shortening the lens arm. Once clear, recover the intended viewing angle.
   const start=wrap(prev.yaw+prev.dy-yaw)
   dy=start-clamp(start,-252*dt,252*dt)
   up=max(0,prev.up-68*dt)
   if(dy||up)cam=eye(dy,up)
   // Start a small sidestep before the turn sweeps the ray across a
   // near corner. Keep its direction while the player clears the wall.
   if(dt>0&&w.amount>.25&&abs(dy)<8){
     const [vx,vy]=w.actor.vel
     const t=.075
     const ahead=[target[0]+t*vx,target[1]+t*vy,target[2]]
     const turn=clamp(wrap(yaw-prev.yaw)/dt,-215,215)*t
     if(eye(dy+turn,up,ahead).span<clearance){
       for(const step of [4,-4,8,-8,12,-12]){
         if(eye(step+turn,up,ahead).span<clearance+.03)continue
         const next=start+clamp(step-start,-232*dt,232*dt)
         const trial=eye(next,up)
         if(trial.span>=min(clearance,cam.span)){
           cam=trial;dy=next;break
         }
       }
     }
   }
   const keep=max(clearance,prev.span-6.2*dt)
   if(cam.span<keep){
     const candidates=[[start,prev.up],[start+252*dt,up],[start-252*dt,up],[dy,prev.up+74*dt]]
     for(const [side,rise] of candidates){
       if(rise+w.pitch>63||abs(side)>90)continue
       const trial=eye(side,rise)
       if(trial.span>cam.span+.04){
         cam=trial;dy=side;up=rise
         if(cam.span>=keep)break
       }
     }
   }
 }
 if(range>=2.5&&cam.span<clearance){
   for(const [side,rise] of [[4,0],[-4,0],[7,0],[-7,0],[0,12],[12,0],[-12,0],[0,28],[26,8],[-26,8],[0,45]]){
     if(w.pitch+rise>68)continue
     const trial=eye(side,rise)
     if(trial.span>cam.span+.05){
       cam=trial;dy=side;up=rise
       if(cam.span>=clearance)break
     }
   }
 }
 if(continuous){
   let reach=min(cam.span,prev.span+3.7*dt)
   // Do not lengthen the arm while still crossing the obstruction that
   // made us hold the view back. Probe the remaining pan as well as the
   // future travel, since the requested heading may already be clear.
   if(abs(dy)>1){
     for(let offset=dy;abs(offset)>.05;offset-=clamp(offset,-4,4)){
       const space=eye(offset,up).span
       reach=min(reach,max(clearance,space)+abs(offset-dy)*.012)
     }
     reach=min(reach,prev.span)
   }
   if(dt>0&&w.amount>.001){
     predictView(w,target,yaw,(p,heading,t)=>{
       const space=eye(wrap(heading-yaw),0,p).span
       reach=min(reach,max(clearance,space+3.45*t-.12))
       return reach<=clearance+3.45*t-.12
     })
   }
   reach=min(cam.span,max(reach,prev.span-6.2*dt))
   if(reach<cam.span){cam.p=blend(target,cam.p,reach/cam.span);cam.span=reach}
 }
 const auto=assist?1:0
 const compose=prev&&dt<.2?mix(prev.compose,auto,1-exp(-12*dt)):auto
 w.viewAssist={dy,up,time:w.time,span:cam.span,yaw,compose}
 if(cam.span<3.835){
   // A trailing heel is closer than the hips. Leave room below it as
   // the boom shortens without pitching the player's custom close-ups.
   cam.pitch-=8.1*compose*smooth((3.835-cam.span)/2.06)*smooth((37-w.pitch)/24)
   if(cam.span<desired)cam.fov=min(65+4*compose,2*Math.atan(Math.tan(fov*rad*.5)*desired/cam.span)/rad)
 }
 return cam
}
