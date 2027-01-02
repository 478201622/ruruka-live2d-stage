import {fishPlate} from './fish-art.js'
import {pattern} from './records.js'
import {species,roll} from './catalog.js'
import {titleOf} from './sites.js'

export const traits=f=>[f.size,f.shiny?'异色闪烁':'',f.blessing?f.blessing+'祝福':''].filter(Boolean).join('　·　')
export function catchCard(f){
 const canvas=document.createElement('canvas')
 canvas.width=960;canvas.height=540
 const g=canvas.getContext('2d'),c=species[f.kind],sky=c.realm==='sky'
 const gold='#eed69a',pearl='#fff2cc',line='#a4c9d8',tau=2*Math.PI
 const ser='"Songti SC","Noto Serif CJK SC",SimSun,serif'
 const sans='"Microsoft YaHei","Noto Sans CJK SC",sans-serif'
 const pen=(x,y,r,tint=gold,weight=1,a=0,b=tau)=>{
   g.beginPath();g.arc(x,y,r,a,b);g.lineWidth=weight;g.strokeStyle=tint;g.stroke()
 }
 const trace=(d,color=gold,w=1)=>{g.strokeStyle=color;g.lineWidth=w;g.stroke(new Path2D(d))}
 const spark=(x,y,r,color)=>{
   g.save();g.translate(x,y);g.scale(r,r);g.fillStyle=color
   g.fill(new Path2D('M0 -1 Q.12 -.13 .86 0 Q.12 .13 0 1 Q-.12 .13 -.86 0 Q-.12 -.13 0 -1'));g.restore()
 }
 const text=(s,x,y,size,color=pearl,family=ser,bold=true,max=384)=>{
   g.fillStyle=color;g.font=(bold?'bold ':'')+size+'px '+family
   g.fillText(s,x,y,max)
 }
 const backs=g.createLinearGradient(0,0,960,540)
 backs.addColorStop(0,sky?'#203755':'#18485d')
 backs.addColorStop(.52,'#102239');backs.addColorStop(1,'#0b1328')
 g.fillStyle=backs;g.fillRect(0,0,960,540)
 const glow=g.createRadialGradient(255,267,5,255,267,300)
 glow.addColorStop(0,c.color+'64');glow.addColorStop(.65,sky?'#46779552':'#35928750');glow.addColorStop(1,'#23537100')
 g.fillStyle=glow;g.fillRect(0,0,960,540)
 for(let j=0;j<140;j++){
   const x=44+roll(f.seed,j+4)*872,y=44+roll(f.seed,j+195)*446
   if(x>451&&y>64&&y<443)continue
   spark(x,y,.72+roll(f.seed,j+369)**3*3.7,j%7?line+'93':gold)
 }
 for(let j=0;j<4;j++){
   const y=455+j*14
   for(let i=0;i<16;i++){
     const x=30+i*60+j%2*30
     if(x>906||x<54)continue
     for(let k=0;k<4;k++)pen(x,y,30-k*5,'#8fd7e330',1,Math.PI,tau)
   }
 }
 g.strokeStyle=gold;g.lineWidth=1.2;g.strokeRect(18,18,924,504)
 g.strokeStyle=gold+'82';g.strokeRect(25,25,910,490)
 for(const [x,y] of [[25,25],[935,25],[25,515],[935,515]]){
   g.save();g.translate(x,y);g.scale(x===25?1:-1,y===25?1:-1)
   trace('M0 61Q0 6 76 0 M0 76Q6 0 61 0 M7 33Q8 8 33 7')
   spark(16,16,10,gold);g.restore()
 }
 const cx=260,cy=262
 pen(cx,cy,169,gold+'83');pen(cx,cy,182,gold+'44')
 for(let i=0;i<96;i++){
   g.save();g.translate(cx,cy);g.rotate(i*tau/96)
   trace('M0 174V'+(i%4?178:183),i%4?line+'63':gold,1)
   if(!(i%12))spark(0,193,i%24?5:10,gold)
   g.restore()
 }
 trace('M82 325 Q257 -33 436 210 M107 165 Q287 492 454 239',gold+'88')
 g.fillStyle=pearl;g.fill(new Path2D('M244 119A29 29 0 1 0 285 151A32 32 0 0 1 244 119'))
 spark(268,134,12,pearl)
 for(const [x,y,r] of [[95,184,10],[141,230,5],[164,358,7],[363,360,12],[392,186,6]])spark(x,y,r,gold)
 g.save();g.translate(cx,cy+15);g.rotate(-.13);g.scale(4.09,4.09);g.translate(-45,-28)
 g.lineJoin='round';g.lineCap='round'
 fishPlate(f,({d,fill,stroke,width,alpha,x,y,s})=>{
   g.save();g.translate(x,y);g.scale(s,s);g.globalAlpha=alpha
   const p=new Path2D(d)
   if(fill){g.fillStyle=fill;g.fill(p)}
   if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke(p)}
   g.restore()
 })
 g.restore()
 trace('M481 102V422 M531 155H881 M531 318H881 M105 466H853',gold+'71')
 spark(481,262,9,gold)
 text('月 读 星 轨',529,107,23,gold)
 text('图鉴 '+String(c.no).padStart(2,'0')+'　·　'+(sky?'星海':'水岸'),729,106,17,line,sans,false)
 text(c.name,527,222,48,pearl)
 text(f.rank,534,279,26,gold,'Georgia,serif')
 text(traits(f),615,277,19,line,sans,false,267)
 text(f.cm+' cm',531,375,35,gold,'Georgia,serif')
 text(f.weight+' g',735,375,35,gold,'Georgia,serif')
 text(pattern(f)+'　·　'+(f.source?titleOf(f.source):'霞樱汀'),533,417,19,line,sans,false,353)
 g.textAlign='center'
 text('今 夜 鱼 获',480,496,17,gold)
 return canvas
}
export function downloadCard(f){
 const a=document.createElement('a')
 a.href=catchCard(f).toDataURL('image/png')
 a.download='月读星轨_'+f.name+'_'+f.cm+'cm_'+f.id+'.png'
 document.body.append(a);a.click();a.remove()
}
