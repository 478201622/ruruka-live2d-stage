// Keep the existing Cubism face and sleeve controls, with local artwork
// drawn on the same texture as the guest. No additional light or GL scene.
const {sin,cos,PI}=Math
const still=()=>({x:0,y:0,lift:0,roll:0,gather:0,arm:0,forward:0,depth:0})
const ivory='#fff2d7',inkBlue='#334368',gold='#efbe76',wood='#743e3c'

export function visitorCue(i,face,duet,time,speaking){
 const t=duet?1.25:time,answer=!!duet||!!speaking
 const nod=sin(t*1.83),pulse=.5+.5*sin(t*2.9)
 const walk={legs:[still(),still()],energy:0,weight:0,head:0,chest:0,facing:0,rise:0,turn:0,duet:[]}
 face.smile=Math.max(face.smile,answer?.87:.53)
 face.blush=Math.max(face.blush,answer?.43:.17)
 if(duet){
   face.left=face.right=1
   face.x=face.y=face.z=face.bodyX=face.bodyY=face.bodyZ=face.gaze=0
   face.mouth=.18
 }
 const id=i.rareGuest
 if(id==='ds_peeking'){
   face.z+=answer?7:12+2*nod
   face.y-=answer?2:13+6*pulse
   face.bodyY-=answer?1:11
   face.gaze+=answer?0:.37*cos(t*2)
   face.mouth=Math.max(face.mouth,.13+.24*sin(t*3.42)**6)
   walk.duet[1]=[.34+.09*nod,.84+.27*pulse]
   walk.duet[0]=[-.14,-.44]
   if(!answer)walk.rise=-.073+.005*nod
 }else if(id==='mio_tea'&&duet){
   const side=i.photoSide||1
   // The sleeve reaching across the picture carries the bowl. The other
   // hand folds back to the ribbon without crossing the holding wrist.
   walk.handsFront=true
   walk.duet[side>0?1:0]=[.286*side,-2.113*side]
   walk.duet[side>0?0:1]=[.14*side,-2.5*side]
   face.x=-42*side;face.y=-8;face.z=-12*side
   face.bodyX=-10*side;face.gaze=-side
 }else if(id==='mio_tea'){
   face.y+=answer?4:-4+4*nod
   face.z-=4
   face.bodyX+=answer?3:5
   const lift=1.876-.015*nod
   walk.duet[0]=[.274,-lift]
   walk.duet[1]=[-.274,lift]
 }else if(id==='arch_sketch'){
   face.y+=answer?3:-12+4*nod
   face.x+=answer?5:8*cos(t*1.8)
   face.z+=answer?10:4
   face.bodyY-=answer?1:9
   if(!duet){
     walk.rise=-.139;walk.facing=.65
     for(const [k,leg] of walk.legs.entries()){
       leg.roll=k?.33:-.25;leg.lift=.045;leg.x=k?.049:-.016
     }
   }
 }else if(id==='tml_vase'){
   walk.handsFront=true
   walk.duet[1]=duet?[-.28,1.72]:[-.461,1.9+.038*nod]
   walk.duet[0]=duet?[.28,-1.72]:[.44,-1.84]
   face.z+=answer?7:-5
   face.x+=answer?-4:12
   face.y+=answer?2:-6+4*nod
 }else if(id==='star_chime'){
   walk.duet[1]=[-.19,-.49+.17*nod]
   walk.duet[0]=[.21,.35]
   face.z+=8*nod
   face.bodyZ+=3*nod
   face.mouth=Math.max(face.mouth,.21+.42*sin(t*3.1)**2)
   if(!answer)face.left=face.right=Math.min(face.left,.9-.81*pulse**3)
 }
 return {walk,art:{t,a:1,draw:a=>artwork[id](a,t,!!duet,i.rain,i.photoSide)}}
}

function cup({c,ink,oval,star},t,photo,rain,side=1){
 c.translate(photo?-185*side:0,photo?287:370+2*sin(t*1.83))
 const glaze=c.createLinearGradient(-39,0,39,0)
 glaze.addColorStop(0,'#6787ab');glaze.addColorStop(.4,'#fffaf0');glaze.addColorStop(.86,'#aed4dd');glaze.addColorStop(1,'#6598b9')
 oval(0,35,20,5,inkBlue)
 ink('M-38 0 Q-35 42 0 38 Q35 42 38 0Z',inkBlue,2.4,glaze)
 ink('M-32 18 Q0 32 32 18 M-23 29Q0 36 23 29','#3d7594',2.2)
 oval(0,0,38,8,ivory,wood)
 oval(0,1,32,5,'#b97a3c','#e4bf77')
 star(0,20,8)
 for(let k=-1;k<=1;k+=2){
   c.save()
   c.translate(k*12,-5);c.rotate(.13*cos(2*t+k))
   ink('M0 0 C19 -19 -16 -26 0 -49','#fffbe28a',3.4)
   c.restore()
 }
}

