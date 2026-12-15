import {StageEngine,Voice} from './live2d_engine.js';
import {Scenery} from './particles.js';
import {StageAudio} from './sfx.js';
import {worldState} from './world_state.js';

const $=id=>document.getElementById(id);
const roles={ruruka:'森亜るるか',claude:'Claude小姐'};
const scenes={
  ruruka:{library:'月夜书房',cabin:'暖光木屋',atelier:'月下画室',courtyard:'星夜樱庭'},
  claude:{study:'午后书斋',salon:'夜话沙龙',teahouse:'冬日茶室'}
};
const emotions={neutral:'平静',happy:'开心',pout:'鼓腮',shy:'害羞',smug:'得意',thinking:'思考',surprise:'惊讶',angry:'生气'};
const query=new URLSearchParams(location.search);
const transparent=false;
const standalone=query.get('standalone')==='1'||!!window.__STANDALONE_STAGE__;
const mobile=matchMedia('(max-width:780px)');
const stage=$('stage'),feed=$('feed'),session=$('session'),layout=$('layout');
let ws,active='',role,scene,history=[],latestAudio,typing,lineText='',reconnect,delay=500,noticeTimer;
let ready=false,syncMode='stage_only';
const placeholders={
  stage_only:'只在当前舞台悄悄聊…',
  both:'输入内容，将连同你的昵称与回复一起发到 QQ 群…',
  director:'后台递梗/提词（不公开），角色会按自己口吻发到 QQ 群…'
};
function setSyncMode(mode){
  syncMode=mode in placeholders?mode:'stage_only';
  for(const btn of $('syncModes').children){
    btn.setAttribute('aria-pressed',String(btn.dataset.mode===syncMode));
  }
  $('nickRow').hidden=syncMode!=='both';
  $('text').placeholder=placeholders[syncMode];
}
try{ $('nickname').value=localStorage.getItem('stage_nickname')||''; }catch{}
$('nickname').oninput=()=>{ try{ localStorage.setItem('stage_nickname',$('nickname').value); }catch{} };
for(const btn of $('syncModes').children){
  btn.onclick=()=>setSyncMode(btn.dataset.mode);
}
$('lightboxClose').onclick=()=>$('lightbox').close();
$('lightbox').onclick=e=>{ if(e.target===$('lightbox')) $('lightbox').close(); };
setSyncMode('stage_only');

function el(tag,cls='',txt=''){
  const e=document.createElement(tag);
  e.className=cls;
  e.textContent=txt;
  return e;
}
function icon(name){
  const ns='http://www.w3.org/2000/svg';
  const svg=document.createElementNS(ns,'svg'),use=document.createElementNS(ns,'use');
  use.setAttribute('href','#'+name);svg.append(use);
  return svg;
}
function portrait(role){
  const e=el('i','portrait');
  e.dataset.role=role;
  for(const file of ['part_03_head_base','part_04_front_locks',
    role==='ruruka'?'part_05_ahoge_ribbons':'part_05_ornament_ribbon']){
    const img=new Image();
    img.src='./assets/'+role+'/parts/'+file+'.png';
    img.alt='';e.append(img);
  }
  return e;
}
function notify(message){
  $('notice').textContent=message;
  $('notice').hidden=false;
  clearTimeout(noticeTimer);
  noticeTimer=setTimeout(()=>$('notice').hidden=true,3400);
}

document.body.classList.toggle('transparent',transparent);
const scenery=new Scenery($('scenery'),$('particles'),transparent);
const voice=new Voice($('voice'),lock,notify);
let prefAmbience=true,prefSfx=true;
try{
  prefAmbience=localStorage.getItem('stage_ambience')!=='0';
  prefSfx=localStorage.getItem('stage_sfx')!=='0';
}catch{}
const sfxAudio=new StageAudio({transparent,ambienceEnabled:prefAmbience,sfxEnabled:prefSfx});
voice.onStateChange=(ev,detail={})=>{
  if(ev==='ready'){
    sfxAudio.attach(detail.ctx);
    sfxAudio.setVolume(detail.volume,detail.muted);
  }else if(ev==='volume'){
    if(detail.ctx) sfxAudio.attach(detail.ctx);
    sfxAudio.setVolume(detail.volume,detail.muted);
  }else if(ev==='playing'){
    sfxAudio.setDucking(detail.playing);
  }
};
const voiceClipKeys=new Set([
  'poke_head','poke_cheek','poke_body','pet','lift','shake','closeup',
  'pose_sit','pose_rest','pose_lean','pose_stand',
  'prop_lamp_on','prop_lamp_off','prop_sakura','prop_tea_book','prop_fireplace',
  'prop_clock','prop_candles_on','prop_candles_off','prop_cocoa','prop_lantern_on',
  'prop_lantern_off','prop_string_lights','prop_easel','prop_brushes',
  'prop_stone_lantern','prop_sakura_tree','prop_telescope','prop_wind_chime'
]);
function rurukaClip(key){
  return role==='ruruka' && voiceClipKeys.has(key) ? './assets/ruruka/voice/'+key+'.mp3' : null;
}
const actor=$('actor');
const engine=new StageEngine(actor,voice,part=>{
  if(part==='staff'){
    engine.jiggle('staff');
    localInteraction({kind:'staff',emotion:'happy',sfx:'poke_body',voiceKey:'prop_telescope',
      text:'魔杖的星屑正在闪闪发光呢……要一起念句小咒语吗？',burst:'stars'});
  }else send('poke',{part});
},scenery,localInteraction);
const cameras={wide:'全景',close:'近景',window:'窗景'};
const poses={stand:'站姿',sit:'桌后坐',rest:'小憩',lean:'窗边',
  bench:'长椅',swing:'秋千',fly:'飞行',
  get gaze_up(){return scene==='library'?'望月':'观星'},warm_up:'烤火',sketch:'写生'};
const poseLabels={stand:'站姿',sit:'桌后坐',rest:'伏案小憩',lean:'窗边侧靠',
  bench:'长椅',swing:'秋千',fly:'乘杖飞行',
  get gaze_up(){return scene==='library'?'窗边望月':'望远镜观星'},warm_up:'壁炉旁烤火',sketch:'画架前写生'};
const poseHints={stand:'松手 · 回到桌前',sit:'松手 · 坐到桌后',rest:'松手 · 伏案小憩',lean:'松手 · 靠在窗边',
  bench:'松手 · 坐到观月长椅',swing:'松手 · 坐上樱花秋千',fly:'松手 · 乘杖升空飞行',
  get gaze_up(){return '松手 · '+poseLabels.gaze_up},warm_up:'松手 · 壁炉旁烤火',sketch:'松手 · 在画架前写生'};
const poseRemarks={
  fly:{emotion:'happy',sfx:'pose_fly',voiceKey:'prop_telescope',text:'把星屑借我用一下吧……现在，要不要一起在夜空里散步？'},
  bench:{emotion:'shy',sfx:'pose_sit',voiceKey:'pose_sit',text:'从这里看过去，月亮刚好落在湖心呢。'},
  swing:{emotion:'happy',sfx:'swing_creak',voiceKey:'prop_sakura_tree',text:'抓紧绳子啦！风一吹，裙摆也跟着荡起来了。'},
  sit:{emotion:'happy',text:'嗯哼，乖乖坐到桌子后面啦，今天也要一起看星图吗？'},
  rest:{emotion:'shy',text:'呼……趴在桌边歇一小会儿就好，不许偷笑哦。'},
  lean:{emotion:'thinking',text:'月光和晚风从窗边吹进来……你也来看看外面的夜景吧。'},
  gaze_up:{emotion:'surprise',sfx:'pose_gaze_up',voiceKey:'prop_telescope',text:'啊，流星！我已经许好愿啦，你呢？'},
  warm_up:{emotion:'happy',sfx:'pose_warm_up',voiceKey:'prop_fireplace',text:'噼啪噼啪，真好听……刚添了柴，过来暖暖手吧。'},
  sketch:{emotion:'smug',sfx:'pose_sketch',voiceKey:'prop_easel',text:'嘿嘿，这幅画里，我偷偷添了一颗星星。'},
  stand:{emotion:'happy',text:'好啦，站到前面来活动一下，刚才可没有偷懒哦。'}
};
let bgMode='3d',preset='wide',scene3d,backgroundVersion=0;
let manorStandingView;
let backgroundDrag,emotionTimer,sessionEmotion='neutral',dragSnapTarget=null;
const reactionTimes=new Map();

