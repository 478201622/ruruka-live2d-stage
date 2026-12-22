// Original vector artwork. The room and lacquer board are painted once
// per layout. All ornament positions are seeded and have no game state.
export const tau=2*Math.PI
export function shape(c,fill,stroke,line=1){
 if(fill){c.fillStyle=fill;c.fill()}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=line;c.stroke()}
}
export function oval(c,x,y,rx,ry,fill,stroke,line){
 c.beginPath();c.ellipse(x,y,rx,ry,0,0,tau);shape(c,fill,stroke,line)
}
export function disc(c,x,y,r,fill,stroke,line){oval(c,x,y,r,r,fill,stroke,line)}
export function box(c,x,y,w,h,r,fill,stroke,line){
 c.beginPath();c.roundRect(x,y,w,h,r);shape(c,fill,stroke,line)
}
export function line(c,x,y,u,v,col,w=1){
 c.beginPath();c.moveTo(x,y);c.lineTo(u,v);shape(c,null,col,w)
}
export function path(c,curve,fill,stroke,w=1){
 const p=new Path2D(curve)
 if(fill){c.fillStyle=fill;c.fill(p)}
 if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(p)}
}
function stops(g,colors){
 colors.forEach((a,i)=>g.addColorStop(i/(colors.length-1),a))
 return g
}
export function linear(c,x,y,u,v,...colors){return stops(c.createLinearGradient(x,y,u,v),colors)}
export function radial(c,x,y,r,...colors){return stops(c.createRadialGradient(x,y,0,x,y,r),colors)}
export function glow(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00')
 disc(c,x,y,r,g)
}
function rng(key){
 return ()=>{key=(Math.imul(key,1664525)+1013904223)>>>0;return key/4294967296}
}
export function flower(c,x,y,r,tone='#ffafd3',core='#ffebae',angle=.3){
 c.save();c.translate(x,y);c.rotate(angle)
 for(let i=0;i<5;i++){
  c.rotate(tau/5)
  c.beginPath();c.moveTo(0,0)
  c.bezierCurveTo(-r*.88,-r*.56,-r*.34,-r*1.31,0,-r*.82)
  c.bezierCurveTo(r*.33,-r*1.31,r*.84,-r*.56,0,0)
  shape(c,tone)
  line(c,0,0,0,-r*.58,core,r*.055)
 }
 disc(c,0,0,r*.19,core)
 c.restore()
}
export function glint(c,x,y,r,col){
 c.beginPath();c.moveTo(x,y-r)
 c.quadraticCurveTo(x,y,x+r*.78,y);c.quadraticCurveTo(x,y,x,y+r)
 c.quadraticCurveTo(x,y,x-r*.78,y);c.quadraticCurveTo(x,y,x,y-r)
 shape(c,col)
}
function lantern(c,x,y,k){
 c.save();c.translate(x,y);c.scale(k,k)
 box(c,-2,-145,4,133,1,'#502333')
 glow(c,0,7,111,'#ff954756')
 glow(c,0,2,68,'#ff765989')
 box(c,-21,-45,42,88,8,'#351a2a','#eea950',2)
 oval(c,0,0,31,41,radial(c,-6,3,42,'#fffee8','#ffce84','#e86550','#ad3845'),'#ffca6b',1.3)
 for(let y=-36;y<37;y+=7){
  const w=31*Math.sqrt(1-y*y/(41*41))
  c.beginPath();c.moveTo(-w,y);c.quadraticCurveTo(0,y+5,w,y)
  shape(c,null,'#be343c65',1.6)
 }
 flower(c,0,0,12,'#cd3743','#ffc670')
 for(const i of [-1,1]){
  box(c,-18,38*i-4,36,8,2,'#602834','#f5ba63')
 }
 line(c,0,43,0,55,'#deb849',2)
 disc(c,0,51,4,'#f7c57b')
 for(let i=-3;i<=3;i++)line(c,i,55,i*1.7,82+Math.sin(i*4)*3,'#ca3f42',1.5)
 c.restore()
}

