import {WIDTH,HEIGHT,RADIUS,aligned,belowNet,depth,reachable,submerged,target,time,sinceEvent} from './scoop.js'

const pi=Math.PI,tau=pi*2
const paths=new Map()
function shape(c,p,fill,stroke,w=1){
 if(typeof p==='string'){
  if(!paths.has(p))paths.set(p,new Path2D(p))
  p=paths.get(p)
 }
 if(fill){c.fillStyle=fill;c.fill(p)}
 if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke(p)}
}
function oval(c,x,y,rx,ry,fill,stroke,w=1){
 c.beginPath()
 c.ellipse(x,y,rx,ry,0,0,tau)
 if(fill){c.fillStyle=fill;c.fill()}
 if(stroke){c.lineWidth=w;c.strokeStyle=stroke;c.stroke()}
}
function stops(g,colors){
 colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
 return g
}
function wash(c,x,y,x2,y2,...colors){
 return stops(c.createLinearGradient(x,y,x2,y2),colors)
}
function glow(c,x,y,r,color){
 const g=c.createRadialGradient(x,y,0,x,y,r)
 g.addColorStop(0,color)
 g.addColorStop(1,color.slice(0,7)+'00')
 c.fillStyle=g
 c.fillRect(x-r,y-r,r*2,r*2)
}
function star(c,x,y,r,color){
 c.save()
 c.translate(x,y)
 c.scale(r,r)
 shape(c,'M0 -1 Q.09 -.09 .7 0 Q.09 .09 0 1 Q-.09 .09 -.7 0 Q-.09 -.09 0 -1',color)
 c.restore()
}
function ripple(c,x,y,r,alpha){
 c.save()
 c.globalAlpha*=alpha
 oval(c,x,y,r,r*.74,null,'#b4fbff92',1.1)
 c.beginPath()
 c.ellipse(x,y,r+4,(r+4)*.74,0,.42,1.4)
 c.moveTo(x+(r+4)*Math.cos(pi+.64),y+(r+4)*.74*Math.sin(pi+.64))
 c.ellipse(x,y,r+4,(r+4)*.74,0,pi+.64,pi+1.66)
 c.strokeStyle='#e1ffffb3'
 c.stroke()
 c.restore()
}
function petal(c,x,y,a,size,fill='#ffc8d4ee'){
 c.save()
 c.translate(x,y)
 c.rotate(a)
 c.scale(size,size)
 shape(c,'M0 0 Q-8 -7 0 -12 L1 -9 L3 -11 Q7 -5 0 0',fill,'#fff0de99',.75)
 c.restore()
}
function blossom(c,x,y,size,t){
 glow(c,x,y,size*35,'#ff8f8c54')
 for(let i=0;i<5;i++)petal(c,x,y,i*tau/5+.16*Math.sin(t)+.2,size,i%2?'#ffbfb4':'#ffdbd5')
 oval(c,x,y,2*size,2*size,'#ffd981')
}
function leaf(c,x,y,a,scale){
 c.save()
 c.translate(x,y)
 c.scale(scale,scale)
 c.rotate(a)
 shape(c,'M0 0 L26 -10 C24 -30 -9 -32 -22 -14 C-38 8 -11 32 13 22 Q28 16 27 -1 Z',
  wash(c,-20,17,18,-23,'#15546a','#247c7b','#55aba0'),'#98d6adac',1)
 shape(c,'M-26 0 L0 0 M-19 16 L0 0 L-15 -22 M0 0 L5 -25 M0 0 L15 20 M0 0 L-2 23',null,'#b3d7af55',.8)
 oval(c,-6,-10,3,2,'#daf9ffb3')
 oval(c,-7,-11,1.3,1,'#ffffff')
 c.restore()
}
function basin(c,t){
 const rim=wash(c,0,0,0,HEIGHT,'#f8d393','#905357','#d8ac79','#985649','#fcd79a')
 const edge=new Path2D()
 edge.roundRect(2,2,WIDTH-4,HEIGHT-4,58)
 shape(c,edge,'#3e2638',rim,2)
 const outer=new Path2D()
 outer.roundRect(5,5,WIDTH-10,HEIGHT-10,55)
 shape(c,outer,null,'#bd7554',4)
 const water=new Path2D()
 water.roundRect(10,10,WIDTH-20,HEIGHT-20,50)
 shape(c,water,wash(c,30,8,190,410,'#0d2a4a','#135975','#2d868c','#21557d','#152e55'),rim,2.5)
 c.clip(water)
 glow(c,486,187,235,'#44d8bd5a')
 glow(c,158,271,230,'#53cbdc48')
 glow(c,560,383,179,'#6773b963')
 // Reflected eaves, moving shafts of light, and ripples along the glazed lip.
 c.save()
 c.translate(12*Math.sin(.38*t),0)
 shape(c,'M54 0 H95 L219 410 H130 Z M120 0 H189 L319 410 H278 Z M505 0 H625 L719 410 H585 Z',
  wash(c,0,12,0,340,'#a6f5ec1c','#76eff008','#76eff000'))
 for(let i=0;i<42;i++){
  const x=(i*143.19)%722-40,y=(i*91.87)%413,span=16+(i%8)*7
  const u=t*.45+i
  c.beginPath()
  c.moveTo(x,y+6*Math.sin(u))
  c.bezierCurveTo(x+span*.31,y+20*Math.cos(u),x+span*.67,y-11*Math.sin(u),x+span,y+4*Math.cos(u))
  c.lineWidth=i%3===0?1.35:.72
  c.strokeStyle=i%3===0?'#89e3ee26':'#d5fbfd24'
  c.stroke()
 }
 c.restore()
 const shade=wash(c,0,0,0,410,'#101838bf','#0d26480d','#0d264800','#0d264800','#10183866')
 c.fillStyle=shade
 c.fillRect(0,0,700,410)
 shape(c,water,null,'#040d3347',23)
 shape(c,water,null,'#07142bb8',10)
 shape(c,water,null,'#88d7dc69',2)
 for(let i=0;i<5;i++){
  const x=[37,192,466,571,677][i],y=i===1||i===4?390:23
  glow(c,x,y,50+8*Math.sin(.9*t+i),'#ffb86d5b')
  for(let j=0;j<6;j++){
   const a=t+j*1.37+i
   oval(c,x+4*Math.sin(a),y+(y>200?-1:1)*j*7,3+5*Math.abs(Math.cos(a*.63)),1.32,'#ffd49a66')
  }
 }
 for(let i=0;i<49;i++){
  const x=(i*132.58)%670+15+4*Math.sin(t*.7+i),y=(i*95.37)%370+24+5*Math.cos(t*.5+i)
  if(i%6===0){
   oval(c,x,y,3.3,3,null,'#97e4f687',.9)
   oval(c,x-1.1,y-1.3,1,.7,'#effffa')
  }else{
   oval(c,x,y,1.2,.94,'#f4fffa7a')
   if(i%4===0)star(c,x,y,2.7+2.4*Math.sin(t*1.7+i),'#dffeffc3')
  }
 }
 leaf(c,28,41,.38,1)
 leaf(c,69,22,2.7,.8)
 leaf(c,652,382,-.9,.99)
 leaf(c,677,349,2.78,.8)
 blossom(c,48,41,1.32,t*.45)
 blossom(c,665,366,1.07,t*.47)
 for(let i=0;i<11;i++){
  petal(c,28+(i*109.33)%645+6*Math.sin(i+t*.34),22+(i*151.5)%366+4*Math.cos(i+t*.43),
   i*2.69+.8*Math.sin(i+t*.23),.57+i%4*.087)
 }
}

