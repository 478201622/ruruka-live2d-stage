// Street-side visibility and the glowing prop marker.
import {add,dist,flat,clamp} from '../sim.js'
import {project} from '../sky.js'
import {seatAt} from './program.js'
import {clearSight} from './visibility.js'
export {clearSight}

const z=[0,0,1]
export function glintPoint(s,time,calm=false){
 // The second umbrella stand is indoors. Put the light below the lintel.
 const base=s.rail?.85:s.id==='wagasa2'?2.13:s.stall?2.94:s.height+.29
 return add(s.p,z,base+(calm?0:.032*Math.sin(3.2*time+s.seed)))
}
export function canJoin(city,p,s,maxHeight=4){
 const h=Math.abs(p[2]-s.p[2])
 if(h>=maxHeight)return false
 // The viewing decks look over railings, often a long way above the water.
 if(s.large&&h<1.32&&flat(p,seatAt(s))<1.38)return true
 const eye=add(p,z,1.52)
 return clearSight(city,eye,add(s.p,z,1.21))||clearSight(city,eye,add(s.p,z,s.large?Math.max(s.aim||0,2.4):1.75))
}
export function stageTap(v,city,p,s,x,y,limit=Infinity,maxHeight){
 if(flat(v.eye,s.p)>20||p&&flat(p,s.p)>13)return false
 const top=project(v,add(s.p,z,1.91)),foot=project(v,s.p)
 if(!top||!foot)return false
 const h=Math.abs(foot.y-top.y),wide=Math.max(24,h*(s.id==='fan'?.52:.3))
 if(Math.abs(x-(foot.x+top.x)/2)>=wide||y<=top.y-10||y>=foot.y+8)return false
 if(!p)return true
 if(!canJoin(city,p,s,maxHeight))return false
 const height=clamp(1.91*(foot.y-y)/Math.max(h,1),.18,1.91)
 const point=add(s.p,z,height)
 return dist(v.eye,point)-.18<limit&&clearSight(city,v.eye,point)
}
export function glintHit(city,view,s,x,y,time,calm){
 const point=glintPoint(s,time,calm),q=project(view,point)
 if(!q||dist(view.eye,s.p)>=16||Math.hypot(x-q.x,y-q.y)>23)return false
 return clearSight(city,view.eye,point)
}

// Keep the last visible pose only. A photograph, a reflection or an earlier
// frame must never supply hit targets for the current walk. Sample lazily so
// none of the 640 light positions need copying when no one is touching them.
export function sharePose(frame,g,s,sample){
  if(!frame?.walk?.p||frame.watch||g.view.mirror||frame.photo)return
  if(flat(frame.walk.p,s.p)>13||flat(g.view.eye,s.p)>20)return
  const poses=frame.poses??=new Map()
  poses.set(s,sample)
}
export function hitPose(frame,view,city,x,y,limit=Infinity){
  if(!frame?.poses||!frame.walk||frame.watch)return
  let front=Infinity,found
  for(const [stage,sample] of frame.poses){
    if(!canJoin(city,frame.walk.p,stage,frame.maxHeight))continue
    sample((p,r)=>{
      const q=project(view,p)
      if(!q||q.d<.42)return
      const height=innerHeight/(2*view.invl[1]*q.d)
      const pixels=clamp(r*height+5,14,innerHeight*.24)
      const d=(q.x-x)**2+(q.y-y)**2
      if(d>=pixels*pixels)return
      const surface=q.d-Math.min(q.d*.75,Math.sqrt(Math.max(0,r*r-d/(height*height))))
      if(surface<front){front=surface;found=stage}
    })
  }
  if(!found)return
  // The beam goes through the touched pixel, not the middle of a nearby
  // sampling sphere. The lower half of a sail may be behind a handrail.
  const {R,U,F,eye,jitter=[0,0],invl}=view
  const dx=(2*x/innerWidth-1-jitter[0])*invl[0],dy=(1-2*y/innerHeight-jitter[1])*invl[1]
  // Projected depth is along the camera's forward axis. A marcher is
  // picked by distance along the ray through the touched pixel.
  if(front*Math.hypot(1,dx,dy)>=limit)return
  const hit=F.map((f,i)=>eye[i]+front*(f+dx*R[i]+dy*U[i]))
  if(clearSight(city,eye,hit))return found
}
