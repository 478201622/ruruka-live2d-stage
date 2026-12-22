import {coords,clamp,angle,wrap,rad} from './sim.js'
import {readAsset,example} from './scene-assets.js'
import {modes,preset,behavior} from './routines.js'
import {travelTypes,travelName,stagePoint,trialAt} from './passage.js'
import {strides,strideName} from './stride.js'
import {residentStride} from './residents.js'
import {lensAt} from './grounds.js'
import {heading} from './nightui.js'
import {atWindow,guestLine,hosts,inRoom,pos,windowSeat} from './npc.js'
export const btn=(key,label,cls='smallBtn')=>'<button type="button" class="'+cls+'" data-fu="'+key+'">'+label+'</button>'
const find=q=>document.getElementById(q)
const kindName={image:'图片',rig:'分层立绘',cubism:'Live2D'}
const roleName={guest:'旅人',keeper:'店主',reserve:'候选店主'}
const control=(k,label,min,max,step)=>`<label>${label}<input aria-label="${label}" type="number" data-pos="${k}" min="${min}" max="${max}" step="${step}"></label>`
const strideOptions=Object.entries(strides).map(([k,v])=>'<option value="'+k+'">'+v.name+'</option>').join('')
const rigLabel=rig=>{
 if(!rig)return ''
 const legs={native:'腿部关节',mesh:'双脚落地',layers:'分层落地',lower:'小腿迈步'}[rig.legs]
 const arms={native:'原生摆臂',mesh:'分件摆臂',layers:'分层摆臂',grip:'双手持杖'}[rig.arms]
 return [legs||'头身律动',arms||'保留手势'].join(' · ')
}
const travelOptions=Object.entries(travelTypes).map(([k,v])=>'<option value="'+k+'">'+v.name+(k==='walk'?' · 步行':' · 传送')+'</option>').join('')
const motionControls=`<div id="actorMotion">
 <div class="routineHead"><label>行动模板<select id="npcMode">${Object.entries(modes).map(([k,[title]])=>'<option value="'+k+'">'+title+'</option>').join('')}</select></label>
 <button type="button" class="smallBtn" aria-pressed="false" data-fu="tryWalk">试演</button></div>
 <div id="travelField"><label>移动方式<select id="npcTravel">${travelOptions}</select></label></div>
 <div id="strideField"><label>步态<select id="npcStride">${strideOptions}</select><span id="npcRig"></span></label></div>
 <small id="routineHelp"></small>
 <div id="routineValues"><label>范围<input id="npcRadius" aria-label="活动半径（米）" type="number" min=".5" max="5" step=".1">米</label>
 <label>速度<input id="npcSpeed" aria-label="速度（米每秒）" type="number" min=".3" max="1.6" step=".01">米/秒</label></div>
 </div>`
