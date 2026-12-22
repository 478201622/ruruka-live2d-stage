import {tau,disc,oval,shape,path,line,glow,linear,radial,box,flower,glint} from './chimes-paint.js'

const ivory='#fff3c8',brass='#edb455'
export const silk=[
 ['#ffc1c5','#ff697e','#a82451'],
 ['#ffe4a0','#ffa842','#ad4627'],
 ['#abf6d5','#29c796','#0a645d'],
 ['#d7cbff','#b182fc','#532d9c'],
 ['#bbe8ff','#6ebcff','#2956a9']
]
function gold(c,n){
 return linear(c,-n,0,n,0,'#a6582c','#ffda75','#fff9cf','#dda047','#a56828')
}
export function saucer(c){
 disc(c,0,5,44,'#06182c6b')
 disc(c,0,0,43,radial(c,-4,4,50,'#18314b','#1f455b','#336a77','#74898a','#163049'),brass,2)
 disc(c,0,0,39,null,'#c4eddd',1.3)
 disc(c,0,0,28,'#14344c','#ffde91',1)
 for(let i=0;i<18;i++){
  const x=Math.cos(tau*i/18)*34,y=Math.sin(tau*i/18)*34
  if(i%3)disc(c,x,y,1.5,'#c6f4de')
  else flower(c,x,y,4,ivory,'#ed9151')
 }
 flower(c,0,0,16,'#d1e3ca64','#b2efdfa6')
}
export function puck(c){
 oval(c,1,9,24,20,'#05122974')
 disc(c,0,3,23,'#0d2354',ivory,1)
 disc(c,0,0,22,radial(c,-6,-10,32,'#edffff','#5ceaff','#0b9fcc','#084287','#81eafb'),'#e4ffff',2)
 disc(c,0,0,18.5,null,'#f3fcf99e',.65)
 flower(c,0,1,12,'#ffffff','#ffe482')
 path(c,'M-16 -6Q-9 -21 3 -16Q-11 -10 -16 -6','#ffffffde')
 path(c,'M-11 14Q8 26 17 6Q7 19 -11 14','#adffff')
 glint(c,14,-10,4,'#fff')
}
export function porcelain(c,r,theme){
 c.save();c.scale(r/73,r/73)
 oval(c,4,13,78,70,'#080e204d')
 disc(c,0,4,73,'#231e32','#160e1f',1)
 disc(c,0,0,73,radial(c,2,10,84,'#64687d','#81828b','#e1d3ab','#cbc09c','#faf1cd','#fff6e2','#a29793'),'#f5c37b',2.3)
 const cobalt=theme===2?'#385264':'#4f5b8d'
 disc(c,0,0,68.5,null,cobalt,2)
 for(let i=0;i<24;i++){
  c.rotate(tau/24)
  if(i%3)path(c,'M0 -66Q5 -61 0 -57Q-5 -61 0 -66',cobalt)
  else flower(c,0,-62,5.7,cobalt,'#ffc880',.6)
 }
 disc(c,0,0,55,null,cobalt,1.5)
 oval(c,4,1,55,51,'#140c2788')
 disc(c,0,-6,54,linear(c,-45,8,49,-6,'#75829f','#c7c8c6','#fffbe5','#b0b4c3'),'#ffedbb',2.4)
 disc(c,0,-8,49,linear(c,0,-52,0,35,'#787588','#eddbb8','#fffde4'),cobalt,1.4)
 const tea=theme===2?['#b8b968','#89954a','#536a33','#252f23']:['#ffbd55','#d07528','#99431d','#66251c']
 oval(c,0,-4,44,42,radial(c,-8,12,64,...tea),'#ffde7c',1.5)
 path(c,'M-38 -10Q-33 -41 5 -40Q-21 -35 -38 -10','#ffdc9080')
 path(c,'M18 25Q35 12 35 -6Q43 16 18 25','#ffe793a8')
 for(const [x,y,angle] of [[8,-10,.8],[-11,9,1.9],[5,4,2.45]]){
  c.save();c.translate(x,y);c.rotate(angle)
  path(c,'M-10 0Q-3 -9 8 0Q0 7 -10 0','#6b6d27','#adad3a',.8)
  line(c,-6,0,9,0,'#ced878',.85)
  c.restore()
 }
 flower(c,-16,-20,9,'#f8b6bc','#ffecc5')
 disc(c,-22,11,3.4,'#ffe9a9c4');disc(c,-25,4,1.4,'#ffe9a9c4')
 c.restore()
}
export function bridge(c,r){
 const k=r.half
 box(c,-k-r.r,5-r.r,2*(k+r.r),2*r.r,r.r,'#050c216b')
 box(c,-k-r.r,-r.r,2*(k+r.r),2*r.r,r.r,linear(c,0,-17,0,17,'#ffd989','#b96544','#773842','#50253c'),'#ffe193',2)
 for(let x=-k+18;x<k-16;x+=11){
  box(c,x,-13,9.4,26,1,linear(c,x,-13,x,12,'#ffd389','#dd9252','#b0643d'))
 }
 for(const sign of [-1,1]){
  line(c,-k,sign*10,k,sign*10,'#682532',4)
  line(c,-k,sign*10-1,k,sign*10-1,'#ff8867',2)
  disc(c,sign*k,0,15,'#942737',ivory,1.1)
  glint(c,sign*k,0,12,'#ffc975')
 }
 disc(c,0,0,24,'#232744',brass,2.4)
 disc(c,0,0,20,linear(c,0,-16,0,16,'#554783','#202748'),ivory,1)
 disc(c,0,0,13,'#ffdf90')
 disc(c,4,-4,11,'#39315b')
 glint(c,7,-5,5,'#fffad8')
 disc(c,3,2,1.5,'#fffad8')
}
export function chime(c,id,lit){
 const [light,mid,deep]=lit?['#fff6bd','#ffcd55','#b5652e']:silk[id]
 const metal=gold(c,30)
 // Ribbon and bead at the end of the clapper.
 line(c,0,3,0,31,'#602638',2.3);line(c,-.4,5,-.4,29,'#ffe282')
 path(c,'M-7 24L7 24Q4 37 12 51L-3 48Q-11 37 -7 24Z',linear(c,0,24,6,48,light,mid,light),deep,.85)
 line(c,-4,29,3,28,'#fffee5',1)
 flower(c,1,38,4.6,ivory,deep,0)
 disc(c,0,22,3.3,mid,ivory,1.2)
 // Silk hanging loop, brass collar and hand-blown shell.
 oval(c,0,-41,4.6,8,null,'#7e4922',4)
 oval(c,0,-41,4.6,8,null,'#ffdb83',2)
 box(c,-8,-37,16,8,3,metal,'#703727',1)
 box(c,-11,-32,22,4,1.6,deep,ivory,.8)
 path(c,'M-28 9C-33 -6 -25 -31 0 -31C25 -31 33 -6 28 9Q5 30 -28 9Z',
  radial(c,-9,-20,42,light,mid,deep,mid),ivory,2.1)
 path(c,'M-25 -7Q-24 -22 -6 -26Q-20 -17 -20 -8Z','#ffffffc4')
 oval(c,0,8,28,9,deep,'#ffdc91',1.8)
 oval(c,1,9,24,6,'#461b3292')
 oval(c,0,9,9,7,metal,'#ae5729',1)
 disc(c,-1,7,2.3,ivory)
 c.beginPath();c.moveTo(-27,3);c.quadraticCurveTo(-13,-6,0,3);c.quadraticCurveTo(14,11,27,1)
 shape(c,null,'#ffedb5a6',1)
 if(lit){
  path(c,'M-10 -11L-2 -4L11 -18',null,'#8d421b',4.5)
  path(c,'M-10 -13L-2 -6L11 -20',null,ivory,3.2)
 }else if(id===1){
  disc(c,-1,-11,9,ivory);disc(c,2,-14,8,mid)
  glint(c,7,-11,4,ivory)
 }else if(id===2){
  path(c,'M-12 -9Q-4 -19 5 -11L13 -18L11 -5L5 -9Q-4 -2 -12 -9',ivory)
  disc(c,-6,-10,1,deep)
 }else if(id===3){
  glint(c,0,-12,10,ivory);glint(c,10,-17,3,ivory)
 }else flower(c,0,-11,10,ivory,mid,id)
 disc(c,18,-16,2.1,'#fff6ecb7')
 path(c,'M15 -21Q25 -14 24 -5L20 -7Q20 -13 15 -21','#fffefa87')
}
// A small portrait of the companion across the table.
export function portrait(c,smile=false,wink=false){
 c.save()
 c.translate(60,60)
 const ink='#5b3032'
 const hair=linear(c,0,-47,0,39,'#ffc894','#ff9876','#bc4c4d')
 const light='#ffdda5'
 disc(c,0,0,54,'#264a56','#ffc974',2.5)
 oval(c,0,12,44,44,'#763944')
 for(let s of [-1,1]){
  oval(c,36*s,-4,15,21,hair,ink,2)
  oval(c,34*s,25,14,17,hair,ink,2)
 }
 path(c,'M-33 43Q-29 24 0 25Q27 24 33 43Q3 67 -33 43','#4ba5a5',ink,2)
 path(c,'M-21 33L-3 51L17 32M-16 29L2 45L21 33',null,'#fff6cd',4)
 disc(c,1,40,4,'#ffbb5c',ink,1.7)
 oval(c,0,0,40,36,'#ffdfbb',ink,2.2)
 path(c,'M-30 19C-44 15 -52 -19 -30 -37Q0 -61 28 -38Q55 -13 32 21Q31 1 17 -14Q22 -7 19 -1Q6 -3 -2 -20Q-4 -7 -17 -4L-15 -17Q-22 -6 -30 -6Q-33 5 -30 19',hair,ink,2.2)
 path(c,'M-30 -24Q-10 -46 16 -36Q-9 -36 -30 -24',light)
 for(let s of [-1,1]){
  const x=16*s
  oval(c,22*s,19,7,3.2,'#f89a88aa')
  if(smile||wink){
   c.beginPath();c.moveTo(x-6,11);c.quadraticCurveTo(x,smile?2:10,x+6,11)
   shape(c,null,ink,3)
  }else{
   oval(c,x,9,5.5,8,'#3c263b')
   oval(c,x,12,3.8,3.8,'#479991')
   disc(c,x-1.5,5,2.1,'#fff')
   line(c,x-6,3,x+6,3,ink,2.1)
  }
 }
 path(c,smile?'M-6 20Q0 34 6 20Z':'M-4 21Q0 24 4 21',smile?'#ee777a':null,ink,1.7)
 path(c,'M22 -17Q19 -42 34 -44Q38 -29 22 -17M24 -17Q45 -43 50 -26Q39 -15 24 -17','#57bca6',ink,1.8)
 flower(c,30,-21,11,'#fffcde','#fe9a41')
 flower(c,39,-7,8,'#ffc252','#fffacf')
 c.restore()
}
