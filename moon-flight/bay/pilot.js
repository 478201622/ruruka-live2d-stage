import {bootSource,bootUniforms} from './water3d-feet.js'
import {flightPose} from './flight.js'
import {localAction} from './perform.js'
// Rigid glTF parts share one vertex layout. The veil and its opaque
// trim use separate index ranges on the same articulated head joint.
import {clamp,rad,smooth} from './sim.js'
export const identity=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1])
export function matrix(x,y,z,p){
 return new Float32Array([...x,0,...y,0,...z,0,...p,1])
}
export function transform(a,b){
 const out=new Float32Array(16)
 for(let j=0;j<16;j+=4)for(let i=0;i<4;i++)out[j+i]=a[i]*b[j]+a[i+4]*b[j+1]+a[i+8]*b[j+2]+a[i+12]*b[j+3]
 return out
}
export function rigid(p,x=0,y=0,z=0){
 const a=Math.cos(x),b=Math.sin(x),c=Math.cos(y),d=Math.sin(y),e=Math.cos(z),f=Math.sin(z)
 return matrix([c*e,c*f,-d],[b*d*e-a*f,b*d*f+a*e,b*c],[a*d*e+b*f,a*d*f-b*e,a*c],p)
}
export function shader(g,vs,fs){
 const p=g.createProgram()
 for(const [type,s] of [[g.VERTEX_SHADER,vs],[g.FRAGMENT_SHADER,fs]]){
   const h=g.createShader(type)
   g.shaderSource(h,'#version 300 es\nprecision highp float;\n'+s)
   g.compileShader(h)
   if(!g.getShaderParameter(h,g.COMPILE_STATUS))throw new Error(g.getShaderInfoLog(h))
   g.attachShader(p,h);g.deleteShader(h)
 }
 g.linkProgram(p)
 if(!g.getProgramParameter(p,g.LINK_STATUS))throw new Error(g.getProgramInfoLog(p))
 const u={}
 for(let i=0;i<g.getProgramParameter(p,g.ACTIVE_UNIFORMS);i++){
   const name=g.getActiveUniform(p,i).name
   u[name.replace('[0]','')]=g.getUniformLocation(p,name)
 }
 return {p,u}
}
// The face is an angled shell. Its cheeks and outer lashes recede relative
// to the chin and nose. At a low camera those depths flatten the jaw line.
// Use the ray to the face in the *posed* head basis, including roll/flight.
// Orthographic inspection has parallel rays. Taper off before profile.
export function lowAngleWeight(h,eye,ortho){
 const ray=ortho?[0,0,1]:eye.map((v,i)=>v-h[i+12]-.00192*(54*h[i+4]+32*h[i+8]))
 const dot=i=>ray[0]*h[i]+ray[1]*h[i+1]+ray[2]*h[i+2]
 const y=dot(4)
 if(y>=0)return 0
 const z=dot(8)
 if(z<=0)return 0
 const span=Math.hypot(dot(0),z),len=Math.hypot(span,y)
 return smooth((-y/len-.043)/.62)*smooth((z/span-.15)/.78)*smooth(span/len/.55)
}