// The scene supplies the actual water. Only draw local surface marks here.
function surface(c,t){
 for(let i=0;i<9;i++){
  const a=i*2.713+t*.25
  const x=38+(i*96.4)%620+7*Math.sin(a)
  const y=29+(i*139.7)%345+6*Math.cos(a)
  petal(c,x,y,a,.63+i%3*.09,'#ffcecece')
  if(i%3===0)ripple(c,x,y,15+5*Math.sin(a),.28)
 }
 for(let i=0;i<22;i++){
  const x=28+(i*169.1)%641+3*Math.sin(t*.7+i)
  const y=40+(i*113.2)%318+2*Math.cos(t*.6+i)
  const size=1.1+Math.sin(i*1.2+t*1.65)
  if(i%3===0)star(c,x,y,size*2.4,'#d7fafa98')
  else oval(c,x,y,size+.5,.65,'#cef7ff8a')
 }
}
function wake(c,f,t){
 // Keep the darker, telescope-eyed fish readable over deep water.
 c.save()
 const gap=1-f.z
 c.globalAlpha*=.45+.55*gap
 glow(c,f.x+gap*3,f.y+gap*8,34+17*gap,f.species==='ink'?'#8ccfe681':'#07163288')
 c.globalAlpha*=gap*gap
 c.translate(f.x,f.y)
 c.rotate(f.angle)
 c.scale(f.size,f.size)
 c.translate(0,2*Math.sin(f.phase+t*2))
 shape(c,'M24 -11 Q10 -27 -22 -27 M24 11 Q10 27 -22 27',null,'#bceeff59',.85)
 shape(c,'M11 -22 Q-9 -33 -38 -31 M11 22 Q-9 33 -38 31',null,'#8dd5fc36',.68)
 c.restore()
}