const visitors=$('visitors'),chips=new Map(),avatarModal=$('avatarModal');
const qqPattern=/^[1-9]\d{4,12}$/;
let selfId,visitorDrag,visitorPos,visitorQQ='',visitorName='';
function safePosition(x,y){
  return {x:Math.max(.06,Math.min(.94,x)),y:Math.max(.12,Math.min(.86,y))};
}
function saveProfile(qq,name){
  visitorQQ=qq;
  visitorName=name.trim().slice(0,24);
  try{
    if(qq) localStorage.setItem('stage_qq_id',qq);
    else localStorage.removeItem('stage_qq_id');
    if(visitorName) localStorage.setItem('stage_visitor_name',visitorName);
    else localStorage.removeItem('stage_visitor_name');
  }catch{}
}
try{
  const qq=localStorage.getItem('stage_qq_id');
  if(qqPattern.test(qq)) visitorQQ=qq;
  visitorName=localStorage.getItem('stage_visitor_name')||'';
  const pos=JSON.parse(localStorage.getItem('stage_visitor_pos'));
  if(Number.isFinite(pos?.x) && Number.isFinite(pos.y)) visitorPos=safePosition(pos.x,pos.y);
}catch{}
if(qqPattern.test(query.get('qq'))) saveProfile(query.get('qq'),query.get('name')??visitorName);
function announce(){
  if(ready && !transparent) send('presence',{qq:visitorQQ,name:visitorName,...visitorPos});
}
function editAvatar(){
  $('visitorQQ').value=visitorQQ;
  $('visitorName').value=visitorName;
  avatarModal.showModal();
}
$('avatarBtn').onclick=editAvatar;
$('avatarClose').onclick=()=>avatarModal.close();
$('avatarForm').onsubmit=e=>{
  e.preventDefault();
  saveProfile($('visitorQQ').value,$('visitorName').value);
  announce();
  avatarModal.close();
};
$('avatarClear').onclick=()=>{
  saveProfile('','');
  announce();
  avatarModal.close();
};

// A short viewport can put the dialogue over the server's lowest slots.
// Retain normalized coordinates across screens, but keep the handle reachable.
let visitorTop=0,visitorBottom=Infinity;
function placeVisitor(chip,pos){
  chip.style.left=pos.x*100+'%';
  chip.style.top=pos.y*100+'%';
  chip.pos=pos;
  const y=pos.y*visitorHeight;
  chip.visibleY=Math.max(visitorTop,Math.min(visitorBottom,y));
  chip.style.marginTop=(chip.visibleY-y)+'px';
}
let visitorHeight=stage.clientHeight;
const visitorBounds=new ResizeObserver(()=>{
  visitorHeight=stage.clientHeight;
  visitorTop=$('controls').offsetTop+$('controls').offsetHeight+31;
  visitorBottom=Math.max(visitorTop,$('dialogue').offsetTop-58);
  for(const chip of chips.values()) placeVisitor(chip,chip.pos);
});
for(const box of [stage,$('controls'),$('dialogue')]) visitorBounds.observe(box);
function moveVisitor(e,final=false){
  const g=visitorDrag;
  if(!g || e.pointerId!==g.pointer) return;
  const dx=e.clientX-g.x,dy=e.clientY-g.y;
  if(!g.moved && Math.hypot(dx,dy)<4) return;
  if(!g.moved){
    g.moved=true;
    sfxAudio.play('avatar_pick');
  }
  const {width,height}=stage.getBoundingClientRect();
  const pos=safePosition(g.start.x+dx/width,g.start.y+dy/height);
  const {chip}=g,id=chip.dataset.id;
  chip.classList.add('dragging');
  placeVisitor(chip,pos);
  if(engine.origin){
    engine.setGazeTarget((pos.x-engine.eyeX/width)/.32,(chip.visibleY-engine.eyeY)/(height*.35));
  }
  if(roomActive()) scene3d.setPointer(pos.x*2-1,1-pos.y*2);
  const now=performance.now();
  if(!final && now-g.sent<60) return;
  g.sent=now;
  if(id===selfId){
    visitorPos=pos;
    try{localStorage.setItem('stage_visitor_pos',JSON.stringify(pos));}catch{}
  }
  if(ready && ws?.readyState===WebSocket.OPEN){
    if(final) chip.pendingUntil=now+1000;
    send('visitor_move',{id,...pos});
  }
}
function releaseVisitor(e){
  const g=visitorDrag;
  if(!g || e.pointerId!==g.pointer) return;
  const {chip}=g;
  if(e.type==='pointerup') moveVisitor(e,true);
  else if(g.moved) moveVisitor(g.last,true);
  if(g.moved) sfxAudio.play('avatar_drop');
  visitorDrag=null;
  chip.classList.remove('dragging');
  chip.skipClick=g.moved;
  engine.setGazeTarget(null);
  scene3d?.setPointer(0,0);
  if(chip.hasPointerCapture(e.pointerId)) chip.releasePointerCapture(e.pointerId);
}
function createVisitor(id){
  const chip=el('button','visitor-chip');
  chip.dataset.id=id;
  const medal=el('span','medallion');
  medal.append(icon('sparkle'),el('small','','+QQ'));
  chip.append(medal,el('span','visitor-label'));
  chip.onpointerdown=e=>{
    if(e.button!==0 || !e.isPrimary || visitorDrag) return;
    chip.skipClick=false;
    const start={x:chip.pos.x,y:chip.visibleY/visitorHeight};
    visitorDrag={chip,pointer:e.pointerId,x:e.clientX,y:e.clientY,start,sent:-Infinity};
    chip.setPointerCapture(e.pointerId);
  };
  chip.onpointermove=e=>{
    if(visitorDrag?.pointer===e.pointerId){
      visitorDrag.last=e;
      moveVisitor(e);
    }
  };
  chip.onpointerup=chip.onpointercancel=chip.onlostpointercapture=releaseVisitor;
  chip.onclick=e=>{
    if(e.detail && chip.skipClick) return;
    if(id===selfId && !chip.dataset.qq) editAvatar();
  };
  visitors.append(chip);
  chips.set(id,chip);
  return chip;
}
function renderVisitors(list){
  const online=new Set();
  for(const {id,qq,name,x,y} of list){
    online.add(id);
    const chip=chips.get(id)||createVisitor(id);
    if(chip.dataset.qq!==qq){
      chip.dataset.qq=qq;
      const medal=chip.firstElementChild;
      medal.querySelector('img')?.remove();
      medal.querySelector('small').hidden=!!qq;
      if(qqPattern.test(qq)){
        const img=new Image();
        img.alt='';
        img.draggable=false;
        img.onerror=()=>img.remove();
        img.src='/api/avatar/'+qq;
        medal.append(img);
      }
    }
    if(chip.lastElementChild.textContent!==name) chip.lastElementChild.textContent=name;
    chip.title=id===selfId && !qq?'点击设置 QQ 头像 · 拖动移动':name+' · 拖动移动';
    // A broadcast can still contain a position from before pointerup.
    if(visitorDrag?.chip===chip) continue;
    if(chip.pendingUntil>performance.now() && Math.hypot(x-chip.pos.x,y-chip.pos.y)>.0001) continue;
    chip.pendingUntil=0;
    placeVisitor(chip,safePosition(x,y));
    if(id===selfId) visitorPos=chip.pos;
  }
  for(const [id,chip] of chips){
    if(online.has(id)) continue;
    if(visitorDrag?.chip===chip){
      visitorDrag=null;
      engine.setGazeTarget(null);
      scene3d?.setPointer(0,0);
    }
    clearTimeout(chip.pulseTimer);
    chip.remove();
    chips.delete(id);
  }
}
function pulseVisitor(msg){
  const all=[...chips.values()];
  const chip=(msg.sender_qq && all.find(c=>c.dataset.qq===String(msg.sender_qq))) ||
    all.find(c=>c.lastElementChild.textContent===(msg.name||msg.sender)) ||
    (msg.source==='web' && chips.get(selfId));
  if(!chip) return;
  clearTimeout(chip.pulseTimer);
  chip.classList.remove('speaking');
  void chip.offsetWidth;
  chip.classList.add('speaking');
  chip.pulseTimer=setTimeout(()=>chip.classList.remove('speaking'),1300);
}

