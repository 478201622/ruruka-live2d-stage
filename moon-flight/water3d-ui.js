import {kits,lineup,nearby,dist,focus,heading,wrap,switchFocus,status} from './water3d-rules.js'
import {readGardenTool} from './water3d-items.js'
import {shelves,stageHud} from './water3d-shelves.js'
import {planFor} from './water3d-stages.js'
import {sound} from './water3d-sound.js'
import {clamp} from './water3d-guns.js'
export const $=id=>document.getElementById(id)
export const touch=()=>matchMedia('(pointer:coarse),(max-width:820px)').matches
export function equipment(view,world,start,invite,save){
 const selection={kit:0,ally:0,rival:1,stage:null,tool:readGardenTool()}
 let partner=1
 function select(id){
  if(id&&save.open(id))Object.assign(selection,planFor(id,partner,selection.kit,selection.tool))
  refresh()
 }
 const shelf=shelves(selection,save,select)
 function refresh(){
  const {kit,ally}=selection
  $('greet').textContent=world.players[partner].name+(ally?'　我和你一队！':'　来单挑吧！')
  $('duel').setAttribute('aria-pressed',!ally&&!selection.stage)
  $('squad').setAttribute('aria-pressed',!!ally&&!selection.stage)
  shelf.show()
  $('friends').replaceChildren()
  const roles=lineup(kit,ally,selection.rival)
  for(const a of world.players){
   a.kit=roles[a.id].kit
   a.team=roles[a.id].team
   a.water=kits[a.kit].tank
   a.greeting=false
   if(a.id&&a.team!==null){
    const label=document.createElement('button')
    label.disabled=true
    label.className=a.team?'rival':'pick'
    label.textContent=(a.team?'对手 ':'队友 ')+a.name
    label.title=kits[a.kit].name
    $('friends').append(label)
   }
  }
  Array.from($('cards').children).forEach((b,i)=>b.setAttribute('aria-pressed',kit===i))
 }
 for(const [i,k] of kits.entries()){
  const button=document.createElement('button')
  button.style.setProperty('--c',k.color)
  button.innerHTML='<img alt=""><b></b><small></small>'
  button.firstChild.src=view.cards[i]
  button.children[1].textContent=k.name
  button.lastChild.innerHTML=k.bonus+'<span> · </span><i>'+k.tank+' 发</i>'
  button.onclick=()=>{selection.kit=i;sound('tap');refresh()}
  $('cards').append(button)
 }
 const people=new Map()
 for(const a of world.players.slice(1)){
  const b=document.createElement('button')
  b.onclick=()=>invite(a.id)
  b.tabIndex=-1
  b.setAttribute('aria-label','邀请'+a.name)
  people.set(a,b);$('people').append(b)
 }
 $('squad').onclick=()=>{selection.stage=null;selection.ally=partner;refresh();sound('join')}
 $('duel').onclick=()=>{selection.stage=null;selection.ally=0;refresh();sound('tap')}
 $('start').onclick=()=>start({...selection})
 $('invite').onclick=()=>invite()
 $('invite').onpointerup=e=>{if(e.pointerType==='touch'){e.preventDefault();invite()}}
 return {
  selection,select,chapters:shelf.chapters,done:shelf.done,
  open(id){
   shelf.done()
   partner=id;selection.rival=id
   if(selection.ally)selection.ally=id
   refresh()
  },
  close(){shelf.done();for(const a of world.players)a.team=null},
  place(){
   const p=world.players[0],near=nearby(world),friend=near[0]
   const busy=!!friend
   $('invite').hidden=!busy;$('walkHint').hidden=busy
   if(busy)$('invite').textContent=(touch()?'':'F　')+'邀请'+friend.name+'打水战'
   else{
    const close=world.players.slice(1).sort((a,b)=>dist(p,a)-dist(p,b))[0]
    $('walkHint').textContent=(touch()?'推摇杆':'按 WASD')+' 走近伙伴　·　'+Math.ceil(dist(p,close))+' 米'
   }
   $('walk').querySelector('header span').textContent='霞樱汀　·　'+(p.y<29.17?'樱汀桥':p.x<72.9?'绯伞席':p.y>52?'登云南廊':'樱花庭')
   const occupied=[]
   for(const [a,el] of people){
    const q=view.project(a,1.87)
    el.hidden=q.d<=.4||q.x<8||q.x>innerWidth-8||q.y<8||q.y>innerHeight*.8
    a.greeting=near.includes(a)
    if(el.hidden)continue
    el.disabled=!a.greeting
    el.textContent=(a.greeting?'＋ ':'')+a.name
    const x=clamp(q.x,37,innerWidth-37)
    let y=q.y
    while(occupied.some(pt=>Math.abs(pt.x-x)<76&&Math.abs(pt.y-y)<32))y-=34
    occupied.push({x,y})
    el.style.left=x+'px';el.style.top=y+'px'
   }
  }
 }
}
export function labels(view,game){
 const tags=new Map()
 $('names').replaceChildren()
 $('kitName').textContent=kits[game.kit].name
 $('gunIcon').src=view.cards[game.kit]
 for(const b of game.players.slice(1)){
  const tag=document.createElement('button')
  tag.dataset.team=b.team
  tag.onclick=()=>{if(b.team){switchFocus(game,b.id);sound('tap')}}
  tag.tabIndex=-1
  $('names').append(tag);tags.set(b.id,tag)
 }
 $('change').hidden=!game.ally
 $('change').textContent=touch()?'切换目标':'Q 切换目标'
 $('guide').lastElementChild.textContent=touch()?'左摇杆移动，按住喷水 · 水边点取水':'按住空格或左键喷水　·　水边按 R 取水'
 const showStage=stageHud(game,touch)
 return (angle,guide,water)=>{
  const p=game.players[0],target=focus(game),k=kits[p.kit]
  showStage(angle,guide,water)
  $('warning').hidden=!game.players.some(a=>a.team&&a.lock?.to===0)
  $('aim').textContent=p.fill?'正在取水':p.water?target.name+' · '+status(game,p,target):water?'空箱 · 可取水':'空箱 · 去水边'
  $('charge').firstElementChild.style.width=100*p.water/k.tank+'%'
  $('tank').textContent=p.water+' / '+k.tank
  const here=water||p.fill?.w
  $('supply').hidden=!(here&&p.water<k.tank||guide&&p.water&&$('task').hidden)
  $('supply').dataset.dry=!p.water
  $('direction').hidden=!!here
  $('draw').hidden=!here
  $('elapsed').hidden=!p.fill
  if(here){
   $('source').textContent=here.name
   $('draw').textContent=(touch()?'':'R　')+(p.fill?'取消':'取水')
   if(p.fill)$('elapsed').firstElementChild.style.width=100*p.fill.elapsed/p.fill.duration+'%'
  }else if(guide&&!$('supply').hidden){
   $('source').textContent=guide.name+'　'+Math.ceil(guide.d)+' 米'
   $('direction').style.transform='rotate('+wrap(heading(p,guide.route[0])-angle)+'rad)'
  }
  const placed=[]
  for(const id of ['points','task','warning','notice','guide','supply']){
   const elem=$(id)
   if(elem.hidden)continue
   const box=elem.getBoundingClientRect()
   placed.push({x:box.left+box.width/2,y:box.top+box.height/2+14,w:box.width/2,h:box.height/2+18})
  }
  for(const b of game.players.slice(1).sort((a,b)=>(b===target)-(a===target))){
   const el=tags.get(b.id),q=view.project(b,1.89)
   const off=q.d<=0||q.x<46||q.x>innerWidth-46
   const right=wrap(heading(p,b)-angle)>0
   el.className='tag'+(b===target?' locked':'')+(off?' off':'')
   el.textContent=(off&&!right?'◀ ':'')+(!b.team?'队友 · ':'')+b.name+(b.fill?' 取水':b.guard?' ○':'')+(off&&right?' ▶':'')
   const x=off?(right?innerWidth-54:54):q.x
   const y=off?innerHeight*.46:clamp(q.y,innerHeight<550?85:105,innerHeight-68)
   const w=18+el.textContent.length*6.55
   let found=false
   for(const dy of [0,-37,37,72,-72,110,147]){
    const top=clamp(y+dy,48,innerHeight-79)
    for(const delta of [0,-95,95,-190,190]){
     const left=clamp(x+delta,w+5,innerWidth-w-5)
     if(placed.some(t=>Math.abs(t.x-left)<w+t.w+4&&Math.abs(top-t.y)<t.h))continue
     el.style.left=left+'px';el.style.top=top+'px'
     placed.push({x:left,y:top,w,h:35});found=true;break
    }
    if(found)break
   }
   el.hidden=!found
  }
 }
}