function branch(c,x,y,s,mirror=false){
 const rnd=rng(mirror?387:871)
 c.save();c.translate(x,y);c.scale(mirror?-s:s,s)
 const points=[]
 function grow(u,v,a,n,w){
  const d=n*(.88+rnd()*.22),xx=u+Math.cos(a)*d,yy=v+Math.sin(a)*d
  c.beginPath();c.moveTo(u,v);c.quadraticCurveTo((u+xx)*.5-7,(v+yy)*.5+8,xx,yy)
  shape(c,null,'#3a1f38',w)
  shape(c,null,'#88445171',w*.4)
  if(w<=3.5){points.push([xx,yy]);return}
  grow(xx,yy,a-.15+rnd()*.35,n*.74,w*.64)
  grow(xx,yy,a-.72+rnd()*.25,n*.65,w*.48)
  if(w<10)grow(xx,yy,a+.61,n*.6,w*.55)
 }
 grow(-20,0,.32,95,17)
 for(const [u,v] of points){
  for(let i=0;i<8;i++){
   const k=3+rnd()*9
   const col=['#8f3958','#d95978','#ffc2bb','#ffe4cf','#ffacbc'][Math.floor(rnd()*5)]
   flower(c,u+(rnd()-.5)*56,v+(rnd()-.5)*32,k,col,'#ffd181',rnd()*4)
  }
 }
 c.restore()
}

