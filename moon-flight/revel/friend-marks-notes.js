// A single atlas, created only on the first visit facing a letter. There
// is no DOM label over the world: the paper writes depth in the same HDR
// pass as the nibs, envelopes, passers-by and the small writing stand.
import {shader} from '../pilot.js'
import {add,dist,rad} from '../sim.js'
import {inView,star} from './stagecraft.js'
import {brass,gold,paper,shop,timber,wine} from './market-craft.js'
import {box} from './pavilions.js'

const {sin,cos,PI}=Math, W=512,H=320
const atlas=new WeakMap()
const senders=['TML','Arch-chan','大肥鱼','绯灯祈','雾岛澪','Star Lan']
const colors=['#994455','#b6402d','#17627c','#ac461d','#33569b','#5e4c94']
const tint=['#ffe5d5','#ffefcd','#c9f2ed','#ffe9ba','#d8ebf8','#ebdef8']

// Six pictograms printed on the stationery and a small vermilion seal.
// The table uses the same fox paper and same message as the fourth slot.
function seal(c,i,ink){
 const f=(p,fill=ink)=>{
   c.fillStyle=fill
   c.fill(new Path2D(p))
 }
 const line=(p,color=ink,w=3)=>{
   c.lineWidth=w;c.strokeStyle=color;c.stroke(new Path2D(p))
 }
 const dot=(x,y,r,fill=ink)=>{
   c.fillStyle=fill;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill()
 }
 const white='#fff8dd',bronze='#d19238'
 c.save()
 c.lineJoin='round'
 if(i===0){
   for(let j=0;j<10;j++){
     f('M0 0Q-13 -29 0 -34Q13 -29 0 0',j%2?ink:'#cb6a70')
     c.rotate(PI/5)
   }
   dot(0,0,13,white);dot(0,0,9,bronze)
 }else if(i===1){
   f('M0 -16C39 -42 36 17 15 29Q8 33 0 29Q-11 35 -21 24C-39 -5 -22 -33 0 -16')
   f('M1 -22Q1 -38 25 -34Q20 -22 1 -22','#689768')
   line('M-2 -10L-6 -30','#713425',4)
   line('M-17 -12Q-23 -8 -21 -1',white,4)
   f('M7 -6L10 4L21 6L10 9L6 20L5 10L-6 8L3 4Z',white)
 }else if(i===2){
   f('M-35 2Q-32 -19 -10 -15Q7 -13 10 3Q24 4 21 -11Q11 -12 9 -24Q23 -24 25 -14Q27 -24 40 -21Q39 -12 29 -9Q32 12 9 19Q-29 30 -35 2')
   line('M-30 10Q-18 25 8 12',white,4)
   dot(-20,1,2.6,white)
   dot(-11,-26,4);dot(-2,-35,2.7)
 }else if(i===3){
   f('M-29 -9Q-37 -22 -33 -37Q-16 -33 -11 -22Q0 -26 11 -22Q16 -33 33 -37Q37 -22 29 -9Q42 18 0 34Q-42 18 -29 -9')
   f('M0 26Q-24 19 -26 -3Q-9 -14 0 15Q9 -14 26 -3Q24 19 0 26',white)
   line('M-22 0Q-17 7 -10 6M10 6Q17 7 22 0','#783326',3)
   dot(0,17,4,'#783326')
   f('M0 -19L4 -12L0 -4L-4 -12Z',white)
 }else if(i===4){
   for(let j=0;j<5;j++){
     line('M0 0C-42 -45 42 -45 0 0',ink,6)
     c.rotate(.4*PI)
   }
   dot(0,0,7,bronze)
   line('M-7 9L-13 36M7 9L13 36',ink,5)
 }else{
   f('M0 -36L10 -10L35 -10L15 6L23 31L0 15L-23 31L-15 6L-35 -10L-10 -10Z')
   f('M0 -17L4 -3L15 0L4 3L0 17L-4 3L-15 0L-4 -3Z',white)
   dot(-31,-24,4,bronze);dot(28,13,3,bronze)
 }
 c.restore()
}

