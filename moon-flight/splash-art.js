import {teams,guest,oval,line,box,star,path} from './splash-ink.js'
import {stageGround,adorn} from './splash-lights.js'
import {intent,waterTask,wantsWater} from './splash-quest.js'
import {field,boards,kits,guests,sight,traceWater,shieldTime,sources,fillTicks,nearWater} from './splash-rules.js'
import {festivalFloor,blockArt} from './splash-scenery.js'

const PI=Math.PI
const textFace=' "Microsoft YaHei UI","PingFang SC",sans-serif'
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
export function makeView(pond,action){
 const c=action.getContext('2d'),floor=pond.getContext('2d',{alpha:false})
 let tall=false,z=1,ox=0,oy=0,ratio=1,props=[],fx=[],visual=0
 const tags=[]
 const project=p=>tall?{x:p.y,y:field.w-p.x}:{x:p.x,y:p.y}
 function world(x,y){
  const u=(x-ox)/z,v=(y-oy)/z
  return tall?{x:field.w-v,y:u}:{x:u,y:v}
 }
 function screen(p){
  const q=project(p)
  return {x:ox+q.x*z,y:oy+q.y*z}
 }
 function resize(lobby,pad,arena=0,chapter=null){
  const W=innerWidth,H=innerHeight
  ratio=Math.min(devicePixelRatio||1,2,Math.sqrt(3600000/(W*H)))
  for(const node of [pond,action]){
   node.width=Math.round(W*ratio);node.height=Math.round(H*ratio)
  }
  tall=H>W*1.14
  const w=tall?field.h:field.w,h=tall?field.w:field.h
  const top=chapter&&H<600?60:H<600?47:W<640?68:89
  const low=(pad?(tall?Math.min(W*.27,H*.145)+28:W/H>1.78?37:92):72)+(chapter&&pad&&tall?42:0)
  const side=pad&&!tall&&W/H>1.76?88:tall?13:30
  z=lobby?Math.max(W/(w+160),H/(h+215)):Math.min((W-2*side)/w,(H-top-low)/h)
  z=Math.max(.12,z)
  ox=(W-z*w)/2;oy=(H-z*h+(lobby?0:top-low))/2
  floor.setTransform(ratio*z,0,0,ratio*z,ratio*ox,ratio*oy)
  festivalFloor(floor,w,h,{left:-ox/z-4,top:-oy/z-4,right:(W-ox)/z+4,bottom:(H-oy)/z+4},tall,boards[arena].theme??arena,boards[arena].id,chapter?.index===4&&chapter.tide)
  props=boards[arena].cover.map(b=>{
   const obj=tall?{x:b.y,y:field.w-b.x-b.w,w:b.h,h:b.w,kind:b.kind}:b
   const img=document.createElement('canvas'),factor=Math.min(3,Math.max(1,Math.ceil(z*ratio)))
   img.width=(obj.w+52)*factor;img.height=(obj.h+86)*factor
   const ctx=img.getContext('2d')
   ctx.scale(factor,factor);ctx.translate(26-obj.x,52-obj.y)
   ctx.lineCap=ctx.lineJoin='round';blockArt(ctx,obj)
   return {...obj,img,depth:obj.y+obj.h}
  })
  if(lobby){
   for(const b of props)floor.drawImage(b.img,b.x-26,b.y-52,b.w+52,b.h+86)
  }
 }
 function emit(events,tick){
  for(const e of events){
   if(!['hit','block','fall','bounce'].includes(e.type))continue
   const position=project(e),hit=e.type==='hit',tone=teams[e.team]
   if(e.type==='bounce'){
    const normal=Math.atan2(e.ny,e.nx)-(tall?PI/2:0)
    for(let i=-3;i<=3;i++){
     const a=normal+i*.34,r=120+36*(i%2)
     fx.push({x:position.x,y:position.y-18,vx:Math.cos(a)*r,vy:Math.sin(a)*r-48,
      color:i%2?'#fffafa':tone.lit,life:.32,start:tick,r:3+i%3})
    }
    fx.push({x:position.x,y:position.y-18,ring:true,life:.22,start:tick})
    continue
   }
   const n=hit?19:e.type==='block'?10:5
   for(let i=0;i<n;i++){
    const a=2*PI*i/n+tick*.3,r=50+(i*57)%132
    fx.push({x:position.x,y:position.y-18,vx:Math.cos(a)*r,vy:Math.sin(a)*r*.89-75,
     color:i%3===0?'#fffffc':tone.lit,life:hit?.55:.33,start:tick,r:2+i%5})
   }
   if(hit)fx.push({x:position.x,y:position.y-71,label:e.together?'配合 +1':'+1',life:.74,start:tick,color:e.together?'#ffe699':tone.pale})
  }
 }
 function effects(tick,occupied){
  for(const f of fx){
   const d=(tick-f.start)/60
   if(d>f.life)continue
   const u=d/f.life
   c.globalAlpha=1-u*u
   if(f.ring){oval(c,f.x,f.y,5+u*23,5+u*23,null,'#e5ffff',3)}
   else if(f.label){
    c.fillStyle=f.color;c.textAlign='center';c.strokeStyle='#152b48';c.lineWidth=6
    const size=f.label.length>2?Math.max(18,12/z):Math.max(30,18/z)
    c.font='900 '+size+'px'+textFace
    const half=c.measureText(f.label).width*.5
    // Pick one clear side when the score appears, so it never vibrates
    // between labels as the players move away from the splash.
    const edge=half+5/z
    if(f.offset===undefined){
     const room=Math.max(34/z,35)+half
     f.offset=[room,-room,0].find(dx=>{
      const x=f.x+dx
      return x>=edge-ox/z&&x<=(innerWidth-ox)/z-edge&&occupied.every(b=>
       x+half+3<b.x||x-half-3>b.x+b.w||f.y+4<b.y||f.y-size-21>b.y+b.h)
     })??room
    }
    const x=clamp(f.x+f.offset,edge-ox/z,(innerWidth-ox)/z-edge)
    const y=Math.max(f.y-30*u,(72-oy)/z)
    c.strokeText(f.label,x,y);c.fillText(f.label,x,y)
   }else{
    const x=f.x+f.vx*d,y=f.y+f.vy*d+260*d*d
    if(f.r===6)star(c,x,y,12*(1-u*.6),f.color)
    else oval(c,x,y,f.r*(1-u*.44),f.r*(1-u*.44),f.color)
   }
  }
  c.globalAlpha=1
  fx=fx.filter(f=>tick-f.start<=f.life*60)
 }
 function goalLine(a,b,color,thick,dash=9){
  c.save();c.setLineDash([dash,dash*.83]);c.lineDashOffset=-visual*27
  line(c,a.x,a.y-18,b.x,b.y-18,'#17213b90',thick+1.8)
  line(c,a.x,a.y-18,b.x,b.y-18,color,thick)
  c.restore()
 }
 function beam(a){
  if(!a.lock)return
  const {end,blocked}=traceWater(a,a.lock)
  const r=project(a),p=project(end),fraction=1-a.lock.left/a.lock.duration
  const col=a.team===1?'#ff8d81':'#71f8ff'
  const T=a.team===1?1:.46
  c.globalAlpha=blocked ? .70 : T
  goalLine(r,p,col,2+fraction*3,10)
  if(blocked)star(c,p.x,p.y-18,12,'#ffea9c')
  else oval(c,p.x,p.y-18,24+16*(1-fraction),24+16*(1-fraction),col+'21',col,3)
  c.globalAlpha=1
 }
 function heroSignal(g,mark,route){
  const p=g.players[0],r=project(p)
  if(route?.length){
   let prev=r
   for(const step of route){
    const to=project(step)
    c.save();c.setLineDash([3,10]);line(c,prev.x,prev.y,to.x,to.y,'#ffe495',3);c.restore()
    prev=to
   }
   oval(c,prev.x,prev.y,15,9,null,'#ffde71',3)
  }
  if(!p.water||p.filling!==-1)return
  const t=sight(g,p,mark)
  if(!t)return
  const q=project(t.end)
  const color=t.clear&&t.near?'#acfff9':'#ffda93'
  goalLine(r,q,color+'a9',2,4)
  if(!t.clear||!t.near){
   line(c,q.x-6,q.y-24,q.x+6,q.y-12,color,3)
   line(c,q.x+6,q.y-24,q.x-6,q.y-12,color,3)
  }else{
   const b=project(t.b)
   for(let n=0;n<4;n++){
    c.beginPath();c.arc(b.x,b.y-22,38,PI/2*n-.26,PI/2*n+.26)
    c.strokeStyle='#c3feff';c.lineWidth=3.5;c.stroke()
   }
  }
 }
 function actor(a,t){
  const r=project(a),tone=teams[a.team]
  const size=clamp(.66+.085/z,.72,.93)
  c.save();c.translate(r.x,r.y)
  oval(c,0,2,30,13,'#1b143e69')
  oval(c,0,0,29,13,tone.mid+'50',tone.lit,3.5)
  if(a.id===0)oval(c,0,0,34,16,null,'#fff6ad',2.1)
  if(a.hurt>.06){
   const size=31+Math.sin(t*7)*2
   oval(c,0,-22,size,size,tone.lit+'26','#e6ffffaa',2)
  }
  guest(c,{...a,look:a.look-(tall?PI/2:0),hurt:a.hurt>shieldTime-.32?1:0},size,t)
  if(a.hurt>.05){
   const F=a.hurt/shieldTime
   c.beginPath();c.arc(0,-22,33,-PI/2,-PI/2+F*2*PI);c.strokeStyle='#ecffffba';c.lineWidth=2.6;c.stroke()
  }
  c.restore()
 }
 function badge(a,occupied,pinned,action=''){
  const r=project(a),tone=teams[a.team]
  const s=clamp(1/z,.84,1.8)
  const text=(pinned?'◆ ':'')+(a.id===0?'你':guests[a.id].name)+(action?'·'+action:'')
  const h=20*s,w=((pinned?62:a.id===0?36:48)+(action?31:0))*s
  let y=r.y-76-10*s
  const cap=(innerHeight<600?41:innerWidth<640?47:62)
  let x=clamp(r.x,(w*.5)-ox/z+3,(innerWidth-ox)/z-w*.5-3)
  const options=[[x,y],[x,r.y+19],[x+w*.8,r.y-34],[x-w*.8,r.y-34]]
  const free=options.find(([u,v])=>v*z+oy>=cap&&(u-w/2)*z+ox>2&&(u+w/2)*z+ox<innerWidth-2&&
   occupied.every(b=>u+w/2<b.x||u-w/2>b.x+b.w||v+h<b.y||v>b.y+b.h))
  if(free){x=free[0];y=free[1]}
  else if(y*z+oy<cap)y=r.y+20
  const rect={x:x-w/2,y,w,h}
  occupied.push(rect)
  if(a.team===1)tags.push({...rect,id:a.id})
  box(c,x-w/2,y,w,h,h/2,pinned?'#773852':tone.dark,pinned||a.id===0?'#ffe590':tone.lit,pinned?3*s:1.5*s)
  c.textAlign='center';c.fillStyle=pinned?'#fff4a9':'#fff';c.font='bold '+12*s+'px'+textFace
  c.fillText(text,x,y+14.3*s)
  if(a.id===0&&Math.abs(x-r.x)<w*.6){
   const u=y<r.y?y+h:y,sign=y<r.y?1:-1
   c.beginPath();c.moveTo(x-5*s,u);c.lineTo(x+5*s,u);c.lineTo(x,u+6*s*sign)
   c.fillStyle='#ffe78e';c.fill()
  }
 }

 function stream(b){
  const p=project(b),a=Math.atan2(b.vy,b.vx)-(tall?PI/2:0)
  const d=Math.max(2,Math.min(42,kits[b.byKit].range-b.left))
  const col=teams[b.team],r=b.r
  c.save();c.translate(p.x,p.y-19);c.rotate(a)
  line(c,-d,0,0,0,col.dark+'c9',r*1.45)
  line(c,-d,0,0,0,col.mid,r*1.15)
  line(c,-d*.86,-r*.15,0,-r*.15,col.pale,r*.32)
  oval(c,0,0,r+1,r,col.lit,col.dark,2)
  oval(c,r*.18,-r*.27,r*.49,r*.32,'#fffdef')
  oval(c,-d-7,3,3.5,3,col.lit)
  c.restore()
 }
 // The indicator, pointer target and intake stream use the painted
 // surface, while reach and route planning use the solid on the ground.
 function surface(w){
  const p=project({x:w.cx,y:w.cy})
  p.y-=w.kind==='barrel'?30:20
  return p
 }
 function waterAt(g,x,y){
  const u=(x-ox)/z,v=(y-oy)/z
  for(const w of sources[g.arena]){
   const p=surface(w),dx=Math.abs(p.x-u),dy=Math.abs(p.y-v)
   const rx=(tall?w.h:w.w)*.47,ry=(tall?w.w:w.h)*.47
   if(Math.hypot(dx*z,dy*z)<19||Math.hypot(dx/rx,dy/ry)<1)return w.id
  }
  return -1
 }
 function waterArt(g){
  const player=g.players[0],k=kits[player.kit]
  const low=player.water<=Math.ceil(k.tank*.25)||waterTask(g)
  const here=nearWater(player)
  for(const w of sources[g.arena]){
   const {x,y}=surface(w)
   const golden=g.quest?.required===w.id
   const active=low&&wantsWater(g,w.id)||here===w.id&&player.water<k.tank&&wantsWater(g,w.id)
   const pulse=(1+Math.sin(visual*5))*.5
   const scale=clamp(1/z,.88,1.7)*(active?1.1:.8)
   c.save();c.translate(x,y)
   c.scale(scale,scale)
   if(active){
    oval(c,0,0,18+pulse*5,18+pulse*5,'#fff0a432','#fff89ea8',1.5)
    oval(c,0,0,16,16,golden?'#b25c21':'#0d6477','#fff2a2',2.6)
    if(golden){
     path(c,'M-9 -31L0 -27L9 -31L0 -18Z','#ffe697','#7e3f29',1.5)
     star(c,13,10,10,'#fff7b1')
    }
   }else oval(c,0,0,14.4,14.4,'#094069ac','#c1feff',1.6)
   path(c,'M0 -10C-3 -5 -8 -1 -8 4A8 7 0 0 0 8 4C8 -1 3 -5 0 -10Z',golden?'#ffda62':'#63eaff','#f3ffff',1.6)
   path(c,'M-4 2Q-5 5 -2 6',null,'#ffffff',2)
   c.restore()
  }
  for(const a of g.players){
   if(a.filling===-1)continue
   const lip=surface(sources[g.arena][a.filling]),p=project(a)
   const t=a.fill/fillTicks
   const end={x:p.x+(lip.x-p.x)*.26,y:p.y-19}
   const R=clamp(34/z,31,44)
   oval(c,p.x,p.y-21,R,R,null,'#0b4265cf',5)
   c.beginPath();c.arc(p.x,p.y-21,R,-PI/2,t*PI*2-PI/2)
   c.strokeStyle='#8bffff';c.lineWidth=4;c.stroke()
   for(let j=0;j<9;j++){
    const q=(t*2.4+j/9)%1
    const x=lip.x+(end.x-lip.x)*q,y=lip.y+(end.y-lip.y)*q-Math.sin(PI*q)*29
    oval(c,x,y,j%3?3.8:2.3,j%3?3.8:2.3,j%3?'#60d8fc':'#fff','#e6fff7',1.4)
   }
  }
 }
 function paint(g,time,mark,route){
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,action.width,action.height)
  tags.length=0
  if(!g)return
  visual=time
  c.setTransform(z*ratio,0,0,z*ratio,ox*ratio,oy*ratio)
  c.lineCap=c.lineJoin='round'
  for(let n=0;n<14;n++){
   const x=(tall?field.h:field.w)*((n*.451+time*.014)%1)
   const y=(tall?field.w:field.h)*((n*.153+time*.032)%1)
   c.save();c.translate(x,y);c.rotate(time*1.2+n)
   oval(c,0,0,4.5,2,'#ffc4c5aa');c.restore()
  }
  if(g.quest)stageGround(c,g,time,project,z)
  if(g.winner===null){
   heroSignal(g,mark,route)
   for(const a of g.players)beam(a)
  }
  if(g.signal){
   const p=project(g.players[g.signal.on]),f=(g.tick-g.signal.at)/60
   c.save();c.translate(p.x,p.y)
   const radius=36+Math.cos(6*f)*3
   oval(c,0,0,radius,16,null,'#ffe48c',3.8)
   if(f<.6){c.globalAlpha=1-f/.6;oval(c,0,0,40+60*f,19+25*f,null,'#ffe48c',3.8)}
   c.restore()
  }
  const layer=props.concat(g.players.map(a=>({a,depth:project(a).y})))
  layer.sort((a,b)=>a.depth-b.depth)
  for(const b of layer){
   if(b.a){actor(b.a,time);if(g.quest)adorn(c,g,b.a,time,project)}
   else{
    if(g.players.some(a=>{
     const p=project(a)
     return p.x>b.x-18&&p.x<b.x+b.w+18&&p.y>b.y-39&&p.y<b.y
    }))c.globalAlpha=.65
    c.drawImage(b.img,b.x-26,b.y-52,b.w+52,b.h+86);c.globalAlpha=1
   }
  }
  if(g.winner===null)waterArt(g)
  for(const s of g.shots)stream({...s,byKit:g.players[s.by].kit})
  const occupied=g.players.map(a=>{
   const p=project(a)
   return {x:p.x-23,y:p.y-64,w:46,h:61}
  })
  for(const a of g.players){
   const order=g.quest&&a.id?(a.bound?'被困':a.filling!==-1?'取水':intent(g,a)?.kind):''
   badge(a,occupied,g.signal?.on===a.id,order)
  }
  effects(Math.max(g.tick,time*60),occupied)
 }
 function target(g,x,y){
  if(!g)return -1
  const u=(x-ox)/z,v=(y-oy)/z
  for(const tag of tags){
   if(u>=tag.x&&u<=tag.x+tag.w&&v>=tag.y&&v<=tag.y+tag.h)return tag.id
  }
  let id=-1,d=Infinity
  for(const a of g.players){
   if(!a.team)continue
   const p=screen(a),r=Math.hypot(x-p.x,(y-p.y+29*z)*.76)
   if(r<Math.max(27,38*z)&&r<d){id=a.id;d=r}
  }
  return id
 }
 return {resize,screen,world,paint,emit,target,waterAt,clear(){fx=[]},
  vector(x,y){return tall?{x:-y,y:x}:{x,y}}}
}
