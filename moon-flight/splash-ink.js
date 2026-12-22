// Hand-drawn festival figures, shared by the invitation scene and the match.
export const teams=[
 {edge:'#2377a6',dark:'#11577c',mid:'#1bb9da',lit:'#71f7ff',pale:'#d4fbff'},
 {edge:'#bd4756',dark:'#992d51',mid:'#ff5965',lit:'#ff9879',pale:'#ffe3c5'}
]
const night='#192b4c'
const inks=[
 ['#fff7dc','#f3daab','#d19176','#fa9563','#f37554'],
 ['#434979','#2e305a','#211c43','#f57072','#ec435b'],
 ['#ffb788','#e47470','#a84959','#ffcf5b','#f35961'],
 ['#67cec3','#33899a','#1e4b69','#b4eee1','#4bb3a3']
]
const shell=['#46dcd4','#9091fe','#ff9674','#67afff']
const trim=['#087e95','#5445bf','#d23b59','#2455b8']

export function path(c,d,fill,stroke,width=2){
 const p=new Path2D(d)
 if(fill){c.fillStyle=fill;c.fill(p)}
 if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p)}
}
export function oval(c,x,y,w,h,col,line,width=2){
 c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2)
 if(col){c.fillStyle=col;c.fill()}
 if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke()}
}
export function box(c,x,y,w,h,r,col,line,width=2){
 c.beginPath();c.roundRect(x,y,w,h,r)
 if(col){c.fillStyle=col;c.fill()}
 if(line){c.strokeStyle=line;c.lineWidth=width;c.stroke()}
}
export function line(c,x,y,X,Y,col,w){
 c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()
}
export function star(c,x,y,r,col){
 c.save();c.translate(x,y);c.scale(r,r)
 path(c,'M0 -1 Q.09 -.12 .79 0 Q.09 .12 0 1 Q-.09 .12 -.79 0 Q-.09 -.12 0 -1',col)
 c.restore()
}
function sprig(c,x,y,r,color,gold){
 c.save();c.translate(x,y)
 for(let k=0;k<5;k++){
  oval(c,0,-r*.6,r*.37,r*.57,color)
  c.rotate(Math.PI*.4)
 }
 oval(c,0,0,r*.35,r*.35,gold)
 c.restore()
}
function toy(c,kind){
 const hi=shell[kind],lo=trim[kind],ink='#233955',gold='#ffb342',white='#fffdeb'
 c.lineJoin=c.lineCap='round'
 path(c,'M-16 -3 H1 L-1 13 Q-5 18 -12 15 L-11 9 H-14 L-21 27 Q-23 32 -29 30 L-36 27 Q-38 26 -36 21 L-26 -1Z',ink,ink)
 path(c,'M-29 3L-14 6 -23 27 -34 24Z',lo)
 for(let y=10;y<24;y+=5)line(c,-26-(y-9)*.36,y,-20-(y-9)*.36,y+2,hi,2)
 box(c,-15,0,13,13,5,'#fb8b46',ink,2.6)
 if(kind===3){
  // Round whale tank and its soft tail.
  path(c,'M-28 -11Q-42 -23 -55 -18Q-53 -9 -45 -5Q-55 -2 -56 7Q-47 11 -31 5Z',hi,ink,3)
  box(c,21,-14,22,24,6,lo,ink,3.2)
  box(c,34,-16,13,28,5,gold,ink,3)
  path(c,'M-35 0Q-38 -28 -6 -27Q24 -29 29 -10 Q34 12 15 16L-14 15Q-35 13 -35 0Z',hi,ink,3)
  path(c,'M-30 7Q-16 7 -4 2 Q21 -4 26 6 Q25 14 12 14H-13Q-24 13 -30 7Z',white)
  path(c,'M-28 -11Q-22 -21 -5 -21',null,'#d2ffff',4)
  oval(c,10,-6,4,4,ink)
  oval(c,11,-7,1.6,1.6,white)
  path(c,'M-10 1Q-27 -2 -18 -9Q-8 -10 -5 -2Z',lo,ink,1.6)
  path(c,'M10 5Q16 9 21 4',null,ink,2)
  box(c,-7,-32,15,7,3,gold,ink,2.6)
  return
 }
 box(c,-46,-10,39,17,6,lo,ink,3)
 box(c,-44,-9,6,14,2,hi)
 if(kind===1){
  box(c,2,-10,51,13,3,'#acc8fa',ink,3)
  box(c,3,-6,43,6,2,lo)
  box(c,44,-12,17,18,4,gold,ink,3)
  box(c,-12,-29,11,23,3,ink)
  box(c,-29,-30,38,13,5,white,ink,3)
  box(c,0,-32,12,17,4,hi,ink,2.5)
  line(c,-24,-26,-12,-26,'#c6dafc',3)
  box(c,-54,-15,13,29,5,hi,ink,3)
 }else if(kind===2){
  for(let y=-16;y<=12;y+=14){
   c.save();c.rotate(y*.013)
   box(c,6,y*.76-5,38,11,5,hi,ink,3)
   box(c,36,y*.76-7,13,15,4,gold,ink,3)
   c.restore()
  }
  path(c,'M-26 -5L-18 -28L6 -16L14 -28L24 -7L17 11L0 16L-21 10Z',hi,ink,3)
 }else{
  box(c,-36,-25,46,19,10,hi,ink,3)
  box(c,-14,-24,14,16,2,'#9af3ea')
  line(c,-28,-20,-6,-20,white,3)
  box(c,5,-10,40,16,6,lo,ink,3)
  box(c,38,-13,13,21,4,gold,ink,3)
 }
 box(c,-34,-13,54,25,8,white,ink,3)
 box(c,-28,-7,26,13,5,hi)
 oval(c,7,-1,9,9,lo,ink,2)
 star(c,7,-1,6,white)
 line(c,-23,-3,-11,-3,white,2)
}
const sprites=new Map()
function raster(size,w,h,fn){
 const s=document.createElement('canvas');s.width=w*size;s.height=h*size
 const c=s.getContext('2d');c.scale(size,size);c.lineCap=c.lineJoin='round';fn(c);return s
}
export function gun(c,kind,x,y,scale,angle=0){
 if(!sprites.has(kind))sprites.set(kind,raster(3,136,80,g=>{g.translate(68,40);toy(g,kind)}))
 c.save();c.translate(x,y);c.rotate(angle);c.scale(scale,scale)
 c.drawImage(sprites.get(kind),-68,-40,136,80);c.restore()
}
export function cardArt(c,kind){
 c.save();c.scale(c.canvas.width/180,c.canvas.height/94)
 const hi=shell[kind],lo=trim[kind]
 oval(c,80,50,55,34,hi+'46')
 for(const [x,y,r] of [[25,35,6],[152,55,8],[137,70,3],[49,77,4],[123,13,5]]){
  oval(c,x,y,r,r,hi+'6a',lo+'54',1)
  oval(c,x-r*.3,y-r*.4,r*.29,r*.23,'#ffffff')
 }
 star(c,144,24,8,lo);star(c,29,56,6,lo)
 c.shadowOffsetY=4;c.shadowColor='#2935592a'
 if(!kind){gun(c,kind,65,41,.86,-.34);gun(c,kind,100,55,.86,-.34)}
 else gun(c,kind,kind===1?86:90,49,1.12,-.29)
 c.restore()
}

