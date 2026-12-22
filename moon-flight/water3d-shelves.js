import {items,item,storeGardenTool} from './water3d-items.js'
import {byId,stages,mission,progressText} from './water3d-stages.js'
import {destination} from './water3d-wayfinding.js'
import {heading,wrap} from './water3d-guns.js'
import {distance} from './water3d-path.js'
import {sound} from './water3d-sound.js'
const $=id=>document.getElementById(id)
export function shelves(selection,save,select){
 const menu=$('picker'),setup=$('setup')
 function done(){
  menu.hidden=true;setup.hidden=false
 }
 function page(story){
  setup.hidden=true;menu.hidden=false
  $('routes').hidden=!story;$('itemShelf').hidden=story
  $('shelfTitle').textContent=story?'霞樱汀 · 选关':'选一件随身道具'
  $('shelfNote').textContent=story?(save.durable?'★ 越少让对手得分，星星越多。':'进度仅在本次打开期间保留。'):'每局携带一件，使用后需等待冷却。'
  menu.scrollTop=0
 }
 function chapters(){
  const root=$('routes')
  root.replaceChildren()
  for(const [i,c] of stages.entries()){
   const n=save.stars(c.id),locked=!save.open(c.id)
   const b=document.createElement('button')
   b.dataset.stage=c.id;b.disabled=locked
   b.innerHTML='<span>0'+(i+1)+'</span><b>'+c.title+'</b><em></em><small>'+c.place+'</small>'
   b.querySelector('em').textContent=locked?'未解锁':n?'★'.repeat(n):c.id===save.resume?(i?'继续':'出发'):'可挑战'
   b.setAttribute('aria-pressed',save.resume===c.id)
   b.onclick=()=>{if(!save.open(c.id))return;select(c.id);done();sound('join')}
   root.append(b)
  }
  page(true)
 }
 $('journey').onclick=chapters
 $('shelfBack').onclick=done
 $('chooseItem').onclick=()=>{
  const root=$('itemShelf')
  root.replaceChildren()
  for(const i of [...items,{id:null,name:'不携带',hint:''}]){
   const b=document.createElement('button')
   b.dataset.item=i.id||'none'
   b.innerHTML='<b>'+i.name+'</b><em>'+(i.cd?i.cd+' 秒':'')+'</em><small>'+i.hint+'</small>'
   b.setAttribute('aria-pressed',selection.tool===i.id)
   b.onclick=()=>{selection.tool=i.id;storeGardenTool(i.id);select(selection.stage);done();sound('tap')}
   root.append(b)
  }
  page(false)
 }
 function show(){
  const c=byId(selection.stage),carried=item(selection.tool)
  $('carry').textContent=carried?.name||'不携带'
  $('journey').setAttribute('aria-pressed',!!c)
  $('journey').lastChild.textContent=c?c.title:save.stars('bamboo')?'续玩':'5 关'
  $('brief').hidden=!c;$('freeTips').hidden=!!c
  $('target').textContent=c?(c.duel?'单挑':'组队'):'先得 '+(selection.ally?12:8)+' 分获胜'
  $('start').textContent=c?'挑战 · '+c.title:selection.ally?'开始组队战':'开始单挑'
  if(c)$('brief').textContent=c.intro
 }
 return {show,chapters,done}
}
export function stageHud(s,touch){
 const tr=s.trial,points=tr?.points,i=s.players[0].item
 $('goal').textContent=tr?(points?'先到 8 星':tr.level.title):'先到 '+s.goal+' 分'
 $('blueLabel').textContent=tr&&!points?'进度':'我方'
 $('pinkLabel').textContent=tr&&!points?'失守':'对方'
 $('guide').firstElementChild.textContent=tr?tr.level.intro:'移动或喷水后开战'
 if(tr)$('guide').lastElementChild.textContent=tr.id==='bamboo'?(touch()?'按住喷水，点引路去竹泉':'空格喷水，按 G 引路，水边按 R') : tr.level.tip
 $('power').hidden=!i
 $('task').hidden=!tr
 return (angle,guide,water)=>{
  const p=s.players[0],m=mission(s)
  const dest=s.trail||destination(s)
  const button=$('route'),needle=$('bearing')
  $('blue').textContent=tr?points?points[0]:progressText(s):s.score[0]
  $('pink').textContent=tr?points?points[1]:s.score[1]+'/'+s.goal:s.score[1]
  $('points').dataset.trial=!!tr
  const dry=!p.water&&!m?.draw
  $('task').hidden=(!m&&!dest)||!!p.fill||!!water&&(dry||m?.draw&&m.here)
  if(m||dest){
   const target=s.trail?.plan?.route?.[0]||(!p.water&&!m?.draw?guide?.route[0]:m?.point)
   const source=guide?guide.name+' '+Math.ceil(guide.d)+'米':'去水边'
   let msg=dry?source:m?.text||'找水'
   if(!dry&&m?.escort&&s.trail&&tr.here&&!tr.stopper)msg='护送花灯中'
   if(p.snare>0)msg='缚足 · 冲刺挣脱'
   needle.hidden=!target||!dry&&m?.here&&!s.trail
   if(target){
    needle.style.transform='rotate('+wrap(heading(p,target)-angle)+'rad)'
    if(!m?.here&&m?.point&&p.water&&!s.trail)msg+=' '+Math.ceil(distance(p,m.point))+'米'
   }
   $('action').textContent=msg
   button.hidden=!dest
   button.textContent=(touch()?'':'G ')+(s.trail?'停步':'引路')
   button.setAttribute('aria-pressed',!!s.trail)
  }
  if(i){
   const el=$('power')
   const suffix=p.charge?' '+Math.ceil(p.charge)+'s':''
   el.textContent=(touch()||p.charge?'':'E ')+i.name+suffix
   el.disabled=!!p.charge||!!p.fill
  }
 }
}
