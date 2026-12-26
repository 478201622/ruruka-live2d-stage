// Cubism owns the face, clothing and hair. The gesture is evaluated on the
// resident's own upper and lower sleeves while the feet stay on the walk rig.
import {smooth} from '../sim.js'
const {sin,cos,PI}=Math
const still=()=>({x:0,y:0,lift:0,roll:0,gather:0,arm:0,forward:0,depth:0})
const rest=()=>({legs:[still(),still()],energy:0,weight:0,head:0,chest:0,facing:0,rise:0,turn:0})

export function companionPose(i,face,walk,duet,reaction,speaking){
 if(!duet&&(!reaction||speaking||reaction.time>5.2))return
 const t=duet?1.18:reaction.time
 const a=duet?1:smooth(t/.54)*smooth((5.2-t)/.87)*(1-smooth(((walk?.energy||0)-.11)/.78))
 if(a<=0)return
 const pulse=duet?1:.74+.26*sin(5.2*t)
 const cheer=a*pulse,pose=walk||rest(),id=i.model
 const arm=(k,x,y)=>{
   pose.duet??=[]
   pose.duet[k]=[x*cheer,y*cheer]
 }
 face.smile=Math.max(face.smile,.85*a)
 face.blush=Math.max(face.blush,.43*a)
 face.mouth=duet?.125:.24*cheer
 face.gaze=face.gaze*(1-a)
 face.brow+=.22*cheer
 if(duet)face.left=face.right=1
 if(duet?.keepsakeB){
   face.smile=1;face.blush=.59;face.mouth=.19
   switch(id){
   case 'hiakari-inori':face.z=-7;face.left=0;pose.legs[1].arm=1.14;break
   case 'kirishima-mio':face.z=8;face.right=0;arm(0,1.1,2.06);break
   case 'arch':face.z=-8;face.bodyZ=-2.6;arm(1,-.56,-1.54);break
   case 'ds':face.z=-9;face.right=0;arm(0,.82,1.21);break
   case 'star_lan':face.z=-6;face.left=0;arm(1,-1.25,-2.43);break
   case 'tml':face.z=9;face.bodyX=-5;arm(0,.53,1.83);break
   }
   return {walk:pose}
 }
 if(duet&&!duet.special){
   face.z=5;face.bodyZ=1.5
   return {walk:pose}
 }
 switch(id){
 case 'hiakari-inori':
   pose.legs[0].arm=1.28*cheer
   pose.legs[1].arm=.45*cheer
   face.z+=6*a;face.bodyZ+=1.4*a
   break
 case 'kirishima-mio':
   arm(1,-1.57,-4.01)
   face.z-=4*a;face.y+=6*a
   break
 case 'arch':
   face.left*=1-a
   face.x-=7*a;face.y-=7*a;face.z+=18*a
   face.bodyZ+=6*a;face.bodyY+=4*cheer;face.mouth=.32*cheer
   break
 case 'ds':
   face.z+=10*a;face.y-=5*a;face.bodyZ+=3*a
   arm(1,.51,1.02)
   break
 case 'star_lan':
   face.z+=6*a;face.bodyX+=9*a;face.bodyZ+=4*a
   face.mouth=.43*cheer
   arm(0,1.42,2.28);arm(1,-1.34,-2.25)
   break
 case 'tml':
   face.x-=14*a;face.bodyX+=9*a;face.z-=7*a
   arm(1,-.48,-1.96)
   break
 }
 return {walk:pose,art:{id,t,a}}
}

