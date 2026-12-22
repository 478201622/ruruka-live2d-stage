// The rig_ref grid stays static. Deform each layer in the vertex shader so that
// face overlays and the underlying head always share exactly the same vertices.
const vertex = `#version 300 es
layout(location=0) in vec2 base;
uniform vec2 size, center, neck, ornament, grip, waist, roots, res, origin;
uniform float scale, backRoot;
uniform vec3 angle, body, hair, ribbon;
uniform vec2 motion;
uniform vec2 poseDeform;
uniform vec2 headOffset;
uniform vec2 spriteOffset;
uniform vec3 poseMotion;
uniform bool flying;
uniform float shinLift;
uniform float headTilt;
uniform float layerDepth, layerSide, layerSwing, layerRot;
uniform vec2 layerScale, layerPivot, layerShift;
uniform highp int kind;
uniform bool claude;
out vec2 uv;
vec2 rotateAt(vec2 point, vec2 pivot, float a) {
    float c=cos(a), s=sin(a);
    return pivot+mat2(c,s,-s,c)*(point-pivot);
}
void main() {
    uv=base/size;
    vec2 p=base;
    bool layered=layerDepth!=0.;
    if(layered) p=rotateAt(layerPivot+(p-layerPivot)*layerScale,layerPivot,layerRot)+layerShift;
    vec2 local=p;
    vec2 collar=neck+headOffset;
    if(kind>=2) p+=headOffset;
    float y=base.y, x=base.x, side=x<center.x?-1.:1., lateral=abs(x-center.x);
    float rootEnd=claude?366.:290.;
    // The lower jaw of Claude's model is painted on the torso layer.
    // Follow the face through the chin and ease into the shoulders.
    bool jaw=claude && kind==1 && y<380.;
    if(kind>=2 || (kind==0 && y<rootEnd) || jaw){
        vec2 radius=claude?vec2(134.,124.):vec2(106.,96.);
        float depth=1.-smoothstep(.34,1.12,length((local-center)/radius));
        float pin=layered && kind>=2
            ? 1.-smoothstep(neck.y-6.,neck.y+26.,local.y)
            : 1.-smoothstep(neck.y-44.,neck.y+34.,local.y);
        vec2 turn=angle.xy*(vec2(4.1,6.3)+depth*vec2(7.6,4.3))*pin;
        vec2 turned=rotateAt(p+turn,kind>=2?collar:neck,angle.z*.135);
        float carry=kind>=2?1.:1.-smoothstep(center.y-14.,rootEnd,y);
        if(jaw) carry=1.-smoothstep(275.,380.,y);
        p+=(turned-p)*carry;
    }
    if(layered){
        // Keep the collar and waist fixed. Back sheets turn at the roots,
        // while the long ends respond mostly to the springs.
        float weight=1.;
        if(kind==0){
            float collarPin=1.-smoothstep(22.,82.,length(base-neck));
            weight=(1.-smoothstep(150.,690.,y))*(1.-collarPin);
        }
        if(kind==1) weight=(1.-smoothstep(280.,510.,y))*smoothstep(24.,146.,lateral);
        if(kind==2) weight=1.;
        p+=angle.xy*vec2(8.5,6.2)*layerDepth*weight;
        if(kind==2 && layerDepth>.1 && layerDepth<.22){
            float yaw=angle.x, ay=abs(yaw);
            float jawBand=smoothstep(158.,208.,y)*(1.-smoothstep(226.,242.,y));
            float cheekZone=smoothstep(14.,54.,lateral);
            float isFar=smoothstep(-.15,.35,side*yaw);
            // Far cheek foreshortens sharply; near lower jaw trims gently to avoid chubby puffing.
            float slim=mix(.065,.155,isFar)*ay*jawBand*cheekZone;
            p.x-=side*lateral*slim;
            // Carve subtle 3/4 anime cheekbone-to-chin lift on the far contour.
            p.y-=isFar*ay*jawBand*cheekZone*2.2;
            // Keep the V-chin tip aligned crisply under the turned nose/mouth axis.
            float chinTip=smoothstep(196.,229.,y)*(1.-smoothstep(8.,38.,lateral));
            p.x+=yaw*chinTip*2.6;
        }
        if(kind==1 && layerDepth<-.02 && layerSide==0.){
            float hem=smoothstep(385.,780.,y);
            p.x+=hem*(10.*layerSwing+2.2*sin(y*.018+hair.z)*layerSwing);
            p.y-=hem*2.0*abs(layerSwing);
        }else if(kind==2 && layerDepth>.6){
            float fringe=smoothstep(110.,195.,y);
            p+=fringe*vec2(3.1*layerSwing,1.8*ribbon.y);
        }
    }
    if(kind==0){
        float root=smoothstep(backRoot,claude?485.:380.,y);
        float tail=smoothstep(290.,820.,y);
        if(!claude) p.y-=2.3*(1.-smoothstep(150.,180.,y))*smoothstep(36.,61.,lateral);
        float outerEdge=smoothstep(72.,247.,lateral);
        float wave=mix(hair.x,hair.z,tail);
        float ripple=sin((y-180.)*.012+side*.52);
        float sweep=(7.+7.*outerEdge+7.*tail)*wave+3.8*ripple*(hair.x-hair.z);
        float spread=motion.x*(4.+7.*outerEdge)*(1.-.54*tail);
        if(layerDepth < -1.2){
            wave=layerSwing;
            sweep=(12.+18.*tail+5.*outerEdge)*wave+4.*ripple*hair.z;
            spread+=outerEdge*(3.*abs(wave)+5.*motion.x);
        }
        float cuff=claude?0.:smoothstep(470.,550.,x)*(1.-smoothstep(27.,92.,abs(y-333.)));
        p.x+=root*(sweep+side*spread)*(1.-.9*cuff);
        p.y+=root*(side*wave*(1.3+3.*outerEdge)-motion.x*(2.+3.6*outerEdge)+1.7*ripple*hair.z);
    }else if(kind==3){
        float len=smoothstep(side<0.?roots.x:roots.y,claude?638.:286.,y);
        float wisp=smoothstep(75.,130.,lateral);
        float curl=len*(.55+.45*len);
        float lock=layered?layerSwing:hair.y;
        p.x+=lock*(5.1*curl+3.8*wisp)+side*motion.x*2.2*len;
        p.y+=side*lock*(1.65*len+3.9*wisp)-1.7*curl*ribbon.y;
        if(layered){
            float turn=layerSide*angle.x;
            p.x+=layerSide*turn*(turn>0.?2.2:1.4)*len;
            p.y-=2.5*turn*wisp;
        }
    }else if(kind==4){
        if(claude){
            float tail=smoothstep(ornament.y,295.,y);
            p+=vec2(ribbon.x*10.,ribbon.y*5.)*tail;
        }else{
            float len=smoothstep(0.,54.,ornament.y-38.-y);
            float tuft=len*(1.-smoothstep(31.,54.,abs(x-ornament.x)));
            float rootDistance=length(vec2(lateral/63.,(y-126.)/62.));
            float ear=smoothstep(1.08,1.32,rootDistance)*smoothstep(37.,88.,lateral)*(1.-smoothstep(91.,124.,y));
            p.x+=(4.4+9.5*len)*tuft*ribbon.x+ear*(4.8*ribbon.x+side*1.9*ribbon.y);
            p.y+=tuft*(4.6*ribbon.y+2.5*ribbon.x*ribbon.x)+ear*(side*3.7*ribbon.x+4.6*ribbon.y);
        }
    }
    // Align both painted collars during a dissolve, leaving the feet planted.
    if(kind<2){
        p+=(headOffset-spriteOffset)*(1.-smoothstep(neck.y+spriteOffset.y+24.,waist.y,y));
    }
    if(kind==1 && !claude){
        // Foreshorten the dangling shins below the lap for low seats.
        // Keep the collar, hips, shoe size and world-space rig scale fixed.
        p.y-=shinLift*smoothstep(670.,882.,y);
        if(flying){
            // Keep both hands on the rod. Let the outer veil stream past the collar.
            float cloth=smoothstep(80.,280.,lateral)*smoothstep(260.,470.,y);
            p.x+=hair.z*12.*cloth+poseMotion.x*smoothstep(540.,850.,y);
            p.y+=smoothstep(320.,550.,y)*(poseMotion.y+poseMotion.z*(x-384.)/320.);
        }else{
            p.x+=poseMotion.x*smoothstep(680.,900.,y)*(1.-smoothstep(125.,190.,lateral));
            float hands=(1.-smoothstep(265.,390.,x))*(1.-smoothstep(46.,112.,abs(y-565.)));
            p+=poseMotion.y*hands*vec2(-2.4,3.2);
            float brush=smoothstep(480.,590.,x)*(1.-smoothstep(315.,420.,y));
            p+=poseMotion.z*brush*vec2(1.8,4.3);
        }
    }
    float headWeight=kind>=2?1.:1.-smoothstep(center.y+12.,neck.y+24.,y-spriteOffset.y);
    if(kind==1) headWeight*=1.-smoothstep(72.,110.,lateral);
    p=rotateAt(p,collar,headTilt*headWeight);
    float upper=1.-smoothstep(702.,917.,y);
    p.y-=poseDeform.x*clamp(y-spriteOffset.y-neck.y,0.,410.)*.16;
    p=rotateAt(p,waist,poseDeform.y*.21*upper);
    p=rotateAt(p,grip,.012*motion.y*upper);
    p=rotateAt(p,waist,.026*body.y*upper);
    p+=vec2(body.x*9.2,-body.z*7.4)*upper;
    vec2 clip=(origin+p*scale)/res*2.-1.;
    gl_Position=vec4(clip.x,-clip.y,0.,1.);
}`;