// Lamplit veranda, reflected moonlight and a loosely brushed wood grain.
export function paintRoom(c,w,h){
 const rand=rng(112),large=w>h
 const z=Math.min(w/910,h/570)*1.25
 c.lineCap='round'
 box(c,0,0,w,h,0,linear(c,0,0,0,h*.67,'#0f1836','#414570','#70617d','#202c4c'))
 const moon=w*.78
 glow(c,moon,h*.114,h*.25,'#ffd68f80')
 disc(c,moon,h*.114,h*.063,'#ffdd9a')
 for(let j=0;j<3;j++){
  c.beginPath();c.moveTo(0,h*.5)
  for(let i=0;i<=100;i++){
   const f=i/100
   c.lineTo(f*w,h*(.19+.053*j+Math.sin(f*18+j*6)*.045+Math.sin(f*41+j*2.4)*.017+rand()*.023))
  }
  c.lineTo(w,h*.5);c.closePath()
  shape(c,['#494666','#302f52','#181e3b'][j])
 }
 box(c,0,h*.33,w,h*.28,0,linear(c,0,h*.33,0,h*.6,'#223956','#16263d'))
 for(let j=0;j<140;j++){
  const x=rand()*w,y=h*(.34+.22*rand())
  line(c,x,y,x+rand()**2*43,y,'#b5b5cd32',.5+rand()*1.3)
 }
 for(let i=0;i<90;i++){
  const x=rand()*w,y=rand()*h*.35
  if(i%4===0)glow(c,x,y,10,'#ffd79b54')
  disc(c,x,y,rand()*1.5,'#ffffcd98')
 }
 const sash=Math.max(w*.05,44*z)
 for(const side of [0,w]){
  c.save();c.translate(side,0);if(side)c.scale(-1,1)
  box(c,0,0,sash,h*.59,0,linear(c,0,0,sash,0,'#532f45','#cd775e','#633349'))
  for(let i=0;i<=5;i++)line(c,i*sash/5,0,i*sash/5,h*.59,'#241325',3*z)
  for(let i=0;i<13;i++)line(c,0,i*h*.046,sash,i*h*.046,'#28172b',2*z)
  box(c,sash-5*z,0,14*z,h*.62,3,linear(c,sash-5*z,0,sash+10*z,0,'#2b1119','#6b3431','#271726'))
  c.restore()
 }
 for(const f of [.17,.83])box(c,w*f-8*z,0,16*z,h*.6,0,'#221326b0')
 const horizon=h*(large?.48:.55)
 box(c,0,horizon-15,w,20,0,'#432026')
 box(c,0,horizon-13,w,3,0,'#ef935c85')
 box(c,0,horizon,w,h-horizon,0,linear(c,0,horizon,0,h,'#291522','#613035','#402130','#251826'))
 for(let k=0;k<6;k++){
  const y=horizon+(h-horizon)*k/6
  line(c,0,y,w,y,'#0a0b1db0',4);line(c,0,y+3,w,y+3,'#f5ac672c')
 }
 for(let k=0;k<550;k++){
  const x=rand()*w,y=horizon+rand()*(h-horizon),d=(30+rand()**2*400)*z
  c.beginPath();c.moveTo(x-d,y);c.bezierCurveTo(x-d*.4,y-2,x+d*.32,y+4,x+d,y)
  shape(c,null,k%3?'#ffc8850a':'#15091440',rand()*2+.3)
 }
 const lampScale=large?z:Math.max(.66,z)
 for(const x of [sash+30*z,w-sash-28*z])lantern(c,x,h*.214,lampScale)
 branch(c,-z*70,18,z);branch(c,w+40*z,4,z*.9,true)
 for(let i=0;i<30;i++){
  const x=rand()*w,y=rand()*h
  glow(c,x,y,rand()*22,'#ffc68656')
 }
 box(c,0,0,w,h,0,radial(c,w*.5,h*.46,Math.hypot(w,h)*.56,'#10091908','#120b2211','#14071983'))
 box(c,0,0,w,h*.18,0,linear(c,0,0,0,h*.18,'#0c0f23df','#07152e00'))
 box(c,0,h*.79,w,h*.21,0,linear(c,0,h*.79,0,h,'#11112700','#181125dd'))
 for(let i=0;i<24;i++){
  const x=rand()*w,y=h*(.58+rand()*.46),r=(2+rand()*4)*z
  c.save();c.translate(x,y);c.rotate(rand()*tau)
  oval(c,0,0,r,r*.43,'#f1a6b484')
  c.restore()
 }
}
// Fine gold inlay and slightly uneven pigments belong to the board itself.
function seigai(c,w,h){
 c.beginPath()
 for(let y=-40;y<h+100;y+=26){
  for(let x=(y+40)%52?-35:0;x<w+50;x+=70){
   for(let r=9;r<=35;r+=6){
    c.moveTo(x-r,y);c.arc(x,y,r,Math.PI,tau)
   }
  }
 }
 shape(c,null,'#ffe5b312',.9)
}
function koi(c,x,y,k,a,paint){
 c.save();c.translate(x,y);c.rotate(a);c.scale(k,k)
 path(c,'M-16 30Q-52 10 -53 38Q-39 39 -18 58 M16 34Q36 11 54 11Q55 35 18 49',paint)
 path(c,'M0 -75C37 -55 34 -4 7 36Q-17 73 -2 93Q11 91 28 100Q10 115 9 132Q-12 111 -6 96C-34 77 -5 40 -18 22C-50 -31 -19 -76 0 -75',paint)
 for(let i=0;i<4;i++)for(let j=-1;j<=1;j++){
  c.beginPath();c.arc(j*12+(i%2)*6-3,-23+i*14,6,0,Math.PI);shape(c,null,'#0b4e5370',1.8)
 }
 disc(c,-14,-49,3,'#0b4e5399');disc(c,14,-49,3,'#0b4e5399')
 c.restore()
}
function leaf(c,x,y,r,angle,tone,edge){
 c.save();c.translate(x,y);c.rotate(angle)
 c.beginPath();c.moveTo(0,0);c.arc(0,0,r,.2,tau-.2);c.closePath()
 shape(c,tone,edge,1.5)
 for(let j=0;j<12;j++){
  const a=j*tau/12+.24
  line(c,0,0,Math.cos(a)*r,Math.sin(a)*r,edge,.75)
 }
 c.restore()
}
function leaves(c,n){
 const hues=[['#125c58','#e6d19c'],['#78414e','#fabc7e'],['#37366d','#c1bdf0']][n]
 const [tone,edge]=hues
 c.save();c.globalAlpha=.45
 for(const [x,y,r,k] of [[0,0,120,.68],[142,6,59,.5],[47,136,48,1.6],[850,570,83,3.3],[982,526,97,2.7],[1005,377,54,4.2]]){
  leaf(c,x,y,r,k,tone,edge+'8a')
 }
 for(const [x,y,r] of [[82,50,35],[125,1,24],[14,87,24],[954,459,40],[898,516,28]]){
  c.save();c.translate(x,y)
  for(let j=0;j<10;j++){
   c.rotate(tau/10)
   c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(r*.5,-r*.36,0,-r)
   c.quadraticCurveTo(-r*.51,-r*.27,0,0);shape(c,tone,edge,1.2)
  }
  disc(c,0,0,r*.21,edge)
  c.restore()
 }
 c.restore()
}
function wreath(c,x,y,r,col){
 for(let i=0;i<4;i++){
  c.beginPath();c.arc(x,y,r+i*7,.12+i*.04,tau-.4-i*.23)
  shape(c,null,col,1)
 }
}
function detailBoard(c,theme,mini){
 const rnd=rng(721+theme)
 const hues=[
  ['#277775','#145056','#153747','#76e9c7'],
  ['#934750','#672f4b','#35203c','#ee976f'],
  ['#464e85','#29385d','#161e45','#9b9cff']
 ][theme]
 c.save()
 box(c,0,0,1000,540,18,radial(c,450,224,608,...hues.slice(0,3)))
 c.clip()
 if(!mini){
  seigai(c,1000,540)
  c.save();c.globalAlpha=.06;c.fillStyle="#eee5c7"
  for(let i=0;i<15000;i++)c.fillRect(rnd()*1000,rnd()*540,1+rnd()*2,1)
  c.restore()
 }
 glow(c,72,35,311,hues[3]+'4f')
 glow(c,963,526,349,hues[3]+'35')
 c.save()
 for(let i=0;i<9;i++){
  c.beginPath();c.moveTo(-5,443+i*8)
  c.bezierCurveTo(210,520+i,288,391+i*14,471,453+i*7)
  c.bezierCurveTo(678+i*5,542,916,424+i,1043,488+i*7)
  shape(c,null,'#ebca9644',1)
  c.beginPath();c.moveTo(10,122+i*6)
  c.bezierCurveTo(249,85,388+i*2,126,480,50+i*6)
  c.bezierCurveTo(635,2+i*4,911,73+i*7,1020,17)
  shape(c,null,'#ffdeaa32',.85)
 }
 if(theme===0){
  leaves(c,0)
  c.globalAlpha=.27
  koi(c,646,110,.8,1.49,'#f2d79c')
  koi(c,362,425,.93,-1.08,'#c6fbdb')
  wreath(c,653,109,88,'#a4dfdc')
  wreath(c,314,424,84,'#c3f9e4')
 }else if(theme===1){
  c.globalAlpha=.68
  for(const [x,y,rot,z] of [[74,49,1.17,1],[912,502,-2.8,1.15],[50,496,.64,.65]]){
   c.save();c.translate(x,y);c.rotate(rot);c.scale(z,z)
   for(let j=0;j<19;j++){
    const xx=rnd()*248,yy=32*Math.sin(xx/42)+rnd()*64-25
    if(j<5)wreath(c,xx,yy,37,'#ffce8c4d')
    flower(c,xx,yy,5+rnd()*12,'#ffbc6a70','#ffe49a',j)
   }
   c.restore()
  }
  c.globalAlpha=.29
  koi(c,605,425,.7,1,'#ffdb93')
 }else{
  c.globalAlpha=.54;leaves(c,2);c.globalAlpha=.36
  disc(c,501,270,156,null,'#cfc6ed',2)
  disc(c,501,270,163,null,'#ffe596',1)
  for(let i=0;i<72;i++){
   const a=i*tau/72,b=i%6?153:145
   line(c,501+Math.sin(a)*b,270+Math.cos(a)*b,501+Math.sin(a)*158,270+Math.cos(a)*158,'#ffe8a5',1.7)
  }
  koi(c,894,313,.7,-.5,'#d6dcff')
  koi(c,167,170,.72,-2.4,'#f1c99a')
 }
 c.restore()
 for(let i=0;i<105;i++){
  const x=rnd()*1000,y=rnd()*540
  if(i%6===0)glint(c,x,y,rnd()*4+2,'#f9d68468')
  else disc(c,x,y,1+rnd(),'#f5d89736')
 }
 // Inset shadow from the rail, mitered into the lacquer.
 const colors=['#140c22a5','#13112242','#10182200']
 box(c,0,0,1000,35,0,linear(c,0,0,0,35,...colors))
 box(c,0,0,25,540,0,linear(c,0,0,25,0,...colors))
 box(c,973,0,27,540,0,linear(c,1000,0,972,0,...colors))
 box(c,0,517,1000,23,0,linear(c,0,540,0,517,...colors))
 box(c,12,12,976,516,12,null,'#ffe5b170',1)
 c.restore()
}
export function paintBoard(c,theme,mini=false){
 const gold=linear(c,110,0,664,680,'#9f622f','#ffdb87','#f6dc9f','#b66934','#ffe199')
 const edge=linear(c,0,-40,0,570,'#ce7851','#7a3728','#361c28','#85412b','#512327')
 c.save()
 c.lineJoin='round'
 box(c,-40,-35,1080,622,52,'#170d1d95')
 box(c,-38,-32,1076,615,48,'#411c23','#271122',5)
 box(c,-38,-38,1076,616,47,edge,gold,2.5)
 box(c,-34,-34,1068,608,42,null,'#ffcf8115',5)
 box(c,-31,-31,1062,602,40,null,'#451c21',1.5)
 box(c,-28,-28,1056,596,38,null,gold,1)
 box(c,-11,-11,1022,562,28,null,'#3c1b24',11)
 box(c,-9,-9,1018,558,25,null,gold,3.5)
 box(c,-5,-5,1010,550,22,null,'#241223',6)
 detailBoard(c,theme,mini)
 for(const [x,y,a,d] of [[0,0,0,1000],[1000,0,Math.PI/2,540],[1000,540,Math.PI,1000],[0,540,-Math.PI/2,540]]){
  c.save();c.translate(x,y);c.rotate(a)
  const steps=d===1000?8:4
  for(let i=1;i<steps;i++){
   const px=d*i/steps
   if(i===steps/2){
    line(c,px-78,-19,px-17,-19,gold,1);line(c,px+17,-19,px+78,-19,gold,1)
    glint(c,px,-19,8,'#ffebaa')
    disc(c,px-13,-19,2.3,'#ffebaa');disc(c,px+13,-19,2.3,'#ffebaa')
   }else{
    disc(c,px,-19,4,'#3b1b24','#e3a35a',1.4)
    disc(c,px-.6,-20,1.5,'#ffde96')
   }
  }
  path(c,'M-36 36L-36 6Q-36 -36 6 -36H36L22 -9H8Q-9 -9 -9 8V22Z',gold,'#6c3523',1.5)
  path(c,'M-31 11Q-31 -31 11 -31L-6 -17L-17 -6Z','#8e4a32')
  flower(c,-16,-16,12,'#762f2c','#ffda84')
  c.restore()
 }
 c.restore()
}