function drawLetter(c,i,note){
 c.save()
 c.translate(W*(i%2),H*(i>>1))
 c.beginPath();c.rect(0,0,W,H);c.clip()
 const gradient=c.createLinearGradient(0,0,W,H)
 gradient.addColorStop(0,'#ffefd1');gradient.addColorStop(.39,'#fff9e9');gradient.addColorStop(1,tint[i])
 c.fillStyle=gradient;c.fillRect(0,0,W,H)
 c.strokeStyle='#ab754e8f';c.lineWidth=2.75;c.strokeRect(13,12,W-26,H-24)
 c.strokeStyle='#bd825853';c.lineWidth=1.25;c.strokeRect(21,20,W-42,H-40)
 c.fillStyle='#b7714847'
 for(const y of [115,185,257])c.fillRect(46,y,W-92,1.75)
 c.fillStyle=colors[i]
 for(const x of [16,W-16])for(const y of [17,H-17]){
   c.save();c.translate(x,y);c.rotate(PI/4);c.fillRect(-8,-8,16,16);c.restore()
 }
 c.save();c.translate(432,236);seal(c,i,colors[i]);c.restore()
 c.save();c.translate(55,237);c.scale(.39,.39);seal(c,5,'#d19c50');c.restore()
 const face='"KaiTi","STKaiti","FangSong","Microsoft YaHei UI",serif'
 c.font='bold 46px '+face
 c.fillStyle='#472620'
 const comma=note.indexOf('，'),pivot=comma>=0?comma+1:[4,5,5,4,5,6][i]
 ;[note.slice(0,pivot),note.slice(pivot)].forEach((text,row)=>{
   for(let j=0;j<text.length;j++){
     const f=i*7+row*11+j*3.184
     c.save()
     c.translate(46+row*31+j*47,104+row*70+sin(f)*2.7)
     c.rotate(.035*sin(f*.83))
     c.fillText(text[j],0,0)
     c.restore()
   }
 })
 c.fillStyle=colors[i];c.font='italic bold 37px '+face
 c.fillText('— '+senders[i],111,251,247)
 c.restore()
}

const wall=[84.42,4.164,2.077]
const desk=[80.036,6.391,1.078]
function card(i){
 const stand=i===6
 const q=i%3,theta=stand?202*rad:PI,tilt=stand?.57:0
 const a=[cos(theta),-sin(theta),0],b=[sin(theta)*sin(tilt),cos(theta)*sin(tilt),cos(tilt)]
 const normal=[-sin(theta)*cos(tilt),-cos(theta)*cos(tilt),sin(tilt)]
 const center=stand?desk:[wall[0]+(1-q)*.724,wall[1]+.068,wall[2]+(i<3?.263:-.263)]
 const angle=stand?0:[-.07,.025,-.035,.056,-.045,.034][i]
 const width=stand?.334:.646,height=width*H/W
 const at=(x,y,z=0)=>{
   const u=x*width,v=y*height
   return add(add(add(center,a,u*cos(angle)-v*sin(angle)),b,v*cos(angle)+u*sin(angle)),normal,z)
 }
 return {at,normal,center,bit:1<<(stand?3:i),id:stand?3:i}
}
const sheets=Array.from({length:7},(_,i)=>card(i))

function createAtlas(g,stories,friends){
 const src=document.createElement('canvas')
 src.width=2*W;src.height=3*H
 const c=src.getContext('2d',{alpha:false})
 for(let i=0;i<6;i++)drawLetter(c,i,stories[friends[i]].note)
 const {p,u}=shader(g,`
 layout(location=0) in vec3 position;
 layout(location=1) in vec2 uv;
 uniform mat4 vp;
 out vec2 tex;
 void main(){
   gl_Position=vp*vec4(position,1.);
   tex=uv;
 }`,`
 in vec2 tex;
 uniform sampler2D letters;
 layout(location=0) out vec4 color;
 layout(location=1) out vec4 mark;
 void main(){
   vec3 rgb=texture(letters,tex).rgb;
   color=vec4(pow(rgb,vec3(2.2))*1.22,1.);
   mark=vec4(0.);
 }`)
 const sheet=g.createTexture(),buffer=g.createBuffer(),vao=g.createVertexArray()
 g.activeTexture(g.TEXTURE0)
 g.bindTexture(g.TEXTURE_2D,sheet)
 g.pixelStorei(g.UNPACK_FLIP_Y_WEBGL,false)
 g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false)
 g.texImage2D(g.TEXTURE_2D,0,g.RGBA8,g.RGBA,g.UNSIGNED_BYTE,src)
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR)
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR)
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE)
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE)
 g.generateMipmap(g.TEXTURE_2D)
 g.bindVertexArray(vao)
 g.bindBuffer(g.ARRAY_BUFFER,buffer)
 g.bufferData(g.ARRAY_BUFFER,7*6*20,g.DYNAMIC_DRAW)
 for(let j=0;j<2;j++){
   g.enableVertexAttribArray(j)
   g.vertexAttribPointer(j,j===0?3:2,g.FLOAT,false,20,j*12)
 }
 let last=-1,count=0
 function draw(mask,vp){
   g.bindVertexArray(vao)
   if(last!==mask){
     last=mask
     const data=[]
     for(let i=0;i<sheets.length;i++)if(mask&(1<<i)){
       const {at,id}=sheets[i]
       for(const j of [0,1,2,2,3,0]){
         const x=+(j===1||j===2),y=+(j>1)
         data.push(...at(x-.5,.5-y,.004),((id%2)*W+2+x*(W-4))/(W*2),((id>>1)*H+2+y*(H-4))/(H*3))
       }
     }
     g.bindBuffer(g.ARRAY_BUFFER,buffer)
     g.bufferSubData(g.ARRAY_BUFFER,0,new Float32Array(data))
     count=data.length/5
   }
   g.useProgram(p)
   g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,sheet)
   g.uniform1i(u.letters,0);g.uniformMatrix4fv(u.vp,false,vp)
   g.disable(g.CULL_FACE);g.disable(g.BLEND);g.enable(g.DEPTH_TEST);g.depthMask(true);g.depthFunc(g.LEQUAL)
   g.drawArrays(g.TRIANGLES,0,count)
   g.bindVertexArray(null)
 }
 return draw
}