const fragment = `#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D tex, closed, facePatch;
uniform sampler2D maskTex, eyeBase, lockTex;
uniform bool hasMask, openMouth, poseBody;
uniform vec2 spriteOffset;
uniform vec3 angle;
uniform float layerDepth, layerSide, lidMix, lipMix;
uniform float opacity, blink, eyeDroop;
uniform vec2 eyeLook;
uniform float eyeGlint, mouthOpen, browLift, smileRest;
uniform bool face, hasPatch, smilingEyes;
uniform vec4 irisLeft, irisRight;
uniform vec3 rimTint;
uniform float rimStrength;
uniform highp int kind;
uniform vec2 size, center;
uniform vec4 eyes;
uniform bool claude;
out vec4 color;
// All features use the undeformed rig coordinates. Sample the base and at
// most one expression at the same point, including during a blink.
vec4 skin(vec2 q, float feather){
    vec4 base=texture(tex,q/size);
    if(!hasPatch || feather<=0.) return base;
    vec4 layer=texture(facePatch,q/size)*feather;
    return layer+base*(1.-layer.a);
}
vec4 closedLids(vec2 p,vec4 base){
    float band=smoothstep(146.46,153.46,p.y)*(1.-smoothstep(173.46,179.46,p.y));
    vec4 lid=texture(closed,uv)*band;
    return lid+base*(1.-lid.a);
}
vec4 paintedEye(vec2 q,vec4 base,float feather){
    // When a smiling Ruruka focuses on a target, retain the original
    // open-eye crop above the smile. Never draw a second set of features.
    if(smileRest>0. && !smilingEyes){
        vec4 crop=texture(eyeBase,q/size);
        vec2 eye=q.x<center.x?eyes.xy:eyes.zw;
        float box=1.-smoothstep(14.,20.,abs(q.x-eye.x));
        return mix(base,crop,feather*box);
    }
    vec4 ink=texture(facePatch,q/size)*feather;
    return ink+base*(1.-ink.a);
}
vec4 portrait(vec2 p){
    if(layerDepth!=0. && !hasPatch){
        vec4 base=texture(tex,uv);
        return lidMix>0.?mix(base,closedLids(p,base),lidMix):base;
    }
    bool left=p.x<center.x;
    vec2 eye=left?eyes.xy:eyes.zw;
    vec2 factor=claude?vec2(1.32,1.28):vec2(1.);
    vec2 d=(p-eye)/factor;
    vec2 q=p;
    vec2 radius=claude?vec2(74.,70.):vec2(49.,50.);
    float edge=length((p-center-vec2(0.,claude?15.:12.))/radius);
    float forehead=smoothstep(claude?-37.:-24.,claude?-16.:-10.,p.y-center.y);
    // Keep the ink of the default brows covered when the new brow is raised.
    float browInk=1.-smoothstep(.68,1.,length((d+vec2(0.,19.))/vec2(17.,6.)));
    float feather=max((1.-smoothstep(.84,1.04,edge))*forehead,browInk);
    // The happy painting has smiling, closed lids. Keep the smile below
    // the cheeks when the eyes are following a point of interest.
    if(!claude && layerDepth==0. && smileRest>0. && !smilingEyes)
        feather*=smoothstep(193.,202.,p.y);

    float brow=1.-smoothstep(.28,1.,length((d+vec2(0.,19.))/vec2(16.,8.)));
    q.y+=browLift*brow;
    vec2 mouth=center+vec2(0.,claude?34.:27.);
    // The ink sits below the mouth anchor, especially on Claude's tilted face.
    vec2 fold=p-mouth-(claude?vec2(8.,19.):vec2(0.,7.));
    float lips=1.-smoothstep(.48,1.,length(fold/(claude?vec2(25.,15.):vec2(16.,18.))));
    if(layerDepth!=0.){
        // Remove the painted lip corners as well as the line under the open mouth.
        feather*=1.-lipMix*(1.-smoothstep(.72,1.,length((p-vec2(382.,214.))/vec2(15.5,12.5))));
        if(lipMix==0.){
            float dy=p.y-(smileRest>0.?214.:211.);
            q.y-=lips*dy*mouthOpen*.16;
        }
    }else{
        q.y+=lips*(smileRest*.30*fold.y-mouthOpen*(1.6+2.8*tanh(fold.y*.34)));
    }

    // Bound the *source* as well as the destination to the white of the
    // eye. Half-lidded expressions have a smaller, lower aperture.
    vec4 aperture=left?irisLeft:irisRight;
    vec2 iris=d-aperture.xy;
    float inner=1.-smoothstep(.24,1.,length(iris/aperture.zw));
    float openEye=smilingEyes?0.:1.-smoothstep(.02,.52,blink);
    vec2 shift=-eyeLook*vec2(3.6,2.4);
    shift*=inner*openEye/max(1.,2.1*length(shift/(factor*aperture.zw)));
    q+=shift;
    vec4 c=skin(q,feather);
    if(layerDepth!=0. && smileRest>0. && !smilingEyes){
        vec4 open=paintedEye(q,texture(tex,uv),feather);
        c=mix(open,c,smoothstep(193.,202.,p.y));
    }
    vec2 gleam=(iris+shift/factor+vec2(2.,1.8))/vec2(2.6,1.9);
    c.rgb+=vec3(1.,.93,.99)*eyeGlint*openEye*inner*exp(-dot(gleam,gleam))*c.a;

    // Start a blink at the resting lid height and still reach full closure.
    float lidRest=smilingEyes?0.:eyeDroop;
    if(layerDepth!=0. && (blink>0. || lidRest>0.)){
        // Squeeze only the painted eye band. Fade into the same lid used
        // by the separated eyes before switching expressions at the peak.
        float top=aperture.y>9.?172.:160.;
        float band=smoothstep(top,top+4.,p.y)*(1.-smoothstep(194.,198.,p.y));
        float k=mix(lidRest,1.,blink);
        float sy=190.+(p.y-190.)/max(.08,1.-k);
        float ink=smoothstep(top,top+4.,sy)*(1.-smoothstep(194.,198.,sy));
        vec4 base=texture(tex,uv);
        vec4 squeezed=paintedEye(vec2(q.x,sy),base,feather*ink);
        return mix(c,mix(squeezed,closedLids(p,base),lidMix),band*smoothstep(0.,.09,k));
    }
    if((blink>0. || lidRest>0.) && abs(d.x)<24. && abs(d.y)<27.){
        float k=mix(lidRest,1.,clamp(blink+(left?1.:-1.)*.18*blink*(1.-blink),0.,1.));
        float line=claude?(left?16.:9.)-.012*d.x*d.x:14.-.028*d.x*d.x;
        float mask=smoothstep(-15.,-9.,d.y)*(1.-smoothstep(18.,25.,d.y));
        vec4 shut=texture(closed,uv);
        // Replace the whole eye at closure. The compressed lash converges
        // on the painted lid before the expression texture changes.
        float scaleY=1.-.91*smoothstep(0.,.88,k);
        float sy=line+(d.y-line)/scaleY;
        sy=mix(sy,d.y,smoothstep(line,line+5.,d.y)*(1.-smoothstep(.4,.7,k)));
        float cover=max(smoothstep(.64,.83,k),(1.-smoothstep(-14.,-10.,sy))*smoothstep(0.,.2,k));
        vec2 src=vec2(q.x,eye.y+clamp(sy,-14.,19.)*factor.y);
        if(smilingEyes){
            float arc=9.5+.032*d.x*d.x;
            src.y=p.y+(arc-line)*smoothstep(0.,.8,k);
            cover=step(.8,k);
        }
        vec4 squeezed=skin(src,feather);
        vec4 lid=shut+texture(tex,uv)*(1.-shut.a);
        c=mix(c,mix(squeezed,lid,cover),mask*smoothstep(.0,.95,shut.a));
    }
    return c;
}
void main(){
    vec2 p=uv*size;
    vec4 c;
    if(hasMask){
        // Only the iris UV moves. Its geometry and mask UV are the sclera's.
        vec2 src=p-eyeLook*vec2(4.2,2.8);
        c=texture(tex,src/size);
        vec2 gleam=(src-(layerSide<0.?eyes.xy:eyes.zw)-vec2(.35,-3.35))/vec2(2.6,1.9);
        c.rgb+=vec3(1.,.93,.99)*eyeGlint*exp(-dot(gleam,gleam))*c.a;
        c*=texture(maskTex,uv).a;
    }else{
        c=face && abs(p.x-center.x)<85. && abs(p.y-center.y)<75. ? portrait(p):texture(tex,uv);
    }
    if(openMouth){
        // Exclude the stray cheek and nose marks around the lip artwork.
        c*=1.-smoothstep(.80,1.,length((p-vec2(382.00,188.45))/vec2(15.,12.)));
    }
    if(poseBody){
        // The pose sprites have cutouts either side of the collar. Extend
        // the inner strand behind just those holes, preserving painted necks.
        vec2 q=p-spriteOffset;
        float turn=angle.x*mix(17.,9.,smoothstep(180.,238.,q.y))+angle.z*.135*(238.-q.y);
        float x=abs(q.x-center.x-turn);
        if(x<75. && q.y>166. && q.y<248.){
            // Only taper the flat placeholder extending beyond the neck.
            // Leave the detailed collar and the heart on each sprite intact.
            if(q.y>205. && q.y<233. && abs(q.x-center.x)<36.){
                vec4 flatColor=texture(tex,(vec2(center.x,216.)+spriteOffset)/size);
                float pad=1.-smoothstep(.002,.012,distance(c,flatColor));
                c*=1.-pad*smoothstep(11.,16.,abs(q.x-center.x));
            }
            vec2 strand=vec2(325.-.18*max(0.,x-18.),218.+.36*(q.y-172.));
            float width=44.+30.*smoothstep(166.,211.,q.y);
            float fill=smoothstep(166.,183.,q.y)*(1.-smoothstep(width-5.,width,x));
            c+=texture(lockTex,strand/size)*(1.-c.a)*fill;
        }
    }
    // Both sides of the jaw cut have antialiased edges. Extend the underlying
    // skin two texels into that cut to prevent the dark back layer bleeding in.
    if(claude && kind==1 && p.x>355. && p.x<446. && p.y>222. && p.y<272. && c.a<1.){
        c+=texture(tex,uv+vec2(0.,2.)/size)*(1.-c.a);
    }
    // Let the back hair show through the white matte inside the left lock.
    if(claude && kind>0 && p.x<320. && p.y>145. && p.y<322.) {
        c*=1.-smoothstep(.78,.94,min(c.r,min(c.g,c.b)));
    }
    if(rimStrength>0. && c.a>.02){
        vec2 stepUV=vec2(4.0)/size;
        float outside=min(texture(tex,uv-vec2(stepUV.x,0.)).a,
                          texture(tex,uv+vec2(stepUV.x,0.)).a);
        outside=min(outside,texture(tex,uv-vec2(0.,stepUV.y)).a);
        float edge=max(0.,c.a-outside);
        float highlight=(1.-smoothstep(90.,340.,p.y))*smoothstep(.64,.94,c.g);
        c.rgb=mix(c.rgb,rimTint*c.a,rimStrength*max(edge,.24*highlight));
    }
    color=c*opacity;
}`;

