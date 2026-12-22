import {flat,wrap,angle} from '../sim.js'
import {button as btn,icon} from './symbols.js'
import {terrain,position,plot,width,height} from './atlas-land.js'
import {sampleLane} from './procession-roads.js'

const maps=new WeakMap()
const text=(node,value)=>{if(node.textContent!==value)node.textContent=value}
const cues={
  reed:['再合奏一次，听笛声唤燕','纸燕穿巷'],
  tide:['再合奏一次，等金鲤跃起','金鲤逐浪'],
  moth:['再送一盏，等光蝶聚来','十蝶成环'],
  hare:['再送一盏，看看兔耳旁','八相月轮'],
  float:['再点一下，让纸鸟飞出来','双鸟绕灯'],
  lion:['再抛一次，看醒狮接福','双狮献福'],
  band:['再敲一下，和全队合奏','鼓笛齐鸣'],
  lamps:['再送一盏，看看天空','众灯相和']
}
const response=m=>cues[m.id]||cues[m.group]
export const angles=['迎面','沿街','队尾']

export function cueFor(m,following,call,time=m.time){
  if(m.combo&&m.age<4.63)return response(m)[1]+' · 按 P 拍照'
  if(m.age<2.3)return response(m)[0]
  if(call?.team===m.id){
    const last=call.steps.at(-1)
    if(last.finale)return time>=last.when+.19?'花火回心 · 按 P 拍照':'看花火传回起点'
    if(time-call.time<1.92)return '再点同一位街坊，等花火绕回来'
    return '花火接力 · 按 P 拍照'
  }
  if(m.atRest)return '点队伍或按 Q · 点街坊传花火'
  return following?'点队伍回应 · 移动就能离队':'点队伍或按 Q · 连点两次试试'
}

