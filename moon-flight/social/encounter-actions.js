import {snackRoute,snackFriend} from '../town/snack-view.js'
import {sharedLens} from '../town/snack-counter.js'
import {angle,blend,tilt} from '../sim.js'
import {pos} from '../npc.js'

// Run the same commands used by V, the gesture tray, K and B. The rewards
// are settled on contact or a confirmed action, never when a button is pressed.
export function encounterActions(out,camera,back){
 const {env,tea,trip:w}=out
 return {
   rally:()=>env.tools.rally(),
   shine:p=>env.tools.fire(p),
   fly(){
     if(env.inAir())return true
     out.hideTray()
     back()
     return env.inAir()
   },
   wave(){
     if(env.inAir()||env.sky.seating.active||w.actor.aboard)return false
     out.command('gesture','wave')
     return true
   },
   async photo({npc,pose,id,aim}){
     if(env.inAir())env.enterWalk()
     let actor
     if(id==='hat'){
       const site=snackRoute(tea,npc)
       if(!site)return false
       await tea.run(site.key)
       actor=snackFriend(tea,npc)
       if(!actor)return false
     }
     tea.dismiss();w.stop(true);out.show()
     const old=out.frame
     if(actor)out.frame={...old,cam:sharedLens(w,actor),walk:{...old.walk,companionPortrait:pos(actor)}}
     else{
       // Keep the shoulder view clear of the railing. Pan from the road
       // to the petal rather than letting another resident take its place.
       const mid=blend([w.p[0],w.p[1],w.p[2]+.94],aim,.47),eye=old.cam.p
       const cam={...old.cam,yaw:angle(eye,mid),pitch:tilt(eye,mid),fov:39}
       out.frame={...old,cam,walk:{...old.walk,encounter:{id,aim,where:'風月間北门'}}}
     }
     try{env.shoot()}
     finally{out.frame=old}
     if(!camera.view)return false
     camera.view.pose=pose
     if(actor)camera.view.facing=true
     camera.update()
     return true
   }
 }
}
