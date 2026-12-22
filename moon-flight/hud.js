import {icon as I,art} from './foil.js'
import {moonSeal} from './tarot-art.js'
import {flightCard} from './tarot.js'
import {cards,devices,dist,resonance,clamp,wrap,angle} from './sim.js'
import {project} from './sky.js'
const pad=n=>String(n).padStart(2,'0')
export const el=id=>document.getElementById(id)
const act=(key,label,cls='',svg=key,k='')=>`<button type="button" id="${key}" class="${cls}" aria-label="${label}" title="${label}${k?'  ['+k+']':''}">${I(svg,20)}</button>`
const num=(sign,v)=>(v>0?sign:'')+Math.round(v)
const show=(key,on)=>el(key).hidden=!on
const fill=(key,str)=>{el(key).innerHTML=str}
export function lay(stage){
 stage.innerHTML=`
 <canvas id="world" tabindex="0" aria-label="飞行场景，按顺序飞近光环，按 F 瞄准地标，拖动调整航向，空手时点击角色互动"></canvas>
 <div class="vignette"></div>
 <div id="hud" data-state="plan">
  <header>
   <div class="leftInfo">
    <button id="chart" title="切换航线或重新发牌"><img class="crest" alt="" src="${moonSeal()}"><span><small>月读星轨</small><strong id="course"></strong></span>${I('down',16)}</button>
    <button id="goal" title="瞄准下一站  [F]"></button>
   </div>
   <div id="stats" class="glass" aria-label="航线进度" aria-live="polite"></div>
   <nav class="utility">
    ${act('undo','撤回上次飞行','circle','undo','Z')}
    ${act('replay','回放整段航线','circle','replay','R')}
    ${act('sound','声音','circle')}
    ${act('help','玩法与按键','circle','help','H')}
    <a id="studio" class="circle" href="?atelier=1" title="白色形态 · 立体模型和 26 层立绘" aria-label="查看白色形态"><img alt="" src="model/portrait.png"></a>
   </nav>
  </header>
  <div id="nightEntries">
    <button id="free" title="返回自由飞行" aria-label="自由飞行">${I('plane',18)}<span>自由飞行</span></button>
   <button id="walk" title="在月读漫步  [B]" aria-label="漫步">${I('walk',18)}<span>漫步</span></button>
   <button id="photo" title="拍下此刻  [P]" aria-label="摄影">${I('camera',18)}<span>摄影</span></button>
  </div>
  <div class="planOnly" id="controls">
   <div class="focusTag" id="marker"></div>
   <div id="steer">
    <button id="overview" class="circle" title="俯视规划  [V]">${I('map',21)}<small>俯视</small></button>
    <button id="home" class="circle" title="瞄准下一站  [F]">${I('aim',22)}<small>瞄准</small></button>
    <button id="targets" class="circle" title="查看地标与星铃  [Tab]">${I('spark',20)}<small>目标</small></button>
   </div>
   <div class="incline glass" id="readout">
    <button id="higher" title="抬高航向">${I('up',19)}</button><span id="pitch"></span><button id="lower" title="降低航向">${I('down',19)}</button>
   </div>
   <div id="guide"></div>
   <div id="deviceTuner" class="glass" hidden>
    <div><b id="deviceLabel"></b><button id="compare" aria-pressed="false" title="对比本段不放机关时的结果">对照</button><button id="unset" title="移除机关">${I('close',17)}</button></div>
    <span id="machineTip"></span><div id="compareHint" hidden></div>
    <div class="rangeRow"><span>早</span><input id="timing" aria-label="机关触发位置" type="range" min="16" max="84" step="1" value="43"><span>晚</span></div>
   </div>
   <footer>
    <section id="mechanisms">
     <div class="sectionLabel">${I('spark',17)} 可选机关</div>
     <div id="stock">${Object.entries(devices).map(([k,v])=>`<button class="device" data-device="${k}" style="--color:${v.color}" title="${v.name} · ${v.tip}">${art(k)}<b>${v.name}</b><span></span></button>`).join('')}</div>
    </section>
    <section id="deck">
     <div id="forecast" aria-live="polite"></div>
     <div id="cards"></div>
    </section>
    <section id="commit">
     <button id="link"></button>
     <button id="launch" class="primary"></button>
    </section>
   </footer>
  </div>
  <div id="cinema">
   <div id="filmLabel"></div>
   <div id="filmControl" class="glass">
    ${act('pause','暂停或继续','','pause','空格')}<span class="track"><i id="filmLine"></i></span>
    <button id="faster" title="播放速度">1×</button>
    <button id="stop" title="结束回放或完成飞行"></button>
   </div>
  </div>
  <div id="streak" role="status"></div>
  <div id="caption" role="status" hidden></div>
  <div id="toast" role="status"></div>
 </div>
 <dialog id="modal" aria-labelledby="heading"><div id="sheet"></div></dialog>`
}
export function header(r,sound){
 const b=r.board
 fill('course',b.course.name)
 el('sound').classList.toggle('muted',!sound.enabled)
 el('sound').title=sound.enabled?'关闭声音  [M]':'开启声音  [M]'
 fill('sound',I(sound.enabled?'sound':'mute',20))
 el('sound').setAttribute('aria-pressed',sound.enabled)
}
function progress(board,reached,confirmed=reached){
 const bar=el('stats'),key=[board.id,reached,confirmed].join('/')
 if(bar.dataset.step===key)return
 bar.dataset.step=key
 bar.innerHTML=board.stops.map(({name},i)=>{
   const passed=i<confirmed,preview=i<reached&&!passed,active=i===reached
   const state=passed?'passed':preview?'predicted':active?'next':''
   const label=passed?'已抵达':preview?'预计抵达':active?'下一站':'待抵达'
   return '<span class="'+state+'" aria-label="'+name+'，'+label+'"'+(active?' aria-current="step"':'')+'><b>'+
     (passed?I('check',13):i+1)+'</b>'+name+'</span>'
 }).join('<i></i>')
}
function hint(race,tip){
 const {lead,r,base,next}=race
 if(!race.playable)return '前方受阻，拖动转向或撤回上一段'
 if(r.blocked)return '红叉处会停下，抬高航向或换一张牌'
 if(r.detour)return '直线受阻，已标出一条绕行路线'
 if(r.after.status==='won')return '飞到'+next.name+'，完成整条航线'
 if(lead)return r.pair?r.pair.name+'连飞 · '+r.pair.tip:'从预计落点继续飞向'+next.name
 if(tip)return tip
 if(base.turn===0&&r.advanced)return '飞近金色光环就算到达，星铃可沿途加分'
 if(r.advanced)return '这一手可以抵达'+next.name
 if(dist(r.after.p,next.p)>=dist(base.p,next.p))return '正在远离'+next.name+'，点「瞄准」回到航线'
 return '继续飞向'+next.name+'，也可以接一张连飞'
}
export function planning(race,overview,tip='',compare=false){
 const {base,s,board,m,lead,r}=race
 el('hud').dataset.state=race.done?'done':'plan'
 progress(board,base.reached,s.reached)
 const next=race.next
 if(next){
   const yaw=wrap(angle(base.p,next.p)-m.yaw)
   const direction=r.detour?'绕行至':Math.abs(yaw)<12?'瞄准':(yaw<0?'向左':'向右')+Math.round(Math.abs(yaw))+'° · '
   fill('goal',I('aim',15)+(lead?'预计 · ':'')+direction+next.name+'　'+dist(base.p,next.p).toFixed(1)+' m')
 }else fill('goal','全程完成')
 el('undo').disabled=!lead&&!race.history.length;el('replay').disabled=!race.history.length
 if(race.done)return
 const deck=el('cards')
 if(deck.dataset.hand!==race.hand.join()){
   deck.dataset.hand=race.hand.join()
   deck.innerHTML=race.hand.map((id,i)=>flightCard(id,i,true)).join('')
 }
 for(const e of deck.children){
   e.setAttribute('aria-pressed',e.dataset.card===m.card)
   const pair=lead?resonance(base,{card:e.dataset.card},true):null
   e.querySelector('small').textContent=pair?pair.name+'连飞':cards[e.dataset.card].verb+' · '+cards[e.dataset.card].range+' m'
 }
 for(const e of el('stock').children){
   const k=e.dataset.device
   e.setAttribute('aria-pressed',m.device===k);e.disabled=base.stock[k]===0
   e.querySelector('span').textContent=base.stock[k]
 }
 el('overview').setAttribute('aria-pressed',overview)
 el('overview').querySelector('small').textContent=overview?'跟随':'俯视'
 el('pitch').textContent=num('+',m.pitch)+'°'
 show('deviceTuner',!!m.device)
 if(m.device){
   el('timing').value=Math.round(m.at*100)
   el('deviceTuner').style.setProperty('--color',devices[m.device].color)
   el('deviceLabel').textContent=devices[m.device].name+'　'+Math.round(m.at*100)+'%'
   el('machineTip').textContent=devices[m.device].tip
   el('compare').setAttribute('aria-pressed',compare)
   el('compare').textContent=compare?'收起':'对照'
   show('compareHint',compare)
   if(compare){
     const ref=race.baseline,diff=r.total-ref.total,hit=r.hits.length-ref.hits.length
     const plus=n=>n>0?'+':''
     el('compareHint').textContent='本段变化　'+plus(diff)+diff.toFixed(1)+' m　'+plus(hit)+hit+' 铃'+(ref.blocked&&!r.blocked?'　已绕开障碍':'')
   }
 }
 const ready=race.playable,won=r.after.status==='won'
 el('launch').disabled=!ready
 fill('launch',I('plane',24)+(lead?'连飞':ready?'起飞':'受阻')+'<kbd>空格</kbd>')
 el('link').disabled=!lead&&!race.mayLink
 fill('link',lead?I('back',17)+' 改首张 · '+cards[lead.move.card].name:I('link',17)+' 接一张<kbd>C</kbd>')
 const hits=r.after.found.length-s.found.length,score=r.after.score-s.score
 const gain=r.after.distance-s.distance
 const prefix=lead?cards[lead.move.card].name+' ＋ '+cards[m.card].name:cards[m.card].name
 const reached=r.after.reached-s.reached
 const note=r.blocked?'将碰撞':won?'完成航线':reached?'可达 '+reached+' 站':r.skim?'掠水':''
 fill('forecast',`<span>${prefix}</span><i></i><span>${gain.toFixed(1)} m</span>${hits?'<span class="gold">'+I('star',14)+' × '+hits+'</span>':''}${score?'<b>+'+score+'</b>':''}${note?'<strong>'+note+'</strong>':''}`)
 el('forecast').classList.toggle('danger',!!r.blocked)
 el('guide').textContent=compare&&race.baseline?
   (m.device==='magnet'?'不放机关时可取 '+race.baseline.hits.length+' 枚，放置后可取 '+r.hits.length+' 枚':'白色虚线是本段不放机关时的轨迹'):hint(race,tip)
 el('guide').classList.toggle('issue',!!r.blocked)
}
export function marker(race,v,f){
 const m=el('marker'),r=race.r
 if(race.done||f.travel||!v){m.hidden=true;return}
 const hit=race.target||race.next
 const target=r.blocked||hit.p
 const q=project(v,target),w=innerWidth,h=innerHeight
 const d=dist(r.before.p,target)
 if(!q||q.d<1||q.x<78||q.x>w-71||q.y<80||q.y>h*.78||(w<=680&&h>480&&!r.blocked&&hit===race.next)){m.hidden=true;return}
 let text=r.blocked?'避障点':hit.id===-1?hit.name:'星铃'
 if(r.hits.includes(hit.id)&&!r.blocked)text='取铃'
 m.hidden=false
 m.className='focusTag'+(r.blocked?' danger':'')
 const offset=clamp(h/q.d*(hit.id===-1?3.55:1.1),28,111)
 const label=text+'　'+d.toFixed(1)+' m'
 const width=Math.min(154,Math.ceil(label.length*11)+18)
 const x=clamp(q.x+offset+width>w-65?q.x-offset-width:q.x+offset,65,w-width-65)
 m.style.transform='translate3d('+Math.round(x)+'px,'+Math.round(q.y-14)+'px,0)'
 if(label!==m.textContent)m.textContent=label
}
export function playing(race,movie,f){
 el('hud').dataset.state='travel'
 if(!f.trial)progress(movie.board,f.reached)
 el('filmLine').style.transform='scaleX('+f.progress+')'
 const title=f.trial?(movie.active===0?'弦月　·　折身闪避':'花返　·　凌空下踢'):
   (movie.repeat?'回放':'飞行')+'　'+pad(movie.active+1)+' / '+pad(movie.steps.length)+'　✦　'+cards[f.route.move.card].name+(f.route.pair?' · '+f.route.pair.name:'')
 if(el('filmLabel').textContent!==title)el('filmLabel').textContent=title
}
