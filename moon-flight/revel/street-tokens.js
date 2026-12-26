// A single paper keepsake joins the performer to the real prop. Sample the
// current hand each frame so neither walking nor a viewfinder seek leaves it behind.
import {add,angle,blend,smooth} from '../sim.js'
import {Z,gate,gold,ice,lilac,milk,pearl,rod,sakura,sea,space,star,tau} from './stagecraft.js'
import {coatFor} from './pond-fish.js'
import {crane} from './origami.js'

const {sin,cos,PI}=Math
const souvenirs={
 anna:['paper',gold],fawn:['crane',gold],pixie:['blossom',ice],megan_fox:['mask',lilac],
 moongirl:['moon',ice],lantern_cap:['lamp',gold],lady_koi:['fish',sakura],
 bao_samurai:['crane',milk],cool_ramen:['wind',sea],cool_udon:['kite',gold],
 cool_sushi:['sweet',sea],berry_princess:['blossom',sakura],stitch_witch:['moon',lilac],
 shroom_fairy:['paw',gold],cat_moth:['note',ice]
}
export function tokenAt(s,c,actor,portrait=false){
 const {body3D:key,palm,carries}=actor
 if(!palm||carries||!Object.hasOwn(souvenirs,key)||key==='megan_fox')return null
 if(!portrait&&(!c.active||c.ambient||key!==c.partner))return null
 const bird=key==='fawn',paper=key==='anna',t=portrait?2.26:c.age
 const gain=gate(t,.06,.33,2.45,3.1)
 if(!gain)return null
 const u=smooth((t-.12)/(bird?2.05:1.46)),swing=sin(PI*u)
 const hand=add(palm,Z,bird?.155:paper?.087:.121)
 const from=s.kind==='cat'?.83:s.kind==='fish'?.57:s.stall?1.89:1.58
 const p=blend(add(s.p,Z,paper?2.06:bird?1.39:from),hand,u)
 p[0]+=swing*sin(t*4.1)*.34
 p[1]+=swing*cos(t*2.94)*.24
 p[2]+=swing*(bird?1.5:paper?.53:.86)
 const scale=gain*(bird?.146+.166*swing:paper?.09:.116)
 return {p,key,scale,turn:angle(s.p,hand)+swing*17,phase:c.calm?0:t*7.5}
}
function blossom(g,o,r,phase){
 const {R,U}=g.view
 const point=(a,k)=>add(add(o,R,cos(a)*k*r),U,sin(a)*k*r)
 for(let j=0;j<5;j++){
   const a=j*tau/5+phase*.128
   const tip=point(a,.81)
   for(const d of [-1,1]){
     const edge=point(a+.43*d,.62)
     g.tri(o,edge,tip,d===1?[2.95,.73,1.4]:sakura)
     g.tri(edge,tip,point(a+.207*d,1),[2.87,1.55,1.92])
   }
 }
 star(g,add(o,g.view.F,-.003),r*.38,milk,1,phase*.1,.46,5)
}
// An emblem is part of the saved place, independent of whether its author
// is in the four-mesh pool, has left for an invitation, or is off camera.
const souvenir=(key,fish)=>key==='lady_koi'&&fish?['fish',coatFor(fish).dye]:souvenirs[key]
export function ribbonAt(s,entry,fish){
 if(!entry||entry.spot!==s.id||!Object.hasOwn(souvenirs,entry.key))return null
 const w=space(s),[shape,tint]=souvenir(entry.key,fish)
 const side=s.stall?.86:s.atelier?.82:s.animal?.46:.53
 return {p:w(side,-.31,s.animal?.84:1.18),side,shape,tint}
}