function frameAt(g,p,face){
 return shop(g,{origin:p,yaw:face},0,true,false,true)
}
function board(g){
 const s=frameAt(g,wall,180)
 box(s,0,.097,-.648,1.174,.137,1.296,timber)
 box(s,0,-.043,-.601,1.127,.009,1.202,brass)
 box(s,0,-.054,-.588,1.113,.006,1.176,[.142,.031,.024])
 for(const side of [-1,1]){
   const x=side*1.141
   box(s,x,-.055,-.652,.025,.033,1.304,wine)
   box(s,0,-.047,side*.623-.026,1.188,.037,.052,wine)
   for(const z of [-.624,.624]){
     box(s,x,-.09,z-.024,.075,.014,.048,brass)
     star(s,[x,-.108,z],.043,gold,1,.1,.41)
   }
 }
 for(const z of [.49,-.033]){
   s.line([-1.13,-.081,z],[1.13,-.081,z],.006,gold)
   for(const x of [-.724,0,.724]){
     box(s,x,-.083,z-.062,.026,.009,.094,brass)
     s.ball([x,-.098,z-.028],[.02,.009,.02],gold,6)
   }
 }
 // Lacquer crest and cords remain in place while the six notes accumulate.
 for(const side of [-1,1]){
   s.line([side*.938,0,.626],[0,.017,.81],.009,brass)
   s.line([side*.064,-.106,.611],[side*.34,-.106,.611],.007,brass)
 }
 s.oval(0,-.027,.802,.04,.04,gold,10)
 star(s,[0,-.106,.627],.09,gold,1,.314,.47,5)
}
function stand(g){
 const s=frameAt(g,desk,202)
 box(s,0,.005,-.17,.176,.084,.056,wine)
 box(s,0,.005,-.118,.178,.085,.012,brass)
 box(s,0,.005,-.106,.169,.079,.024,timber)
 box(s,0,-.074,-.089,.179,.011,.02,gold)
 for(const side of [-1,1]){
   const x=side*.081
   s.tri([x,-.045,-.086],[x,.06,.061],[x,.073,-.086],brass)
 }
}

export function thankYouCards(g,frame,stories,friends){
 const {friendMarks:bits,friendGL:gl}=frame
 const {eye,mirror,VP}=g.view
 const showBoard=eye[1]>3.94&&dist(eye,wall)<11&&inView(g.view,wall,1.37)
 const showDesk=!!(bits&8)&&dist(eye,desk)<8&&inView(g.view,desk,.254)
 if(!showBoard&&!showDesk)return
 if(showBoard)board(g)
 if(showDesk)stand(g)
 let mask=0
 for(let i=0;i<sheets.length;i++){
   const {at,bit,center,normal}=sheets[i]
   if(!(i===6?showDesk:showBoard)||!(bit&bits))continue
   g.quad(at(-.51,.515),at(.51,.515),at(.51,-.514),at(-.51,-.514),i===6?gold:paper)
   const facing=normal[0]*(eye[0]-center[0])+normal[1]*(eye[1]-center[1])+normal[2]*(eye[2]-center[2])
   if(!mirror&&facing>0)mask|=1<<i
 }
 g.flush(0)
 if(mask&&gl&&stories){
   if(!atlas.has(gl))atlas.set(gl,createAtlas(gl,stories,friends))
   atlas.get(gl)(mask,VP)
 }
}