function sketchbook({c,ink,oval,star},t,photo,rain){
 if(!photo){
   c.save();c.globalCompositeOperation='destination-over'
   ink('M-96 733V970H-78V752H78V970H96V733Z','#4e2a29',3,'#934344')
   oval(0,735,130,33,'#723e59','#b07868')
   oval(0,728,128,26,'#ae6374','#ffd095')
   ink('M-124 736Q0 770 124 736','#ffcf8e',3)
   c.restore()
 }
 c.translate(0,photo?504:648)
 c.rotate(photo?-.064:-.046)
 ink('M-115 -77 H115 V75 H-115Z',wood,4,'#875544')
 ink('M-109 -71 H109 V68 H-109Z','#daab75',3,ivory)
 for(let n=-4;n<=4;n++){
   c.save();c.translate(n*23,-75)
   ink('M0 -8 V8',inkBlue,4)
   c.restore()
 }
 oval(-51,-23,23,23,'#f8b57c')
 ink('M-105 27 Q-62 -49 -11 8 Q36 -55 104 16 L104 62 H-105Z','',0,'#bfd4d8')
 ink('M-105 50 Q-8 -6 105 45 V62 H-105Z','',0,'#73a3b3')
 if(rain){
   ink('M-57 5 Q4 -66 78 -27 Q48 -30 -57 5Z','#913d42',3,'#f87c60')
   ink('M10 -21 L30 47 M10 -21 L-28 -3 M10 -21 L46 -20',wood,4)
 }else{
   ink('M-88 -44 Q0 -12 88 -44 M-33 -30V-7 M19 -29V-5 M72 -38V-16',wood,3)
   for(const [x,y] of [[-33,4],[19,6],[72,-5]]){
     oval(x,y,12,15,'#fa8161','#983833')
     oval(x,y,4,11,'#ffd283')
   }
 }
 ink('M-94 48H-54 M20 54H66 M-13 36H12','#fff2c5',3)
 star(68,-38,11)
 c.translate(-67+3*sin(5*t),19+4*cos(3*t))
 c.rotate(1.94+.055*sin(t*4))
 ink('M-5 -85 H5 L6 -12 L0 0 L-6 -12Z',wood,2,'#e1a45a')
 ink('M-5 -75H5 M-5 -68H5',inkBlue,3)
}

function branch({c,ink,oval,star},t,photo){
 c.translate(photo?0:53,photo?416:409+2*sin(t*2.9))
 c.save();c.rotate((photo?.33:0)+.064*sin(1.8*t))
 ink('M0 5 Q16 -84 93 -161 M21 -62 Q93 -85 140 -68 M52 -113 Q35 -153 47 -189',wood,6)
 for(const [x,y,size] of [[90,-160,1],[71,-138,.71],[47,-186,.85],[44,-149,.68],[139,-68,.82],[104,-75,1],[64,-80,.77]]){
   c.save()
   c.translate(x,y);c.scale(size,size)
   for(let j=0;j<5;j++){
     c.rotate(2*PI/5)
     ink('M0 0Q-20 -15 -5 -25L0 -20 5 -25Q20 -15 0 0Z','#cf7090',1.7,'#ffe2e7')
   }
   oval(0,0,5,5,'#ffc04f',wood)
   c.restore()
 }
 c.restore()
 ink('M-22 -7H22 L16 17 Q50 65 22 76H-22Q-50 65 -16 17Z',inkBlue,2.3,'#bde8e0')
 ink('M-22 -3H22 M-31 52Q0 66 31 52','#3a809b',4)
 star(0,44,10)
 if(!photo){
   c.translate(-86,39);c.rotate(-.79)
   for(const sign of [-1,1]){
     c.save();c.rotate(sign*(.13+.15*sin(t*3)))
     ink('M-22 0H0L60 -2Q49 5 0 5',inkBlue,2,'#dde8ff')
     oval(-27,0,13,10,'#88475a','#eead75')
     oval(-27,0,6,5,ivory)
     c.restore()
   }
   oval(0,0,5,5,gold,wood)
 }
}

function chime({c,ink,oval,star,sheen},t){
 c.translate(262,457);c.rotate(.18*sin(t*2.2))
 ink('M0 0V125',wood,3)
 ink('M-7 124L16 124L8 207L-14 193Z','#bf7d58',2,'#ffdda5')
 ink('M-36 83Q-33 17 0 21 Q33 17 36 83 Q0 94 -36 83Z','#a5604a',2,sheen)
 oval(0,82,35,7,'#9c5037',gold)
 oval(-14,44,6,12,'#fff7d4',null,.56)
 oval(0,87,6,9,'#efb063',wood)
 star(5,54,14)
 for(let n=0;n<3;n++)star(2,n*17+138,5)
 for(let k=0;k<4;k++)star(-36+31*k,-42+13*cos(t*3+k),7+3*sin(t*2+k))
}
function counting({c,oval,ink,star},t,photo){
 c.translate(201,443)
 const count=photo?3:1+Math.floor((t%3.6)/1.2)
 for(let i=0;i<count;i++){
   const y=-65*i+8*cos(t*3+i)
   c.save();c.translate(14*sin(t*2+i),y)
   oval(0,0,25,25,'#93d6ef63','#c2efff')
   oval(-8,-13,6,2.9,'#fff9df',null,-.43)
   ink('M-2 0Q12 -13 18 -7 Q8 0 18 7Q12 13 -2 0Z','#bd7354',1.6,'#fca66c')
   oval(-4,0,11,7,'#ffca6f','#b06750')
   oval(-9,-1,2,2,inkBlue)
   c.restore()
 }
 star(4,-65*count+14,9)
}
const artwork={ds_peeking:counting,mio_tea:cup,arch_sketch:sketchbook,tml_vase:branch,star_chime:chime}