export function makeRibbon(hud){
  hud.insertAdjacentHTML('beforeend','<div id="processionRibbon" hidden>'+
    '<button type="button" class="answerMarch"><i>'+icon('next',13)+'</i><span></span></button>'+
    '<button type="button" data-action="follow"><span>随队</span><kbd>C</kbd></button></div>')
  const ribbon=hud.querySelector('#processionRibbon')
  const ask=ribbon.firstElementChild,follow=ribbon.lastElementChild
  const compass=ask.firstElementChild,title=ask.lastElementChild
  return (street,view,near)=>{
    const {passing:m,follow:id}=street.parades
    ribbon.hidden=!view.walking||!m||!!street.watch||!!street.target
    if(ribbon.hidden)return
    if(ask.dataset.action!=='answer/'+m.id){
      ask.dataset.action='answer/'+m.id
      ask.title=m.name+' · '+m.verb
      ask.setAttribute('aria-label',ask.title)
      ribbon.style.setProperty('--tint',m.tone)
    }
    const angleTo=wrap(angle(view.trip.p,m.p)-view.trip.viewYaw)
    const direction=Math.round(angleTo/5)*5
    if(compass.dataset.yaw!==String(direction)){
      compass.dataset.yaw=direction
      compass.style.transform='rotate('+(direction-90)+'deg)'
    }
    compass.hidden=!!id
    const close=m===near
    const tag=close?(m.atRest?'驻演中':id?'随队中':'巡游中'):m.name
    const extra=m.combo&&m.age<4.6?response(m)[1]:m.age<2.3?'再点一下':
      id?m.verb:close?Math.max(1,Math.round(flat(view.trip.p,m.p)))+' m':m.verb
    text(title,tag+' · '+extra)
    text(follow.firstElementChild,id?'离队':'随队')
    follow.title=(id?'留在这里继续漫步':'跟着'+m.name+'走')+'  [C]'
  }
}
function clock(m){
  const rem=Math.max(1,Math.ceil(m.remaining))
  return (m.atRest?'驻演中 · ':'巡游中 · ')+rem+' 秒后'+(m.atRest?'启程':'驻演')
}
const coord=p=>plot(p).map(n=>n.toFixed(2)).join(',')
function path(m){
  const c=m.route
  // Sparse points on the long straight sections and rounded bends.
  const route=c.segments.filter((_,i)=>i%5===0||i===c.segments.length-1||flat(c.segments[i],c.segments[i+1])>1.97||i&&flat(c.segments[i-1],c.segments[i])>1.97)
  return '<g style="color:'+m.tone+'" data-line="'+m.id+'">'+
    '<polygon fill="none" stroke="currentColor" points="'+route.map(coord).join(' ')+'"/>'+
    c.stops.map(stop=>{
      const [x,y]=plot(sampleLane(c,stop.s).p)
      return '<circle fill="currentColor" cx="'+x+'" cy="'+y+'" r="1.95"/>'
    }).join('')+'</g>'
}
// Keep the actual stop and route fixed. Only the clickable labels slide,
// and a leader ties each displaced badge back to its exact map position.
export function placePins(positions,player,w,h,r){
  const placed=[]
  for(const point of positions){
    let chosen,score=Infinity
    for(let d=0;d<=75;d+=2.5){
      for(let j=0;j<(d?32:1);j++){
        const t=2*Math.PI*j/32
        const q=[point[0]+d*Math.cos(t),point[1]+d*Math.sin(t)]
        if(q[0]<r+2||q[1]<r+2||q[0]>w-r-2||q[1]>h-r-2)continue
        if(flat(q,player)<r+8.4||placed.some(a=>flat(q,a)<r*2+3.2))continue
        let cost=d+.65*Math.abs(Math.sin(t))
        for(const other of positions)if(other!==point)cost+=Math.max(0,2*r+3.2-flat(q,other))
        if(cost<score){chosen=q;score=cost}
      }
      if(score<=d+1.34)break
    }
    placed.push(chosen||point)
  }
  return placed
}
function separatePins(land,teams,here){
  const buttons=[...land.querySelectorAll('button[data-mark]')]
  const wires=[...land.querySelectorAll('line[data-wire]')]
  function layout(){
    const {width:w,height:h}=land.getBoundingClientRect()
    if(!w||!h)return
    const pixels=p=>[plot(p)[0]*w/width,plot(p)[1]*h/height]
    const points=teams.map(m=>pixels(m.p))
    const labels=placePins(points,pixels(here),w,h,buttons[0].offsetWidth/2)
    for(const [i,b] of buttons.entries()){
      const [x,y]=labels[i]
      b.style.left=100*x/w+'%'
      b.style.top=100*y/h+'%'
      wires[i].setAttribute('x2',x*width/w)
      wires[i].setAttribute('y2',y*height/h)
    }
  }
  layout()
  if(!globalThis.ResizeObserver)return
  const observer=new ResizeObserver(()=>{
    if(!land.isConnected)observer.disconnect()
    else layout()
  })
  observer.observe(land)
}
export function openParades(show,top,modal,city,street,view){
  const here=view.trip.p,parade=street.parades
  const teams=parade.snapshot(street.time)
  const distance=m=>flat(m.p,here)
  const nearest=teams.reduce((a,b)=>distance(b)<distance(a)?b:a)
  const initial=parade.passing||nearest
  const roster=teams.map(m=>'<button type="button" data-troupe="'+m.id+'" style="--tone:'+m.tone+'">'+
    '<i>'+m.route.glyph+'</i><strong>'+m.name+'</strong><small>'+m.route.title+'</small></button>').join('')
  const lines=teams.map(m=>{
    const [x,y]=plot(m.p)
    return '<line data-wire="'+m.id+'" x1="'+x+'" y1="'+y+'" stroke="'+m.tone+'" stroke-width="1.5" vector-effect="non-scaling-stroke"/>'
  }).join('')
  const pins=teams.map(m=>'<button type="button" data-mark="'+m.id+'" style="'+position(m.p)+';--tone:'+m.tone+';--yaw:'+m.yaw+'deg" aria-label="'+m.name+'" title="'+m.name+'">'+m.route.glyph+'</button>').join('')
  show('parades',top('沿街巡游').replace('</h2>','</h2><span class="paradeInfo">八支队伍 · 随处可遇</span>'+
    btn('map','map','夜游图','夜游图','toChart','G',16))+
    '<div class="circuitMenu">'+
    '<div class="paradeMap"><div class="paradeLand">'+
      '<svg viewBox="0 0 '+width+' '+height+'" aria-hidden="true">'+teams.map(path).join('')+lines+'</svg>'+
      '<i class="myPin" style="'+position(here)+'" title="我的位置"></i>'+pins+'</div>'+
      '<div class="pinKey"><em></em>我的位置 <b></b>驻演点</div></div>'+
    '<section class="paradeChoice"><div class="selectedMarch" aria-live="polite"></div>'+
      '<div class="roster">'+roster+'</div><p class="rosterNote">点队伍互动，点街坊传花火。按 F 换机位，移动即可离队。留意爪印、落叶和水纹。</p>'+
    '</section></div>')
  if(!maps.has(city))maps.set(city,terrain(city))
  const land=modal.querySelector('.paradeLand')
  land.prepend(maps.get(city))
  const feature=modal.querySelector('.selectedMarch')
  function select(m){
    for(const el of modal.querySelectorAll('[data-troupe],[data-mark],[data-line]')){
      const {troupe,mark,line}=el.dataset
      if((troupe||mark||line)===m.id)el.setAttribute('aria-current','true')
      else el.removeAttribute('aria-current')
    }
    const c=m.route
    feature.style.setProperty('--tone',m.tone)
    feature.innerHTML='<div class="paradePortrait" style="background-image:url(revel/processions/'+m.id+'.webp)">'+
      '<div><small>'+c.area+'</small><h3>'+m.name+'</h3></div>'+
      '<span>'+clock(m)+'</span></div>'+
      '<div class="paradeEntry"><p>'+c.line+'</p><div>'+
      btn('road/'+m.id,'walk','去路边','到'+m.name+'附近观看','subtle','',17)+
      btn('escort/'+m.id,'parade','随队看','随'+m.name+'巡游','start','',18)+'</div></div>'
  }
  select(initial)
  separatePins(land,teams,here)
  modal.querySelector('.circuitMenu').addEventListener('click',e=>{
    const b=e.target.closest('button[data-troupe],button[data-mark]')
    if(b)select(teams.find(m=>m.id===(b.dataset.troupe||b.dataset.mark)))
  })
}