function hair(c,id){
 const [lit,mid,dark,clip,petal]=inks[id]
 // Different silhouettes keep names readable even in a crowd.
 if(!id){
  path(c,'M-31 -9 Q-41 2 -29 22L-36 41Q-23 46 -15 39L-1 26L14 43Q27 48 35 34L28 12L29 -18Z',mid,night,3)
  path(c,'M-32 -11Q-31 14 -26 19Q-20 28 -31 39Q-20 37 -19 29L-14 -12Z',lit)
 }else if(id===1){
  path(c,'M-16 -17 Q-43 -46 -47 -13 Q-49 3 -39 11 Q-28 22 -42 33 Q-14 29 -22 7L-28 -6Z',mid,night,3)
  path(c,'M-31 -24L-45 -37L-45 -18L-36 -15L-37 0L-25 -8Z',petal,night,2.5)
 }else if(id===2){
  for(const side of [-1,1]){
   oval(c,side*23,-20,13,14,dark,night,2.6)
   oval(c,side*23,-24,12,10,mid)
   oval(c,side*24,-29,7,3,lit)
  }
 }else{
  path(c,'M-24 -12L-35 -25L-20 -19L-19 -34L-5 -29Q2 -42 12 -33Q33 -30 31 -4L35 11L12 19L-20 17L-33 9Z',mid,night,3)
 }
 oval(c,0,-1,31,29,mid,night,2.6)
 oval(c,-2,-7,26,22,lit)
 oval(c,23,13,6,7,'#ffbe90',night,2)
 oval(c,1,9,25.2,21.5,'#ffe2bb',night,2.3)
 oval(c,3,8,23,19.2,'#ffefd3')
 if(id===3){
  path(c,'M-26 7L-30 -5Q-18 -33 11 -22Q31 -20 30 -2L20 -5L15 1L8 -5L-4 0L-10 -5L-19 4Z',lit)
  path(c,'M-27 2Q-13 -10 25 -8L29 -2Q0 -6 -25 8Z','#ecf7e5',dark,1.7)
  path(c,'M-24 0L-39 -7L-34 6L-39 12L-25 7Z','#ecf7e5',dark,1.7)
  line(c,14,-6,9,-4,'#ff654a',3)
 }else{
  path(c,'M-30 -5Q-26 -29 2 -28Q30 -27 30 0L28 18L19 6L19 -4L13 4Q4 1 0 -9Q-2 0 -9 5L-11 -2Q-19 4 -20 20L-24 22Q-32 12 -30 -5Z',lit)
  path(c,'M-31 0Q-29 12 -23 22L-19 11 M-23 4L-11 -4L-10 3Q-1 -2 -1 -10Q3 0 12 3 M16 -5Q26 8 30 12',null,dark,1.9)
  path(c,'M-18 -14Q-5 -25 12 -19L7 -15L9 -14L-6 -15L-11 -11Z','#ffffff67')
  if(id===0){
   path(c,'M-9 -28 Q-17 -43 0 -38 Q13 -34 4 -27Q5 -35 -2 -34Q-8 -34 -3 -27Z',lit,night,2)
   oval(c,-23,-8,9.5,9.5,'#efa44f',dark,1.5)
   oval(c,-20,-11,7.6,7.6,lit)
   star(c,-15,-10,5,'#fff3a5')
   path(c,'M-23 -1L-28 10L-21 7L-14 10L-17 -2Z','#6abeea',night,1.6)
  }else if(id===1){
   sprig(c,-22,-12,9,petal,'#ffd05a')
   line(c,-25,-11,-28,5,clip,2)
   oval(c,-28,6,4.5,4.5,'#ffbd48',night,1.5)
   line(c,-31,6,-25,6,dark,1.8)
  }else{
   sprig(c,-21,-11,7,clip,'#fff9dd')
   sprig(c,-28,-5,6,petal,'#ffe395')
  }
 }
 oval(c,-12,17,6,3.2,'#ff9e8d94');oval(c,20,16,5,3,'#ff9e8d99')
}
function face(c,id,mood){
 const eye=['#237fac','#9a426b','#ae5341','#108b8b'][id]
 for(const [x,s] of [[-6,1],[16,-1]]){
  const y=x<0?11:10
  if(mood==='hit'){
   line(c,x-4*s,y-3,x+3*s,y,night,2.5)
   line(c,x-4*s,y+4,x+3*s,y,night,2.5)
  }else if(mood==='grin'){
   c.save();c.translate(x,y);path(c,'M-4 2Q0 -6 4 2',null,night,2.6);c.restore()
  }else if(mood==='blink'){
   line(c,x-3,y+2,x+3,y+2,night,2.5)
  }else{
   oval(c,x,y,4,6,night)
   oval(c,x,y+2,3.1,3,eye)
   oval(c,x-1,y-2,1.65,1.65,'#fff')
   line(c,x-4*s,y-5,x+1*s,y-5,night,2)
  }
 }
 if(mood==='hit')oval(c,5,21,2.8,3.3,'#b84859',night,1.3)
 else if(mood==='grin')path(c,'M0 19H10Q6 29 0 19Z','#eb7169',night,1.6)
 else path(c,'M2 20Q5 23 9 19',null,'#9e464d',1.8)
}
function head(c,id,mood){
 const key='face'+id+mood
 if(!sprites.has(key))sprites.set(key,raster(3,112,96,g=>{
  g.translate(56,46);hair(g,id);face(g,id,mood)
 }))
 c.drawImage(sprites.get(key),-56,-46,112,96)
}
export function guest(c,a,scale,t,large=false){
 const {id,team,kit}=a,colors=teams[team]||{mid:'#9471c2',dark:'#4f487c',lit:'#e5bdff'}
 const angle=a.look||0,s=Math.cos(angle)<0?-1:1
 const moving=Math.min(1,Math.hypot(a.vx||0,a.vy||0)/110)
 const stride=Math.sin((a.steps||0)*.055)*moving
 const bob=Math.sin(t*3.1+id*1.53)*1.2+Math.abs(stride)*3
 const hurt=a.hurt>.31
 const mood=hurt?'hit':a.smile>0?'grin':(t+id*1.28)%3.67<.115?'blink':''
 c.save();c.scale(s*scale,scale);c.lineJoin=c.lineCap='round'
 c.translate(0,-bob)
 if(hurt)c.rotate(-.145)
 for(let k of [-1,1]){
  const x=k*(10+5*stride)
  line(c,k*9,-19,x,-5+k*stride*3,'#303557',9)
  oval(c,x,-4+k*stride*3,8,4.7,'#fdedce',night,2.6)
 }
 c.save();c.rotate(-stride*.08)
 path(c,'M-18 -40L-26 -29L-20 -18L-21 -8Q-2 -2 21 -9L19 -26L23 -29L16 -42Z',colors.dark,night,3)
 path(c,'M-10 -34L9 -37L16 -11L-13 -11Z',colors.mid)
 path(c,'M-18 -34L0 -20L13 -38',null,'#fff6dc',5)
 line(c,-15,-17,12,-17,'#ffbc57',5)
 path(c,'M-11 -36Q-21 -26 -28 -35L-31 -21L-18 -18L-10 -28Z',colors.lit,night,2)
 star(c,-16,-14,4,colors.lit)
 c.restore()
 c.save();c.translate(0,-59);c.rotate(.024*Math.sin(t*2.5+id)+stride*.05)
 head(c,id,mood);c.restore()
 if(kit!=null){
  c.save();c.translate(9-(a.kick||0)*3,-24)
  c.rotate(Math.asin(Math.sin(angle))*(large?.45:.81))
  oval(c,13,0,7.5,6,'#ffe4b7',night,2)
  if(!kit)gun(c,kit,19,-4,.35,-.09)
  gun(c,kit,29,2,kit===0?.41:.51,.02)
  oval(c,14,9,6.6,5.7,'#fff1cf',night,1.9)
  c.restore()
 }else{
  line(c,17,-21,28,-29+Math.sin(t*4)*4,colors.lit,10)
  oval(c,28,-30+Math.sin(t*4)*4,6,6,'#fff1cf',night,2)
 }
 c.restore()
}