// Bubbles surface over the mouth. The ring stays at the point where the fish
// crossed the waterline, so the fish swims out of its own wake.
function breath(c,f,t){
 if(f.z>.05){
  const snout=19*(1-.27*f.z)
  const x=f.x+snout*Math.cos(f.angle),y=f.y+snout*Math.sin(f.angle)
  c.save()
  c.globalAlpha*=Math.min(1,f.z*2)
  for(let j=0;j<3;j++){
   const u=(t*.83+f.phase+j/3)%1
   const xx=x+Math.sin(f.phase+u*9)*5,yy=y-u*26
   const r=(1.5+j*.7)*Math.sin(u*pi)
   oval(c,xx,yy,r,.92*r,'#7fcbe71f','#b6f5ffad',.64)
   oval(c,xx-r*.33,yy-r*.35,r*.31,r*.26,'#d7f8ffe0')
  }
  c.restore()
 }
 const mark=f.splash
 if(!mark)return
 const u=(t-mark.at)/1.1
 if(u>1)return
 const strength=mark.rising?1:.58
 ripple(c,mark.x,mark.y,13+38*u,(1-u)*strength)
 if(!mark.rising)return
 if(u>.17)ripple(c,mark.x,mark.y,7+26*u,(1-u)*.83)
 if(u<.57){
  const arc=Math.sin(u*pi/.57)
  for(let j=0;j<5;j++){
   const a=j*2.4+f.phase,r=8+41*u
   const x=mark.x+r*Math.cos(a),y=mark.y+r*.6*Math.sin(a)-8*arc
   oval(c,x,y,arc,1.7*arc,'#ccffffcb')
  }
 }
}

// Feather only the four narrow strips where wakes, the lamp or the grip can leave
// this canvas. The surrounding scene must never show a rectangular crop.
function feather(c){
 c.save()
 c.globalCompositeOperation='destination-out'
 for(const [x,y,w,h,dx,dy] of [[0,0,24,HEIGHT,24,0],[WIDTH,0,-24,HEIGHT,-24,0],
  [0,0,WIDTH,20,0,20],[0,HEIGHT,WIDTH,-20,0,-20]]){
  c.fillStyle=wash(c,x,y,x+dx,y+dy,'#000','#0000')
  c.fillRect(x,y,w,h)
 }
 c.restore()
}