const vert=[
 'layout(location=0) in vec3 coord;',
 'layout(location=1) in vec3 norm;',
 'layout(location=2) in vec4 paint;',
 'layout(location=3) in vec2 style;',
 'layout(location=4) in float joint;',
 'layout(location=5) in vec3 closed;',
 'layout(location=6) in vec3 reachNormal;',
 bootSource,'uniform float reach;uniform vec4 gesture;uniform ivec4 hands;',
 'uniform ivec3 armParts;',
 'uniform vec3 skirt;',
 'uniform float seated;',
 'uniform vec3 restSurface;',
 'uniform vec4 lapFold;',
 'uniform float paperSeat;',
 'uniform float puff;',
 'uniform vec4 bench;',
 'uniform vec2 seatForward;',
 'uniform ivec3 faceParts;',
 'uniform vec4 drape;',
 'uniform vec3 trail;',
 'uniform float below,smile;',
 'uniform int sideJoint;',
 'uniform ivec2 cardSpan;',
 'uniform vec2 spindle;',
 'uniform float spin;',
 'out float shaftX;',
 'uniform float blink;',
 'uniform mat4 vp,model,part[56];',
 'uniform vec3 eye;',
 'uniform float stroke;',
 'uniform int orthogonal;',
 'out vec3 base,N,V;out vec2 irisUV;',
 'out float fiber;',
 'flat out float kind;',
 'void main(){',
 '  int j=int(joint+.5);mat4 g=model*part[j];',
 '  shaftX=j==sideJoint?coord.x:0.;',
 '  irisUV=vec2(abs(coord.x)/.00192,-coord.y/.00192+159.85);',
 '  bool arm=j==armParts.x||j==armParts.y||j==armParts.z;',
 '  float weight=arm?reach:(style.x==9.?0.:blink);',
 '  bool cloth=joint>=skirt.x&&joint<=skirt.y;',
 '  if(cloth)weight=skirt.z;',
 '  bool R=j>=hands.x&&j<hands.x+5,L=j>=hands.y&&j<hands.y+5;if(R||L)weight=j==hands.z?gesture.x:j==hands.w?gesture.y:R?gesture.z:gesture.w;vec3 bootPosition=coord,bootNormal=norm;bendBoot(j,bootPosition,bootNormal);vec4 local=vec4(bootPosition+closed*weight,1.);',
 '  vec3 normal=cloth?norm+reachNormal*weight:bootNormal+reachNormal*((R||L)?weight:reach);',
 // The skirt, petals and train share a waist origin. Rest the front folds
 // across the thighs and let the long train fall behind the seat edge.
 '  if(cloth&&seated>0.){',
 '    vec3 p=local.xyz/.00192;',
 '    float down=max(0.,-p.y);',
 '    float front=smoothstep(-48.,86.,p.z);',
 '    float sweep=smoothstep(17.,146.,down);',
 '    float rear=(1.-front)*smoothstep(22.,146.,down);',
 '    p.z+=front*.56*max(0.,down-14.)-rear*max(0.,p.z+186.)*.94;',
 '    p.z-=max(0.,p.z-224.)*.83;',
 '    float lap=smoothstep(-24.,127.,p.z);',
 '    float edge=smoothstep(191.,241.,p.z);',
 '    float support=(1.-smoothstep(126.,181.,-p.z))*(1.-.54*edge);',
 '    float floorY=mix(-111.,-40.,lap)-.18*max(0.,abs(p.x)-45.);',
 '    p.y+=support*max(0.,floorY-p.y)*.95;',
 '    local.xyz=mix(local.xyz,p*.00192,seated);',
 '    float angle=seated*sweep*(.65*rear-.81*front)*(1.-edge);',
 '    float a=cos(angle),b=sin(angle);',
 '    normal.yz=mat2(a,b,-b,a)*normal.yz;',
 '  }',
 // Keep the blushing layer in register as the cheeks expand. The eyes,
 // ear jewellery and forehead are outside this local softness mask.
 '  if(puff>0.&&j>=faceParts.y&&j<=faceParts.z){',
 '    mat4 h=part[faceParts.x];',
 '    vec3 q=transpose(mat3(h))*((part[j]*local).xyz-h[3].xyz)/.00192;',
 '    float k=puff*smoothstep(11.,35.,abs(q.x))*smoothstep(5.,31.,q.y)*(1.-smoothstep(37.,49.,q.y))*smoothstep(1.,29.,q.z);',
 '    local.x+=.007*k*sign(q.x);local.z+=.003*k;',
 '    if(j==faceParts.z){local.x*=.65;local.y=local.y*.45-.001*abs(local.x);}',
 '  }',
 '  if(j==faceParts.z&&smile>0.){',
 '    float edge=smoothstep(.001,.011,abs(local.x));',
 '    local.y+=.0022*smile*edge;local.x*=1.+.145*smile;',
 '  }',
 '  if(j==sideJoint && gl_VertexID>=cardSpan.x && gl_VertexID<cardSpan.y){',
 '    float c=cos(spin),s=sin(spin);mat2 rot=mat2(c,s,-s,c);',
 '    local.yz=spindle+rot*(local.yz-spindle);normal.yz=rot*normal.yz;',
 '  }',
  // Joint origins differ. Use the same rest height for both the ribbons
  // and the hair so no strand can overtake the fabric. Integrate the
  // tangent below the clasp, then follow the wind with a constant slope.
  '  if(j==int(drape.x)||j==int(drape.y)){',
  '    float d=max(0.,(j==int(drape.x)?drape.z:drape.w)-local.y);',
  '    float t=min(1.,d/(112.*.00192));',
  '    local.xyz+=trail*(d-56.*.00192*t)*t;',
  '    normal.y+=t*dot(normal,trail)/(1.-t*trail.y);',
  '  }',
 '  vec4 w=g*local;',
 '  N=normalize(mat3(g)*normal);',
 // In low poses let the front pleats follow the diagonal of the lap.
 // Draw the rear train away from the returning heel on one-knee rests.
 '  if(cloth&&dot(lapFold,vec4(1.))>0.){',
 '    vec3 q=(part[j]*local).xyz;',
 '    float u=smoothstep(-.07,.24,q.z),v=smoothstep(.015,.21,q.z);',
 '    vec3 delta=vec3(u*dot(lapFold,vec4(.131,-.052,.132,0.)),v*dot(lapFold,vec4(.199,.295,.07,0.)),v*.069*lapFold.y);',
 '    float side=lapFold.w*(1.-smoothstep(-.04,.093,q.z))*smoothstep(.036,.163,-local.y);',
 '    delta.x+=side*.146*clamp(21.*q.x,-1.,1.);',
 '    delta.y+=side*.149;',
 '    float palms=min(1.,lapFold.y)*(1.-smoothstep(-.125,.008,q.z));',
 '    float inset=max(0.,abs(q.x)-.142);',
 '    delta.x-=palms*sign(q.x)*inset*inset/(inset+.032);',
 // A suspended lap carries the fabric only over the thighs. Ease into
 // this fold after the knees bend. The train falls behind the slim moon
 // seat, while the paper glider has a broad supporting wing.
 '    if(lapFold.z>0.){',
 '      float seatedAir=smoothstep(.35,.96,lapFold.z);',
 '      float wing=smoothstep(.15,.313,abs(q.x-u*.033));',
 '      float support=(1.-smoothstep(.12,.22,q.z))*mix(smoothstep(-.254,-.159,q.z),1.,paperSeat);',
 '      float lip=.772+(1.-paperSeat)*.5*pow(min(.64,abs(q.x+delta.x)/.93),3.85);',
 '      delta.y+=seatedAir*(support*max(0.,lip-q.y)-v*(.079+.108*wing));',
 '    }',
 '    w.xyz+=mat3(model)*delta;',
 '  }',
 // The outer curls drape behind the rim, even on the return swing.
 '  if(lapFold.z>paperSeat&&j==int(drape.x)){',
 '    vec3 q=(part[j]*local).xyz;',
 '    float drop=(1.-smoothstep(.955,1.25,q.y))*smoothstep(.26,.49,abs(q.x));',
 '    float d=q.z+.17;',
 '    w.xyz-=model[2].xyz*(smoothstep(.16,.78,lapFold.z)*drop*.5*(d+sqrt(d*d+.0006)));',
 '  }',
 // Spread the trailing locks and train across the ground. Only the cloth
 // behind the seat rests on an actual ledge; its front is free to fall.
 '  if(restSurface.y+restSurface.z>0.&&(cloth||j==int(drape.x)||j==int(drape.y))){',
 '    vec3 q=(part[j]*local).xyz;',
 '    float k=restSurface.y+restSurface.z*(1.-smoothstep(-.018,.063,q.z));',
 '    float d=restSurface.x+.012-w.z;',
 '    float tuck=.5*(d+sqrt(d*d+.00039));',
 '    vec2 spread=(model[0].xy*q.x-model[2].xy*.23);',
 '    w.xy+=k*spread*tuck*(cloth?1.24:1.93);w.z+=k*tuck;',
 '    N=normalize(mix(N,vec3(0.,0.,1.),.54*k*smoothstep(-.021,.063,d)));',
 '  }',
 // Below the shoulder line let the loose curls flow over the back edge.
 // During the approach the moving fabric can also rest on the cushion.
 '  if(bench.w>0. && (cloth||j==int(drape.x))){',
 '    vec2 across=vec2(seatForward.y,-seatForward.x);',
 '    vec2 delta=w.xy-bench.xy;',
 '    float x=dot(delta,across),z=dot(delta,seatForward);',
 '    float drop=bench.z+.014-w.z;',
 '    if(j==int(drape.x)){',
 '      float pull=smoothstep(-.314,-.018,drop)*smoothstep(.06,.77,seated);',
 '      z=mix(z,z*.52-.302,pull);',
 '      w.xy=bench.xy+x*across+z*seatForward;',
 '    }',
 '    float support=smoothstep(-.064,.005,min(bench.w-abs(x),.215-abs(z)));',
 '    w.z+=support*.5*(drop+sqrt(drop*drop+.00029));',
 '    N=normalize(mix(N,vec3(0.,0.,1.),.42*support*smoothstep(-.01,.045,drop)));',
 '  }',
 '  kind=style.x;base=paint.rgb;fiber=paint.a;',
 // Work in the original drawing units after blinking and lip motion. Match
 // the painted surfaces, ear and stud exactly. Leave hair and neck at rest.
 '  if(below>0. && j>=faceParts.y && j<=faceParts.z){',
 '    mat4 h=part[faceParts.x];mat3 frame=mat3(model)*mat3(h);',
 '    vec3 p=transpose(mat3(h))*((part[j]*local).xyz-h[3].xyz)/.00192;',
 '    float k=below*(1.-smoothstep(73.,108.,p.y))*smoothstep(-25.,10.,p.z);',
 '    float narrow=.068*k,rise=.081*k,slope=.476*k;',
 '    vec3 d=vec3(-narrow*p.x,rise*(p.y-10.)+slope*(40.8-max(8.,p.z)),0.);',
 '    w.xyz+=frame*(.00192*d);',
 // Transform the normal by the inverse transpose of the cheek shear.
 '    vec3 n=transpose(frame)*N;',
 '    n.xy/=vec2(1.-narrow,1.+rise);n.z+=slope*n.y*step(8.,p.z);',
 '    N=normalize(frame*n);',
 '    if(kind==7.){',
 '      float under=(1.-smoothstep(9.,23.,p.y))*(1.-smoothstep(39.,49.,p.z));',
 '      base*=mix(vec3(1.),vec3(.98,.71,.67),under*k);',
 '    }',
 '  }',
 '  V=orthogonal==1?vec3(0.,0.,1.):eye-w.xyz;',
 '  if(stroke>0.){w.xyz+=N*(stroke*style.y*(orthogonal==1?.60:.87));if(style.y<.04){gl_Position=vec4(3.,3.,3.,1.);return;}}',
 '  gl_Position=vp*w;',
 '  if(stroke>0.)gl_Position.z+=.000035*gl_Position.w;',
 '}'
].join('\n')
const frag=`
in vec3 base,N,V;in vec2 irisUV;uniform float blink;
in float fiber;
flat in float kind;
uniform float stroke,sky,veilDensity;
uniform float reveal;
in float shaftX;
uniform vec3 sun,teamTint;
uniform int linearOut;
layout(location=0) out vec4 outColor;
layout(location=1) out vec4 pilotMark;
uniform float petals;

// Soft transition only at a tone boundary. The broad interior stays a flat cel.
// Colour ramps are authored in linear space, before the flight renderer's exposure.
float band(float x,float a){
  float d=clamp(fwidth(x)*.65,.012,.06);
  return smoothstep(a-d,a+d,x);
}
void main(){
  // Keep the shaft and flower at their authored size, even when the
  // character is interrupted. Reveal outward from the closed palm.
  float edge=reveal-abs(shaftX);
  if(edge<0.)discard;
  vec3 n=normalize(N),v=normalize(V);float nv=dot(n,v);if(nv<0.)n=-n;
  vec3 L=linearOut==2?normalize(v*.91+sun*.72+vec3(0.,0.,.29)):normalize(sun);
  vec3 H=normalize(v+L);
  float rim=1.-abs(nv),k=dot(n,L),spec=max(0.,dot(n,H));
  float key=band(k,.075),bounce=band(k,-.29),glow=band(spec,.935);
  vec3 satin=mix(vec3(.535,.636,.894),vec3(.722,.877,.987),bounce);
  vec3 color=mix(satin,vec3(1.),key)+vec3(.055,.044,.03)*glow;
  vec3 ink=vec3(.37,.17,.20);
  vec3 rgb=base*color;
  if(kind==1.){
    rgb=base*mix(vec3(1.,.729,.687),vec3(1.01,1.012,1.02),band(k,-.115));
    ink=vec3(.55,.19,.149);
  }else if(kind==2.){
    vec3 dark=mix(vec3(.93,.58,.665),vec3(1.,.798,.809),bounce);
    rgb=base*mix(dark,vec3(1.),band(k,-.008));
    rgb+=vec3(.004,.016,.039)*band(k,.5);
    ink=vec3(.58,.263,.193);
  }else if(kind==3.){
    // Two narrow specular bands, a warm reflected edge and a brown core shadow.
    vec3 brass=mix(vec3(.49,.242,.159),vec3(.929,.563,.31),band(k,-.168));
    rgb=base*mix(brass,vec3(1.,1.067,1.03),band(k,.22));
    rgb=mix(rgb,vec3(1.,.768,.286),.35*band(rim,.682));
    rgb=mix(rgb,vec3(1.,.969,.632),.23*band(spec,.86)+.39*band(spec,.943));
    rgb=mix(rgb,vec3(1.,1.,.917),.864*band(spec,.981));
    ink=vec3(.363,.124,.063);
  }else if(kind==4.){
    rgb=base*mix(vec3(.69,.463,.748),vec3(1.,1.11,1.03),band(k,.13));
    rgb=mix(rgb,vec3(1.,.642,.805),.25*band(rim,.52)+.12*glow);
    rgb=mix(rgb,vec3(1.,.977,.98),band(spec,.983)*.84);
    ink=vec3(.384,.047,.143);
  }else if(kind==9.){
    // Keep the iris and reflected light round. The lashes travel over the
    // pupil, with the aperture reaching zero at the shut position.
    float d=irisUV.x/14.45,d2=d*d,b=165.46-3.81*d2;
    if(blink>.963||irisUV.y<mix(150.77+3.89*d2,b,blink)||irisUV.y>mix(168.39-.45*d2,b,blink))discard;
    rgb=base;
  }else if(kind==5.)rgb=base;
  else if(kind==6.)rgb=base*1.05;
  else if(kind==7.){
    // Hold the complexion across the nose, independent of head yaw.
    rgb=base*mix(vec3(.984,.81,.81),vec3(1.),band(k+.52*abs(nv),-.22));
    ink=vec3(.493,.154,.144);
  }else if(kind==8.){
    rgb=base*mix(vec3(.43,.49,.823),mix(vec3(.735,.748,.954),vec3(1.),band(k,.19)),band(k,-.21));
    rgb=mix(rgb,vec3(.931,.88,1.),.14*band(spec,.937));
    ink=vec3(.32,.142,.233);
  }else if(kind==10.){
    // Pearl satin. A broad, pale reflection breaks at the edge of a pleat.
    vec3 low=mix(vec3(.394,.506,.745),vec3(.684,.766,.925),band(k,-.105));
    vec3 body=mix(low,vec3(.98,.977,1.),band(k,.283));
    float edgeLight=.108*band(rim,.639);
    rgb=base*body;
    rgb=mix(rgb,vec3(1.,.983,.975),.18*band(spec,.823)+.38*band(spec,.937)+edgeLight);
    ink=vec3(.363,.184,.224);
  }else if(kind==11.){
    // Diffuse light through tulle. The narrow glint stays below satin.
    vec3 shadow=mix(vec3(.465,.634,.894),vec3(.765,.865,.981),band(k,-.152));
    rgb=base*mix(shadow,vec3(.94,.96,.995),band(k,.187));
    rgb=mix(rgb,vec3(.938,.956,1.),.084*band(rim,.64)+.057*band(spec,.921));
    ink=vec3(.267,.165,.245);
  }else if(kind==12.){
    vec3 dark=mix(vec3(.628,.335,.614),vec3(.919,.602,.82),band(k,-.116));
    rgb=base*mix(dark,vec3(1.,.961,1.),band(k,.36));
    rgb=mix(rgb,vec3(1.,.92,.989),.12*band(spec,.86)+.37*band(spec,.956)+.18*band(rim,.728));
    ink=vec3(.454,.118,.209);
  }else if(kind==13.){
    vec3 shadow=mix(vec3(.459,.529,.738),vec3(.736,.776,.92),band(k,-.13));
    rgb=base*mix(shadow,vec3(1.),band(k,.194));
    rgb=mix(rgb,vec3(.986,.975,1.),.31*band(spec,.956));
    ink=vec3(.336,.184,.236);
  }
  if(stroke>0.)rgb=ink*(vec3(.81)+base*.15);
  pilotMark=vec4(.0,1.,.0,1.);
  if(linearOut==2){
    // Write the pigment to the same, depth-tested scene as the lanterns.
    // The final grade can then keep this ink separate from the water LUT.
    rgb=rgb*mix(vec3(.96,.97,1.),vec3(.84,.91,1.),.42*rim);
    if(stroke>0.)rgb=ink*.28;
  }else if(linearOut==1){
    vec3 tone=pow(max(rgb,vec3(0.)),vec3(1.45))*vec3(1.26,1.21,1.34);
    vec3 shade=mix(vec3(.772,.815,.96),vec3(1.03,1.04,1.),key);
    if(kind==1.||kind==7.)shade=mix(shade,vec3(1.,.96,1.),.78);
    if(kind==2.)tone=mix(tone,vec3(1.24,.43,.28),.08);
    if(kind==3.)tone*=vec3(1.37,.88,.49);
    rgb=tone*mix(shade,vec3(1.),sky)*(1.43+.18*rim);
    if(kind==4.||kind==5.||kind==9.)rgb=base*1.15;
    if(stroke>0.)rgb=ink*.29;
  }
  else rgb=pow(clamp(rgb,0.,1.),vec3(.454545));
  // Only the ceramic petals light up. Retain the foil, ink and jewel.
  if(stroke==0. && kind==0. && shaftX>.435 && petals>0.){
    float flame=smoothstep(.435,.533,shaftX)*(.81-.28*rim);
    rgb=mix(rgb,vec3(1.09,1.02,1.045),petals*flame);
  }
  if(edge<.105)rgb=mix(rgb,vec3(1.,.82,.57),1.-smoothstep(.0,.105,edge));
  float alpha=1.;
  if(fiber<.999){
    // Oblique rays traverse more of the fabric. A separate draw after
    // the opaque ink keeps the hair and clasp in their correct order.
    float lengthFactor=1.+.535*smoothstep(.24,.97,rim);
    alpha=min(1.,(1.-pow(1.-fiber,lengthFactor))*veilDensity);
    if(linearOut==2)rgb*=vec3(.967,.997,1.027);
    // With blending enabled the zero-alpha marker preserves the ID of
    // the surface below. Hair stays cel shaded; lanterns keep their grade.
    pilotMark=vec4(0.);
  }
  
          if(kind==10.||kind==11.||kind==12.||kind==8.||kind==4.)rgb*=teamTint;
          if(kind==2.)rgb*=mix(vec3(1.),teamTint,.42);
          rgb*=vec3(.739,.783,.871);
          outColor=vec4(rgb,alpha);
}
`
export async function readPilot(url='model/arcana-white.glb'){
 const res=await fetch(url)
 if(!res.ok)throw Error('模型加载失败 '+res.status)
 return parsePilot(await res.arrayBuffer())
}
export function parsePilot(raw){
 const header=new DataView(raw),size=header.getUint32(12,true)
 if(header.getUint32(0,true)!==0x46546c67)throw Error('模型数据有误')
 const json=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,20,size)))
 const bytes=28+size
 const view=a=>json.bufferViews[json.accessors[a].bufferView]
 const parent=[],nodes=json.nodes,ranges=[],fingers=[]
 let nv=0,ni=0
 for(const n of nodes)if(n.mesh!==undefined){
   const parts=json.meshes[n.mesh].primitives
   nv+=json.accessors[parts[0].attributes.POSITION].count
   for(const prim of parts)if(prim===parts[0]||prim.extras?.sheer)ni+=json.accessors[prim.indices].count
 }
 const translucent=[]
 const V=new Float32Array(nv*19),I=new Uint32Array(ni)
 let count=0,idx=0
 for(const [i,node] of nodes.entries()){
   for(const c of node.children||[])parent[c]=i
   if(node.mesh===undefined)continue
   const prim=json.meshes[node.mesh].primitives[0],v=view(prim.attributes.POSITION),b=view(prim.indices)
   const src=new Float32Array(raw,bytes+v.byteOffset,v.byteLength/4)
   const ix=new Uint32Array(raw,bytes+b.byteOffset,b.byteLength/4)
   const digit=node.extras.digit
   // Free-hand tracks share source curves with the isolated hand editor.
   // Keep typed views instead of copying the samples each tick.
   const cape=node.name==='05_upper_bodice'&&prim.targets?.length===3
   const boot=!!node.extras.boot,knee=!!node.extras.knee
   if(digit||cape||boot||knee){
     const delta=index=>{const b=view(index);return new Float32Array(raw,bytes+b.byteOffset,b.byteLength/4)}
     const targets=prim.targets.slice(cape?1:0).map(t=>[delta(t.POSITION),delta(t.NORMAL)])
     fingers.push({id:node.name,start:count*19,src,targets,cape,boot,knee})
   }
   const shape=digit||boot||knee?null:prim.targets?.[0],blink=shape?.POSITION
   const normal=shape?.NORMAL!==undefined?view(shape.NORMAL):null
   const dn=normal?new Float32Array(raw,bytes+normal.byteOffset,normal.byteLength/4):null
   const block=blink===undefined?null:view(blink)
   const closed=block?new Float32Array(raw,bytes+block.byteOffset,block.byteLength/4):null
   ranges.push({id:node.extras.layer,start:idx*4,n:ix.length,free:!!node.extras.free,
      socket:!!(node.extras.socket||node.extras.carried),
      offset:count,looseLeft:node.name==='Left wrist'||(!!digit&&node.name.startsWith('Left ')),
      looseRight:node.name==='Right wrist'||(!!digit&&node.name.startsWith('Right '))})
   for(let j=0,a=19*count;j<src.length;j+=12,a+=19){
     for(let k=0;k<12;k++)V[a+k]=src[j+k]
     V[a+12]=i
     if(dn)for(let k=0;k<3;k++)V[a+16+k]=dn[j/4+k]
     if(closed)for(let k=0;k<3;k++)V[a+13+k]=closed[j/4+k]
   }
   for(const surface of json.meshes[node.mesh].primitives)if(surface.extras?.sheer){
     const ib=view(surface.indices)
     translucent.push({id:node.extras.layer,count,indices:new Uint32Array(raw,bytes+ib.byteOffset,ib.byteLength/4)})
   }
   for(const x of ix)I[idx++]=x+count
   count+=src.length/12
 }
 for(const {id,count,indices} of translucent){
   ranges.push({id,start:idx*4,n:indices.length,sheer:true})
   for(const x of indices)I[idx++]=count+x
 }
 fitParasol(nodes,ranges,V)
 fitSkirt(nodes,ranges,V)
 return {nodes,parent,ranges,V,I,fingers}
}
// The side of the bell gives way under a hanging sleeve. Bake this as
// a second shape once. The skirt has no blink or two-hand reach track,
// so its vertices can use those six floats without a new GPU buffer.
function fitSkirt(nodes,ranges,V){
 const skirt=nodes.findIndex(n=>n.name==='04c_skirt')
 if(skirt<0)return
 const daily=!!nodes[skirt].extras.hem
 const side=daily?.31:.66,fall=daily?.20:.44
 for(const [i,b] of ranges.entries()){
   if(b.id!=='04c_skirt'||b.sheer)continue
   const end=19*(ranges[i+1]?.offset??V.length/19)
   const id=V[19*b.offset+12],name=nodes[id].name
   const train=name.startsWith('Train '),wing=name.startsWith('Petal ')
   if(id!==skirt&&daily)continue
   for(let a=19*b.offset;a<end;a+=19){
     const x=V[a]/.00192,z=V[a+2]/.00192,r=Math.abs(x),sign=Math.sign(x)
     if(r<=48)continue
     // Leave the centre fastening and front drops alone. Sweep the loose
     // folds behind the cuff and lower the part resting against the hand.
     let shear=wing?-.39:(!daily&&r>92?.27:0)
     let fold=0,dx=0,dz=0
     let back=shear*(r-(id===skirt?92:48))
     if(train){
       const t=clamp((r-48)/86,0,1)
       back=24*t*t*(3-2*t)
       shear=24*6*t*(1-t)/86
     }
     if(id===skirt){
       const depth=z-back-13
       const span=!daily&&depth>0?128:86
       const t=clamp((Math.abs(depth)-30)/span,0,1)
       dx=side*(1-t*t*(3-2*t))
       fold=(r-48)*dx
       dz=-side*(r-48)*Math.sign(depth)*6*t*(1-t)/span
     }
     V[a+13]=-sign*fold*.00192;V[a+14]=-fall*fold*.00192;V[a+15]=-back*.00192
     // Inverse-transpose of the backward shear and the side fold.
     const nx=V[a+3],ny=V[a+4],nz=V[a+5],u=nx+sign*shear*nz
     const k=(sign*u+fall*ny)/(1-dx)
     const X=u+sign*dx*k,Z=nz+dz*k,q=1/Math.hypot(X,ny,Z)
     if(Number.isFinite(q)){
       V[a+16]=X*q-nx;V[a+17]=ny*q-ny;V[a+18]=Z*q-nz
     }
   }
 }
}

