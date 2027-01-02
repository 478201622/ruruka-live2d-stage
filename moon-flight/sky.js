// The map, effects, pilot and path share the Moon Bay framebuffer and depth buffer.
import {beginTransfer,warm} from './js/stream.js'
import {Harbor} from './js/scene.js'
import {filmPace} from './recorder.js'
import {priority,firstSheets,selectPages,reclaim} from './js/paging.js'
import {festival} from './festival.js'
import {sprayer,aimPoint,targets} from './sprayer.js'
import {townShows} from './revel/town.js'
import {scenery} from './scene-display.js'
import {teaGround} from './teahouse.js'
import {friendMarks} from './revel/friend-marks.js'
import {photoDisplay} from './fugetsu/wall-view.js'
import {openWorld,newWorld} from './moonworld.js'
import {City,Pilot,locationTitle,NX,where} from './js/world.js'
import {Life} from './js/life.js'
import {airborne} from './gestures.js'
import {rodClock,castPose,castLens,beamLimit} from './arcana.js'
import {castLights} from './arcana-fx.js'
import {paperRide,ridePose} from './paper-ride.js'
import {paperPlane} from './paper-plane.js'
import {moonSeat} from './motion/moon-seat.js'
import {carryFish,fishBag} from './fish-bag.js'
import {carryObject,selection,snackClock} from './trinkets/poses.js'
import {accessoryDraw} from './trinkets/draw.js'
import {attachments} from './trinkets/attach.js'
import {trailView} from './toys/chime-view.js'
import {createSeating} from './toys/seating.js'
import {catchPose} from './motion/catch.js'
import {lanternGaze} from './toys/lantern-gaze.js'
import {lensGaze} from './motion/lens-gaze.js'
import {heldPose,seatedPlane,manner} from './motion/held-pose.js'
import {SkyDraw} from './toys/sky-draw.js'
import {weatherFx} from './atmosphere/fx.js'
import {seasonFx} from './atmosphere/season-fx.js'
import {wardrobe} from './wardrobe.js'
import {stance,visitorPose,braceParasol,expression} from './stance.js'
import {flightPose} from './flight.js'
import {skyFishRenderer} from './fishing/sky-mesh.js'
import {readPilot,bodyMatrix} from './pilot.js'
import {ornaments} from './ornaments.js'
import {pathLights} from './lights.js'
import {coords,blend,add,sub,angle,dist,flat,tilt,clamp,rad,wrap,mix,smooth,position} from './sim.js'
export const project=(s,p)=>{
 if(!s)return null
 const m=s.VP,[x,y,z]=p,d=m[3]*x+m[7]*y+m[11]*z+m[15]
 if(d<.1)return null
 return {x:(1+(m[0]*x+m[4]*y+m[8]*z+m[12])/d)*innerWidth*.5,
         y:(1-(m[1]*x+m[5]*y+m[9]*z+m[13])/d)*innerHeight*.5,d}
}
export function touchesPilot(view,hero,x,y){
 if(!hero)return false
 const [a,b,c]=hero.p,center=project(view,hero.p),crown=project(view,[a,b,c+.72])
 if(!center||!crown||center.d<1)return false
 const h=Math.max(22,Math.abs(center.y-crown.y))
 const near=(q,rx,ry)=>((x-q.x)/rx)**2+((y-q.y)/ry)**2<=1
 return near(crown,h*.47,h*.48)||near(center,h*.66,h*.98)
}
export const hot=(s,p,r=0)=>{
 const q=project(s,p)
 return q&&q.x>=r&&q.x<=innerWidth-r&&q.y>=r&&q.y<=innerHeight-r?q:null
}
export function camera(city,f){
 const {hero:h,heading:y,look,overview,travel,flight,route:r}=f,w=innerWidth,u=innerHeight,ratio=w/u
 const short=u<590,phone=ratio<.8,side=clamp((ratio-.45)*1.36,.3,1.7)
 const pitch=clamp(look,-34,42)
 const shoulder=(travel?1.35:1.5)*side
 let len=phone?5.8:travel?4.35:4.85
 let height=(travel?1.1:1.53)-Math.sin(pitch*rad)*len*.8
 let eye=coords(h.p,y,-len,shoulder,height)
 let target=coords(h.p,y,9.7,.55,9.7*Math.tan(pitch*rad))
 // Raise the sightline on descents near water. The hull test keeps the
 // chase camera inside the alley when crossing through a narrow arch.
 eye[2]=Math.max(1.07,eye[2])
 if(overview){
   const pivot=blend(h.p,r.after.p,.37),back=phone?12:8
   eye=coords(pivot,y,-back,phone?1:9.5,Math.max(phone?25:17,Math.abs(r.after.p[2]-h.p[2])+12))
   target=add(pivot,[0,0,-1.5])
 }else if(f.orbit){
   eye=coords(h.p,y+f.orbit,-4.45,.1,1.02)
   target=add(h.p,[0,0,.15])
 }
 if(travel&&!overview&&!phone&&!f.orbit){
   const slip=(h.flight||0)*Math.min(.74,ratio*.45)
   eye=coords(eye,y,-.41*slip,slip,0)
 }
 const start=add(h.p,[0,0,.18])
 const steps=Math.ceil(dist(start,eye)/.12)
 if(!overview){
   for(let j=1;j<steps;j++){
     const p=blend(start,eye,j/steps)
     if(!city.airFree(...p)){
       const l=clamp((j-2)/steps,.09,1)
       eye=blend(start,eye,l);break
     }
   }
 }
 const span=dist(eye,h.p)
 let yaw=angle(eye,target),pitchCam=tilt(eye,target)
 const fov=overview?(phone?65:54):(phone?66:short?61:travel?56:53)+(f.speed||0)*4.5+clamp(4.5-span,0,3)*6
 if(!overview&&!f.orbit){
   // Keep the player on the left and every projected landing within the sky.
   const v=tilt(eye,h.p),a=tilt(eye,r.after.p),b=angle(eye,h.p)
   pitchCam=clamp(pitchCam,v-(phone?1:4),v+(travel?5.55:phone?.26:2.3))
   if(!travel) pitchCam=Math.max(pitchCam,Math.min(a+(phone?6:4),v+(phone?.26:2.3)))
   if(!travel) pitchCam=Math.min(pitchCam,a+(phone?10:11))
   const bounds=clamp(ratio*19,7,32)
   yaw=b+clamp(wrap(yaw-b),-bounds,bounds)
 }
 return {p:eye,yaw,pitch:pitchCam,fov,roll:overview?0:-h.bank*4}
}
export async function loadSky(canvas,progress,sound,{preview=false}={}){
 const city=new City(),a=new Harbor(canvas),g=a.g,reading=preview?{data:newWorld()}:openWorld()
 a.ferry=city.ferry
 const parts=firstSheets([0,-27,5])
 const meter=beginTransfer(a,parts,(n,t)=>progress(Math.min(.92,n/t*.92)))
 const setup=a.setup()
 warm(['world/life.bin','world/chorus.bin','world/drift.bin','world/tide.bin'])
 const life=setup.then(async()=>{
   city.hull=a.tide.hull
   const beings=new Life(a)
   await beings.setup();a.life=beings;city.tideLamps=beings.current
   // During the fox-lantern walk, only the observed set of passers-by
   // belongs on the street. Leave the instance buffers and city intact.
   const drawLife=beings.draw.bind(beings)
   beings.draw=(s,t,host)=>{if(frame?.loop?.mode!=='alley')drawLife(s,t,host)}
 })
 const [data]=await Promise.all([readPilot(document.body.dataset.pilot),life,city.ground(),city.air(),...parts.map(([k])=>a.page(k))])
 meter.stop();progress(.96)
 const world=await reading,town=sound&&townShows(a,city,sound)
 const wall=photoDisplay(g,world)
 const tea=teaGround(city,{where,NX},world,town?.paths)
 const seating=createSeating(town?.paths||city,g,town?{where,NX}:null)
 const skyDraw=new SkyDraw()
 const decor=scenery(g,world,city,town?.paths)
 await decor.sync()
 const {forms}=await import('./fair/forms.js')
 const closet=wardrobe(g,data,forms,a.small,preview)
 const water=town&&sprayer(g,city,sound,town)
 let ride=null,drawPlane=null,drawMoon=null,cast=null,delta=0,bag=null,drawBag=null
 const trinkets=attachments(),chew=snackClock()
 let prizes=selection(),drawPrize=null,fan=null,held=null
 function setPrizes(raw){
   prizes=selection(raw)
   chew.sync(prizes.food)
   if(prizes.head||prizes.hand||prizes.food||prizes.aura)drawPrize??=accessoryDraw(g)
 }
 function biteSnack(next){
   drawPrize??=accessoryDraw(g)
   return chew.start(next)
 }
 const rod=rodClock()
 const obj=ornaments(g),effects=pathLights(g),street=festival(g,city)
 const weather=weatherFx(g,city,a.tide.cover,a),gaze=lanternGaze(city)
 const season=seasonFx(g,city,a)
 let trail=null,drawTrail
 function setTrail(next){
   trail=next||null
   if(trail)drawTrail??=trailView(g,effects)
 }
 a.exposure=-.24;a.bloom=.9
 let renderShoal=null
 let view=null,frame=null,quality='fine',lastLoad=-10,busy=false,filled=false
 let clip=null,pace=null,fastClip=false
 const maxDim=Math.min(g.getParameter(g.MAX_RENDERBUFFER_SIZE),g.getParameter(g.MAX_TEXTURE_SIZE))
 const viewport=g.getParameter(g.MAX_VIEWPORT_DIMS)
 function checkSize(w,h,allocated=false){
   if(w>Math.min(maxDim,viewport[0])||h>Math.min(maxDim,viewport[1])||
     allocated&&(g.drawingBufferWidth!==w||g.drawingBufferHeight!==h||g.isContextLost())){
     throw Error('设备无法输出这档尺寸，请在「画质」里降低分辨率。')
   }
 }
 function videoFrame(now){return !pace||pace.begin(now)}
 function videoSize(size,fps){
   if(size)checkSize(...size)
   pace?.clear()
   pace=size&&fps?filmPace(g,fps):null
   fastClip=!!size&&fps>30
   a.filming=!!size
   clip=size
   resize()
   if(size)checkSize(...size,true)
   a.prior=null;a.acc=0
 }
 function resize(mode=quality){
   quality=mode
   const low=mode==='light'
   const w=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight
   const ratio=Math.min(devicePixelRatio||1,Math.sqrt((low?995328:a.small?1382400:3328000)/(w*h)),low?.8:1.45)
   a.displayAspect=clip?clip[0]/clip[1]:w/h
   // Use temporal antialiasing instead of 4x multisampling during capture.
   a.quality=fastClip?.595:low?.66:clip?.735:.92
   a.size(clip?.[0]??Math.round(w*ratio),clip?.[1]??Math.round(h*ratio),clip?.235:low?.38:.55)
 }
 resize(a.small?'light':'fine')
 addEventListener('resize',()=>resize())
 async function stream(cam,t){
   if(busy||(!a.small&&filled)||t-lastLoad<.25)return
   busy=true;lastLoad=t
   try{
     const order=priority(cam.p,[0,0],cam.yaw,a.pages)
     const wanted=selectPages(order,a.small)
     reclaim(a,order,wanted)
     const tasks=wanted.filter(([k])=>!a.pages.has(k))
     if(!tasks.length&&!a.small)filled=true
     await Promise.all(tasks.slice(0,2).map(([k])=>a.page(k)))
   }catch(error){
     // A slow frame (e.g. an accumulated portrait) may time out a
     // speculative tile. Reconsider current camera priorities on retry.
     // The initial map, asset validation and decoder errors stay fatal.
     if(error?.name!=='AbortError')throw error
     lastLoad=performance.now()*.001+1.5
   }finally{busy=false}
 }
 a.flightPass=(s,t)=>{
   if(!frame)return
   if(!s.mirror)view=s
   const {board,hero:h,route:r,found,travel,plan,elapsed,focus,overview}=frame
   g.drawBuffers(s.mirror?[g.COLOR_ATTACHMENT0]:[g.COLOR_ATTACHMENT0,g.NONE])
   g.enable(g.DEPTH_TEST);g.depthMask(true);g.depthFunc(g.LEQUAL);g.disable(g.BLEND);g.disable(g.CULL_FACE)
   const yaw=frame.cam.yaw
   if(frame.walk||frame.free&&frame.event){if(!frame.loop)street(s,frame,t)}
   else if(!frame.free&&(!frame.photo||frame.photo.route)){
     const stop=board.stops[frame.reached]
     obj.begin(s)
     if(stop&&!frame.trial)obj.draw('gate',stop.p,stop.yaw,1,0,[1.26,1.35,1.62])
     for(const bell of frame.trial?[]:board.bells){
       if(found.includes(bell.id))continue
       const bright=r.hits.includes(bell.id)
       const near=dist(s.eye,bell.p)
       if(near<1.04)continue
       const isFocus=focus?.id===bell.id
       const fade=overview?1:1-.7*smooth((near-21)/23)
       const size=(isFocus?.91:bright?.58:.46*fade)
       const pos=add(bell.p,[0,0,.105*Math.sin(t*1.86+bell.id*3)])
       obj.draw('bell',pos,yaw+Math.sin(t*1.8+bell.id)*18,size,.09*Math.cos(t*1.7+bell.id),
         bright?[.9,1.17,1.7]:near>29?[.82,.74,.64]:[1,1,1])
     }
     for(const piece of plan){
       const m=piece.mechanism
       if(m){
         const after=travel&&m.d<elapsed
         const scale=after?clamp(1-(elapsed-m.d)/5,0,1):1
         if(scale>.025)obj.draw(m.id,m.p,piece.move.yaw,scale,m.id==='spring'?0:t*.32)
       }
     }
     if(!travel&&!frame.finished&&r.after.status!=='won'&&r.before.status==='plan'){
       const at=r.blocked||r.after.p
       if(dist(at,s.eye)>1.28)obj.draw(r.blocked?'danger':'target',at,yaw,r.blocked?1.5:.9,t*(r.blocked?0:.54),r.blocked?[2,.4,.4]:[.6,1.58,1.9])
     }
   }
   const cameraDist=dist(s.eye,h.p)
   if(!s.mirror)g.drawBuffers([g.COLOR_ATTACHMENT0,g.COLOR_ATTACHMENT1])
   decor.draw(s,frame,t)
   const body=!frame.watchTank&&!frame.walk?.audition&&!frame.photo?.landscape&&(cameraDist>.83||s.mirror||frame.walk||frame.photo)
   let spell=null
   if(body){
     const options={...h.cues,lensEye:frame.cam.p,time:h.poseTime??frame.photo?.poseTime??t,flight:h.flight,drive:h.drive,lean:h.lean,bank:h.bank,turn:h.turn,linear:true,cel:!s.mirror,sky:0,
       outline:overview&&!frame.photo?0:frame.walk||frame.photo?clamp(cameraDist*.00084,.00123,.0032):.00348,sun:[.74,-.29,.64],mouth:h.mouth||(!frame.photo&&(frame.walk||frame.free)&&sound?.talking)}
     const grip=frame.trial?h.grip:water?.active&&(frame.walk||frame.free)?'free':closet.grip
     if(frame.catch){options.recital=frame.catch.recital;options.hidden=frame.catch.hidden}
     else if(frame.seat){options.recital=frame.seat.recital;options.hidden=frame.seat.hidden}
     else if(held){options.recital=held.recital;options.hidden=held.hidden}
     else if(water?.rig)options.recital=water.rig.recital
     else if(ride)options.recital=ridePose(ride,grip,closet.accessory)
     else if(bag||fan){
       const prop=bag||fan
       options.recital=prop.recital
       options.hidden=prop.hidden
       if(prop.eating)options.mouth=false
     }else if(h.gait){
       options.recital=visitorPose(h,closet.id,grip,closet.accessory)
     }else if(grip==='staff'&&closet.accessory==='daily'){
       options.recital=braceParasol(airborne(options),{time:options.time,amount:h.flight})
     }else if(grip!=='staff'){
       const lift=smooth(((h.flight||0)-.04)/.55)
       const take=h.recital&&h.grip===grip?h.recital:null
       options.recital=take||stance(airborne({...options,carry:grip==='carry'}),grip,{time:options.time,daily:closet.id==='daily',parasol:closet.accessory==='daily'},lift)
     }else if(frame.free&&h.flight<.56){
       const key=flightPose(options)
       const blink=clamp(1.23-Math.abs((options.time+1.3)%4.15-2.12)*10.4,0,1)
       options.recital=expression({...key,twoHanded:true,blink},options.time,1-smooth((h.flight-.04)/.52))
     }
     const yaw=water?.rig?.yaw??cast?.yaw??h.yaw
     const model=ride?ride.model(yaw):bodyMatrix(h.p,yaw,h.size||1.07)
     const sitting=held&&frame.stance?.weights.hover_sit||0
     if(ride)(drawPlane??=paperPlane(g))(s,ride,seatedPlane(model,held&&frame.stance),sitting)
     else if(sitting)(drawMoon??=moonSeat(g))(s,model,sitting,closet.id==='shadow')
     if(cast){
       const base=options.recital?.joints?options.recital:airborne({...options,carry:grip==='carry'})
       options.recital=spell=castPose(base,cast,model)
     }
     gaze.apply(frame,options)
     const mood=frame.stance?.emotion||frame.stance?.face
     if(!held&&mood&&!frame.seat&&!frame.catch&&!cast&&!water?.active){
       options.recital=manner(options.recital||{...flightPose(options),twoHanded:true},mood)
     }
     if(frame.photo?.eyes){
       const key=options.recital||{...flightPose(options),twoHanded:true}
       options.recital=lensGaze(key,h.p,yaw,frame.cam.p,h.size||1.07)
     }
     closet.draw(s,model,options)
     if(drawPrize&&!frame.loop){
       const {pose}=options.recital||flightPose(options)
       trinkets.paint(s,drawPrize,model,pose,closet.id,prizes,fan)
     }
   }
   seating.draw(s,frame,body)
   town?.paint(s)
   wall.draw(s)
   frame.drawProp?.(g,s)
   water?.draw(s,body)
   if(body&&bag)drawBag(s,bag)
   if(!s.mirror)g.drawBuffers([g.COLOR_ATTACHMENT0,g.NONE])
   if(!s.mirror&&frame.shoal?.fish.length){
     renderShoal??=skyFishRenderer(g)
     renderShoal(s,frame.shoal)
   }
   if(frame.loop?.mode!=='alley'){
     weather.draw(s,quality==='light')
     season.draw(s,quality==='light')
   }
   if(trail&&frame.free&&!frame.photo?.landscape)drawTrail(s,h,trail,prizes.aura==='gold_bell_note')
   if(frame.propLights&&!s.mirror)effects.cast(s,frame.propLights)
   skyDraw.paint(s,effects)
   if(!frame.loop)decor.companion.diary?.paint(s,frame,effects)
   if(body&&trinkets.glowing)effects.cast(s,draw=>trinkets.glow(draw))
   if(spell)effects.cast(s,draw=>castLights(city,h,cast,spell,draw))
   if(!frame.walk&&(frame.free?frame.travel&&!frame.photo?.landscape:!frame.photo||frame.photo.route))effects(s,frame,t)
   g.bindVertexArray(null);g.depthMask(true);g.disable(g.BLEND);g.disable(g.CULL_FACE)
   if(!s.mirror)g.drawBuffers([g.COLOR_ATTACHMENT0,g.COLOR_ATTACHMENT1])
 }
 function expose(f,t){
   tea.apply(a,f)
   seating.prepare(f,closet.id)
   skyDraw.prepare(f,delta)
   f.friendMarks=friendMarks(world.data.purse?.food)
   f.wallDish=world.data.purse.parlor.dish
   f.wallSand=world.data.tea.branch==='delivered'?world.data.purse.outdoor.bottles:null
   if(f.adventure?.phase==='done'&&f.free)catchPose(f,closet.id,f.photo?.poseTime??t,city)
   if(town)decor.promenade(f,delta)
   if(!f.loop)decor.companion.diary?.advance(f,delta)
   f.teahouse=world.data.teahouse
   town?.prepare(f,quality==='light')
   const was=rod.active?.time
   cast=rod.prepare(f,closet,water?.active,delta)
   const step=f.photo?0:delta
   weather.prepare(f,step)
   season.prepare(f,step)
   chew.advance(step)
   delta=0
   if(cast&&!f.photo){
     const fire=cast.rain?2.01:2.266
     if(was<.34&&cast.time>=.34)sound.play('pin')
     if(was<1.24&&cast.time>=1.24)sound.play('bell',cast.rain?0:3)
     if(was<fire&&cast.time>=fire)sound.play(cast.rain?'pair':'launch')
   }
   ride=paperRide(f,closet.id,f.photo?.poseTime??t,city)
   water?.prepare(f,ride,closet.id==='daily')
   const savedBag=world.data.pond?.bag
   const showing=closet.showing(prizes.hand)&&!chew.bite
   const fish=showing||prizes.food||chew.bite?null:savedBag,busy=water?.active||ride||cast||f.seat||f.catch
   const gear=showing?{...prizes,food:null}:prizes
   if(f.stance?.preview)drawPrize??=accessoryDraw(g)
   held=f.loop||cast||water?.active?null:heldPose(f,closet,gear,chew.bite,ride)
   fan=f.loop?null:held?held.prop:drawPrize?carryObject(f,closet,gear,chew.bite,fish||busy,savedBag):null
   bag=f.loop||drawBag===false?null:carryFish(f,closet,fish,busy||held)
   gaze.prepare(f,step,busy||fan?.eating)
   if(drawPrize)trinkets.prepare(f,closet,prizes,fan,step,t)
   if(bag&&drawBag===null){
     try{drawBag=fishBag(g)}
     catch(error){drawBag=false;bag=null;console.warn('鱼袋渲染暂不可用',error)}
   }
   const photo=f.photo
   a.fStop=photo?.stop||0;a.focus=photo?.focus??5
   a.exposure=-.24+(photo?.ev||0);a.bloom=photo?.bloom??.9
   frame=f
 }
 // Accumulate a still before the screen is presented. Only the HDR scene
 // is drawn, so transient UI, guides and the pointer never enter a file.
 function still(f,t,width,height){
   const plate=document.createElement('canvas')
   checkSize(width,height)
   plate.width=width;plate.height=height
   const ctx=plate.getContext('2d',{alpha:false})
   if(!ctx)throw Error('内存不足，请在「画质」里降低照片分辨率。')
   try{
     expose(f,t)
     a.displayAspect=width/height
     a.acc=0;a.prior=null;a.capture=true;a.quality=1
     a.size(width,height,a.small?.42:.62)
     checkSize(width,height,true)
     // Close portraits spread each bright lantern over a much larger disk.
     // Spend extra samples only for saved photographs, never the live view.
     let samples=8
     if(a.fStop){
       const tan=Math.tan(f.cam.fov*Math.PI/360)
       const pupil=Math.min(.045,.009/(tan*a.fStop))
       const radius=pupil*height/(2*tan*Math.max(.16,a.focus))
       samples=Math.round(clamp(40+4.4*radius,40,112))
     }
     a.shotCount=a.ext?(a.small?(a.fStop?12:4):samples):1
     for(a.shotIndex=0;a.shotIndex<a.shotCount;a.shotIndex++)a.draw(f.cam,t)
     ctx.drawImage(canvas,0,0)
     if(g.isContextLost())throw Error('显存不足，请降低照片分辨率后重试')
   }finally{
     a.capture=false;a.shotIndex=0;a.shotCount=1
     resize();a.prior=null;a.acc=0
     a.draw(f.cam,t)
   }
   return plate
 }
 function spellTarget(uv,lock){
   if(!frame||frame.photo||!town||!view)return null
   const {hero:h,cam}=frame
   const p=lock||beamLimit(city,h.p,aimPoint(city,cam,h,uv,24,innerWidth/innerHeight,targets(town,h)))
   const screen=project(view,p)
   return screen&&{...screen,p,range:dist(p,h.p)}
 }
 let shotCam=null
 return {city,world,tea,town,wall,seating,skyDraw,water,rod,spellTarget,setPrizes,biteSnack,setTrail,setWeather(id){weather.select(id);gaze.select(id)},
   setSeason:season.select,get snacking(){return !!chew.bite},
   advance(dt){delta=dt},wardrobe:closet,decor,resize,still,videoSize,videoFrame,walker:()=>new Pilot(town?.paths||city),locationTitle,
   distanceAt:(x,y)=>a.distanceAt(x,y),
   get shotCam(){return shotCam},get view(){return view},get quality(){return quality},
   get loaded(){return filled||a.small},get count(){return a.pages.size},
   render(f,t){
     expose(f,t)
     shotCam=castLens(city,f,cast,rod.active)
     a.draw(shotCam,t)
     pace?.end()
     stream(shotCam,performance.now()*.001)
   }
 }
}
