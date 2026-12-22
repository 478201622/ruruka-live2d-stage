import {stages,items,itemById,saveKey,loadStory,recordStage,stageOpen,available,readSlots,storeSlots} from './splash-stages.js'
import {kits,guests,lineUp,nearWater} from './splash-rules.js'
import {objective,equip,debrief,waterTask,wantsWater,stealTime} from './splash-quest.js'
import {cardArt,guest} from './splash-ink.js'
import {iconArt,miniature} from './splash-lights.js'

const el=id=>document.getElementById(id)
const stars=n=>'★'.repeat(n)+'☆'.repeat(3-n)
const num=n=>String(n+1).padStart(2,'0')
const keys=['Q','F']
function label(id,value){
 const node=el(id)
 if(node.textContent!==value)node.textContent=value
}
function smallIcon(id){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=106
 iconArt(canvas,id)
 return canvas
}
function merge(a,b){
 for(const s of stages){
  const n=b.best[s.id]||0
  if(n>(a.best[s.id]||0))a.best[s.id]=n
  if(b.tides[s.id])a.tides[s.id]=true
 }
 return a
}
function readSave(){
 try{return loadStory(localStorage.getItem(saveKey))}
 catch{return loadStory(null)}
}
function writeSave(p){
 try{
  const old=localStorage.getItem(saveKey)
  // Leave an unknown version or damaged data intact. Play continues in RAM.
  if(old!==null&&JSON.parse(old)?.version!==1)return false
  localStorage.setItem(saveKey,JSON.stringify(p))
  return true
 }catch{return false}
}
// The campaign owns only its own versioned record. The canvas, URL,
// previews and mode switch cannot dispatch a chapter completion.
export function storyPanel({start,back,pick,move,use,sound}){
 let profile=readSave(),index=profile.last,kit=profile.kit,ally=profile.ally,tide=false
 let slots=readSlots(profile),reported=null,saved=true,unlocked='',editing=null
 const buttons=stages.map((s,i)=>{
  const b=document.createElement('button')
  b.type='button';b.dataset.stage=i
  b.innerHTML='<canvas width="520" height="290"></canvas><span class="stamp">'+num(i)+'</span>'+
   '<span class="sceneName">'+s.name+'</span><small></small>'
  b.onclick=()=>{index=i;tide=false;refresh();sound.play('pick')}
  miniature(b.querySelector('canvas'),i)
  el('stages').append(b)
  return b
 })
 function choices(){
  const gun=el('kitPick'),partner=el('allyPick'),friend=index<2?1:ally
  gun.querySelector('span').innerHTML='<small>水枪 · 点击换</small>'+kits[kit].name
  gun.title=kits[kit].bonus+' · 满水 '+kits[kit].tank+' 发'
  const ctx=gun.querySelector('canvas').getContext('2d')
  ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,172,90)
  cardArt(ctx,kit)
  partner.disabled=index<2
  partner.querySelector('span').innerHTML='<small>'+(index<2?'单挑对手':'队友 · 点击换')+'</small>'+guests[friend].name
  const a=lineUp(kit,index<2?0:ally)[friend]
  const c=partner.querySelector('canvas').getContext('2d')
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,124,104)
  c.translate(56,98);guest(c,{...a,look:0,smile:1},1,0,true)
  const row=el('slots')
  row.replaceChildren()
  for(const id of slots){
   const piece=document.createElement('span')
   piece.append(smallIcon(id),itemById[id].name)
   row.append(piece)
  }
  if(!slots.length)row.textContent='轻装上阵'
 }
 function refresh(){
  const limit=stageOpen(profile),s=stages[index],cleared=!!profile.best[s.id],locked=index>limit
  buttons.forEach((b,i)=>{
   const a=stages[i],medal=profile.best[a.id]||0
   b.setAttribute('aria-pressed',i===index)
   const reverse=i===index&&tide
   if((b.dataset.tide==='true')!==reverse){
    b.dataset.tide=reverse;miniature(b.querySelector('canvas'),i,reverse)
   }
   b.dataset.locked=i>limit
   b.querySelector('small').textContent=i>limit?'未解锁':medal?(profile.tides[a.id]?'潮 · ':'')+stars(medal):'可挑战'
   b.setAttribute('aria-label',num(i)+' '+a.name+' '+b.querySelector('small').textContent)
  })
  label('collection','★ '+Object.values(profile.best).reduce((a,b)=>a+b,0)+' / 18')
  label('stageNo','第 '+num(index)+' 关　·　'+s.short)
  label('stageName',s.name)
  label('task',tide?s.twist:s.hint)
  el('bonus').innerHTML='<span>★ 红队至多得 '+s.par+' 分</span><span>★ '+s.challenge+'</span>'
  el('tide').hidden=!cleared
  el('tide').setAttribute('aria-pressed',tide)
  label('tide',tide?'逆潮开启':'试试逆潮')
  label('launch',locked?'先去第 '+num(limit)+' 关':(tide?'逆潮挑战':cleared?'再闯一次':'出发')+'　›')
  label('clue',locked?'先通过上一关，即可解锁本关。':tide?'半箱水出发，红队提速。红队拿到 '+Math.max(4,s.cap-3)+' 分就输了。':
   (index<items.length-1?'过关解锁「'+items[index+1].name+'」　·　':'')+'通关得一星，完成两项挑战可得三星。')
  choices();pick(index)
 }
 function open(i){
  profile=merge(profile,readSave())
  if(i!==undefined)index=Math.min(stageOpen(profile),Math.max(0,i))
  if(!profile.best[stages[index].id])tide=false
  el('story').hidden=false
  el('story').scrollTop=0
  refresh()
 }
 el('free').onclick=back
 el('tide').onclick=()=>{tide=!tide;sound.play('join');refresh()}
 el('kitPick').onclick=()=>{kit=(kit+1)%kits.length;sound.play('pick');choices()}
 el('allyPick').onclick=()=>{ally=ally%3+1;sound.play('join');choices()}
 function launch(){
  if(index>stageOpen(profile)){index=stageOpen(profile);tide=false;refresh();return}
  el('story').hidden=true
  start(index,{kit,ally:index<2?0:ally,tide,slots:slots.filter(id=>available(profile).includes(id))})
 }
 el('launch').onclick=launch
 el('nextStage').onclick=()=>{
  if(index+1<stages.length){index++;tide=false;launch()}
  else{tide=true;launch()}
 }
 function inventory(){
  const canUse=available(profile)
  const hint=editing?'暂停时可以换，已用次数保留。':'点道具装上或卸下，最多带两件。'
  label('bagTip',hint+'　'+slots.length+' / 2')
  const list=el('items')
  list.replaceChildren()
  items.forEach((item,i)=>{
   const id=item.id,k=slots.indexOf(id)
   const b=document.createElement('button')
   b.disabled=!canUse.includes(id)
   b.dataset.item=id;b.setAttribute('aria-pressed',k>=0)
   const left=editing?editing.quest.stock[id]:item.uses
   const tag=b.disabled?'过第 '+num(i-1)+' 关解锁':(k>=0?keys[k]+' · ':'')+'余 '+left+' 次'
   b.innerHTML='<span><b>'+item.name+'</b><em>'+tag+'</em><small>'+item.help+'</small></span>'
   b.prepend(smallIcon(id))
   b.onclick=()=>{
    if(k>=0)slots.splice(k,1)
    else if(slots.length===2){label('bagTip','已带两件。先点一件卸下，再换新的。');return}
    else slots.push(id)
    storeSlots(slots,profile)
    sound.play('pick')
    inventory()
    list.children[i].focus({preventScroll:true})
   }
   list.append(b)
  })
 }
 function bag(g){
  editing=g
  inventory()
  el('pouch').showModal()
  el('pouch').scrollTop=0
 }
 el('pouch').onclose=()=>{
  if(editing){equip(editing,slots);dock(editing)}
  editing=null;choices()
 }
 el('packed').onclick=()=>el('pouch').close()
 el('kitBag').onclick=()=>bag(null)
 function dock(g){
  const row=el('gearDock')
  row.replaceChildren()
  g.quest.slots.forEach((id,i)=>{
   const item=itemById[id],b=document.createElement('button')
   b.dataset.slot=i;b.title=keys[i]+' · '+item.name+'　'+item.help
   b.setAttribute('aria-label',b.title)
   b.innerHTML='<span><b>'+item.short+'</b><small></small></span>'
   b.prepend(smallIcon(id));b.onclick=()=>{use(i);b.blur()}
   row.append(b)
  })
  row.hidden=!g.quest.slots.length
 }
 el('mission').onclick=()=>{move();el('mission').blur()}
 function hud(g,pad){
  const q=g.quest,goal=objective(g),p=g.players[0]
  const danger=g.goal-g.goals[1]<=3,water=waterTask(g)
  const close=goal.point&&Math.hypot(goal.point.x-p.x,goal.point.y-p.y)<=goal.radius
  const together=q.tide&&q.task==='duo'&&!g.teamwork
  const going=water?nearWater(p)<0||!wantsWater(g,nearWater(p)):!close&&goal.point
  label('step',q.step+'/'+q.steps)
  label('missionTitle',g.winner===0?'关卡完成':goal.title)
  const marked=goal.awaitingAssist&&g.signal
  label('reach',marked?'夹击 ◆ '+guests[g.signal.on].name:together?(pad?'点此夹击':'点此夹击 · E'):going?(pad?'点这里靠近':'点击靠近 · T'):water?'停下取水':q.task==='escort'?'跟车前进':q.stalled?'先清场':close?'已到达':pad?'按住喷水':'按住空格喷水')
  label('limit','红队 '+g.goals[1]+'/'+g.goal)
  const b=el('mission')
  b.style.setProperty('--done',100*goal.fraction+'%')
  b.dataset.danger=danger
  el('limit').style.setProperty('--steal',100*q.steal/stealTime+'%')
  b.dataset.move=together||!!going
  b.setAttribute('aria-label',goal.title+'，'+goal.help+'，红队 '+g.goals[1]+' 分，达到 '+g.goal+' 分失败')
  const buttons=el('gearDock').children
  q.slots.forEach((id,i)=>{
   const btn=buttons[i],busy=q.effects[id]
   if(!btn)return
   const tag=busy?(id==='surge'?'已蓄力':(busy/60).toFixed(1)+'s'):(pad?'':keys[i]+' ')+'×'+q.stock[id]
   btn.dataset.active=!!busy
   btn.disabled=!busy&&!q.stock[id]
   const text=btn.querySelector('small')
   if(text.textContent!==tag)text.textContent=tag
  })
  return goal
 }
 function report(g){
  if(g.winner!==0||g===reported)return
  reported=g
  const {index,tide}=g.quest,s=stages[index],{stars}=debrief(g)
  const current=merge(profile,readSave()),first=!current.best[s.id]
  profile=recordStage(current,{index,stars,tide,kit,ally,slots})
  saved=writeSave(profile)
  unlocked=first&&items[index+1]?'获得「'+items[index+1].name+'」 · 下一关已开放':first?'六盏灯都已点亮，逆潮挑战开放':'最佳 '+profile.best[s.id]+' 星'
  window.dispatchEvent(new CustomEvent('moon:clear',{detail:{mode:'splash',id:s.id,title:s.name,stars}}))
 }
 function summary(g,done,pad){
  const q=g.quest,s=stages[q.index],won=g.winner===0,d=debrief(g),p=g.players[0]
  label('kicker','第 '+num(q.index)+' 关 · '+s.name+(q.tide?' · 逆潮':''))
  label('result',done?(won?(q.index===stages.length-1?'巡灯夜圆满！':'花灯亮了！'):'这回红队抢先了'):'歇一会儿')
  label('points',done?(won?stars(d.stars):d.progress):objective(g).title)
  el('points').dataset.medal=done&&won
  el('stats').innerHTML='<div>命中 '+p.score+' · 取水 '+p.refills+'</div><div>红队 '+g.goals[1]+' / '+g.goal+'</div>'
  if(done){
   const checks=(d.economical?'✓':'◇')+' 红队至多 '+s.par+' 分　'+(d.bonus?'✓':'◇')+' '+d.meter
   const info=won?checks+'\n'+unlocked+(saved?'':'\n浏览器未能保存，进度仅在本页有效。'):
    d.causes+'\n'+d.advice
   label('remark',info)
  }else{
   label('remark',(q.tide?s.twist:s.hint)+'\n'+(pad?'点金圈靠近，按住右侧喷水。':'WASD 移动，空格喷水，T 靠近目标。')+
    (pad?'点水滴靠近，停下取水。':'水边按 R 取水，道具按 Q 或 F。')+'\n红队拿到 '+g.goal+' 分就会失败。\n争星 · 红队至多 '+s.par+' 分 · '+d.meter)
  }
  el('packNow').hidden=done
  el('packNow').onclick=()=>bag(g)
  el('nextStage').hidden=!done||!won||q.index===stages.length-1&&q.tide
  label('nextStage',q.index===stages.length-1?'试试逆潮':'下一关')
  label('again',won?'再玩一次':'重试本关')
  el('again').classList.toggle('primary',el('nextStage').hidden)
  label('change','选关')
  el('again').hidden=!done;el('resume').hidden=done
  el(!done?'resume':el('nextStage').hidden?'again':'nextStage').focus({preventScroll:true})
 }
 return {open,dock,hud,report,summary,launch,
  get selected(){return index}
 }
}