const remarks={
  pet:'唔……再摸一下就好，别把呆毛揉乱啦。',
  lift:'哇！突然就飞起来了……接住我呀！',
  shake:'呜，星星都转起来了，快停一下嘛！',
  closeup:'靠、靠得这么近……我会脸红的。',
  staff:'魔杖的星屑正在闪闪发光呢……要一起念句小咒语吗？'
};
function localInteraction({kind,emotion,text=remarks[kind],burst,x,y,sfx,voiceKey}){
  const now=performance.now();
  if(now-reactionTimes.get(kind)<450) return;
  reactionTimes.set(kind,now);
  if(burst) scenery.burst(burst,x,y);
  voice.enable();
  sfxAudio.play(sfx||kind);
  setEmotion(emotion);
  const audio_url=rurukaClip(voiceKey||kind);
  dialogue({text,emotion,audio_url},true);
  clearTimeout(emotionTimer);
  emotionTimer=setTimeout(()=>setEmotion(sessionEmotion),4000);
}
function syncEasel(){
  if(scene!=='atelier'||bgMode!=='3d'||scene3d?.room?.name!=='atelier') return;
  const latest=history.findLast(m=>m.type==='chat_message'&&m.images?.length);
  scene3d.setEaselImage(latest?.images.at(-1));
}
function roomActive(){
  return !transparent && bgMode==='3d' && stage.dataset.bg==='3d' &&
    scene3d?.running && scene3d.room.name===scene;
}

const portals=$('portals'),mapBtn=$('mapBtn'),manorMap=$('manorMap'),warp=$('stageWarp');
const actionBtn=$('actionBtn'),sidebar=$('sidebar'),sideTabs=$('sideTabs'),tabChat=$('tabChat'),tabStudio=$('tabStudio'),studioDeck=$('studioDeck'),windSlider=$('windSlider');
const actionBtns=[...studioDeck.querySelectorAll('[data-action]')];
const moodBtns=[...studioDeck.querySelectorAll('[data-mood]')];
const paramSliders=[...studioDeck.querySelectorAll('[data-param]')];
const layerChecks=[...studioDeck.querySelectorAll('[data-layer]')];
const limbBtns=new Map([...studioDeck.querySelectorAll('[data-limb]')].map(b=>[b.dataset.limb,b]));
const limbKeys={KeyQ:'armL',KeyE:'armR',KeyA:'legL',KeyD:'legR'};
function setSidebarTab(tab){
  const studio=tab==='studio' && role==='ruruka';
  const next=studio?'studio':'chat';
  sidebar.dataset.tab=next;
  studioDeck.hidden=!studio;
  tabChat.setAttribute('aria-selected',String(!studio));
  tabStudio.setAttribute('aria-selected',String(studio));
  actionBtn.setAttribute('aria-expanded',String(studio && !layout.classList.contains('closed')));
  if(studio && layout.classList.contains('closed')) collapse(false);
}
tabChat.onclick=()=>setSidebarTab('chat');
tabStudio.onclick=()=>setSidebarTab('studio');
actionBtn.onclick=()=>{
  if(role!=='ruruka') return;
  if(layout.classList.contains('closed') || sidebar.dataset.tab!=='studio') setSidebarTab('studio');
  else setSidebarTab('chat');
};
let actionTimer;
for(const btn of actionBtns){
  btn.onclick=()=>{
    const act=btn.dataset.action;
    if(engine.pose!=='stand') applyPose('stand',true);
    engine.playAction(act);
    voice.enable();
    sfxAudio.play(act==='cast_spell'||act==='happy_hop'?'poke_body':'ui_click');
    if(act==='cast_spell'||act==='happy_hop'||act==='greeting') scenery.burst('stars');
    else if(act==='curtsy'||act==='sway') scenery.burst('petals');
    for(const b of actionBtns) b.classList.toggle('active',b===btn);
    clearTimeout(actionTimer);
    actionTimer=setTimeout(()=>btn.classList.remove('active'),2400);
  };
}
$('stopActionBtn').onclick=()=>{
  engine.stopAction();
  for(const b of actionBtns) b.classList.remove('active');
};
$('bounceHairBtn').onclick=()=>{
  engine.bounceHair();
  sfxAudio.play('ui_click');
};
$('resetStudioBtn').onclick=()=>{
  engine.resetManual();
  for(const b of actionBtns) b.classList.remove('active');
  for(const ch of limbBtns.keys()) setLimb(ch,false);
  for(const sl of paramSliders){
    sl.value=0;
    sl.nextElementSibling.textContent='0.00';
  }
  windSlider.value=0;
  $('windVal').textContent='0%';
  for(const cb of layerChecks) cb.checked=true;
  setEmotion(sessionEmotion||'neutral');
  sfxAudio.play('ui_click');
};
for(const btn of moodBtns){
  btn.onclick=()=>{
    sessionEmotion=btn.dataset.mood;
    setEmotion(sessionEmotion);
    sfxAudio.play('ui_click');
  };
}
for(const sl of paramSliders){
  const update=()=>{
    const v=sl.valueAsNumber;
    engine.setManualParam(sl.dataset.param,v);
    sl.nextElementSibling.textContent=v.toFixed(2);
  };
  sl.oninput=update;
  sl.ondblclick=()=>{sl.value=0;update();};
}
for(const cb of layerChecks){
  cb.onchange=()=>engine.setLayerVisible(cb.dataset.layer,cb.checked);
}
function setLimb(channel,active){
  if(active && engine.pose!=='stand') applyPose('stand',true);
  engine.setLimbControl(channel,active);
  const btn=limbBtns.get(channel);
  if(btn) btn.setAttribute('aria-pressed',String(!!active));
}
for(const [ch,btn] of limbBtns){
  btn.onpointerdown=e=>{e.preventDefault();setLimb(ch,true);};
  for(const ev of ['pointerup','pointercancel','pointerleave']) btn.addEventListener(ev,()=>setLimb(ch,false));
}
windSlider.oninput=()=>{
  const v=windSlider.valueAsNumber;
  engine.setWind(v);
  $('windVal').textContent=Math.round(v*100)+'%';
};
window.addEventListener('keydown',e=>{
  if(role!=='ruruka'||e.repeat||e.ctrlKey||e.metaKey||e.altKey) return;
  const tag=e.target?.tagName;
  if(tag==='INPUT'||tag==='TEXTAREA'||tag==='SELECT'||e.target?.isContentEditable) return;
  const ch=limbKeys[e.code];
  if(ch) setLimb(ch,true);
});
window.addEventListener('keyup',e=>{
  const ch=limbKeys[e.code];
  if(ch) setLimb(ch,false);
});
window.addEventListener('blur',()=>{
  for(const ch of limbBtns.keys()) setLimb(ch,false);
});
const nodes=manorMap.querySelectorAll('.map-node');
function manorActive(){
  return role==='ruruka' && roomActive();
}
function openMap(open){
  manorMap.hidden=!open;
  mapBtn.setAttribute('aria-expanded',String(open));
}
function updateMap(){
  for(const node of nodes){
    const current=node.dataset.scene===scene;
    node.setAttribute('aria-current',current?'location':'false');
    node.classList.toggle('active',current);
  }
  const badge=$('lanternStatus');
  badge.dataset.on=String(worldState.lanternOn);
  badge.textContent=worldState.lanternOn?'灯笼已亮':'灯笼已熄';
}
worldState.onChange(updateMap);
mapBtn.onclick=()=>openMap(manorActive() && manorMap.hidden);
$('mapClose').onclick=()=>{openMap(false);mapBtn.focus()};
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && !manorMap.hidden) $('mapClose').click();
});
for(const node of nodes) node.onclick=()=>navigateToScene(node.dataset.scene);