const portrait='<canvas class="npcFace" width="196" height="196" aria-hidden="true"></canvas>'
const note='<p class="fuError" role="status"></p>'
export class SceneEditor{
 constructor(outing,commit){
   this.outing=outing;this.commit=commit
   this.sky=outing.env.sky
   const box=this.panel=document.createElement('aside')
   box.id='placeArt';box.hidden=true
   box.innerHTML=`<section id="artTools">
     <h3>布置素材</h3><p>点场景选落点，拖动画面环绕查看。</p>
     <div id="npcFields">
      <label>身份<select id="npcRole"><option value="prop">普通布景</option><option value="guest">可交谈的旅人</option><option value="keeper">风月间店主</option></select></label>
      <div id="guestFields"><label>名字<input id="npcName" maxlength="20" placeholder="旅人"></label>
      <label>招呼<input id="npcLine" maxlength="100" placeholder="${guestLine}"></label></div>
      <small id="hostHelp">店主在茶室内接待来客，活动范围最多 1.3 米。</small>
      ${motionControls}
     </div>
     <div class="artValues">${control('x','X',-110,112,.1)}${control('y','Y',-105,250,.1)}${control('z','Z',-2,60,.05)}
     ${control('size','高度',.1,12,.1)}${control('yaw','朝向',-180,180,5)}
     <label><input type="checkbox" id="autoFace">朝镜头</label></div>
     <div class="fuRow">${btn('foot','身旁')}${btn('host','茶室窗边')}${btn('discard','取消')}${btn('saveItem','保存位置','smallGold')}</div>
    </section>
    <section id="npcTrial" hidden>
     <div class="npcHead">${portrait}<div><small>风月间　·　店主试演</small><h3></h3><p>试演不计入来访记录</p></div></div>
     <div class="fuRow">${btn('pose/hello','初见')}${btn('pose/gift','收花')}${btn('pose/return','重逢')}${btn('zoomCast','近看')}</div>
     <div class="fuRow">${btn('parade','移动试演')}${btn('discard','取消')}${btn('others','换一位')}${btn('appoint','设为店主','smallGold')}</div>
    </section>
    <section id="strideTrial" hidden>
     <div class="trialTitle"><h3>移动试演</h3><small id="trialKind">Live2D</small></div>
     <div id="travelTabs" class="paces" role="group" aria-label="移动方式">${btn('showFX','光影传送')}${btn('show3D','3D 旅客')}${btn('showSteps','原步态')}</div>
     <div class="trialChoices">
      <label id="visitorChoice" hidden>旅客<select id="visitorCast"><option value="anna">Anna</option><option value="fawn">Lady Fawn</option><option value="pixie">Blue Pixie</option></select></label>
      <label id="liveChoice">旅伴<select id="strideCast">${Object.entries(hosts).map(([k,[title]])=>'<option value="'+k+'">'+title+'</option>').join('')}</select></label>
      <label>地点<select id="strideSpot"><option value="glow">表参道</option><option value="gate">海上鸟居</option><option value="parasol">和伞参道</option><option value="fireworks">海上舞殿</option></select></label>
     </div>
     <div id="fxChoices" class="paces" role="group" aria-label="传送效果">${['stars','petals','tide'].map(k=>btn('travel/'+k,travelTypes[k].name)).join('')}</div>
     <div id="paceChoices" class="paces" role="group" aria-label="步态">${Object.entries(strides).map(([k,v])=>btn('pace/'+k,v.name)).join('')}</div>
     <p id="strideInfo" role="status"></p>
     <div class="fuRow">${btn('swapPath','改走往返')}${btn('freezeVRM','定格')}${btn('againFX','再看一次')}<button type="button" class="smallBtn" aria-pressed="false" data-fu="glide">对比平移</button>${btn('others','店主试演')}${btn('discard','结束试演','smallGold')}<button hidden type="button" class="smallGold" data-fu="stay/invite">邀请常驻</button></div>
    </section>
    <section id="stayPicker" hidden></section>`
   find('walkHud').append(box)
   box.oninput=e=>{
     const i=e.target,k=i.dataset.pos
     if(this.trial){
       if(i.id==='strideCast')this.run('newCast/'+i.value)
       if(i.id==='visitorCast'||i.id==='strideSpot'&&this.trial.body3D)this.run('show3D')
       else if(i.id==='strideSpot')this.stage(this.trial.stride,this.trial.travel)
       return
     }
     if(i.id==='npcTravel'){
       this.item.travel=travelName(i.value)
       this.refresh()
       if(this.rehearsal)this.tryWalk(true)
       return
     }
     if(i.id==='npcStride'){
       this.item.stride=strideName(i.value)
       if(this.rehearsal)this.tryWalk(true)
       return
     }
     if(this.rehearsal)this.tryWalk(false)
     if(i.id==='npcMode'){
       this.explicitMode=true;this.item.behavior=preset(i.value)
       this.refresh()
     }
     if(i.id==='npcRadius'||i.id==='npcSpeed'){
       if(Number.isFinite(i.valueAsNumber))this.item.behavior[i.id==='npcRadius'?'radius':'speed']=clamp(i.valueAsNumber,+i.min,+i.max)
     }
     if(k&&Number.isFinite(i.valueAsNumber))this.item[k]=clamp(i.valueAsNumber,+i.min,+i.max)
     if(i.id==='autoFace'){this.item.yaw=i.checked?null:Math.round(this.outing.trip.viewYaw);this.refresh()}
     if(i.id==='npcName')this.item.label=i.value
     if(i.id==='npcLine')this.item.line=i.value
     if(i.id==='npcRole'){
       const wasKeeper=this.item.role==='keeper'
       if(this.item.role==='prop'&&this.item.behavior.mode==='still'&&!this.explicitMode)this.item.behavior=preset('greet')
       this.item.role=i.value
       if(i.value==='keeper'||wasKeeper&&atWindow(this.item))this.byWindow()
       this.refresh()
     }
   }
   box.onchange=()=>{if(this.item&&!this.item.model&&!this.rehearsal)this.refresh()}
 }
 gallery(){
   const {decor}=this.sky
   const cards=Object.entries(hosts).map(([key,[name,mb,theme]])=>
     `<button class="castCard" data-fu="try/${key}" ${decor.keeper.model===key?'aria-current="true"':''}>
       <img alt="" src="./guests/${key}.webp"><strong>${name}</strong>
       <small>${theme} · ${mb} MiB</small><span>${decor.keeper.model===key?'在任 · 试演':'试演'}</span></button>`).join('')
   this.outing.env.page('cast',heading('风月间店主','close','可试演初见、收花与重逢')+
    `<div class="castGrid">${cards}</div>
     <p class="castNote">任选一位到窗边试演。换人保留茶室记忆，原先绑定的导入素材会留在布置列表里。</p>
     <div class="fuRow">${btn('art','绑定自己的 Live2D','smallGold')}${btn('home','返回风月间')}</div>${note}`)
 }
 list(){
   const {world,decor}=this.sky
   this.outing.env.page('art',heading('场景布置','close',world.data.items.length+' / 12')+
    `<button class="fuBook" data-fu="cast"><b>风月间店主</b><span id="hostName"></span><small>换人 · 试演 ›</small></button>
     <div class="fuPanel"><h3>给夜游添一位同行者</h3>
     <p>选图片或含 .model3.json、.moc3 和纹理的文件夹。支持星幕 v2 分层目录。选旅人或店主，再挑一种传送效果或原步态。</p>
     <div class="fuRow">${btn('photoFile','导入图片','smallGold')}${btn('modelFile','Live2D 文件夹','smallGold')}${btn('example','试放 Arch-chan')}</div>
     <input id="photoFile" type="file" accept="image/png,image/jpeg,image/webp" hidden>
     <input id="modelFile" type="file" webkitdirectory multiple hidden>
     <small>PNG / JPG / WebP · 可导入两位动态角色 · 每件 32 MB 以内，合计 48 MB。素材只存本机。</small></div>
     <div id="artList"></div><div class="fuRow">${btn('home','返回风月间')}</div>${note}`)
   find('hostName').textContent=decor.keeper.name
   for(const k of ['photoFile','modelFile']){
     find(k).onchange=e=>{
       const list=Array.from(e.target.files,b=>({path:b.webkitRelativePath||b.name,blob:b}))
       e.target.value=''
       if(list.length)this.run('add',list,k==='photoFile'?'image':'model')
     }
   }
   world.data.items.forEach((item,k)=>{
     const row=document.createElement('div')
     row.className='artLine'
     row.innerHTML='<div><strong></strong><small></small></div>'+btn('edit/'+k,'调整')+btn('remove/'+k,'收起')
     row.querySelector('strong').textContent=item.role==='guest'&&item.label?item.label:item.name
     const mode=item.role!=='prop'?' · '+modes[item.behavior.mode][0]+(item.behavior.mode==='still'?'':' · '+(item.travel==='walk'?strides[item.stride].name:travelTypes[item.travel].name)):''
     row.querySelector('small').textContent=(roleName[item.role]||kindName[item.asset.kind])+mode+'　'+this.sky.locationTitle([item.x,item.y,item.z])+' · '+item.size+' m'
     find('artList').append(row)
   })
 }
 byWindow(){
   const w=this.outing.trip
   w.place(this.outing.tea.points.room.p,0)
   // Keep a newly unbound guest clear of the returning default shopkeeper.
   const [x,y]=this.item.role==='keeper'?windowSeat:[82.84,9.93]
   this.position(x,y,w.city.height(x,y))
 }
 near(){
   const w=this.outing.trip
   const slim=innerWidth/innerHeight<.82
   if(slim)w.range=Math.max(w.range,5.5)
   const p=coords(w.p,w.viewYaw,this.item.asset.kind==='image'?1.24:2.54,slim?.78:1.23)
   const [x,y]=w.city.nearest(p[0],p[1],1.3)??p
   const h=w.city.height(x,y)
   this.position(x,y,h>0?h:w.p[2])
 }
 position(x,y,z){
   if(!this.item||this.item.model)return
   this.tryWalk(false)
   Object.assign(this.item,{x:+x.toFixed(2),y:+y.toFixed(2),z:+z.toFixed(2)})
   this.refresh()
 }
 tryWalk(on){
   this.rehearsal=on
   this.sky.decor.rehearse(on?this.item:null)
   const b=this.panel.querySelector('[data-fu=tryWalk]')
   b.textContent=on?'停止试演':'试演'
   b.setAttribute('aria-pressed',String(on))
   if(this.item?.behavior)find('routineHelp').textContent=on?'青色圆环标出原位。保存位置时以此为准。':modes[this.item.behavior.mode][1]
 }
 refresh(){
   for(const i of this.panel.querySelectorAll('input[data-pos]')){
     i.value=this.item[i.dataset.pos]??0
     i.disabled=i.dataset.pos==='yaw'&&this.item.yaw===null
   }
   find('autoFace').checked=this.item.yaw===null
   find('npcRole').value=this.item.role
   find('guestFields').hidden=this.item.role!=='guest'
   find('hostHelp').hidden=this.item.role!=='keeper'
   find('actorMotion').hidden=this.item.role==='prop'
   const {mode,speed,radius}=this.item.behavior
   if(this.item.role==='keeper'&&radius>1.3)this.item.behavior.radius=1.3
   const still=mode==='still'
   find('npcMode').value=mode
   find('travelField').hidden=still
   find('npcTravel').value=this.item.travel
   find('strideField').hidden=still||this.item.travel!=='walk'
   find('npcStride').value=this.item.stride
   find('npcRig').textContent=rigLabel(this.sky.decor.rig(this.item))
   find('npcSpeed').value=speed
   find('npcRadius').max=this.item.role==='keeper'?1.3:5
   find('npcRadius').value=this.item.behavior.radius
   find('routineValues').hidden=still
   find('routineHelp').textContent=modes[mode][1]
   this.panel.querySelector('[data-fu=tryWalk]').hidden=still
   this.panel.querySelector('[data-fu=host]').textContent=
     this.item.role==='prop'&&this.item.asset.kind!=='image'?'设为店主':'茶室窗边'
 }
 begin(item,fresh,parade=false){
   const {trip:w,env}=this.outing
   this.previous={p:w.p.slice(),yaw:w.yaw,view:w.viewYaw,range:w.range,pitch:w.pitch}
   env.close();w.stop();this.outing.hideTray();this.outing.tea.dismiss()
   this.item={...item,behavior:behavior(item.behavior),stride:strideName(item.stride),travel:travelName(item.travel,item.model)}
   this.explicitMode=item.role!=='prop'
   this.tryWalk(false)
   if(item.role==='reserve')this.item.role='keeper'
   this.sky.decor.draft=this.item
   this.panel.hidden=false;this.panel.scrollTop=0
   find('artTools').hidden=!!item.model;find('npcTrial').hidden=!item.model
   find('strideTrial').hidden=find('stayPicker').hidden=true
   if(parade)return this.stage(residentStride(item.model))
   if(item.model){
     this.closeup=false
     this.panel.querySelector('[data-fu=zoomCast]').textContent='近看'
     this.byWindow()
     find('npcTrial').querySelector('h3').textContent=item.name
     this.pose('hello')
     return
   }
   find('artTools').querySelector('h3').textContent=item.name
   find('npcFields').hidden=item.asset.kind==='image'
   find('npcName').value=item.label||''
   find('npcLine').value=item.line||''
   if(fresh)this.near()
   else{
     if(Math.hypot(w.p[0]-item.x,w.p[1]-item.y)>5){
       const pos=w.city.nearest(item.x,item.y-2,4)
       if(pos)w.place(pos,0)
     }
     const dx=item.x-w.p[0],dy=item.y-w.p[1]
     if(Math.hypot(dx,dy)>.3)w.viewYaw=Math.atan2(dx,dy)*180/Math.PI-17
     w.range=Math.max(w.range,innerWidth/innerHeight<.82?5.5:3.8)
     this.refresh()
   }
 }
 // Rehearse with a transient patrol on a level stretch of the actual map.
 // The shopkeeper's position, the collection and the save never move.
 stage(stride,travel=travelName(undefined,this.item.model)){
   const {trip:w}=this.outing,{decor}=this.sky
   const spot=w.list.find(s=>s.id===find('strideSpot').value)
   const {model}=this.item
   find('npcTrial').hidden=true
   find('strideTrial').hidden=false
   find('strideCast').value=model
   const walking=travel==='walk'
   this.tabs(walking?'showSteps':'showFX')
   for(const b of find('fxChoices').querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.fu==='travel/'+travel)
   for(const b of this.panel.querySelectorAll('[data-fu^="pace/"]'))b.setAttribute('aria-pressed',b.dataset.fu==='pace/'+stride)
   this.panel.querySelector('[data-fu=glide]').setAttribute('aria-pressed','false')
   w.place(coords(spot.p,spot.yaw,-3.5),spot.yaw)
   const half=walking?1.26:innerWidth<innerHeight?.61:1.05
   const [x,y]=coords(spot.p,spot.yaw,0,-half)
   const behavior={mode:'patrol',radius:2*half,speed:.85}
   decor.silence()
   this.trial=decor.rehearse({...this.item,role:'guest',x,y,z:w.city.height(x,y),stride,travel,behavior},spot.yaw+90)
   this.spot=spot
   this.trialInfo()
 }
 tabs(tab){
   const vrm=tab==='show3D',fx=tab==='showFX'
   const query=key=>find('strideTrial').querySelector('[data-fu='+key+']')
   for(const key of ['showFX','show3D','showSteps'])query(key).setAttribute('aria-pressed',String(tab===key))
   find('liveChoice').hidden=vrm
   find('visitorChoice').hidden=!vrm
   find('trialKind').textContent=vrm?'VRM · 试验':'Live2D'
   find('fxChoices').hidden=!fx
   find('paceChoices').hidden=fx
   query('againFX').hidden=!fx
   query('glide').hidden=vrm||fx
   query('others').hidden=vrm
   query('discard').className=vrm?'smallBtn':'smallGold'
   query('discard').textContent=vrm?'结束':'结束试演'
   find('strideTrial').querySelector('[data-fu="stay/invite"]').hidden=!vrm
   query('swapPath').hidden=query('freezeVRM').hidden=!vrm
 }
 // A visitor entry still offers the Live2D tabs, but the fallback cast
 // needs no texture or rig until the player actually chooses one of them.
 primeVisitor(){
   this.begin(this.sky.decor.cast('kirishima-mio'),true,true)
   this.tabs('show3D')
 }
 async visit(stride,route,reset=false){
   const {trip:w}=this.outing
   const site=w.list.find(s=>s.id===find('strideSpot').value)
   // The parasols stand on stairs. Walk on the landing above the last step.
   const spot=this.trial?.body3D&&this.spot.id===site.id?this.spot:stagePoint(w.city,site)
   const names=find('visitorCast'),key=names.value
   const trial=this.trial
   const selects=find('strideTrial').querySelectorAll('select')
   for(const i of selects)i.disabled=true
   try{
     find('strideInfo').textContent='正在读取本地 3D 模型…'
     const actor=await this.sky.decor.showVisitor(key,spot,stride,route,reset)
     if(!actor||!this.item)return
     if(!trial?.body3D||this.spot!==spot)w.place(coords(spot.p,spot.yaw,-3.5),spot.yaw)
     this.trial=actor;this.spot=spot
     this.tabs('show3D')
     for(const b of find('paceChoices').querySelectorAll('button'))b.setAttribute('aria-pressed',b.dataset.fu==='pace/'+stride)
     this.trialInfo()
   }catch(e){
     if(trial?.body3D)names.value=trial.body3D
     else if(!this.sky.decor.ready(this.item)){
       await this.end(true)
       this.outing.tea.friends.directory()
       throw Error('3D 旅客未到场，请从移动试演里换一位重试')
     }
     if(this.spot)find('strideSpot').value=this.spot.id
     find('strideInfo').textContent='3D 旅客未到场，可换一位重试'
   }finally{for(const i of selects)i.disabled=false}
 }
 trialInfo(){
   const i=this.trial,rig=this.sky.decor.rig(i)
   if(i.body3D){
     const flying=i.body3D==='pixie'
     this.panel.querySelector('[data-fu=swapPath]').textContent=i.route==='circle'?'改走往返':'改走环线'
     this.panel.querySelector('[data-fu=freezeVRM]').textContent=i.paused?'继续':'定格'
     find('strideInfo').textContent=(i.route==='circle'?'环线':'往返')+(flying?' · 悬停与振翅':' · 交替落脚与转身')
     return
   }
   if(i.travel!=='walk'){
     find('strideInfo').textContent={stars:'萤火引路，循着金光再相见',petals:'衣角化作落樱，在花雨中现身',tide:'水波连成一道弧光，映出身影'}[i.travel]
     return
   }
   find('strideInfo').textContent=i.glide?'同一路线 · 仅平移':rigLabel(rig)+'　'+i.behavior.speed+' 米/秒'
 }
 frame(f,ratio){
   const i=this.item,w=this.outing.trip
   if(!i)return
   if(this.trial){
     const {p}=this.spot,actor=this.trial
     const narrow=ratio<1
     const bottom=narrow?Math.min(.53,(this.panel.offsetHeight+28)/innerHeight):0
     const width=narrow?0:(this.panel.offsetLeft+this.panel.offsetWidth)/innerHeight
     const vrm=actor.body3D,winged=vrm==='pixie',walking=actor.travel==='walk'
     const span=vrm?0:(actor.behavior.radius+i.size*.68)/Math.max(.34,ratio-width)
     const height=Math.max(actor.size*(winged?1.65:vrm?1.49:1.36)/(1-bottom),walking?0:span)
     const follow=vrm?(narrow?.93:.56):walking?clamp(1-(ratio-width)*height*.24+.30,.13,1):0
     const focus=[p[0]+(actor.x-p[0])*follow,p[1]+(actor.y-p[1])*follow,p[2]+actor.size*(winged?.61:.5)]
     const fov=narrow?51:44,lens=Math.tan(fov*.5*rad)
     f.cam=lensAt(w.city,focus,w.viewYaw,Math.max(-3,w.pitch-2),height/(2*lens)*w.range/3.8,fov,-height*width*.49)
     f.cam.pitch-=Math.atan(bottom*lens)/rad
     f.walk.audition=true;f.walk.spots=[]
     return
   }
   if(!i.model){
     if(this.rehearsal){
       // Reuse the walking trail and ring for the path back to the anchor.
       const actor=this.sky.decor.figures.find(a=>a.id===i.id)
       if(actor)f.walk.path=[pos(actor),pos(i)]
       f.walk.spots=[];f.walk.audition=true
       // Keep the anchor near the centre of the uncovered area. Frame this
       // preview only. The player's camera is restored on the next frame.
       const target=wrap(angle(f.cam.p,pos(i))-f.cam.yaw)
       const width=ratio<.82?0:this.panel.offsetLeft+this.panel.offsetWidth
       const shift=Math.atan(width/innerHeight*Math.tan(f.cam.fov*rad/2))/rad
       f.cam.yaw+=clamp(target*.83-shift,-37,37)
     }
     // Keep the point of contact visible above the controls on narrow phones.
     if(ratio<.82){
       const bottom=Math.min(.53,(this.panel.offsetHeight+19)/innerHeight)
       f.cam.pitch=Math.max(-76,f.cam.pitch-bottom*f.cam.fov*.41)
       f.cam.fov=Math.max(f.cam.fov,62)
     }
     return
   }
   // Frame the shopkeeper alone in the usable space above the mobile controls.
   const bottom=ratio<1?Math.min(.5,(this.panel.offsetHeight+26)/innerHeight):0
   const span=1-bottom
   const sleeves=i.model==='hiakari-inori',wide=sleeves&&!this.closeup&&ratio<.68
   const face=this.closeup?.79:.5
   const viewHeight=i.size*(wide?1.39:(this.closeup?.55:1.19)+(sleeves?.1:0))/span
   const focus=[i.x,i.y,i.z+(face+(sleeves?.05:0))*i.size-bottom*viewHeight/2]
   const range=viewHeight/(2*Math.tan(22*Math.PI/180))*w.range/3.8
   const offset=-viewHeight*ratio*(wide?.066:ratio<1?0:innerWidth<980?.16:.072)
   f.cam=lensAt(w.city,focus,w.viewYaw-9,w.pitch-5,range,44,offset)
   f.walk.audition=true;f.walk.spots=[]
 }
 pose(type){
   const stage=find('npcTrial')
   for(const b of stage.querySelectorAll('[data-fu^="pose/"]'))b.setAttribute('aria-pressed',b.dataset.fu==='pose/'+type)
   this.sky.decor.speak(this.item,type,stage.querySelector('canvas'))
 }
 async end(restore=false,invite=false){
   const w=this.outing.trip,prior=this.previous
   if(restore&&prior){w.place(prior.p,prior.yaw);w.range=prior.range;w.pitch=prior.pitch;w.viewYaw=prior.view}
   // Let sync() transfer the preview mesh before the ordinary teardown.
   if(!invite)this.tryWalk(false)
   this.item=null;this.trial=null;this.panel.hidden=true
   find('stayPicker').hidden=true
   await this.sky.decor.sync(false,invite)
 }
 async action(k,index,files,kind){
   const {world,decor}=this.sky
   if(k==='art')return this.list()
   if(k==='cast')return this.gallery()
   if(k==='photoFile'||k==='modelFile')return find(k).click()
   if(k==='edit'){
     const item=world.data.items[index]
     await decor.prepare(item)
     return this.begin(item,false)
   }
   if(k==='foot')return this.near()
   if(k==='tryWalk')return this.tryWalk(!this.rehearsal)
   if(k==='host'){
     if(this.item.asset.kind!=='image'&&this.item.role==='prop'){
       this.item.role='keeper'
       if(!this.explicitMode)this.item.behavior=preset('greet')
     }
     return this.byWindow()
   }
   if(k==='parade'&&this.item?.model)return this.stage(residentStride(this.item.model))
   if(k==='parade'&&!index&&!this.outing.entered&&trialAt(new URLSearchParams(location.search))?.visitor)
     return this.primeVisitor()
   if((k==='showSteps'||k==='showFX')&&this.trial?.body3D&&!decor.ready(this.item))
     await decor.prepare(this.item)
   if(k==='show3D')return this.visit(this.trial.stride,this.trial.route||'circle',true)
   if(k==='swapPath')return this.visit(this.trial.stride,this.trial.route==='circle'?'turn':'circle')
   if(k==='freezeVRM'){this.trial.paused=!this.trial.paused;return this.trialInfo()}
   if(k==='pace'&&this.trial.body3D)return this.visit(strideName(index),this.trial.route)
   if(k==='showSteps')return this.stage(this.trial.stride,'walk')
   if(k==='showFX')return this.stage(this.trial.stride)
   if(k==='againFX')return this.stage(this.trial.stride,this.trial.travel)
   if(k==='travel')return this.stage(this.trial.stride,travelName(index))
   if(k==='pace')return this.stage(strideName(index),'walk')
   if(k==='glide'){
     this.trial.glide=!this.trial.glide
     this.panel.querySelector('[data-fu=glide]').setAttribute('aria-pressed',String(this.trial.glide))
     return this.trialInfo()
   }
   if(k==='newCast'){
     const item=decor.cast(index)
     find('strideCast').disabled=true
     find('strideInfo').textContent='正在读取本地模型…'
     try{
       await decor.prepare(item)
       this.item=item;decor.draft=item
       this.stage(residentStride(index),this.trial.travel==='walk'?'walk':undefined)
     }catch(e){
       find('strideCast').value=this.item.model
       find('strideInfo').textContent=e.message
     }finally{find('strideCast').disabled=false}
     return
   }
   if(k==='pose')return this.pose(index)
   if(k==='zoomCast'){
     this.closeup=!this.closeup
     this.panel.querySelector('[data-fu=zoomCast]').textContent=this.closeup?'全身':'近看'
     return
   }
   if(k==='discard')return this.end(true)
   if(k==='others'){await this.end(true);this.gallery();return}
   if(k==='appoint'){
     const {name,model}=this.item
     await this.commit({type:'keeper',model})
     await this.end(true)
     this.outing.env.say(world.warning||'风月间店主 · '+name+'　已在茶室等你')
     return
   }
   if(k==='saveItem'&&this.item){
     const i=this.item
     if(i.role==='keeper'&&(!inRoom(i)||!this.outing.trip.city.line(this.outing.tea.points.room.p,[i.x,i.y])))
       throw Error('请把店主放在茶室内能走到的位置，或点「茶室窗边」')
     const {city}=this.outing.trip
     if(i.role==='guest'&&((city.cell(i.x,i.y)>>10)<9||Math.abs(city.height(i.x,i.y)-i.z)>.84))
       throw Error('请把旅人放在可通行的路面上')
     if(await this.commit({type:'place',item:i})){
       await this.end()
       this.outing.env.say(world.warning||(i.role==='keeper'?'已绑定为风月间店主':i.role==='guest'?'已放置旅人，靠近或点按即可交谈':'已放入场景 · 在风月间的布景页可再次调整'))
     }
   }
   if(k==='remove'){
     const item=world.data.items[index]
     if(item&&await this.commit({type:'remove',id:item.id})){this.outing.tea.dismiss();await decor.sync();this.list()}
   }
   if(k==='example'||k==='add'||k==='try'||k==='parade'){
     const trial=k==='try'||k==='parade'
     if(!trial&&world.data.items.length>=12)throw Error('请先收起一件素材')
     if(!trial&&kind!=='image'&&world.data.items.filter(i=>i.asset.kind!=='image').length>=2)
       throw Error('可导入两位动态角色，请先收起一位')
     const page=find('nightPage'),tab=page.dataset.tab
     page.querySelector('.fuError').textContent='正在读取本地素材…'
     let item
     if(trial)item=decor.cast(index||'kirishima-mio')
     else{
       const asset=k==='example'?await example():await readAsset(files,kind)
       const name=k==='example'?'Arch-chan':asset.files[0].path.split('/').at(-1).slice(0,64)
       item={id:crypto.randomUUID(),name,x:0,y:0,z:0,size:1.7,yaw:null,asset,role:'prop'}
     }
     await decor.prepare(item)
     if(!page.open||page.dataset.tab!==tab){await decor.sync();return}
     this.begin(item,true,k==='parade')
   }
 }
}
