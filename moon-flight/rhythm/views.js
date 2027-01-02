import {stages,levels,cheerStamps,encoreStamps} from './charts.js'
import {award,windowSec} from './judge.js'

const keys=['D','F','J','K'],arrows=['←','↓','↑','→']
const cues={fox_taiko:'看鼓手举槌',sakura_fan:'看舞者起扇',street_band:'看乐师起手',star_duet:'看舞伴起步'}
const hints={
 sightsee:'星落到金环时按空格，或点画面。',
 festival:'按 D F J K 或方向键。遇到长尾星，按住到尾端。',
 orbit:'双星用两键齐按。鼠标点其中一颗即可。',
 encore:'跟着舞伴双押，在加速的尾奏中交替连打。'
}
const button=(id,title,cls='')=>`<button type="button" data-rhythm="${id}" class="${cls}">${title}</button>`
const stars=n=>n+' 枚印章 · '+(n<cheerStamps?'3 枚开应援烟花':n<encoreStamps?'6 枚开返场与合影':'应援烟花已点亮')
const format=n=>n.toLocaleString('zh-CN')
const clock=s=>Math.floor(s/60)+':'+String(Math.floor(s%60)).padStart(2,'0')
export const label=n=>(n>0?'+':'')+n+' ms'

function menu(ui){
 const {song,stamps,offset}=ui,{stage,level}=song
 const best=ui.best?.[stage]?.[level]
 const record=Number.isInteger(best?.score)&&['B','A','S'].includes(best.grade)?'最佳 '+best.grade+' · '+format(best.score):'初次登台'
 const duet=stage==='star_duet',locked=duet&&stamps<encoreStamps
 const places=stages.map(s=>{
  const [place,title]=s.name.split(' · ')
  return `<button type="button" data-stage="${s.id}" aria-pressed="${s.id===stage}">
    <small>${place} · ${clock(s.duration)}</small><b>${title}</b></button>`
 }).join('')
 const choices=Object.entries(levels).filter(([id])=>duet||id!=='encore').map(([id,title])=>
   `<button type="button" data-level="${id}" aria-pressed="${id===level}"${locked&&id==='encore'?' disabled':''}>${title}</button>`).join('')
 return `<div class="rhCard rhMenu">
  <div class="rhLine"><h3>选择舞台</h3><span>${stars(stamps)}</span></div>
  <div class="rhPlaces">${places}</div>
  <div class="rhLine"><h3>节拍难度</h3><span>${record}</span></div>
  <div class="rhChoices">${choices}</div>
  <p>${hints[level]}${locked?' 集齐 6 枚印章解锁返场和合影。':''}</p>
  <div class="rhTune">
   <label>延迟校准 <output>${label(offset)}</output><input type="range" min="-150" max="150" step="1" value="${offset}"></label>
   <div class="rhLine"><small>声音慢就往右调</small>${button('reset','归零')}${button('preview','试听四拍 <span aria-hidden="true" class="rhClicks"><i></i><i></i><i></i><i></i></span>')}</div>
  </div>
  <div role="status" class="rhMessage"></div>
  <div class="rhChoices rhBegin">${button('lesson',duet&&ui.actions.echo?'接窗边的 '+ui.actions.echo+' 下':'先跟一小节')}${button('start','开始演出','rhMain')}</div>
 </div>`
}

