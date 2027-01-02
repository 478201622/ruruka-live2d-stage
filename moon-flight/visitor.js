// A trial can hand the same VAO and texture to a single invited visitor.
// Both share the scene context and release resources together on departure.
import {shader} from './pilot.js'
import {angle,rad} from './sim.js'
import {animate,visitors,receive} from './visitor-motion.js'
import {pinwheel} from './pinwheel.js'

const vertex=`
layout(location=0) in vec3 point;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 texturePoint;
layout(location=3) in vec4 weights;
layout(location=4) in vec3 blink;
layout(location=5) in vec3 joy;
layout(location=6) in vec4 joints;
uniform mat4 vp, pose[40];
uniform vec2 face;
uniform vec3 origin;
uniform mat3 axes;
uniform float height;
out vec3 world, n;
out vec2 uv;
void main(){
 ivec4 j=ivec4(joints);
 mat4 skin=pose[j.x]*weights.x+pose[j.y]*weights.y+pose[j.z]*weights.z+pose[j.w]*weights.w;
 vec4 v=skin*vec4(point+blink*face.x+joy*face.y,1.);
 n=normalize(axes*mat3(skin)*normal);
 uv=texturePoint;
 world=origin+axes*(v.xyz*height);
 gl_Position=vp*vec4(world,1.);
}`
const fragment=`
in vec3 world, n;
in vec2 uv;
uniform sampler2D atlas;
uniform vec3 eye;
layout(location=0) out vec4 color;
layout(location=1) out vec4 material;
void main(){
 vec4 texel=texture(atlas,uv);
 if(texel.a<.45)discard;
 vec3 normal=normalize(n),view=normalize(eye-world);
 float front=dot(normal,view);
 float rim=pow(clamp(1.-abs(front),0.,1.),3.);
 vec3 light=normalize(vec3(-.43,-.46,.85));
 float key=smoothstep(-.18,.38,dot(normal,light));
 float back=max(0.,dot(normal,normalize(vec3(.74,.58,.34))));
 vec3 illumination=mix(vec3(.54,.56,.79),vec3(1.12,1.04,1.),key);
 vec3 albedo=pow(max(texel.rgb,vec3(0.)),vec3(2.2));
 vec3 lit=albedo*illumination+vec3(.16,.206,.38)*rim*(.21+1.9*back);
 color=vec4(lit,1.);
 material=vec4(0.,1.,0.,1.);
}`

export function decodeVRM(bytes,key){
 const headerSize=new DataView(bytes).getUint32(0,true)
 const info=JSON.parse(new TextDecoder().decode(new Uint8Array(bytes,4,headerSize)))
 const {bones,nv,ni}=info
 if(info.key!==key||![1,2].includes(info.version)||bones.length>40||!nv||nv>65535||!ni||ni%3)throw Error('试演文件版本不符')
 const packed=info.version===2
 if(packed&&(info.scales?.length!==6||!info.scales.every(x=>x>0&&x<=2)||info.parts.reduce((a,b)=>a+b,0)!==ni))
   throw Error('试演文件数据不完整')
 const rest=Object.fromEntries(bones.map(b=>[b.name,b.p]))
 let offset=headerSize+4
 const attributes=[3,3,2,4,3,3,4].map((width,k)=>{
   const Type=k===6?Uint8Array:packed?Int16Array:Float32Array
   const src=new Type(bytes,offset,width*nv)
   offset+=src.byteLength
   if(Type!==Int16Array)return {width,data:src}
   const scale=info.scales[k]/32767,data=new Float32Array(src.length)
   for(let j=0;j<src.length;j++)data[j]=src[j]*scale
   if(k===3)for(let j=0;j<data.length;j+=4){
     const sum=data[j]+data[j+1]+data[j+2]+data[j+3]
     if(!(sum>.999&&sum<1.001))throw Error('试演文件蒙皮权重异常')
     for(let n=j;n<j+4;n++)data[n]/=sum
   }
   return {width,data}
 })
 const indices=new Uint16Array(bytes,offset,ni)
 const atlas=new Uint8Array(bytes,offset+indices.byteLength)
 return {...info,attributes,indices,atlas,rest,matrices:new Float32Array(bones.length*16)}
}

function upload(g,rig,image){
 const {p,u}=shader(g,vertex,fragment)
 const vao=g.createVertexArray(),atlas=g.createTexture(),buffers=[]
 function bind(target,data){
   const b=g.createBuffer()
   buffers.push(b);g.bindBuffer(target,b);g.bufferData(target,data,g.STATIC_DRAW)
 }
 function dispose(){
   for(const b of buffers)g.deleteBuffer(b)
   g.deleteTexture(atlas);g.deleteVertexArray(vao);g.deleteProgram(p)
 }
 try{
   g.bindVertexArray(vao)
   rig.attributes.forEach(({data,width},j)=>{
     bind(g.ARRAY_BUFFER,data)
     g.enableVertexAttribArray(j)
     g.vertexAttribPointer(j,width,j===6?g.UNSIGNED_BYTE:g.FLOAT,false,0,0)
   })
   bind(g.ELEMENT_ARRAY_BUFFER,rig.indices)
   g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,atlas)
   g.texImage2D(g.TEXTURE_2D,0,g.RGBA,g.RGBA,g.UNSIGNED_BYTE,image)
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR)
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,g.LINEAR)
   g.generateMipmap(g.TEXTURE_2D)
 }catch(e){dispose();throw e}
 finally{g.bindVertexArray(null);g.bindBuffer(g.ARRAY_BUFFER,null);g.bindTexture(g.TEXTURE_2D,null)}
 function draw(s,f,i,face,matrices=rig.matrices){
   const yaw=i.yaw*rad,c=Math.cos(yaw),d=Math.sin(yaw)
   g.useProgram(p)
   g.uniformMatrix4fv(u.vp,false,s.VP);g.uniformMatrix4fv(u.pose,false,matrices)
   g.uniformMatrix3fv(u.axes,false,[c,-d,0,0,0,1,-d,-c,0])
   g.uniform3f(u.origin,i.x,i.y,i.z);g.uniform1f(u.height,i.size)
   g.uniform3fv(u.eye,f.cam.p);g.uniform2fv(u.face,face)
   g.activeTexture(g.TEXTURE0);g.bindTexture(g.TEXTURE_2D,atlas);g.uniform1i(u.atlas,0)
   g.bindVertexArray(vao)
   g.enable(g.DEPTH_TEST);g.depthMask(true);g.disable(g.CULL_FACE);g.disable(g.BLEND)
   g.drawElements(g.TRIANGLES,rig.ni,g.UNSIGNED_SHORT,0)
   g.bindVertexArray(null);g.bindTexture(g.TEXTURE_2D,null)
 }
 return {draw,dispose}
}

