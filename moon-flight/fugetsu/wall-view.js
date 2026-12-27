import {shader} from '../pilot.js'
import {bySeason} from '../atmosphere/seasons.js'
import {board as b,stillInfo} from './photo-wall.js'
import {lightsOn,roster,symbols} from '../social/souvenirs.js'

const vert=`
uniform mat4 vp;
uniform vec3 anchor;
uniform vec2 size;
out vec2 uv;
void main(){
 vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);
 uv=vec2(q.x,1.-q.y);
 gl_Position=vp*vec4(anchor+vec3(0.,(.5-q.x)*size.x,(q.y-.5)*size.y),1.);
}`
const frag=`
in vec2 uv;
uniform sampler2D paper;
layout(location=0) out vec4 color;
layout(location=1) out vec4 material;
void main(){
 vec3 rgb=texture(paper,uv).rgb;
 color=vec4(pow(rgb,vec3(2.2))*(.96-.135*uv.y),1.);
 material=vec4(0.,1.,0.,1.);
}`
const tau=Math.PI*2
function printFrames(paper,photos,season,lit){
 const c=paper.getContext('2d',{alpha:false}),W=paper.width,H=paper.height
 const fill=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)}
 const edge=(x,y,w,h,color,width=2)=>{
   c.strokeStyle=color;c.lineWidth=width;c.strokeRect(x,y,w,h)
 }
 const text=(txt,x,y,sz,color='#f3d49c')=>{
   c.fillStyle=color;c.font=sz+'px "Ma Shan Zheng","KaiTi","Yu Mincho",serif'
   c.textAlign='center';c.fillText(txt,x,y)
 }
 const star=(x,y,scale,color='#f3ce89')=>{
   c.fillStyle=color;c.beginPath()
   for(let i=0;i<8;++i){
     const a=tau*i/8,r=scale*(i%2?.31:1)
     c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)
   }
   c.closePath();c.fill()
 }
 const grad=c.createLinearGradient(0,0,W,H)
 grad.addColorStop(0,'#4a303e');grad.addColorStop(.52,'#21304a');grad.addColorStop(1,'#221a33')
 fill(0,0,W,H,grad)
 c.lineWidth=2;c.strokeStyle='#ecc88e1d'
 for(let j=0;j<12;j++)for(let i=-1;i<12;i++){
   const x=(i+.5*(j%2))*154,y=64+j*86
   for(let r=16;r<=74;r+=14){c.beginPath();c.arc(x,y,r,Math.PI,tau);c.stroke()}
 }
 for(const pad of [9,23])edge(pad,pad,W-2*pad,H-2*pad,'#f1bf71',pad===9?5:1.8)
 for(const side of [-1,1]){
   const x=side<0?46:W-46,d=side<0?1:-1
   for(const y of [45,H-45]){
     star(x,y,22)
     fill(x+d*23,y-1,d*120,2,'#e5b673')
   }
   fill(W/2+side*317,57,side*255,2,'#e6bd7f')
   star(W/2+side*302,57,9)
 }
 text('風 月 間    ✧    '+bySeason[season].name+'    ✧    留 影',W/2,69,35)
 c.imageSmoothingQuality='high'
 const numerals=['Ⅰ','Ⅱ','Ⅲ','Ⅳ','Ⅴ','Ⅵ']
 for(let i=0;i<6;i++){
   const entry=photos[i],x=65+(i%3)*479,y=98+Math.floor(i/3)*385,w=448,h=348
   fill(x+8,y+12,w,h,'#0e0b1c99')
   fill(x,y,w,h,'#e6c48d')
   fill(x+4,y+4,w-8,h-8,'#fbead0')
   edge(x+9,y+9,w-18,h-18,'#ac7c45',2)
   const a=x+18,m=y+18,aw=w-36,ah=h-77
   fill(a,m,aw,ah,entry?'#553e45':'#ead3b0')
   if(entry){
     const {img,info}=entry
     const s=Math.min(aw/img.width,ah/img.height),rw=img.width*s,rh=img.height*s
     c.drawImage(img,a+(aw-rw)*.5,m+(ah-rh)*.5,rw,rh)
     text(info.where||'月读漫步',x+w/2,y+h-23,27,'#4d2b32')
   }else{
     const cx=x+w/2,cy=m+ah*.5
     c.save();c.translate(cx,cy)
     c.strokeStyle='#a46b45';c.lineWidth=2.2
     for(let n=0;n<2;n++){
       c.beginPath();c.arc(0,0,91+n*6,0,tau);c.stroke()
     }
     for(let n=0;n<12;n++){
       star(0,-94,n%3===0?15:6,'#a46946')
       c.rotate(tau/12)
     }
     c.rotate(-.24)
     const count=4+i
     for(let j=0;j<count;j++){
       c.beginPath();c.moveTo(0,0);c.bezierCurveTo(-37,-26,-15,-58,0,-74)
       c.bezierCurveTo(15,-58,37,-26,0,0);c.stroke()
       c.rotate(tau/count)
     }
     star(0,0,25,'#9e6241')
     c.restore()
     text(numerals[i],cx,y+h-23,26,'#613a38')
   }
   edge(a,m,aw,ah,'#ae7b4b',2)
   for(const sign of [-1,1])star(x+w*.5+sign*173,y+h-33,8,'#9c5835')
 }
 text('同 行',131,H-39,26)
 text('留 念',W-131,H-39,26)
 for(const [i,id] of roster.entries()){
   const x=W*.5+54*(i-10),y=862
   const earned=lit&(1<<i)
   c.save()
   c.beginPath();c.arc(x,y,21,0,tau)
   c.lineWidth=2;c.strokeStyle=earned?'#fff3bd':'#957465'
   c.fillStyle=earned?'#ffe492':'#1e273e'
   if(earned){c.shadowColor='#f5a254';c.shadowBlur=14}
   c.fill();c.stroke();c.shadowBlur=0
   if(earned){
     c.translate(x-20,y-20);c.strokeStyle='#70311c';c.lineWidth=2.6;c.lineJoin='round'
     c.stroke(new Path2D(symbols[id]))
   }else star(x,y,8,'#997f75')
   c.restore()
 }
}
export function photoDisplay(g,world){
 const blank=()=>Array(6).fill(null)
 let album,program,tex,paper,sig,serial=0,dirty=true,ready=false,frames=blank(),entries=blank()
 const release=items=>items.forEach(it=>it?.img.close())
 async function update(force=false){
   const w=world.data,open=w.tea.branch==='delivered'
   if(!album)return
   const flags=w.wallPhotos.join('/')
   if(!force&&sig===flags)return
   sig=flags
   const version=++serial
   entries=blank();release(frames);frames=blank();dirty=true
   ready=!open||!w.wallPhotos.some(Boolean)
   if(ready)return
   const result=await Promise.all(w.wallPhotos.map(async id=>{
     if(!id)return null
     try{
       const e=await album.get(id),info=stillInfo(e)
       if(info)return {info,img:await createImageBitmap(e.thumb)}
     }catch{}
     return null
   }))
   if(version!==serial){release(result);return}
   frames=result;entries=frames.map(it=>it?.info||null);ready=true
   dirty=true
 }
 let season,lit,log,prints=null
 function draw(s){
   const w=world.data
   if(w.tea.branch!=='delivered'||s.eye[0]>=b.x||Math.hypot(s.eye[0]-b.x,s.eye[1]-b.y,s.eye[2]-b.z)>23)return
   if(!program){
     program=shader(g,vert,frag)
     paper=document.createElement('canvas')
     paper.width=1536;paper.height=916
     tex=g.createTexture()
   }
   const {p,u}=program
   g.useProgram(p);g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,tex)
   if(dirty||season!==w.purse.season||log!==w.ramble){
     log=w.ramble
     const flags=lightsOn(w)
     if(season!==w.purse.season||lit!==flags){dirty=true;lit=flags;season=w.purse.season}
   }
   if(dirty){
     printFrames(paper,prints||frames,season,lit)
     g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,paper)
     for(const dir of [g.TEXTURE_WRAP_S,g.TEXTURE_WRAP_T])g.texParameteri(g.TEXTURE_2D,dir,g.CLAMP_TO_EDGE)
     g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR)
     g.generateMipmap(g.TEXTURE_2D)
     dirty=false
   }
   g.uniformMatrix4fv(u.vp,false,s.VP)
   g.uniform3f(u.anchor,b.x,b.y,b.z);g.uniform2f(u.size,b.w,b.h)
   g.uniform1i(u.paper,0)
   g.disable(g.BLEND);g.disable(g.CULL_FACE);g.depthMask(true);g.enable(g.DEPTH_TEST)
   g.drawArrays(g.TRIANGLE_STRIP,0,4)
   g.bindTexture(g.TEXTURE_2D,null)
 }
 return {displayPrints(items){
   // Borrowed, same-context rehearsal canvases. No writes to the album.
   if(album)return
   prints=items;dirty=true
 },mount(source){
   album=source
   const refresh=()=>{if(world.data.wallPhotos.some(Boolean))update(true)}
   window.addEventListener('focus',refresh)
   window.addEventListener('moon:photo-removed',e=>{
     if(world.data.wallPhotos.includes(e.detail))update(true)
   })
   return update()
 },get ready(){return ready},get entries(){return entries},draw,update}
}