function answered(ui){
 const n=ui.round.counts.perfect+ui.round.counts.great,total=ui.lesson.notes.length
 const glass=ui.lesson.echo
 return `<div class="rhCard rhResult"><h3>${n===total?'合拍了！':'接住了 '+n+' / '+total+' 拍'}</h3>
 <p>${n===total?(glass?'鱼缸边的节奏，变成了我们俩的舞步。':'刚才那一小节，我们一起接上了。'):'先看对方亮起的星星，轮到你时按空格，或轻点画面。'}</p>
 <div class="rhLine"><span>练习不计分</span><span>接下来 · ${levels[ui.full.level]} ${clock(ui.full.duration)}</span></div>
 <div role="status" class="rhMessage"></div>
 ${button('start','开始完整演出','rhMain')}
 <div class="rhChoices">${button('lesson','再练一次')}${button('menu','换舞台')}</div></div>`
}
function playing({level,beats}){
 const single=level==='sightsee'
 const lanes=(single?['空格']:keys).map((k,i)=>
  `<button type="button" data-lane="${i}" aria-label="击拍 ${k}">
    <span class="rhTrack" aria-hidden="true"><span class="rhRing"></span></span>
    <span class="rhKey">${k}<small>${single?'轻点':arrows[i]}</small></span></button>`).join('')
 return `<div class="rhScore"><b>0</b><span></span><i></i></div>
   <div class="rhPlay${single?' rhSolo':''}">
    ${beats?`<div class="rhPhrase">${beats.map((_,i)=>'<i>✦</i>').join('')}</div>`:''}
    <div class="rhCue"><b></b><span></span></div>
    <div class="rhLanes">${lanes}</div>
   </div>`
}

function pause(){
 return `<div class="rhCard rhPause"><h3>演出暂停</h3>
  <p>准备好后接着演。中断的长音可以重新按住。</p>
  <div role="status" class="rhMessage"></div>
  ${button('resume','继续演出 <kbd>P</kbd>','rhMain')}
  <div class="rhChoices">${button('retry','从头再来')}${button('menu','重选曲目')}</div></div>`
}

function result(r){
 return `<div class="rhCard rhResult">
  <div class="rhSummary"><b>${r.score?r.grade:'♪'}</b><div><h3>${r.score?'演出谢幕':'观演结束'}</h3>
   <strong>${format(r.score)}</strong></div></div>
  <div class="rhLine"><span>精准率 ${(r.accuracy*100).toFixed(1)}%</span><span>最高连击 ${r.maxCombo}</span></div>
  <div class="rhStats"><span>PERFECT<b>${r.perfect}</b></span><span>GREAT<b>${r.great}</b></span><span>MISS<b>${r.miss}</b></span></div>
  <div role="status" class="rhMessage">正在记录演出…</div>
  ${button('retry','再演一次','rhMain')}
  <div class="rhChoices">${button('menu','重选曲目')}${button('tea','去茶寮')}${button('alley','去八番街')}</div>
 </div>`
}

export function savedMessage(r,ok,unlocked,fans){
 if(!r.score)return '下一次试试跟着金环击拍，命中后就能领取谢礼。'
 if(!ok)return '演出记录保存失败，本场谢礼未入账。'
 const {coins,stamps}=award(r.grade)
 return '星币 +'+coins+'　演出印章 +'+stamps+(fans?'　下次开店已有 '+fans+' 位观众预约':'')+(unlocked?'　已解锁双人舞返场和合影！':'')
}

export function panel(ui){
 const {stage,level,bpm,duration}=ui.song
 const {name,seal}=stages.find(s=>s.id===stage)
 const running=ui.phase==='playing'
 const content=running?playing(ui.song):ui.phase==='menu'?menu(ui):ui.phase==='paused'?pause():ui.phase==='answered'?answered(ui):result(ui.outcome)
 return `<div class="rhHead"><b>${seal}</b><div><small>${ui.lesson?'跟一小节':'同台演出'} · ${levels[level]} · ${clock(duration)} · ${Math.round(bpm)} BPM</small>
  <h2>${name}</h2></div></div>
  <nav aria-label="演出控制">${running?button('pause','暂停 <kbd>P</kbd>'):''}${button('exit','离场 <kbd>Esc</kbd>')}</nav>
  ${content}`
}