function program(gl) {
  const p=gl.createProgram();
  for (const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const sh=gl.createShader(type);
    gl.shaderSource(sh,src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(sh));
    gl.attachShader(p,sh);
    gl.deleteShader(sh);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
  gl.useProgram(p);
  const uniforms={};
  for (let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++) {
    const key=gl.getActiveUniform(p,i).name;
    uniforms[key]=gl.getUniformLocation(p,key);
  }
  return uniforms;
}

const types={back_hair:0,torso:1,head:2,front_locks:3,ornament:4};
const poses={
  fly:{scaleMul:1,headTilt:-.06,bodyLean:.05,crouch:0,droop:0,breathScale:.96},
  stand:{scaleMul:1,headTilt:0,bodyLean:0,crouch:0,droop:0,breathScale:1},
  sit:{scaleMul:.92,headTilt:.04,bodyLean:.02,crouch:.35,droop:.05,breathScale:.78},
  bench:{scaleMul:1,headTilt:-.12,bodyLean:-.04,crouch:0,droop:.09,breathScale:.7},
  swing:{scaleMul:1,headTilt:.09,bodyLean:.07,crouch:0,droop:.02,breathScale:.92},
  rest:{scaleMul:.91,headTilt:.55,bodyLean:.14,crouch:.55,droop:.38,breathScale:.60},
  lean:{scaleMul:.94,headTilt:-.18,bodyLean:.42,crouch:.12,droop:.08,breathScale:.88},
  gaze_up:{scaleMul:.90,headTilt:-.32,bodyLean:-.18,crouch:-.04,droop:0,breathScale:.95},
  warm_up:{scaleMul:.91,headTilt:.18,bodyLean:.28,crouch:.34,droop:.16,breathScale:.74},
  sketch:{scaleMul:.92,headTilt:-.22,bodyLean:.32,crouch:.08,droop:.04,breathScale:.86}
};
const blush={neutral:.05,happy:.30,pout:.40,shy:.55,smug:.14,thinking:.05,surprise:.20,angry:.26};
// Sclera interiors measured relative to the rig's two eye pivots (dx,dy,rx,ry).
const apertures={
  neutral:[[1,5.6,10.8,7.2],[-1,5.6,10.8,7.2]],
  pout:[[-3,12.6,9,3.3],[-5,12.6,9,3.3]],
  smug:[[3,13,9,3.3],[-2,9.5,9.8,3.6]],
  angry:[[0,11.5,9,3.8],[0,11.5,9,3.8]],
  thinking:[[4,4.6,9.2,6.6],[1,4.6,10,6.6]],
  surprise:[[2,5,12,8.2],[-2,5,12,8.2]],
  claude:[[8,13,11,5],[0,7,11,5]]
};
const clamp=x=>Math.min(1,Math.max(-1,x));
const smooth=x=>{const a=Math.max(0,clamp(x));return a*a*(3-2*a)};

// Skip transparent border cells, retaining the original grid spacing and diagonals.
function mesh(gl,cfg,role) {
  const {gridCols:n,gridRows:m,width:w,height:h}=cfg;
  const coords=[], indices=[], ranges={};
  for(let y=0;y<=m;y++) for(let x=0;x<=n;x++) coords.push(x*w/n,y*h/m);
  const bounds=role==='ruruka'
    ? [[60,120,710,900],[0,110,768,960],[265,60,500,245],[240,150,520,285],[288,5,480,130],[325,136,440,235]]
    : [[0,145,768,950],[40,185,720,960],[280,50,540,285],[283,215,500,688],[430,78,560,305],[300,145,495,272]];
  function addRange([l,t,r,b],id){
    const start=indices.length;
    for(let y=Math.floor(t*m/h);y<Math.ceil(b*m/h);y++) {
      for(let x=Math.floor(l*n/w);x<Math.ceil(r*n/w);x++){
        const a=y*(n+1)+x, c=a+n+1;
        indices.push(a,a+1,c,a+1,c+1,c);
      }
    }
    ranges[id]={count:indices.length-start,offset:start*2};
  }
  if(cfg.rigVersion===2){
    addRange(bounds[1],1); // Painted pose bodies
    for(const layer of cfg.v2Layers) addRange(layer.bounds,layer.id);
  }else bounds.forEach(addRange);
  const vao=gl.createVertexArray();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(coords),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(indices),gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return {vao,ranges};
}

async function loadImage(src,retries=2){
  for(let attempt=0;attempt<=retries;attempt++){
    if(attempt>0) await new Promise(r=>setTimeout(r,400*attempt));
    const img=new Image();
    img.src=attempt>0?src+(src.includes('?')?'&':'?')+'r='+attempt:src;
    try{
      await img.decode();
      return img;
    }catch(err){
      if(attempt===retries) throw err;
    }
  }
}

async function mapLimit(items,limit,fn){
  const out=new Array(items.length);
  let next=0;
  async function worker(){
    while(next<items.length){
      const idx=next++;
      out[idx]=await fn(items[idx],idx);
    }
  }
  await Promise.all(Array.from({length:Math.min(limit,items.length)},worker));
  return out;
}

async function loadRig(gl,role){
  const dir='./assets/'+role+'/';
  const cfg=await (await fetch(dir+'rig_config.json')).json();
  const bodies=Object.entries(cfg.poseBodies||{});
  const layers=cfg.rigVersion===2?cfg.v2Layers:null;
  const sources=layers?cfg.parts.filter(p=>p.kind.startsWith('face_') || p.kind==='head'):cfg.parts;
  const loaded=await mapLimit([...sources,...bodies.map(([,body])=>body),...(layers||[])],4,async part=>{
    const img=await loadImage(dir+part.file);
    const texture=gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D,texture);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE);
    for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D,k,gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img);
    if(!part.kind) return {...part,texture};
    const overlay=part.kind.startsWith('face_')||part.kind==='blush';
    const id=overlay?2:types[part.kind];
    return {texture,id,range:overlay?5:id,key:overlay?part.kind.replace('face_',''):null};
  });
  const parts=loaded.slice(0,sources.length);
  const poseBodies=Object.fromEntries(bodies.map(([key],i)=>[key,loaded[sources.length+i]]));
  const faces=new Map(parts.filter(p=>p.key && p.key!=='blush').map(p=>[p.key,p.texture]));
  const v2Layers=layers && loaded.slice(sources.length+bodies.length);
  if(v2Layers){
    const byId=new Map(v2Layers.map(p=>[p.id,p]));
    for(const layer of v2Layers){
      if(layer.mask) layer.sclera=byId.get(layer.mask);
      layer.kind=({body_back:0,neck:1,body_stand:1,leg:1,skirt:1,staff:1,arm:1,side_lock:3,ornament:4})[layer.group]??2;
    }
  }
  return {role,cfg,faces,poseBodies,v2Layers,parts:v2Layers||parts.filter(p=>!p.key || p.key==='blush'),
          eyeBase:parts.find(p=>p.id===2 && !p.key)?.texture,
          headDepth:v2Layers?.find(p=>p.group==='head_base').depth||0,
          closed:faces.get('blink'),...mesh(gl,cfg,role)};
}

export class Voice {
  constructor(indicator,locked,notify){
    this.indicator=indicator;
    this.locked=locked;
    this.notify=notify;
    this.volume=.75;
    this.muted=false;
    this.level=0;
    this.serial=0;
    this.bufferCache=new Map();
    this.onStateChange=null;
  }
  enable(){
    if(!window.AudioContext) return;
    if(!this.ctx){
      this.ctx=new AudioContext();
      this.analyser=this.ctx.createAnalyser();
      this.analyser.fftSize=1024;
      this.samples=new Float32Array(this.analyser.fftSize);
      this.gain=this.ctx.createGain();
      this.analyser.connect(this.gain).connect(this.ctx.destination);
      this.setVolume(this.volume,this.muted);
    }
    if(this.ctx.state==='suspended'){
      this.ctx.resume().then(()=>this.onStateChange?.('ready',{ctx:this.ctx,volume:this.volume,muted:this.muted})).catch(()=>{});
    }else{
      this.onStateChange?.('ready',{ctx:this.ctx,volume:this.volume,muted:this.muted});
    }
  }
  setVolume(value,muted){
    this.volume=value; this.muted=muted;
    if(this.gain) this.gain.gain.setTargetAtTime(muted?0:value,this.ctx.currentTime,.015);
    if(muted) this.stop();
    this.onStateChange?.('volume',{ctx:this.ctx,volume:value,muted});
  }
  stop(){
    this.serial++;
    if(this.source){
      this.source.onended=null;
      this.source.stop();
      this.source.disconnect();
      this.source=null;
    }
    this.indicator.classList.remove('playing');
    this.onStateChange?.('playing',{playing:false});
  }
  async play(url){
    this.stop();
    if(!url || this.muted) return;
    if(!this.ctx) this.enable();
    if(!this.ctx) return;
    const serial=this.serial;
    if(this.ctx.state==='suspended'){
      try{ await this.ctx.resume(); }catch{}
      if(serial!==this.serial) return;
    }
    if(this.ctx.state!=='running' || this.muted) return;
    try{
      let buffer=this.bufferCache.get(url);
      if(!buffer){
        const res=await fetch(url);
        if(res.status===401){ this.locked(); return; }
        if(!res.ok) throw Error('audio unavailable');
        buffer=await this.ctx.decodeAudioData(await res.arrayBuffer());
        if(url.startsWith('/assets/')) this.bufferCache.set(url,buffer);
      }
      if(serial!==this.serial) return;
      const src=this.source=this.ctx.createBufferSource();
      src.buffer=buffer;
      src.connect(this.analyser);
      src.onended=()=>{
        src.disconnect();
        if(src===this.source){
          this.source=null;
          this.indicator.classList.remove('playing');
          this.onStateChange?.('playing',{playing:false});
        }
      };
      src.start();
      this.indicator.classList.add('playing');
      this.onStateChange?.('playing',{playing:true});
    }catch{
      if(serial===this.serial) this.notify('语音已过期或当前浏览器无法播放');
    }
  }
  sample(dt){
    let sum=0;
    if(this.source){
      this.analyser.getFloatTimeDomainData(this.samples);
      for(const x of this.samples) sum+=x*x;
    }
    const target=this.source?Math.min(1,Math.sqrt(sum/this.samples.length)*6):0;
    this.level+=(target-this.level)*(1-Math.exp(-dt*(target>this.level?32:10)));
    if(this.source) this.indicator.style.setProperty('--energy',this.level.toFixed(2));
    return this.level;
  }
}

