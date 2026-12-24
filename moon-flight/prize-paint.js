// One mipmapped sheet for both glazed faces and the two sides of the paper.
// Paint in the mesh's drawing units so the border follows each pleat.
const {PI,sin,cos}=Math
export function prizePaint(){
 const sheet=document.createElement('canvas')
 sheet.width=sheet.height=1024
 const c=sheet.getContext('2d',{alpha:false})
 const shape=(colour,d,width=0)=>{
   const path=new Path2D(d)
   if(width){c.lineWidth=width;c.strokeStyle=colour;c.stroke(path)}
   else{c.fillStyle=colour;c.fill(path)}
 }
 const circle=(colour,x,y,r)=>{
   c.fillStyle=colour;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill()
 }
 const gradient=(a,b,...colours)=>{
   const g=c.createLinearGradient(0,a,0,b)
   colours.forEach((v,i)=>g.addColorStop(i/(colours.length-1),v))
   return g
 }
 c.lineCap='round';c.lineJoin='round'
 for(const blue of [false,true]){
   const red=blue?'#1365bac9':'#dc1737',dark=blue?'#152e76dd':'#a41238'
   const ink=blue?'#071339':'#381023',foil=blue?'#d4ffff':'#ffca60'
   c.save();c.translate(blue?768:256,278);c.scale(5.6,-5.6)
   c.fillStyle=blue?gradient(-23,37,'#3355ac','#77d5f7','#4263bc','#1d3383'):
     gradient(-31,36,'#f8c0b4','#fff8e8','#fffbf5','#ffdacc')
   c.fillRect(-45.8,-42,91.6,91.6)
   for(const sign of [-1,1]){
     c.save();c.scale(sign,1)
     // Inner ear, sweeping brow, black lacquer eye and two cheek strokes.
     shape(dark,'M10 23 Q18 46 34 51 L36 11 Q23 24 10 23')
     shape(red,'M15 27 Q21 37 29 42 L28 23 Z')
     shape(foil,'M14 25 Q24 35 29 44 Q23 31 14 25')
     shape(blue?'#95f8ff':red,'M6 10 Q13 15 12 22 Q21 15 6 10')
     shape(red,'M4 2 Q12 12 23 11 L30 17 Q27 8 23 7 Q12 6 4 2')
     shape(foil,'M5 1 Q15 4 27 8 Q19 -10 5 1')
     shape(ink,'M4 1 Q17 2 26 10 Q19 -7 4 1')
     shape(blue?'#55dfef':foil,'M14 1 L16 3 L15 -1 Z')
     shape(dark,'M12 -7 Q23 -6 33 2 Q31 -7 12 -7')
     shape(blue?'#c9fbff':red,'M11 -10 Q26 -10 31 -6 Q27 -14 11 -10')
     if(blue){
       shape('#b7faff99','M9 -13 Q16 -16 27 -12 M18 20 L24 29 L24 22',.72)
       shape('#abddff8c','M22 15 Q25 20 30 19 Q26 20 22 15')
     }
     circle(foil,22,-15,1.55)
     c.restore()
   }
   if(blue){
     circle('#f2feff',0,15,7.1);circle('#456cc1',2.9,17.3,6)
     shape(foil,'M2 13 L3 16 L6 17 L3 18 L2 21 L1 18 L-2 17 L1 16 Z')
     shape(ink,'M-6 -10 Q0 -7 6 -10 L0 -15 Z')
   }else{
     shape(red,'M0 25 Q1 19 6 16 Q1 14 0 8 Q-1 14 -6 16 Q-1 19 0 25')
     circle(foil,0,16,1.75)
     shape(ink,'M-5 -15 Q0 -13 5 -15 Q4 -18 0 -20 Q-4 -18 -5 -15')
     shape(ink,'M0 -19 L0 -22 Q-4 -25 -8 -21 M0 -22 Q4 -25 8 -21',1.2)
   }
   c.restore()
 }

 // Moon, distant headlands, ripples and a flowering branch in gold leaf.
 c.save();c.translate(512,1076);c.scale(3.85,-3.85)
 c.fillStyle=gradient(24,145,'#171335','#413066','#205787','#5dc9c8')
 c.fillRect(-133,13,266,134)
 const gold='#ffdc88',shell='#fff3cb'
 for(let i=0;i<84;i++)circle(shell,116*sin(12.83*i),40+93*(.5+.5*cos(i*2.13)),i%8?.27:.64)
 circle('#e39562',33,107,19.7);circle(shell,33,107,18.8)
 shape('#5879a0','M-120 55 L-81 83 L-63 77 L-32 93 L-17 88 L5 100 L17 92 L47 89 L53 92 L107 66 L98 41 L-123 41 Z')
 shape('#243668','M-130 54 L-57 72 L-26 91 L-10 79 L11 88 L34 80 L63 94 L96 79 L127 48 Z')
 shape('#edbdd9','M-44 80 L-26 91 L-12 80 L-26 87 L-25 83 L-30 86 Z')
 shape('#34648e','M-128 57 L-56 76 L5 68 L41 77 L77 69 L123 55 L114 49 L-118 35 Z')
 for(let i=0;i<48;i++){
   const x=104*sin(i*8.3),y=39+38*(cos(i*3.9)+1)*.5
   c.fillStyle=i%3?'#66c2cf':gold;c.fillRect(x,y,8+7*cos(i*1.7),.58)
 }
 shape(gold,'M-12 108 H19 M3 111 H12 M39 95 H78 M52 99 H66 M26 75 H42 M32 72 H37',1)
 shape('#260e34','M-120 61 Q-80 84 -59 100 Q-44 108 -16 111 Q-44 111 -52 106 Q-38 126 -31 129 Q-50 119 -63 102 Q-83 85 -121 81')
 shape(gold,'M-101 75 Q-85 79 -57 102 Q-35 112 -15 111 M-64 96 Q-40 92 -30 99 M-58 104 L-46 119',.92)
 const flower=(x,y,r,tilt)=>{
   c.save();c.translate(x,y);c.scale(r,r);c.rotate(tilt)
   for(let i=0;i<5;i++){
     c.rotate(2*PI/5)
     shape(i%2?'#ffd2d4':'#ff929e','M0 0 Q-.7 .64 -.2 1 L0 .82 L.19 1 Q.69 .61 0 0')
   }
   circle('#ae214a',0,0,.29);circle(gold,0,0,.17);c.restore()
 }
 for(const [x,y,r] of [[-76,84,10],[-59,101,9],[-48,96,6],[-35,111,10],[-20,110,5],[-56,115,5],[-15,92,4],
   [10,118,3],[54,83,5],[74,74,9],[89,78,6],[83,61,5]])flower(x,y,r,x*.2)
 for(const [r,w,col] of [[128,8,'#391439'],[129,2,gold],[124,.8,gold],[59,6,'#351636'],[63,1.6,gold],[68,.9,gold]]){
   c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.arc(0,14,r,0,PI);c.stroke()
 }
 c.restore()
 return sheet
}