function syncManor(){
  const ruruka=role==='ruruka';
  actionBtn.hidden=sideTabs.hidden=!ruruka;
  if(!ruruka) setSidebarTab('chat');
  const enabled=manorActive();
  mapBtn.hidden=portals.hidden=!enabled;
  if(!enabled){
    openMap(false);
    portals.replaceChildren();
    return;
  }
  updateMap();
  portals.replaceChildren(...scene3d.room.portals.map(({target,label,subtitle})=>{
    const pin=el('button','portal-pin',label);
    pin.dataset.target=target;
    pin.title=subtitle;
    pin.setAttribute('aria-label',label);
    pin.onclick=()=>navigateToScene(target);
    return pin;
  }));
  projectPortals();
}
function projectPortals(){
  if(portals.hidden || !manorActive()) return;
  if(scene3d.flight){
    for(const pin of portals.children) pin.hidden=true;
    return;
  }
  const {w,h}=scene3d,placed=[];
  // Use the rendered viewport, avoiding per-pin layout reads during orbit.
  const compact=w<620;
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  scene3d.getPortals(w,h).forEach(({label,target,visible,active,x,y},i)=>{
    const pin=portals.children[i];
    if(!pin) return;
    const hidden=!visible || !active;
    if(pin.hidden!==hidden) pin.hidden=hidden;
    if(hidden) return;
    const caption=compact?scenes.ruruka[target]:label;
    const width=compact?112:caption.length*13+30;
    if(pin.dataset.width!==String(width)){
      pin.dataset.width=String(width);
      pin.style.width=width+'px';
      pin.textContent=caption;
    }
    const offsetX=-width/2;
    const left=clamp(x+offsetX,10,w-width-10);
    const topMin=Math.min(88,h*.2),topMax=Math.max(topMin,h-44);
    let top=clamp(y+28,topMin,topMax);
    // At oblique angles two projected doorways can converge. Stack only those labels.
    const free=t=>t>=topMin && t<=topMax && !placed.some(p=>
      left<p.right+8 && p.left<left+width+8 && Math.abs(p.top-t)<40);
    top=[top,top-41,top+41,top-82,top+82].find(free)??top;
    placed.push({left,right:left+width,top});
    const translate=left.toFixed(1)+'px '+top.toFixed(1)+'px';
    if(pin.lastTranslate!==translate) pin.style.translate=pin.lastTranslate=translate;
  });
}

