// Depth-tested street props, footprints and events. These use the same
// linear HDR pass as the map, including the reflection and still exposure.
import {pier} from './fair/pier.js'
import {teaScene} from './fair/teabells.js'
import {passageFX} from './passage-fx.js'
import {homewardLights} from './homeward-fx.js'
import {walkPose} from './stride.js'
import {shader} from './pilot.js'
import {add,sub,unit,dist,flat,coords,random,blend,clamp,smooth,mix,rad} from './sim.js'
import {cross,times} from './ornaments.js'
const {sin,cos,PI,max,min,exp}=Math,TAU=PI*2
const Z=[0,0,1],X=[1,0,0],Y=[0,1,0]
const gold=[2.5,1.11,.19],light=[3.1,2.2,1.15],red=[1.48,.083,.102],pink=[2.19,.36,.93]
const mint=[.12,1.85,1.92],cream=[1.49,1.04,.81],blue=[.265,.53,2.2],ink=[.082,.024,.036]
const petals=[[2.1,.74,1.13],[1.81,.53,.51],[2.68,1.24,1.72]]
const tones=[gold,pink,mint,light,blue]
const vert=`
layout(location=0) in vec3 p;
layout(location=1) in vec3 tint;
layout(location=2) in vec4 style;
uniform mat4 vp;
out vec4 col;
out vec3 uv;
void main(){
 gl_Position=vp*vec4(p,1.);
 col=vec4(tint,style.x);uv=style.yzw;
}`
const frag=`
in vec4 col;
in vec3 uv;
layout(location=0) out vec4 color;
void main(){
 float k=1.;
 if(uv.z>.5){
   vec2 p=abs(uv.xy);
   float r=dot(p,p);
   k=smoothstep(0.,1.,1.-r);
   if(uv.z>1.5)k=exp(-r*7.)*.29+exp(-r*98.)+pow(max(0.,1.-length(p)-5.*sqrt(p.x*p.y)),1.65);
 }
 color=vec4(col.rgb,k*col.a);
}`
export function festival(g,city){
 const {p,u}=shader(g,vert,frag),v=g.createBuffer(),vao=g.createVertexArray()
 const buf=new Float32Array(52000*10)
 g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,v)
 g.bufferData(g.ARRAY_BUFFER,buf.byteLength,g.DYNAMIC_DRAW)
 for(let i=0;i<3;i++){g.enableVertexAttribArray(i);g.vertexAttribPointer(i,i===2?4:3,g.FLOAT,false,40,12*i)}
 g.bindVertexArray(null)
 let n=0,view,alpha=1
 function point(a,c,k=1,x=0,y=0,j=0){
   buf[n++]=a[0];buf[n++]=a[1];buf[n++]=a[2]
   buf[n++]=c[0];buf[n++]=c[1];buf[n++]=c[2]
   buf[n++]=k*alpha;buf[n++]=x;buf[n++]=y;buf[n++]=j
 }
 function flush(mode){
   if(!n)return
   if(n>buf.length)throw Error('互动几何超出容量')
   g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,v);g.bufferSubData(g.ARRAY_BUFFER,0,buf,0,n)
   g.depthMask(mode===0)
   if(mode){
     g.enable(g.BLEND);g.blendEquation(g.FUNC_ADD);g.blendFunc(g.SRC_ALPHA,mode===2?g.ONE:g.ONE_MINUS_SRC_ALPHA)
   }else g.disable(g.BLEND)
   g.drawArrays(g.TRIANGLES,0,n/10)
   n=0
 }
 function tri(a,b,d,c,k=1){point(a,c,k);point(b,c,k);point(d,c,k)}
 function quad(a,b,d,e,c,k=1){tri(a,b,d,c,k);tri(d,e,a,c,k)}
 function line(a,b,w,c,k=1){
   const l=times(unit(cross(sub(a,b),view.F)),w)
   quad(add(a,l),sub(a,l),sub(b,l),add(b,l),c,k)
 }
 function disk(o,x,y,c,k,j=1){
   const a=add(o,x),b=sub(o,x),l=add(b,y),r=sub(a,y)
   point(add(a,y),c,k,1,1,j);point(l,c,k,-1,1,j);point(r,c,k,1,-1,j)
   point(r,c,k,1,-1,j);point(l,c,k,-1,1,j);point(sub(b,y),c,k,-1,-1,j)
 }
 const glow=(o,r,c,k=1)=>disk(o,times(view.R,r),times(view.U,r),c,k,2)
 const ring=(o,i,h,w,c,k=1,steps=44)=>{
   let last=add(o,i)
   for(let j=1;j<=steps;j++){
     const a=j*TAU/steps,next=add(add(o,i,cos(a)),h,sin(a))
     line(last,next,w,c,k);last=next
   }
 }
 const around=(o,r,a,z=0)=>[o[0]+cos(a)*r,o[1]+sin(a)*r,o[2]+z]
 function lantern(o,r,shade,spin,low=false,lit=true){
   const row=low?[[-.58,.92],[-.42,1],[-.37,.82],[.47,.82],[.57,.95]]:
     [[-1.09,.56],[-.85,.77],[-.48,.96],[.42,1],[.95,.76],[1.08,.69]]
   const m=low?6:10
   for(let i=0;i<m;i++){
     const a=spin+TAU*i/m,b=spin+TAU*(i+1)/m
     const at=(j,t)=>around(o,r*row[j][1],t,r*row[j][0])
     for(let j=0;j<row.length-1;j++){
       const c=j===0||j===row.length-2?ink:times(blend(shade,light,lit?(j===2?.42:.11):.017),.86+.13*sin(a*2))
       quad(at(j,a),at(j,b),at(j+1,b),at(j+1,a),c)
       line(at(j,a),at(j+1,a),r*.014,ink)
     }
     tri(at(row.length-1,a),at(row.length-1,b),add(o,Z,r*(low?.55:1.09)),shade)
   }
   if(!low)line(add(o,Z,-r),add(o,Z,-1.76*r),r*.052,red)
 }
 function shade(o,r,a,night=false){
   const tip=add(o,Z,r*.34)
   for(let i=0;i<28;i++){
     const q=TAU*i/28+a,l=around(o,r,q),h=around(o,r,q+TAU/28)
     tri(l,h,tip,night?(i%2?[.053,.125,.72]:[.077,.33,1.26]):i%2?red:[1.11,.054,.13])
     if(night&&i%4===0)glow(l,.31,light,2.6)
     line(l,tip,.006*r,cream);line(l,h,.008*r,gold)
     line(blend(l,tip,.187),blend(h,tip,.187),.022*r,cream)
   }
   line(add(o,Z,-r*1.22),add(o,Z,r*.455),.016,ink)
 }
 function ribbon(o,w,d,c,wind){
   const down=add(o,[sin(wind)*d,.05,-cos(wind)*d])
   const width=[w*cos(wind),w*.61,w*sin(wind)]
   quad(add(o,width),sub(o,width),sub(down,width),add(down,width),c)
   line(add(down,width),sub(down,width),.009,gold)
   for(let i=2;i<6;i++)line(blend(o,down,i/8),blend(o,down,(i+.65)/8),.008,ink)
 }
 function chime(o,a,c){
   const base=add(o,Z,-.32)
   line(o,base,.0053,ink)
   for(let k=0;k<6;k++){
     const h=(k-1)*.257,z=k*.257
     for(let i=0;i<16;i++){
       const at=(u,j)=>around(base,.214*sin(u),TAU*j/16,.207*cos(u))
       quad(at(h,i),at(h,i+1),at(z,i+1),at(z,i),i===4||k===5?light:c,i===4?.64:.37)
     }
   }
   const lip=add(base,Z,.055)
   ring(lip,times(X,.206),times(Y,.206),.009,gold,.95,30)
   line(add(base,Z,.19),add(base,Z,-.174),.009,gold)
   ribbon(add(base,Z,-.17),.064,.369,c,a)
 }
 function shadows(w,h){
   if(view.mirror)return
   const o=add(w.p,Z,.025)
   const slope=(x,y,span)=>{
     const z=city.height(o[0]+x,o[1]+y)-city.height(o[0]-x,o[1]-y)
     return [x,y,clamp(z*.5,-span,span)]
   }
   disk(o,slope(.43,0,.193),slope(0,.43,.193),[.002,.003,.018],.49)
   for(const f of h.recital.feet){
     const [x,,z]=f.ankle,k=1-smooth(f.lift/92)
     const a=coords(o,h.yaw,z*.00192+.045,-x*.00192,f.floor*.00192)
     disk(a,sub(coords(a,h.yaw,.157),a),sub(coords(a,h.yaw,0,.079),a),[.001,.002,.012],.74*k)
   }
   flush(1)
 }

 function approach(w,t,lamps){
   // Follow the actual path around corners. The guidance is omitted
   // entirely from stills, even when the character is mid-stride.
   const pts=w.path
   if(pts){
     let offset=.61,total=0
     for(let i=1;i<pts.length&&total<26;i++){
       const p=pts[i-1],q=pts[i],l=flat(p,q)
       if(l<.00001)continue
       while(offset<l&&total+offset<26){
         const x=mix(p[0],q[0],offset/l),y=mix(p[1],q[1],offset/l)
         const o=[x,y,city.height(x,y)+.073]
         disk(o,times(X,.11),times(Y,.11),mint,.58+.25*sin(4*t-4*(total+offset)))
         offset+=.64
       }
       offset-=l;total+=l
     }
     const [x,y]=pts.at(-1)
     ring([x,y,city.height(x,y)+.054],times(X,.27),times(Y,.27),.016,mint,.83)
   }
   for(const s of w.spots){
     if(dist(w.p,s.p)>22||w.event?.spot.id===s.id)continue
     const o=add(s.p,Z,.062)
     const r=.445+.067*cos(t*2.35)
     ring(o,times(X,r),times(Y,r),.013,gold,.89)
     for(let i=0;i<6;i++)glow(around(o,r,TAU*i/6+.424*t,.04),.09,light,.82)
   }
   for(const [q,k] of lamps)glow(q,.38*k,gold,.54*k)
   flush(2)
 }
 function cloth(o,age,rnd,parasol,choice){
   const l=parasol?69:165
   for(let i=0;i<l;i++){
     const t=(age*.24+rnd())%1,a=rnd()*TAU,lift=4*(1-t)
     const r=.56+2.21*rnd()
     const b=a+t*1.6
     const x=add(around(o,r,b,lift+.073),X,.265*sin(age*3+a*6))
     const w=.015+.024*rnd(),rock=a*4+age*2.9
     const dx=[w*cos(rock),w*sin(rock),w*.39]
     const dy=[-dx[1]*1.5,dx[0]*1.5,w*sin(a+age*3.72)]
     const opacity=min(1,lift*2.89)
     if(!parasol&&choice===1&&i%5===0){
       // Six white petals around a small saffron centre.
       for(let j=0;j<6;j++){
         const a=rock+j*PI/3
         const v=add(times(view.R,cos(a)),view.U,sin(a))
         const h=add(times(view.U,cos(a)),view.R,-sin(a))
         disk(add(x,v,w*1.78),times(v,w*1.7),times(h,w*.99),[2.2,2.4,2.39],opacity)
       }
       disk(x,times(view.R,w*1.3),times(view.U,w*1.3),gold,opacity)
     }else{
       const colour=parasol?(choice===0?mint:gold):choice===1?cream:petals[i%3]
       quad(add(x,dy),add(x,dx),sub(x,dy),sub(x,dx),colour,opacity)
     }
   }
 }
 function fireworks(o,yaw,age,variant,choice){
   for(let j=0;j<5;j++){
     const z=age-(.55+j*1.134)
     if(z<0||z>2.5)continue
     const q=coords(o,yaw,6.2+j*.64,[2.72,-3.1,1.08,-2.64,0][j],.5)
     const high=[2.62,2.55,3.19,3.09,2.65][j]
     const colors=choice===0?[blue,[.86,1.74,2.41]]:choice===1?[pink,gold]:tones
     const c=times(colors[(j+variant)%colors.length],2.1)
     const top=add(q,Z,high)
     if(z<.5){
       const tip=add(q,Z,high*z*2)
       line(q,tip,.014,light,.6);glow(tip,.33,c)
       continue
     }
     const t=z-.5,a=(1-exp(-t*2.83)),k=1-smooth((t-.69)*.74)
     const rnd=random(j+32*variant)
     for(let i=0;i<116;i++){
       if(choice===0){
         const start=coords(top,yaw,rnd()*1.2,(rnd()-.5)*4.3,rnd()*2.6-1.2)
         const tip=coords(start,yaw,.5*t,-1.4*t,-2.46*t)
         const tail=coords(tip,yaw,0,.325,.58)
         line(tip,tail,.009,i%2?mint:light,k*.64)
         glow(tip,.174,i%2?c:light,k)
         continue
       }
       const az=rnd()*TAU,v=rnd()*2-1,d=Math.sqrt(1-v*v)
       const n=[cos(az)*d,sin(az)*d,v],r=1.12+rnd()*1.42
       const tip=add(add(top,n,a*r),Z,-.94*t*t)
       const tail=add(add(top,n,max(0,1-exp(-(t-.128)*2.83))*r),Z,-.94*(t-.128)**2)
       line(tip,tail,.018,c,k)
       glow(tip,.192+(1-a)*.163,i%5?c:light,k*1.47)
     }
   }
 }
 function burst(e){
   const {spot,age,from:o,yaw,count}=e,id=spot.id,rnd=random(171+count*9+spot.index*343)
   const r=times(sub(coords(o,yaw,0,1),o),1)
   const {choice}=e,picked=choice!=null,second=choice===1
   const C=picked?(second?pink:mint):tones[count%3]
   const k=smooth((age-.24)/.82)*(1-smooth((age-7.9)*.55))
   alpha=k
   if(!k){alpha=1;return}
   if(id==='glow'||id==='river'){
     const low=id==='river'
     for(let i=0;i<(low?12:8);i++){
       const pair=Math.floor(i/2),side=i%2?-1:1
       const t=age-.21-(second?pair:i)*(low?(picked?.71:.3):.46)
       if(t<0)break
       const drift=sin(i*2.714+age*.9)
       let q=low?[o[0]-side*(.72+.52*t)+.13*drift,o[1]-1.53-(i%3)*.63,.15+.023*drift]:
         coords(o,yaw,.62+.61*t,side*(.46+i*.284)+.196*drift,1.16+.56*t+.056*drift)
       if(picked&&low)q=[o[0]+.15+t*(second?.76:.8),o[1]-4.03+(second?side*.53:0)+.17*sin(2*t),.16+.023*drift]
       if(picked&&!low)q=coords(o,yaw,1.2+t*.51,second?side*(1.06+.41*cos(t*2.63)):.89+.55*sin(t*1.74),.89+.67*t)
       const color=second?(side>0?gold:blue):choice===0?(low?mint:gold):[gold,pink,cream][(count+i)%3]
       const size=(low?.204:.141)*smooth(t*3.34)
       if(size>.009){
         lantern(q,size,color,t*.27,low)
         if(low){
           if(picked){
             // A forked tail, a glint for the eye and a short wake.
             for(const s of [-1,1]){
               tri(add(q,X,-size*.6),add(q,[-1.84,s*.85,.63],size),add(q,X,-size*1.45),color)
               glow(add(q,[.48,s*.91,.17],size),size*.4,light,2)
             }
           }
           ring(add(q,Z,-.125),times(X,picked?.36:.35),times(Y,picked?.24:.35),.007,picked?color:gold,.73,24)
         }
       }
     }
     flush(1)
   }
   const center=coords(o,yaw,1.21,0,.04)
   if(id==='parasol'||id==='sakura'){
     if(id==='parasol')shade(coords(o,yaw,.697,.63,1.86+.12*sin(age*1.31)),.807*k,age*(choice===0?.87:second?-2.41:2.41),choice===0)
     cloth(o,age,rnd,id==='parasol',choice)
     flush(1)
   }
   if(id==='wish'||id==='chime'){
     const high=add(center,Z,id==='chime'?2.456:2.309),wide=id==='wish'?1.95:1.46
     line(add(high,r,-wide),add(high,r,wide),.012,ink)
     const n=id==='chime'||second?3:picked?5:9
     const color=i=>picked?(second?[pink,gold,light]:[mint,blue,light])[i%3]:tones[(i+count)%tones.length]
     for(let i=0;i<n;i++){
       const d=wide*(2*i/(n-1)-1)*.86,q=add(high,r,d)
       const a=sin(age*3+i*.436)*(.3+.41*exp(-age*.64))
       const c=color(i)
       if(n===3)chime(q,a,c)
       else{
         const tie=add(q,Z,-(.085+.13*rnd()))
         line(q,tie,.008,gold);ribbon(tie,.088,.48,c,a)
         if(picked)glow(tie,.268,light,2.55)
       }
     }
     flush(1)
     if(n===3)for(let i=0;i<n;i++){
       const q=add(add(high,r,wide*(i-1)*.86),Z,-.32)
       const note=second?[1.66,.62,0][i]:i*.4
       if(picked&&id==='chime'&&age<note)continue
       const t=picked&&id==='chime'?((age-note)*.84)%1:(age*.88+i*.528)%1,h=.213+.442*t
       const c=color(i)
       ring(q,times(r,h),times(Z,h),.011,c,.82*(1-t),48)
       glow(q,.38,c,.45+1.87*(1-t))
     }
   }
   if(id==='gate'){
     const base=add(center,Z,1.15)
     const end=smooth((age-.3)/1.27)
     for(let i=0;i<2;i++){
       const radius=1.32+i*.117
       const dot=t=>choice===0?
         add(add(base,r,-cos(t*.5)*1.32),Z,.81-(i?.7:1.18)*sin(t*.5)):
         add(add(base,Z,-cos(t)*radius),r,sin(t)*radius)
       let a=dot(0)
       for(let j=1;j<=96;j++){
         const b=dot(j/96*TAU*end)
         line(a,b,.014,i&&!second?mint:gold,.94)
         if(j%6===0)glow(b,.145,light)
         a=b
       }
       glow(a,.42,light)
     }
   }
   if(id==='fireworks')fireworks(o,yaw,age,count,choice)
   for(let i=0;i<58;i++){
     const t=(age*(.166+.136*rnd())+rnd())%1
     const q=around(o,.37+rnd()*1.74,rnd()*TAU+t*1.6,.06+t*2.26)
     glow(q,.056+.146*rnd(),i%2?C:light,.91*sin(t*PI)**2)
   }
   flush(2);alpha=1
 }
 // The gift remains by the north screen, including in photographs.
 function ikebana(){
   const o=[83.24,11.91,city.height(83.24,11.91)]
   const profile=[[0,.13],[.04,.14],[.06,.14],[.13,.185],[.29,.197],[.38,.147],[.42,.082],[.53,.069],[.54,.091],[.558,.091]]
   const wood=[.19,.052,.028],ceramic=[.058,.234,.285]
   for(let j=0;j<24;j++){
     const a=j*TAU/24,b=a+TAU/24
     const pt=(i,q)=>around(o,profile[i][1],q,profile[i][0])
     for(let i=1;i<profile.length;i++){
       const c=i===2||i===9?gold:i===6?cream:ceramic
       quad(pt(i-1,a),pt(i-1,b),pt(i,b),pt(i,a),times(c,.66+.32*sin(a-1)+.15*cos(i*.72)))
     }
     tri(pt(9,a),pt(9,b),add(o,Z,.55),ink)
   }
   const rnd=random(2026)
   function spray(p,q,n){
     line(p,q,.009+n*.004,wood)
     if(n){
       for(const sign of [-1,1]){
         const dx=(.15+.26*rnd())*sign
         spray(q,add(q,[dx,(rnd()-.5)*.37,.09+.28*rnd()]),n-1)
       }
     }
     for(let j=0;j<(n?4:9);j++){
       const bud=around(blend(p,q,.24+.76*rnd()),.016+.046*rnd(),rnd()*TAU,.05*rnd())
       const scale=.014+.022*rnd(),spin=rnd()*TAU
       for(let k=0;k<5;k++){
         const a=k*TAU/5+spin,c=petals[(j+k)%3]
         const v=[cos(a)*scale,.33*scale,sin(a)*scale],u=[-v[2]*.51,0,v[0]*.51]
         quad(bud,add(add(bud,v,.64),u),add(bud,v,1.25),sub(add(bud,v,.64),u),c)
       }
       disk(bud,times(X,.008),times(Z,.008),gold,1,0)
     }
   }
   const root=add(o,Z,.51),top=add(root,[-.09,0,.32])
   line(root,top,.023,wood)
   spray(top,add(top,[-.19,.04,.26]),2)
   spray(blend(root,top,.44),add(top,[.33,-.14,.09]),1)
   flush(0)
   disk(add(o,Z,.012),times(X,.38),times(Y,.27),ink,.57)
   flush(1)
 }
 const paint=passageFX({line,glow,disk,quad,ring,around,flush})
 const journey=homewardLights({lantern,chime,glow,line,ring,ribbon,tri,flush})
 return function draw(s,frame,t){
   const {walk,photo,hero}=frame
   if(!walk&&!frame.event)return
   view=s;n=0;alpha=1
   g.useProgram(p);g.uniformMatrix4fv(u.vp,false,s.VP)
   g.disable(g.CULL_FACE);g.enable(g.DEPTH_TEST)
   if(!walk){
     burst(frame.event)
     g.depthMask(true);g.disable(g.BLEND);g.bindVertexArray(null)
     return
   }
   if(walk.flowers&&flat(walk.p,[83.24,11.91])<28)ikebana()
   teaScene({walk,city,t,chime,glow,line,ring,flush,quad,disk})
   if(!walk.audition&&!photo?.landscape)shadows(walk,hero)
   pier({walk,t,city,line,quad,lantern,glow,flush})
   if(!s.mirror&&walk.figures?.length){
     for(const i of walk.figures){
       const h=city.height(i.x,i.y)
       if(Math.abs(i.z-h)>.13||flat(walk.p,[i.x,i.y])>24)continue
       const o=[i.x,i.y,h+.018],size=clamp(i.size,.3,3)
       if(i.body3D){
         disk(o,times(X,size*.21),times(Y,size*.125),[.004,.004,.016],i.feet?.34:.24)
         for(const foot of i.feet||[]){
           const a=foot.yaw,c=cos(a),v=sin(a),depth=1-smooth(foot.lift/(size*.045))
           const sole=[foot.x+.04*v,foot.y+.04*c,foot.z+.023]
           disk(sole,[.064*c,-.064*v,0],[.115*v,.115*c,0],[.003,.003,.014],.14+.69*depth)
         }
         continue
       }
       const stance=i.rhythm?.stance,ink=[.004,.004,.016]
       const stride=stance&&!i.glide&&walkPose(i,frame.cam)
       disk(o,times(X,.24*size),times(Y,.14*size),ink,(stride?.28:.52)*(i.rhythm?.passage?.visibility??1))
       if(stride){
         const yaw=i.yaw??frame.cam.yaw
         for(const [k,f] of i.rhythm.feet.entries()){
           const x=stance[k]*size*(1-stride.legs[k].gather)
           const pt=coords([f.x,f.y,f.z+.022],yaw,0,x)
           const contact=1-smooth(f.lift/(size*.05))
           disk(pt,times(X,.067*size),times(Y,.062*size),ink,.14+.57*contact)
         }
       }
     }
     flush(1)
     for(const i of walk.figures){
       if(i.rhythm?.passage&&flat(walk.p,[i.x,i.y])<24)paint(i,s)
     }
   }
   if(!photo){
     const eye=frame.cam.p,lamps=[]
     const dx=eye[0]-walk.p[0],dy=eye[1]-walk.p[1],d=max(.01,flat(eye,walk.p))
     for(const spot of walk.spots){
       if(spot.id===walk.event?.spot.id||dist(spot.p,walk.p)>22)continue
       const o=coords(spot.p,spot.yaw,.13,.76,1.04+.058*sin(1.6*t))
       // A foreground guide must not cover the pilot as the camera swings
       // across a landmark. Retain the floor ring and the interaction target.
       const x=o[0]-walk.p[0],y=o[1]-walk.p[1]
       const depth=(x*dx+y*dy)/d,offset=Math.abs(x*dy-y*dx)/d
       const k=1-smooth((depth+.24)/.29)*(1-smooth((offset-.41)/.29))
       if(k<.035)continue
       lamps.push([o,k])
       lantern(o,.119*k,gold,t*.46)
     }
     flush(0);approach(walk,t,lamps)
   }
   if(walk.journey&&!walk.audition)journey(walk,hero,t,photo,s.mirror)
   if(walk.event)burst(walk.event)
   g.depthMask(true);g.disable(g.BLEND);g.bindVertexArray(null)
 }
}
