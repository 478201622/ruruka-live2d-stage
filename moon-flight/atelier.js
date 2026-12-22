import {readPilot,pilotDraw,elevation,rigid,transform} from './pilot.js'
import {takeControls,TakePlayer} from './takes.js'
import {StageEngine,Voice} from './live2d_engine.js'
import {icon as I,crest} from './foil.js'
import {clamp,wrap,rad} from './sim.js'
const names=['头纱与背结','长发与后发','颈部','左腿与长靴','右腿与长靴','裙摆与垂坠','披肩与上衣','花苞杖','左臂与手','右臂与手','脸部底色','腮红','左眼白','右眼白','左虹膜','右虹膜','左睫毛','右睫毛','左眉','右眉','张口','闭口','前刘海','左侧发','右侧发','心冠与缎带']
const E=k=>document.getElementById(k)
const tooltip='拖动旋转，滚轮缩放，按住右键拖动平移。双击恢复全身。'
const shots=[
 {id:'full',name:'全身',scale:1,weight:1},
 {id:'portrait',name:'面部',node:'Head',point:[0,-53,13],scale:3.06,weight:0},
 {id:'head',name:'头型',node:'Head',point:[0,-62,0],scale:4.93,weight:0},
 {id:'veil',name:'头纱',node:'Head',point:[0,13,-96],scale:2.14,weight:0},
 {id:'tailor',name:'衣装',node:'Body',point:[0,15,42],scale:2.12,weight:0},
 {id:'gripHigh',name:'上握点',node:'Wand',point:[104,-7,100],scale:7.45,weight:0},
 {id:'gripLow',name:'下握点',node:'Wand',point:[-138,151,138],scale:7.45,weight:0},
 {id:'blossom',name:'花杖',node:'Wand',point:[162,-55,88],scale:3.9,weight:0}
]
const keyLights=[[-.55,.69,.84],[.82,.49,.66],[-.72,.49,-.4]]
const densities=[['轻纱',1],['薄雾',.72],['柔纱',1.48],['实色',5]]
const actionLabels={greeting:'问候',curtsy:'提裙礼',head_tilt:'歪头',sway:'轻摆',cast_spell:'挥杖',happy_hop:'雀跃',shy_fidget:'害羞',pout_huff:'鼓脸'}
function lay(stage,offline){
 document.title=stage.hasAttribute('data-at-head')?'白色形态 · 头型检查':'白色形态 · 月读星轨'
 stage.className=offline?'atelier motionSheet':'atelier'
 stage.innerHTML=`
 <div class="roomTop">
  <div class="sheetHeader"><small>月 读 星 轨　 /　MOTION</small><strong>白色形态　·　飞行与互动</strong></div>
  <a class="back glass" href="./" title="回到月读星轨">${I('back',20)}<span>回到航线</span></a>
  <div class="switch glass">
   <button data-mode="volume">立体模型</button>
   <button data-mode="rig">动态立绘</button>
   <button data-mode="both">并排对照</button>
  </div>
 </div>
 <div id="gallery">
  <div class="moonDisc"></div>
  <nav id="cameras" class="glass" aria-label="选择模型特写">
    ${shots.map(({id,name})=>`<button data-view="${id}">${name}</button>`).join('')}
  </nav>
  <div id="expressions" class="switch glass" hidden>
    <button data-cheek="35" title="观察耳后轮廓，再次点击切换左右">35°</button>
    <button data-cheek="45" title="再次点击切换左右斜面">45°</button>
    <button data-cheek="47" title="观察耳根与下颌，再次点击切换左右">47°</button>
    <button data-cheek="52" title="观察耳垂和下颌的连接，再次点击切换左右">52°</button>
    <button data-cheek="70" title="再次点击切换左右斜面">70°</button>
    <button data-cheek="90" title="正侧面，再次点击切换左右">90°</button>
    <button data-pitch="-24" title="花火镜头的仰角，再次点击恢复平视">仰 24°</button>
    <button data-pitch="-34" title="低机位近看下颌，再次点击恢复平视">仰 34°</button>
    <button data-pitch="17" title="再次点击恢复平视">俯 17°</button>
    <button data-pitch="34" title="再次点击恢复平视">俯 34°</button>
    <button id="shutEyes" title="开合眼睑">闭眼</button>
    <button id="sayAh" title="切换口型">张口</button>
  </div>
  <div id="lightSet" class="switch glass" hidden role="group" aria-label="衣料与细节光照">
    <button data-light="0">左光</button><button data-light="1">右光</button><button data-light="2">逆光</button>
    <button id="veilMode" hidden title="切换头纱的透光效果，仅用于特写对照"></button>
    <a id="tryHands" target="_blank" rel="noopener" hidden title="在新标签页试手势">手势 ↗</a>
  </div>
  <div id="flightSet" class="switch glass" hidden role="group" aria-label="飞行持杖方式">
    <button data-item="carry" title="右手侧持花杖，左臂自由平衡">单手</button>
    <button data-item="staff" title="双手握住花杖">双手</button>
    <button data-item="free" title="空手飞行，双臂自由平衡">空手</button>
  </div>
  <figure id="threePane"><canvas id="volume" title="${tooltip}"></canvas><figcaption><span id="volumeTitle">3D　·　白色礼装</span>
   <span id="headParts" role="group" aria-label="同角度切换头部显示" hidden>
    <button data-head="0" title="单看头型与颈部">底模</button>
    <button data-head="1" title="保留耳饰，隐藏头发">耳饰</button>
    <button data-head="2" title="同机位看完整发型">带发</button>
   </span>
  </figcaption></figure>
  <figure id="flatPane"><canvas id="flat"></canvas><figcaption>2D　·　26 层联动</figcaption></figure>
  <figure id="singlePane" hidden><div><img id="solo" alt=""></div><figcaption id="soloTitle"></figcaption></figure>
 </div>
 <div class="studioControl">
  <div id="modelTools" class="switch glass">
   <button data-angle="0">正面</button><button data-angle="90">侧面</button><button data-angle="180">背面</button>
   <button id="autoSpin">${I('reset',15)} 旋转</button><button id="glide">${I('plane',16)} 飞行</button>
   <button id="zoom" title="放大细节">${I('plus',17)}</button><button id="reduce" title="缩小">${I('minus',17)}</button>
  </div>
  <div id="rigTools" hidden class="switch glass">
    <button id="bounce">拨发</button><button id="wind">微风</button>
    <button id="blink">闭眼</button><button id="talk">口型</button>
    <button id="relax">动作复位</button>
  </div>
  <button id="fitLayer" hidden class="glass">原图位置</button>
  <button id="leaveSolo" hidden class="primary">${I('back',16)} 返回合成</button>
 </div>
 <aside id="studioPanel" class="glass">
   <div class="profile">${crest}<div><small>キュアアルカナ</small><h1>森亜るるか</h1></div></div>
   <p id="studioHint"></p>
   ${takeControls(offline)}
   <div id="emotes">${Object.entries(actionLabels).map(([id,title])=>`<button data-play="${id}">${title}</button>`).join('')}</div>
   <div class="cap"><strong id="visible">26 / 26 层</strong><button id="restore">全部显示</button></div>
   <div id="layers"></div>
   <div class="sheetNotes"><p id="sheetName"></p><span>拖动旋转 · 滚轮缩放 · 双击复位</span><span>空格暂停　← → 逐帧查看</span></div>
   <div class="studioFoot">勾选控制显隐，点层名可放大检查</div>
 </aside>`
}
export async function start(stage,progress,embedded=null){
 const offline=!!embedded
 if(!offline){
   const style=document.createElement('link')
   style.rel='stylesheet';style.href='atelier.css'
   const loaded=new Promise((res,rej)=>{style.onload=res;style.onerror=rej})
   document.head.append(style)
   await loaded
 }
 lay(stage,offline)
 progress(.12)
 const vol=E('volume'),flat=E('flat')
 const g=vol.getContext('webgl2',{antialias:true,alpha:true,premultipliedAlpha:true,depth:true})
 if(!g)throw Error('请启用 WebGL 2')
 const rig=offline?{manual:{},resize(){}}:new StageEngine(flat,new Voice(document.createElement('span'),()=>{},()=>{}),
   part=>{if(typeof part==='string')rig.playAction(part==='staff'?'cast_spell':'head_tilt')},{draw(){}},()=>{})
 rig.nextIdleAct=Infinity
 progress(.22)
 const [data]=offline?[embedded]:await Promise.all([readPilot(),rig.setRole('ruruka')])
 // Use the same two shaft centres as the Blender close-up cameras.
 // Keep the original focus points for older embedded models.
 const grips=data.nodes.find(n=>n.name==='Wand')?.extras?.grips
 if(grips){
   const [high,low]=grips
   shots.find(s=>s.id==='gripHigh').point=high
   shots.find(s=>s.id==='gripLow').point=low
   const dz=(high[2]-low[2])/(high[0]-low[0])
   shots.find(s=>s.id==='blossom').point[2]=high[2]+(162-high[0])*dz
 }
 if(!offline){rig.setBillboardMode(true);rig.nextIdleAct=Infinity}
 progress(.86)
 const layers=offline?[]:rig.rig.cfg.v2Layers,hidden=new Set(),draw=pilotDraw(g,data)
 if(!offline&&(layers.length!==names.length||data.ranges.some(k=>!layers.some(l=>k.id===l.id))))throw Error('图层与模型分组不匹配')
 E('layers').innerHTML=layers.map((l,i)=>`<div class="layerCell"><label title="显隐"><input aria-label="${names[i]}" type="checkbox" checked data-group="${l.id}"></label>
 <button data-layer="${i}" title="单看这一层"><small>${l.id.split('_')[0]}</small><span>${names[i]}</span>${I('next',14)}</button></div>`).join('')
 let mode='volume',single=-1,fit=true,angle=0,spin=false,tilt=0,zoom=1,dx=0,dy=0,drag=null,phase=0
 let lens='full',lockedEyes=false,openMouth=false,light=0
 let weave=0,beforeVeil=0,headPart=0
 const player=new TakePlayer(offline,sync)
 const stuntAngle=id=>id==='kick'?61:18
 if(player.flying)angle=player.group==='stunt'?stuntAngle(player.id):42
 if(player.group==='ground')angle=54
 const initialView=new URLSearchParams(location.search).get('view')
 if(initialView==='veil'||location.hash==='#veil'){
   player.pick('ground','stand');lens='veil';angle=180
 }else if(initialView==='below'||location.hash==='#below'){
   player.pick('ground','stand');lens='portrait';tilt=-24;angle=0;zoom=1.24
 }else if(initialView==='head'||location.hash==='#head'||stage.hasAttribute('data-at-head')){
   player.pick('ground','stand');player.paused=true;lens='head';angle=90
 }
 const faceView=()=>lens==='portrait'||lens==='head'
 const isProp=()=>lens.startsWith('grip')||lens==='blossom'
 const sun=keyLights[0].slice()
 const angles=E('expressions').querySelectorAll('[data-pitch],[data-cheek]')
 function syncAngles(){
   for(const b of angles)b.setAttribute('aria-pressed',b.dataset.pitch!==undefined?tilt===+b.dataset.pitch:!spin&&Math.abs(wrap(angle))===+b.dataset.cheek)
 }
 function sync(){
   const solo=single!==-1,rigOnly=mode==='rig',both=mode==='both',layer=layers[single]
   stage.dataset.mode=mode;stage.dataset.solo=solo;stage.dataset.lens=lens
   if(offline)stage.querySelector('.sheetHeader strong').textContent=lens==='head'?'白色形态　·　头型检查':'白色形态　·　飞行与互动'
   E('studioHint').textContent=solo?'透明原图 · 768 × 960 像素':rigOnly?'移动指针观察视线跟随，点击动作查看拆层联动。':both?'点下方动作可同时对照三维与立绘。拖动左边模型可以转身。':tooltip
   E('cameras').hidden=solo||mode!=='volume'
   E('expressions').hidden=E('cameras').hidden||!faceView()
   E('lightSet').hidden=E('cameras').hidden||lens==='full'||faceView()
   E('flightSet').hidden=E('cameras').hidden||lens!=='full'||player.group!=='flight'
   player.sync(!solo&&mode==='volume',isProp())
   for(const b of E('lightSet').querySelectorAll('[data-light]'))b.setAttribute('aria-pressed',light===+b.dataset.light)
   E('veilMode').hidden=lens!=='veil'
   E('veilMode').textContent=densities[weave][0]
   E('veilMode').setAttribute('aria-label',densities[weave][0]+'，点击更换头纱透光效果')
   E('tryHands').hidden=offline||!lens.startsWith('grip')
   E('tryHands').href=lens==='gripHigh'?'hands.html#left':'hands.html#right'
   if(player.active){
     E('studioHint').textContent=isProp()?'道具特写显示持杖动作，回到全身恢复所选姿态。':player.info[4]
     E('sheetName').textContent=player.info[2]
   }
   else if(!E('lightSet').hidden)E('studioHint').textContent=lens.startsWith('grip')?'点挥杖看握点，点手势可逐指调节并导出 PSD。':'切换左右光和逆光，观察高光沿衣褶和饰边移动。'
   if(lens==='veil'&&!solo)E('studioHint').textContent='拖动查看背面和侧面。点右侧「'+densities[weave][0]+'」切换透光效果，场景默认使用轻纱。'
   if(lens==='portrait'&&!solo&&!rigOnly)E('studioHint').textContent='点「仰 24°」看花火机位的脸型，再点一次恢复平视。可叠加左右侧角。'
   E('volumeTitle').hidden=lens==='head'
   E('headParts').hidden=lens!=='head'
   if(lens==='head'&&!solo&&!rigOnly){
     E('studioHint').textContent='点右下角「底模、耳饰、带发」可固定机位对照。点 35°、47° 或 90° 检查轮廓，再点同一角度切换左右。'
     for(const b of E('headParts').children)b.setAttribute('aria-pressed',headPart===+b.dataset.head)
   }
   syncAngles()
   E('shutEyes').setAttribute('aria-pressed',lockedEyes)
   E('sayAh').setAttribute('aria-pressed',openMouth)
   for(const b of E('cameras').children)b.setAttribute('aria-pressed',b.dataset.view===lens)
   E('threePane').hidden=rigOnly||solo;E('flatPane').hidden=mode==='volume'||solo
   E('modelTools').hidden=rigOnly||solo;E('rigTools').hidden=!rigOnly||solo;E('leaveSolo').hidden=!solo
   E('fitLayer').hidden=!solo;E('emotes').hidden=solo||player.active;E('singlePane').hidden=!solo
   E('singlePane').classList.toggle('only',solo)
   if(solo){
     E('solo').src=fit?'./detail/'+layer.id+'.png':'./assets/ruruka/'+layer.file
     E('soloTitle').textContent=names[single]+'　·　'+layer.id
     E('solo').alt=names[single]
     const [l,t,r,b]=layer.bounds
     const z=clamp(Math.min(.81*768/(r-l),.81*960/(b-t)),1,12)
     E('fitLayer').textContent=fit?'原图位置':'适合窗口'
     E('studioHint').textContent=fit?'部件单独渲染　·　局部 '+z.toFixed(1)+' 倍':'透明原图 768 × 960　·　原始位置'
   }
   E('visible').textContent=(layers.length-hidden.size)+' / 26 层'
   for(const button of stage.querySelectorAll('button[data-mode]'))button.setAttribute('aria-pressed',button.dataset.mode===mode&&!solo)
   for(const button of stage.querySelectorAll('button[data-layer]'))button.classList.toggle('solo',+button.dataset.layer===single)
   for(const input of stage.querySelectorAll('input[data-group]'))input.checked=!hidden.has(input.dataset.group)
   for(const [k,on] of [['autoSpin',spin],['glide',player.flying&&!offline],['blink',!!rig.manual.eyeClose],['talk',!!rig.manual.mouthManual],['wind',!!rig.windBoost]]){
     E(k).setAttribute('aria-pressed',on)
   }
   rig.resize()
 }
 function viewSize(){
   if(E('threePane').hidden)return
   const ratio=clamp((devicePixelRatio||1)*1.55,1.4,2.2)
   const w=Math.max(1,Math.round(vol.clientWidth*ratio)),h=Math.max(1,Math.round(vol.clientHeight*ratio))
   if(w!==vol.width||h!==vol.height){vol.width=w;vol.height=h;g.viewport(0,0,w,h)}
 }
 function resetView(reset=true){
   if(reset&&!offline)player.pick('stage')
   weave=0
   lens='full';light=0;headPart=0;lockedEyes=openMouth=false;angle=0;spin=false;tilt=0;zoom=1;dx=0;dy=0
 }
 function pickGroup(kind){
   if(kind===player.group)return
   if(kind==='flight'||kind==='gesture'||kind==='stunt'||kind==='ground'){
     mode='volume'
     if(isProp()||kind==='stunt'||kind==='ground')resetView(false)
     if(kind==='flight'&&Math.abs(angle)<1)angle=49
     if(kind==='stunt')angle=stuntAngle(player.ids.stunt)
     if(kind==='gesture')angle=0
     if(kind==='ground')angle=54
   }
   player.pick(kind)
 }
 function zoomBy(amount){
   const prev=zoom
   zoom=clamp(zoom*amount,.72,3.6)
   if(zoom<=1){dx=0;dy=0}
   else if(lens==='full')dy=clamp(dy-.38*(zoom-prev),-1.48,1.48)
 }
 stage.addEventListener('change',e=>{
   const input=e.target,id=input.dataset.group
   if(!id)return
   rig.setLayerVisible(id,input.checked)
   if(input.checked)hidden.delete(id);else hidden.add(id)
   single=-1;sync()
 })
 stage.addEventListener('click',e=>{
   const b=e.target.closest('button')
   if(!b)return
   const d=b.dataset
   if(d.mode){single=-1;mode=d.mode;resetView()}
   // Direction shortcuts leave the selected detail, scale and pose intact.
   else if(d.angle!==undefined){spin=false;angle=+d.angle;tilt=0}
   else if(d.cheek!==undefined){
     const a=+d.cheek
     angle=angle===a?-a:a;spin=false;dx=dy=0
   }
   else if(d.pitch!==undefined){
     tilt=tilt===+d.pitch?0:+d.pitch;spin=false;dx=dy=0
   }
   else if(d.take)pickGroup(d.take)
   else if(d.stunt){
     if(lens!=='full')resetView(false)
     angle=stuntAngle(d.stunt)
     player.pick('stunt',d.stunt)
   }
   else if(d.gait)player.pick('ground',d.gait)
   else if(d.flightpose||d.gesture)player.pick(d.flightpose?'flight':'gesture',d.flightpose||d.gesture)
   else if(d.item)player.grip=d.item
   else if(player.button(b)){sync();return}
   else if(d.light!==undefined)light=+d.light
   else if(d.head!==undefined)headPart=+d.head
   else if(d.view){
     if(d.view==='veil'){
       if(lens!=='veil')beforeVeil=angle
       angle=180;spin=false;tilt=0;weave=0
     }else if(lens==='veil'){angle=beforeVeil;tilt=0;weave=0}
     lens=d.view;dx=dy=0;zoom=1;headPart=0
     if(!faceView())lockedEyes=openMouth=false
     if(lens==='full'||faceView())light=0
     if(lens.startsWith('grip')&&Math.abs(wrap(angle))>70)angle=lens==='gripLow'?17:-17
     if(lens==='blossom'&&Math.abs(angle)>92)angle=12
   }
   else if(d.layer!==undefined)single=single===+d.layer?-1:+d.layer
   else if(d.play)rig.playAction(d.play)
   else switch(b.id){
      case 'veilMode':weave=(weave+1)%densities.length;break
     case 'shutEyes':lockedEyes=!lockedEyes;break
     case 'sayAh':openMouth=!openMouth;break
     case 'autoSpin':spin=!spin;break
     case 'glide':if(offline)resetView(false);else pickGroup(player.flying?'stage':'flight');break
     case 'blink':rig.setManualParam('eyeClose',1-rig.manual.eyeClose);break
     case 'talk':rig.setManualParam('mouthManual',1-rig.manual.mouthManual);break
     case 'bounce':rig.bounceHair();break
     case 'wind':rig.setWind(rig.windBoost?0:.68);break
     case 'relax':
       rig.resetManual()
       for(const id of hidden)rig.setLayerVisible(id,false)
       break
     case 'zoom':zoomBy(1.32);break
     case 'reduce':zoomBy(1/1.32);break
     case 'restore':single=-1;hidden.clear();rig.resetManual();resetView();break
     case 'fitLayer':fit=!fit;break
     case 'leaveSolo':single=-1;break
   }
   sync()
 })
 vol.addEventListener('pointerdown',e=>{
   if(drag)return
   vol.setPointerCapture(e.pointerId)
   drag={x:e.clientX,y:e.clientY,angle,tilt,id:e.pointerId,dx,dy,pan:e.shiftKey||e.button===2}
   spin=false;E('autoSpin').setAttribute('aria-pressed',false)
 })
 vol.addEventListener('contextmenu',e=>e.preventDefault())
 vol.addEventListener('pointermove',e=>{
   if(!drag||drag.id!==e.pointerId)return
   const a=e.clientX-drag.x,b=e.clientY-drag.y
   if(drag.pan){dx=clamp(drag.dx+a/vol.clientWidth*2,-1.85,1.85);dy=clamp(drag.dy-b/vol.clientHeight*2,-1.85,1.85)}
   else{angle=wrap(drag.angle+a/vol.clientWidth*235);tilt=clamp(drag.tilt+b/vol.clientHeight*95,-38,40)
     if(faceView())syncAngles()
   }
 })
 vol.addEventListener('lostpointercapture',()=>{drag=null})
 vol.addEventListener('dblclick',()=>{resetView();sync()})
 vol.addEventListener('wheel',e=>{e.preventDefault();zoomBy(Math.sign(e.deltaY)>0?.9:1/.9)},{passive:false})
 addEventListener('keydown',e=>{
   if(e.repeat&&e.key===' ')return
    if(e.target.matches('input')&&!(e.key===' '&&e.target.id==='seekTake'))return
   if(player.active&&single<0){
     if(e.key===' '){e.preventDefault();player.paused=!player.paused;sync();return}
     if(player.paused&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){
       e.preventDefault();player.seek(Math.round(player.time*30)+(e.key==='ArrowRight'?1:-1));return
     }
   }
   if(e.key==='Escape'&&single>=0){single=-1;sync()}
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){spin=false;angle+=e.key==='ArrowRight'?8:-8;sync()}
 })
 // Follow the suggested angle only while an untouched pair of stunt
 // views is chaining. A drag, a direction shortcut or a close-up wins.
 let pan=null
 function frameStunt(previous){
   if(player.group==='stunt'&&previous!==player.id&&angle===stuntAngle(previous)){
     pan={id:player.id,from:angle,current:angle}
   }
   if(!pan)return
   if(spin||drag||lens!=='full'||player.group!=='stunt'||player.id!==pan.id||angle!==pan.current){
     pan=null;return
   }
   const u=player.previous?clamp(player.time/.83,0,1):1
   const to=stuntAngle(player.id)
   angle=pan.current=pan.from+(to-pan.from)*u*u*(3-2*u)
   if(u===1)pan=null
 }
 let last=performance.now(),t=0,playing=''
 function render(now){
   const dt=clamp((now-last)/1000,0,.09)
   last=now;t+=dt
   const name=rig.action?.name||''
   if(name!==playing){
     playing=name
     for(const b of E('emotes').children)b.setAttribute('aria-pressed',b.dataset.play===name)
   }
   if(!E('threePane').hidden){
     viewSize()
     phase+=(Number(player.flying)-phase)*(1-Math.exp(-dt*8))
     if(spin)angle=wrap(angle+dt*25)
     g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT)
     const aspect=vol.width/vol.height
     const previous=player.id
     const motion=player.active?player.sample(dt,isProp()):{time:t}
     frameStunt(previous)
     const {s,model}=elevation(angle)
     let magnify=0
     const follow=1-Math.exp(-dt*12)
     for(let i=0;i<3;i++)sun[i]+=(keyLights[light][i]-sun[i])*follow
     for(const shot of shots){
       shot.weight+=((shot.id===lens?1:0)-shot.weight)*follow
       if(shot.id==='blossom')shot.point[0]=162-47*clamp((aspect-.92)/.59,0,1)
       magnify+=shot.weight*shot.scale
     }
     const k=Math.min(1,aspect/.92)*(.91-.035*phase)*zoom*magnify
     s.VP[0]*=k*.8/aspect;s.VP[12]=s.VP[12]*k*.8/aspect+dx
     s.VP[5]*=k;s.VP[13]=s.VP[13]*k+dy+(motion.rise||0)*k/magnify
     const pivot=1.04,rot=transform(rigid([0,pivot,0],tilt*rad),rigid([0,-pivot,0]))
     const action=!player.active&&rig.action?rig.sampleAction(Math.max(now,rig.action.start)):null
     draw(s,transform(rot,model),{ortho:true,...motion,focus:shots.slice(1),action,studyHead:lens==='head'&&headPart!==2,earrings:headPart===1,
        veilDensity:lens==='veil'?densities[weave][1]:1,
        mouth:openMouth||rig.manual.mouthManual||action?.mouth>.28||motion.mouth,
        blink:lockedEyes?1:rig.manual.eyeClose||motion.blink,sun,hidden,outline:.00164})
   }
   requestAnimationFrame(render)
 }
 if(offline){E('glide').textContent='复位';E('glide').title='恢复正面全身视角'}
 sync();render(last)
}
