import {TeaTable} from './social/tea-table.js'
import {shader} from './pilot.js'
import {actors,castAsset} from './scene-assets.js'
import {builtin,expression,hitsNPC,pos} from './npc.js'
import {activity,passage,travelTypes} from './passage.js'
import {attitude,gait} from './routines.js'
import {walkPose} from './stride.js'
import {residentsAt} from './residents.js'
import {guestDisplay} from './guest-display.js'
import {streetDisplay,streetMarks} from './scene/town-npcs.js'
import {CompanionWalk} from './social/companion-walk.js'
import {pairPortrait,bySeat} from './social/companion-photo.js'
import {companionPose,companionArt} from './social/companion-pose.js'
import {TeaAttractor} from './fugetsu/attractor.js'
import {visitorCue} from './fugetsu/attractor-poses.js'
import {createAdventureCast,adventurePose} from './motion/climb-guests.js'
import {clamp,dist,flat,rad} from './sim.js'

const vert=`
uniform mat4 vp;
uniform vec3 foot;
uniform vec2 rightVec;
uniform vec4 crop;
uniform float height;
out vec2 uv;
out vec2 local;
void main(){
 vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);
 local=q;
 uv=mix(crop.xy,crop.zw,vec2(q.x,1.-q.y));
 gl_Position=vp*vec4(foot+vec3((q.x-.5)*rightVec,q.y*height),1.);
}`
const frag=`
uniform sampler2D artwork;
in vec2 uv;
in vec2 local;
uniform vec3 veil,lightTint;
layout(location=0) out vec4 color;
layout(location=1) out vec4 material;
void main(){
 vec4 c=texture(artwork,uv);
 if(c.a<.09)discard;
 vec3 rgb=pow(max(c.rgb,vec3(0.)),vec3(2.2))*.96;
 if(veil.x<.9999){
   vec2 pos=vec2(local.x,(local.y*veil.y-veil.z));
   // Retain a complete silhouette while the light scatters.
   vec2 tile=floor(pos*vec2(139.,175.));
   float dust=fract(sin(dot(tile,vec2(17.31,45.17)))*7382.87);
   float k=1.-veil.x;
   float wave=.5+.5*sin(pos.y*17.+pos.x*5.+k*12.);
   float scatter=smoothstep(.06,.86,k);
   float glints=smoothstep(.92,.995,dust);
   float coverage=mix(1.,smoothstep(k-.52,k+.19,dust),scatter);
   c.a*=mix(.26+.74*coverage,1.,1.-scatter)*smoothstep(.0,.81,veil.x);
   if(c.a<.042)discard;
   float glow=k*(.32+.33*wave+1.42*glints);
   rgb=mix(rgb,lightTint,scatter*.67)+lightTint*glow;
 }
 color=vec4(rgb,c.a);
 material=vec4(0.,1.,0.,c.a);
}`
// Trim transparent margins for a predictable foot anchor. Measure once at rest.
function bounds(src){
 const c=document.createElement('canvas');c.width=c.height=192
 const ctx=c.getContext('2d')
 ctx.drawImage(src,0,0,192,192)
 const bytes=ctx.getImageData(0,0,192,192).data
 let l=192,t=192,r=0,b=0
 for(let y=0;y<192;y++)for(let x=0;x<192;x++)if(bytes[(x+y*192)*4+3]>24){
   l=Math.min(l,x);r=Math.max(r,x+1);t=Math.min(t,y);b=Math.max(b,y+1)
 }
 if(b<=t)throw Error('没有可见画面，请检查素材和纹理')
 return [Math.max(0,l-9),Math.max(0,t-7),Math.min(192,r+9),Math.min(192,b+1)].map(x=>x/192)
}
function paintPortrait(canvas,src,crop){
 const ctx=canvas.getContext('2d'),[l,t,r,b]=crop
 const side=Math.min(1,(b-t)*.315)
 const x=clamp((l+r-side)/2,0,1-side),y=clamp(t+.014,0,1-side)
 ctx.clearRect(0,0,canvas.width,canvas.height)
 ctx.drawImage(src,x*src.width,y*src.height,side*src.width,side*src.height,0,0,canvas.width,canvas.height)
}
// A passing billboard can otherwise fill the whole frame on a tight corner.
// Only cull bystanders between the live lens and the pair. Use the same
// camera for the reflection and main pass. Free photography is unchanged.
export function blocksPair(i,f,partner){
 if(i.partySeat||!partner||!f.walk||i.role==='prop'||i.adventure||i.rareGuest||i.companion)return false
 const at=pos(i)
 if(f.photo)return !!(f.walk.duet?.companion&&flat(f.walk.p,at)<3&&Math.abs(at[2]-f.walk.p[2])<1.5)
 const eye=f.cam.p
 if(flat(eye,at)<1.13&&eye[2]>i.z-.24&&eye[2]<i.z+i.size+.58)return true
 for(const target of [f.walk.p,pos(partner)]){
   const dx=target[0]-eye[0],dy=target[1]-eye[1],r=dx*dx+dy*dy
   if(r<.1)continue
   const t=((i.x-eye[0])*dx+(i.y-eye[1])*dy)/r
   if(t<0||t>.86)continue
   const h=eye[2]+(target[2]+1-eye[2])*t
   if(h<i.z-.36||h>i.z+i.size+.23)continue
   if(Math.hypot(eye[0]+dx*t-i.x,eye[1]+dy*t-i.y)<.24+i.size*.27)return true
 }
 return false
}

