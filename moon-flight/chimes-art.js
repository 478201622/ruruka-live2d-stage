import {tables} from './chimes-tables.js'
import {width,height,step,pull} from './chimes-rules.js'
import {tau,line,shape,box,disc,oval,path,glint,glow,paintBoard,paintRoom} from './chimes-paint.js'
import {silk,puck,porcelain,bridge,chime,saucer} from './chimes-pieces.js'

const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const image=(w,h,draw)=>{
 const pic=document.createElement('canvas')
 pic.width=w*2;pic.height=h*2
 const c=pic.getContext('2d')
 c.scale(2,2);c.translate(w/2,h/2)
 c.lineJoin=c.lineCap='round'
 draw(c)
 return (ctx,x=0,y=0)=>ctx.drawImage(pic,x-w/2,y-h/2,w,h)
}
const launch=image(62,68,puck)
const dish=image(98,106,saucer)
const bells=silk.map((_,j)=>[false,true].map(lit=>image(80,118,c=>chime(c,j,lit))))
const cups=new Map()
function cup(c,t,b){
 const key=t.theme+'-'+b.r
 if(!cups.has(key))cups.set(key,image(b.r*2.35,b.r*2.52,ctx=>porcelain(ctx,b.r,t.theme)))
 cups.get(key)(c)
}
function teapot(c,t,b,time,reduced){
 cup(c,t,b)
 if(reduced)return
 for(let k=0;k<3;k++){
  const phase=(time*.49+k/3)%1
  const x=Math.sin(time*1.8+k*4)*8+(k-1)*9,y=-b.r*(.24+phase*.96)
  c.beginPath();c.moveTo(x,y)
  c.bezierCurveTo(x-18,y-13,x+16,y-24,x,y-38)
  c.save();c.globalAlpha=.36*Math.sin(phase*Math.PI);shape(c,null,'#fff9dc',2.1);c.restore()
 }
}
function hand(c,x,y,a,time,z){
 const wave=(time*.67)%1,f=clamp(wave*1.55,0,1)
 const length=pull*tables[0].guide[0][1]/100
 const d=9+f*(length-9)
 c.save();c.translate(x,y);c.rotate(a)
 c.globalAlpha=.5+.32*Math.sin(time*3)
 for(let k=0;k<3;k++)path(c,'M'+(36+18*k)+' -11l10 11l-10 11',null,'#ffe8a4',4)
 c.globalAlpha=clamp((1-wave)*6,0,1)*.94
 c.translate(d,1);c.rotate(-a-.38)
 c.scale(Math.max(1,.71/z),Math.max(1,.71/z))
 path(c,'M-6 22Q-11 13 -15 10Q-18 3 -11 5L-6 8V-8C-6 -16 1 -16 1 -9V1Q5 -4 8 1Q14 -1 14 5Q21 2 19 13Q17 21 12 26H-2Z','#ffefcd','#553442',2.2)
 box(c,-4,21,18,7,2,'#28aab0','#3c3243',1.6)
 c.restore()
}
function impact(c,e,age,tall){
 if(age<0||age>.56)return
 const note=e.kind==='note',p=age/.56
 c.save();c.globalAlpha=1-p;c.translate(e.x,e.y)
 const power=note?1:.49
 c.scale(power,power)
 disc(c,0,0,15+p*73,null,note?'#fff4b8':'#ffdb9b',3*(1-p))
 for(let k=0;k<9;k++){
  const a=k*2.41+.34,r=(note?33:5)+(p*(41+13*(k%3)))
  glint(c,Math.cos(a)*r,Math.sin(a)*r+18*p*p,(k%3+3)*(1-p*.65),k%2?'#fcffa5':'#fff3ee')
 }
 if(note){
  if(tall)c.rotate(Math.PI/2)
  c.font='bold 30px "Segoe UI Symbol",sans-serif'
  c.textAlign='center';c.fillStyle='#ffeba5'
  c.fillText('♪',18+p*16,-19-p*49)
 }
 c.restore()
}
function guidePath(c,f,time){
 const list=f.frames
 c.save()
 c.beginPath();c.moveTo(list[0].x,list[0].y)
 for(let i=2;i<list.length;i+=2)c.lineTo(list[i].x,list[i].y)
 c.lineTo(f.next.x,f.next.y)
 shape(c,null,'#11323d84',6)
 c.setLineDash([2,11]);c.lineDashOffset=-time*24
 shape(c,null,'#fff9be',4.3);c.setLineDash([])
 for(const e of f.events){
  if(e.kind==='note')continue
  disc(c,e.x,e.y,7,'#fff4bd','#8d492b',1)
  disc(c,e.x,e.y,3,'#fa9966')
 }
 const r=f.aim.angle*Math.PI/180
 c.save();c.translate(list[0].x,list[0].y);c.rotate(r)
 const tail=Math.max(25,pull*f.aim.power/100)
 line(c,-4,-12,-tail,0,'#b2fffbcc',2.5)
 line(c,-4,12,-tail,0,'#b2fffbcc',2.5)
 disc(c,-tail,0,7,'#76f5ee','#cdfffa',2)
 c.rotate(r*-1)
 c.beginPath();c.arc(0,0,32,-Math.PI/2,-Math.PI/2+tau*f.aim.power/100)
 shape(c,null,'#ffdf82',4.2)
 c.restore()
 disc(c,f.next.x,f.next.y,22,'#c3fff133','#edffcf',2.5)
 disc(c,f.next.x,f.next.y,4,'#fdffcb')
 c.restore()
}
function bridgeGuide(c,r,angle,aim){
 const contact=aim?.events.find(e=>e.kind==='gate')
 c.save();c.translate(r.x,r.y)
 if(contact){
  const a=aim.frames[contact.i].angle
  c.rotate(a)
  const end=r.half+r.r
  box(c,-end,-r.r,2*end,2*r.r,r.r,'#ffd4784d','#fff1ae',2.5)
  c.setLineDash([6,6])
  line(c,-r.half,0,r.half,0,'#ffedae',2.1)
 }else if(!aim){
  // The spring stays still while aiming. Arrows show the direction
  // that either end of the bridge will travel on the next launch.
  c.rotate(angle)
  for(let j=0;j<2;j++){
   c.rotate(Math.PI)
   c.beginPath();c.arc(0,0,150,-.13,.21)
   shape(c,null,'#ffde8ccc',2.2)
   path(c,'M139 26L146 41L154 27Q147 31 139 26','#ffe082')
  }
 }
 c.restore()
}
function trail(c,f,n){
 const tail=Math.max(n-31,0)
 for(let i=tail+1;i<=n;i++){
  const p=f.frames[i-1],q=f.frames[i],a=1-(n-i)/32
  c.globalAlpha=.48*a
  line(c,p.x,p.y,q.x,q.y,'#acfefe',a*26)
  c.globalAlpha=a*.95
  line(c,p.x,p.y,q.x,q.y,'#e7fffa',a*5)
 }
 c.globalAlpha=1
}
export function postcard(canvas,i){
 const c=canvas.getContext('2d'),t=tables[i],r=t.rotor
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,canvas.width,canvas.height)
 const z=canvas.width/1100
 c.setTransform(z,0,0,z,50*z,46*z)
 paintBoard(c,i,true)
 c.save();c.translate(t.start.x,t.start.y);dish(c);launch(c);c.restore()
 if(r){c.save();c.translate(r.x,r.y);c.rotate(r.angle);bridge(c,r);c.restore()}
 for(const b of t.cups){c.save();c.translate(b.x,b.y);cup(c,t,b);c.restore()}
 for(const b of t.bells){
  c.save();c.translate(b.x,b.y);c.scale(1.37,1.37);bells[b.flower][0](c);c.restore()
 }
}
export function makeView(background,canvas){
 const base=background.getContext('2d',{alpha:false}),c=canvas.getContext('2d')
 let w,h,z,tall,left,top,dpr,roomWidth,roomHeight,index
 const landscape=(x,y)=>({x:left+x*z,y:top+y*z})
 const portrait=(x,y)=>({x:left+y*z,y:top+(width-x)*z})
 const project=p=>(tall?portrait:landscape)(p.x,p.y)
 function floor(ctx){
  ctx.translate(left,top);ctx.scale(z,z)
  if(tall)ctx.transform(0,-1,1,0,0,width)
 }
 function place(point){
  const p=project(point)
  c.translate(p.x,p.y);c.scale(z,z)
 }
 function size(i){
  index=i
  const r=canvas.getBoundingClientRect()
  w=r.width;h=r.height
  roomWidth=background.clientWidth;roomHeight=background.clientHeight
  dpr=Math.min(devicePixelRatio||1,2,3000/Math.max(1,roomWidth,roomHeight))
  tall=h>w
  z=Math.min(w/((tall?height:width)+95),h/((tall?width:height)+98))
  left=(w-(tall?height:width)*z)/2
  top=(h-(tall?width:height)*z)/2
  canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr)
  background.width=Math.round(roomWidth*dpr);background.height=Math.round(roomHeight*dpr)
  base.setTransform(dpr,0,0,dpr,0,0)
  paintRoom(base,roomWidth,roomHeight)
  base.save();base.translate(r.left,r.top);floor(base)
  paintBoard(base,i)
  const home=tables[i].start
  base.translate(home.x,home.y);dish(base)
  base.restore()
  c.setTransform(dpr,0,0,dpr,0,0)
  c.lineCap=c.lineJoin='round'
 }
 function pullToAim(x,y){
  const dx=tall?-y:x,dy=tall?x:y
  return {degrees:Math.atan2(dy,dx)*180/Math.PI,strength:Math.hypot(dx,dy)*100/(z*pull)}
 }
 function draw(s,now,motion,aim,instruct,reduced){
  const time=reduced?.06:now
  const t=tables[index],f=motion?.path
  const frame=motion?Math.min(f.frames.length-1,Math.floor(motion.age/step)):0
  const piece=f?f.frames[frame]:s
  c.clearRect(0,0,w,h)
  if(t.rotor){
   const r=t.rotor
   c.save();floor(c)
   if(!f||frame===f.frames.length-1)bridgeGuide(c,r,piece.angle,aim)
   c.translate(r.x,r.y);c.rotate(piece.angle);bridge(c,r);c.restore()
  }
  for(const b of t.cups){c.save();place(b);teapot(c,t,b,time,reduced);c.restore()}
  const sequence=aim?.events.filter(e=>e.kind==='note').map(e=>e.j)
  for(const [j,b] of t.bells.entries()){
   const strike=f?.events.find(e=>e.j===j&&e.i<=frame)
   const age=strike?motion.age-strike.i*step:30
   const live=!s.hit.includes(j)&&!strike
   const predicted=live&&sequence?.includes(j)
   c.save();place(b)
   const pulse=Math.sin(time*3+j*2)
   if(live){
    oval(c,0,7,35,31,'#0923324d')
    glow(c,0,0,66,silk[b.flower][1]+'66')
    disc(c,0,0,38+pulse*2,null,predicted?'#fff2a4':'#ffffce86',predicted?4:1.55)
    if(predicted)disc(c,0,0,47+pulse*3,null,'#ffe981',1.6)
   }else{
    glow(c,0,0,63,'#ffdd7768')
    disc(c,0,0,32,'#e9a04740','#ffe47a',1.5)
    for(let k=0;k<3;k++){
     const a=tau*k/3+time*.48
     glint(c,Math.cos(a)*35,Math.sin(a)*35,4+pulse,'#fff4c8')
    }
   }
   const decay=reduced?0:Math.exp(-4*age),swing=Math.sin(19*age)*decay
   const lift=live?1:.74+decay*.48
   c.translate(0,-43)
   c.rotate(.039*Math.sin(time*2.1+2*j)+(strike?((tall?strike.ny:strike.nx)<0?-1:1)*.82*swing:0))
   c.translate(0,43-(live?0:7))
   c.scale(lift,lift)
   bells[b.flower][live?0:1](c)
   c.restore()
  }
  c.save();floor(c)
  if(aim)guidePath(c,aim,time)
  if(f){
   if(frame<f.frames.length-1)trail(c,f,frame)
   if(!reduced)for(const e of f.events)impact(c,e,motion.age-e.i*step,tall)
  }
  c.restore()
  // Keep numbers legible over crossing aim lines and the landing ring.
  if(sequence?.length>1){
   for(const [n,j] of sequence.entries()){
    c.save();place(t.bells[j])
    c.translate(31,-31)
    const scale=clamp(.73/z,1,1.85)
    c.scale(scale,scale)
    disc(c,0,0,12,'#ffda82','#562738',1.9)
    c.fillStyle='#4c2525';c.font='800 16px system-ui,sans-serif'
    c.textAlign='center';c.textBaseline='middle';c.fillText(n+1,0,-.5)
    c.restore()
   }
  }
  c.save();place(piece)
  if(!f&&!aim){
   glow(c,0,0,61,'#75fffe87')
   disc(c,0,0,29+2*Math.sin(time*4),null,'#bcffffd6',2.2)
  }
  launch(c);c.restore()
  if(instruct&&!aim&&!f){
   const p=project(piece)
   c.save();c.translate(p.x,p.y);c.scale(z,z)
   hand(c,0,0,tall?Math.PI/2:Math.PI,time,z)
   c.restore()
  }
 }
 return {size,draw,pullToAim,get tall(){return tall}}
}