function navigateToScene(targetScene){
  if(!manorActive() || !Object.hasOwn(scenes.ruruka,targetScene)) return;
  openMap(false);
  if(scene!==targetScene) send('switch_scene',{scene:targetScene});
}
function cancelNavigation(){
  hideSnapHint();
  warp.classList.remove('active');
}
function hideSnapHint(){
  scene3d?.setDragPreview(false,null,null);
  stage.classList.remove('drag-preview');
  for(const pin of portals.children) pin.classList.remove('drop-hover');
  dragSnapTarget=null;
  $('snapHint').hidden=true;
}
function updatePoseButton(){
  const p=engine.pose||'stand';
  const btn=$('poseBtn');
  const disabled=transparent || !roomActive() || !scene3d?.room?.anchors;
  if(btn.dataset.pose!==p || btn.dataset.scene!==scene){
    btn.dataset.pose=p;
    btn.dataset.scene=scene;
    btn.title='切换姿态：'+poseLabels[p];
    btn.querySelector('span').textContent=poses[p];
    btn.setAttribute('aria-pressed',String(p!=='stand'));
  }
  if(btn.disabled!==disabled) btn.disabled=disabled;
}
function restoreManorView(){
  if(manorStandingView && scene3d.room===manorStandingView.room){
    scene3d.setActorWorldPos(...manorStandingView.pos);
  }
  manorStandingView=null;
}
function syncPose(){
  const active=roomActive(),anchor=active && scene3d.room.anchors?.[engine.pose];
  if(engine.pose!=='stand' && !anchor) engine.setPose('stand');
  engine.setPoseAnchor(anchor||null);
  scene3d?.setActorPose(engine.pose);
  updatePoseButton();
}
function applyPose(nextPose,speak=false){
  const anchor=roomActive() && scene3d.room.anchors?.[nextPose];
  const target=anchor?nextPose:'stand';
  const changed=engine.pose!==target;
  manorStandingView=null;
  engine.setPose(target,anchor||null);
  scene3d?.setActorPose(engine.pose);
  if(anchor) scene3d.setActorWorldPos(...anchor.floorPos);
  else if(roomActive() && changed && !engine.gesture) scene3d.setActorWorldPos(...scene3d.room.actorHome);
  updatePoseButton();
  if(changed && speak && poseRemarks[target]){
    localInteraction({kind:'pose_'+target,...poseRemarks[target]});
  }
}
Object.defineProperty(window,'__stageDebug',{value:Object.freeze({
  engine:()=>engine,scene3d:()=>scene3d,applyPose,
  setActorWorldPos:(...args)=>scene3d?.setActorWorldPos(...args)
})});
function resolveDragTarget(clientX,clientY,{landing=false}={}){
  const {w,h,actorTargetPos:pos,room}=scene3d;
  if(room.outdoor){
    const prop=scene3d.propAt(clientX,clientY)?.name;
    if(prop==='moon_bench'||prop==='sakura_swing')
      return {type:'pose',pose:prop==='moon_bench'?'bench':'swing'};
  }
  let nearest=null,best=1.45;
  for(const [pose,anchor] of Object.entries(room.anchors||{})){
    if(anchor.aerial || (landing && !anchor.behindDesk && pose!=='bench' && pose!=='swing')) continue;
    const distance=Math.hypot(pos.x-anchor.floorPos.x,pos.z-anchor.floorPos.z);
    if(distance<best){
      nearest=pose;
      best=distance;
    }
  }
  if(manorActive()){
    if((nearest==='bench'||nearest==='swing') && best<.8) return {type:'pose',pose:nearest};
    const direct=scene3d.portalAt(clientX,clientY);
    if(direct) return {type:'portal',target:direct.target,label:scenes.ruruka[direct.target]};
    const rect=actor.getBoundingClientRect();
    let closest=null,limit=1;
    for(const [i,portal] of scene3d.getPortals(w,h).entries()){
      if(!portal.active) continue;
      const {target,label,pos:door}=portal;
      // A direct drop on a visible pin takes precedence over a floor target.
      const distance=pos.distanceTo(door);
      let score=nearest && best<distance?1:distance/2.2;
      if(portal.visible){
        const dx=clientX-rect.left-portal.x,dy=clientY-rect.top-portal.y;
        score=Math.min(score,Math.hypot(dx,dy)/92);
        const pin=portals.children[i];
        if(pin && !pin.hidden){
          const r=pin.getBoundingClientRect();
          score=Math.min(score,Math.hypot(clientX-r.left-r.width/2,clientY-r.top-r.height/2)/92);
        }
      }
      if(score<limit){
        limit=score;
        closest={type:'portal',target,pos:door,label:scenes.ruruka[target]||label};
      }
    }
    if(closest) return closest;
  }
  // Sit and rest share one ring. Pull toward the front lip to rest.
  if(nearest==='sit'){
    const delta=pos.clone().sub(room.anchors.sit.floorPos);
    if(delta.applyQuaternion(room.zoneGroup.quaternion.clone().invert()).z>.32) nearest='rest';
  }
  if(nearest) return {type:'pose',pose:nearest};
  if(landing) return {type:'pose',pose:'stand'};
  if(scene3d.isSkyTakeoffDrag(clientX,clientY)) return {type:'pose',pose:'fly'};
  return null;
}
engine.billboardHit=(x,y)=>{
  if(!roomActive() || scene3d.flight) return null;
  const hit=scene3d.hitActor(x,y);
  if(!hit) return null;
  const {width,height}=scene3d.actorMetrics;
  return engine.hitBuffer(hit.uv.x*width,(1-hit.uv.y)*height);
};
engine.onBufferChange=metrics=>{
  if(scene3d?.room && engine.billboardMode){
    scene3d.attachActor(actor,metrics);
    scene3d.setActorPose(engine.pose);
  }
};
let dragStart=null;
engine.onDragStart=({clientX,clientY,dx,dy}={})=>{
  if(!roomActive() || scene3d.flight) return;
  dragStart={room:scene3d.room,pos:scene3d.actorTargetPos.clone(),pose:engine.pose};
  manorStandingView=null;
  if(dragStart.pose==='fly'){
    // Preserve the initial grab point relative to the rig's projected origin.
    if(Number.isFinite(dx) && Number.isFinite(dy)){
      const rect=actor.getBoundingClientRect();
      const foot=dragStart.pos.clone().project(scene3d.camera);
      dragStart.grabX=clientX-dx-rect.left-(1+foot.x)*rect.width/2;
      dragStart.grabY=clientY-dy-rect.top-(1-foot.y)*rect.height/2;
    }
  }else{
    engine.setCarried(true);
    engine.setPose('stand');
    scene3d.setActorPose(engine.pose);
  }
  stage.classList.add('drag-preview');
  updatePoseButton();
};
function dragCandidate(clientX,clientY,gliding){
  if(!gliding) return resolveDragTarget(clientX,clientY);
  const local=scene3d.actorTargetPos.clone().applyMatrix4(scene3d.room.invMatrix);
  return local.y<.72?resolveDragTarget(clientX,clientY,{landing:true}):null;
}
engine.onDragMove=({clientX,clientY})=>{
  if(!dragStart || !roomActive() || scene3d.flight) return;
  const gliding=dragStart.pose==='fly';
  const p=gliding?scene3d.raycastFlight(clientX-(dragStart.grabX??0),clientY-(dragStart.grabY??0)):
    scene3d.raycastFloor(clientX,clientY);
  if(!p) return;
  scene3d.setActorWorldPos(...p,{lift:gliding?0:.34});
  const candidate=dragCandidate(clientX,clientY,gliding);
  const pose=candidate?.pose??null,portal=candidate?.target??null;
  scene3d.setDragPreview(!gliding || !!candidate,pose,portal);
  const next=portal||pose;
  if(next===dragSnapTarget) return;
  dragSnapTarget=next;
  for(const pin of portals.children) pin.classList.toggle('drop-hover',pin.dataset.target===portal);
  const hint=$('snapHint');
  if(candidate){
    sfxAudio.play('snap_hover');
    hint.textContent=portal?'松手 · 带露露卡前往「'+candidate.label+'」':
      pose==='stand'?'松手 · 降落到地面':poseHints[pose];
  }
  hint.hidden=!candidate;
};
engine.onDragEnd=({clientX,clientY,cancelled})=>{
  engine.setCarried(false);
  const start=dragStart;
  dragStart=null;
  hideSnapHint();
  if(!start || start.room!==scene3d.room || !roomActive()) return;
  if(cancelled){
    applyPose(start.pose);
    scene3d.setActorWorldPos(...start.pos);
    return;
  }
  const gliding=start.pose==='fly';
  const candidate=dragCandidate(clientX,clientY,gliding);
  if(!gliding) scene3d.setActorWorldPos(...scene3d.actorTargetPos);
  if(candidate?.type==='portal') navigateToScene(candidate.target);
  else if(candidate?.pose==='stand'){
    const {x,z}=scene3d.actorTargetPos;
    engine.setPose('stand');
    scene3d.setActorPose('stand');
    scene3d.setActorWorldPos(x,0,z);
    updatePoseButton();
    sfxAudio.play('pose_stand');
  }else if(candidate?.type==='pose') applyPose(candidate.pose,true);
  else if(gliding) sfxAudio.play('avatar_drop');
};
function projectScene(){
  projectPortals();
  if(!engine.billboardMode || !scene3d.actorGroup?.parent) return;
  const {x,y}=scene3d.getActorScreenHead(engine.getCurrentHeadOffset());
  engine.setScreenEye(x,y);
  const hint=$('snapHint');
  if(!hint.hidden){
    const half=hint.offsetWidth/2+8;
    hint.style.left=Math.max(half,Math.min(scene3d.w-half,x))+'px';
    hint.style.top=Math.max(66,Math.min(scene3d.h-48,y-85))+'px';
  }
}
engine.onView=()=>{
  const activeRoom=roomActive();
  if(chips.size){
    const offset=activeRoom?scene3d.visitorOffset:null;
    visitors.style.setProperty('--vx',(offset?.x||0).toFixed(2)+'px');
    visitors.style.setProperty('--vy',(offset?.y||0).toFixed(2)+'px');
  }
  if(!engine.billboardMode && bgMode==='2d' && zoom2D!==engine.zoomTarget){
    zoom2D=engine.zoomTarget;
    zoomSlider.value=zoom2D;
  }
  const hidden=!(engine.viewChanged || activeRoom && scene3d.viewChanged);
  if($('resetViewBtn').hidden!==hidden) $('resetViewBtn').hidden=hidden;
  if(activeRoom){
    const {tint,strength}=scene3d.sampleLighting();
    engine.setRimLight(tint,strength);
  }else engine.rimStrength=0;
};
try{ if(localStorage.getItem('stage_bg_mode')==='2d') bgMode='2d'; }catch{}
const zoomSlider=$('zoomSlider');
let zoom2D=1;
function adjustZoom(value){
  if(roomActive()) scene3d.setCameraZoom(value);
  else if(bgMode==='2d') engine.zoomTarget=zoom2D=value;
}
zoomSlider.oninput=()=>adjustZoom(zoomSlider.valueAsNumber);
zoomSlider.closest('.zoom-ctrl').ondblclick=()=>{
  zoomSlider.value=1;
  adjustZoom(1);
};

