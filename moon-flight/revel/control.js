import {clamp} from '../sim.js'
const commands={e:'play',' ':'play',r:'restart',m:'menu',g:'map',j:'parades',c:'follow',t:'tour',f:'lens',v:'walk',h:'clean',p:'photo',l:'loop',x:'stop','1':'bloom','2':'wave','3':'sky','?':'help',Escape:'back',q:'near','4':'note/0','5':'note/1','6':'note/2','7':'note/3','8':'note/4','9':'note/5','0':'note/6',',':'prev','.':'next'}
const moveKeys=['w','a','s','d','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Shift']
const name=e=>e.key.length===1?e.key.toLowerCase():e.key
export function bind({canvas,stick,blocked,action,unlock,tap,drag,zoom,hover,instrument,playKeys}){
  const keys=new Set(),pointers=new Map()
  let pad=null
  function clear(){
    keys.clear();pointers.clear();pad=null
    stick.firstElementChild.style.transform=''
    canvas.classList.remove('turning')
  }
  function controls(){
    const down=(a,b)=>Number(keys.has(a)||keys.has(b))
    return {side:pad?.x??down('d','ArrowRight')-down('a','ArrowLeft'),
      forward:pad?.y??down('w','ArrowUp')-down('s','ArrowDown'),sprint:pad?.fast||keys.has('Shift')}
  }
  addEventListener('keydown',e=>{
    if(e.metaKey||e.altKey||e.ctrlKey||e.isComposing||blocked())return
    const k=name(e)
    if(e.target.matches('input,select')&&['ArrowLeft','ArrowRight','Home','End','ArrowDown','ArrowUp',' '].includes(k))return
    if(e.target.matches('button')&&(k===' '||k==='Enter'))return
    const cmd=commands[k],move=moveKeys.includes(k)
    if(!cmd&&!move)return
    e.preventDefault()
    if(e.repeat)return
    unlock()
    if(move){
      if(k!=='Shift')action('step')
      keys.add(k)
    }else action(cmd)
  })
  addEventListener('keyup',e=>keys.delete(name(e)))
  addEventListener('blur',clear)
  document.addEventListener('visibilitychange',clear)
  canvas.addEventListener('pointerdown',e=>{
    if(e.button!==0||blocked()||pointers.size>=2)return
    unlock()
    canvas.focus({preventScroll:true})
    canvas.setPointerCapture(e.pointerId)
    const first=pointers.size===0&&instrument?.(e.clientX,e.clientY,true)
    pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,moved:false,first,played:false})
    if(pointers.size>1)for(const p of pointers.values()){p.moved=true;p.first=null}
  })
  canvas.addEventListener('pointermove',e=>{
    if(blocked())return
    const p=pointers.get(e.pointerId)
    if(!p){if(e.pointerType==='mouse')hover(e.clientX,e.clientY);return}
    const dx=e.clientX-p.x,dy=e.clientY-p.y
    if(!p.moved&&Math.hypot(dx,dy)<5)return
    p.moved=true
    canvas.classList.add('turning')
    if(pointers.size===2){
      const other=Array.from(pointers.values()).find(v=>v!==p)
      const d=Math.hypot(e.clientX-other.x,e.clientY-other.y)
      if(d>6)zoom(clamp(Math.hypot(p.x-other.x,p.y-other.y)/d,.67,1.45))
    }else if(p.first?.kind==='ink'||p.first?.kind==='mote'){
      if(!p.played){playKeys(null,p.first);p.played=true}
      const q=instrument(e.clientX,e.clientY)
      if(q?.kind===p.first.kind)playKeys(p.first,q)
    }else if(p.first){
      if(!p.played){playKeys(null,p.first);p.played=true}
      const pick=instrument(e.clientX,e.clientY)
      if(pick&&pick.kind===p.first.kind&&pick.index!==p.first.index){
        playKeys(p.first,pick)
        p.first=pick
      }
    }else{
      const speed=clamp(185/innerWidth,.102,.33)
      drag(dx*speed,dy*speed*.82)
    }
    p.x=e.clientX;p.y=e.clientY
  })
  function end(e){
    const pos=pointers.get(e.pointerId)
    pointers.delete(e.pointerId)
    if(!pointers.size)canvas.classList.remove('turning')
    if(e.type==='pointerup'&&pos&&!pos.moved&&!blocked())tap(e.clientX,e.clientY)
  }
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(ev,end)
  canvas.addEventListener('wheel',e=>{
    if(blocked())return
    e.preventDefault()
    zoom(Math.exp(clamp(e.deltaY*(e.deltaMode?.038:.00138),-.34,.34)))
  },{passive:false})
  function turn(e){
    if(!pad||pad.id!==e.pointerId)return
    const dx=e.clientX-pad.x0,dy=pad.y0-e.clientY,d=Math.hypot(dx,dy)
    const scale=Math.max(d,pad.span)
    pad.x=dx/scale;pad.y=dy/scale;pad.fast=d>1.25*pad.span
    stick.firstElementChild.style.transform='translate('+pad.x*pad.span+'px,'+(-pad.y*pad.span)+'px)'
  }
  stick.addEventListener('pointerdown',e=>{
    if(blocked()||pad)return
    unlock()
    const r=stick.getBoundingClientRect()
    stick.setPointerCapture(e.pointerId)
    pad={id:e.pointerId,x0:r.x+r.width*.5,y0:r.y+r.height*.5,span:r.width*.29}
    turn(e)
  })
  stick.addEventListener('pointermove',turn)
  for(const ev of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(ev,e=>{
    if(pad?.id!==e.pointerId)return
    pad=null;stick.firstElementChild.style.transform=''
  })
  function heldPad(){
    const first=pointers.size===1&&pointers.values().next().value.first
    return first?.kind==='pad'||first?.kind==='mote'?first.spot:null
  }
  return {clear,controls,heldPad}
}
