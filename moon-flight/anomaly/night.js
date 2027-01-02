import {add,blend,smooth} from '../sim.js'
import {tau,gold,milk,ice,lilac,star,X,Y} from '../revel/stagecraft.js'
import {scale} from '../revel/pavilions.js'
import {drawGoldfish} from '../revel/pond-fish.js'
import {navy,rose,shell,plum,fract,oval,sides,wetStone} from './craft.js'

const {cos,sin,hypot,max,PI}=Math,absSin=t=>Math.abs(sin(t))

// A direction in alley space, independent of the camera's yaw and pitch.
// Both moons stay in the same patch of sky as the observer walks along.
export function moon(s){
  const pink=s.id==='an_pink_double_moon'
  const [x,y,h]=s.eye
  if(!s.seen(x,y+10,h+2.721,2.2))return
  const q=s.place(x,y+10,h+2.721)
  const tint=pink?[3.83,.288,1.071]:[2.74,2.747,2.674]
  const disk=(o,r)=>{
    oval(q,o,r,r*1.026,tint,40)
    const point=(i,w)=>[o[0]+w*r*cos(tau*i/40),o[1]-.008,o[2]+w*r*sin(tau*i/40)]
    for(let i=0;i<40;i++){
      q.line(point(i,1),point(i+1,1),.021*r,pink?shell:milk)
      q.line(point(i,1.17),point(i+1,1.17),.012*r,tint,.589)
    }
    for(const [u,v,w] of [[-.374,.369,.174],[-.619,.104,.082],[.486,-.167,.161],[.236,-.282,.077]]){
      oval(q,add(o,[r*u,-.012,r*v]),w*r,w*r,scale(tint,.684),10,.643)
    }
    q.glow(o,3.94*r,tint,.253)
  }
  disk([-.976,0,0],.633)
  if(pink)disk([.412,0,-.337],.381)
}

export function blossom(s){
  const rise=s.id==='an_sakura_up',q=s.place(0,0)
  for(let i=0;i<318;i++){
    const y=1+fract(i*.6180339)*58+.243*sin(.862*s.t+7*i)
    if(Math.abs(y-s.y)>15)continue
    const a=s.t*(.626+.173*cos(4.941*i))+4.66*i
    const x=2.448*sin(i*3.16)+.432*sin(a)
    const u=fract(i*.28631+s.t*(.148+.043*sin(i*5.3))*(rise?1:-1))
    const z=3.85*u
    if(!s.seen(x,y,z,.162))continue
    const r=(.044+.02*sin(i*1.277))*smooth(8*u)*smooth(8-8*u)*
      smooth((hypot(x-s.eye[0],y-s.eye[1],z-s.eye[2])-.53)/.55)
    if(r<.002)continue
    const f=a*3.6
    const p=(u,v)=>[x+r*(u*cos(f)+v*sin(f)),y+r*(u*sin(f)-v*cos(f)),z+r*(v+.49*sin(f)*u)]
    q.quad(p(-.724,0),p(-.366,.794),p(.267,.879),p(.719,0),[2.854,1.283,1.631],.854)
    q.tri(p(-.724,0),p(.719,0),p(0,-1.108),[2.528,.618,1.128],.851)
    if(rise){
      q.line(p(0,-.81),[x-.019,y,z-.204],r*.231,rose,.65)
      q.glow([x,y,z],r*2.45,rose,.128)
    }
  }
}

export function shoal(s){
  if(s.id!=='an_float_fish'||!s.seen(0,29.6,1.5,3.547))return
  const q=s.place(0,29.6)
  for(let i=0;i<6;i++){
    const u=fract(s.t*.177-i/6),x=6.38*u-3.19
    const y=.169*sin(8*u+.13*s.t),h=1.5+.179*sin(11*u+1.09*s.t)
    const o=[x,y,h],d=hypot(x-s.eye[0],29.6+y-s.eye[1],h-s.eye[2])
    const size=.789*smooth(11*u)*smooth(11*(1-u))*smooth((d-.426)/.673)
    if(size<.005)continue
    drawGoldfish(q,o,[1,.168*cos(8*u+.13*s.t),.226*cos(11*u+1.09*s.t)],size,
      i%2?'gold':'lantern',s.t+i,!q.near,{tail:.167*sin(i+s.t*3.768)})
    q.glow(o,.826*size,gold,.379)
    q.disk([x,y,.016],.6*size,.276*size,gold,.156)
    for(let j=0;j<3;j++){
      const a=s.t*2+i+j
      star(q,add(o,[-.543-j*.129,.005,.081*sin(a)],size),size*(.044+.023*cos(a)),milk)
    }
  }
}

