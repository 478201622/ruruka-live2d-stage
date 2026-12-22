import {button as btn,icon} from './symbols.js'
import {shows,duration,response} from './program.js'
import {buildAtlas} from './atlas.js'
import {makeRibbon,openParades,cueFor,angles} from './procession-ui.js'
import {cameraNames} from './view.js'

export const el=id=>document.getElementById(id)
const number=n=>String(n).padStart(2,'0')

const seconds=n=>number(Math.floor(n/60))+':'+number(Math.floor(n)%60)
const draw=(e,t)=>{if(e.textContent!==t)e.textContent=t}
const iconBtn=(a,g,n,k='')=>btn(a,g,'',n,'round',k)
function top(title){
  return '<div class="head"><h2 id="dialogTitle">'+title+'</h2>'+iconBtn('back','close','关闭','Esc')+'</div>'
}

export function mount(action){
 const hud=el('hud'),modal=el('overlay')
 hud.innerHTML='<div class="ceiling"></div><header>'+
    '<div class="brand"><img alt="" src="revel/moon.svg"><div>月下巡演<small id="location"></small></div></div>'+
    '<div class="tools">'+btn('parades','parade','巡游','沿街巡游','pill','J')+btn('map','map','夜游图','打开夜游图','pill','G')+btn('menu','list','演出单','打开演出单','pill','M')+
    iconBtn('sound','sound','声音')+iconBtn('photo','photo','保存画面','P')+
    iconBtn('clean','clean','净屏','H')+iconBtn('settings','settings','画质、音量与帮助')+'</div></header>'+
    '<div id="touchPad" aria-hidden="true"><i></i></div>'+
    '<div id="nearby"><button data-action="near" id="nearAction" hidden></button></div>'+
    '<footer><div class="showName">'+
      '<div id="act"><i></i><span></span></div><h1 id="song"></h1>'+
      '<span id="advice"></span></div>'+
    '<div id="desk"><div id="meter"><time>00:00</time><input id="phase" type="range" min="0" max="1000" step="1" value="0" aria-label="演出进度"><time></time></div>'+
    '<div class="actions">'+btn('near','star','互动','附近互动','start stroll','Q',19)+iconBtn('prev','prev','上一场')+
    btn('play','play','开演','开演或暂停','start','E',20)+iconBtn('next','next','下一场')+
    '<div class="divider"></div>'+
    btn('bloom','bloom','落樱','撒一阵花雨','effect','1',23)+
    btn('wave','wave','灯浪','点亮一圈流灯','effect','2',23)+
    btn('sky','sky','花火','放一束花火','effect','3',23)+'</div></div>'+
    '<div id="side">'+btn('near','star','互动','本场互动','pill respond','Q',16)+btn('lens','lens','运镜','切换观演机位','pill','F')+
    btn('walk','walk','漫步','漫步或回到观众席','pill','V')+'</div></footer>'
 el('reveal').innerHTML=icon('expand')
 const ribbon=makeRibbon(hud)
 const upper=[el('processionRibbon'),el('notice')]
 const lower=[el('touchPad'),hud.querySelector('.showName'),el('side'),el('desk')]
 // The head label is optional. Keep the main action available even while
 // its projected position crosses a control, a temporary toast or a title.
 function roomForLabel(x,y,label){
   const radius=Math.max(89,Math.ceil(7.1*label.length)+17)
   if(x<radius||y<116||x>innerWidth-radius||y>innerHeight-116)return false
   const covers=node=>{
     if(node.hidden)return false
     const r=node.getBoundingClientRect()
     return r.width&&x+radius>r.left&&x-radius<r.right&&y+11>r.top&&y-39<r.bottom
   }
   return !(y<245&&upper.some(covers)||y>innerHeight-321&&lower.some(covers))
 }
 const command=id=>hud.querySelector('[data-action="'+id+'"]')
 const bar=el('phase'),now=bar.previousElementSibling,limit=bar.nextElementSibling
 const lamp=el('act').querySelector('span')
 const main=command('play'),lens=command('lens'),walk=command('walk')
 const stroll=hud.querySelector('.stroll'),respond=hud.querySelector('.respond')
 let prompt='',currentInk=''
 let timer=0,status='',last=null,currentLens='',enabled=true
 function sound(on){
   const q=command('sound')
   enabled=on
   q.innerHTML=icon(on?'sound':'mute')
   q.title=on?'静音':'打开声音'
   q.setAttribute('aria-label',q.title);q.setAttribute('aria-pressed',String(on))
 }
 function notify(text,ms=1900){
   const q=el('notice')
   clearTimeout(timer)
   q.hidden=!text
   q.textContent=text
   if(text&&ms)timer=setTimeout(()=>{q.hidden=true},ms)
 }
 function hide(){
   if(modal.open)modal.close()
   modal.replaceChildren()
 }
 function show(id,html){
   modal.dataset.tab=id;modal.innerHTML=html
   if(!modal.open)modal.showModal()
   modal.scrollTop=0
 }
 function atlas(city,street,view,active){
   buildAtlas(show,top,modal,city,street,view,active)
 }
 function parades(city,street,view){
   openParades(show,top,modal,city,street,view)
 }
 function list(active,tour){
   const rows=shows.map((s,i)=>{
     const is=s===active
     return '<button type="button" class="ticket" data-action="to/'+s.id+'" style="--tone:'+s.ink+'" '+(is?'aria-current="true"':'')+'>'+
       '<div class="scene" data-site="'+s.id+'" style="background-image:url(revel/bill/'+s.id+'.webp)"><i>'+number(i+1)+'</i>'+(is?'<b>在这里</b>':'')+'</div>'+
       '<div class="ticketBody"><small>'+s.place+'　·　'+s.act+'</small><strong>'+s.name+'</strong><span>'+seconds(Math.round(duration(s)))+' '+icon('next',15)+'</span></div></button>'
   }).join('')
   show('bill',top('今夜演出')+'<div class="playbill"><p class="dialogNote">选一处入席，按 E 开演。点天空放花火，点水面唤鱼群。</p><div>'+btn('parades','parade','沿街巡游','沿街巡游','subtle')+btn('map','map','夜游图','夜游图','subtle')+btn('tour','tour',tour?'停止连演':'连演一轮','从当前场次开始，连续看完一轮','subtle')+'</div></div><div class="bill">'+rows+'</div>'+
     '<div class="meta">'+btn('help','help','游览指南','游览指南','subtle')+btn('settings','settings','演出设置','演出设置','subtle')+'</div>')
 }
 function settings({loop,calm,light,volume,tour}){
   const item=(a,n,pressed)=>'<button type="button" data-action="'+a+'" class="switch" aria-pressed="'+pressed+'"><span>'+n+'</span><i></i></button>'
   show('settings',top('演出设置')+'<div class="controls"><label class="volume">音量<input type="range" min="0" max="100" value="'+Math.round(volume*100)+'" id="volume"><output>'+Math.round(volume*100)+'</output></label>'+
    item('sound','现场声音',enabled)+item('loop','单曲循环',loop)+item('tour','连演一轮',tour)+item('calm','减少动态效果',calm)+item('quality','流畅画质',light)+'</div>'+
    '<div class="meta">'+btn('help','help','游览指南','游览指南','subtle')+btn('expand','expand','切换全屏','切换全屏','subtle')+'</div>')
 }
 function help(){
   show('help',top('游览指南')+'<div class="guide">'+
    '<p>按 <b>E</b> 开演、暂停或继续。点演员也能开演。漫步到场地附近，点游龙、灯阵、鲸、船帆或喷泉可以直接入席开演。拖动下方进度条挑一拍，<b>R</b> 从头再演，<b>X</b> 收场，<b>L</b> 循环。</p>'+
    '<p>按 <b>1</b> 落樱、<b>2</b> 灯浪、<b>3</b> 花火。没开演时也能玩。试试在几秒内把三种效果连在一起。</p>'+
    '<p>点鼓面、伞边或筝弦，会得到各自的回应。去浅湖点水面呼唤鱼群，在西汀点天空放烟花。风铃长廊的五个音可以用 <b>4</b> 到 <b>8</b> 弹奏。按 <b>Q</b> 也能触发本场的特别互动。</p>'+
    '<p>在太鼓桥点桥面抛绣球，到汐见亭点水面放莲灯。点月影座的光幕为艺人应援，在望月楼点行星拨动天球仪。</p>'+
    '<p>在望月台上空点按抛珠，试试快速连点三下。在东汀划过水柱或用 <b>4 5 6 7 8 9 0</b> 依次弹奏。风铃和筝弦也可以滑奏。</p>'+
    '<p>去北海堤看灯阵。点天空放出图案，按住拖动绘画，抬手后可以接着补笔。试试把一笔首尾连起来。拖画面边缘可以环顾。</p>'+
    '<p>从渡船夜市乘上鱼灯，按 <b>F</b> 切到近景或全景。点按不同高度放天灯，左右轮流试试。漫步时也可以点空中经过的鱼灯。</p>'+
    '<p>北街、北海堤和锦灯横街各有七盏地灯。走过、滑过或按数字键 <b>4–0</b> 弹奏。按 <b>Q</b> 试听整首小曲。</p>'+
    '<p>搜“花火台”看三种图案升空，搜“木马”连拧两次发条。到了“萤光庭”，按住拖动引萤，画个圈试试。从左右边缘开始拖动能离开特写。</p>'+
    '<p>按 <b>J</b> 找到巡游，点队伍或靠近按 <b>Q</b> 回应。两秒内再点一次试试。点围观的街坊传花火，连点同一人两次，看看花火会落到谁手上。按 <b>C</b> 随队或离队，<b>F</b> 换机位，移动或拖动画面就能继续漫步。</p>'+
   '<p>队伍走过后，看看石板上的灯纹。沿着灯纹走几步，试着点点飞起来的小伙伴。</p>'+
    '<p>按 <b>G</b> 打开夜游图。点地图标记或选列表中的地点，可以直达、现场开演或沿光点步行。按 <b>Q</b> 和身边的小摊、动物、艺人互动。点路人打个招呼，两秒内再点一下会收到回礼。</p>'+
    '<p><b>M</b> 打开演出单，<b>T</b> 从当前场次连演一轮。按 <b>F</b> 切换机位，拖动环绕，滚轮或双指缩放。<b>H</b> 净屏，<b>P</b> 把无界面的画面保存为 PNG。</p>'+
    '<p>路口看见爪印、落叶，或是水面泛起发光的波纹，可以顺着找小灯队。点一下其中一位，看同伴怎么接，趁它们还在回应时再点一次。</p>'+
    '<p>按 <b>V</b> 离席漫步，用 <b>W A S D</b>、方向键、摇杆或点路面移动，<b>Shift</b> 小跑。走到开阔处，抬头点天空放烟花。在水灯间点浅水会跳出光鱼。按 <b>F</b> 切换第一人称，靠近演员按 <b>E</b> 入席，按 <b>Esc</b> 返回。</p></div>'+
    '<div class="meta">'+btn('settings','settings','演出设置','演出设置','subtle')+btn('menu','list','演出单','演出单','subtle')+'</div>')
 }
 function flash(key){
   const q=command(key)
   if(q&&!matchMedia('(prefers-reduced-motion: reduce)').matches)q.animate([{backgroundColor:'#ffe2ad6b'},{backgroundColor:'transparent'}],{duration:500})
 }
 function clean(on){
   hud.hidden=on;el('reveal').hidden=!on
   el('revel').classList.toggle('clean',on)
   notify('')
 }
 function update(reel,view,where,near,street,tour){
   const {stage,age,paused,running,ended}=reel,mode=view.mode
   const roaming=view.walking,goal=roaming&&street.target,watch=roaming&&street.watch
   const show=roaming?(goal||near):stage
   const parade=show?.kind==='procession',following=street.parades.follow
   ribbon(street,view,near)
   const tag=paused?'继续':running?'暂停':ended?'再演':'开演'
   if(last!==stage){
     last=stage
     const name=response[stage.id]||'互动'
     draw(respond.querySelector('span'),name)
     respond.title=name+'  [Q]';respond.setAttribute('aria-label',name)
     draw(limit,seconds(Math.round(duration(stage))))
     hud.dataset.stage=stage.id
   }
   const ink=show?.tone||show?.ink||'#f5ce92'
   if(ink!==currentInk){currentInk=ink;document.documentElement.style.setProperty('--accent',ink)}
   draw(el('song'),show?.name||(where.length<=6?where:'月读湾'))
   const hint=watch?.device&&(innerWidth<=935||innerHeight<=515)?
     watch.kind==='glade'?'按住引萤 · 画圈试试':watch.kind==='carousel'?'连拧两次发条':'连摇两次花火台':'街头小演出'
   draw(lamp,roaming?(goal?'前往中 · '+Math.round(view.trip.left||0)+' m':watch?hint:parade?(show.atRest?'驻演':'巡游')+' · '+show.route.title:near?.visitor?'来打个招呼':near?.kind?'街头奇遇':near?'附近演出':'自由漫步'):(tour?'连演 '+(shows.length-tour+1)+' / '+shows.length+' · ':'')+stage.act)
   draw(el('location'),where)
   if(tag!==status){
     status=tag
     main.querySelector('span').textContent=tag
     main.querySelector('svg').outerHTML=icon(tag==='暂停'?'pause':ended?'restart':'play',20)
     main.setAttribute('aria-label',tag)
     hud.dataset.state=tag
   }
   if(roaming){
     const text=goal?'停下':watch?'再来一次':near?.verb||(near?'入席开演':'夜游图')
     if(prompt!==text){
       prompt=text
       stroll.querySelector('svg').outerHTML=icon(goal?'pause':near?.kind?'star':near?'play':'map',19)
       draw(stroll.querySelector('span'),text)
       stroll.setAttribute('aria-label',text)
       stroll.title=text+'  [Q]'
     }
   }
   const perspective=following?'follow'+street.parades.style:roaming&&view.firstPerson?'first':mode
   if(currentLens!==perspective){
     currentLens=perspective;hud.dataset.mode=mode
     const title=following?angles[street.parades.style]:roaming?(view.firstPerson?'第一人称':'跟随'):cameraNames[mode]
     draw(lens.querySelector('span'),title)
     lens.title=(following?'切换随队机位':roaming?'切换跟随或第一人称':'切换观演机位')+'  [F]'
     lens.setAttribute('aria-label',lens.title)
     draw(walk.querySelector('span'),roaming?'入席':'漫步')
     walk.setAttribute('aria-pressed',String(roaming))
   }
   const guide=parade?cueFor(show,following,street.parades.relay?.called,street.time):show?.kind==='fox'?
     (show.combo?'狐面花火 · 按 P 拍照':show.age<2.3?'再点一次，让狐火绕回伞尖':'点一把伞或按 Q · 看狐火接力'):show?.kind==='rays'?
     (show.combo?'水上翻花 · 按 P 拍照':show.age<2.3?'再点一次，看鳐灯接力翻身':'点鳐灯或按 Q · 听水花应和'):show?.kind==='tanuki'?
     (show.combo?'三色团子 · 按 P 拍照':show.age<2.3?'再敲一下，看看头顶的叶子':'点豆狸或按 Q · 跟着敲两拍'):show?.kind==='kittens'?
     (show.combo?'三猫送福 · 按 P 拍照':show.age<2.3?'再点一次，看看它们的爪子':'点猫或纸灯 · 靠近按 Q 招手'):goal?'跟着金色光点走 · 移动可打断':watch?.kind==='glade'?'按住引萤 · 画圈试试 · 边缘拖动退出':
    watch?.kind==='carousel'?'再点一次，给木马一对翅膀':watch?.kind==='skywheel'?'再摇一次，听两侧的回声':near?.floor?(watch?'点地灯弹奏 · 拖动退出特写':'走过七盏灯 · 按 Q 试听'):watch?'再点一次试试 · 拖动退出特写':
    near?.visitor?'点一下游人，看看回礼':near?.kind?'点它，或按 Q '+near.verb:near?'按 E 开演 · 点地面继续走':'点地面前往 · 点天空放烟花'
   draw(el('advice'),roaming?guide:paused?'转动视角，选一张喜欢的定格':running?stage.line:ended?'余音未散，再听一遍':stage.tip||'点演员开演 · 拖动环绕')
   if(roaming)return
   const n=ended?1:age/duration(stage)
   const value=Math.round(n*1000)
   if(Number(bar.value)!==value)bar.value=String(value)
   bar.style.setProperty('--fill',n*100+'%')
   draw(now,seconds(ended?Math.round(duration(stage)):Math.floor(age)))
   bar.setAttribute('aria-valuetext',now.textContent)
 }
 el('revel').addEventListener('click',e=>{
   const b=e.target.closest('button[data-action]')
   if(!b||b.disabled)return
   if(e.detail>0)b.blur()
   action(b.dataset.action)
 })
 bar.addEventListener('input',()=>action('seek',Number(bar.value)/1000))
 modal.addEventListener('input',e=>{
   if(e.target.id!=='volume')return
   e.target.nextElementSibling.value=e.target.value
   action('volume',Number(e.target.value))
 })
 modal.addEventListener('click',e=>{
   if(e.target!==modal)return
   const b=modal.getBoundingClientRect()
   if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)action('back')
 })
 modal.addEventListener('cancel',e=>{e.preventDefault();action('back')})
 sound(true)
 return {hud,modal,list,atlas,parades,settings,help,notify,update,hide,clean,sound,flash,roomForLabel}
}