// Tail, fins, shade, body, highlights and trim for each fish.
const colors={
 gold:['#d5271a','#ffb234','#bf3316','#ff7716','#ffdc56','#ffefab'],
 sakura:['#ed5778','#ffbaad','#d65566','#ffb9b7','#fff8e8','#fff6ed'],
 ink:['#162143','#4777a4','#0b1029','#182449','#476087','#f6d99d'],
 koi:['#f05930','#fff0c7','#c1684b','#ffd5ac','#fffbe1','#fffadc'],
 moon:['#5f82dd','#b4efff','#526ac2','#a4d9f0','#fffbe8','#edffff'],
 star:['#5946c8','#8adfff','#1e235c','#4e53ba','#a575ff','#acffff'],
 mirror:['#7ceeff70','#fffdd8aa','#8bb5e370','#befdff80','#ffffeacc','#ffffed']
}
const body='M-27 0 C-15 -3 -12 -12 2 -13 C21 -15 28 -6 28 0 C28 7 20 14 2 13 C-12 12 -15 4 -27 0 Z'
const caudal='M-19 0 C-33 -6 -42 -21 -64 -21 Q-50 -17 -53 -11 C-59 -9 -62 -4 -64 0 Q-54 -5 -46 1 C-52 5 -55 13 -62 14 Q-46 21 -33 9 L-19 0 Z'
const fin='M8 8 Q1 23 -17 23 Q-9 19 -11 13 Q-6 10 8 8'
// Water takes the warmth out of the body as the fish dives head first. The
// tail is still near the surface during descent, and trails below on ascent.
function veil(c,path,z){
 if(z<=0)return
 c.save()
 c.globalAlpha*=Math.min(1,z)*.85
 shape(c,path,'#0c5480')
 c.restore()
}
function fish(c,f,t,scale=1){
 const [tail,flame,dark,mid,light,edge]=colors[f.species]
 const {z,pitch}=f
 const beat=t*4+f.phase+f.fright*2,flex=Math.sin(beat)
 const size=f.size*scale*(1-.29*z)
 const ink=f.species==='ink',koi=f.species==='koi'
 c.save()
 c.translate(f.x,f.y)
 c.rotate(f.angle)
 c.globalAlpha*=1-.54*z
 c.scale(size*(1-.19*Math.abs(pitch)),(koi?.84:1)*size)
 c.save()
 c.translate(0,6-4*z)
 shape(c,body,'#011b404d')
 c.restore()
 c.save()
 c.translate(-20,0)
 c.rotate(.21*flex+.26*pitch)
 c.scale(1+.18*pitch,1-.19*Math.abs(pitch))
 c.translate(20,0)
 c.globalAlpha*=.85
 shape(c,caudal,wash(c,-65,-15,-25,10,edge,flame,tail),edge,.65)
 shape(c,'M-23 0 Q-41 -4 -54 -16 M-24 0 Q-44 -3 -54 -7 M-24 1 Q-50 5 -57 13',null,tail,1)
 shape(c,'M-25 0 Q-40 -1 -54 -11 M-25 1 Q-44 3 -53 10',null,edge,.83)
 veil(c,caudal,z-.26*pitch)
 c.restore()
 for(const dir of [1,-1]){
  c.save()
  c.scale(1,dir)
  c.rotate(.11*flex+.2*pitch)
  shape(c,fin,wash(c,2,8,-8,23,tail,flame,edge),edge,.65)
  shape(c,'M5 10 L-11 21 M5 10 L-8 17',null,tail,.67)
  veil(c,fin,z)
  c.restore()
 }
 shape(c,body,wash(c,0,-14,0,14,dark,mid,light,mid,dark),edge,.8)
 if(koi||f.species==='sakura'){
  c.save()
  c.clip(paths.get(body))
  shape(c,'M5 -14 Q17 -7 11 0 Q6 4 10 9 Q15 13 27 10 L32 -13 Z M-15 -8 Q4 -11 3 -3 Q1 1 -5 1 Q0 9 -8 13 L-17 9 Z',koi?'#eb3f22':'#ed486d')
  if(koi)shape(c,'M-12 -12 Q-4 -2 -6 4 Q-14 7 -18 3 Z M6 5 Q16 6 15 14 L4 14 Z','#282039')
  else{
   for(let i=0;i<5;i++)petal(c,14,-1,i*tau/5,.46,'#ffeae7')
   oval(c,-10,-3,2.4,2,'#ffbd97')
  }
  c.restore()
 }
 shape(c,'M-16 0 Q-5 -11 7 -6 Q-4 -5 -16 0',light)
 shape(c,'M14 -10 Q7 -6 9 -3 M14 10 Q7 6 9 3',null,dark,.9)
 for(let i=0;i<4;i++){
  const x=-9+i*4
  oval(c,x,-3+(i%2)*6,1,.8,edge)
 }
 if(f.species==='moon'||f.species==='mirror'){
  shape(c,'M4 -8 A8 8 0 1 0 7 6 Q-6 7 4 -8','#fff1aa','#fffdec',.7)
 }else if(f.species==='star'){
  star(c,-2,1,8,'#fff5ac')
  star(c,11,-4,4,edge)
  star(c,-12,-1,4,edge)
 }
 for(const dir of [1,-1]){
  const y=dir*(ink?10:8.4),r=ink?5.1:3
  oval(c,19,y,r+.68,r+.54,ink?'#0c162a':light,edge,.76)
  oval(c,20,y,r*.8,r*.8,'#2a1733',ink?edge:dark,.7)
  oval(c,20.7,y-.6,1.03,.89,'#ffffff')
 }
 oval(c,22,-2,2.3,1.28,'#ffffff85')
 veil(c,body,z+.17*pitch)
 c.restore()
}