function emblem(g,o,r,shape,tint,t,R,U,normal=g.view.F,sign=-1){
 // Offset overlapping pieces towards the viewer. The back of a ribbon
 // uses the same pattern with the normal reversed.
 let layer=0
 const pt=(x,z)=>add(add(add(o,R,x*r),U,z*r),normal,layer*r*sign*.032)
 const tri=(a,b,c,col)=>g.tri(pt(...a),pt(...b),pt(...c),col)
 const disc=(x,z,size,col)=>{
   const c=pt(x,z)
   for(let j=0;j<10;j++){
     const a=j*tau/10,b=a+tau/10
     g.tri(c,pt(x+cos(a)*size,z+sin(a)*size),pt(x+cos(b)*size,z+sin(b)*size),col)
   }
 }
 if(shape==='moon'){
   let edge=pt(0,-1),inner=edge
   for(let j=1;j<=12;j++){
     const a=-PI/2+PI*j/12,x=cos(a),y=sin(a)
     const q=pt(-x,y),v=pt(-.38*x+.14*x*x,y)
     g.quad(edge,inner,v,q,j<7?tint:milk);edge=q;inner=v
   }
   star(g,pt(.38,.21),r*.46,gold,1,t*.035,.32,4,[R,U])
 }else if(shape==='lamp'){
   pearl(g,o,[r*.74,r*.74,r*.87],gold,10)
   for(const z of [-1,1])rod(g,pt(0,z*.82),pt(0,z),r*.43,r*.38,[.51,.061,.044])
 }else if(shape==='fish'){
   tri([-1.27,.53],[-.54,0],[-1.27,-.46],gold)
   layer++
   tri([-.77,0],[.24,.56],[1.12,0],milk)
   tri([-.77,0],[.24,-.49],[1.12,0],sakura)
   layer++
   tri([-.42,.15],[.3,.48],[.6,-.22],tint)
   disc(.72,.1,.087,[.03,.01,.04])
 }else if(shape==='wind'){
   for(let j=0;j<4;j++){
     const a=PI*j/2+t*.38
     g.tri(o,pt(cos(a),sin(a)),pt(.82*cos(a+.97),.82*sin(a+.97)),j%2?milk:tint)
   }
   layer++
   disc(0,0,.13,gold)
 }else if(shape==='note'){
   disc(-.28,-.42,.38,tint)
   layer++
   g.quad(pt(-.08,-.49),pt(.09,-.49),pt(.09,.83),pt(-.08,.83),milk)
   layer++
   tri([-.05,.87],[.67,.51],[.01,.25],tint)
 }else if(shape==='paw'){
   disc(0,-.3,.53,gold)
   for(let k=-1;k<=1;k++)disc(k*.57,.58-.23*Math.abs(k),.215,milk)
 }else if(shape==='mask'){
   for(const d of [-1,1]){
     tri([0,-.85],[d*.9,.03],[d*.94,.97],milk)
     layer=1
     tri([0,-.85],[d*.7,.36],[0,.29],tint)
     layer=0
   }
 }else if(shape==='crane'){
   tri([-1.14,.34],[-.16,-.54],[.2,-.16],tint)
   tri([-.25,-.46],[.77,.82],[.48,-.25],milk)
   layer++
   tri([-.93,.9],[.27,-.25],[-.39,-.14],gold)
   tri([.45,-.25],[.74,.84],[1.14,.55],gold)
 }else if(shape==='kite'||shape==='paper'){
   for(const d of [-1,1])tri([0,1],[d*(.7+.13*cos(t)),.24],[0,-.91],d>0?gold:milk)
   if(shape==='kite')tri([-.29,-1.24],[0,-.82],[.31,-1.09],sakura)
 }else if(shape==='sweet'){
   for(const d of [-1,1])tri([d*.35,0],[d*1.08,.55],[d*1.08,-.55],milk)
   pearl(g,o,[r*.62,r*.62,r*.62],tint,10)
 }else star(g,o,r,tint,1,.314,.52,shape==='blossom'?5:4,[R,U])
}

export function drawRibbon(g,s,mark,t){
 const {p,side,shape,tint}=mark,w=space(s)
 const X=w.dir(1,0),Y=w.dir(0,1),shade=[.18,.037,.028]
 const stem=w(side+.13,-.3,-.105),hook=add(add(p,X,.13),Z,.27)
 rod(g,stem,hook,.023,.016,shade,6)
 rod(g,add(hook,X,.034),add(hook,X,-.192),.015,.014,gold,6)
 rod(g,add(p,Z,.27),add(p,Z,.116),.006,.006,milk,5)
 // A lacquer diamond with two narrow ribbons. A small depth offset keeps
 // the inlay separate on both faces, even in water reflections.
 const pt=(x,h)=>add(add(p,X,x),Z,h)
 for(const d of [-1,1]){
   const wave=.029*sin(t*2.1+s.seed)+.019*d
   const tip=add(pt(d*.072+wave,-.297),Y,.027*sin(t*2+s.seed))
   g.quad(pt(0,-.07),pt(.041*d,-.088),tip,add(tip,X,-.034*d),d===1?tint:milk)
 }
 const card=(k,col,delta)=>g.quad(add(pt(-k,0),Y,delta),add(pt(0,k),Y,delta),add(pt(k,0),Y,delta),add(pt(0,-k),Y,delta),col)
 card(.145,gold,0)
 const face=(g.view.eye[0]-p[0])*Y[0]+(g.view.eye[1]-p[1])*Y[1]>=0?1:-1
 card(.119,shade,face*.004)
 emblem(g,add(p,Y,face*.01),.073,shape,tint,0,X,Z,Y,face)
 g.flush(0)
}

export function drawStreetToken(g,s,c,i,pair){
 const q=tokenAt(s,c,i,pair&&i.keepsake)
 if(!q)return
 const {p,scale:r,turn,phase,key}=q,{R,U}=g.view
 const [shape,tint]=souvenir(key,c.returning)
 if(shape==='crane')crane(g,p,turn,r,.24+.64*sin(phase),tint)
 else if(shape==='blossom')blossom(g,p,r,phase)
 else emblem(g,p,r,shape,tint,phase,R,U)
 g.flush(0)
 if(!g.view.mirror){
   for(let j=0;j<3;j++){
     const a=phase*.51+j*tau/3
     star(g,add(add(p,R,r*1.4*cos(a)),U,r*1.27*sin(a)),r*.19,tint,.84,a)
   }
   g.glow(p,r*2.15,tint,.26)
   g.flush(2)
 }
}