function backgroundControls(){
  if(scene!=='courtyard' || bgMode!=='3d') restoreManorView();
  cameraLabel();
  $('camBtn').disabled=bgMode!=='3d';
  $('mode3dBtn').querySelector('span').textContent=bgMode.toUpperCase();
  $('mode3dBtn').setAttribute('aria-pressed',String(bgMode==='3d'));
  updatePoseButton();
}
function fallback(){
  bgMode='2d';
  notify('3D 渲染不可用，已切换到 2D 场景');
  updateBackground();
}
async function updateBackground(){
  const version=++backgroundVersion;
  warp.classList.remove('active');
  syncManor();
  backgroundDrag=null;
  dragStart=null;
  engine.setCarried(false);
  zoomSlider.disabled=true;
  hideSnapHint();
  engine.setPose('stand');
  scene3d?.setActorPose(engine.pose);
  actor.style.cursor='';
  backgroundControls();
  if(!scene) return;
  // One authoritative path for map, physical doors, menu and remote changes.
  if(role==='ruruka' && bgMode==='3d' && scene3d?.mode3d && scene3d.manor && stage.dataset.bg==='3d'){
    preset='wide';
    manorStandingView=null;
    cameraLabel();
    zoomSlider.disabled=false;
    sfxAudio.play('portal_step');
    scene3d.transitionToZone(scene);
    return;
  }
  if(transparent){
    engine.setBillboardMode(false);
    updatePoseButton();
    return scenery.show(role,scene);
  }
  if(bgMode==='3d'){
    try{
      const {Scene3D}=await import('./scene3d.js');
      if(version!==backgroundVersion) return;
      scene3d??=new Scene3D($('scene3d'),transparent,$('scene3dFront'));
      scene3d.onDraw=projectScene;
      scene3d.onZone=()=>{
        scenery.show(role,scene3d.activeZone,true);
        syncPose();
        syncEasel();
        syncManor();
      };
      scene3d.onActorFrame=()=>{
        if(engine.billboardMode && engine.rig){
          scene3d.syncActorFrame(engine.frameVersion,engine.getCurrentHeadOffset(),engine.headDrift,engine.origin[1]-32);
          return engine.poseAnchor;
        }
      };
      scene3d.setPreset(preset);
      scene3d.setEmotion(stage.dataset.emotion);
      await scene3d.show(role,scene,true);
      if(version!==backgroundVersion) return;
      await scenery.show(role,scene,true);
      if(version!==backgroundVersion) return;
      stage.dataset.bg='3d';
      engine.setBillboardMode(true);
      zoomSlider.value=scene3d.cameraZoomTarget;
      zoomSlider.disabled=false;
      scene3d.attachActor(actor,engine.getBufferMetrics());
      syncPose();
      syncEasel();
      syncManor();
    }catch{
      if(version===backgroundVersion) fallback();
    }
  }else{
    engine.setBillboardMode(false);
    zoomSlider.value=engine.zoomTarget=zoom2D;
    zoomSlider.disabled=false;
    await scene3d?.show(role,scene,false);
    if(version!==backgroundVersion) return;
    try{ await scenery.show(role,scene); }
    catch{ if(version===backgroundVersion) notify('场景加载失败'); }
    if(version===backgroundVersion){
      stage.dataset.bg='2d';
      engine.resize();
      syncPose();
    }
  }
}
backgroundControls();
syncManor();
$('scene3d').addEventListener('webglcontextlost',e=>{
  e.preventDefault();
  if(bgMode==='3d') fallback();
});
$('mode3dBtn').onclick=()=>{
  sfxAudio.play('ui_click');
  bgMode=bgMode==='3d'?'2d':'3d';
  try{ localStorage.setItem('stage_bg_mode',bgMode); }catch{}
  updateBackground();
};
function cameraLabel(){
  const manor=scene==='courtyard' && preset==='window';
  $('camBtn').title=manor?'切换视角：宅邸全貌':'切换视角：'+cameras[preset];
  $('camBtn').querySelector('span').textContent=manor?'宅邸':cameras[preset];
}
function chooseCamera(value){
  preset=value;
  if(scene==='courtyard' && value==='window' && roomActive()){
    scene3d.orbit(0,0);
    if(engine.pose==='stand' && !engine.gesture && !manorStandingView){
      manorStandingView={room:scene3d.room,pos:scene3d.actorTargetPos.clone()};
      scene3d.setActorWorldPos(5.2,0,4.6);
    }
  }else restoreManorView();
  cameraLabel();
  scene3d?.setPreset(preset);
  syncPose();
}
$('camBtn').onclick=()=>{
  sfxAudio.play('ui_click');
  const keys=Object.keys(cameras);
  chooseCamera(keys[(keys.indexOf(preset)+1)%keys.length]);
};
$('poseBtn').onclick=()=>{
  const anchors=roomActive()?scene3d.getPoseAnchors():null;
  if(!anchors) return;
  const poseOrder=['stand',...Object.keys(anchors)];
  const next=poseOrder[(poseOrder.indexOf(engine.pose)+1)%poseOrder.length];
  applyPose(next,true);
};
function resetView(){
  sfxAudio.play('ui_click');
  hideSnapHint();
  manorStandingView=null;
  zoomSlider.value=zoom2D=1;
  engine.setCarried(false);
  engine.resetView();
  scene3d?.resetView();
  chooseCamera('wide');
  syncPose();
}
$('resetViewBtn').onclick=resetView;
actor.addEventListener('dblclick',e=>{
  if(!engine.hit(e.clientX,e.clientY) && !(roomActive()&&scene3d.propAt(e.clientX,e.clientY))) resetView();
});
// The actor owns the full input surface. Only a miss at pointerdown can
// become a room click or orbit, even when the drag crosses a character.
actor.addEventListener('pointerdown',e=>{
  if(!e.isPrimary || e.button!==0 || engine.gesture || !roomActive() || scene3d.flight) return;
  const {clientX:x,clientY:y}=e;
  backgroundDrag={id:e.pointerId,x,y,yaw:scene3d.yaw,pitch:scene3d.pitch,door:scene3d.portalAt(x,y),prop:scene3d.hoverProp(x,y)};
  actor.setPointerCapture(e.pointerId);
});
function orbitMove(e){
  const g=backgroundDrag,dx=e.clientX-g.x,dy=e.clientY-g.y;
  if(!g.moved && Math.hypot(dx,dy)<8) return;
  g.moved=true;
  scene3d.hoverProp(null);
  actor.style.cursor='grabbing';
  const sensitivity=manorActive() ? 2.4 : -1.2;
  scene3d.orbit(g.yaw+dx*sensitivity/actor.clientWidth,g.pitch+dy/actor.clientHeight);
}
actor.addEventListener('pointermove',e=>{
  if(!e.isPrimary) return;
  if(engine.gesture){ scene3d?.hoverProp(null);return; }
  if(backgroundDrag){
    if(backgroundDrag.id===e.pointerId) orbitMove(e);
    return;
  }
  const hit=engine.hit(e.clientX,e.clientY);
  let prop;
  if(roomActive()&&!scene3d.flight){
    scene3d.setPointer(2*e.offsetX/actor.clientWidth-1,1-2*e.offsetY/actor.clientHeight);
    prop=scene3d.hoverProp(hit?null:e.clientX,e.clientY)||scene3d.portalAt(e.clientX,e.clientY);
  }
  actor.style.cursor=hit?'grab':prop?'pointer':roomActive()?'move':'';
});
function endBackgroundDrag(e){
  const g=backgroundDrag;
  if(!g || g.id!==e.pointerId) return;
  if(e.type==='pointerup' && roomActive()){
    orbitMove(e);
    const door=scene3d.portalAt(e.clientX,e.clientY);
    if(!g.moved && g.prop && !engine.hit(e.clientX,e.clientY) &&
       scene3d.hoverProp(e.clientX,e.clientY)===g.prop){
      const reaction=scene3d.pickProp(e.clientX,e.clientY);
      if(reaction?.doorTarget){
        sfxAudio.play(reaction.sfx);
        navigateToScene(reaction.doorTarget);
      }else if(reaction) localInteraction(reaction);
    }else if(!g.moved && door && door===g.door){
      sfxAudio.play('door_open');
      navigateToScene(door.target);
    }
  }
  backgroundDrag=null;
  actor.style.cursor='';
  if(actor.hasPointerCapture(e.pointerId)) actor.releasePointerCapture(e.pointerId);
}
for(const type of ['pointerup','pointercancel','lostpointercapture']) actor.addEventListener(type,endBackgroundDrag);
actor.addEventListener('pointerleave',()=>{
  scene3d?.setPointer(0,0);
  scene3d?.hoverProp(null);
});
document.addEventListener('visibilitychange',()=>{
  scene3d?.setEnabled(!document.hidden);
  if(document.hidden) cancelNavigation();
  syncManor();
  sfxAudio.setPaused(document.hidden);
});
window.addEventListener('pointerdown',()=>voice.enable(),true);
window.addEventListener('keydown',()=>voice.enable(),true);

