// Coloured ribbons and glitter are drawn in the same linear HDR pass as the bay.
import {shader} from './pilot.js'
import {clamp,smooth,norm,unit,add,sub,blend,position,coords,dist,random} from './sim.js'
import {cross,times,TAU} from './ornaments.js'
const sunny=[3.6,1.76,.26],peach=[2.9,.46,1.22],cool=[.06,2.39,3.65],ice=[1.56,3.18,4.2],hot=[4.2,.09,.17]
const hue={feather:cool,rise:[1.56,.93,3.62],comet:sunny,tide:[.07,1.56,3.93],curl:peach,lotus:[2.6,.56,2.5],
  boost:cool,spring:peach,magnet:sunny,bell:sunny,goal:[3.8,2.7,.92]}
const vert=[
 'layout(location=0) in vec3 p;',
 'layout(location=1) in vec3 tint;',
 'layout(location=2) in vec3 attr;',
 'uniform mat4 vp;',
 'out vec4 col;out vec2 uv;',
 'void main(){gl_Position=vp*vec4(p,1.);col=vec4(tint,attr.x);uv=attr.yz;}'
].join('\n')
const frag=[
 'in vec4 col;in vec2 uv;',
 'layout(location=0) out vec4 glow;',
 'void main(){vec2 p=abs(uv);float k;',
 // A negative V selects a four-pointed star. Its dark core must
 // occlude even a bright lantern, unlike an additive spark.
 // The gathering orb is a depth-tested additive light with a bright limb.
 'if(uv.y<-10.){',
 '  p.y=abs(uv.y+12.);float d=length(p);',
 '  float core=1.-smoothstep(.26,.68,d);',
 '  float rim=1.-smoothstep(.0,.064,abs(d-.667));',
 '  vec3 tint=mix(vec3(2.13,.29,.43),col.rgb,1.-smoothstep(.38,.76,d));',
 '  glow=vec4(tint+vec3(1.7,2.,2.53)*core,col.a*(.52*core+.79*rim+.31*exp(-d*d*3.)));return;',
 '}',
 'if(uv.y<-2.){',
 '  bool dark=uv.y>-6.;p.y=abs(uv.y+(dark?4.:8.));',
 '  float d=sqrt(p.x)+sqrt(p.y);float w=clamp(.51*fwidth(d),.014,.125);',
 '  float cover=1.-smoothstep(1.-w,1.+w,d);',
 '  float rim=smoothstep(.76-w,.76+w,d);',
 '  vec3 inside=dark?vec3(.053,.017,.157):vec3(3.,2.4,1.56);',
 '  vec3 tint=mix(inside,col.rgb,rim);',
 '  float glint=exp(-dot(p,p)*9.)*(dark?.098:.38);',
 '  glow=vec4((tint*cover+col.rgb*glint)*col.a,col.a*cover);return;',
 '}',
 'if(uv.y>1.5){k=pow(max(0.,1.-p.x),2.8)+.41*smoothstep(.92,1.,1.-p.x);}',
 'else{float d=length(p);k=.15*pow(max(0.,1.-d),2.)+pow(max(0.,1.-d-4.8*sqrt(p.x*p.y)),1.3);k+=.98*exp(-d*d*105.);}',
 'glow=vec4(col.rgb,k*col.a);}'
].join('\n')
export function pathLights(g){
 const {p,u}=shader(g,vert,frag),v=g.createBuffer(),vao=g.createVertexArray()
 const arr=new Float32Array(54000*9)
 g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,v);g.bufferData(g.ARRAY_BUFFER,arr.byteLength,g.DYNAMIC_DRAW)
 for(let j=0;j<3;j++){g.enableVertexAttribArray(j);g.vertexAttribPointer(j,3,g.FLOAT,false,36,j*12)}
 g.bindVertexArray(null)
 let cursor=0,s
 function vertex(vec,c,a,x,y){
   arr[cursor++]=vec[0];arr[cursor++]=vec[1];arr[cursor++]=vec[2]
   arr[cursor++]=c[0];arr[cursor++]=c[1];arr[cursor++]=c[2]
   arr[cursor++]=a;arr[cursor++]=x;arr[cursor++]=y
 }
 function spark(center,scale,c,a=1,offset=0){
   if(scale<.002||a<.001)return
   const x=times(s.R,scale),y=times(s.U,scale)
   const A=add(sub(center,x),y),B=add(add(center,x),y),C=sub(sub(center,x),y),D=sub(add(center,x),y)
   vertex(A,c,a,-1,offset+1);vertex(B,c,a,1,offset+1);vertex(C,c,a,-1,offset-1)
   vertex(D,c,a,1,offset-1);vertex(C,c,a,-1,offset-1);vertex(B,c,a,1,offset+1)
 }
 function ribbon(length,steps,point,width,color,strength=1){
   if(length<.028)return
   const pts=[]
   for(let j=0;j<=steps;j++)pts.push(point(length*j/steps,j/steps))
   let left,right,prev,c0
   for(let j=0;j<=steps;j++){
     const d=j/steps,k=pts[j],w=typeof width==='number'?width:width(d)
     const tangent=sub(pts[Math.min(j+1,steps)],pts[Math.max(0,j-1)])
     const edge=unit(cross(tangent,sub(k,s.eye)))
     const A=add(k,edge,-w),B=add(k,edge,w)
     const a=typeof strength==='number'?strength:strength(d),c=typeof color==='function'?color(d):color
     if(j>0){
       vertex(left,c0,prev,-1,2);vertex(right,c0,prev,1,2);vertex(A,c,a,-1,2)
       vertex(A,c,a,-1,2);vertex(right,c0,prev,1,2);vertex(B,c,a,1,2)
     }
     left=A;right=B;prev=a;c0=c
   }
 }
 function ring(pos,r,c,a,w,horizontal=false){
   ribbon(TAU,56,k=>add(add(pos,horizontal?[1,0,0]:s.R,Math.cos(k)*r),horizontal?[0,1,0]:s.U,Math.sin(k)*r),w,c,a)
 }
 function lights(view,f,t){
   cursor=0;s=view
   const {hero:h,route:r,travel,elapsed,plan,board,found,pops,overview}=f
   const nowColor=hue[r.move.card]
   const wide=overview?1.66:1
   if(!s.mirror){
     if(f.baseline&&f.baseline.total>.18&&r.move.device!=='magnet'){
       const ref=f.baseline
       const d0=Math.min(r.mechanism?.d??ref.total,ref.total)
       for(let k=d0;k<ref.total;k+=.74){
         ribbon(Math.min(.39,ref.total-k),4,d=>position(ref,k+d),.067*wide,[2.45,2.26,2.8],.84)
       }
       ring(ref.after.p,.24,[2.45,2.26,2.8],.86,.08)
     }
     for(const part of plan){
       const upcoming=part===r,first=upcoming&&travel?elapsed:0,length=part.total-first,m=part.mechanism
       const c=hue[part.move.card]
       const color=x=>part.blocked&&length*(1-x)<1.4?hot:m&&first+x*length>=m.d?hue[m.id]:c
       const fade=(upcoming?1:.44)*(travel?.64:1)
       ribbon(length,84,d=>position(part,d+first),.092*wide,color,fade)
       for(let j=0;j<length;j+=1.46){
         const q=(j+t*2.45%1.46)
         if(q>=length)break
         const at=position(part,q+first)
         spark(at,.21*wide,ice,.9*fade)
       }
       if(m&&m.d>first){
         for(let i=0;i<8;i++){
           const a=i*Math.PI*.25+t*(m.id==='spring'?1.76:.98),v=m.id==='boost'?1.66:m.id==='magnet'?1.33:1.18
           const j=m.id==='spring'?coords(m.p,a*57.29578,v,0,-.59+Math.sin(a*3)*.36):coords(m.p,part.move.yaw,0,v*Math.cos(a),v*Math.sin(a))
           spark(j,.26,hue[m.id],.88)
         }
         if(m.id==='magnet'&&!travel){
           ring(m.p,6,sunny,.29,.073,true)
           for(const ev of part.events)if(ev.magnetic){
             const q=board.bells[ev.id].p
             ribbon(1,22,x=>add(blend(q,m.p,x),[0,0,Math.sin(Math.PI*x)*1.1]),.08,sunny,.61)
           }
         }
       }
     }
   }
   const stop=!f.free&&board.stops[f.reached]
   if(stop&&!f.trial){
     for(let j=0;j<18;j++){
       const a=j*TAU/18+t*.4
       spark(coords(stop.p,stop.yaw,0,Math.cos(a)*3.49,Math.sin(a)*3.49),.67,sunny,.79)
     }
   }
   if(!f.free)for(const b of board.bells)if(!found.includes(b.id)){
     const d=dist(s.eye,b.p)
     if(d<1.4)continue
     const tr=r.hits.includes(b.id)
     if(!tr&&d>30&&!overview)continue
     spark(b.p,tr?.88:.44,sunny,tr?.25:.12)
     const j=t*1.4+b.id*1.75
     for(const k of [1,-1]){
       const pos=add(add(b.p,s.R,Math.sin(j)*.83*k),s.U,Math.cos(j)*.83*k)
       spark(pos,.16+Math.cos(j)*.05,tr?ice:sunny,.81)
     }
     if(tr&&!s.mirror)ring(b.p,.68+.09*Math.sin(t*3.8),ice,.6,.045*wide)
   }
   if(travel&&h.flight>0){
     // Keep the old ribbon until its last metres leave the new card.
     // Build up the light behind the boots so it doesn't wash out the pose.
     const prev=f.trailFrom,L=Math.min(elapsed+(prev?.total||0),5.45)
     const along=d=>d>elapsed&&prev?position(prev,prev.total+elapsed-d):position(r,elapsed-d)
     const tick=h.poseTime??t
     const fade=x=>h.flight*smooth((x*L-.34)/.85)*(1-x)
     const tint=x=>prev?blend(hue[prev.move.card],nowColor,smooth((elapsed-x*L+.36)/.72)):nowColor
     for(const k of [-1,1]){
       const tail=(d,x)=>coords(along(d),h.yaw,0,k*(.29+.31*x+Math.sin(x*4+tick*6)*.08),-.34+.15*Math.sin(tick*6-x*7))
       ribbon(L,37,tail,x=>.106*(1-x*.9),k>0?tint:peach,x=>fade(x)*.78)
       for(let j=0;j<13;j++){
         const q=(tick*1.45+j/13)%1
         if(fade(q)>.015)spark(tail(q*L,q),.18*(1-q),ice,fade(q)*.83)
       }
       if(h.p[2]<1.91){
         ribbon(L,35,(d,q)=>{
           const p=coords(along(d),h.yaw,0,k*(.27+q*1.21))
           p[2]=.112+.056*Math.sin(q*5)
           return p
         },.18,ice,x=>clamp(1.91-h.p[2],0,1)*fade(x)*.89)
       }
     }
   }
   for(const pop of pops){
     const goal=pop.kind==='goal',life=(t-pop.t)/(goal?2.6:1.05),rnd=random(pop.id+1707)
     if(life>=1||life<0)continue
     const c=hue[pop.kind]||sunny
     ring(pop.p,(goal?5:2.4)*(1-(1-life)**3),c,(1-life)**2,.078)
     const n=goal?133:26
     for(let j=0;j<n;j++){
       const theta=rnd()*TAU,y=rnd()*2-1,v=Math.sqrt(1-y*y)
       const distance=(goal?9:2.56)*(.29+.71*rnd())*Math.pow(life,.69)
       const q=add(pop.p,[v*Math.cos(theta),v*Math.sin(theta),y],distance)
       q[2]+=life*(1-life)*1.8-life*life*.78
       spark(q,(.23+.47*rnd())*(1-life*.75),j%4===0?peach:j%4===1?ice:c,1-life)
     }
   }
   flush(false)
 }
 // Both effects use the existing HDR/depth pass, buffer and program.
 lights.cast=(view,draw)=>{
   cursor=0;s=view
   const stars=[]
   draw({ribbon,spark,ring,star:(...args)=>stars.push(args),
     orb:(pos,r,c,a)=>spark(pos,r*1.51,c,a,-12)})
   flush(false)
   cursor=0
   for(const args of stars)spark(...args)
   flush(true)
 }
 return lights
 function flush(opaque){
   if(!cursor)return
   if(cursor>arr.length)throw Error('光效粒子超出容量')
   g.depthMask(false);g.enable(g.BLEND);g.blendEquation(g.FUNC_ADD);g.blendFunc(opaque?g.ONE:g.SRC_ALPHA,opaque?g.ONE_MINUS_SRC_ALPHA:g.ONE)
   g.useProgram(p);g.uniformMatrix4fv(u.vp,false,s.VP)
   g.bindVertexArray(vao);g.bindBuffer(g.ARRAY_BUFFER,v)
   g.bufferSubData(g.ARRAY_BUFFER,0,arr,0,cursor)
   g.drawArrays(g.TRIANGLES,0,cursor/9)
   g.disable(g.BLEND);g.depthMask(true);g.bindVertexArray(null)
 }
}