function reflection(c,lamp,t,over){
 if(lamp.x<-48||lamp.x>WIDTH+48)return
 c.save()
 c.translate(lamp.x,lamp.y)
 c.scale(lamp.dir,1)
 glow(c,0,0,84,over?'#ffda71a3':'#ffc25f72')
 c.globalAlpha=.78
 c.rotate(.08*Math.sin(t*1.7))
 shape(c,'M-19 0 Q-32 -13 -56 -15 Q-45 -11 -48 -5 L-39 0 Q-48 5 -52 17 Q-31 16 -19 0',
  '#fbb03d55','#ffd96c',1.4)
 shape(c,'M-25 0 C-15 -22 12 -20 25 -7 Q32 0 25 7 C12 20 -15 22 -25 0Z',
  wash(c,0,-15,0,16,'#f2953477','#fff19999','#ff952963'),'#ffe691',2)
 shape(c,'M-12 -12 Q-19 0 -12 12 M-2 -15 Q-8 0 -2 15 M8 -15 Q2 0 8 15 M16 -12 Q10 0 16 12 M-22 -2 H13 M-4 -17 V-21 M-9 -21 H1 M-4 17 V25 M-10 32 L-4 24 L1 32',null,'#fff1a1',1.3)
 oval(c,21,-3,3,3,'#ffef9b','#ffbe47')
 for(let j=-4;j<=4;j++){
  const x=-10+Math.cos(1.93*j+t*3)*12
  oval(c,x,j*7,7+(4-Math.abs(j))*5,.97,'#fff8bfaa')
 }
 star(c,3,-18,6+2*Math.sin(t*4),'#fffde0')
 if(over){
  oval(c,0,0,38,31,null,'#fff9bd',1.4)
  for(let j=0;j<5;j++)star(c,39*Math.cos(t+j*1.257),32*Math.sin(t+j*1.257),6,'#fff9c4')
 }
 c.restore()
}

