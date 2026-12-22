import {box,oval,line,path,star} from './splash-ink.js'
const TAU=Math.PI*2
function generator(seed){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
function wash(c,x,y,r,col){
 const grad=c.createRadialGradient(x,y,0,x,y,r)
 grad.addColorStop(0,col);grad.addColorStop(1,col.slice(0,7)+'00')
 oval(c,x,y,r,r,grad)
}
function band(c,x,y,w,h,a,b,r=0){
 const grad=c.createLinearGradient(x,y,x,y+h)
 grad.addColorStop(0,a);grad.addColorStop(1,b)
 box(c,x,y,w,h,r,grad)
}
function blossom(c,x,y,r,base){
 c.save();c.translate(x,y)
 for(let i=0;i<5;i++){
  c.rotate(TAU/5)
  oval(c,0,-r*.58,r*.37,r*.57,base)
 }
 oval(c,0,0,r*.26,r*.26,'#ffd683');c.restore()
}
function lantern(c,x,y,s,blue=false){
 c.save();c.translate(x,y);c.scale(s,s)
 wash(c,0,2,80,blue?'#5ff7ff66':'#ffb2556e')
 line(c,0,-22,0,36,'#b55442',3)
 box(c,-14,-18,28,36,11,blue?'#69dede':'#ff6c44','#562736',2)
 box(c,-9,-18,18,36,9,blue?'#bcffff':'#ffb65a')
 box(c,-5,-16,10,32,5,blue?'#ecffff':'#fff396')
 for(let i=-2;i<=2;i++)line(c,-12,i*6,12,i*6,'#74433e59',1)
 box(c,-9,-21,18,5,1,'#572841')
 box(c,-9,16,18,5,1,'#572841')
 box(c,-4,26,8,10,1,'#dd6752')
 wash(c,0,0,40,blue?'#96fff847':'#ffc16772')
 c.restore()
}
function umbrella(c,x,y,r,teal){
 c.save();c.translate(x,y);c.rotate(.14)
 oval(c,3,14,r*1.05,r*.98,'#061c3795')
 c.scale(1,.91)
 for(let i=0;i<20;i++){
  c.rotate(Math.PI/10)
  c.beginPath();c.moveTo(0,0);c.lineTo(r,0)
  c.lineTo(Math.cos(.315)*r,Math.sin(.315)*r);c.closePath()
  c.fillStyle=teal?(i%2?'#458eac':'#67aec3'):(i%2?'#fd795e':'#db4d57')
  c.fill();c.strokeStyle=teal?'#20566c':'#922d49';c.lineWidth=1.5;c.stroke()
  if(!(i%2))blossom(c,r*.78,r*.13,5,'#fff2bc')
 }
 oval(c,0,0,r*.68,r*.68,null,'#ffd68d',2)
 oval(c,0,0,r*.85,r*.85,null,'#ffd68db4',1.5)
 oval(c,0,0,9,9,'#46304b','#ffd379',3)
 c.restore()
}
function tree(c,x,y,r,rand){
 c.save();c.translate(x,y)
 const petals=['#97486f','#bc5e83','#da7897','#f793ac','#ffc4bd']
 for(let i=0;i<27;i++){
  const a=rand()*TAU,d=Math.sqrt(rand())*r*.78
  const X=Math.cos(a)*d,Y=Math.sin(a)*d,w=r*(.21+rand()*.22)
  oval(c,X,Y+10,w,w*.9,'#44244570')
  oval(c,X,Y,w,w*.9,petals[0])
  for(let j=0;j<16;j++){
   const u=rand()*TAU,k=rand()*w
   const l=Y+Math.sin(u)*k*.8
   const color=petals[Math.max(1,Math.min(4,Math.floor(2.1+rand()*1.9+(Y-l)/w)))]
   oval(c,X+Math.cos(u)*k,l-w*.2,w*.24,w*.22,color)
  }
 }
 c.restore()
}
function fish(c,x,y,s,dir){
 c.save();c.translate(x,y);c.scale(s,s);c.rotate(dir)
 path(c,'M0 -25 Q17 -28 8 0Q4 17 11 30L2 26L-6 30Q-3 16 -6 7Q-19 -15 0 -25','#fff1cd')
 oval(c,2,-14,6,7,'#f67551');oval(c,-4,-1,6,7,'#f67551')
 oval(c,1,11,3,5,'#eb814a')
 path(c,'M-8 -11Q-23 -5 -15 2L-6 -2 M8 -9Q21 -7 14 3L8 -2','#ffbb76')
 oval(c,-6,-17,1.8,2,'#212a51');oval(c,8,-17,1.8,2,'#212a51')
 c.restore()
}

// The board sits on a pier at the edge of the festival. Everything below
// the players is painted once at display resolution and reused until resize.
// The side streets and quays are cached together with the static board.
// None of these painted patterns introduce an invisible collision shape.
function floorLanterns(c,w,h,tall,motif){
 c.save()
 if(tall){c.translate(0,h);c.rotate(-Math.PI*.5)}
 c.lineCap='round'
 if(motif==='moon'){
  for(const x of [0,1000])for(const y of [0,560]){
   wash(c,x,y,218,'#c57df85c')
   for(let r=60;r<220;r+=21)oval(c,x,y,r,r,null,'#ffe0ae3b',2)
  }
  // An inlaid ring at the moon gate echoes the outline of the endpoint.
  c.save();c.translate(877,197)
  for(let j=0;j<20;j++){
   c.rotate(TAU/20)
   path(c,'M-8 -89Q0 -116 8 -89L0 -67Z','#ffd99535')
  }
  oval(c,0,0,71,71,null,'#f7c7a557',2)
  c.restore()
 }else if(motif==='alley'){
  for(const [x,y] of [[51,4],[998,521]])for(let j=0;j<20;j++){
   const a=TAU*j/20
   line(c,x,y,x+175*Math.cos(a),y+175*Math.sin(a),'#ffd1a82b',4)
  }
  for(const [x,y] of [[51,4],[998,521]])oval(c,x,y,151,151,null,'#ffd1a83f',4)
 }else if(motif==='tide'){
  for(const y of [18,534])for(let x=0;x<=1000;x+=92)for(let r=27;r<=46;r+=9){
   c.beginPath();c.arc(x,y,r,y>280?Math.PI:0,y>280?TAU:Math.PI)
   c.strokeStyle='#b8fff943';c.lineWidth=2;c.stroke()
  }
 }else if(motif==='bridge'){
  for(const x of [19,976]){
   line(c,x,22,x,538,'#fff2b152',2.5)
   for(let v=56;v<=515;v+=62){
    path(c,'M'+x+' '+v+'l12 19l-12 19l-12 -19z',null,'#ffddab62',2)
    star(c,x,v+18,7,'#fae9bb94')
   }
  }
 }else if(motif==='koi'){
  for(const [x,y,a] of [[118,460,-.4],[897,88,2.78]]){
   c.save();c.globalAlpha=.22
   fish(c,x,y,2.3,a)
   oval(c,x,y,90,67,null,'#fff9e9',3)
   oval(c,x,y,96,72,null,'#fff9e9',2)
   c.restore()
  }
 }
 c.restore()
}
export function festivalFloor(c,w,h,extent,tall,arena=0,motif='',reverse=false){
 const gardenView=arena===1,bay=arena===2,night=motif==='moon'
 const rand=generator(1759+(motif?motif.charCodeAt(0):0))
 const {left,top,right,bottom}=extent
 const ew=right-left,eh=bottom-top
 c.lineJoin=c.lineCap='round'
 band(c,left,top,ew,eh,night?'#111732':bay?'#3185a5':gardenView?'#0d363d':'#0a1934',night?'#293969':bay?'#36b4bd':gardenView?'#205e69':'#185b73')
 wash(c,w*.15,-10,480,'#4cb6d860')
 wash(c,w*.85,h*.77,450,'#1386a188')
 for(let i=0;i<Math.min(3200,ew*eh*.0016);i++){
  const x=left+rand()*ew,y=top+rand()*eh
  if(x>0&&x<w&&y>0&&y<h)continue
  line(c,x,y,x+5+rand()*42,y,rand()>.5?'#91deff26':'#030e3226',1+rand()*3)
  if(i%16===0)oval(c,x,y,19,6,null,'#9ce1ff31',1.5)
  if(i%8===0)star(c,x,y,rand()*5+1,'#9fe5faab')
 }
 for(const side of [0,1]){
  const x=side?w+69:-72
  for(let i=0;i<4;i++){
   const y=h*(i*.275+.065)
   const X=x+(side?16:-16)*(i%2)
   for(let j=0;j<12;j++){
    const bx=X+(rand()-.5)*47
    line(c,bx,y+j*7,bx+rand()*34,y+j*7,'#ffc5704c',2+rand()*2)
   }
   if(!arena&&(i===2||i===1)){
    fish(c,X,y,1.04,side?-.7:2.65)
    fish(c,X+(side?41:-41),y+37,.7,side?-.4:2.85)
   }
  }
 }
 // Lantern arcade, copper tiles, noren and waves of reflected light.
 const eave=-96
 if(!arena)for(let x=-340,i=0;x<w+400;x+=160,i++){
  band(c,x,eave-360,160,380,'#19213c','#371e3e')
  band(c,x+8,eave-120,144,137,'#c45044','#ffbd65',4)
  for(let n=0;n<9;n++)box(c,x+n*17+6,eave-120,5,139,2,'#772f3f')
  box(c,x,eave-42,160,6,1,'#6c2b3f')
  for(let j=1;j<=6;j++){
   const y=eave-51-j*23
   box(c,x,y,161,27,5,'#101832')
   for(let k=0;k<10;k++)box(c,x+16*k,y,16,20,5,k%2?'#27355a':'#2e4161','#112343',1.3)
  }
  box(c,x-1,eave-52,162,9,2,'#742e3b')
  for(let j=0;j<4;j++){
   box(c,x+40*j+2,eave-48,37,32,5,i%2?'#a54754':'#235875')
   star(c,x+20+40*j,eave-31,8,'#ffe2a1')
  }
  box(c,x,eave-3,160,13,0,'#74364a')
  box(c,x+2,eave-47,8,87,2,'#873e45')
  lantern(c,x+7,eave-12,.9)
 }
 if(gardenView)garden(c,w,h,extent,rand)
 if(bay)harbor(c,w,h,extent)
 if(motif==='alley')for(const x of [-100,w+100]){
  for(let j=0;j<3;j++)umbrella(c,x,h*(.14+j*.34),87,j%2===1)
 }
 if(night){
  const x=w+93,y=h*.28
  wash(c,x,y,152,'#ffe78d9b')
  const pearl=c.createRadialGradient(x-21,y-29,3,x,y,62)
  pearl.addColorStop(0,'#fffde2');pearl.addColorStop(.82,'#ffe8a8');pearl.addColorStop(1,'#ffc77e')
  oval(c,x,y,62,62,pearl,'#ffe09a',3)
  c.save();c.translate(x,y)
  for(const [u,v,r] of [[-35,-14,10],[9,28,13],[30,-28,8],[-27,32,6],[-4,-39,11]]){
   oval(c,u,v,r,r,'#cd81451e')
  }
  path(c,'M-53 23Q-42 15 -33 20Q-11 1 2 25Q20 16 32 34Q23 51 0 57Q-37 54 -53 23Z','#ffcb8069')
  path(c,'M-9 29Q-13 14 -21 9Q-32 3 -22 -9Q-27 -32 -17 -38Q-10 -38 -13 -13Q-7 -36 0 -32Q5 -25 -8 -8Q-1 -6 2 3Q19 4 19 23Q31 20 28 27Z','#bf652a66')
  oval(c,-22,-2,2,2,'#8b5239ac')
  star(c,3,-35,10,'#fffceb')
  c.restore()
  for(let i=0;i<4;i++)line(c,x-69+10*i,y+19+7*i,x-21-i*6,y+19+7*i,'#fff6c6b9',4)
  for(let i=0;i<23;i++){
   const d=Math.sin(i*.4)*10+Math.cos(i*5)*16
   line(c,x-28+d,y+84+i*10,x+23-d,y+84+i*10,'#fbe29b70',i%3+1.5)
  }
  for(let j=0;j<5;j++)for(const u of [-71,w+67]){
   if(!(u>0&&j===1))lantern(c,u,h*(.07+j*.218),.88,j%2===0)
  }
 }
 const rail=(x,y,X,Y)=>{
  line(c,x,y+5,X,Y+5,'#612e41',12)
  line(c,x,y,X,Y,gardenView?'#327475':bay?'#ed8357':'#c65441',8)
  line(c,x,y-3,X,Y-3,'#ffb167',2)
 }
 box(c,-14,8,w+28,h+28,17,'#081e36')
 box(c,-13,-10,w+26,h+26,14,'#5a393e','#151c34',5)
 box(c,-7,-8,w+14,h+16,10,'#c59a75','#956143',3)
 // Planks with beveled seams and soft, reflected festival light.
 c.save()
 c.beginPath();c.roundRect(0,0,w,h,6);c.clip()
 if(gardenView)paving(c,w,h,rand)
 else for(let i=0;i<Math.ceil(h/32);i++){
  const y=i*32
  for(let x=-rand()*155;x<w;){
   const full=144+rand()*125
   const hue=rand()
   const finish=night?['#54517a','#57527b','#504f73']:motif==='alley'?['#726274','#8c5f68','#805b65']:bay?['#b27c62','#bc8969','#b48367']:['#6a5c70','#67586b','#726172']
   box(c,x,y,full,32,2,finish[Math.floor(hue*3)],night?'#383258':bay?'#805452':'#443f58',1.7)
   line(c,x+3,y+2,x+full-5,y+2,'#e9b39055',1.6)
   for(let k=0;k<6;k++){
    const u=x+6+rand()*(full-67),v=y+4+rand()*24
    line(c,u,v,u+7+rand()*49,v,k%2?'#dd96872a':'#37283b30',1.2)
   }
   for(let n=0;n<2;n++)oval(c,x+6,y+7+n*18,1.4,1.4,'#40374d')
   x+=full
  }
 }
 band(c,0,0,w,h,night?'#382c6856':motif==='tide'?'#1574985d':bay?'#ebc89928':'#2232583a','#03215230')
 if(motif)floorLanterns(c,w,h,tall,motif)
 wash(c,w*.5,h*.5,380,gardenView?'#6ecacc59':'#ffbb8640')
 for(let i=0;i<2;i++){
  const xx=tall?w*.5:i*w,yy=tall?h*(1-i):h*.5
  wash(c,xx,yy,385,i?'#ff786443':'#2e9cbd65')
 }
 for(const sx of [0,w])for(const sy of [0,h])wash(c,sx,sy,247,gardenView?'#62cdb548':'#ffb76f5e')
 box(c,14,14,w-28,h-28,9,null,'#ffd79860',2)
 for(let s=0;s<2;s++){
  c.save()
  if(tall){c.translate(0,h);c.rotate(-Math.PI*.5)}
  if(s){c.translate(1000,560);c.rotate(Math.PI)}
  const shade=!!s!==reverse?'#ff967d':'#66ecf5'
  box(c,-10,179,33,202,8,shade+'73')
  box(c,5,183,6,194,3,shade)
  c.beginPath();c.arc(0,280,155,-Math.PI*.47,Math.PI*.47)
  c.strokeStyle=shade+'87';c.lineWidth=3;c.stroke()
  for(let k=-1;k<=1;k++){
   const y=280+k*56
   line(c,46,y-11,57,y,shade+'af',5);line(c,46,y+11,57,y,shade+'af',5)
  }
  c.restore()
 }
 c.save();c.translate(w/2,h/2)
 if(tall)c.rotate(-Math.PI/2)
 c.setLineDash([10,10])
 line(c,0,-300,0,-51,'#ffdfac78',2);line(c,0,51,0,300,'#ffdfac78',2)
 c.setLineDash([])
 oval(c,0,0,46,46,'#44315040','#ffdfac73',2.5)
 oval(c,0,0,39,39,null,'#ffdfac51',1.5)
 path(c,'M-5 -29Q-22 -9 -7 5Q8 18 26 3Q18 31 -9 27Q-31 21 -28 -4Q-26 -23 -5 -29','#ffdfac8c')
 star(c,10,-13,13,'#ffe6a997')
 c.restore()
 for(let i=0;i<105;i++){
  const x=rand()*w,y=rand()*h
  if(x>w*.18&&x<w*.82&&y>.15*h&&y<.85*h)continue
  c.save();c.translate(x,y);c.rotate(rand()*Math.PI)
  oval(c,0,0,4.5,2.3,i%3?'#fff0d173':'#ff989bbb');c.restore()
 }
 c.restore()
 const sidePoles=Math.round(h/143)
 for(let i=0;i<=sidePoles;i++)for(const x of [-11,w+11]){
  const y=h*i/sidePoles
  if(i<sidePoles)rail(x,y,x,y+h/sidePoles)
  box(c,x-8,y-14,16,29,4,'#7e3449','#40243c',1.7)
  box(c,x-11,y-16,22,11,5,'#d3715e','#502342',2)
  box(c,x-6,y-14,12,5,3,'#f7bf78')
  if(i%2===0&&!bay)lantern(c,x,y-36,.9,gardenView)
 }
 for(let x=18;x<w;x+=63)box(c,x,-29,8,29,2,'#9d403b')
 rail(-8,-28,w+9,-28)
 rail(-9,h+18,w+9,h+18)
 if(gardenView)return
 if(bay){
  for(const [x,y] of [[-97,-34],[w+90,-30],[-90,h+42],[w+97,h+36]])umbrella(c,x,y,92,x>0)
  for(let x=37;x<w;x+=140)lantern(c,x,h+45,1.11,x%3!==0)
  return
 }
 const n=Math.ceil(w/109)
 for(let i=0;i<n;i++){
  const x=w*(i+.5)/n
  lantern(c,x,-50+Math.sin(i*1.6)*6,.8,i%4===1)
  if(i%2===1)lantern(c,x,h+27,.78,i%4===3)
 }
 for(const [x,y,r] of [[-96,-29,103],[w+116,-28,108],[-132,h+30,126],[w+113,h+34,104]]){
  tree(c,x,y,r,rand)
 }
 if(motif!=='alley'){umbrella(c,-118,h*.22,71,false);umbrella(c,w+110,h*.76,76,true)}
 for(let k=0;k<=w+160;k+=181){
  const x=k-70,y=h+127+Math.cos(k)*17
  umbrella(c,x,y,81,(k/181)%2===1)
  if(rand()>.3)tree(c,x+76,y+56,80,rand)
 }
}

function crate(c,x,y,w,h){
 box(c,x,y-25,w,h+25,5,'#7d473f','#392937',3)
 box(c,x+5,y+h-24,w-10,19,2,'#aa6448')
 for(let n=0;n<3;n++)line(c,x+6,y+h-19+n*6,x+w-6,y+h-19+n*6,'#704243',1.8)
 band(c,x,y-25,w,h,'#ffd59b','#cb895c',5)
 box(c,x,y-25,w,h,5,null,'#5d3741',2.6)
 box(c,x+7,y-19,w-14,h-13,2,'#b86d4b','#8d5545',2)
 for(let j=1;j<4;j++)line(c,x+7,y-19+(h-13)*j/4,x+w-7,y-19+(h-13)*j/4,'#8d4941',2)
 for(const flip of [false,true]){
  const a=flip?x+w-7:x+7,b=flip?x+7:x+w-7
  line(c,a,y-19,b,y+h-31,'#8a4e40',10)
  line(c,a,y-20,b,y+h-32,'#edb474',7)
 }
 for(const u of [x+4,x+w-7]){
  box(c,u,y+h-23,4,22,1,'#504559')
  oval(c,u+2,y-20,2,2,'#633839')
 }
}
function waterBarrel(c,x,y,w,h){
 c.save();c.translate(x+w/2,y+h/2)
 const R=(w-1)/2,S=(h-1)/2
 oval(c,0,0,R,S,'#523950','#2d2e46',3)
 box(c,-R,-29,2*R,32,3,'#88553f')
 for(let n=-5;n<6;n++){
  const a=Math.PI*n/10,xx=R*Math.sin(a)*.98,yy=S*Math.cos(a)
  line(c,xx,yy-30,xx,yy-1,'#503648',2)
  if(n%2===0)line(c,xx+3,yy-30,xx+3,yy-1,'#dea270',2)
 }
 for(const v of [-21,-8]){
  c.beginPath();c.ellipse(0,v,R,S,0,0,Math.PI);c.strokeStyle='#263355';c.lineWidth=6;c.stroke()
  c.strokeStyle='#6388a2';c.lineWidth=2;c.stroke()
 }
 oval(c,0,-30,R,S,'#f4be71','#583541',3)
 oval(c,0,-30,R-5,S-5,'#263958')
 oval(c,0,-27,R-6,S-7,'#208da5')
 oval(c,0,-27,R-10,S-10,'#43c6d1','#82f3e5',1.6)
 star(c,8,-31,9,'#fcffd2');star(c,-8,-20,4,'#fffddd')
 for(let i=0;i<4;i++)oval(c,-R*.46+i*2,-S*.77-8+i*2,2.3,1.6,'#bcfff9')
 c.restore()
}
export function blockArt(c,b){
 const {x,y,w,h,kind}=b
 c.save()
 box(c,x+2,y+7,w,h+7,10,'#17183563')
 box(c,x-3,y-3,w+6,h+10,11,'#16132842')
 if(kind==='lotus')basin(c,x,y,w,h)
 else if(kind==='buoy')buoy(c,x,y,w,h)
 else if(kind==='crate'){
  if(w>h){crate(c,x,y,w*.5,h);crate(c,x+w*.5,y,w*.5,h)}
  else{crate(c,x,y,w,h*.5);crate(c,x,y+h*.5,w,h*.5)}
 }else if(kind==='barrel'){
  waterBarrel(c,x,y,w,h)
 }else{
  box(c,x,y-20,w,h+20,5,'#542d44','#30243c',3)
  box(c,x+4,y+h-25,w-8,20,1,'#be604a')
  box(c,x+2,y+h-18,w-4,4,2,'#f8ae63')
  for(let j=10;j<w-4;j+=22)box(c,x+j,y+h-21,6,20,2,'#703244')
  box(c,x-1,y-27,w+2,h,4,'#ec945e','#562d45',2)
  box(c,x+6,y-21,w-12,h-12,5,'#29445a')
  const rand=generator(x+133*y)
  const colors=['#ff8393','#fed39a','#ffb4b3','#eb719e','#fff1bd']
  for(let n=0;n<45;n++){
   const xx=x+7+rand()*(w-14),yy=y-23+rand()*(h-12)
   oval(c,xx,yy,10,8,n%2?'#276570':'#2b837c','#23465c',1.6)
  }
  for(let n=0;n<28;n++){
   const xx=x+9+rand()*(w-18),yy=y-24+rand()*(h-14)
   blossom(c,xx,yy,5+rand()*4,colors[n%5])
  }
 }
 c.restore()
}

function lily(c,x,y,r,flower=false){
 c.save();c.translate(x,y);c.scale(r/20,r/20)
 oval(c,1,5,21,16,'#09294069')
 path(c,'M0 0L16 -10A20 16 0 1 0 20 -2Z','#268672','#174651',1.6)
 path(c,'M-17 -3Q-9 -17 12 -10L0 -2Z','#6bbe7b')
 for(let n=0;n<5;n++){
  const a=n*1.14+.49
  line(c,0,0,15*Math.cos(a),11*Math.sin(a),'#8be78570',1.2)
 }
 if(flower){
  for(let n=0;n<9;n++){
   c.save();c.translate(-3,-6);c.rotate(n*.7)
   path(c,'M0 0Q-6 -6 0 -14Q7 -6 0 0',n%2?'#f695ac':'#fff1da','#ad658b',.9)
   c.restore()
  }
  oval(c,-3,-6,4,4,'#ffcd6c')
 }
 c.restore()
}
function basin(c,x,y,w,h){
 box(c,x,y-19,w,h+19,16,'#284957','#162c42',3)
 for(let n=8;n<w;n+=22)line(c,x+n,y+h-15,x+n,y+h-2,'#1d3a46',2)
 box(c,x,y-25,w,h,15,'#96bead','#103044',3)
 box(c,x+6,y-18,w-12,h-12,12,'#144861','#f5dba1',2)
 box(c,x+6,y-12,w-12,h-18,12,'#298c90')
 lily(c,x+w*.36,y-20+h*.36,24,true)
 lily(c,x+w*.69,y-20+h*.57,22,true)
 lily(c,x+w*.38,y-20+h*.74,13)
 star(c,x+w*.66,y-18+h*.31,7,'#ffffbb')
}
function buoy(c,x,y,w,h){
 c.save()
 box(c,x,y-15,w,h+15,10,'#984634','#462938',3)
 box(c,x+2,y+h-20,w-4,10,3,'#fd9265')
 box(c,x,y-21,w,h,8,'#ebb26d','#543344',3)
 for(let k=1;k<5;k++)line(c,x+5,y-21+h*k/5,x+w-5,y-21+h*k/5,'#b66d46',2)
 c.translate(x+w/2,y+h/2-21)
 c.scale(w/90,h/86)
 oval(c,0,4,35,33,null,'#874742',18)
 oval(c,0,0,34,34,null,'#532f44',20)
 oval(c,0,0,34,34,null,'#fff4d9',16)
 for(let i=0;i<4;i++){
  c.rotate(Math.PI*.5);c.beginPath()
  c.arc(0,0,34,-.36,.36)
  c.lineCap='butt';c.lineWidth=16;c.strokeStyle='#fd6048';c.stroke()
 }
 c.beginPath();c.arc(0,0,38,3.5,4.75);c.lineWidth=4;c.strokeStyle='#ffffffa0';c.stroke()
 c.restore()
}
function garden(c,w,h,extent,rand){
 const {left,right,top,bottom}=extent
 for(let x=left+15;x<right;x+=47){
  const len=65+rand()*164
  for(let k=0;k<6;k++){
   const u=x+(rand()-.5)*44,v=top+len*rand()
   if(v<-34)lily(c,u,v,10+rand()*27,k===0)
  }
 }
 for(let j=0;j<2;j++){
  const x=j?w+55:-55
  for(let y=top-15;y<bottom;y+=61){
   const d=rand()*32+15
   lily(c,x+rand()*10,y,d,rand()<.39)
   lily(c,x+(j?1:-1)*d*.8,y+22,d*.76,rand()<.33)
   for(let n=0;n<5;n++){
    const q=x+(j?1:-1)*(rand()*118-40),v=y+rand()*75
    wash(c,q,v,19,'#e8ff7a72');oval(c,q,v,1.9,1.9,'#f8ffb5')
   }
  }
 }
 for(let i=0;i<10;i++)lily(c,i*(w/9),h+84+rand()*44,rand()*31+23,i%3!==0)
 const n=Math.round(w/88)
 for(let k=0;k<=n;k++){
  const x=w*k/n,y=-41-17*(k%2)
  line(c,x,top,x,y,'#e1cb9d',1.9)
  if(k%3===0)lantern(c,x,y,.87,true)
  else{
   c.save();c.translate(x,y)
   path(c,'M-16 2Q-16 -18 0 -18Q16 -18 16 2Z','#6fdbdfab','#c6fbef',2)
   oval(c,0,2,16,3,'#147784','#def5bb',1.6)
   line(c,0,4,0,13,'#ffce89',1.5)
   line(c,0,13,4,27,k%2?'#ef9e8d':'#a7f9fa',6)
   star(c,-4,-9,5,'#fff5c9')
   c.restore()
  }
 }
}
function harbor(c,w,h,extent){
 const {left,top,right}=extent
 for(let y=top+30;y<-27;y+=30){
  const d=Math.sin(y)*23
  for(let x=left-75;x<right;x+=80)
   path(c,'M'+(x+d)+' '+y+'q20 -17 40 0t40 0',null,'#a4f2ff4c',2.6)
 }
 const n=Math.round(w/55)
 c.beginPath()
 for(let i=0;i<=n;i++){
  const x=w*i/n,y=-80+34*Math.sin(i*Math.PI/n)
  if(!i)c.moveTo(x,y);else c.lineTo(x,y)
 }
 c.lineWidth=2.4;c.strokeStyle='#734558';c.stroke()
 for(let i=0;i<=n;i++){
  const x=w*i/n,y=-80+34*Math.sin(i*Math.PI/n)
  c.save();c.translate(x,y);c.rotate(Math.cos(i*.7)*.17)
  path(c,'M-14 0H14L0 26Z',['#ffa43c','#ffd777','#6de2d4','#fd7164'][i%4],'#fff4c3',1.6)
  c.restore()
 }
 for(let i=0;i<2;i++){
  const x=i?w+83:-83
  for(let y=h*.14;y<h;y+=h*.34){
   c.save();c.translate(x,y);c.rotate(.21)
   oval(c,0,0,47,12,null,'#daf6e290',2)
   fish(c,0,0,1.28,i?-.47:2.7)
   c.restore()
  }
 }
}
function paving(c,w,h,rand){
 for(let y=0,i=0;y<h;y+=62,i++){
  for(let x=(i%2)*-50;x<w;x+=104){
   const v=rand()
   box(c,x,y,104,62,6,v<.34?'#466b76':v<.66?'#527583':'#53797c','#24485e',1.8)
   line(c,x+9,y+3,x+95,y+3,'#c1e6c66b',1.8)
   line(c,x+3,y+8,x+3,y+51,'#c1e6c644',1.5)
   for(let k=0;k<5;k++)oval(c,x+9+rand()*83,y+8+rand()*43,rand()*2.3,1.6,'#1d415d60')
   if(rand()<.25){
    const xx=x+27+rand()*43,yy=y+31
    oval(c,xx,yy,18,8,null,'#a3dfcf36',1.4)
    oval(c,xx,yy,9,4,null,'#a3dfcf36',1.4)
   }
  }
 }
}