export async function visitor(g,city,key,signal){
 if(!Object.hasOwn(visitors,key))throw Error('请选择试演旅客')
 const response=await fetch('./visitors/'+key+'.bin',{signal})
 if(!response.ok)throw Error('本地试演资源缺失')
 const rig=decodeVRM(await response.arrayBuffer(),key),spec=visitors[key]
 const image=await createImageBitmap(new Blob([rig.atlas],{type:'image/webp'}))
 let mesh
 try{signal?.throwIfAborted();mesh=upload(g,rig,image)}finally{image.close()}
 const actor={id:'vrm.'+key,role:'guest',body3D:key,size:spec.size,name:spec.name,label:spec.name}
 let spot,phase,time,face,meeting,wheel,portrait
 function update(){face=animate(rig,actor,spot,city,phase,time,actor.route)}
 return {
   actor,
   dispose(){mesh.dispose();wheel?.dispose()},
   meet(at){
     spot=at
     actor.paused=false
     actor.landmark=at.id;actor.meeting=at
     meeting=receive(rig,actor,spot,city)
   },
   souvenir(on){
     actor.carries=!!(on&&actor.street)
     if(on&&!wheel)wheel=pinwheel(g,key)
     if(!on&&wheel){wheel.dispose();wheel=null}
   },
   react(type){
     meeting?.react(type)
     if(type==='gift'||type==='show')wheel?.boost()
   },
   start(at,stride,route,reset){
     if(reset||spot!==at||route!==actor.route){phase=0;time=0;actor.paused=false}
     spot=at;actor.stride=stride;actor.route=route
     update()
   },
   step(dt,player){
     if(actor.paused||dt<=0)return
     if(meeting){
       meeting.step(dt,player);wheel?.step(dt)
       return
     }
     time+=dt
     phase+=dt*spec.tempo/{natural:.51,quiet:.64,spring:.399}[actor.stride]
     update()
   },
   pose(f){
     const duet=actor.companion&&f.walk?.duet?.id===actor.id&&f.walk.duet
     if(duet?.roofPair)return actor
     const guest=f.party?.guests.find(q=>q.id===key)
     if(guest&&!duet&&!f.walk.streetPortrait){
       if(Math.hypot(f.walk.p[0]-guest.seat.base[0],f.walk.p[1]-guest.seat.base[1])<.63)return null
       portrait??={...rig,matrices:new Float32Array(rig.matrices.length)}
       const t=f.party.clock+guest.delay+(f.photo?.drift||0),speaking=f.party.line?.id===key
       const at=guest.seat,model={...actor,partySeat:at,companion:false,hello:0,gift:0,show:0,carries:false,
         look:.23*Math.sin(t*.85)+.09*Math.sin(t*.4),joy:speaking?.72:.19}
       if(f.loop?.together){
         model.teaTime=f.loop.teaTime
         model.look+=.88
         model.joy=.51+.25*Math.cos(t*1.2)
       }
       portrait.face=animate(portrait,model,{p:at.base,yaw:at.yaw},city,3,t,'meet')
       return model
     }
     if(actor.street&&f.photo&&!f.photo.landscape&&(duet||f.walk?.streetPortrait===key)){
       // Keep portrait posing off the live skeleton so leaving the finder
       // restores the exact street pose, including any step in progress.
       portrait??={...rig,matrices:new Float32Array(rig.matrices.length)}
       const at=duet||actor
        const p=[at.x,at.y,at.z],yaw=angle(p,f.cam.p)
       const model={...actor,look:0,hello:duet&&!actor.keepsake?.88:0,gift:0,joy:.84,show:actor.keepsake?1:0}
       if(duet?.keepsakeB)Object.assign(model,{hello:.12,gift:.35,joy:1,show:1,keepsakeB:true})
       if(key==='megan_fox')model.echo=duet?.keepsakeB?'rally':'wave'
       portrait.face=animate(portrait,model,{p,yaw},city,3,.57+(f.photo.drift||0),'meet')
       return model
     }
     return actor
   },
   draw(s,f,model=actor){
     const expression=model===actor?(meeting?meeting.face:face):portrait.face
     // These two travelling rigs expose blink and joy. Keep the blink and
     // accent the smile while the guest's own recorded line is playing.
     const speaking=f.guestVoice?.key===key
     const facePose=speaking?[expression[0],(1-expression[0])*(f.guestVoice.open?.88:.64)]:expression
     mesh.draw(s,f,model,facePose,model===actor?rig.matrices:portrait.matrices)
     if(wheel&&!model.partySeat)wheel.draw(s,model.street?{wind:model.palm,yaw:model.yaw,held:true}:spot)
   }
 }
}