// The closed parasol was built on the three stations of the long rod.
// Refit the carried mesh once, along its local axis only. Leave the original
// GLB intact and keep the hook radius, piping, shaft and grip diameters.
function fitParasol(nodes,ranges,V){
 const staff=nodes.find(n=>n.name==='06c_staff')
 if(!staff?.extras?.cuts?.['弯柄'])return
 const {hold,station}=nodes.find(n=>n.name==='Right grip').extras
 const first=ranges.find(b=>b.id==='06c_staff'&&b.free).offset
 const end=staff.extras.cuts['伞扣与伞尖'][1]
 const u=.00192
 function position(h){
   if(h<-300)return -82+(h+300)*1.12
   if(h<station)return -82*(h-station)/(-300-station)
   if(h<37)return 23*(h-station)/(37-station)
   if(h<47)return h-14
   if(h<73)return 33+(h-47)*9/26
   return h-31
 }
 for(let a=19*first;a<19*(first+end);a+=19){
   const h=V[a]/u-hold[0]+station
   V[a]=u*(hold[0]+position(h))
 }
}
// Depth-only underpainting for the orthographic PSD / 2D rig. Earlier layers
// can overlap later ones locally. Retain the undersides elsewhere, including
// the full eye and cheek paint underneath the bangs.
const occluders={
 '04c_skirt':['04a_leg_L','04b_leg_R'],
 '05_upper_bodice':['04c_skirt'],
 '06a_arm_L':['05_upper_bodice','06c_staff'],
 '06b_arm_R':['05_upper_bodice','06c_staff'],
 '19_front_bangs':['02_back_hair','07_face_skin_blank'],
 '20_side_lock_L':['19_front_bangs','07_face_skin_blank','02_back_hair'],
 '21_side_lock_R':['19_front_bangs','07_face_skin_blank','02_back_hair','06c_staff'],
 '22_crown_ribbons':['19_front_bangs','20_side_lock_L','21_side_lock_R','02_back_hair','07_face_skin_blank']
}
function quaternionFrame(a,[x,y,z,w]){
 return matrix([1-2*(y*y+z*z),2*(x*y+z*w),2*(x*z-y*w)],
   [2*(x*y-z*w),1-2*(x*x+z*z),2*(y*z+x*w)],
   [2*(x*z+y*w),2*(y*z-x*w),1-2*(x*x+y*y)],a)
}
export function blendDigit(V,{start,src,targets},weights){
 // At most two neighbouring bends and a thumb/index correction contribute.
 const active=[]
 for(let j=0;j<targets.length;j++)if(weights[j]>0)active.push(j)
 for(let j=0,a=start;j<src.length;j+=12,a+=19){
   const k=j/4
   for(let c=0;c<6;c++){
     let d=src[j+c]
     for(let h=0;h<active.length;h++){
       const z=active[h]
       d+=weights[z]*targets[z][c<3?0:1][k+c%3]
     }
     V[a+c]=d
   }
 }
}
// When hands change, a zero value still means the rod is in the palm.
// A missing channel is the ordinary full-length prop.
export function rodReveal(extension=1){
 return extension>=1?1:.05+.82*Math.max(0,extension)
}
export function pilotDraw(g,data){
 const {p,u}=shader(g,vert,frag)
 const {nodes,parent,ranges,V,I}=data
 const indices=new Map(nodes.map((n,i)=>[n.name,i]))
 const head=indices.get('Head'),skin=indices.get('07_face_skin_blank'),lips=indices.get('18_mouth_closed')
 const gripIndex=indices.get('Right grip'),leftIndex=indices.get('Left wrist')
 const palmSlot=gripIndex==null?null:g.getUniformLocation(p,'part['+gripIndex+']')
 const count=(ranges.find(k=>k.free||k.sheer)?.start??I.length*4)/4
 const veil=ranges.filter(k=>k.sheer)
 const hair=indices.get('02_back_hair'),scarf=indices.get('01_back_veil')
 const skirt=indices.get('04c_skirt')??-1
 const skirtEnd=Math.max(skirt,...(nodes[skirt]?.children||[]))
 // The bob has separate short curls. Keep its sleeve clearance and animation.
 const draped=head!=null&&hair!=null&&scarf!=null&&!nodes[indices.get('04c_skirt')]?.extras?.hem
 const pinY=i=>78*.00192-nodes[i].translation[1]
 const pinned=draped?[hair,scarf,pinY(hair),pinY(scarf)]:null
 const loose=[-1,-1,0,0]
 // Study the same rig without hair or earrings. Keep the earlobe, ear folds
 // and facial expressions. Spans are index offsets in the original skin.
 const withStuds=ranges.filter(b=>!b.sheer&&/^(03|0[7-9]|1[0-8])_/.test(b.id))
 const study=withStuds.flatMap(b=>{
   const spans=nodes[indices.get(b.id)]?.extras?.earrings
   if(!spans)return [b]
   const cuts=[0,...spans,b.n],parts=[]
   for(let j=0;j+1<cuts.length;j+=2){
     const n=cuts[j+1]-cuts[j]
     if(n>0)parts.push({...b,start:b.start+4*cuts[j],n})
   }
   return parts
 })
 const driven=data.fingers||[],previous=new Map()
 if(nodes.length>56)throw Error("角色关节超出着色器上限")
 const pose=new Float32Array(16*56),vao=g.createVertexArray()
 g.bindVertexArray(vao)
 const v=g.createBuffer(),i=g.createBuffer()
 g.bindBuffer(g.ARRAY_BUFFER,v);g.bufferData(g.ARRAY_BUFFER,V,data.dynamic||driven.length?g.DYNAMIC_DRAW:g.STATIC_DRAW)
 g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,i);g.bufferData(g.ELEMENT_ARRAY_BUFFER,I,g.STATIC_DRAW)
 for(const [a,size,off] of [[0,3,0],[1,3,3],[2,4,6],[3,2,10],[4,1,12],[5,3,13],[6,3,16]]){
   g.enableVertexAttribArray(a);g.vertexAttribPointer(a,size,g.FLOAT,false,76,off*4)
 }
 g.bindVertexArray(null)
 const soles=bootUniforms(g,data,u,indices)
 function rig(o){soles(o.recital?.soles,o.recital?.knees)
   const time=o.time||0,still=o.still
   const live=o.recital
   const {pose:channels,reach}=live||o.flightTake||flightPose(o)
   g.uniform1f(u.reach,reach)
          g.uniform4i(u.hands,indices.get('Right Thumb'),indices.get('Left Thumb'),
            indices.get('Right Index'),indices.get('Left Index'))
          g.uniform4fv(u.gesture,o.gesture||[0,0,0,0])
   g.uniform3f(u.skirt,skirt,skirtEnd,live?.hem||0)
    g.uniform1f(u.seated,live?.seated||0)
    const surface=live?.floorRest
    if(surface)g.uniform3f(u.restSurface,surface.height,surface.spread,surface.edge)
    else g.uniform3f(u.restSurface,0,0,0)
    g.uniform1f(u.puff,live?.puff||0)
    if(live?.lap)g.uniform4fv(u.lapFold,live.lap)
    else g.uniform4f(u.lapFold,0,0,0,0)
    g.uniform1f(u.paperSeat,live?.paperSeat||0)
    const bench=live?.bench
    if(bench){
      g.uniform4f(u.bench,...bench.top,bench.width)
      g.uniform2f(u.seatForward,Math.sin(bench.yaw*rad),Math.cos(bench.yaw*rad))
    }else g.uniform4f(u.bench,0,0,0,0)
   g.uniform3i(u.armParts,indices.get('06a_arm_L'),indices.get('06b_arm_R'),indices.get('05_upper_bodice'))
   const blink=clamp(Math.max(o.blink||0,live?live.blink:still||o.flightLoop?0:1.23-Math.abs((time+1.3)%4.15-2.12)*10.4),0,1)
   g.uniform1f(u.blink,blink)
   g.uniform1f(u.smile,live?.smile||0)
   const act=live?null:o.action,mouth=o.mouth||live?.mouth
   const trail=draped&&live?.feet&&channels['02_back_hair']
   g.uniform4fv(u.drape,trail?pinned:loose)
   if(trail){
     const wind=rigid([0,0,0],trail.x,trail.y,trail.z)
     g.uniform3f(u.trail,-wind[4],1-wind[5],-wind[6])
   }
   for(const [j,n] of nodes.entries()){
     const id=n.name
     const swing=trail&&(j===hair||j===scarf)
     const q=swing?null:channels[id]
     let x=q?.x||0,y=q?.y||0,z=q?.z||0,a=n.translation
     if(q?.t)a=a.map((v,i)=>v+q.t[i])
     let width=1
     if(act){
       const delta=localAction(id,act)
       x+=delta.x;y+=delta.y;z+=delta.z;width=delta.width
       if(delta.t)a=a.map((p,i)=>p+delta.t[i])
     }
     const local=q?.q?quaternionFrame(a,q.q):rigid(a,x,y,z)
     if(width!==1)for(let i=0;i<3;i++){local[i]*=width;local[8+i]*=width}
     if((id==='17_mouth_open'&&!mouth&&o.layer!==id)||(id==='18_mouth_closed'&&mouth))local[0]=local[5]=local[10]=0
     pose.set(j===0?local:transform(pose.subarray(16*parent[j],16*(parent[j]+1)),local),j*16)
   }
   if(live?.leftGrip){
     // The fitted palm and the staff are authored together. Reflect just
     // that assembly into the solved left wrist, keeping both cuffs live.
     const i=indices.get('Left wrist')*16
     for(const id of ['Right grip','Side staff']){
       const j=indices.get(id)*16
       pose.set(pose.subarray(i,i+16),j)
       for(let n=8;n<11;n++)pose[j+n]*=-1
     }
   }
 }
 function draw(s,model,o={}){
   g.useProgram(p);g.uniform3fv(u.teamTint,o.tint||[1,1,1]);rig(o);g.bindVertexArray(vao)
   const below=head==null||skin==null||lips==null?0:lowAngleWeight(transform(model,pose.subarray(head*16,head*16+16)),o.lensEye||s.eye,o.ortho)
   g.uniform1f(u.below,below);g.uniform3i(u.faceParts,head??-1,skin??-1,lips??-1)
   if(o.changed){
     const [a,b]=o.changed
     g.bindBuffer(g.ARRAY_BUFFER,v)
     g.bufferSubData(g.ARRAY_BUFFER,a*4,V.subarray(a,b))
   }
   for(const part of driven){
     const last=previous.get(part.id)
     const w=part.boot?(o.recital||o.flightTake)?.soles?.[part.id]:part.knee?o.recital?.knees?.[part.id]:
       part.cape?o.recital?.cape:o.recital?.fingers?.[part.id]
     if(!w&&(!last||!part.cape&&!part.boot&&!part.knee))continue
     if(last&&w&&w.every((a,i)=>Math.abs(a-last[i])<1e-7))continue
     blendDigit(V,part,w||[])
     if(w)previous.set(part.id,w);else previous.delete(part.id)
     const start=part.start,end=start+part.src.length/12*19
     g.bindBuffer(g.ARRAY_BUFFER,v)
     g.bufferSubData(g.ARRAY_BUFFER,start*4,V,start,end-start)
   }
   let vp=s.VP
   if(o.focus){
     // Ortho elevation pivots stay centred during a bow or a turn.
     vp=new Float32Array(vp)
     for(const {node,point,weight} of o.focus){
       if(weight<.00001)continue
       const first=16*indices.get(node)
       const m=transform(model,pose.subarray(first,first+16))
       const [x,y,z]=point
       const at=i=>m[i+12]+.00192*(m[i]*x-m[i+4]*y+m[i+8]*z)
       vp[12]-=(at(0)-.00384)*vp[0]*weight
       vp[13]-=(at(1)-.9024)*vp[5]*weight
     }
   }
   g.uniformMatrix4fv(u.vp,false,vp);g.uniformMatrix4fv(u.model,false,model);g.uniformMatrix4fv(u.part,false,pose)
   g.uniform3fv(u.eye,s.eye);g.uniform3fv(u.sun,o.sun||[-.5,.83,.84])
   g.uniform1i(u.orthogonal,o.ortho?1:0);g.uniform1i(u.linearOut,o.cel?2:o.linear?1:0)
   g.uniform1f(u.sky,o.sky||0)
   g.uniform1f(u.veilDensity,o.veilDensity??1)
    g.uniform1i(u.sideJoint,indices.get('Side staff')??-1)
    const mount=o.handheld||draw.handheld,span=mount.card
    g.uniform2i(u.cardSpan,span?.[0]||0,span?.[1]||0)
    g.uniform2fv(u.spindle,mount.spindle)
    g.uniform1f(u.spin,o.recital?.spin||0)
    g.uniform1f(u.petals,o.recital?.petals||0)
    g.uniform1f(u.reveal,rodReveal(o.recital?.extension))
   g.depthMask(true);g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);g.disable(g.BLEND);g.disable(g.CULL_FACE)
   const articulated=o.recital&&!o.recital.twoHanded
   const left=articulated&&o.recital.leftGrip
   const pair=articulated&&o.recital.pairedGrip
   const carrying=articulated&&(left||o.recital.pose['Right grip']?.scale>.5)
   const visible=o.studyHead?(o.earrings?withStuds:study):ranges
   const pass=(mask)=>{
     if(mask||o.layer||o.hidden?.size||o.recital||o.studyHead||o.handheld){
       for(const b of visible){
         if(b.sheer)continue
         if(b.free&&!articulated)continue
         if(b.socket&&!carrying||carrying&&(left?b.looseLeft:b.looseRight)||pair&&b.looseLeft)continue
         if(articulated&&!b.free&&(b.id==='06c_staff'||b.id==='06a_arm_L'||b.id==='06b_arm_R'))continue
         const drawPart=mask?mask.includes(b.id):(!o.layer||b.id===o.layer)&&!o.hidden?.has(b.id)
         if(!drawPart)continue
         // Only exchange the staff geometry. Both variants use the live
         // character's joint palette, ink pass, depth and material shader.
         if(left&&b.socket)g.frontFace(g.CW)
         const prop=b.id==='06c_staff'&&o.handheld
         if(prop){
           const other=b.free?prop.side:prop.fixed
           g.bindVertexArray(prop.vao)
           g.drawElements(g.TRIANGLES,other.n,g.UNSIGNED_INT,other.start)
           g.bindVertexArray(vao)
         }else g.drawElements(g.TRIANGLES,b.n,g.UNSIGNED_INT,b.start)
         if(left&&b.socket)g.frontFace(g.CCW)
         if(pair&&b.socket&&b.id!=='06c_staff'){
           // Mirror the fitted fist into the second wrist. The shaft is
           // drawn once only. Restore the right-hand matrix for the next pass.
           const mirror=pose.slice(leftIndex*16,leftIndex*16+16)
           for(let k=8;k<11;k++)mirror[k]*=-1
           g.uniformMatrix4fv(palmSlot,false,mirror)
           g.frontFace(g.CW)
           g.drawElements(g.TRIANGLES,b.n,g.UNSIGNED_INT,b.start)
           g.frontFace(g.CCW)
           g.uniformMatrix4fv(palmSlot,false,pose,gripIndex*16,16)
         }
       }
     }else g.drawElements(g.TRIANGLES,count,g.UNSIGNED_INT,0)
   }
   const paint=mask=>{
     g.uniform1f(u.stroke,0);pass(mask)
     if(o.outline!==0){
       g.enable(g.CULL_FACE);g.cullFace(s.mirror?g.BACK:g.FRONT)
       g.uniform1f(u.stroke,o.outline||.00172);pass(mask)
       g.disable(g.CULL_FACE);g.cullFace(g.BACK)
     }
   }
   // Include both surfaces and ink in the depth buffer to keep fine edges
   // such as the parting and the fingertips when flattening to the 2D rig.
   const mask=o.layer&&occluders[o.layer]
   if(mask){
     g.colorMask(false,false,false,false)
     paint(mask)
     g.colorMask(true,true,true,true)
   }
   paint(null)
   if(veil.length&&!o.studyHead){
     g.uniform1f(u.stroke,0)
     g.enable(g.BLEND);g.blendEquation(g.FUNC_ADD)
     g.blendFuncSeparate(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA,g.ONE,g.ONE_MINUS_SRC_ALPHA)
     g.depthMask(false);g.enable(g.CULL_FACE)
     for(const b of veil){
       if(o.layer&&b.id!==o.layer||o.hidden?.has(b.id))continue
       for(const side of [g.FRONT,g.BACK]){
         g.cullFace(s.mirror?(side===g.FRONT?g.BACK:g.FRONT):side)
         g.drawElements(g.TRIANGLES,b.n,g.UNSIGNED_INT,b.start)
       }
     }
     g.depthMask(true);g.disable(g.BLEND);g.disable(g.CULL_FACE);g.cullFace(g.BACK)
   }
   g.bindVertexArray(null)
 }
 const side=ranges.find(b=>b.id==='06c_staff'&&b.free)
 const cuts=nodes[indices.get('06c_staff')]?.extras?.cuts?.['旋转牌']
 const grip=nodes[indices.get('Right grip')]?.extras?.hold
 const card=side&&cuts?.map(i=>side.offset+i)
 const spindle=grip?[grip[1]*.00192,grip[2]*.00192]:[0,0]
 draw.handheld={vao,fixed:ranges.find(b=>b.id==='06c_staff'&&!b.free),side,card,spindle}
 draw.dispose=()=>{
   g.deleteBuffer(v);g.deleteBuffer(i);g.deleteVertexArray(vao);g.deleteProgram(p)
 }
 return draw
}
export function elevation(degrees=0,scale=1){
 const r=.00192,w=768*r,h=960*r
 const VP=matrix([2/w,0,0],[0,2/h,0],[0,0,-.7],[-4/768,-940/960,0])
 const a=rigid([0,(950-399)*r,0],0,degrees*rad,0)
 const model=transform(a,rigid([0,-(950-399)*r,0]))
 if(scale!==1)for(const i of [0,5,12,13])VP[i]*=scale
 return {s:{VP,eye:[0,1,4]},model}
}
export function bodyMatrix(center,yaw,scale=1){
 const c=Math.cos(yaw*rad)*scale,s=Math.sin(yaw*rad)*scale
 return matrix([-c,s,0],[0,0,scale],[s,c,0],[center[0],center[1],center[2]-(950-397)*.00192*scale])
}