function net(c,s,t,hit,finished,overWater){
 const n=s.net,dipped=s.held!==null,broken=s.phase==='broken'
 const waiting=!finished&&!hit&&belowNet(s)
 const colour=hit?'#fff3a7':waiting?'#95d4ff':s.durability<.25?'#ff9888':dipped?'#96fffb':'#ffe8a7'
 const r=RADIUS
 c.save()
 c.translate(finished?WIDTH/2:n.x,finished?HEIGHT/2:n.y)
 if(finished)c.scale(2.16,2.16)
 if(dipped){
  ripple(c,0,0,r+((t*22)%16),.8)
  c.scale(1,.96)
 }
 if(hit){
  glow(c,0,0,r+25,'#ffd74a75')
  for(let j=0;j<4;j++)star(c,(r+3)*Math.cos(j*pi/2-t),(r+3)*Math.sin(j*pi/2-t),6,colour)
 }
 c.save()
 c.rotate(.81+.025*Math.sin(t*1.7))
 c.globalAlpha=dipped?.69:1
 const length=overWater?(finished?69:123):(finished?183:156)
 const bamboo=wash(c,0,-6,0,6,'#7b3627','#f0b66d','#ffd994','#ce7e39','#6e3127')
 c.fillStyle=bamboo
 c.fillRect(r,-5,length,10)
 c.fillStyle='#633021'
 c.fillRect(r,-5,18,10)
 for(let i=0;i<5;i++){
  c.fillStyle=i%2===0?'#f6c778':'#e67753'
  c.fillRect(r+1+i*3.6,-5.7,2.2,11.4)
 }
 for(let i=0;i<2;i++){
  c.fillStyle='#854136'
  c.fillRect((overWater?r+length-19:121)+i*4,-5,2,10)
 }
 oval(c,r+length,0,3,5,'#ffc571')
 c.restore()
 oval(c,0,4,r,r,null,'#0c234942',5)
 if(!broken){
  const paper=wash(c,-36,-30,32,36,dipped?'#91f8ff38':'#fff3c287',dipped?'#a2eaff0d':'#fffbe944',
   dipped?'#d2fffd2e':'#fff9ce8a')
  oval(c,0,0,r-2,r-2,paper,'#fff8c9bb',1)
  for(let i=0;i<14;i++){
   const a=i*2.39996,b=Math.sqrt((i+.25)/14)*37
   oval(c,Math.cos(a)*b,Math.sin(a)*b,2,.41,'#fffaec80')
  }
 }else{
  shape(c,'M-43 0 A43 43 0 0 1 43 0 L23 -4 L18 -19 L-2 -7 L-12 -26 L-18 -11Z M-43 0 A43 43 0 0 0 43 0 L28 15 L20 11 L3 28 L-4 13 L-24 24 L-22 7Z',
   '#fff4cc91','#ffedbc',1)
 }
 if(s.durability<.5&&!broken)shape(c,'M-41 -4 L-30 0 L-28 -5 L-24 0 M23 34 L19 25 L23 23 L21 17',null,'#915344c7',1)
 if(s.durability<.25&&!broken)shape(c,'M29 -30 L27 -25 L19 -23 L21 -16 L13 -12 M-32 27 L-25 26 L-22 15 L-18 15 L-15 5',null,'#ad433b',1.2)
 oval(c,0,0,r,r,null,waiting?'#283e79':dipped?'#17637e':'#8d3428',5)
 oval(c,0,0,r,r,null,waiting?'#728fdb':dipped?'#75cdc7':'#ec7946',3)
 if(waiting){
  c.save()
  c.setLineDash([4,6])
  c.lineDashOffset=-t*15
  oval(c,0,0,r+6,r+6,null,'#c0e7ff',1.45)
  c.restore()
  c.save()
  c.translate(0,-3*Math.sin(t*4))
  shape(c,'M-7 -32 L0 -38 L7 -32 M-7 -26 L0 -32 L7 -26',null,'#dbf6ff',2)
  c.restore()
 }
 oval(c,0,0,r+2,r+2,null,colour,hit?2.8:1.1)
 oval(c,0,0,r-2,r-2,null,colour,1.15)
 if(dipped&&!submerged(s)){
  c.beginPath()
  c.arc(0,0,r+5,-pi/2,-pi/2+tau*depth(s))
  c.strokeStyle='#fff6cd'
  c.lineWidth=2.3
  c.stroke()
 }
 c.restore()
}
function outcome(c,s,t,overWater){
 const ok=s.phase==='caught'
 if(overWater)glow(c,350,205,202,'#0b1538d1')
 else{
  c.fillStyle='#0c1b40a6'
  c.fillRect(0,0,WIDTH,HEIGHT)
 }
 glow(c,350,205,200,ok?'#bdfff662':'#ffc99940')
 for(let i=0;i<3;i++)oval(c,350,205,126+i*6,126+i*6,null,i===1?'#fdd58fba':'#fff0b856',1)
 for(let i=0;i<24;i++){
  const a=i*pi/12
  star(c,350+132*Math.cos(a),205+132*Math.sin(a),i%3?3:9,'#ffdf98')
 }
 net(c,s,t,ok,true,overWater)
 if(ok){
  fish(c,{...s.fish[s.winner],x:377,y:201,angle:-.42,size:1,fright:0,z:0,pitch:0,species:s.caught},t,2.48)
  for(let i=0;i<13;i++){
   const a=i*tau/13+t*.16,r=92+23*Math.sin(i*3+t*2.5)
   star(c,350+Math.cos(a)*r,205+Math.sin(a)*r,6+3*Math.cos(i+t*2),'#fff6cc')
  }
 }
}
function shoal(c,s,t,overWater,shallow){
 for(const f of s.fish){
  if(f.index===s.winner||reachable(f)!==shallow)continue
  if(overWater)wake(c,f,t)
  if(f.species==='moon'||f.species==='star')glow(c,f.x,f.y,52-24*f.z,'#a6ddff5e')
  fish(c,f,t)
  breath(c,f,t)
 }
}
export function paint(c,s,ending=0,overWater=false){
 const t=time(s)+ending
 c.save()
 c.setTransform(c.canvas.width/WIDTH,0,0,c.canvas.height/HEIGHT,0,0)
 c.clearRect(0,0,WIDTH,HEIGHT)
 c.lineJoin='round'
 c.lineCap='round'
 if(overWater)surface(c,t)
 else basin(c,t)
 const finished=s.phase!=='ready'&&s.phase!=='playing'
 const hit=target(s)
 if(finished&&overWater)c.globalAlpha=.33
 shoal(c,s,t,overWater,false)
 if(!finished&&s.held!==null)net(c,s,t,hit,false,overWater)
 shoal(c,s,t,overWater,true)
 if(!finished){
  reflection(c,s.lamp,t,s.fish.some(f=>aligned(s,f)))
  if(s.held===null)net(c,s,t,false,false,overWater)
  if(s.feedback&&sinceEvent(s)<.8)ripple(c,s.net.x,s.net.y,42+sinceEvent(s)*65,1-sinceEvent(s)/.8)
 }else{
  c.globalAlpha=1
  outcome(c,s,t,overWater)
 }
 if(overWater)feather(c)
 c.restore()
}