export class StageEngine {
  constructor(canvas,voice,poke,particles,onInteract){
    this.canvas=canvas;
    this.voice=voice;
    this.particles=particles;
    this.billboardMode=false;
    this.frameVersion=0;
    this.hitPixel=new Uint8Array(4);
    this.gl=canvas.getContext('webgl2',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,preserveDrawingBuffer:true});
    if(!this.gl) throw Error('WebGL2 unavailable');
    this.setup();
    this.expression=this.activeExpression='neutral';
    this.s={x:0,y:0,z:0,bx:0,bz:0,blush:0,angry:0,mouthOpen:0,browLift:0,nod:0};
    this.eyeLook=[0,0];
    this.saccade=[0,0];
    this.nextSaccade=0;
    this.speaking=this.smilingEyes=false;
    this.gazeTarget=null;
    this.springs={};
    this.onInteract=onInteract;
    this.cooldown={};
    this.dragOffset=[0,0];
    this.poseBlend={...poses.stand};
    this.carried=false;
    this.activeHeadOffset=[0,0];
    this.headDrift=[0,0];
    this.bodyWeights={stand:1};
    this.activeBodyKey='stand';
    this.setPose('stand');
    this.userZoom=this.zoomTarget=1;
    this.landSpeed=this.rub=this.petGlow=0;
    this.rimTint=[1,1,1];
    this.rimStrength=0;
    this.last=this.due=0;
    this.nextBlink=performance.now()+2800;
    this.action=null;
    this.limbHeld={armL:false,armR:false,legL:false,legR:false};
    this.limbVal={armL:0,armR:0,legL:0,legR:0};
    this.windBoost=0;
    this.nextIdleAct=performance.now()+14000;
    this.tempBlush=0;
    this.manual={headX:0,headY:0,headZ:0,eyeClose:0,browOffset:0,mouthManual:0,blushManual:0,
      armL:0,armR:0,staffTwist:0,legL:0,legR:0,crouch:0,bodyX:0,skirtFlare:0};
    this.layerHidden=new Set();
    this.actionPrevMood=null;
    this.actionTempMood=null;
    this.tick=this.tick.bind(this);
    this.bindGestures(poke);
    canvas.addEventListener('pointermove',e=>{
      const r=canvas.getBoundingClientRect();
      this.pointer=[e.clientX-r.left,e.clientY-r.top];
      this.updateGaze();
    });
    canvas.addEventListener('pointerleave',()=>this.pointer=this.gaze=null);
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();this.rig=null;});
    canvas.addEventListener('webglcontextrestored',()=>{this.setup();this.setRole(this.role)});
    new ResizeObserver(()=>this.resize()).observe(canvas);
    requestAnimationFrame(this.tick);
  }
  setSpeaking(active){ this.speaking=!!active; }
  updateGaze(){
    if(!this.origin || !this.pointer) return;
    this.gaze=[clamp((this.pointer[0]-this.eyeX)/this.width*2),
      clamp((this.pointer[1]-this.eyeY)/(this.height*.46))];
  }
  setScreenEye(screenX,screenY){
    if(!this.billboardMode) return;
    this.eyeX=screenX;
    this.eyeY=screenY;
    this.updateGaze();
  }
  setGazeTarget(nx,ny){
    this.gazeTarget=nx==null?null:[clamp(nx),clamp(ny)];
  }
  setManualParam(key,value){
    if(Object.hasOwn(this.manual,key)) this.manual[key]=Number(value)||0;
  }
  setLayerVisible(tag,visible){
    if(visible) this.layerHidden.delete(tag);
    else this.layerHidden.add(tag);
  }
  bounceHair(){
    const bump=(k,dv)=>{ const v=this.springs[k]??={x:0,v:0}; v.v+=dv; };
    bump('bob',-18); bump('swing',12); bump('front',10); bump('back',8);
    bump('veil',9); bump('skirt',11); bump('arms',10);
    this.s.nod=Math.max(this.s.nod,.55);
  }
  stopAction(){
    this.action=null;
    if(this.actionTempMood && this.expression===this.actionTempMood && this.actionPrevMood){
      this.expression=this.actionPrevMood;
    }
    this.actionTempMood=this.actionPrevMood=null;
  }
  resetManual(){
    for(const k in this.manual) this.manual[k]=0;
    for(const k in this.limbHeld) this.limbHeld[k]=false;
    this.windBoost=0;
    this.layerHidden.clear();
    this.stopAction();
  }
  playAction(name){
    const aliases={wave:'cast_spell',hop:'happy_hop',shy:'shy_fidget',huff:'pout_huff'};
    const key=aliases[name]||name;
    const specs={
      cast_spell:{dur:2800,mood:null},
      greeting:{dur:2500,mood:'happy'},
      curtsy:{dur:2600,mood:'happy'},
      head_tilt:{dur:2200,mood:null},
      sway:{dur:3000,mood:null},
      shy_fidget:{dur:2500,mood:'shy'},
      pout_huff:{dur:2200,mood:'pout'},
      happy_hop:{dur:1600,mood:'happy'}
    };
    const spec=specs[key];
    if(!spec) return false;
    if(this.actionTempMood && this.expression===this.actionTempMood && this.actionPrevMood){
      this.expression=this.actionPrevMood;
    }
    this.actionPrevMood=this.expression;
    this.actionTempMood=spec.mood;
    if(spec.mood) this.expression=spec.mood;
    this.action={name:key,start:performance.now(),duration:spec.dur};
    return true;
  }
  setLimbControl(channel,active){
    if(Object.hasOwn(this.limbHeld,channel)) this.limbHeld[channel]=!!active;
  }
  setWind(value){
    this.windBoost=Math.max(0,Math.min(1,Number(value)||0));
  }
  sampleAction(now){
    const out={hx:0,hy:0,hz:0,bx:0,bz:0,crouch:0,hopY:0,armL:0,armR:0,staffExtra:0,legL:0,legR:0,skirtFlare:0,blush:0,mouth:0,brow:0,wind:0};
    const act=this.action;
    if(!act) return out;
    const u=(now-act.start)/act.duration;
    if(u>=1){ this.stopAction(); return out; }
    const env=Math.sin(Math.PI*u);
    const wave2=Math.sin(Math.PI*2*u)*env;
    switch(act.name){
      case 'cast_spell':
        out.armR=.92*env;
        out.staffExtra=.24*Math.sin(u*Math.PI*5)*env;
        out.armL=.46*env;
        out.hy=-.30*env;
        out.hz=.32*env;
        out.bx=.26*env;
        out.hopY=.18*Math.sin(u*Math.PI*2)*env;
        out.mouth=(.28+.32*Math.abs(Math.sin(u*Math.PI*5)))*env;
        out.brow=.35*env;
        out.skirtFlare=.52*env;
        out.wind=.45*env;
        break;
      case 'greeting':
        out.hopY=.42*Math.sin(Math.PI*Math.min(1,u*2.4))*(u<.42?1:0);
        out.armL=(.78+.22*Math.sin(u*Math.PI*5))*env;
        out.armR=.36*env;
        out.staffExtra=.05*wave2;
        out.hz=.42*env;
        out.bx=.22*env;
        out.blush=.25*env;
        break;
      case 'curtsy':
        out.crouch=.44*env;
        out.hy=.48*env;
        out.hz=.22*env;
        out.armL=.72*env;
        out.armR=.20*env;
        out.legL=-.18*env;
        out.legR=-.18*env;
        out.skirtFlare=.82*env;
        out.blush=.24*env;
        break;
      case 'head_tilt':
        out.hz=.78*env;
        out.hx=.52*env;
        out.bx=.28*env;
        out.armL=.36*env;
        out.brow=.42*env;
        out.blush=.26*env;
        break;
      case 'sway':
        out.bx=.82*wave2;
        out.bz=.68*wave2;
        out.hx=-.28*wave2;
        out.hz=.48*wave2;
        out.armL=Math.max(0,wave2)*.44;
        out.armR=Math.max(0,-wave2)*.44;
        out.legL=Math.max(0,wave2)*.38;
        out.legR=Math.max(0,-wave2)*.38;
        out.skirtFlare=.50*Math.abs(wave2);
        out.wind=.25*env;
        break;
      case 'shy_fidget':
        out.hy=.48*env;
        out.hz=-.42*env;
        out.crouch=.18*env;
        out.armL=.52*env;
        out.legL=Math.max(0,Math.sin(u*Math.PI*3))*.28*env;
        out.legR=Math.max(0,-Math.sin(u*Math.PI*3))*.28*env;
        out.blush=.65*env;
        break;
      case 'pout_huff':
        out.hz=-.44*env;
        out.hx=.58*env;
        out.bz=-.38*env;
        out.hopY=.15*Math.sin(u*Math.PI*3)*env;
        out.armL=.52*env;
        out.legR=.40*env;
        out.skirtFlare=.28*env;
        break;
      case 'happy_hop':
        if(u<.26){
          const c=Math.sin(Math.PI*u/.26);
          out.crouch=.34*c;
          out.hopY=-.35*c;
          out.skirtFlare=.38*c;
        }else{
          const k=(u-.26)/.74, jump=Math.sin(Math.PI*k);
          out.hopY=1.05*jump;
          out.crouch=.08*(1-jump);
          out.armL=.74*jump;
          out.armR=.68*jump;
          out.staffExtra=.14*jump;
          out.legL=.28*jump;
          out.legR=.28*jump;
          out.skirtFlare=.96*jump;
          out.hy=-.26*jump;
          out.wind=.40*jump;
        }
        break;
    }
    return out;
  }
  updateBlink(now){
    const smile=this.rig.role==='ruruka' && this.expression==='happy' && this.pose!=='rest' &&
      this.pose!=='lean' && !this.gaze && !this.gazeTarget;
    const pending=this.expression!==this.activeExpression || smile!==this.smilingEyes;
    if(!this.blinkCycle && (pending || (!smile && now>=this.nextBlink))){
      this.blinkCycle={start:now,transition:pending,repeat:this.repeatBlink};
      this.repeatBlink=false;
    }
    const cycle=this.blinkCycle;
    if(!cycle) return 0;
    if(pending) cycle.transition=true;
    const close=cycle.transition?110:86,open=cycle.transition?120:145;
    let blink;
    if(cycle.peak==null){
      blink=smooth((now-cycle.start)/close);
      // Always display a fully closed frame, even on a slow GPU.
      if(blink>=1) cycle.peak=now;
    }else{
      blink=1-smooth((now-cycle.peak)/open);
      if(blink<=0){
        this.blinkCycle=null;
        this.repeatBlink=this.pose!=='rest' && !cycle.transition && !cycle.repeat && Math.random()<.18;
        this.nextBlink=now+(this.repeatBlink?95+Math.random()*75:
          this.pose==='rest'?3700+Math.random()*1000:2400+Math.random()*2400);
      }
    }
    if(pending && blink>=.86){
      if(this.activeExpression!==this.expression) this.s.nod=1;
      this.activeExpression=this.expression;
      this.smilingEyes=smile;
    }
    return blink;
  }
  interact(kind,emotion){
    const now=performance.now();
    if(now<this.cooldown[kind]) return;
    this.cooldown[kind]=now+2200;
    this.onInteract?.({kind,emotion});
  }
  bindGestures(poke){
    const c=this.canvas;
    const dragPosition=(e,g)=>({normX:this.eyeX/this.width,normY:this.eyeY/this.height,
      clientX:e.clientX,clientY:e.clientY,dx:e.clientX-g.x,dy:e.clientY-g.y,mx:g.mx,my:g.my,
      dragOffset:this.dragOffset.slice()});
    c.addEventListener('pointerdown',e=>{
      if(!e.isPrimary || e.button!==0 || this.gesture) return;
      const part=this.hit(e.clientX,e.clientY);
      if(!part) return;
      const {clientX:x,clientY:y,timeStamp:t}=e;
      this.resetting=false;
      this.landSpeed=0;
      this.gesture={id:e.pointerId,part,x,y,lastX:x,lastY:y,t,path:0,rubbing:0,
        start:this.dragOffset.slice(),turnX:x,turnTime:t,direction:0,turns:0};
      c.setPointerCapture(e.pointerId);
      c.style.cursor='grabbing';
    });
    const move=e=>{
      const g=this.gesture;
      if(!g || e.pointerId!==g.id) return;
      const x=e.clientX,y=e.clientY,t=e.timeStamp;
      const mx=x-g.lastX,my=y-g.lastY,dx=x-g.x,dy=y-g.y;
      if(!mx&&!my) return;
      const elapsed=Math.max(12,t-g.t);
      g.lastX=x;g.lastY=y;g.t=t;g.mx=mx;g.my=my;
      g.path+=Math.hypot(mx,my);
      g.rubbing+=Math.abs(mx);
      if(g.path<8) return;
      const vx=clamp(mx/elapsed),vy=clamp(my/elapsed);
      if(!g.drag && g.part==='head' && Math.abs(dy)<=24 && Math.abs(dx)<=Math.max(88,100*this.scale)){
        if(g.rubbing>=18){
          this.rub=vx;
          this.petGlow=1;
          this.interact('pet','shy');
        }
        return;
      }
      if(!g.drag){
        g.drag=true;
        this.onDragStart?.(dragPosition(e,g));
      }
      if(!this.billboardMode){
        this.dragOffset=[g.start[0]+dx,g.start[1]+dy];
        this.transform();
      }
      this.onDragMove?.(dragPosition(e,g));
      if(this.pose!=='fly' && (this.billboardMode || this.dragOffset[1]<-36)) this.interact('lift','surprise');
      const stroke=x-g.turnX;
      if(Math.abs(stroke)>=28){
        const dir=Math.sign(stroke);
        g.turns=t-g.turnTime>420?0:g.turns+Number(g.direction===-dir);
        g.direction=dir;g.turnX=x;g.turnTime=t;
        if(g.turns>=2){ this.interact('shake','pout');g.turns=0; }
      }
      // Integrate velocity over the input interval, not once per device event.
      const weight=Math.min(elapsed,60)/40;
      for(const [key,dv] of [['back',-vx*4],['front',-vx*3],['swing',-vx*5],
        ['bob',vy*5],['follow',-vx*2.5+vy*2]]){
        const spring=this.springs[key]??={x:0,v:0};
        spring.v=12*clamp((spring.v+dv*weight)/12);
      }
    };
    c.addEventListener('pointermove',move);
    const end=e=>{
      const g=this.gesture;
      if(!g || e.pointerId!==g.id) return;
      if(e.type==='pointerup') move(e);
      this.gesture=null;
      c.style.cursor='';
      if(c.hasPointerCapture(e.pointerId)) c.releasePointerCapture(e.pointerId);
      if(g.drag){
        this.pointer=this.gaze=null;
        this.onDragEnd?.({...dragPosition(e,g),cancelled:e.type!=='pointerup'});
      }
      if(e.type==='pointerup' && g.path<8) poke(g.part);
    };
    for(const type of ['pointerup','pointercancel','lostpointercapture']) c.addEventListener(type,end);
    c.addEventListener('wheel',e=>{
      if(this.billboardMode || !this.rig || !e.deltaY) return;
      e.preventDefault();
      const unit=e.deltaMode===1?16:e.deltaMode===2?c.clientHeight:1;
      const old=this.zoomTarget;
      this.resetting=false;
      const zoom=old*Math.exp(-e.deltaY*unit*.001);
      this.zoomTarget=Math.max(.7,Math.min(1.6,zoom));
      if(old<1.32 && this.zoomTarget>=1.32) this.interact('closeup','shy');
    },{passive:false});
  }
  setPose(pose,anchor=null){
    this.pose=Object.hasOwn(poses,pose)?pose:'stand';
    this.selectBody();
    this.canvas.dataset.pose=this.pose;
    this.setPoseAnchor(anchor);
    this.resetting=false;
    this.landSpeed=0;
  }
  setCarried(active){
    this.carried=!!active && !!this.rig?.poseBodies.carry;
    this.selectBody();
  }
  getCurrentHeadOffset(){ return [...this.activeHeadOffset]; }
  get backHairOpacity(){ return this.bodyWeights.stand||0; }
  selectBody(){
    const bodies=this.rig?.poseBodies;
    // Share the sit texture and its calibrated collar offset [0, 76.6].
    const pose=this.pose==='bench'||this.pose==='swing'?'sit':this.pose;
    const key=this.carried && bodies?.carry?'carry':bodies?.[pose]?pose:'stand';
    if(key===this.activeBodyKey) return;
    // A rapid drop/cancel can interrupt a fade. Start from all visible weights.
    this.bodyFade={start:performance.now(),from:{...this.bodyWeights}};
    this.activeBodyKey=key;
  }
  updateBody(now){
    if(!this.bodyFade) return;
    const {start,from}=this.bodyFade,key=this.activeBodyKey;
    const mix=smooth((now-start)/180);
    const weights={};
    for(const k in from) weights[k]=from[k]*(1-mix);
    weights[key]=(weights[key]||0)+mix;
    this.bodyWeights=mix===1?{[key]:1}:weights;
    if(mix===1) this.bodyFade=null;
    const offset=this.activeHeadOffset;
    offset[0]=offset[1]=0;
    for(const k in this.bodyWeights){
      const body=this.rig.poseBodies[k];
      if(!body) continue;
      offset[0]+=body.headOffset[0]*this.bodyWeights[k];
      offset[1]+=body.headOffset[1]*this.bodyWeights[k];
    }
  }
  setPoseAnchor(anchor){
    this.poseAnchor=anchor;
  }
  get behindDesk(){ return this.pose==='sit' || this.pose==='rest'; }
  resetView(){
    this.setPose('stand');
    this.resetting=true;
    this.zoomTarget=1;
    this.landSpeed=0;
  }
  get viewChanged(){
    return this.pose!=='stand'||this.dragOffset.some(Boolean)||this.userZoom!==1||this.zoomTarget!==1;
  }
  setRimLight(hexOrVec3,strength){
    if(typeof hexOrVec3==='string') hexOrVec3=parseInt(hexOrVec3.replace('#',''),16);
    this.rimTint=typeof hexOrVec3==='number'
      ? [hexOrVec3>>16&255,hexOrVec3>>8&255,hexOrVec3&255].map(v=>v/255)
      : hexOrVec3;
    this.rimStrength=Math.max(0,clamp(strength));
  }
  setup(){
    const gl=this.gl;
    this.u=program(gl);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
    gl.uniform1i(this.u.closed,1);
    gl.uniform1i(this.u.facePatch,2);
    gl.uniform1i(this.u.maskTex,3);
    gl.uniform1i(this.u.eyeBase,4);
    gl.uniform1i(this.u.lockTex,5);
    gl.uniform1i(this.u.tex,0);
    this.cache={};
  }
  async setRole(role){
    this.role=role;
    const pending=this.cache[role]??=loadRig(this.gl,role).catch(err=>{
      delete this.cache[role];
      throw err;
    });
    const rig=await pending;
    this.activate?.();
    if(this.role!==role || this.rig===rig) return;
    this.rig=rig;
    this.bodyFade=null;
    this.bodyWeights={stand:1};
    this.activeBodyKey='stand';
    this.activeHeadOffset.fill(0);
    this.headDrift.fill(0);
    this.setCarried(false);
    const {gl,u}=this,{cfg,vao}=rig,p=cfg.pivots;
    gl.bindVertexArray(vao);
    gl.uniform1f(u.layerDepth,0);
    gl.uniform1f(u.layerRot,0);
    gl.uniform1i(u.hasMask,false);
    if(rig.v2Layers){
      gl.activeTexture(gl.TEXTURE4);
      gl.bindTexture(gl.TEXTURE_2D,rig.eyeBase);
      gl.activeTexture(gl.TEXTURE5);
      gl.bindTexture(gl.TEXTURE_2D,rig.v2Layers.find(l=>l.group==='side_lock').texture);
    }
    gl.uniform1i(u.claude,role==='claude'?1:0);
    gl.uniform2f(u.size,cfg.width,cfg.height);
    gl.uniform2fv(u.center,p.headCenter);
    gl.uniform2fv(u.neck,p.neck);
    gl.uniform2fv(u.waist,p.waist);
    gl.uniform2fv(u.grip,p.grip||p.chest);
    gl.uniform2fv(u.ornament,p.ornament);
    gl.uniform2f(u.roots,p.lockLeftRoot[1],p.lockRightRoot[1]);
    gl.uniform1f(u.backRoot,p.backHairRootY);
    gl.uniform4f(u.eyes,...p.eyeLeft,...p.eyeRight);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D,rig.closed);
    gl.activeTexture(gl.TEXTURE0);
    this.resize();
    this.canvas.dataset.role=role;
    if(this.billboardMode) this.onBufferChange?.(this.getBufferMetrics());
  }
  getBufferMetrics(){
    const cfg=this.rig?.cfg;
    const rigWidth=cfg?.width??768,rigHeight=cfg?.height??960;
    // Both torso alpha masks reach row 959. Use its bottom edge, in top-down UVs.
    const headY=cfg?.pivots.headCenter[1]??175;
    return {width:896,height:1024,rigWidth,rigHeight,trueBody:!!cfg?.poseBodies,
      headX:(cfg?.pivots.headCenter[0]??384)-rigWidth/2,
      footNormY:(32+rigHeight)/1024,headNormY:(32+headY)/1024};
  }
  setBillboardMode(active){
    if(this.billboardMode===active) return;
    this.billboardMode=active;
    this.canvas.classList.toggle('billboard-3d',active);
    this.dragOffset=[0,0];
    this.landSpeed=0;
    this.eyeX=this.width/2;
    this.eyeY=this.height/2;
    this.pointer=this.gaze=null;
    if(active) this.userZoom=this.zoomTarget=1;
    else this.setCarried(false);
    this.resize();
  }
  resize(){
    const {gl,u,canvas}=this;
    const width=canvas.clientWidth,height=canvas.clientHeight,dpr=Math.min(devicePixelRatio,2);
    if(!width || !height) return;
    this.width=width;this.height=height;
    if(this.billboardMode){
      const m=this.getBufferMetrics();
      if(canvas.width!==m.width) canvas.width=m.width;
      if(canvas.height!==m.height) canvas.height=m.height;
      gl.viewport(0,0,m.width,m.height);
      gl.uniform2f(u.res,m.width,m.height);
      this.baseScale=this.scale=1;
      this.origin=[64,32];
      gl.uniform1f(u.scale,1);
      gl.uniform2fv(u.origin,this.origin);
      return;
    }
    if(!this.rig) return;
    canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);
    gl.viewport(0,0,canvas.width,canvas.height);
    gl.uniform2f(u.res,width,height);
    const w=width,h=height;
    const claude=this.rig.role==='claude',p=this.rig.cfg.pivots;
    const top=Math.min(h*.108,100);
    // Reserve a little room at the right for the tip of Ruruka's staff.
    const fit=claude?w/350:Math.max(w/738,Math.min(w/425,(h-top)/760));
    this.baseScale=Math.min((h-top)/(claude?555:612),fit);
    const offset=claude?0:Math.min(w*.045,Math.max(0,396*this.baseScale-w/2));
    this.homeX=width/2-offset;
    this.homeY=top+(p.headCenter[1]-(claude?56:10))*this.baseScale;
    this.transform();
  }
  transform(){
    const {width:w,height:h,gl,u,dragOffset:d}=this;
    const [cx,cy]=this.rig.cfg.pivots.headCenter;
    this.scale=this.baseScale*this.userZoom*this.poseBlend.scaleMul;
    const margin=Math.min(w*.32,112*this.scale);
    d[0]=Math.min(w-margin-this.homeX,Math.max(margin-this.homeX,d[0]));
    d[1]=Math.min(h*.34,Math.max(-h*.28,d[1]));
    this.eyeX=this.homeX+d[0];
    this.eyeY=this.homeY+d[1]+(this.baseScale-this.scale)*100;
    this.origin=[this.eyeX-cx*this.scale,this.eyeY-cy*this.scale];
    gl.uniform2fv(u.origin,this.origin);
    gl.uniform1f(u.scale,this.scale);
  }
  updateView(dt){
    const d=this.dragOffset,b=this.poseBlend,goal=poses[this.pose],anchor=this.poseAnchor;
    const painted=!!this.rig.poseBodies[this.activeBodyKey];
    const blend=1-Math.exp(-dt*8);
    const dir=anchor?.leanDir ?? 1;
    for(const key in b){
      let target=key==='bodyLean'||key==='headTilt'?goal[key]*dir:goal[key];
      if(painted){
        if(key==='scaleMul') target=1;
        if(key==='crouch') target=0;
        if(key==='bodyLean') target*=.26;
        if(key==='headTilt') target*=.55;
      }
      b[key]+=(target-b[key])*blend;
      if(Math.abs(b[key]-target)<.0001) b[key]=target;
    }
    if(this.billboardMode || this.viewChanged || this.scale!==this.baseScale*this.userZoom*b.scaleMul){
      const ease=1-Math.exp(-dt*12);
      if(this.billboardMode){
        this.userZoom=this.zoomTarget=1;
        // Cancel the vertex shader's lower-body shortening at the foot baseline.
        this.origin[1]=32+410*.16*b.crouch;
        this.gl.uniform2fv(this.u.origin,this.origin);
        this.onView?.(this.eyeX/this.width);
        return;
      }
      this.userZoom+=(this.zoomTarget-this.userZoom)*ease;
      if(Math.abs(this.userZoom-this.zoomTarget)<.0005) this.userZoom=this.zoomTarget;
      if(this.resetting){
        d[0]*=1-ease;
        if(Math.abs(d[0])<.25){ d[0]=0;this.resetting=false; }
      }
      if(!this.gesture?.drag && this.pose!=='stand' && anchor){
        const scale=this.baseScale*this.userZoom*b.scaleMul;
        const x=Math.max(.12,Math.min(.88,anchor.x))*this.width;
        const y=Math.max(.29,Math.min(.55,anchor.y))*this.height;
        d[0]+=(x-this.homeX-d[0])*blend;
        d[1]+=(y-this.homeY-(this.baseScale-scale)*100-d[1])*blend;
      }else if(!this.gesture && this.pose==='stand' && (d[1]||this.landSpeed)){
        // Exact damped oscillation keeps the soft landing stable at low FPS.
        const y=d[1],v=this.landSpeed+9*y,a=dt*12;
        d[1]=Math.exp(-9*dt)*(d[1]*Math.cos(a)+v*Math.sin(a)/12);
        this.landSpeed=Math.exp(-9*dt)*(v*Math.cos(a)-12*y*Math.sin(a))-9*d[1];
        if(Math.abs(d[1])<.2 && Math.abs(this.landSpeed)<4) d[1]=this.landSpeed=0;
      }
      this.transform();
    }
    this.onView?.(this.eyeX/this.width);
  }
  hit(clientX,clientY){
    if(this.billboardMode) return this.billboardHit?.(clientX,clientY)??null;
    const r=this.canvas.getBoundingClientRect();
    return this.hitBuffer(clientX-r.left,clientY-r.top);
  }
  hitBuffer(x,y){
    if(!this.rig || !this.origin) return null;
    const p=this.rig.cfg.pivots;
    const by=(y-this.origin[1])/this.scale;
    const bx=(x-this.origin[0])/this.scale-p.headCenter[0];
    const [ox,oy]=this.activeHeadOffset;
    const claude=this.rig.role==='claude';
    const dx=Math.abs(bx-ox-(claude?this.s.x*12:this.headDrift[0]));
    const dy=by-oy-p.headCenter[1]-(claude?this.s.y*10:this.headDrift[1]);
    let part=null;
    if(dx<(claude?112:105) && dy>(claude?-140:-158) && by-oy<p.neck[1]){
      part=dy>2 && dy<(claude?52:41) && dx>12 && dx<(claude?70:51)?'cheek':'head';
    }else if(!claude && this.pose==='stand' && bx>82 && by>130 && by<460){
      part='staff';
    }else if(by>=p.neck[1]+oy && by<this.rig.cfg.height && Math.abs(bx)<Math.min(210,93+(by-p.neck[1])*.44)) part='body';
    if(this.billboardMode && part){
      // Check just the candidate pixel, including gaps inside the animated silhouette.
      const gl=this.gl;
      gl.readPixels(Math.floor(x),this.canvas.height-1-Math.floor(y),1,1,gl.RGBA,gl.UNSIGNED_BYTE,this.hitPixel);
      if(this.hitPixel[3]<16) return null;
    }
    return part;
  }
  jiggle(part='cheek'){
    const bump=(key,dv)=>{
      const v=this.springs[key]??={x:0,v:0};
      v.v+=dv;
    };
    if(part==='head'){
      this.s.y-=.35;
      bump('bob',-18);
      bump('front',5);
      bump('back',4);
      bump('follow',-6);
      this.playAction('head_tilt');
      this.tempBlush=Math.max(this.tempBlush,.35);
    }else if(part==='staff'){
      this.playAction('wave');
      bump('front',9);
      bump('swing',11);
      bump('arms',14);
    }else if(part==='body'){
      this.s.y+=.28;
      this.s.z+=.35;
      bump('back',9);
      bump('front',11);
      bump('swing',12);
      bump('bob',14);
      bump('follow',8);
      this.playAction('hop');
    }else{
      const side=Math.random()<.5?-1:1;
      this.s.x+=side*.42;
      this.s.z+=side*.32;
      bump('front',side*10);
      bump('back',side*8);
      bump('swing',side*12);
      bump('bob',6);
      this.playAction('shy');
      this.tempBlush=Math.max(this.tempBlush,.55);
    }
  }
  spring(key,target,k,d,dt,impulse=0){
    const v=this.springs[key]??={x:0,v:0};
    v.v-=impulse;
    v.v+=((target-v.x)*k-v.v*d)*dt;
    v.x+=v.v*dt;
    return clamp(v.x);
  }
  // Evaluate the vertex transform at headCenter for picking and projection.
  updateHeadDrift(follow,breath){
    const {headCenter:[cx,cy],neck,waist,grip}=this.rig.cfg.pivots;
    const [ox,oy]=this.activeHeadOffset,{s,poseBlend:pose}=this;
    const depth=this.rig.headDepth;
    let x=cx+11.7*s.x,y=cy+10.6*s.y;
    const rotate=([px,py],a)=>{
      const c=Math.cos(a),sn=Math.sin(a),dx=x-px,dy=y-py;
      x=px+c*dx-sn*dy;
      y=py+sn*dx+c*dy;
    };
    if(depth){
      rotate(neck,s.z*.135);
      x+=8.5*depth*s.x; y+=6.2*depth*s.y;
      rotate(neck,pose.headTilt*.36);
    }else rotate(neck,s.z*.135+pose.headTilt*.36);
    x+=ox; y+=oy;
    rotate(waist,pose.bodyLean*.21);
    rotate(grip,.012*follow);
    rotate(waist,.026*s.bz);
    this.headDrift[0]=x+s.bx*9.2-cx-ox;
    this.headDrift[1]=y-breath*7.4-cy-oy;
  }
  drawTorso(part,range,t){
    const {gl,u}=this;
    // Premultiplied dissolve. Composite the standing torso over its own
    // weighted veil first, then sum the already-composited painted sprites.
    const standing=this.backHairOpacity;
    if(standing){
      gl.blendColor(0,0,0,standing);
      gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
      gl.bindTexture(gl.TEXTURE_2D,part.texture);
      gl.drawElements(gl.TRIANGLES,range.count,gl.UNSIGNED_SHORT,range.offset);
    }
    this.drawPoseBodies(range,t);
  }
  drawPoseBodies(range,t){
    const {gl,u,rig,bodyWeights}=this,dissolving=!!this.bodyFade;
    if(dissolving) gl.blendFunc(gl.ONE,gl.ONE);
    for(const key in bodyWeights){
      const body=rig.poseBodies[key];
      if(!body || !bodyWeights[key]) continue;
      gl.uniform2fv(u.spriteOffset,body.headOffset);
      const breeze=key==='sit' && this.pose==='swing'?5*Math.sin(t*1.95+.5):0;
      const lift=this.pose==='bench'?76:this.pose==='swing'?54:0;
      gl.uniform1f(u.shinLift,key==='sit'?lift:0);
      gl.uniform1i(u.flying,key==='fly');
      if(key==='fly') gl.uniform3f(u.poseMotion,4*Math.sin(t*2.1),2.6*Math.sin(t*2.15+.6),3*Math.sin(t*1.7));
      else gl.uniform3f(u.poseMotion,key==='carry'?8*Math.sin(t*3.8):breeze,
        key==='warm_up'?Math.sin(t*3.1):0,key==='sketch'?Math.sin(t*5.4+.6*Math.sin(t*2)):0);
      gl.uniform1f(u.opacity,bodyWeights[key]);
      gl.bindTexture(gl.TEXTURE_2D,body.texture);
      gl.drawElements(gl.TRIANGLES,range.count,gl.UNSIGNED_SHORT,range.offset);
    }
    gl.uniform2f(u.spriteOffset,0,0);
    gl.uniform1i(u.flying,false);
    gl.uniform1f(u.shinLift,0);
    gl.uniform3f(u.poseMotion,0,0,0);
    if(dissolving) gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
  }
  drawV2(t,dt,blink,impulse,nod,breeze,wind,front,follow,act){
    const {gl,u,rig,s,poseBlend,activeExpression:mood}=this;
    const p=rig.cfg.pivots,standing=this.backHairOpacity;
    const painted=rig.faces.has(mood);
    const lid=blink+(1-blink)*(this.smilingEyes?0:poseBlend.droop);
    const shut=smooth((lid-.68)/.17);
    const open=smooth((s.mouthOpen-.04)/.21);
    // Only surprise keeps a fixed open-mouth painting; happy now closes silently and opens on speech.
    const paintedOpen=mood==='surprise';
    const lips=paintedOpen?0:painted && mood!=='happy'?smooth((s.mouthOpen-.068)/.068):open;
    gl.uniform1f(u.lidMix,shut);
    gl.uniform1f(u.lipMix,mood==='happy'?1:paintedOpen?0:smooth((s.mouthOpen-.04)/.065));
    const veil=this.spring('veil',.42*Math.sin(t*1.03)+.48*breeze-.3*s.z,19,5,dt,impulse*.5);
    const left=this.spring('leftLock',front+.15*Math.sin(t*2.2),62,7,dt,impulse*.85);
    const right=this.spring('rightLock',front-.12*Math.sin(t*2.6+.4),55,6.6,dt,impulse);
    const fringe=this.spring('fringe',front*.6-.24*s.x,105,9,dt,impulse+.22*nod);
    const arms=this.spring('arms',follow+.18*Math.sin(t*1.6),34,8,dt,impulse*.32);
    const skirtSwing=this.spring('skirt',.35*breeze-.42*s.bx,28,5.8,dt,impulse*.45);
    const armL=act.armL+this.limbVal.armL+this.manual.armL;
    const armR=act.armR+this.limbVal.armR+this.manual.armR;
    const legL=act.legL+this.limbVal.legL+this.manual.legL;
    const legR=act.legR+this.limbVal.legR+this.manual.legR;
    const crouch=act.crouch+this.manual.crouch*.45;
    const skirtFlare=act.skirtFlare+this.manual.skirtFlare;
    const hidden=this.layerHidden;

    // Constant source weight with unweighted destination attenuation is
    // equivalent to fading the fully composited stack, including the neck.
    if(standing && standing<1){
      gl.blendColor(0,0,0,standing);
      gl.blendFunc(gl.CONSTANT_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    }
    for(const layer of rig.v2Layers){
      const {id,kind,group,side,sclera}=layer;
      if(hidden.has(id))continue;
      if(kind<2 && !standing) continue;
      if((id==='01_back_veil' && hidden.has('veil')) ||
         ((group==='staff'||group==='side_lock'||group==='ornament'||group==='blush') && hidden.has(group))) continue;
      const face=group==='head_base';
      if(face && standing<1){
        gl.uniform1i(u.kind,1);
        gl.uniform1i(u.face,false);
        gl.uniform1f(u.layerDepth,0);
        gl.uniform1f(u.layerRot,0);
        gl.uniform1f(u.rimStrength,this.rimStrength);
        gl.uniform1i(u.poseBody,true);
        this.drawPoseBodies(rig.ranges[1],t);
        gl.uniform1i(u.poseBody,false);
      }
      const eye=group.startsWith('eye_');
      if(painted && (eye || group==='brow' || (group==='mouth_closed' && mood!=='happy'))) continue;
      let alpha=1,sx=1,sy=1,px=0,py=0,dx=0,dy=0,swing=0,rot=0;
      if(face){
        px=p.headCenter[0]; py=185;
        sx=1-.045*Math.abs(s.x);
      }else if(eye || group==='brow'){
        const pivot=side<0?p.eyeLeft:p.eyeRight;
        px=pivot[0]; py=p.blinkLineY;
        sx=1-.1*Math.max(0,-side*s.x);
        if(eye){
          sy=Math.max(.06,1-lid);
          alpha=1-shut;
        }else dy=-s.browLift-s.nod*1.25;
      }else if(group==='mouth_open'){
        const m=Math.min(1,s.mouthOpen);
        alpha=lips;
        px=p.mouthCenter[0]; py=p.mouthCenter[1];
        sx=.72+.28*Math.sqrt(m);
        sy=.16+.78*m;
        dy=1*(1-m);
      }else if(group==='mouth_closed'){
        alpha=1-open;
        if(mood==='happy'){
          px=p.mouthCenter[0]; py=p.mouthCenter[1];
          sx=1.08; sy=1.18; dy=-.5;
        }
      }else if(group==='blush'){
        alpha=Math.max(.18,s.blush);
        px=p.headCenter[0]; py=196;
        sx=1-.09*Math.abs(s.x);
      }
      else if(group==='side_lock') swing=(side<0?left:right)+wind;
      else if(group==='front_bangs') swing=fringe+wind;
      else if(group==='body_back') swing=veil;
      else if(group==='body_stand') swing=arms;
      else if(group==='arm'||group==='staff'){
        const lo=p.gripLeft,hi=p.grip;
        px=(lo[0]+hi[0])*.5;py=(lo[1]+hi[1])*.5;
        rot=Math.max(-.135,Math.min(.135,.058*armL-.081*armR-.014*arms+
           .29*act.staffExtra+this.manual.staffTwist*.12));
        dy=-4*(armL+armR)-1.3*arms;
      }else if(group==='leg'){
        px=side<0?p.hipLeft[0]:p.hipRight[0];
        py=side<0?p.hipLeft[1]:p.hipRight[1];
        rot=side<0?(legL*.14):-(legR*.14);
        sy=1-crouch*.06;
      }else if(group==='skirt'){
        px=p.skirtWaist[0]; py=p.skirtWaist[1];
        sx=1+skirtFlare*.055;
        swing=veil*.65+skirtSwing+(this.windBoost+act.wind)*.85;
      }
      if(alpha<=0) continue;
      const geometry=sclera||layer,range=rig.ranges[geometry.id];
      gl.uniform1f(u.layerDepth,geometry.depth);
      gl.uniform1f(u.layerSide,side);
      gl.uniform1f(u.layerSwing,swing);
      gl.uniform1f(u.layerRot,rot);
      gl.uniform2f(u.layerScale,sx,sy);
      gl.uniform2f(u.layerPivot,px,py);
      gl.uniform2f(u.layerShift,dx,dy);
      gl.uniform1i(u.hasMask,!!sclera);
      gl.uniform1i(u.openMouth,group==='mouth_open');
      if(sclera){
        gl.activeTexture(gl.TEXTURE3);
        gl.bindTexture(gl.TEXTURE_2D,sclera.texture);
        gl.activeTexture(gl.TEXTURE0);
      }
      gl.uniform1f(u.rimStrength,kind!==2 || face || group==='front_bangs'?this.rimStrength:0);
      gl.uniform1i(u.kind,kind);
      gl.uniform1f(u.opacity,alpha);
      gl.uniform1i(u.face,face);
      gl.bindTexture(gl.TEXTURE_2D,layer.texture);
      gl.drawElements(gl.TRIANGLES,range.count,gl.UNSIGNED_SHORT,range.offset);
    }
  }
  tick(now){
    requestAnimationFrame(this.tick);
    if(!this.rig || now<this.due-.8) return;
    // Keep the 60 Hz phase across 90/144 Hz displays and discard long pauses.
    this.due=Math.max(this.due||now,now-15)+1000/60;
    const elapsed=(now-this.last)/1000,dt=Math.min(.05,elapsed),t=now/1000;
    this.last=now;
    this.updateBody(now);
    this.updateView(Math.min(.2,elapsed));
    this.rub*=Math.exp(-dt*7);
    this.petGlow*=Math.exp(-dt*1.6);
    this.tempBlush=Math.max(0,this.tempBlush-dt/1.8);
    for(const k in this.limbVal) this.limbVal[k]+=(Number(this.limbHeld[k])-this.limbVal[k])*(1-Math.exp(-dt*12));
    if(this.rig.role==='ruruka' && this.pose==='stand' && !this.speaking && !this.gesture && !this.action && now>=this.nextIdleAct){
      this.playAction(Math.random()<.55?'sway':'head_tilt');
      this.nextIdleAct=now+15000+Math.random()*9000;
    }
    const act=this.sampleAction(now);
    const man=this.manual;
    const s=this.s, old=s.x+s.z, oldY=s.y;
    const a=this.voice.sample(dt), sin=Math.sin;
    const blink=Math.min(1,Math.max(this.updateBlink(now),man.eyeClose));
    const mood=this.activeExpression,happy=mood==='happy';
    const pose=this.poseBlend;
    const dir=this.poseAnchor?.leanDir ?? 1;
    let focus=this.gazeTarget||this.gaze, sway=0, pitch=0, wonder=0;
    if(!focus){
      switch(this.pose){
        case 'bench': focus=[.26,-.28];break;
        case 'swing': sway=.09*sin(t*1.95);break;
        case 'lean': focus=[.48*dir,-.08];break;
        case 'gaze_up':
          focus=[.26*dir,-.62];
          pitch=-.13+.022*sin(t*1.3);
          wonder=.38;
          break;
        case 'warm_up':
          focus=[.42*dir,.22];
          sway=sin(t*2.4)*.08*dir;
          break;
        case 'sketch':
          focus=[.52*dir,-.04];
          pitch=sin(t*3.2)*.12;
          sway=pitch*.5*dir;
          break;
      }
    }
    if(now>=this.nextSaccade){
      this.saccade=[Math.random()*.36-.18,Math.random()*.24-.12];
      this.nextSaccade=now+550+Math.random()*1700;
    }
    const [gx,gy]=focus||[sin(t*.9)*.2+this.saccade[0],sin(t*.65+.8)*.17+this.saccade[1]];
    const lead=1-Math.exp(-dt*23);
    this.eyeLook[0]+=(gx-this.eyeLook[0])*lead;
    this.eyeLook[1]+=(gy-this.eyeLook[1])*lead;
    const cadence=this.speaking?.25+.17*sin(t*28+sin(t*7))+.08*sin(t*43):0;
    const speech=Math.min(1,Math.max(a+cadence*(1-a),act.mouth,man.mouthManual));
    s.mouthOpen+=(speech-s.mouthOpen)*(1-Math.exp(-dt*26));
    const brow=(mood==='surprise'?.9:mood==='angry'?-.6:happy?.3:0)-gy*.62+s.mouthOpen*.79+wonder+act.brow+man.browOffset*4.5;
    s.browLift+=(brow-s.browLift)*(1-Math.exp(-dt*12));
    s.nod*=Math.exp(-dt*8);
    s.x+=((focus?gx*.9:sin(t*.9)*.18)+act.hx+man.headX*.9-s.x)*dt*6.5;
    s.y+=((focus?gy*.8:sin(t*.65+.8)*.14)+pitch+act.hy+man.headY*.9+.32*s.nod+a*(.34+.22*sin(13*t))-s.y)*dt*6.5;
    s.z+=((focus?gx*.45:sin(t*.75+.4)*.18)+sway+act.hz+man.headZ*1.15-s.z)*dt*5.5;
    s.bx+=((focus?gx*.68:sin(t*.75)*.16)+sway+act.bx+man.bodyX*.85-s.bx)*dt*3.8;
    s.bz+=((focus?gx*.48:sin(t*.75+.3)*.15)+sway+act.bz+man.bodyX*.42-s.bz)*dt*3.8;
    const impulse=(s.x+s.z-old)*18,nod=(s.y-oldY)*21;
    const windAmt=this.windBoost+act.wind;
    const breeze=sin(t*1.55)*(.25+.45*windAmt)+sin(t*2.4)*(.1+.22*windAmt);
    const back=this.spring('back',breeze-s.z*.35+this.rub*.55,38,5.2,dt,impulse*.9);
    const front=this.spring('front',breeze*.9-s.z*.45+this.rub,52,6,dt,impulse*1.1);
    const swing=this.spring('swing',breeze*1.15-s.z*.65+this.rub*1.7,65,6.2,dt,impulse*1.3);
    const tip=this.spring('tip',this.springs.back.x,32,7.8,dt);
    const bob=this.spring('bob',.23*sin(t*3.8-.9)-.2*s.y,112,8.6,dt,nod);
    const follow=this.spring('follow',.7*s.bz-.4*s.y+.23*sin(t*1.9-.8),45,9.2,dt);
    s.angry+=(Number(mood==='angry')-s.angry)*dt*8;
    s.blush+=(Math.min(1,Math.max(blush[this.expression]??.05,act.blush,man.blushManual)+.55*this.petGlow+this.tempBlush)-s.blush)*dt*6;
    const {gl,u,rig}=this;
    gl.clear(gl.COLOR_BUFFER_BIT);
    const patch=rig.faces.get(mood);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D,patch||rig.closed);
    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(u.hasPatch,!!patch);
    gl.uniform1i(u.smilingEyes,this.smilingEyes);
    gl.uniform1f(u.blink,blink);
    gl.uniform1f(u.eyeDroop,pose.droop);
    gl.uniform1f(u.headTilt,pose.headTilt*.36);
    gl.uniform2fv(u.headOffset,this.activeHeadOffset);
    gl.uniform2f(u.poseDeform,pose.crouch+act.crouch+man.crouch*.45,pose.bodyLean+(act.bx+man.bodyX)*.26);
    gl.uniform2fv(u.eyeLook,this.eyeLook);
    const [left,right]=rig.role==='claude'?apertures.claude:apertures[mood]||apertures.neutral;
    gl.uniform4fv(u.irisLeft,left);
    gl.uniform4fv(u.irisRight,right);
    gl.uniform1f(u.eyeGlint,(.092+.027*sin(t*3.4)+.018*sin(t*5.1))*(1+.45*a+.22*happy));
    gl.uniform1f(u.mouthOpen,s.mouthOpen);
    gl.uniform1f(u.smileRest,happy?1-.95*s.mouthOpen:0);
    gl.uniform1f(u.browLift,s.browLift+s.nod*1.25);
    gl.uniform3fv(u.rimTint,this.rimTint);
    gl.uniform3f(u.angle,s.x,s.y,s.z);
    const breath=.45*sin(t*1.9)*pose.breathScale+.56*a+act.hopY*.9-(act.crouch+man.crouch*.45)*.35;
    gl.uniform3f(u.body,s.bx,s.bz,breath);
    if(rig.role==='ruruka') this.updateHeadDrift(follow,breath);
    const wind=(this.pose==='fly'?.18*sin(t*2.1)+.05*sin(t*4.9):
      this.pose==='swing'?.23*sin(t*1.95)+.067*sin(t*4.7):0)+windAmt*(.22*sin(t*2.1)+.07*sin(t*4.3));
    gl.uniform3f(u.hair,back+wind,front+wind,tip+wind*1.4);
    gl.uniform3f(u.ribbon,swing,bob,0);
    gl.uniform2f(u.motion,Math.min(.65,.17*Math.abs(this.springs.back.v)+.22*s.angry),follow);
    if(rig.v2Layers){
      this.drawV2(t,dt,blink,impulse,nod,breeze,wind,front,follow,act);
      gl.uniform1f(u.layerRot,0);
    }else for(const part of rig.parts){
      const opacity=part.id===0?this.backHairOpacity:part.key?s[part.key]:1;
      if(opacity<.005) continue;
      const range=rig.ranges[part.range];
      gl.uniform1f(u.rimStrength,part.key?0:this.rimStrength);
      gl.uniform1i(u.kind,part.id);
      gl.uniform1f(u.opacity,opacity);
      gl.uniform1i(u.face,part.id===2 && !part.key);
      if(part.id===1 && this.backHairOpacity<1){
        this.drawTorso(part,range,t);
        continue;
      }
      gl.bindTexture(gl.TEXTURE_2D,part.texture);
      gl.drawElements(gl.TRIANGLES,range.count,gl.UNSIGNED_SHORT,range.offset);
    }
    this.frameVersion++;
    this.particles.draw(t,dt);
    if(!this.canvas.dataset.ready) this.canvas.dataset.ready='true';
  }
}