function text(el,value){
 if(el.textContent!==value)el.textContent=value
}
const lead=1.25
export class StarStrip{
 constructor(dock,song){
  this.song=song
  this.lanes=Array.from(dock.querySelectorAll('[data-lane]'))
  this.tracks=this.lanes.map(lane=>lane.querySelector('.rhTrack'))
  this.signal=dock.querySelector('.rhCue b')
  this.cue=dock.querySelector('.rhCue span')
  this.points=dock.querySelector('.rhScore b')
  this.remaining=dock.querySelector('.rhScore span')
  this.progress=dock.querySelector('.rhScore i')
  if(song.beats)this.beats=Array.from(dock.querySelectorAll('.rhPhrase i'))
  this.visible=new Map()
 }
 draw(state,round,pressed){
  const {time,countIn,hit,age,combo,score,duration}=state
  const {notes,first}=round,next=notes[first],single=this.lanes.length===1
  const flash=hit&&age>=0&&age<.32
  let heading=flash?hit.toUpperCase():countIn?String(countIn):combo+' 连击'
  let cue=cues[this.song.stage]
  if(!next)cue='谢幕'
  else if(next.head)cue='按住 '+keys[next.lane]+' 到星尾'
  else if(next.time-time<.4){
   const pair=notes[first+1]?.time===next.time&&!notes[first+1].done
   if(single)cue=next.time-time<=windowSec?'轮到你 · 空格':'准备 · 空格'
   else cue=pair?keys[next.lane]+' + '+keys[notes[first+1].lane]+' 同按':keys[next.lane]+(next.hold?' 长按':' 轻点')
  }else if(flash)cue=hit==='miss'?'跟上下一拍':combo+' 连击'
  const lesson=state.phrase
  if(lesson){
   const {lead,shared,bar,index,age,echo}=lesson
   if(!flash){
    heading=countIn?String(countIn):lead?'先看左边':bar===1?'轮到你':shared?'一起跳':'合拍练习'
    cue=lead?echo?'窗边的 '+echo+' 下':'先听，下一节再接':bar===1?'跟金环按空格':shared?'看看刚才的节奏':'收尾'
   }
   this.beats.forEach((el,i)=>{
    el.toggleAttribute('data-lit',i<=index)
    el.toggleAttribute('data-pulse',i===index&&age<.23)
   })
  }
  text(this.signal,heading)
  text(this.cue,cue)
  const signal=flash?hit:''
  if(this.signal.dataset.hit!==signal)this.signal.dataset.hit=signal
  if(this.score!==score){
   this.score=score
   text(this.points,lesson?'练习 '+(state.perfect+state.great)+' / '+lesson.beats.length:format(score))
  }
  text(this.remaining,clock(Math.ceil(duration-Math.max(time,0))))
  this.progress.style.transform='scaleX('+Math.max(0,time/duration)+')'
  for(const [i,el] of this.lanes.entries()){
   const last=round.recent[i]
   const result=last&&time>=last.time&&time-last.time<.27?last.hit:''
   el.toggleAttribute('data-down',pressed.has(i))
   if(el.dataset.hit!==result)el.dataset.hit=result
  }
  for(const [n,mark] of this.visible){
   if(n.done){mark.remove();this.visible.delete(n)}
  }
  for(let i=first;i<notes.length;i++){
   const n=notes[i],delta=n.time-time
   if(delta>lead)break
   if(n.done)continue
   let mark=this.visible.get(n)
   if(!mark){
    const track=this.tracks[n.lane]
    mark=track.ownerDocument.createElement('span')
    const pair=notes[i-1]?.time===n.time||notes[i+1]?.time===n.time
    mark.className='rhStar'+(pair?' rhPair':'')+(n.hold?' rhLong':'')
    track.append(mark)
    this.visible.set(n,mark)
   }
   const distance=n.head?0:delta
   mark.toggleAttribute('data-ready',distance<=windowSec)
   mark.style.transform='translateY('+(80-80*distance/lead)+'%)'
   if(n.hold)mark.style.setProperty('--tail',80*(n.hold+Math.min(0,delta))/lead+'%')
  }
 }
}