function volume(value,mute){
  voice.setVolume(value,mute);
  $('volume').value=mute?0:value*100;
  const label=mute?'开启声音':'静音';
  $('muteBtn').title=label;
  $('muteBtn').setAttribute('aria-label',label);
  $('muteBtn').replaceChildren(icon(mute?'mute':'audio'));
}
$('muteBtn').onclick=()=>volume(voice.volume||.75,!voice.muted);
$('volume').oninput=e=>volume(e.target.value/100,e.target.value==='0');
$('ambienceToggle').checked=prefAmbience;
$('sfxToggle').checked=prefSfx;
$('ambienceToggle').onchange=e=>{
  const on=e.target.checked;
  sfxAudio.setAmbienceEnabled(on);
  try{ localStorage.setItem('stage_ambience',on?'1':'0'); }catch{}
};
$('sfxToggle').onchange=e=>{
  const on=e.target.checked;
  sfxAudio.setSfxEnabled(on);
  if(on) sfxAudio.play('ui_click');
  try{ localStorage.setItem('stage_sfx',on?'1':'0'); }catch{}
};
function replay(url){
  if(voice.muted) volume(voice.volume||.75,false);
  voice.enable();
  voice.play(url);
}
$('voice').onclick=()=>replay(latestAudio);

function collapse(closed){
  layout.classList.toggle('closed',closed);
  $('sidebar').inert=closed;
  const label=closed?'展开聊天':'收起聊天';
  $('collapse').title=label;
  $('collapse').setAttribute('aria-label',label);
  $('collapse').setAttribute('aria-expanded',String(!closed));
  actionBtn.setAttribute('aria-expanded',String(!closed && sidebar.dataset.tab==='studio'));
  if(!closed) requestAnimationFrame(()=>feed.scrollTop=feed.scrollHeight);
}
collapse(transparent||mobile.matches);
mobile.onchange=e=>collapse(transparent||e.matches);
$('collapse').onclick=()=>collapse(!layout.classList.contains('closed'));
$('drawerClose').onclick=()=>collapse(true);

function closeMenus(){
  $('scenes').hidden=true;
  $('scene').setAttribute('aria-expanded','false');
}
$('scene').onclick=()=>{
  const open=$('scenes').hidden;
  closeMenus();
  $('scenes').hidden=!open;
  $('scene').setAttribute('aria-expanded',String(open));
};
document.addEventListener('click',e=>{if(!e.target.closest('.pickers'))closeMenus()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenus()});
function menu(key,options,current){
  const list=$(key+'s');
  list.replaceChildren();
  for(const [value,label] of Object.entries(options)){
    const b=el('button','',label);
    b.dataset[key]=value;
    b.setAttribute('aria-pressed',String(current===value));
    b.onclick=()=>{
      closeMenus();
      if(value!==current) send('switch_'+key,{[key]:value});
    };
    list.append(b);
  }
}
function appearance(data){
  if(role!==data.role){
    role=data.role;
    stage.dataset.role=role;
    $('name').textContent=roles[role];
    $('role').querySelector('span').textContent=roles[role];
    $('role').querySelector('i').replaceWith(portrait(role));
    engine.setRole(role).catch(err=>{
      console.error(err);
      notify('角色资源加载失败，正在重试…');
      setTimeout(()=>{
        if(role===data.role) engine.setRole(data.role).catch(e=>console.error(e));
      },1500);
    });
  }
  if(scene!==data.scene){
    const prevScene=scene;
    scene=data.scene;
    stage.dataset.scene=scene;
    $('scene').querySelector('span').textContent=scenes[role][scene];
    menu('scene',scenes[role],scene);
    updateBackground();
    sfxAudio.setScene(scene);
    if(prevScene && !(role==='ruruka' && bgMode==='3d' && scene3d?.manor)) sfxAudio.play('scene_switch');
  }
  clearTimeout(emotionTimer);
  sessionEmotion=data.emotion;
  setEmotion(sessionEmotion);
}
function setEmotion(emotion){
  engine.expression=emotion;
  stage.dataset.emotion=emotion;
  scene3d?.setEmotion(emotion);
  $('mood').textContent=emotions[emotion];
  $('mood').prepend(icon(emotion==='thinking'?'moon':'flower'));
  for(const b of moodBtns) b.setAttribute('aria-pressed',String(b.dataset.mood===emotion));
}

function finish(){
  clearInterval(typing);
  engine.setSpeaking(false);
  $('line').textContent=lineText;
  $('line').scrollTop=0;
  $('finish').hidden=true;
}
$('finish').onclick=finish;
$('line').onclick=()=>{ if(!$('finish').hidden)finish() };
function dialogue(message,live){
  voice.stop();
  latestAudio=message?.audio_url;
  $('voice').hidden=!latestAudio;
  lineText=message?.text||(latestAudio?'「语音」':'…');
  clearInterval(typing);
  if(!live){finish();return}
  engine.setSpeaking(true);
  if(latestAudio) voice.play(latestAudio);
  const letters=Array.from(lineText),start=performance.now();
  $('line').textContent='';
  $('finish').hidden=false;
  typing=setInterval(()=>{
    const n=Math.ceil((performance.now()-start)/Math.min(42,6500/letters.length));
    if(n>=letters.length){finish();return}
    $('line').textContent=letters.slice(0,n).join('');
    $('line').scrollTop=$('line').scrollHeight;
  },30);
}

