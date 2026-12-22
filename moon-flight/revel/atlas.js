import {flat,clamp} from '../sim.js'
import {shows,seatAt} from './program.js'
import {icon,button as btn} from './symbols.js'
import {terrain,plot,position,width,height} from './atlas-land.js'
import {category,matching} from './directory.js'

const art=new WeakMap()
const sections=[['all','全部'],['stage','主场'],['fair','夜市'],['pet','萌物'],['sight','奇景']]
const tint=s=>s.tone||s.ink
const hint=s=>s.act||s.verb
const anchor=s=>s.kind?s.seat:seatAt(s)
function logo(s){
  return s.kind?icon(s.actor?'bloom':s.animal?'star':s.stall?'wave':'star',s.actor||s.stall?13:11):s.tag
}
function routeTo(city,from,s){
  const end=anchor(s)
  if(flat(from,end)<.51)return [from]
  return city.line(from,end)?[from,end]:city.route(from.slice(0,2),end)
}
function trace(path){
  return path.map(p=>plot(p).map(x=>x.toFixed(2)).join(',')).join(' ')
}

export function buildAtlas(show,top,modal,city,street,view,current){
  const here=view.trip.p
  const distance=s=>flat(here,anchor(s))
  const all=[...shows,...street.spots].sort((a,b)=>distance(a)-distance(b))
  let selected=street.target||(all.includes(current)?current:all[0]),section='all',list
  let scale=1,dx=0,dy=0,moved=false
  const fingers=new Map(),largest=6.3
  const spots=all.map(s=>'<button class="pin '+category(s)+'" type="button" data-pin="'+s.id+'" aria-label="'+s.place+'，'+s.name+'" title="'+s.name+'" style="'+position(s.p)+';--tone:'+tint(s)+'">'+logo(s)+'</button>').join('')
  const tabs=sections.map(([id,n])=>'<button type="button" data-filter="'+id+'">'+n+'</button>').join('')
  const finder='<div class="lookup"><button type="button" class="find" title="搜地点或玩法" aria-label="搜索夜游图">'+icon('search',18)+'</button>'+
    '<input type="search" placeholder="搜地点、演出或玩法" autocomplete="off" maxlength="40" aria-label="搜地点、演出或玩法" enterkeyhint="search">'+
    '<button type="button" class="clearFind" title="清除搜索" aria-label="清除搜索" hidden>'+icon('close',16)+'</button></div>'
  const summary='<span>'+shows.length+' 处主场</span><span>'+street.spots.length+' 处街头互动</span>'
  const title=top('夜游图').replace('<button','<button autofocus').replace('</h2>','</h2><span class="chartInfo" aria-live="polite">'+summary+'</span>'+finder)
  show('map',title+'<div class="atlas">'+
    '<div class="seaChart"><div class="ocean"><div class="chart">'+
      '<svg class="journey" viewBox="0 0 '+width+' '+height+'" aria-hidden="true"><polyline points=""></polyline></svg>'+
      spots+'<i class="here" title="我在这里" style="'+position(here)+'"></i></div></div>'+
      btn('parades','parade','找巡游','打开沿街巡游图','pill findMarch','J',17)+
      '<div class="scale"><button type="button" data-zoom="in" aria-label="放大">+</button><button type="button" data-zoom="out" aria-label="缩小">−</button>'+
      '<button type="button" data-zoom="home" title="全图" aria-label="还原全图">'+icon('focus',17)+'</button></div>'+
      '<div class="key"><i></i>我的位置 <span>舞</span>主场 '+icon('star',11)+'街头</div></div>'+
    '<div class="destinations"><div class="selected"></div>'+
      '<div class="categories">'+tabs+'</div><div class="cityList" aria-label="按距离排列的演出和互动"></div>'+
    '</div></div>')
  const $=q=>modal.querySelector(q)
  const ocean=$('.ocean'),chart=$('.chart'),directory=$('.cityList'),info=$('.selected')
  if(!art.has(city))art.set(city,terrain(city))
  chart.prepend(art.get(city))
  const point=$('.journey polyline')
  const query=$('.lookup input'),head=$('.head'),clear=$('.clearFind')
  function zoom(k=scale,center=false){
    const target=$('.pin[aria-current]')
    const w=chart.offsetWidth,h=chart.offsetHeight
    scale=clamp(k,1,largest)
    if(center&&target){
      dx=(w*.5-target.offsetLeft)*scale
      dy=(h*.5-target.offsetTop)*scale
    }
    const x=Math.max(0,(w*scale-ocean.clientWidth)/2),y=Math.max(0,(h*scale-ocean.clientHeight)/2)
    dx=clamp(dx,-x,x)
    dy=clamp(dy,-y,y)
    chart.classList.toggle('magnified',scale>1.45)
    chart.style.transform='translate('+dx+'px,'+dy+'px) scale('+scale+')'
    chart.style.setProperty('--inv',1/Math.pow(scale,.83))
  }
  function focus(s,fromRow=false){
    selected=s
    const path=routeTo(city,here,s)
    const valid=path?.length&&flat(path.at(-1),anchor(s))<.53
    const n=valid?Math.round(path.slice(1).reduce((r,p,i)=>r+flat(path[i],p),0)):null
    point.setAttribute('points',valid?trace(path):'')
    chart.classList.toggle('together',flat(here,s.p)<9)
    info.style.setProperty('--tone',tint(s))
    info.innerHTML='<div class="choice" data-choice="'+s.id+'" style="background-image:url(revel/bill/'+s.id+'.webp)">'+
      '<div><strong>'+s.name+'</strong><span>'+s.place+'　·　'+hint(s)+'</span></div>'+
      '<small>'+(!valid?'跨区直达':n>1?'步行 '+n+' m':'就在这里')+'</small></div>'+
      '<div class="directions">'+
      btn('open/'+s.id,'play',s.kind?'马上体验':'入席开演','直达并开始','start','',17)+
      btn('visit/'+s.id,s.kind?'focus':'lens',s.kind?'直达':'入席',s.kind?'前往这里漫步':'入席观赏','subtle','',16)+
      (valid&&n>1?btn('route/'+s.id,'walk','步行','沿步道前往这里','subtle','',17):'')+'</div>'
    for(const node of modal.querySelectorAll('[data-pin],[data-row]')){
      if((node.dataset.pin||node.dataset.row)===s.id)node.setAttribute('aria-current','true')
      else node.removeAttribute('aria-current')
    }
    const row=$('[data-row="'+s.id+'"]')
    if(!fromRow&&row)directory.scrollTop=row.offsetTop-(directory.clientHeight-row.offsetHeight)/2
    if(scale>1&&fromRow)zoom(scale,true)
  }
  function filter(id){
    section=id
    list=matching(all,query.value,id)
    $('.chartInfo').innerHTML=query.value?'找到 '+list.length+' 处':summary
    clear.hidden=!query.value&&!head.classList.contains('finding')
    for(const t of modal.querySelectorAll('[data-filter]'))t.setAttribute('aria-pressed',String(t.dataset.filter===id))
    const ids=new Set(list.map(s=>s.id))
    for(const pin of chart.querySelectorAll('.pin'))pin.hidden=!ids.has(pin.dataset.pin)
    directory.innerHTML=list.map(s=>'<button type="button" data-row="'+s.id+'" style="--tone:'+tint(s)+'"><i>'+logo(s)+'</i>'+
      '<b>'+s.name+'</b><span>'+s.place+'</span><small title="直线距离">'+Math.round(distance(s))+' m</small></button>').join('')
    if(list.length)focus(query.value.trim()||!list.includes(selected)?list[0]:selected)
    else{
      info.innerHTML='<div class="noPlace"><strong>没有找到这个地点</strong><span>试试烟花、地琴或皮影</span><button type="button">查看全部</button></div>'
      point.setAttribute('points','')
      info.querySelector('button').onclick=()=>reset('all')
    }
    zoom(1)
  }
  function reset(id=section){
    query.value=''
    query.blur()
    head.classList.remove('finding')
    filter(id)
  }
  function find(){
    head.classList.add('finding')
    clear.hidden=false
    query.focus()
  }
  $('.find').addEventListener('click',find)
  clear.addEventListener('click',()=>reset())
  query.addEventListener('focus',()=>{head.classList.add('finding');clear.hidden=false})
  query.addEventListener('input',e=>{if(!e.isComposing)filter(section)})
  query.addEventListener('compositionend',()=>filter(section))
  query.addEventListener('keydown',e=>{
    if(e.isComposing)return
    if(e.key==='Escape'){
      e.preventDefault();e.stopPropagation();reset();return
    }
    if(!list.length)return
    const i=list.indexOf(selected)
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault()
      focus(list[(i+(e.key==='ArrowDown'?1:-1)+list.length)%list.length])
    }else if(e.key==='Enter'){
      e.preventDefault()
      query.blur()
      info.querySelector('[data-action^="open/"]')?.click()
    }
  })
  directory.addEventListener('click',e=>{
    const row=e.target.closest('[data-row]')
    if(row)focus(list.find(s=>s.id===row.dataset.row),true)
  })
  $('.categories').addEventListener('click',e=>{
    if(e.target.dataset.filter)filter(e.target.dataset.filter)
  })
  $('.scale').addEventListener('click',e=>{
    const z=e.target.closest('button')?.dataset.zoom
    if(z)zoom(z==='in'?scale*1.45:z==='out'?scale/1.45:1,true)
  })
  chart.addEventListener('click',e=>{
    const el=e.target.closest('.pin')
    if(!el||moved&&e.detail)return
    focus(list.find(s=>s.id===el.dataset.pin))
  })
  ocean.addEventListener('wheel',e=>{
    e.preventDefault()
    const prev=scale,n=clamp(scale*Math.exp(clamp(-e.deltaY*.0025,-.8,.8)),1,largest)
    const r=ocean.getBoundingClientRect()
    const ax=e.clientX-r.x-r.width/2,ay=e.clientY-r.y-r.height/2
    dx=ax-(ax-dx)*n/prev;dy=ay-(ay-dy)*n/prev
    zoom(n)
  },{passive:false})
  // Hold the world point between the two fingertips during a pinch.
  // A motionless finger on a marker keeps its ordinary button click.
  const root=f=>({x:f.clientX,y:f.clientY})
  ocean.addEventListener('pointerdown',e=>{
    if(e.button!==0||fingers.size>=2)return
    if(!fingers.size)moved=false
    fingers.set(e.pointerId,root(e))
    if(fingers.size===2){
      moved=true
      for(const id of fingers.keys())ocean.setPointerCapture(id)
    }
  })
  ocean.addEventListener('pointermove',e=>{
    const p=fingers.get(e.pointerId)
    if(!p)return
    if(!e.buttons){fingers.delete(e.pointerId);return}
    const x=e.clientX-p.x,y=e.clientY-p.y
    if(!moved&&Math.hypot(x,y)<5)return
    if(!moved)ocean.setPointerCapture(e.pointerId)
    moved=true
    if(fingers.size===2){
      const other=[...fingers.values()].find(a=>a!==p)
      const d=Math.hypot(p.x-other.x,p.y-other.y)
      const next=clamp(scale*Math.hypot(e.clientX-other.x,e.clientY-other.y)/Math.max(5,d),1,largest)
      const r=ocean.getBoundingClientRect()
      const ax=(p.x+other.x-r.width)*.5-r.x,ay=(p.y+other.y-r.height)*.5-r.y
      dx=ax+x*.5-(ax-dx)*next/scale;dy=ay+y*.5-(ay-dy)*next/scale
      zoom(next)
    }else if(scale>1){
      dx+=x;dy+=y;zoom()
    }
    fingers.set(e.pointerId,root(e))
  })
  for(const type of ['pointerup','pointercancel','pointerleave']){
    ocean.addEventListener(type,e=>{
      if(type!=='pointerleave'||!ocean.hasPointerCapture(e.pointerId))fingers.delete(e.pointerId)
    })
  }
  filter(section)
}
