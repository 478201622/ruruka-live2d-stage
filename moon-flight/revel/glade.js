import {add,blend,smooth} from '../sim.js'
import {space,tau,rod,vase,pearl,star,wave,Z} from './stagecraft.js'
import {ink,walnut,copper,gold,milk,lemon,lapis,jade,mint,ice,frost,lilac,rose,rouge,pink,noise} from './curio-craft.js'
import {flightPattern,motePosition} from './fireflies.js'
import {butterfly} from './glade-wing.js'

const {sin,cos,PI}=Math
const violet=[.149,.016,.341],bay=[.008,.143,.117],fir=[.03,.23,.089],lime=[.58,1.19,.21]
const color=[
 [lapis,ice,jade,mint],[rouge,rose,pink,lemon],[violet,lilac,[.35,.12,1.61],frost]
]
const rim=[.925,.435,.11]
const tint=(c,f)=>c.map(v=>v*f)
const turn=(o,u,v,a)=>add(add(o,u,cos(a)),v,sin(a))

// A shallow enamel water basin, raised on a carved, lacquered plinth.
function pond(g,s,at,k,c,t){
 const low=k>0,far=k===3,n=far?8:low?14:24
 const body=c[0]
 const rows=far?[[0,.64,ink],[.24,.53,body],[.46,.75,rim],[.49,0,bay]]:[
   [0,.626,ink],[.049,.687,walnut],[.08,.687,copper],[.109,.651,ink],
   [.15,.565,body],[.255,.502,body],[.286,.538,rim],[.299,.456,walnut],
   [.357,.578,body],[.476,.752,body],[.491,.766,copper],[.52,.762,gold],
   [.52,.706,ink],[.47,.625,copper],[.47,0,bay]]
 vase(g,s.p,rows,n,PI/n)
 if(far)return
 for(let i=0;i<(low?7:18);i++){
   const a=tau*i/(low?7:18)
   const point=(r,h,b=0)=>at(r*cos(a+b),r*sin(a+b),h)
   g.quad(point(.593,.362),point(.675,.419,-.111),point(.737,.46),point(.675,.419,.111),copper)
   if(low)continue
   g.line(point(.606,.37),point(.716,.443),.009,c[1])
   g.line(point(.598,.153,-.039),point(.526,.241),.0062,rim)
   g.line(point(.598,.153,.039),point(.526,.241),.0062,rim)
   pearl(g,point(.55,.22),[.014,.014,.023],c[3],5,null,3)
 }
 // Floating folded water lilies with hand cut leaf notches.
 for(let i=0;i<(low?3:7);i++){
   const a=i*2.399+.76,r=i%2?.52:.38
   const h=.485+i*.0012+.003*sin(t*2+i)
   const o=at(cos(a)*r,sin(a)*r,h)
   let prev
   const N=low?6:14
   for(let j=0;j<=N;j++){
     const u=a+tau*.891*j/N,b=.126+.012*sin(3*u+i)
     const p=add(o,at.dir(b*cos(u),b*.88*sin(u),.0057*sin(3*u)))
     if(prev)g.tri(o,prev,p,i%2?fir:[.066,.362,.228])
     prev=p
   }
   if(i%3!==0)continue
   const center=add(o,Z,.025)
   for(let j=0;j<(low?6:15);j++){
     const u=tau*j/8,rise=j<8?.04:.09,tip=j<8?.115:.081
     const f=at.dir(cos(u),sin(u)),side=at.dir(-sin(u),cos(u))
     const tipPoint=add(add(center,f,tip),Z,rise)
     const edge=add(add(center,f,.069),Z,rise*.48)
     g.quad(center,add(edge,side,.048),tipPoint,add(edge,side,-.048),j<8?c[2]:c[1])
   }
   pearl(g,add(center,Z,.048),[.031,.031,.037],lemon,low?5:7,null,3)
 }
}
function leaf(g,at,o,a,len,rise,low){
 const side=at.dir(-sin(a),cos(a)),reach=at.dir(cos(a),sin(a))
 const tip=add(add(o,reach,len),Z,rise)
 const mid=add(add(o,reach,len*.53),Z,rise*.61+len*.29)
 const l=add(mid,side,len*.16),r=add(mid,side,-len*.16)
 const peak=add(mid,Z,len*.083)
 g.tri(l,o,peak,bay);g.tri(r,o,peak,fir)
 g.tri(l,tip,peak,fir);g.tri(r,tip,peak,[.175,.459,.163])
 if(!low){
   g.line(o,peak,.0038,lime,.92)
   g.line(peak,tip,.0029,lime,.92)
 }
}
function boughs(g,at,k,palette,t,id){
 const low=k>0,far=k>=2
 const paths=far?2:low?5:8
 for(let j=0;j<paths;j++){
   const side=j%2===0?-1:1,n=j>>1
   const h=(j===1&&id===3?1.866:1.49+sin(j*2.72)*.42)-n*.258
   const root=at(side*(.465+n*.043),.167+.09*n,.47)
   const point=u=>add(root,at.dir(side*(.176*u+.026*sin(4*u+j+t*1.21)),.016*sin(u*2+j),u*h))
   const N=far?1:low?3:6
   for(let l=0;l<N;l++){
     const a=point(l/N),b=point((l+1)/N)
     if(far)g.line(a,b,.03,fir)
     else rod(g,a,b,.033,.031,n?fir:bay,low?5:7)
     if(!low)rod(g,b,add(b,Z,.019),.04,.039,[.418,.548,.157],6)
     if(l<N*.34)continue
     for(let m=0;m<2;m++){
       const u=PI*(side>0?0:1)+(m?-.93:1.04)+.59*cos(n+j+l)
       leaf(g,at,b,u,.19+.161*noise(j+51*l+3*m),.17*sin(2*l+j+m+t*.4),low)
     }
   }
   for(let m=0;m<3;m++)leaf(g,at,point(1),PI*(side>0?0:1)+m*1.26,.154+.13*m,.3-.19*m,low)
 }
 if(far)return
 // A spray of hanging flowers is bound to the crest of the bronze moon.
 for(let j=0;j<(low?6:11);j++){
   const dir=id===2?1:-1
   const a=PI*.29+j*.103
   const start=at(dir*.87*cos(a),-.047+.044*cos(71*j),1.392+.867*sin(a))
   const length=(.193+.314*noise(j*113+id))*(id===3?1.21:.72)
   const thr=u=>add(start,at.dir(.055*u*sin(t*.95+j),-.055*u,-length*u))
   g.line(start,thr(1),.0036,copper)
   const count=low?4:9
   for(let m=0;m<count;m++){
     const u=(m+.5)/count,angle=3.81*m+j
     const b=.026*(1-.5*u),p=thr(u)
     const s=add(p,at.dir(b*cos(angle),b*sin(angle),-.006))
     const q=add(s,Z,.022),l=add(s,Z,-.043)
     const left=add(s,at.dir(-b,0,0)),right=add(s,at.dir(b,0,0))
     const c=blend(palette[2],palette[1],.13+.75*u)
     g.tri(q,left,right,c);g.tri(l,left,right,c)
     if(!low)g.tri(q,l,add(s,at.dir(.026*cos(angle),-.023,.002)),palette[3])
   }
   pearl(g,thr(1),[.018,.018,.029],j%2?palette[1]:lemon,5,null,3)
 }
}
// Hammered gold crescent behind the butterfly. Vary the opening with the season.
function crescent(g,at,k,c,layout,t){
 const reverse=layout===2?-1:1,far=k>=2
 const n=far?19:k?38:71
 const point=(i,d,h=0)=>{
    const a=i/n,b=a*PI*1.408-.63
    const r=.85-d*(.027+.144*sin(a*PI)**1.5)
    return at(reverse*(-r*sin(b)),.042+h,1.385+r*cos(b))
 }
 let old=point(0,0),inside=point(0,1),back=point(0,0,.111)
 for(let j=1;j<=n;j++){
    const x=point(j,0),y=point(j,1),z=point(j,0,.111)
    g.quad(old,x,y,inside,blend(copper,rim,.51+.44*cos(tau*j/n)))
    g.quad(old,x,z,back,walnut)
    g.line(old,x,far?.012:.009,gold)
    if(!far)g.line(inside,y,.008,c[3])
    if(k===0&&j%4===3){
      const o=point(j,.5,-.013)
      star(g,o,(.013+.037*sin(PI*j/n)),j%8===3?milk:c[0],1,t*.071,.31,4,[at.dir(1,0,0),Z])
    }
    old=x;inside=y;back=z
 }
 const center=at(0,.16,1.386),X=at.dir(1,0,0)
 g.ring(center,tint(X,.825),[0,0,.825],.008,copper,1,n)
 if(far)return
 g.ring(center,tint(X,.769),[0,0,.769],.003,rim,1,n)
 for(let j=0;j<24;j++){
   const a=tau*j/24+t*.041
   const p=turn(center,tint(X,.823),[0,0,.823],a)
   const q=turn(center,tint(X,.779),[0,0,.779],a)
   g.line(p,q,.004,gold)
   if(j%3===0){
     const u=turn(center,tint(X,.886),[0,0,.886],a)
     star(g,u,.05,c[3],1,a,.41,4,[X,Z])
     g.line(p,u,.005,copper)
   }
 }
}
export function drawGlade(g,s,c){
 const at=space(s),id=s.variation,k=c.far?3:g.view.mirror?2:c.light?1:0
 const palette=color[id-1]
 const q=flightPattern(s,c)
 pond(g,s,at,k,palette,q.phase)
 crescent(g,at,k,palette,id,q.phase)
 boughs(g,at,k,palette,q.phase,id)
 g.flush(0)
 if(!g.view.mirror)g.disk(at(0,0,.011),at.dir(.99,0,0),at.dir(0,.93,0),ink,.56)
 for(const [i,m] of q.mates.entries())butterfly(g,at,m,i?color[id%3]:palette,k,q.phase,id)
 g.flush(1)
 const power=q.strength
 const count=[109,62,25,14][k]
 for(let j=0;j<count;j++){
   const [x,y,z,pulse]=motePosition(q,j,c)
   const o=at(x,y,z),tone=j%7===0?palette[1]:j%3?lemon:palette[3]
   const mag=.54+.46*pulse
   g.glow(o,(.118+((j%7)*.009))*mag,tone,.39*mag*(1-.39*power))
   if(k<=1)star(g,o,(j%9===0?.031:.014)*mag,milk,.83,q.phase*.76+j)
 }
 for(const [i,m] of q.mates.entries()){
   const o=at(m.x,m.y-.08,m.z),shell=i?lemon:palette[3]
   g.glow(o,.27*m.scale,shell,.31)
   for(const side of [-1,1]){
     const tip=at(m.x+m.scale*side*.307,m.y-.27*m.scale,m.z+.202*m.scale)
     g.glow(tip,.16*m.scale,shell,.22)
   }
 }
 if(power>.01){
   for(let j=0;j<3;j++){
     const u=(q.phase*.72+j*.3333)%1
     wave(g,at(0,0,.519),.063+.581*u,.008,palette[3],(1-u)*power*.58,k?14:39)
   }
 }
 if(c.ink?.line.length>1){
   const line=c.ink.line
   for(let j=1;j<line.length;j++){
     const v=line[j],u=line[j-1],life=smooth((v.t+1.42-c.time)/.98)
     if(life<=0)continue
     const p=at(u.x,-.531,u.z),r=at(v.x,-.531,v.z)
     g.line(p,r,.008+.008*life,palette[3],.78*life)
     if(j%3===0)g.glow(p,.136,palette[1],.47*life)
   }
 }
 if(c.ink?.twin!=null){
   const age=c.time-c.ink.twin
   if(age<1.28)for(let j=0;j<(k?14:36);j++){
     const a=j*2.399,r=.2+age*(.72+.49*noise(j))
     const o=at(r*cos(a),-.74,1.68+r*sin(a)-.29*age*age)
     star(g,o,.038,j%2?lemon:palette[3],smooth((1.28-age)/.98),a+q.phase,.47,5)
   }
 }
 g.flush(2)
}