// The paper keepsakes share the resident texture. Their highlights use the
// same colour pass as the figure, with no added WebGL context or point lights.
export function companionArt(m,{id,t,a,draw}){
 const src=m.actor.canvas
 if(!m.souvenir){
   const sheet=m.souvenir=document.createElement('canvas')
   sheet.width=src.width;sheet.height=src.height
 }
 const canvas=m.souvenir,c=canvas.getContext('2d')
 c.clearRect(0,0,canvas.width,canvas.height)
 c.drawImage(src,0,0)
 const [l,top,r,b]=m.rest,k=(b-top)*canvas.height/1000
 c.save()
 c.translate((l+r)*canvas.width/2,top*canvas.height)
 c.scale(k,k)
 c.globalAlpha=a;c.lineJoin=c.lineCap='round'
 const ink=(d,col,w=2,fill='')=>{
   const path=new Path2D(d)
   if(fill){c.fillStyle=fill;c.fill(path)}
   if(col){c.strokeStyle=col;c.lineWidth=w;c.stroke(path)}
 }
 const oval=(x,y,rx,ry,fill,edge,tilt=0)=>{
   c.beginPath();c.ellipse(x,y,rx,ry,tilt,0,PI*2)
   c.fillStyle=fill;c.fill()
   if(edge){c.strokeStyle=edge;c.lineWidth=2;c.stroke()}
 }
 const star=(x,y,size)=>{
   c.save();c.translate(x,y);c.scale(size/12,size/12)
   ink('M0 -16 Q2 -2 12 0 Q2 2 0 16 Q-2 2 -12 0 Q-2 -2 0 -16Z','#e99841',1.3,'#fff7a6')
   c.restore()
 }
 const sheen=c.createLinearGradient(-42,0,42,0)
 sheen.addColorStop(0,'#fa8963');sheen.addColorStop(.5,'#fffddc');sheen.addColorStop(1,'#ffbb68')
 if(draw)draw({c,ink,oval,star,sheen})
 else if(id==='hiakari-inori'){
   c.translate(148+102*a,499-61*a)
   c.rotate(.11*sin(t*3))
   ink('M-22 53 Q-26 -5 0 0 Q26 -5 22 53 M0 153 V205','#76344a',4)
   ink('M-8 175 L-14 206 L11 206 L7 175Z','#ae5046',2,'#ff8158')
   oval(0,170,8,8,'#ffdf60','#b24938')
   oval(0,102,47,59,sheen,'#c16d47')
   for(const y of [62,76,92,108,124,139]){
     const span=46*Math.sqrt(1-((y-102)/59)**2)
     c.beginPath();c.moveTo(-span,y);c.quadraticCurveTo(0,y+8,span,y)
     c.strokeStyle='#ce6c4059';c.lineWidth=2;c.stroke()
   }
   for(const y of [51,153]){
     c.fillStyle='#772d45';c.fillRect(-28,y-6,56,12)
     c.fillStyle='#ffdf6f';c.fillRect(-26,y-1,52,3)
   }
   star(0,102,16)
 }else if(id==='ds'){
   c.translate(-10,481+4*sin(t*3));c.rotate(-.09)
   ink('M-58 0 Q-100 -12 -111 -49 Q-81 -51 -62 -29 Q-45 -60 -30 -55 Q-28 -26 -41 0Z','#3b5f9d',3,'#749bdf')
   ink('M-77 -10 Q-50 -7 -24 -36 C9 -80 91 -61 91 -7 C86 50 5 59 -52 21Z','#405781',4,'#75bde3')
   ink('M-43 18 Q24 18 88 1 C76 46 3 57 -43 18Z','',0,'#fff0c3')
   oval(49,-11,5,7,'#334471');oval(51,-14,1.8,2,'#fffbdd')
   oval(41,1,8,4,'#f491a1');oval(-10,16,22,8,'#79a5d6','#4b78ad',.45)
   star(16,-35,10)
 }else if(id==='tml'){
   for(let j=0;j<8;j++){
     c.save()
     c.translate(-294+sin(j*2.1+t)*53,162+(j*127+t*55)%286)
     c.rotate(t*.76+j*2.7)
     ink('M0 12 Q-17 1 -7 -11 L0 -8 L5 -13 Q19 -3 0 12','#c46a88',1.4,j%2?'#ffd5d8':'#fff4ef')
     c.restore()
   }
 }else if(id==='kirishima-mio'){
   c.translate(165,229+4*sin(t*3))
   ink('M0 15 C-45 -11 -17 -30 0 -14 C16 -31 44 -10 0 15Z','#ac577a',2,'#ffb2c5')
 }else if(id==='arch'){
   star(-142,208,17);star(-118,165,8);star(120,127,12)
 }else if(id==='star_lan'){
   for(let j=0;j<7;j++){
     const u=j*.86+t*.82
     star(cos(u)*353,250+sin(u)*126,9+3*cos(4*u))
   }
 }
 c.restore()
 return canvas
}
