// The same timeline drives the shader on the portrait and the old/new ground
// marks. All vertices are in scene coordinates and share the map depth test.
import {add,blend,clamp,smooth,random} from './sim.js'
import {times} from './ornaments.js'
import {travelTypes} from './passage.js'
const {sin,cos,PI,max,min}=Math,tau=PI*2
const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],pearl=[3.7,3.2,2.6]

export function passageFX({line,glow,disk,quad,ring,around,flush}){
 return function paint(i,view){
   const f=i.rhythm.passage,{tone,shine}=travelTypes[f.kind]
   const tide=f.kind==='tide',petals=f.kind==='petals'
   const size=clamp(i.size,.35,3),p=f.progress,t=f.time
   const strength=smooth(t/.24)*smooth((f.end-t)/.4)
   const right=view.R,up=view.U
   const axis=(a,h)=>add(times(right,h*cos(a)),up,h*sin(a))
   // Petals have a folded edge and rotate about their own long axis.
   function mark(q,r,a,k,j){
     if(k<.006)return
     if(petals||tide&&j%4===0){
       const tip=axis(a,r),wide=axis(a+PI/2,r*(.18+.39*Math.abs(cos(j+5*t))))
       const l=add(q,tip,-.85),b=add(q,tip,.16)
       quad(l,add(b,wide),add(q,tip),add(q,tip,.58),j%3?shine:pearl,k*.97)
       quad(l,add(q,tip,.58),add(q,tip,.91),add(b,wide,-.91),tone,k*.88)
       glow(q,r*3.9,tone,k*.56)
     }else if(tide){
       const u=times(right,r),v=times(up,r)
       disk(q,u,v,shine,k*.63)
       if(j%3===1)ring(q,times(u,.8),times(v,.8),.0013*size,shine,k*.77,10)
       glow(add(q,u,-.26),r*1.9,pearl,k)
     }else{
       const u=axis(a,r),v=axis(a+PI/2,r)
       const tint=j%3?shine:tone
       disk(q,times(u,4),times(v,4),tint,k,2)
       if(j%5===0){
         quad(add(q,u,-1),add(q,v,.27),add(q,u),add(q,v,-.27),pearl,k)
         quad(add(q,u,-.27),add(q,v),add(q,u,.27),add(q,v,-1),pearl,k)
       }
     }
   }
   function seal(foot,enter){
     const a=enter?smooth((p-.26)/.7)*smooth((f.end-t)/.5):smooth(t/.21)*(1-smooth(p/.74))
     if(a<.01)return
     const power=a*.8,r=size*(.125+.136*a),q=add(foot,Z,.026)
     const spin=t*(enter?1:-1)
     disk(q,times(X,r*1.55),times(Y,r*1.55),tone,power*.36)
     for(let j=0;j<2;j++){
       const radius=r*(j?.68:1)
       ring(q,times(X,radius),times(Y,radius),size*(j?.0019:.0036),j?shine:tone,power*.9,48)
     }
     if(tide){
       for(let j=0;j<3;j++){
         const phase=(t*.94+j/3)%1
         const r2=(.65+.85*phase)*r
         ring(q,times(X,r2),times(Y,r2),.002*size,shine,power*(1-phase),48)
       }
     }
     const count=petals?5:8
     for(let j=0;j<count;j++){
       const a0=tau*j/count+spin*.39
       const center=around(q,r*.84,a0)
       glow(center,r*.23,pearl,power)
       if(!tide){
         const angle=a0+PI/count
         const pts=[around(q,.35*r,angle),around(q,.78*r,angle-.16),around(q,1.16*r,angle),around(q,.78*r,angle+.16)]
         for(let k=0;k<4;k++)line(pts[k],pts[(k+1)%4],.0017*size,shine,power*.88)
       }
     }
     const rnd=random(enter?103:97)
     for(let j=0;j<68;j++){
       const dt=rnd(),a0=tau*rnd()+spin*(1.4+1.7*dt)
       const tall=.04+.98*rnd()
       const z=tall*(enter?1.26-.57*a:.58+.52*(1-f.visibility))
       const radius=size*(.045+.22*dt)*(.68+.51*(enter?1-a:a))
       const pt=around(q,radius,a0,z*size)
       const k=max(0,.5+.5*cos(12*t+j*43.8))*.71+.29
       mark(pt,size*(.005+.014*rnd()),a0+j,k*a,j)
     }
   }
   // Multiple curved strands converge into one point of light in transit.
   function at(u,j){
     const a=smooth(u),arch=sin(PI*a)
     const q=blend(f.from,f.to,a)
     const wave=tau*(a*1.39+j/3)
     const lift=(tide?.32:.46)+arch*(tide?.19:.28)
     return add(add(q,Z,size*(lift+sin(wave)*.044*arch)),right,size*cos(wave)*.056*arch)
   }
   const pulse=smooth(f.fade)*smooth(1-f.reveal)*strength
   seal(f.from,false);seal(f.to,true)
   if(pulse>.005){
     for(let j=0;j<3;j++){
       let prev=at(p,j)
       for(let n=1;n<=28;n++){
         const u=p-(n/28)*.56
         if(u<=0)break
         const q=at(u,j),k=pulse*(1-n/29)
         line(q,prev,size*.0041*k,j?shine:tone,.71*k)
         line(q,prev,size*.018*k,j?shine:tone,.13*k)
         prev=q
       }
     }
     const rnd=random(151)
     for(let n=0;n<68;n++){
       const delay=.64*rnd(),u=clamp(p-delay,0,1)
       const atTail=around(at(u,n%3),size*delay*.16,n*24.51,(rnd()-.45)*delay*size*.47)
       mark(atTail,(.004+.014*rnd())*size,t*2+n,pulse*(1-delay*.83),n)
     }
     const center=at(p,0)
     glow(center,size*.38,tone,pulse*.96)
     glow(center,size*.146,pearl,pulse)
     if(tide)ring(center,axis(0,.05*size),axis(PI/2,.05*size),.002*size,shine,pulse)
     for(let j=0;j<7;j++){
       const a0=t*4+j*tau/7
       mark(add(center,axis(a0,size*.049)),size*.016,a0,pulse,j)
     }
   }
   // Flush per actor, even when several imported travellers move together.
   flush(2)
 }
}
