// A small two-plane stage over the game's own night exposure. The release
// doesn't load the 3D world or change weather, currency or album contents.
const {PI,sin,cos,exp}=Math,turn=PI*2
const frac=n=>n-Math.floor(n)
const seed=i=>frac(sin(i*173.2+13)*43758.541)
function tile(size,draw){
 const canvas=document.createElement('canvas')
 canvas.width=canvas.height=size
 const a=canvas.getContext('2d')
 a.translate(size/2,size/2)
 a.scale(size/2,size/2)
 draw(a)
 return canvas
}
function lamp(a){
 const aura=a.createRadialGradient(0,0,.06,0,0,1)
 aura.addColorStop(0,'#fffdd9');aura.addColorStop(.21,'#ffb04099')
 aura.addColorStop(.45,'#ff704425');aura.addColorStop(1,'#f2482000')
 a.fillStyle=aura;a.fillRect(-1,-1,2,2)
 const paper=a.createLinearGradient(0,-.33,0,.29)
 ;['#f16c37','#ffa23d','#ffdf77','#fffcd2','#ffcf6f'].forEach((color,i)=>paper.addColorStop(i/4,color))
 a.fillStyle=paper
 a.beginPath();a.moveTo(-.17,.24);a.lineTo(-.25,-.21)
 a.quadraticCurveTo(-.23,-.37,0,-.39);a.quadraticCurveTo(.23,-.37,.25,-.21)
 a.lineTo(.17,.24);a.quadraticCurveTo(0,.29,-.17,.24);a.fill()
 a.strokeStyle='#fffaca99';a.lineWidth=.012
 a.beginPath();a.moveTo(-.09,-.35);a.lineTo(-.07,.24)
 a.moveTo(.105,-.35);a.lineTo(.076,.24);a.stroke()
 a.fillStyle='#cd582e';a.beginPath();a.ellipse(0,.24,.17,.036,0,0,turn);a.fill()
 a.fillStyle='#ffffda';a.beginPath();a.ellipse(0,.22,.085,.052,0,0,turn);a.fill()
}
function sparkle(a){
 const light=a.createRadialGradient(0,0,0,0,0,1)
 light.addColorStop(0,'#fff5c7');light.addColorStop(.16,'#ffc46dc0')
 light.addColorStop(.52,'#fc854131');light.addColorStop(1,'#f4663000')
 a.fillStyle=light;a.fillRect(-1,-1,2,2)
 a.fillStyle='#fff9dd';a.beginPath()
 a.moveTo(0,-.98);a.quadraticCurveTo(.03,-.04,.65,0)
 a.quadraticCurveTo(.03,.04,0,.98);a.quadraticCurveTo(-.03,.04,-.65,0)
 a.quadraticCurveTo(-.03,-.04,0,-.98);a.fill()
}
function petal(a){
 const pink=a.createLinearGradient(-.6,-.6,.5,.6)
 pink.addColorStop(0,'#fff5e0');pink.addColorStop(.45,'#ffcad4');pink.addColorStop(1,'#f5819c')
 a.fillStyle=pink
 a.beginPath();a.moveTo(-.77,.26);a.bezierCurveTo(-.27,-.69,.41,-.56,.78,-.36)
 a.lineTo(.58,-.2);a.lineTo(.84,-.14);a.bezierCurveTo(.38,.63,-.43,.44,-.77,.26);a.fill()
}
// Paper ornaments and the northern lights use cached sprites, never a new
// renderer. Their opacity is controlled separately from the menus.
function ornament(a,id){
 a.lineWidth=.04;a.strokeStyle='#ffe8b0'
 if(id==='goldfish'){
   const silk=a.createLinearGradient(-.8,-.6,.65,.3)
   silk.addColorStop(0,'#ffdf88');silk.addColorStop(.64,'#ff815a');silk.addColorStop(1,'#ffc57c')
   a.fillStyle=silk
   a.beginPath();a.moveTo(-.2,0)
   a.bezierCurveTo(-.49,-.52,-.82,-.28,-.9,-.6);a.quadraticCurveTo(-.94,-.18,-.66,0)
   a.quadraticCurveTo(-.92,.2,-.86,.55);a.bezierCurveTo(-.7,.22,-.52,.43,-.2,0);a.fill();a.stroke()
   a.beginPath();a.ellipse(.22,0,.54,.33,-.19,0,turn);a.fill();a.stroke()
   a.fillStyle='#461c2e';a.beginPath();a.arc(.54,-.15,.074,0,turn);a.fill()
 }else if(id==='tanabata'){
   a.beginPath();a.moveTo(0,-1);a.lineTo(0,-.43);a.stroke()
   a.fillStyle='#68a7e9';a.fillRect(-.25,-.53,.5,1.35);a.strokeRect(-.25,-.53,.5,1.35)
   a.fillStyle='#fff0be';a.fillRect(-.054,-.24,.108,.53)
 }else{
   a.fillStyle='#ff984a'
   a.beginPath();a.moveTo(0,.46)
   for(const [x,y] of [[-.75,.55],[-.51,.23],[-.95,-.16],[-.46,-.15],[-.54,-.69],[-.16,-.37],[0,-.99],[.16,-.37],[.54,-.69],[.46,-.15],[.95,-.16],[.51,.23],[.75,.55]])a.lineTo(x,y)
   a.closePath();a.fill();a.stroke()
   a.beginPath();a.moveTo(0,-.3);a.lineTo(0,.92);a.stroke()
 }
}
function northernLight(a){
 const glow=a.createLinearGradient(0,-1,0,1)
 glow.addColorStop(0,'#5129a900');glow.addColorStop(.56,'#9163ff46')
 glow.addColorStop(.86,'#6ffff6bb');glow.addColorStop(.92,'#99efdf63');glow.addColorStop(1,'#67ffed00')
 a.fillStyle=glow;a.fillRect(-1,-1,2,2)
}
function plankton(a){
 const glow=a.createRadialGradient(0,0,0,0,0,1)
 glow.addColorStop(0,'#e9ffff');glow.addColorStop(.12,'#6dffff')
 glow.addColorStop(.32,'#00d2fd92');glow.addColorStop(1,'#1479fd00')
 a.fillStyle=glow;a.fillRect(-1,-1,2,2)
}
const shells=['#ffdd99','#ffc8bd','#bbe8ff']
export function starlight(far,near){
 const sky=far.getContext('2d'),wind=near.getContext('2d')
 const paper=tile(144,lamp),star=tile(66,sparkle),sakura=tile(64,petal)
 const veil=tile(256,northernLight),gleam=tile(72,plankton)
 const favors={sakura}
 for(const id of ['autumn','tanabata','goldfish'])favors[id]=tile(72,a=>ornament(a,id))
 const bursts=[]
 let w,h,u,weather='clear',season='sakura',next=8.4,round=0
 function resize(){
   w=innerWidth;h=innerHeight;u=Math.min(w/1440,h/810)
   const ratio=Math.min(devicePixelRatio||1,1920/w,1152/h)
   for(const a of [sky,wind]){
     a.canvas.width=Math.ceil(w*ratio);a.canvas.height=Math.ceil(h*ratio)
     a.setTransform(ratio,0,0,ratio,0,0)
   }
 }
 function burst(x,y,t){
   if(bursts.length>=4)bursts.shift()
   bursts.push({x:x/w,y:Math.max(.08,Math.min(.55,y/h)),start:t,index:++round})
 }
 function fireworks(t){
   if(t>=next){
     burst(w*(round%2?.905:.435),h*(.19+.08*seed(round)),t)
     next=t+10+seed(round)*7
   }
   while(bursts.length&&t-bursts[0].start>2.3)bursts.shift()
   sky.save()
   sky.globalCompositeOperation='lighter'
   for(const b of bursts){
     const time=t-b.start,x=w*b.x,y=h*b.y
     const radius=u*(114+44*seed(b.index))
     const age=Math.max(0,time-.28)
     if(time<.28){
       const yy=y+(h*.69-y)*(1-time/.28)**2
       sky.drawImage(star,x-u*14,yy-u*14,u*28,u*28)
       continue
     }
     // Each trailing sample lies on the same curve as the leading ember.
     // Share the time terms across all sparks and let the tips fall under gravity.
     const chord=[0,.055,.13,.225,.34].map(seconds=>{
       const a=Math.max(0,age-seconds)
       return {r:radius*(1-exp(-3.1*a)),fall:46*u*a*a}
     })
     const color=shells[b.index%3]
     const bloom=74*u*(1+age*2)
     if(age<.45){
       sky.globalAlpha=.68*(1-age/.45)**2
       sky.drawImage(star,x-bloom,y-bloom,2*bloom,2*bloom)
     }
     sky.lineCap='round'
     for(let i=0;i<96;i++){
       const k=i+b.index*103
       const phase=i*2.39996+seed(k)*.054
       const speed=i<65?.76+.28*seed(k+1):.21+.43*seed(k+1)
       const dx=cos(phase)*speed,dy=sin(phase)*speed
       const glow=Math.max(0,1-(age/(.94+seed(k)*1.03))**1.55)
       if(!glow)continue
       sky.strokeStyle=i<65?color:'#ffda8a'
       const px=x+dx*chord[0].r,py=y+dy*chord[0].r+chord[0].fall
       let tx=px,ty=py
       for(let j=1;j<chord.length;j++){
         const sample=chord[j]
         const bx=x+dx*sample.r,by=y+dy*sample.r+sample.fall
         sky.globalAlpha=glow*(.96-.216*j)
         sky.lineWidth=Math.max(.5,u*(1.9-.32*j))
         sky.beginPath();sky.moveTo(tx,ty);sky.lineTo(bx,by);sky.stroke()
         tx=bx;ty=by
         if(!sample.r)break
       }
       const size=u*(i%9?2.3+3.2*seed(k):7.6)
       sky.globalAlpha=glow*(.78+.22*sin(24*age+k))
       sky.drawImage(star,px-size,py-size,2*size,2*size)
     }
     if(b.x>.32&&b.x<.71){
       for(let i=0;i<21;i++){
         const wave=u*(2+i*1.15)
         sky.globalAlpha=.35*exp(-2*age)*(.7+.3*cos(t*8+i*1.6))
         sky.fillStyle=color
         sky.fillRect(x+wave*(6*seed(i)-3),h*(.724+i*.0059),wave,1.15*u)
       }
     }
   }
   sky.restore()
 }
 function draw(t){
   sky.clearRect(0,0,w,h);wind.clearRect(0,0,w,h)
   if(weather==='aurora'){
     sky.save();sky.globalCompositeOperation='screen'
     for(let i=0;i<w;i+=4){
       const x=i/w*7
       const y=(.27+.064*cos(x*2.1+t*.32)+.095*sin(x*1.3-t*.42))*h
       sky.globalAlpha=.64+.16*cos(x*4+t)+.11*sin(x*22-.3*t)
       sky.drawImage(veil,i,y-.43*h,4.12,.48*h)
       sky.globalAlpha=.26+.11*sin(x*5-.64*t)
       sky.drawImage(veil,i,.12*h+.074*h*sin(x*1.8+t*.26)-.39*h,4.12,.54*h)
     }
     sky.restore()
   }
   sky.save()
   sky.globalCompositeOperation='lighter'
   for(let i=0;i<124;i++){
     const x=seed(i)*w,y=seed(140+i)*h*.53
     const light=(1+sin(t*(1+seed(i+2)*1.3)+i*37))/2
     const size=u*(i%11?2:5)*(1+light)
     sky.globalAlpha=light*.85
     sky.drawImage(star,x-size,y-size,size*2,size*2)
   }
   // Horizontal glints travel along the water. The brightest follow
   // the moon and the lamp rows in the camera plate.
   const blue=weather==='tears'
   if(blue)for(let i=0;i<168;i++){
     const phase=frac(seed(i+354)+t*(.062+.078*seed(i+43)))
     const x=w*frac(seed(i+91)+.029*sin(t*.42+i)),y=h*(.78+.115*seed(i)-.43*phase**2)
     const size=u*(2.1+10*(1-phase)*seed(i+127))
     sky.globalAlpha=.88*sin(phase*PI)
     sky.drawImage(gleam,x-size,y-size,size*2,size*2)
   }
   for(let i=0;i<86;i++){
     const x=w*(.07+.527*seed(i+1)+.004*sin(i+t*.7)),y=h*(.726+.22*seed(i+88))
     sky.globalAlpha=(.5+.5*sin(t*2.4+i*78))*(blue?.65:.42)
     sky.fillStyle=blue?'#4de8ff':i%3?'#ffcf91':'#94e7ff'
     sky.fillRect(x,y,u*(2+12*seed(i+789)),Math.max(.7,u))
   }
   sky.restore()
   fireworks(t)
   const count=weather==='lantern_rain'?71:16
   for(let i=0;i<count;i++){
     const depth=seed(i+117)**2
     const phase=frac(seed(i+472)+t*(.014+.024*depth))
     const x=w*seed(i+299)+u*(18+34*depth)*sin(.42*t+i)
     const y=(.699-phase*.86)*h
     const r=(7+(count>20?40:32)*depth)*u
     sky.save();sky.translate(x,y);sky.rotate(.14*sin(t*.76+i*6.79))
     sky.globalAlpha=Math.min(.99,phase*5)*(.62+.35*depth)
     sky.drawImage(paper,-r,-r,2*r,2*r);sky.restore()
   }
   if(weather==='fox_rain'){
     wind.strokeStyle='#ecf5ff72';wind.lineWidth=Math.max(.75,.88*u)
     wind.beginPath()
     for(let i=0;i<184;i++){
       const v=frac(seed(i)+t*(.54+.29*seed(i+101)))
       const x=frac(seed(i+105)-v*.095)*w,y=v*h
       wind.moveTo(x,y);wind.lineTo(x-2*u,y+12*u)
     }
     wind.stroke()
   }
   const flowers=season==='sakura',fish=season==='goldfish'
   for(let i=0;i<62;i++){
     const z=seed(i+340),breeze=sin(.77*t+i*.96)
     const x=w*frac(seed(i+500)+t*(.009+.017*z))+(breeze*60-23)*u
     const y=h*frac(seed(i+61)+t*(.039+.042*z))+.03*h*breeze
     const size=u*(3+13*z*z)
     const face=x>w*.635&&x<w*.84&&y>h*.15&&y<h*.56
     wind.save();wind.translate(x,y)
     wind.globalAlpha=(face?.11:.45+.32*z)*(.72+.26*sin(t+i))
     if(flowers?i%2:i%5===1){
       const r=flowers?size:Math.max(9*u,size*1.55)
       if(fish)wind.rotate(.2*breeze-.22)
       else if(season==='tanabata')wind.rotate(.5*breeze-.3)
       else{wind.rotate(i+.68*t+.8*breeze);wind.scale(1,cos(1.34*t+i))}
       wind.drawImage(favors[season]||sakura,-r,-r,r*2,r*2)
     }else wind.drawImage(star,-size,-size,size*2,size*2)
     wind.restore()
   }
 }
 return {resize,draw,burst,evening(s,id){weather=s;season=id}}
}
