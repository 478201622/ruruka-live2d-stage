import {el} from './hud.js'
import {icon as I,art,crest} from './foil.js'
import {cards,courses,devices,dist,wrap,angle} from './sim.js'
import {medals} from './race.js'
import {grips} from './flight.js'
const label=(i,c)=>'航线 0'+(i+1)+'　·　'+c.name
const itinerary=c=>c.stops.map(([name])=>name).join(' → ')
const stars=n=>[1,2,3].map(i=>`<i class="${i<=n?'litStar':''}">${I('star',19)}</i>`).join('')
function panel(type,title,content,close=true){
 const modal=el('modal')
 modal.dataset.page=type
 el('sheet').innerHTML=`<div class="sheetHeading">${crest}<h2 id="heading">${title}</h2>${close?'<button class="quit" aria-label="关闭" data-tap="close">'+I('close')+'</button>':''}</div>${content}`
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
export function help(race,quality,sound,grip='carry'){
 const c=race.board.course,example=race.example
 panel('help','第一次飞行',`
 <p class="memo">按顺序飞近三处地标，飞到最后一站就完成。每段都会补牌，可以随时绕路。<br><b>${itinerary(c)}</b></p>
 ${example?'<div class="lesson"><div><strong>'+example.map(q=>cards[q.move.card].name+(q.mechanism?'＋'+devices[q.mechanism.id].name:'')).join('　→　')+'</strong><p>只填入这手的航线，随时可改。预计抵达 '+(example.at(-1).after.reached-race.s.reached)+' 站。</p></div><button data-tap="example">'+I('spark',16)+(example.length===2?'试试连飞':'试试收尾')+'</button></div>':''}
 <ol class="how">
  <li><b>先试一张</b>默认对准金色光环。点「起飞」沿光线飞一段，途中经过光环就算抵达。偏航时点「瞄准」或按 F。</li>
  <li><b>放一个机关</b>点左下角的机关，再拖滑杆或点航线调整位置。点「对照」可比较移除机关后的航线。起飞后经过才会扣次数。红叉代表会被建筑拦住。</li>
  <li><b>接第二张</b>点「接一张」把视角移到预计落点，在这里规划第二段。两张不同的牌可触发连飞加成。点「改首张」可退回。</li>
  <li><b>起飞</b>每次从三张牌里选一张。飞行中可以暂停或调速。撤回会恢复手牌和地标进度。</li>
 </ol>
 <div class="smallNote">${c.tip}</div>
 <details><summary>六种飞行牌和三种连飞效果</summary>
  <div class="legend">${Object.entries(cards).map(([k,v])=>`<div style="--color:${v.color}">${art(k)}<p><b>${v.name} · ${v.range} 米</b><br>${v.tip}</p></div>`).join('')}</div>
  <p>「流羽、流光」起手，第二段延长 4 米。「掠潮、弦月」起手，第二段取铃半径扩大到 3.8 米。「云阶、花返」起手，第二段中途额外升高 4 米。异牌连飞的第二段取铃或到站，加 50 分。</p>
  <p>经过前两站各得 100 分，终点得 200 分。星铃可以额外加分。单张连取多枚、连续取铃、用机关取铃、掠水取铃或到站、穿过鸟居都有额外分数。</p></details>
 <details><summary>操作与快捷键</summary>
  <p>鼠标或触控拖动调整方向。W、A、S、D 或方向键微调，F 瞄准下一站，V 切换俯视，Tab 查看目标，1 至 3 选牌，4 至 6 放机关，滚轮移动机关，再点弦月切换左右。</p>
  <p>C 接牌或改首张，空格起飞或暂停，Z 撤回，R 回放，M 声音，H 玩法。点击左上角航线名可换图或重新发牌。单手和空手模式下，规划时点角色或按 G 可轮换 8 个动作。右上角头像可查看立体模型和拆层。</p><p>B 进入月读漫步，点路面或用方向键行走。M 查看手帐，靠近灯笼按 E 互动。漫步、规划或飞行时按 P 摄影。D 切换环境，O 环绕，空格拍照，R 开始或停止录像，L 打开相册，Esc 返回。</p></details>
 <div class="row grips" role="group" aria-label="飞行姿态"><strong>飞行姿态</strong>
  ${grips.map(([id,caption])=>`<button data-tap="held" data-grip="${id}" aria-pressed="${grip===id}">${caption}</button>`).join('')}
 </div>
 <div class="gripNote"><span>空手时，「弦月」折身闪避，「花返」凌空下踢。<br>试飞可直接预览两招，保留当前手牌和进度。</span>
   <button data-tap="trial">${I('play',16)} 试飞两招</button></div>
 <div class="row"><button data-tap="voice">日语提示 · ${sound.speech?'开':'关'}</button><button data-tap="quality">画质 · ${quality==='fine'?'精细':'流畅'}</button><button class="primary" data-tap="close">开始规划 ${I('next',18)}</button></div>`)
}
export function chart(race){
 const {id,seed,course}=race.board
 panel('chart','选择航线',`
 <div class="courseList">${courses.map((c,i)=>`<button data-tap="course" data-index="${i}" class="routeLabel ${id===i?'current':''}">
 <span class="serial">0${i+1}</span><span><b>${c.name} <small>${c.tag}</small></b><p>${itinerary(c)}</p></span>
 <span class="rate">${stars(race.records[i]?.stars||0)}<small>${race.records[i]?.best?'最高 '+race.records[i].best+' 分':c.stops.length+' 站'}</small></span>
 </button>`).join('')}</div>
 <div class="row"><button data-tap="reset">${I('undo',17)} 重试此局</button><button data-tap="shuffle">${I('reset',17)} 重新发牌</button><button data-tap="help">${I('help',17)} 玩法</button></div>
 <p class="footline">当前星图 ${seed}　·　重新发牌会改变星铃位置和手牌，保留航线纪录。</p>
 ${race.book.actions?'<div class="row"><button data-tap="record">'+I('replay',18)+' 回放最佳航线</button></div>':''}`)
}
export function confirmCourse(race,tap,index){
 const same=tap==='reset',shuffle=tap==='shuffle'
 const goal=shuffle?'重新发牌':same?'重试本局':'切换到'+courses[index].name
 panel('confirm',goal,`<p>已抵达 ${race.s.reached} / ${race.board.stops.length} 站。继续会重置本局进度，已获得的星章会保留。</p>
 <div class="row"><button data-tap="chart">返回</button><button class="primary" data-tap="accept" data-do="${tap}" data-index="${index}">继续</button></div>`)
}
export function targets(race){
 const o=race.base.p,items=race.bells.sort((a,b)=>dist(o,a.p)-dist(o,b.p))
 const list=[race.next,...items]
 panel('targets','瞄准目标',`
 <p class="footline">${itinerary(race.board.course)}<br>${race.lead?'从预计落点出发，':''}下一站是${race.next.name}。星铃只加分，可自由绕行。<br>当前已收集 <b id="collected">${race.s.found.length}</b> 枚星铃，共 ${race.s.score} 分。</p>
 <div class="targetList">${list.map(b=>{
   const h=b.p[2]-o[2],d=dist(o,b.p),yaw=wrap(angle(o,b.p)-race.m.yaw)
   const name=b.id===-1?b.name:('星铃 '+String(b.id+1).padStart(2,'0'))
   return `<button data-tap="target" data-index="${b.id}" class="${b.id===race.target?.id?'current':''}"><b>${I(b.id===-1?'moon':'star',15)} ${name} </b>
    <em>${d.toFixed(1)} m</em><small>${Math.abs(yaw)<5?'正前':(yaw<0?'左':'右')+Math.round(Math.abs(yaw))+'°'}　${Math.abs(h)<.6?'同高':(h>0?'高':'低')+Math.abs(h).toFixed(1)+' m'}</small></button>`
 }).join('')}</div>`)
}
export function result(race){
 const s=race.s,b=race.board,achievements=medals(b,race.history)
 const n=achievements.filter(p=>p[1]).length
 panel('result','航线完成',`<p class="footline">${label(b.id,b.course)}　·　星图 ${b.seed}</p>
 <div class="summary"><p>${itinerary(b.course)}</p><div class="medals">${stars(n)}</div><strong>${s.score} <small>分</small></strong><p>${s.turn} 张牌　/　${s.found.length} 枚星铃　/　${s.distance.toFixed(1)} 米</p></div>
 <div class="checks">${achievements.map(([name,ok])=>'<span class="'+(ok?'got':'')+'">'+I(ok?'check':'star',16)+name+'</span>').join('')}</div>
 <div id="finishNote" class="smallNote" hidden></div><details><summary>逐张复盘</summary><div class="log">${race.history.map((r,i)=>`<div><b>${i+1}　${cards[r.move.card].name}${r.mechanism?' · '+devices[r.mechanism.id].name:''}</b><em>+${r.points}</em><small>${r.events.filter(e=>e.kind==='stop').map(e=>'抵达'+b.stops[e.id].name+' · ').join('')}${r.hits.length} 枚星铃　${r.scores.map(p=>p[0]).join(' / ')}${r.blocked?'　避障停下':''}</small></div>`).join('')}</div></details>
 <div class="row"><button data-tap="free">自由飞行</button><button data-tap="replay">${I('replay',17)} 回放</button><button data-tap="undo">撤回</button><button data-tap="reset">重试</button>
 <button class="primary" data-tap="${b.id===2?'shuffle':'course'}" data-index="${Math.min(2,b.id+1)}">${b.id===2?'换星图':'下一航线'}</button></div>`,false)
}