const clock=new Intl.DateTimeFormat('zh-CN',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function entry(msg){
  const bot=msg.type==='bot_perform',director=msg.source==='director',poke=msg.source==='poke';
  const web=msg.source==='web'||director;
  const cls=bot?'bot':director?'web director':web?'web':poke?'qq poke':'qq';
  const row=el('article','msg '+cls);
  row.dataset.source=msg.source;
  const avatar=bot?portrait(msg.role):el('div','avatar',director?'导':web?'我':'');
  if(!bot&&!web){
    const tone=msg.sender.codePointAt(0)%3;
    avatar.dataset.tone=tone;avatar.append(icon(['moon','flower','sparkle'][tone]));
  }
  const wrap=el('div','content'),meta=el('div','meta');
  const badgeText=director?'导演':web?'Web':poke?'戳一戳':'QQ';
  meta.append(el('span','sender',bot?roles[msg.role]:msg.sender),
    bot?el('span','emotion',emotions[msg.emotion]):el('span','badge',badgeText),
    el('time','',clock.format(msg.timestamp*1000)));
  const bubble=el('div','bubble',msg.text||'');
  if(Array.isArray(msg.images)&&msg.images.length){
    const grid=el('div','thumbs');
    for(const url of msg.images){
      const img=new Image();
      img.loading='lazy';
      img.alt='群聊图片';
      img.src=url;
      img.onclick=()=>{
        $('lightboxImg').src=url;
        if(!$('lightbox').open) $('lightbox').showModal();
      };
      grid.append(img);
    }
    bubble.append(grid);
  }
  if(msg.audio_url){
    const btn=el('button','replay','重播语音');
    btn.title='Replay';
    btn.prepend(icon('play'));
    btn.onclick=()=>replay(msg.audio_url);
    bubble.append(btn);
  }
  wrap.append(meta,bubble);row.append(avatar,wrap);
  return row;
}
let sessionLabels={};
function sessionLabel(sid){
  return (sid && sessionLabels[sid]) || sid || '等待会话';
}
function applyStageTitle(){
  const label=(active && sessionLabels[active]) || '';
  document.title=label ? label+' · Live2D 舞台' : '星幕 · Live2D 舞台';
  const heading=document.querySelector('#sidebar .top h1');
  if(heading) heading.textContent=label || 'QQ 会话';
}
function remember(sid){
  if(!sid) return;
  const existing=[...session.options].find(o=>o.value===sid);
  const label=sessionLabel(sid);
  if(existing){
    if(existing.textContent!==label) existing.textContent=label;
  }else{
    session.add(new Option(label,sid));
  }
}
function setState(data){
  if(data.session_labels && typeof data.session_labels==='object'){
    sessionLabels={...sessionLabels,...data.session_labels};
  }
  const switched=active!==data.active_session, roleChanged=role!==data.role;
  if(switched) setSyncMode('stage_only');
  active=data.active_session;
  session.replaceChildren();
  data.sessions.forEach(remember);
  if(!active) session.add(new Option('等待会话',''));
  session.value=active;
  applyStageTitle();
  appearance(data);
  const changed=switched || data.type==='init_state' ||
    history.at(-1)?.timestamp!==data.history.at(-1)?.timestamp;
  if(changed){
    history=data.history;
    syncEasel();
    feed.replaceChildren(...history.map(entry));
    feed.scrollTop=feed.scrollHeight;
  }
  if(changed||roleChanged){
    const last=history.findLast(m=>m.type==='bot_perform'&&m.role===role);
    dialogue(last,false);
  }
}
session.onchange=()=>send('select_session',{session:session.value});
function incoming(data){
  if(data.type==='error'){notify(data.message);return}
  if(data.type==='presence_self'){selfId=data.id;return}
  if(data.type==='presence_state'){
    if(!transparent) renderVisitors(data.visitors);
    return;
  }
  if(data.type==='session_state'||data.type==='init_state'){
    setState(data);
    if(data.type==='init_state'){delay=500;status('已连接',true);announce()}
    return;
  }
  remember(data.session);
  if(!active){active=data.session;session.value=active}
  if(data.session!==active) return;
  const changed=role!==data.role;
  appearance(data);
  if(data.type==='reaction'){
    voice.enable();
    sfxAudio.play('poke_'+(data.part||'cheek'));
    engine.jiggle(data.part);
    const msg=data.audio_url?data:{...data,audio_url:rurukaClip('poke_'+(data.part||'cheek'))};
    dialogue(msg,true);
    return;
  }
  if(data.type==='chat_message'||data.type==='bot_perform'){
    if(data.type==='chat_message') pulseVisitor(data);
    const bottom=feed.scrollHeight-feed.clientHeight-feed.scrollTop<80;
    history.push(data);
    if(data.type==='chat_message' && data.images?.length) syncEasel();
    feed.append(entry(data));
    if(history.length>80){history.shift();feed.firstElementChild.remove()}
    if(bottom||data.source==='web'||data.source==='director') feed.scrollTop=feed.scrollHeight;
    if(data.type==='bot_perform'){
      dialogue(data,true);
      if(role==='ruruka' && engine.pose==='stand'){
        const map={happy:'sway',shy:'shy',pout:'huff',angry:'huff',surprise:'hop'};
        if(map[data.emotion]) engine.playAction(map[data.emotion]);
      }
    }else if(changed) dialogue(null,false);
  }
}

function status(label,online=false){
  ready=online;
  if(!online) cancelNavigation();
  if(!online){selfId=null;renderVisitors([])}
  $('connection').textContent=label;
  $('connection').classList.toggle('online',online);
  $('send').disabled=!online;
}
function lock(){
  clearTimeout(reconnect);
  if(ws){ws.onclose=null;ws.close();ws=null}
  status('等待解锁');
  voice.stop();
  if(!$('unlock').open) $('unlock').showModal();
}
$('unlock').oncancel=e=>e.preventDefault();
$('auth').onsubmit=async e=>{
  e.preventDefault();
  const token=$('token').value;
  const btn=$('auth').querySelector('button');
  btn.disabled=true;
  try{
    const res=await fetch('/api/state?token='+encodeURIComponent(token));
    if(!res.ok){$('authError').textContent='访问令牌无效，请重试';return}
    document.cookie='stage_token='+encodeURIComponent(token)+'; Path=/; SameSite=Strict'+
      (location.protocol==='https:'?'; Secure':'');
    $('token').value='';
    $('authError').textContent='';
    $('unlock').close();
    connect();
  }catch{$('authError').textContent='连接失败，请稍后重试'}
  finally{btn.disabled=false}
};
function retry(){
  status('重新连接中');
  clearTimeout(reconnect);
  reconnect=setTimeout(connect,delay);
  delay=Math.min(delay*2,10000);
}
const standalonePokes={
  head:{emotion:'happy',sfx:'poke_head',voiceKey:'poke_head',text:'唔……呆毛要被摸乱啦，不过有点舒服呢。',burst:'stars'},
  cheek:{emotion:'shy',sfx:'poke_cheek',voiceKey:'poke_cheek',text:'唔哇、突然戳脸颊太犯规了吧……',burst:'petals'},
  body:{emotion:'happy',sfx:'poke_body',voiceKey:'poke_body',text:'嘿咻！要看我的魔杖轻盈一跳吗？',burst:'stars'},
  staff:{emotion:'happy',sfx:'poke_body',voiceKey:'prop_telescope',text:'魔杖的星屑正在闪闪发光呢……要一起念句小咒语吗？',burst:'stars'}
};
async function connect(){
  if(standalone){
    document.body.classList.add('standalone');
    document.title='森亜るるか · Live2D 舞台';
    const heading=document.querySelector('#sidebar .top h1');
    if(heading) heading.textContent='动作控制台';
    ready=true;
    appearance({role:'ruruka',scene:'library',emotion:'neutral'});
    setSidebarTab('studio');
    dialogue({text:'欢迎来到星夜宅邸！可以在右侧控制台试玩各种联动动作、四肢魔杖、五官微调，也可以直接拖拽我到桌后、画架或星夜樱庭哦。',emotion:'neutral'},false);
    return;
  }
  clearTimeout(reconnect);
  try{
    const health=await (await fetch('/api/health')).json();
    if(health.auth_required){
      if(!document.cookie.split('; ').some(v=>v.startsWith('stage_token='))) return lock();
      const state=await fetch('/api/state');
      if(state.status===401) return lock();
      if(!state.ok) return retry();
    }
    const scheme=location.protocol==='https:'?'wss:':'ws:';
    ws=new WebSocket(scheme+'//'+location.host+'/ws');
    ws.onmessage=e=>incoming(JSON.parse(e.data));
    ws.onclose=retry;
  }catch{retry()}
}
function send(type,fields){
  if(standalone){
    if(type==='switch_scene' && Object.hasOwn(scenes.ruruka,fields?.scene)){
      appearance({role:role||'ruruka',scene:fields.scene,emotion:sessionEmotion||'neutral'});
      return true;
    }
    if(type==='poke'){
      const part=fields?.part||'cheek';
      engine.jiggle(part);
      localInteraction({kind:part,...(standalonePokes[part]||standalonePokes.cheek)});
      return true;
    }
    return false;
  }
  if(!ready||ws?.readyState!==WebSocket.OPEN){notify('正在连接舞台，请稍候');return false}
  ws.send(JSON.stringify({type,...(active?{session:active}:{}),...fields}));
  return true;
}
$('composer').onsubmit=e=>{
  e.preventDefault();
  const text=$('text').value.trim();
  const sender_name=syncMode==='both'?$('nickname').value.trim():'';
  if(text && send('direct_chat',{text,sync_to_qq:syncMode!=='stage_only',sync_mode:syncMode,sender_name})){
    $('text').value='';
    $('text').focus();
  }
};
$('text').onkeydown=e=>{
  if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){
    e.preventDefault();$('composer').requestSubmit();
  }
};
const questions={
  library:'书签旁边那朵樱花，也是你夹进去的吗？',cabin:'木屋外面有萤火虫吗？',
  atelier:'今晚打算画什么？',study:'你最喜欢笔记里的哪一段？',
  courtyard:'今晚银河好亮，要一起用望远镜找星座吗？',
  salon:'换个角度想，会有不同的答案吗？',teahouse:'雪还在下，能再坐一会儿吗？'
};
for(const b of $('demo').children){
  b.onclick=async()=>{
    const kind=b.dataset.kind;
    const data={kind,session:active||'demo'};
    if(kind==='qq_msg') Object.assign(data,{sender:'星野',text:questions[scene]});
    try{
      const res=await fetch('/api/demo/simulate',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify(data)});
      if(res.status===401) return lock();
      if(!res.ok) notify('模拟请求失败');
    }catch{notify('舞台连接中断')}
  };
}
status('连接中');
connect();

