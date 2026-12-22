// Draw the same water bolts, soft tails, impact rings and spray in the
// plaza and the main city. No match state, opponents or objectives here.
import {paint} from './water3d-mesh.js'
import {kits,trajectory,xyz,clamp} from './water3d-guns.js'
const {sin,cos,hypot,min}=Math
const {ivory}=paint
const blue=[.037,1.54,2.62],red=[2.34,.202,.325]
function stain(g,b){
 const {x,y,z,nx,ny,nz,age}=b,h=hypot(nx,ny)
 const r=(.156+kits[b.kit].r*.95)*min(1,.55+age*3)
 const i=h>1e-4?-ny/h:1,j=h>1e-4?nx/h:0
 const o=[x+nx*.008,y+ny*.008,z+nz*.008]
 g.add('ball',o,[r*i,r*j,0],[-nz*j*r,nz*i*r,(nx*j-ny*i)*r],[nx*.006,ny*.006,nz*.006],
   [.027,.104,.172,.69*clamp(1-age/4.7)],10)
}
export function sprayEffects(d,g,shots,splashes,t){
 for(const p of shots){
  const {r}=kits[p.kit],length=[1.67,4.14,1.73,1.53][p.kit]
  const c=p.froth?[.812,.314,2.68]:p.team?red:blue
  let last=xyz(p)
  d.ball(...last,r,r,r,c,4)
  d.drop(p.x,p.y,p.z+r*.83,r*.31,[2.4,2.4,2.41])
  for(let j=1;j<=14;j++){
   const tail=min(p.travel,j*length/14),q=xyz(trajectory(p,p.travel-tail))
   const v=1-j*.059
   const wave=sin(j*2.31+p.age*13)
   const width=r*(p.kit===3?v*v:v)
   g.rod(last,q,width*.84,[...c,.65*v+.19],4)
   d.rod(last,q,width*.31,p.team?[2.32,1.03,.88]:[.87,1.93,2.46],0)
   const scatter=.024+j*.007
   d.drop(q[0]+scatter*sin(j*4+t*14),q[1]+scatter*wave,q[2]+scatter*cos(j*5+t*16)-tail*.022,
    r*(.12+v*.17),j%3?c:ivory,4)
   last=q
   if(tail>=p.travel)break
  }
 }
 for(const b of splashes){
  const {x,y,z,team,material:m,age}=b
  if(m==='stone'||m==='wood')stain(g,b)
  if(age>.74)continue
  const c=team?red:blue,hits=m==='body'||m==='bubble'
  const n=hits?27:m==='mist'?9:17
  if(m==='water')g.ring(x,y,z+.013,.08+age,.019,[.37,1.86,2.32,clamp(1-age*1.4)])
  for(let j=0;j<n;j++){
   const a=j*2.4,v=(1.09+sin(17*j)*.72)*age*(m==='wood'?.54:1)
   const speed=m==='stone'?2.38:m==='mist'?1.1:1.69
   const h=z+(b.nz||0)*age+age*(sin(j*7)*2.51+speed)-6.2*age*age
   if(h<.008)continue
   const w=(.814-age)*(.083+.028*sin(5*j))
   const u=x+sin(a)*v+(b.nx||0)*age*1.14,l=y+cos(a)*v+(b.ny||0)*age*1.14
   if(m==='bubble')g.ball(u,l,h,w,w,w,[...c,.8],6)
   else d.drop(u,l,h,w,j%4?c:ivory,4)
  }
 }
}