export function scenery(g,world,city,paths=city){
 const load=actors(),cache=new Map(),{p,u}=shader(g,vert,frag)
 async function localRig(key,signal){
   const {visitor}=await import('./visitor.js')
   signal.throwIfAborted()
   return visitor(g,city,key,signal)
 }
 const stay=guestDisplay(city,world,localRig)
 const street=streetDisplay(paths,world,localRig)
 const table=new TeaTable(paths,world)
 let onStreet=false,marks,lastMemory
 function promenade(f,dt){
   if(lastMemory!==world.data.street){lastMemory=world.data.street;marks=streetMarks(lastMemory)}
   f.streetMarks=marks
   // Freeze the exact pose and roster for the viewfinder, stills and videos.
   if(f.loop&&!f.party){f.travellers=[];return}
   if(f.photo){
     f.travellers=onStreet?street.frame(f).filter(i=>!blocksPair(i,f,companion.actor)):[]
     return
   }
   const open=!draft&&!f.walk?.audition&&!f.climb&&!f.adventure?.site&&(f.walk||f.free)
   if(!open){if(onStreet)street.clear(true);onStreet=false;f.travellers=[];return}
   onStreet=true
   const p=f.walk?.p||f.hero.p
   if(f.free&&!f.walk)companion.aerial(p,f.hero.yaw,dt,city)
   street.locate(p,cue?.street,f.cam.yaw,f.party?.bodies)
   if(dt>0&&!f.loop)street.step(dt,p)
   f.travellers=street.frame(f).filter(i=>f.loop?i.partySeat:!blocksPair(i,f,companion.actor))
   if(f.walk)f.walk.figures=[...(f.walk.figures||[]).filter(i=>!i.street),...f.travellers]
 }
 let draft=null,warn='',cue=null,remarkCue=null,roster=[]
 function release(key){
   const item=cache.get(key)
   if(item){item.actor.dispose();g.deleteTexture(item.texture);cache.delete(key)}
 }
 function upload(m,sheet=m.actor.canvas){
   g.bindTexture(g.TEXTURE_2D,m.texture)
   g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,sheet)
 }
 async function prepare(i){
   const cur=cache.get(i.id)
   if(cur&&cur.asset===i.asset&&!cur.failed)return
   const actor=await load(i.model?await castAsset(i.model):i.asset)
   try{
     actor.draw?.(0)
     // Keep the visible rest height, foot point and portrait framing independent
     // of the transparent margin needed for raised arms, sleeves and tails.
     const rest=actor.draw?bounds(actor.canvas):[0,0,1,1]
     const [l,t,r,b]=rest,extra=Math.min(l,1-r,.21)
     const rig=actor.bind?.(rest)
     const pad=rig?.legs?(1-b)/(b-t):0
     const crop=[l-extra,0,r+extra,pad?1:b]
     const heightScale=b/(b-t)
     const ratio=actor.canvas.width/actor.canvas.height*(crop[2]-crop[0])/(b-t)
     const entry={asset:i.asset,actor,crop,rest,ratio,heightScale,rig,pad,texture:g.createTexture(),last:null}
     g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,entry.texture)
     for(const k of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,k,g.CLAMP_TO_EDGE)
     for(const k of [g.TEXTURE_MIN_FILTER,g.TEXTURE_MAG_FILTER])g.texParameteri(g.TEXTURE_2D,k,g.LINEAR)
     upload(entry);g.bindTexture(g.TEXTURE_2D,null)
     release(i.id);cache.set(i.id,entry)
   }catch(e){actor.dispose();throw e}
 }
 const cast=key=>builtin(key,city)
 const arrivals=new Map()
 let solo=null
 function welcomeSolo(actor){
   solo=actor
   return welcome(actor)
 }
 function releaseSolo(actor){
   if(solo!==actor)return
   solo=null
   release(actor.id)
 }
 let walkers=[],locals=[],lastPlace=null,lastGuest=null,preview=null
 function stopPreview(){
   preview?.dispose?.()
   preview=null
 }
 async function showVisitor(key,at,stride,route,reset){
   if(!draft?.model)return
   if(preview?.actor.body3D!==key){
     const source=draft
     const {visitor}=await import('./visitor.js')
     const next=await visitor(g,city,key)
     if(source!==draft){next.dispose();return}
     stopPreview()
     preview=next
   }
   preview.start(at,stride,route,reset)
   return preview.actor
 }
 const companion=new CompanionWalk()
 companion.compose=f=>{
   if(f.base?.adventure?.site||f.base?.climb||companion.waiting||f.base?.party&&!companion.request)return
   return attractor.request?attractor.compose(f):pairPortrait(companion,f)
 }
 function company(walking=true){
   const rest=[...roster,...locals.map(m=>m.actor)]
   if(walking&&attractor.actor)rest.push(attractor.actor)
   if(companion.actor&&!companion.actor.body3D){
     const group=rest.filter(i=>!companion.matches(i))
     if(walking&&!companion.waiting)group.push(companion.actor)
     return walking?table.visitors(group):group
   }
   return walking?table.visitors(rest):rest
 }
 function follow(w,i){
   const old=companion.actor
   if(i?.body3D&&i!==stay.actor&&street.actor(i.body3D)!==i)return false
   if(i&&!companion.join(w,i,roster.find(a=>a.role==='keeper')?.model))return false
   if(!i)companion.leave()
   street.pin(companion.actor,i&&i===stay.actor?stay.take():null)
   locate(w,true)
   if(old&&!old.body3D&&!company().some(a=>a.id===old.id))release(old.id)
   return true
 }
 const ready=i=>!!cache.get(i.id)&&!cache.get(i.id).failed
 const adventure=createAdventureCast({load:prepare,ready,release})
 function welcome(i){
   if(ready(i))return Promise.resolve(true)
   if(!arrivals.has(i.id)){
     const loading=prepare(i).then(()=>true,()=>{
       warn='旅伴未能到场，请在八景旅伴中重试'
       return false
     }).finally(()=>{
       arrivals.delete(i.id)
       if(solo?.id!==i.id&&!company().some(a=>a.id===i.id)&&draft?.id!==i.id)release(i.id)
     })
     arrivals.set(i.id,loading)
   }
   return arrivals.get(i.id)
 }
 const attractor=new TeaAttractor(world,{ready,welcome,release,company:()=>[
   ...roster,...(companion.actor?[companion.actor]:[]),...(stay.actor?[stay.actor]:[])
 ]})
 // The player sees only one incarnation of each resident. The two meeting
 // points for a travelling resident are farther apart than the loading rings.
 function locate(w,reset=false){
   if(draft)return
   if(world.data.tea.party||table.current)table.locate(w,companion.actor,()=>[...roster,...locals.map(q=>q.actor),...(companion.actor?[companion.actor]:[])],welcome,release)
   if(table.current?.bodies.length)stay.clear()
   else stay.locate(w,reset,companion.actor?.body3D)
   if(companion.actor)companion.locate(w,[...company(),...street.actors].filter(a=>!a.companion))
   // Entering the room can replace a nearby patrol without a two-metre step.
   if(!reset&&lastPlace&&lastGuest===attractor.actor&&flat(lastPlace,w.p)<2)return
   lastGuest=attractor.actor
   lastPlace=w.p.slice()
   const host=roster.find(i=>i.role==='keeper'),keeper=host.model
   if(keeper&&flat(w.p,pos(host))<32&&!ready(host))welcome(host)
   const next=[]
   for(const i of residentsAt(w.city||city,w.list,w.p,keeper,world.data.journey)){
     if(companion.matches(i)||attractor.actor?.model===i.model)continue
     const prior=locals.find(m=>m.actor.id===i.id&&m.actor.site===i.site)
     if(flat(w.p,pos(i))>(prior?23.5:19.5))continue
     next.push(prior&&!reset?prior:activity(w.city||city,i))
   }
   for(const m of locals)if(!table.current?.people.some(i=>i.id===m.actor.id)&&!companion.matches(m.actor)&&!next.some(n=>n.actor.id===m.actor.id))release(m.actor.id)
   locals=next
   for(const m of locals)if(!ready(m.actor))welcome(m.actor)
 }
 function step(w,dt){
   if(draft){
     if(preview)preview.step(dt,w.p,false,visible().filter(i=>i.role!=='prop'))
     return
   }
   locate(w)
   const all=company().filter(i=>i.role!=='prop')
   if(stay.actor){
     stay.step(dt,w)
     all.push(stay.actor)
   }
   for(const m of [...walkers,...locals]){
     if(companion.matches(m.actor)||flat(w.p,m.home)>26)continue
     const i=m.actor
     // Arrival takes precedence over wandering while a model is still loading.
     if(i.model&&!ready(i))continue
     const target=w.destination?.spot
     const hold=cue?.id===i.id||target?.id==='npc.'+i.id||target?.invitation&&target.id===i.site
     m.step(dt,w.p,hold,all)
   }
   if(companion.actor)companion.step(w,dt,cue?.id===companion.actor.id,[...all,...street.actors].filter(a=>!a.companion))
 }
 async function sync(force=false,invite=false){
   street.clear()
   if(invite&&preview?.actor.body3D){
     stay.adopt(preview)
     preview=null
   }else{
     stay.clear()
     stopPreview()
   }
   draft=null;warn='';cue=remarkCue=null;lastPlace=null;lastGuest=null
   table.current=null
   companion.leave()
   attractor.clear()
   adventure.clear()
   const items=world.data.items.filter(i=>i.role!=='reserve')
   if(!items.some(i=>i.role==='keeper'))items.unshift(cast(world.data.keeper))
   walkers=[];locals=[]
   roster=items.map(i=>{
     if(i.role==='prop')return i
     const m=activity(city,i)
     walkers.push(m)
     return m.actor
   })
   for(const k of cache.keys())if(force||!items.some(i=>i.id===k))release(k)
   for(const i of items){
     if(i.model)continue
     try{await prepare(i)}catch{warn='部分素材未能载入，可在布景中移除或更换'}
   }
 }
 function speak(i,type,portrait){
   cue={id:i.id,type,began:performance.now(),portrait,street:i.street?.key}
   if(i.street)street.react(i.street.key,type)
   else if(i.body3D)stay.react(type)
   else if(!i.rareGuest)cache.get(i.id)?.actor.motion?.(type)
 }
 // An ambient reply can animate the same rig without stopping its feet,
 // opening a modal or overwriting a conversation already taking place.
 function remark(i,type){
   if(i.street)return street.react(i.body3D,type)
   if(i.body3D)return stay.react(type)
   remarkCue={id:i.id,type,began:performance.now()}
 }
 function visible(walking=true){
   if(!draft)return company(walking)
   if(draft.model)return [preview?.actor||draft]
   return [...company().filter(i=>i.id!==draft.id&&(draft.role!=='keeper'||i.role!=='keeper')),preview?.actor||draft]
 }
 function hit(point,cam){
   return stay.hit(point)||company().find(i=>{
     const m=cache.get(i.id)
     return m&&!m.failed&&!(passage(i)?.visibility<.72)&&['keeper','guest','resident'].includes(i.role)&&dist(cam.p,pos(i))<=50+i.size&&
       hitsNPC(i,point,i.size*m.ratio,cam.yaw,m.heightScale)
   })||street.hit(point)
 }
 function draw(s,f,t){
   if(draft&&preview?.draw)return preview.draw(s,f)
   if(!f.loop&&!draft&&f.walk&&!f.climb&&!f.adventure?.site)stay.draw(s,f)
   if(!draft&&onStreet)street.draw(s,f)
   const figures=f.loop?(f.loop.actor?[f.loop.actor]:[]):draft?visible(!!f.walk):adventure.visible(visible(!!f.walk),f)
   if(!cache.size)return
   g.useProgram(p);g.uniformMatrix4fv(u.vp,false,s.VP)
   g.activeTexture(g.TEXTURE0);g.uniform1i(u.artwork,0)
   g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA)
   g.depthMask(true);g.enable(g.DEPTH_TEST);g.disable(g.CULL_FACE)
   for(let i of figures){
     if(f.stageCast&&!i.partySeat&&!i.companion&&i.role!=='keeper'&&i.role!=='prop')continue
     if(i.partySeat&&(!f.party||flat(f.walk.p,pos(i))<.63))continue
     const duet=f.photo&&f.walk?.duet?.id===i.id&&f.walk.duet
     if(duet)i=duet
     else if(!f.loop&&!draft&&blocksPair(i,f,companion.actor))continue
     if(!duet&&f.photo&&f.walk?.duet&&(i.rareGuest||i.companion))continue
     if(i.rareGuest&&(f.photo?.landscape||f.watchTank||f.walk?.audition))continue
     if(i.companion){
       if(f.photo?.landscape||f.watchTank||f.walk?.audition)continue
       if(!duet&&f.seat)i=bySeat(companion,f.seat.seat,f.walk.figures)
       if(!i)continue
     }
     const m=cache.get(i.id),foot=pos(i)
     if(!m||dist(f.cam.p,foot)>50+i.size||m.failed||i.site&&!f.walk)continue
     const fx=passage(i)
     if(fx&&fx.visibility<=0)continue
     const {actor,texture,ratio,crop}=m
     const a=(i.yaw??f.cam.yaw)*rad,width=i.size*ratio
     const walk=f.loop?.steps||(i.glide?null:walkPose(i,f.cam))
     const interval=walk&&dist(f.cam.p,foot)<10?Number.EPSILON:1/25
     const update=i.adventure?(m.scenePhase!==i.scenePhase||!!m.still!==!!f.photo||!f.photo&&Math.abs(t-m.last)>=interval):
       duet?m.portrait!==duet:!f.photo&&(m.portrait||m.last===null||Math.abs(t-m.last)>=interval)
     if(actor.draw&&update){
       try{
         const look=i.glide?0:attitude(i,f.walk?.p,i.yaw??f.cam.yaw)
         const line=cue||(remarkCue&&performance.now()-remarkCue.began<3500?remarkCue:null)
         const speaking=line?.id===i.id&&f.walk&&(cue||!i.companion||!companion.celebration)
         const now=t+(i.delay||0)+(i.rhythm?.offset||0)
         const face=gait(speaking?expression(now,line.type,(performance.now()-line.began)/1000,look):expression(now,'idle',0,look),i.rhythm,walk)
         if(i.partySeat){
           face.look=.27*Math.sin(now*.83)
           if(f.loop?.together){
             const warmth=.5+.5*Math.sin(f.loop.teaTime*1.18)
             face.smile=.52+.32*warmth
             face.look=.44+.18*Math.cos(now*.65)
             face.y=-3-5*warmth
           }
           if(f.party.line?.id===i.partyKey)face.mouth=.12+.34*Math.abs(Math.sin(9*now))
         }
         if(f.loop?.dance)Object.assign(face,f.loop.dance)
         if(i.partySeat&&f.loop?.served){face.smile=.92;face.bodyY=-7;face.y=-8+.8*Math.cos(now*2)}
         const cuePose=i.adventure?adventurePose(i,face,t,!!f.photo):i.rareGuest?visitorCue(i,face,duet,t,speaking):
           (i.companion||duet)&&companionPose(i,face,walk,duet,companion.celebration||companion.reaction,speaking)
         const voice=f.guestVoice
         if(voice&&(i.partySeat?i.partyKey:i.model)===voice.key){
           face.mouth=voice.open?.64:.04
           face.smile=.81
           face.look=.21
         }
         if(duet)actor.settlePortrait?.()
         if(actor.draw(t,face,cuePose?.walk||walk)!==false){
           upload(m,cuePose?.art?companionArt(m,cuePose.art):actor.canvas)
           if(speaking&&line.portrait?.isConnected)paintPortrait(line.portrait,actor.canvas,m.rest)
         }
         m.last=t;m.portrait=duet||null
         if(i.adventure){m.still=!!f.photo;m.scenePhase=i.scenePhase}
       }catch{m.failed=true;warn='素材绘制失败，可在布景中移除';continue}
     }
     g.bindTexture(g.TEXTURE_2D,texture)
     if(i.partySeat){
       // The lap sits behind a real low table. Preserve the head and hands
       // at their native proportions for imported bust and full-body art.
       const [,top,,b]=m.rest,cut=.43
       const window=[crop[0],crop[1],crop[2],b-(b-top)*cut]
       foot[2]+=.423+.007*Math.sin(2*t+i.delay)
       g.uniform3f(u.veil,1,1,0)
       g.uniform3fv(u.foot,foot);g.uniform4fv(u.crop,window)
       g.uniform1f(u.height,i.size*(m.heightScale-cut));g.uniform2f(u.rightVec,width*Math.cos(a),-width*Math.sin(a))
       g.drawArrays(g.TRIANGLE_STRIP,0,4)
       continue
     }
     foot[2]-=m.pad*i.size
     g.uniform3f(u.veil,fx?.visibility??1,m.heightScale+m.pad,m.pad)
     if(fx)g.uniform3fv(u.lightTint,travelTypes[fx.kind].tone)
     g.uniform3fv(u.foot,foot);g.uniform4fv(u.crop,crop)
     g.uniform1f(u.height,i.size*(m.heightScale+m.pad));g.uniform2f(u.rightVec,width*Math.cos(a),-width*Math.sin(a))
     g.drawArrays(g.TRIANGLE_STRIP,0,4)
   }
   g.bindTexture(g.TEXTURE_2D,null);g.disable(g.BLEND)
 }
 return {table,sync,draw,prepare,welcomeSolo,releaseSolo,cast,hit,speak,remark,step,locate,welcome,ready,companion,attractor,adventure,follow,street,promenade,silence(){cue=null},
   rig(i){return cache.get(i.id)?.rig},
   get keeper(){return roster.find(i=>i.role==='keeper')},
   get figures(){
     if(draft&&preview?.draw)return [preview.actor]
     const figures=visible().filter(i=>i.role!=='prop'&&cache.get(i.id)?.actor.draw&&!cache.get(i.id).failed)
     for(const i of figures)if(i.rhythm){
       const rig=cache.get(i.id).rig
       i.rhythm.stance=rig?.legs&&rig.stance
     }
     if(!draft&&stay.actor)figures.push(stay.actor)
     return figures
   },
   get invitee(){return stay.actor},
   get guestLoading(){return stay.loading},
   get guests(){return roster.filter(i=>i.role==='guest'&&!companion.matches(i))},
   get residents(){
     const items=locals.map(m=>m.actor)
     if(companion.actor&&!companion.actor.body3D&&!companion.waiting)items.push(companion.actor)
     return items
   },
   showVisitor,
   rehearse(i,across=null){
     stopPreview()
     preview=i?activity(city,i,{rehearsal:true,across}):null
     return preview?.actor
   },
   set draft(i){
     if(i){stay.clear();street.clear(true)}
     if(draft?.model&&i?.model&&draft.id!==i.id&&!roster.some(a=>a.id===draft.id))release(draft.id)
     stopPreview()
     draft=i;cue=null
   },get warning(){return warn||stay.warning}}
}