export function pool(s){
  if(!s.seen(0,35,.013,2.32))return
  const q=s.place(0,35),lit=q.id==='an_gold_puddle'
  const p=j=>{
    const a=tau*j/32,r=.922+.079*sin(3*a)+.043*cos(5*a)
    return [1.328*r*cos(a),2.073*r*sin(a),.014]
  }
  wetStone(q,Array.from({length:32},(_,i)=>p(i)),lit?[1.422,.513,.062]:[.052,.096,.196])
  if(!q.far)for(let j=0;j<13;j++){
    const a=tau*j/13,k=.5+.5*sin(j*3.64+q.t)
    q.disk([.72*cos(a),1.3*sin(a),.019],.08+.106*k,.02,lit?milk:ice,.1+.125*k)
  }
  if(!lit||q.far)return
  q.disk([0,0,.024],1.31,2.12,gold,.327)
  for(let j=0;j<61;j++){
    const u=fract(j*.61803+q.t*.042),a=u*tau*1.98+.73*q.t+(j%2)*PI
    const r=.781*u+.053*sin(j*5.1),x=1.23*r*cos(a),y=1.879*r*sin(a)
    const o=[x,y,.029],shine=.5+.5*sin(q.t*3.39+j*4.35)
    star(q,o,.033+(.054+.054*shine)*(j%3?.514:1),milk,1,a,.392,j%4?4:5,[X,Y])
    if(j%3===0)q.glow(o,.197+.106*shine,gold,.396)
  }
  for(let i=0;i<3;i++){
    const a=q.t*.531+i*2.019
    star(q,[.601*cos(a),.849*sin(a),.071+.087*absSin(q.t*2+i)],.093,milk,1,a,.413,5)
  }
}
export function foxTail(s){
  if(s.id!=='an_long_cat_tail'||!s.seen(0,62.12,4.41,4.79))return
  const q=s.place(0,62.12)
  const p=(u,v,d=0)=>{
    const a=1.317*q.t-u*.686
    const w=.296*(1-u)+1.14*max(0,sin(PI*u))**.71
    const x=1.83*(1+sin(a))*u+.651*sin(5.227*u+.294*q.t)
    return [x+v*w,.112*cos(a)-d*w,2.672+5.991*u+.158*cos(a)*u]
  }
  for(let j=0;j<23;j++){
    const u=j/23,v=(j+1)/23,c=j>=16?shell:blend(plum,[.788,.091,.242],u*1.166)
    for(const e of sides){
      const tip=.196
      q.quad(p(u,e),p(v,e),p(v,0,.735),p(u,0,.735),scale(c,e>0?.811:.529))
      q.line(p(u,e),p(v,e),.024,j>=16?milk:rose)
      if(j>2&&j<21&&j%2){
        q.tri(p(u,e),p(v,e),p(v+.046,e*(1+tip)),scale(c,.79))
        q.line(p(u,e),p(v+.046,e*(1+tip)),.013,gold)
      }
      if(j===16)q.tri(p(u,0,.759),p(u,e,.04),p(u-.089,e*.484,.458),shell)
    }
  }
  for(let i=0;i<17;i++){
    const u=fract(q.t*.123+i*.158)
    star(q,p(u,1.52*sin(i*7.8),1.1),.034+.048*absSin(i+q.t*2),gold)
  }
}

// The extra-loud clack of geta leaves alternating pairs of wooden teeth and
// small concentric ripples. They remain visible even when audio is disabled.
export function footprints(s){
  if(s.id!=='an_no_bgm')return
  // The footprints stay on the stones while the camera walks past them.
  const first=Math.floor(s.y/.616)
  for(let j=first-10;j<=first+10;j++){
    const side=j%2?1:-1,x=side*.17+.046*sin(j*.597),y=j*.616
    const edge=smooth(6.33-Math.abs(y-s.y))
    if(y<0||y>60||!edge)continue
    if(!s.seen(x,y,.021,.487))continue
    const q=s.place(x,y,.02,side*.153)
    const pulse=fract(q.t*1.36-j*.25),k=sin(PI*pulse)*edge
    const r=.157+.323*pulse
    q.disk([0,0,0],.198,.312,lilac,.593*k)
    const sole=[[-.074,-.196],[.074,-.196],[.107,-.151],[.107,.14],[.068,.194],
      [-.068,.194],[-.107,.14],[-.107,-.151]].map(([x,y])=>[x,y,0])
    for(let i=0;i<sole.length;i++){
      const a=sole[i],b=sole[(i+1)%sole.length]
      q.tri([0,0,0],a,b,navy,.651*edge)
      q.line(a,b,.009,ice,.636*edge)
    }
    for(const e of sides){
      const v=.105*e
      q.quad([-.091,v-.027,0],[.091,v-.027,0],[.091,v+.027,0],[-.091,v+.027,0],milk,.368*edge+.569*k)
    }
    const point=i=>[r*cos(i*tau/14),r*1.26*sin(i*tau/14),.003]
    for(let i=0;i<14;i++)q.line(point(i),point(i+1),.012,ice,k*.67)
    q.glow([0,0,.029],.414,lilac,k*.276)
  }
}
