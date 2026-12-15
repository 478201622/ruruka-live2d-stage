import * as THREE from './vendor/three.module.min.js';
import { OUTDOOR_SCENES, buildCourtyard, buildWing, wings } from './scenes_outdoor.js';
import { worldState } from './world_state.js';

const {PI,sin,cos}=Math, V=THREE.Vector3, C=THREE.Color;
const brass=0xd59246, gilt=0xffcd73, ebony=0x301a27, oak=0x90452c;
const manorRooms=new Set(['library','cabin','atelier','courtyard']);
const rigHeightFor=room=>room.outdoor?2.52:2.48;
const moods={
  neutral:[0xfff5ed,1],happy:[0xffdb89,1.17],shy:[0xff93ad,1.06],
  thinking:[0x97c8ff,.87],angry:[0xff693e,1.19],pout:[0xd895fc,.94],
  smug:[0xffba65,1.09],surprise:[0xfffedd,1.24]
};
const palettes={
  library:[0xaba5ff,0xffc792,0x281d3a,-1.13],
  cabin:[0xa2bcff,0xffba7f,0x312035,1.3],
  atelier:[0x95c7ff,0xffd4b1,0x233055,-.88],
  courtyard:[0x88b4ff,0xffd2a6,0x161c3d,-1.6],
  study:[0xffefd3,0xffdda6,0xb6754a,-1.1],
  salon:[0xb199e9,0xffb57b,0x341735,-1.05],
  teahouse:[0xa0c6ff,0xffca9c,0x343453,.75]
};

function texture(w,h,draw){
  const canvas=document.createElement('canvas');
  canvas.width=w; canvas.height=h;
  draw(canvas.getContext('2d'),w,h);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  return map;
}

function star(ctx,x,y,r,points){
  ctx.beginPath();
  for(let i=0;i<2*points;i++){
    const angle=i*PI/points, radius=r*(i%2?.23:i%4?.68:1);
    ctx.lineTo(x+sin(angle)*radius,y-cos(angle)*radius);
  }
  ctx.closePath();
  ctx.fill();
}

function arcanaFace(ctx){
  const gold='#ffd982',g=ctx.createLinearGradient(0,0,0,224);
  g.addColorStop(0,'#171038');
  g.addColorStop(1,'#291a5e');
  ctx.fillStyle=g;
  ctx.beginPath();
  ctx.roundRect(1,1,126,222,9);
  ctx.fill();
  ctx.strokeStyle=ctx.shadowColor=gold;
  ctx.shadowBlur=6;
  ctx.lineWidth=3;
  ctx.strokeRect(5,5,118,214);
  ctx.lineWidth=1.5;
  ctx.strokeRect(11,11,106,202);
  for(const x of [19,109]) for(const y of [21,203]){
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(x===19?1:-1,y===21?1:-1);
    ctx.beginPath();
    ctx.moveTo(-8,38);
    ctx.bezierCurveTo(-8,9,25,31,28,-10);
    ctx.stroke();
    ctx.fillStyle=ctx.shadowColor='#e68cff';
    ctx.beginPath();
    ctx.moveTo(0,-9);ctx.lineTo(6,0);ctx.lineTo(0,9);ctx.lineTo(-6,0);
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.ellipse(64,112,43,66,0,0,2*PI);
  ctx.stroke();
  ctx.fillStyle=gold;
  ctx.shadowBlur=12;
  ctx.beginPath();
  ctx.arc(64,116,36,0,PI);
  ctx.bezierCurveTo(40,145,88,145,100,116);
  ctx.fill();
  ctx.fillStyle='#fff6c8';
  star(ctx,64,101,34,8);
  for(const y of [38,186]) star(ctx,64,y,10,4);
}

function stardust(ctx){
  const glow=ctx.createRadialGradient(32,32,0,32,32,32);
  glow.addColorStop(0,'#fff');
  glow.addColorStop(.32,'#ffffff55');
  glow.addColorStop(1,'#ffffff00');
  ctx.fillStyle=glow;
  ctx.fillRect(0,0,64,64);
  ctx.fillStyle='#fff';
  star(ctx,32,32,30,4);
}

function dispose(root){
  const resources=new Set();
  root.traverse(o=>{
    if(o.isInstancedMesh) resources.add(o);
    if(o.geometry) resources.add(o.geometry);
    if(o.shadow) o.shadow.dispose();
    for(const mat of [].concat(o.material||[])){
      resources.add(mat);
      for(const prop of Object.values(mat)) if(prop?.isTexture) resources.add(prop);
    }
  });
  for(const res of resources) res.dispose();
}

export class Scene3D{
  constructor(canvas,transparent,frontCanvas=null){
    this.canvas=canvas;
    this.frontCanvas=frontCanvas;
    this.frontCtx=frontCanvas?.getContext('2d')||null;
    this.foregroundOcclusion=false;
    this.frontDirty=false;
    this.transparent=transparent;
    this.enabled=!document.hidden;
    this.preset='wide';
    this.pointer=new THREE.Vector2();
    this.visitorOffset=new THREE.Vector2();
    this.ray=new THREE.Raycaster();
    this.ray.layers.enableAll();
    this.ndc=new THREE.Vector2();
    this.source=new V();
    this.floor=new THREE.Plane(new V(0,1,0),0);
    this.actorWorldPos=new V();
    this.actorTargetPos=new V();
    this.actorLift=this.actorLiftTarget=0;
    this.actorScale=1;
    this.actorPose='stand';
    this.magicFade=0;
    this.cameraZoom=this.cameraZoomTarget=1;
    this.headOffset=[0,0];
    this.headDrift=[0,0];
    this.actorFrame=-1;
    this.axisX=new V(1,0,0);this.axisY=new V(0,1,0);
    this.axisZ=new V(0,0,1);
    this.yaw=this.pitch=0;
    this.target=new V();
    this.eye=new V();
    this.aim=new V();
    this.version=0;
    this.time=0;
    this.setEmotion('neutral');
    this.tick=now=>{
      this.raf=0;
      if(!this.running) return;
      if(now-this.last>=32) this.draw(now);
      this.raf=requestAnimationFrame(this.tick);
    };
  }
  init(){
    const canvas=this.canvas;
    const options={alpha:true,antialias:true,powerPreference:'high-performance'};
    // Probe this canvas only. The actor already owns a separate WebGL context.
    const context=canvas.getContext('webgl2',options);
    if(!context) throw Error('No WebGL2 context for the background');
    const renderer=new THREE.WebGLRenderer({canvas,context,...options});
    renderer.autoClear=false;
    renderer.toneMapping=THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure=1.14;
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate=false;
    this.renderer=renderer;
    this.camera=new THREE.PerspectiveCamera(41.5,1,.08,52);
  }
  // Opt in with {library:{url:'/assets/my-room.glb', loader:localGLTFLoader}}.
  // The supplied loader returns a fresh, self-contained scene in stage units.
  setModelManifest(map){
    this.manifest=map;
    this.key=null;
  }
  setPointer(nx,ny){ this.pointer.set(nx,ny).clampScalar(-1,1); }
  orbit(yaw,pitch){
    const outdoor=this.room?.outdoor;
    this.yaw=this.manor||outdoor ? Math.atan2(sin(yaw),cos(yaw)) : THREE.MathUtils.clamp(yaw,-.64,.64);
    this.pitch=THREE.MathUtils.clamp(pitch,outdoor ? -.20 : this.manor ? -.36 : -.18,outdoor ? .42 : this.manor ? .46 : .22);
  }
  setCameraZoom(zoom){
    if(Number.isFinite(zoom)) this.cameraZoomTarget=THREE.MathUtils.clamp(zoom,.7,1.6);
  }
  resetView(){
    this.cameraZoom=this.cameraZoomTarget=1;
    this.orbit(0,0);
    this.setPointer(0,0);
    this.setPreset('wide');
    this.resetActorPos();
  }
  get viewChanged(){
    return !!(this.yaw || this.pitch || this.preset!=='wide' || this.cameraZoom!==1 || this.cameraZoomTarget!==1 ||
      this.room?.actorHome.some((v,i)=>v!==this.actorTargetPos.getComponent(i)));
  }
  attachActor(actorCanvas,metrics){
    this.actorMetrics=metrics;
    if(!this.actorGroup){
      this.actorGroup=new THREE.Group();
      this.actorTex=new THREE.CanvasTexture(actorCanvas);
      Object.assign(this.actorTex,{colorSpace:THREE.SRGBColorSpace,premultiplyAlpha:false,
        minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false});
      const {width,height,footNormY,rigHeight}=metrics;
      // Unit rig height. Scale the whole plane (including its clear margins) in world units.
      const planeH=height/rigHeight,planeW=width/rigHeight;
      const quad=new THREE.PlaneGeometry(planeW,planeH);
      quad.translate(0,(footNormY-.5)*planeH,0);
      const mat=new THREE.MeshBasicMaterial({map:this.actorTex,transparent:true,premultipliedAlpha:true,
        depthTest:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,fog:true});
      mat.forceSinglePass=true;
      this.actorMesh=new THREE.Mesh(quad,mat);
      this.actorMesh.layers.set(0);
      this.actorMesh.renderOrder=2;
      const shade=texture(128,128,ctx=>{
        const g=ctx.createRadialGradient(64,64,0,64,64,64);
        g.addColorStop(0,'#0d082b');
        g.addColorStop(.36,'#0d082bba');
        g.addColorStop(1,'#0d082b00');
        ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
      });
      this.actorShadow=new THREE.Mesh(new THREE.PlaneGeometry(1.65,.82),
        new THREE.MeshBasicMaterial({map:shade,transparent:true,opacity:.42,depthWrite:false,toneMapped:false}));
      this.actorShadow.rotation.x=-PI/2;
      this.actorShadow.renderOrder=1;
      this.actorMagicGroup=new THREE.Group();
      this.actorMagicGroup.visible=false;
      this.actorGroup.add(this.actorMesh,this.actorShadow,this.actorMagicGroup);
      this.buildActorMagic();
    }
    if(this.actorGroup.parent!==this.room.world){
      this.room.world.add(this.actorGroup);
      this.frontCtx?.clearRect(0,0,this.frontCanvas.width,this.frontCanvas.height);
      this.frontDirty=false;
      this.setForegroundOcclusion(false);
    }
    this.updateActor(0);
  }
  buildActorMagic(){
    const face=new THREE.PlaneGeometry(.28,.46);
    const ink=new THREE.MeshBasicMaterial({map:texture(128,224,arcanaFace),transparent:true,
      opacity:0,depthTest:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
    ink.forceSinglePass=true;
    this.cards=Array.from({length:6},()=>new THREE.Mesh(face,ink));
    const count=36,dust=new THREE.BufferGeometry();
    for(const key of ['position','color']){
      dust.setAttribute(key,new THREE.BufferAttribute(new Float32Array(count*3),3).setUsage(THREE.DynamicDrawUsage));
    }
    this.trail=new THREE.Points(dust,new THREE.PointsMaterial({map:texture(64,64,stardust),
      size:.19,vertexColors:true,transparent:true,opacity:0,depthWrite:false,
      blending:THREE.AdditiveBlending,toneMapped:false}));
    this.trail.renderOrder=1;
    this.trail.frustumCulled=false;
    this.dustColors=[new C(0xffe59c),new C(0xe4b8ff)];
    this.dustOrigins=Array.from({length:count},()=>new V());
    this.actorMagicGroup.add(...this.cards,this.trail);
  }
  setActorPose(pose){ this.actorPose=pose; }
  updateActorMagic(dt){
    const {actorMagicGroup:group,actorMesh:mesh,cards,trail,time:t}=this;
    const fade=this.magicFade=THREE.MathUtils.damp(this.magicFade,this.actorPose==='fly'?1:0,8,dt);
    const start=!group.visible;
    group.position.copy(mesh.position);
    group.visible=fade>.01;
    cards[0].material.opacity=trail.material.opacity=fade;
    if(!group.visible) return;
    const forward=this.camera.getWorldDirection(this.source);
    for(let i=0;i<cards.length;i++){
      const card=cards[i],a=t*.72+i*PI/3;
      const p=card.position.set(.96*cos(a),0,.96*sin(a));
      p.applyAxisAngle(this.axisX,.21).applyAxisAngle(this.axisZ,.13);
      p.y+=1.18+.035*sin(t*2.2+i);
      card.quaternion.copy(this.camera.quaternion);
      card.rotateY(.48*cos(a));
      card.rotateZ(.14*sin(a+t));
      // Local offsets are already world-aligned. Positive depth is beyond the actor.
      card.renderOrder=p.dot(forward)>0?1:3;
    }
    const {position,color}=trail.geometry.attributes;
    const right=cos(mesh.rotation.y),back=-sin(mesh.rotation.y);
    for(let i=0;i<position.count;i++){
      const age=(t*.85+i/position.count)%1,seed=i*2.4;
      // Retain the rod tail's world position at emission so a glide leaves a wake.
      const origin=this.dustOrigins[i];
      if(start || age<dt*.85){
        origin.copy(group.position);
        origin.x-=right*.75;
        origin.z-=back*.75;
        origin.y+=.78+.12*sin(seed);
      }
      const drift=age*(1.28+.53*cos(seed)),spread=.45*age*sin(seed);
      position.setXYZ(i,origin.x-group.position.x-right*drift-back*spread,
        origin.y-group.position.y-age*(.32+.32*age)+.14*sin(seed+t*3),
        origin.z-group.position.z-back*drift+right*spread);
      const c=this.dustColors[i%2],light=(1-age)*(.95+.55*sin(t*6+seed));
      color.setXYZ(i,c.r*light,c.g*light,c.b*light);
    }
    position.needsUpdate=color.needsUpdate=true;
  }
  syncActorFrame(version,headOffset,headDrift,originShift){
    if(!this.actorTex || version===this.actorFrame) return;
    this.actorFrame=version;
    this.headOffset=headOffset;
    this.headDrift=[headDrift[0],headDrift[1]+originShift];
    this.actorTex.needsUpdate=true;
  }
  setActorWorldPos(x,y,z,{snap=false,lift=0}={}){
    this.actorTargetPos.set(x,y,z);
    this.actorLiftTarget=lift;
    if(snap){
      this.actorWorldPos.copy(this.actorTargetPos);
      this.actorLift=lift;
    }
  }
  resetActorPos(){
    if(this.room) this.setActorWorldPos(...this.room.actorHome,{snap:true});
  }
  updateActor(dt){
    const {actorWorldPos:pos,actorTargetPos:goal,actorMesh:mesh,actorShadow:shadow,camera}=this;
    // The pendulum has already advanced. Damping its rider separately would
    // slide the sprite back and forth across the seat, especially at low FPS.
    if(this.actorAnchor?.getWorldPos){
      goal.copy(this.actorAnchor.getWorldPos(this.time));
      pos.copy(goal);
      this.actorLift=this.actorLiftTarget=0;
    }
    const blend=1-Math.exp(-dt*16);
    pos.lerp(goal,blend);
    if(pos.distanceToSquared(goal)<1e-7) pos.copy(goal);
    this.actorLift+=(this.actorLiftTarget-this.actorLift)*blend;
    if(Math.abs(this.actorLift-this.actorLiftTarget)<.0003) this.actorLift=this.actorLiftTarget;
    this.actorScale=1;
    this.actorHeight=this.actorMetrics.trueBody?rigHeightFor(this.room):2.68;
    mesh.scale.setScalar(this.actorHeight);
    mesh.position.copy(pos).y+=this.actorLift;
    mesh.rotation.y=Math.atan2(camera.position.x-pos.x,camera.position.z-pos.z);
    if(this.actorPose==='fly' && !this.actorAnchor?.getWorldPos) mesh.position.y+=.10*sin(this.time*2.15);
    this.updateActorMagic(dt);
    const alt=Math.max(0,pos.y+this.actorLift-.02);
    const raised=Math.min(1,alt/5.2);
    const lake=this.room.name==='courtyard' && this.source.copy(pos).applyMatrix4(this.room.invMatrix).z<-4.2;
    shadow.position.copy(pos).y=.022;
    shadow.scale.setScalar(1-.60*raised);
    shadow.material.opacity=(.42-.36*raised)*(lake?.55:1);
  }
  projectActorY(height,lateral=0){
    const p=this.source.copy(this.actorMesh.position);
    p.y+=height;
    p.x+=lateral*cos(this.actorMesh.rotation.y);
    p.z-=lateral*sin(this.actorMesh.rotation.y);
    p.project(this.camera);
    return {x:(1+p.x)*this.w/2,y:(1-p.y)*this.h/2};
  }
  getActorScreenHead(headOffset=this.headOffset){
    const m=this.actorMetrics,unit=this.actorHeight/m.rigHeight;
    const [ox,oy]=headOffset;
    const y=(m.footNormY-m.headNormY)*m.height-oy-this.headDrift[1];
    return this.projectActorY(unit*y,unit*(m.headX+ox+this.headDrift[0]));
  }
  getActorScreenBounds(){
    const foot=this.projectActorY(0),top=this.projectActorY(this.actorHeight);
    return {top:top.y,bottom:foot.y,height:foot.y-top.y,x:foot.x};
  }
  pointerRay(clientX,clientY){
    const r=this.canvas.getBoundingClientRect();
    if(!r.width || !r.height) return null;
    this.ndc.set(2*(clientX-r.left)/r.width-1,1-2*(clientY-r.top)/r.height);
    this.ray.setFromCamera(this.ndc,this.camera);
    this.ray.near=this.camera.near;
    return this.ray.ray;
  }
  isSkyTakeoffDrag(clientX,clientY){
    if(!this.room?.outdoor) return false;
    const ray=this.pointerRay(clientX,clientY);
    return !!ray && (this.ndc.y>.34 || ray.direction.y>.16);
  }
  raycastFlight(clientX,clientY){
    if(!this.running || !this.manor) return null;
    const ray=this.pointerRay(clientX,clientY);
    if(!ray) return null;
    const {room,camera}=this;
    const horizontal=camera.getWorldDirection(new V()).setY(0).normalize();
    const tilt=.06;
    const normal=horizontal.clone().setY(tilt).normalize();
    const plane=new THREE.Plane().setFromNormalAndCoplanarPoint(normal,this.actorTargetPos);
    const p=ray.intersectPlane(plane,new V());
    if(!p) return null;
    p.applyMatrix4(room.invMatrix);
    const {clamp}=THREE.MathUtils;
    // Keep the same drag plane at the altitude limits. Clamping Y alone
    // would shift its depth on every pointer event beyond the ceiling.
    const y=clamp(p.y,.15,room.outdoor?5.6:2.85);
    if(y!==p.y){
      p.addScaledVector(horizontal.transformDirection(room.invMatrix),(p.y-y)*tilt);
      p.y=y;
    }
    const {minX,maxX,minZ,maxZ}=room.outdoor
      ? {minX:-11.5,maxX:11.5,minZ:-14,maxZ:12.5}:room.walkBounds;
    const inset=room.outdoor?0:.18;
    p.x=clamp(p.x,minX+inset,maxX-inset);
    p.z=clamp(p.z,minZ+inset,maxZ-inset);
    if(p.y<=.75){
      if(room.outdoor){
        const b=room.walkBounds;
        p.x=clamp(p.x,b.minX,b.maxX);
        p.z=clamp(p.z,b.minZ,b.maxZ);
      }
      this.clearDesks(p);
    }
    return p.applyMatrix4(room.zoneGroup.matrixWorld);
  }
  raycastFloor(clientX,clientY){
    if(!this.running) return null;
    let ray=this.pointerRay(clientX,clientY);
    if(!ray) return null;
    if(this.manor) ray=ray.clone().applyMatrix4(this.room.invMatrix);
    const {minX,maxX,minZ,maxZ}=this.room.walkBounds;
    const p=new V();
    // Continue to the far edge on the same bearing instead of jumping to a
    // corner as the floor intersection tends to infinity at the horizon.
    const edge=(v,d,lo,hi)=>Math.abs(d)<1e-7?Infinity:((d>0?hi:lo)-v)/d;
    const {origin:o,direction:d}=ray;
    const exit=Math.min(edge(o.x,d.x,minX,maxX),edge(o.z,d.z,minZ,maxZ));
    const floor=ray.intersectPlane(this.floor,p);
    if(exit>0 && Number.isFinite(exit) && (!floor || p.distanceToSquared(o)>exit*exit)) ray.at(exit,p);
    else if(!floor) ray.at(1,p);
    p.set(THREE.MathUtils.clamp(p.x,minX,maxX),0,THREE.MathUtils.clamp(p.z,minZ,maxZ));
    this.clearDesks(p);
    return this.manor?p.applyMatrix4(this.room.zoneGroup.matrixWorld):p;
  }
  clearDesks(p){
    for(const b of this.room.desks){
      if(p.x>b.minX && p.x<b.maxX && p.z>b.minZ && p.z<b.maxZ){
        const dx=p.x-b.minX<b.maxX-p.x?b.minX:b.maxX;
        const dz=p.z-b.minZ<b.maxZ-p.z?b.minZ:b.maxZ;
        if(Math.abs(dx-p.x)<Math.abs(dz-p.z)) p.x=dx;
        else p.z=dz;
      }
    }
  }
  hitActor(clientX,clientY){
    if(!this.running || !this.actorMesh || !this.pointerRay(clientX,clientY)) return null;
    const hit=this.ray.intersectObject(this.actorMesh,false)[0];
    if(!hit) return null;
    // Only rendered opaque geometry can block the quad. Include both room layers,
    // skipping invisible picking boxes, effects, and the actor's own shadow.
    const ray=this.ray;
    ray.far=hit.distance-.0001;
    try{
      for(const object of this.room.occluders){
        let node=object;
        while(node && node.visible) node=node.parent;
        if(node) continue;
        if(ray.intersectObject(object,false).length) return null;
      }
    }finally{ray.far=Infinity;}
    return {uv:hit.uv,worldPoint:hit.point,distance:hit.distance};
  }
  getPortals(width,height){
    if(!this.running||this.flight) return [];
    const cam=this.camera,camForward=cam.getWorldDirection(new V());
    return this.room.portals.map(({pos,target,label,subtitle})=>{
      const forward=pos.clone().sub(cam.position).dot(camForward)>0;
      const p=this.source.copy(pos).project(cam);
      return {x:(1+p.x)*width/2,y:(1-p.y)*height/2,
        visible:forward && Math.abs(p.x)<=1 && Math.abs(p.y)<=1 && Math.abs(p.z)<=1,
        distance:cam.position.distanceTo(pos),target,label,subtitle,pos,
        active:target!==this.room.name};
    });
  }
  transitionToZone(targetZone){
    const dest=this.zones?.[targetZone];
    if(!dest) return;
    if(this.flight){
      // Coalesce rapid server acknowledgements without splicing a new path
      // into a doorway while the camera is still on the other side.
      this.queuedZone=dest===this.room?null:targetZone;
      if(!this.queuedZone) this.onZone?.();
      return;
    }
    if(dest===this.room) return;
    const from=this.room;
    const eyes=[this.camera.position.clone()],aims=[this.target.clone()];
    const step=(eye,aim)=>{eyes.push(eye);aims.push(aim);};
    const through=(zone,z)=>zone.entryPoint(zone.door.x,1.94,z);
    if(from.door){
      step(through(from,2.25),through(from,-1));
      step(from.door.threshold,through(from,-4));
      step(through(from,-2.12),new V(0,2.16,1.5));
    }
    if(dest.door){
      const x=dest.door.x;
      const approach=through(dest,-4.22);
      approach.y=2.54;
      step(approach,through(dest,.25));
      step(through(dest,-2.02),through(dest,2.44));
      step(dest.door.threshold,through(dest,3.97));
      step(through(dest,1.64),dest.entryPoint(x*.64,1.78,4.63));
      step(dest.entryPoint(x*.81,2.38,5.2),dest.entryPoint(.12,1.58,4.32));
    }else{
      step(new V(0,3.66,7.82),new V(0,2.1,.12));
    }
    const {eye,aim}=dest.cameraPresets.wide;
    step(new V(...eye),new V(...aim));
    const doors=[from.door,dest.door].filter(Boolean);
    for(const door of doors) door.doorTarget=1;
    this.flight={from,doors,start:performance.now(),duration:900,progress:0,fov:this.camera.fov,
      keyColor:from.keyLight.color.clone(),keyPower:from.keyLight.intensity,hemiPower:from.hemi.intensity,
      eye:new THREE.CatmullRomCurve3(eyes),aim:new THREE.CatmullRomCurve3(aims)};
    this.room=dest;
    this.activeZone=this.canvas.dataset.scene=targetZone;
    this.orbit(0,0);
    this.setPointer(0,0);
    this.setPreset('wide');
    this.resetActorPos();
    this.onZone?.();
  }
  updateFlight(now){
    const f=this.flight;
    let fov=THREE.MathUtils.clamp(this.baseFov/this.cameraZoom,24,64);
    if(f){
      const u=f.progress=THREE.MathUtils.clamp((now-f.start)/f.duration,0,1);
      const eased=u*u*(3-2*u);
      f.eye.getPoint(eased,this.eye);
      f.aim.getPoint(eased,this.aim);
      fov=THREE.MathUtils.lerp(f.fov,fov,eased)+10*sin(PI*eased);
      if(u===1){
        for(const d of f.doors) d.holdUntil=now+600;
        this.flight=null;
      }
    }
    if(this.camera.fov!==fov){
      this.camera.fov=fov;
      this.camera.updateProjectionMatrix();
    }
  }
  setForegroundOcclusion(active){
    this.foregroundOcclusion=!!active;
    if(!active && this.frontDirty){
      this.frontCtx.clearRect(0,0,this.frontCanvas.width,this.frontCanvas.height);
      this.frontDirty=false;
    }
  }
  setDragPreview(active,hoveredPose=null,hoveredPortalTarget=null){
    if(!this.room) return;
    this.room.dragActive=active;
    this.room.hoveredPose=active?hoveredPose:null;
    this.room.hoveredPortal=active?hoveredPortalTarget:null;
  }
  getPoseAnchors(){
    if(!this.running || !this.room.anchors) return null;
    const {anchors,surface}=this.room;
    const surfaceNormY=(1-this.source.copy(surface).project(this.camera).y)/2;
    for(const anchor of Object.values(anchors)){
      if(anchor.getWorldPos) anchor.floorPos.copy(anchor.getWorldPos(this.time));
      const p=this.source.copy(anchor.pos).project(this.camera);
      anchor.x=(1+p.x)/2;
      anchor.y=(1-p.y)/2;
      if(anchor.behindDesk) anchor.surfaceNormY=surfaceNormY;
    }
    return anchors;
  }
  portalAt(clientX,clientY){
    if(!this.manor||this.flight||!this.pointerRay(clientX,clientY)) return null;
    const ray=this.ray.ray;
    for(const portal of this.room.portals){
      const wing=this.room.outdoor?this.zones[portal.target]:this.room;
      const local=ray.clone().applyMatrix4(wing.door.invMatrix);
      const t=-local.origin.z/local.direction.z;
      if(!Number.isFinite(t)||t<0) continue;
      const p=local.at(t,new V()),door=wing.door;
      if(Math.abs(p.x-door.x)<=door.r && p.y>=0 && p.y<=door.h) return portal;
    }
    return null;
  }
  propAt(clientX,clientY){
    if(!this.running || !this.room.props.length) return null;
    if(!this.pointerRay(clientX,clientY) || Math.abs(this.ndc.x)>1 || Math.abs(this.ndc.y)>1) return null;
    return this.ray.intersectObjects(this.room.props,false)[0]?.object??null;
  }
  hoverProp(clientX,clientY){
    const prop=clientX==null?null:this.propAt(clientX,clientY);
    if(this.room) this.room.hovered=prop;
    return prop?.name||null;
  }
  pickProp(clientX,clientY){
    const prop=this.propAt(clientX,clientY);
    if(!prop) return null;
    const pos=prop.getWorldPosition(new V()).project(this.camera);
    if(prop.userData.doorTarget) return {kind:prop.name,doorTarget:prop.userData.doorTarget,sfx:'door_open'};
    return {kind:prop.name,x:(1+pos.x)/2,y:(1-pos.y)/2,...this.room.activate(prop.name,prop)};
  }
  sampleLighting(){
    const room=this.room;
    if(!this.running) return {tint:0xffffff,strength:0};
    const chest=this.source.copy(this.actorWorldPos);
    chest.y+=this.actorLift+(this.actorHeight||2.68)*.55;
    const position=new V();
    const near=(lamp,reach)=>Math.exp(-chest.distanceToSquared(lamp.getWorldPosition(position))/(reach*reach));
    const moon=room.moon?near(room.moon,this.manor?36:5):.3;
    let warmth=0;
    for(const lamp of this.manor?.lights??room.rimSources){
      if(lamp===room.moon || lamp.intensity<=0) continue;
      const fire=lamp===room.fire;
      const power=fire?1.3+.32*room.fireBoost:Math.min(1,lamp.intensity/3);
      warmth=Math.max(warmth,power*near(lamp,fire?2.7:1.95));
    }
    const blend=warmth/(warmth+.38*moon+.08);
    return {tint:[.48+.52*blend,.74-.24*blend,1-.81*blend],
      strength:Math.min(.53,.13+.23*moon+.3*warmth)};
  }
  async setEaselImage(url){
    const room=this.zones?.atelier??this.room;
    if(!room?.art) return;
    const ticket=++room.artVersion;
    if(!url){room.paint(0);return;}
    try{
      const src=new URL(url,location.href);
      if(src.origin!==location.origin && !/^data:image\//i.test(src.href)) return;
      const img=new Image();
      img.src=src.href;
      await img.decode();
      if(this.zones?.atelier!==room || ticket!==room.artVersion) return;
      room.paint(-1,img);
    }catch{
      if(this.room===room && ticket===room.artVersion) room.paint(0);
    }
  }
  setPreset(preset){ if(['wide','close','window'].includes(preset)) this.preset=preset; }
  setEmotion(emotion){
    const [tint,power]=Object.hasOwn(moods,emotion)?moods[emotion]:moods.neutral;
    this.tint=new C(tint);
    this.power=power;
  }
  get running(){ return !!(this.enabled && this.mode3d && !this.transparent && this.room); }
  setEnabled(enabled){
    this.enabled=enabled;
    this.schedule();
  }
  schedule(){
    if(!this.running){
      cancelAnimationFrame(this.raf);
      this.raf=0;
    }else if(!this.raf){
      this.last=performance.now();
      this.raf=requestAnimationFrame(this.tick);
    }
  }
  async show(role,scene,mode3d=true){
    this.hoverProp(null);
    const version=++this.version;
    const unified=role==='ruruka' && manorRooms.has(scene);
    const wasLive=this.mode3d;
    this.mode3d=mode3d;
    this.queuedZone=null;
    if(!mode3d || this.transparent){
      this.actorGroup?.removeFromParent();
      this.flight=null;this.setForegroundOcclusion(false);this.schedule();return;
    }
    const key=unified?'ruruka/manor':role+'/'+scene;
    if(this.key===key && unified && wasLive){
      this.transitionToZone(scene);
      this.schedule();
      return;
    }
    if(this.key!==key){
      // Yield to the menu/actor before building, and discard superseded loads.
      await new Promise(resolve=>setTimeout(resolve,0));
      if(version!==this.version) return;
      if(!this.renderer) this.init();
      const manor=unified?new ManorWorld(scene):null;
      const room=manor?manor.zones[scene]:new Room(scene);
      try{
        const override=this.manifest?.[key]||this.manifest?.[scene];
        if(!manor && override){
          const url=new URL(override.url,location.href);
          if(url.origin!==location.origin) throw Error('Expected a local room');
          const model=await override.loader.loadAsync(url.href);
          room.world.add(model.scene);
        }else if(!manor){
          room.build();
        }
        if(version===this.version && this.enabled && this.renderer.extensions.has('KHR_parallel_shader_compile'))
          await this.renderer.compileAsync(room.world,this.camera);
      }catch(error){ dispose(room.world);throw error; }
      if(version!==this.version){ dispose(room.world);return; }
      if(!manor){
        room.occluders=[];
        room.world.traverseVisible(o=>{
          if(o.isMesh && !o.material.transparent && o.material.depthWrite &&
             o.material.side!==THREE.BackSide) room.occluders.push(o);
        });
      }
      this.manor=manor;
      this.zones=manor?.zones;
      this.activeZone=manor?scene:null;
      this.actorGroup?.removeFromParent();
      if(this.room) dispose(this.room.world);
      this.room=room;
      this.resetActorPos();
      this.orbit(this.yaw,this.pitch);
      this.camera.far=manor ? 220 : 52;
      this.camera.updateProjectionMatrix();
      this.key=key;
      this.renderer.shadowMap.needsUpdate=true;
      this.snap=true;
    }
    if(unified && scene!==this.activeZone){
      this.room=this.zones[scene];
      this.activeZone=scene;
      this.resetActorPos();
      this.orbit(0,0);
      this.snap=true;
    }
    this.flight=null;
    if(this.actorGroup && !this.actorGroup.parent) this.room.world.add(this.actorGroup);
    this.room.syncLantern(true);
    if(this.renderer.getContext().isContextLost()) throw Error('WebGL context lost');
    if(this.running) this.draw(performance.now());
    this.schedule();
  }
  outdoorOrbit(blend){
    // Interpolate around the terrace, including a north/south preset change.
    // A chord between opposing eyes would pass through the desk and trees.
    const eye=this.camera.position,angle=p=>Math.atan2(p.x,p.z-1.25);
    const delta=angle(this.eye)-angle(eye);
    const turn=Math.atan2(sin(delta),cos(delta));
    const spin=(point,a)=>{
      point.z-=1.25;
      point.applyAxisAngle(this.axisY,a);
      point.z+=1.25;
    };
    for(const [from,to] of [[eye,this.eye],[this.target,this.aim]]){
      spin(from,turn*blend);
      spin(to,turn*(blend-1));
      from.lerp(to,blend);
    }
    // Keep inside the projecting verandas, outside both cherry trunks.
    const a=angle(eye),lateral=Math.abs(sin(a));
    const trees=THREE.MathUtils.smoothstep(-cos(a),-.12,.24)*
      THREE.MathUtils.smoothstep(lateral,.39,.78);
    const r=Math.hypot(eye.x,eye.z-1.25);
    const radius=Math.min(8.45/Math.max(.01,lateral),Math.max(r,6.7+2.85*trees));
    eye.x=sin(a)*radius;
    eye.z=1.25+cos(a)*radius;
    eye.y=Math.max(1.72,Math.min(eye.y,5.6-2.5*trees));
  }
  updateCamera(now,dt){
    const {camera,room,pointer}=this;
    const previousFov=this.baseFov;
    this.baseFov=41.5+Math.max(0,1-camera.aspect)*12;
    const indoor=this.manor && !room.outdoor;
    if(indoor){
      this.baseFov=(this.preset==='close'?41.5:this.preset==='window'?64:54)+Math.max(0,1-camera.aspect)*10;
      const {eye,aim}=room.cameraPresets[this.preset];
      const group=room.zoneGroup;
      const pivot=group.position.clone().setY(1.42);
      const reverse=room.name==='cabin'&&this.preset==='window';
      const place=(out,point,dx,dy)=>{
        out.fromArray(point).sub(pivot).applyAxisAngle(this.axisY,-group.rotation.y);
        out.x+=pointer.x*dx*(reverse?-1:1);
        out.y+=pointer.y*dy;
        out.applyAxisAngle(this.axisX,reverse?this.pitch:-this.pitch).applyAxisAngle(this.axisY,this.yaw+group.rotation.y).add(pivot);
      };
      place(this.eye,eye,.19,.11);
      place(this.aim,aim,.06,.05);
      // Leave headroom for the flying rig without following the cursor or hover wave.
      if(!this.flight && this.preset!=='window'){
        const airborne=this.magicFade;
        this.eye.y+=1.24*airborne;
        this.aim.y+=1.24*airborne;
        this.baseFov=THREE.MathUtils.lerp(this.baseFov,this.preset==='close'?58:64,airborne);
      }
      this.eye.y=THREE.MathUtils.clamp(this.eye.y,.53,4.97);
    }else{
      if(room.cameraPresets){
        if(this.preset!=='close'){
          const south=this.preset==='window';
          const halfWidth=Math.tan((south?63:52)*PI/180);
          // Start at the widest supported lens so zoom-in responds even in portrait.
          this.baseFov=THREE.MathUtils.clamp(360/PI*Math.atan(halfWidth/camera.aspect),south?62:56,64);
        }
        const {eye,aim}=room.cameraPresets[this.preset]||room.cameraPresets.wide;
        this.eye.fromArray(eye);
        this.aim.fromArray(aim);
      }else{
        const near=this.preset==='close',windowView=this.preset==='window',x=room.windowX;
        this.eye.set(windowView?-x*1.45:near ? .24 : 0,near?2.25:windowView?2.92:2.65,near?7.94:windowView?8.5:9.8);
        this.aim.set(windowView?x*.98:0,near?2.29:2.12,.65);
      }
      this.eye.x+=pointer.x*.46;
      this.eye.y+=pointer.y*.21;
      this.aim.x+=pointer.x*.105;
      this.aim.y+=pointer.y*.09;
      // In portrait framing let orbit bring the side tables within reach.
      const pan=room.outdoor?0:this.yaw*Math.max(0,1-camera.aspect)*9;
      this.aim.x+=pan;
      this.eye.x+=pan;
      // Pivot on the terrace so even a distant sightline keeps the camera
      // above the paving at the lowest pitch. Rotate both ends of that line.
      const pivot=this.source.copy(this.aim);
      if(room.cameraPresets){
        pivot.lerp(this.eye,(1.25-this.aim.z)/(this.eye.z-this.aim.z));
        pivot.x=0;
        this.aim.sub(pivot).applyAxisAngle(this.axisX,-this.pitch)
          .applyAxisAngle(this.axisY,this.yaw).add(pivot);
      }
      this.eye.sub(pivot).applyAxisAngle(this.axisX,-this.pitch)
        .applyAxisAngle(this.axisY,this.yaw).add(pivot);
      // The terrace orbit raises the eye but tilts the sightline down.
      // Pitch up toward the canopy while flying, preserving the ground orbit.
      if(room.outdoor && this.pitch>0 && this.preset!=='window'){
        this.aim.y+=1.4*this.magicFade*this.eye.distanceTo(this.aim)*sin(this.pitch);
      }
      // Keep portrait pans and the off-axis window preset inside the shell.
      if(!room.outdoor){
        this.eye.x=THREE.MathUtils.clamp(this.eye.x,-6.8,6.8);
        this.eye.y=THREE.MathUtils.clamp(this.eye.y,.24,5.24);
      }
    }
    const flying=!!this.flight;
    const blend=this.snap||flying?1:1-Math.exp(-dt*(indoor?9:4.3));
    // Damp the unzoomed preset independently of the clamped projection.
    if(room.outdoor && blend<1 && Math.abs(previousFov-this.baseFov)>.01)
      this.baseFov=THREE.MathUtils.lerp(previousFov,this.baseFov,blend);
    this.cameraZoom=THREE.MathUtils.damp(this.cameraZoom,this.cameraZoomTarget,11,dt);
    if(Math.abs(this.cameraZoom-this.cameraZoomTarget)<.0005) this.cameraZoom=this.cameraZoomTarget;
    this.updateFlight(now);
    // Use the camera's damping for the floating foreground, in CSS pixels.
    const offset=this.visitorOffset;
    offset.x+=(-pointer.x*3-(this.manor?sin(this.yaw):this.yaw)*13-offset.x)*blend;
    offset.y+=(pointer.y*3+this.pitch*22-offset.y)*blend;
    if(flying){
      camera.position.copy(this.eye);
      this.target.copy(this.aim);
    }else if(room.outdoor){
      // Frame distant seats with the close preset. Orbit the stationary
      // pivot so a swing ride never rocks the camera.
      const focus=this.preset==='close' && this.actorAnchor?.closeView;
      if(focus){
        this.aim.fromArray(focus);
        this.eye.set(pointer.x*.22,.98+pointer.y*.14,5.25)
          .applyAxisAngle(this.axisX,-this.pitch).applyAxisAngle(this.axisY,this.yaw).add(this.aim);
        this.eye.y=Math.max(1.45,this.eye.y);
        camera.position.lerp(this.eye,blend);
        this.target.lerp(this.aim,blend);
      }else this.outdoorOrbit(blend);
    }
    else if(indoor && blend<1){
      // Interpolate the shortest angular arc, including across the +/-PI seam.
      const center=room.zoneGroup.position;
      const angle=p=>Math.atan2(p.x-center.x,p.z-center.z);
      const delta=angle(this.eye)-angle(camera.position);
      const turn=Math.atan2(sin(delta),cos(delta));
      const spin=(p,a)=>p.sub(center).applyAxisAngle(this.axisY,a).add(center);
      spin(camera.position,turn*blend).lerp(spin(this.eye,turn*(blend-1)),blend);
      spin(this.target,turn*blend).lerp(spin(this.aim,turn*(blend-1)),blend);
    }
    else{
      camera.position.lerp(this.eye,blend);
      this.target.lerp(this.aim,blend);
    }
    if(indoor&&!flying) this.clearFurniture();
    else if(camera.near!==.08){
      camera.near=.08;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(this.target);
    this.snap=false;
  }
  clearFurniture(){
    // Resolve against the camera-side furniture after damping, so a fast
    // orbit cannot cut through an easel or the stone mantel between frames.
    const {room,camera}=this;
    const eye=this.source.copy(camera.position).applyMatrix4(room.invMatrix);
    const half=wings[room.name].depth/2;
    const influence=(lo,hi,margin)=>1-THREE.MathUtils.smoothstep(
      Math.max(lo-eye.x,eye.x-hi),0,margin);
    const clearWallProp=(lo,hi,depth)=>{
      const limit=depth-half;
      if(eye.z<limit) eye.z+=influence(lo,hi,.87)*(limit-eye.z);
    };
    if(room.name==='atelier'){
      clearWallProp(1.17,3.4,2.16);
      clearWallProp(-2.82,.1,1.1);
    }
    if(room.name==='cabin') clearWallProp(-3.78,-.51,1.91);
    for(const desk of room.desks){
      const near=1-THREE.MathUtils.smoothstep(Math.max(desk.minZ-eye.z,eye.z-desk.maxZ),.18,1.8);
      const minY=1.63*influence(desk.minX,desk.maxX,.83)*near;
      eye.y=Math.max(eye.y,minY);
    }
    camera.position.copy(eye).applyMatrix4(room.zoneGroup.matrixWorld);
    // Ignore only the near-camera sliver of a projecting handle or lampshade.
    const near=.08+.32*THREE.MathUtils.smoothstep(Math.abs(this.yaw),1.1,2.12);
    if(camera.near!==near){
      camera.near=near;
      camera.updateProjectionMatrix();
    }
  }
  draw(now){
    const {camera,room,renderer,canvas}=this;
    const host=canvas.parentElement||canvas;
    const w=host.clientWidth||canvas.width,h=host.clientHeight||canvas.height;
    const dt=Math.max(0,Math.min(.25,(now-this.last)/1000||0));
    this.last=now;
    const dpr=Math.min(window.devicePixelRatio||1,1.75);
    if(this.w!==w || this.h!==h || this.dpr!==dpr){
      this.w=w;this.h=h;this.dpr=dpr;
      renderer.setPixelRatio(dpr);
      renderer.setSize(w,h,false);
      if(this.frontCanvas){
        this.frontCanvas.width=renderer.domElement.width;
        this.frontCanvas.height=renderer.domElement.height;
        this.frontDirty=false;
      }
      camera.aspect=w/h;
      camera.updateProjectionMatrix();
    }
    this.actorAnchor=this.actorGroup?.parent ? this.onActorFrame?.() : null;
    this.updateCamera(now,dt);
    this.time+=dt;
    if(this.manor){
      const court=this.zones.courtyard;
      court.riding=room===court && this.actorAnchor===court.anchors.swing;
    }
    if(this.manor){
      this.manor.animate(room.name,this.flight,this.time,dt,this.tint,this.power);
    }else room.animate(this.time,dt,this.tint,this.power);
    if(this.actorGroup?.parent) this.updateActor(dt);
    this.manor?.updateArchitecture(camera,this.actorWorldPos,this.flight,now,dt,room);
    const {world,bgColor}=room,{frontCtx,frontCanvas}=this;
    const split=!this.actorGroup && this.foregroundOcclusion && frontCtx && room.anchors;
    camera.layers.enableAll();
    // r170 tests shadow casters against the main camera. Bake both layers once.
    if(split && renderer.shadowMap.needsUpdate){
      renderer.setClearColor(bgColor,1);
      renderer.clear();
      renderer.render(world,camera);
    }
    if(split){
      camera.layers.set(1);
      world.background=null;
      renderer.setClearColor(0,0);
      renderer.clear();
      renderer.render(world,camera);
      const {width,height}=frontCanvas;
      frontCtx.clearRect(0,0,width,height);
      frontCtx.drawImage(renderer.domElement,0,0,width,height);
      this.frontDirty=true;
      camera.layers.set(0);
    }else if(this.frontDirty) this.setForegroundOcclusion(false);
    world.background=bgColor;
    renderer.setClearColor(bgColor,1);
    renderer.clear();
    renderer.render(world,camera);
    if(canvas.dataset.scene!==room.name) canvas.dataset.scene=room.name;
    this.onDraw?.();
    if(!this.flight && this.queuedZone){
      const next=this.queuedZone;
      this.queuedZone=null;
      this.transitionToZone(next);
    }
  }
}

// The back wall is at z=0. Fixed architectural details share instanced
// geometry and materials, while lights and moving parts stay independent.
class Room{
  constructor(name,court=null){
    this.name=name;
    this.actorHome=[0,0,4.5];
    this.walkBounds={minX:-4.6,maxX:4.6,minZ:.9,maxZ:6.1};
    this.desks=[];
    this.rimSources=[];
    this.interiorWalls=[];
    this.door=null;
    this.outdoor=OUTDOOR_SCENES.has(name);
    const [sky,fill,fog,x]=palettes[name];
    this.windowX=x;
    this.day=name==='study';
    this.fgMode=false;
    this.world=court?.world??new THREE.Scene();
    this.zoneGroup=new THREE.Group();
    this.zoneGroup.name=name;
    this.world.add(this.zoneGroup);
    this.root=this.zoneGroup;
    this.bgColor=court?.bgColor??new C(fog);
    this.fillColor=new C(fill);
    if(court){
      for(const k of ['hemi','accent','keyLight','moon']) this[k]=court[k];
      const {center,yaw,width,depth}=wings[name];
      this.zoneGroup.position.fromArray(center);
      this.zoneGroup.rotation.y=yaw;
      // The original furniture builders measure depth from the front wall.
      this.root=new THREE.Group();
      this.root.position.z=-depth/2;
      this.zoneGroup.add(this.root);
      this.actorHome=[0,0,depth/2-.19];
      this.walkBounds={minX:-width/2+.49,maxX:width/2-.49,minZ:.68,maxZ:depth-(name==='library'?1.32:.59)};
      this.cameraPresets={
        wide:{eye:[0,2.09,depth/2+3.49],aim:[0,1.39,depth/2]},
        close:{eye:[.19,1.99,depth/2+3.2],aim:[0,1.68,depth/2]},
        window:{eye:[.14,2.54,depth/2+3.22],aim:[x,2.08,.28]}
      };
      if(name==='cabin') this.cameraPresets.window={eye:[0,2.54,depth/2-3.22],aim:[-x,2.08,depth-.28]};
    }else{
      this.world.background=this.bgColor;
      this.world.fog=new THREE.FogExp2(fog,this.outdoor ? .0085 : .032);
      this.hemi=new THREE.HemisphereLight(sky,0xf39783,this.day?1.52:1.05);
      this.hemi.layers.enable(1);
      const key=this.keyLight=new THREE.DirectionalLight(fill,this.day?2.05:1.15);
      key.layers.enable(1);
      key.position.set(-4,7,5);
      key.castShadow=true;
      key.shadow.mapSize.set(1024,1024);
      Object.assign(key.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.2,far:22});
      key.shadow.normalBias=.014;
      key.shadow.bias=-.00035;
      this.accent=new THREE.PointLight(0xfff5ed,3,9);
      this.accent.layers.enable(1);
      this.accent.position.set(0,3.2,3.6);
      this.world.add(this.hemi,key,this.accent);
    }
    this.batches=new Map();
    this.moving=[];
    this.seed=100+name.length;
    this.temp=new THREE.Object3D();
    this.props=[];
    this.portals=[];
    this.dropRings=[];
    this.dragActive=false;
    this.circuits=new Map();
    this.warm=1;
    this.candlesOn=true;
    this.syncLantern(true);
    this.stringMode='solid';
    this.fireBoost=this.sway=this.wiggle=this.steam=0;
  }
  entryPoint(x,y,z){
    return new V(x,y,z).applyMatrix4(this.door.doorLeft.parent.matrixWorld);
  }
  finalizeZone(){
    const matrix=this.zoneGroup.matrixWorld;
    this.invMatrix=matrix.clone().invert();
    const offset=this.outdoor?0:this.root.position.z;
    const world=p=>{p.z+=offset;return p.applyMatrix4(matrix);};
    this.actorHome=world(new V(...this.actorHome)).toArray();
    this.accentHome=world(new V(0,3.2,3.6));
    for(const preset of Object.values(this.cameraPresets)){
      for(const key of ['eye','aim']) preset[key]=world(new V(...preset[key])).toArray();
    }
    for(const anchor of Object.values(this.anchors)){
      // Aerial positions are relative to the zone center, furniture to its front wall.
      if(anchor.aerial){
        anchor.pos.applyMatrix4(matrix);
        anchor.floorPos.applyMatrix4(matrix);
      }else{
        world(anchor.pos);
        world(anchor.floorPos);
      }
    }
    world(this.surface);
    for(const portal of this.portals){
      portal.ring.getWorldPosition(portal.pos);
      portal.lookAt.applyMatrix4(portal.ring.parent.matrixWorld);
    }
    // Mesh positions (including drop rings and picking boxes) inherit the
    // full transform from their parents. Only numerical bounds stay local.
    for(const bounds of [this.walkBounds,...this.desks]){
      bounds.minZ+=offset;
      bounds.maxZ+=offset;
    }
    this.pointLights=this.rimSources.filter(l=>l!==this.moon);
    this.occluders=[];
    this.zoneGroup.traverseVisible(o=>{
      if(o.isMesh && !o.material.transparent && o.material.depthWrite &&
        o.material.side!==THREE.BackSide) this.occluders.push(o);
    });
  }
  syncLantern(enter=false){
    if(!manorRooms.has(this.name)) return;
    this.lanternOn=worldState.lanternOn;
    if(enter){
      this.warm=Number(this.lanternOn);
      if(!this.lanternOn) this.accent.intensity=0;
    }
  }
  addPortal({target,label,subtitle='',pos,lookAt=[0,2.65,9.8]}){
    const center=new V(...pos);
    const scale=this.outdoor ? 1.6 : 1;
    const ring=this.mesh(new THREE.TorusGeometry(.146*scale,.009*scale,6,48),
      this.basic(0xffdd92),...pos);
    ring.layers.set(0);
    if(this.outdoor) ring.lookAt(...lookAt); // Indoor rings lie in their local door plane.
    const rune=this.mesh(new THREE.OctahedronGeometry(.06*scale),this.basic(0xfff7d1),...pos);
    rune.layers.set(0);
    rune.scale.y=1.5;
    const glow=this.glow(0xffce7a,...pos,.86*scale,.42);
    glow.layers.set(0);
    this.portals.push({target,label,subtitle,pos:center,lookAt:new V(...lookAt),ring,glow,rune});
    const idleGlow=glow.scale.x, gold=new C(0xfff6ca);
    let hover=0;
    this.moving.push((t,dt)=>{
      hover=THREE.MathUtils.damp(hover,Number(this.hoveredPortal===target),15,dt);
      if(hover<.001) hover=0;
      const factor=1+.35*hover;
      ring.scale.setScalar(factor);
      ring.material.color.setHex(0xffdd92).lerp(gold,hover);
      glow.scale.setScalar(idleGlow*factor);
      const pulse=sin(t*2+center.x);
      rune.rotation.y=t*1.2;
      rune.position.y=center.y+.025*scale*pulse;
      glow.material.opacity=.46+.16*pulse+.38*hover;
    });
  }
  mount(group,fn){
    const parent=this.root;
    parent.add(group);
    this.root=group;
    try{ fn(); }finally{ this.root=parent; }
  }
  withForeground(fn){
    const previous=this.fgMode;
    this.fgMode=true;
    try{ fn(); }finally{ this.fgMode=previous; }
  }
  seat(sit,rest,lean,leanDir){
    const deskFloor=[sit[0],0,sit[2]];
    this.addActionAnchor('sit',{pos:sit,floorPos:deskFloor,scale:1});
    this.addActionAnchor('rest',{pos:rest,floorPos:deskFloor,scale:1});
    this.addActionAnchor('lean',{pos:lean,floorPos:[lean[0],0,lean[2]],leanDir,scale:.94});
  }
  seatedOrigin(top){
    // Row 670 of body_sit is the underside of the seated lap.
    return top-(960-670)*rigHeightFor(this)/960;
  }
  addActionAnchor(poseKey,{pos,floorPos=pos,leanDir=1,scale,getWorldPos,aerial=false}){
    this.anchors??={};
    const behindDesk=poseKey==='sit'||poseKey==='rest';
    const floor=new V(...floorPos);
    const anchor=this.anchors[poseKey]={pos:new V(...pos),floorPos:floor,behindDesk,leanDir,scale,getWorldPos,aerial:!!aerial};
    if(aerial) return;
    const shared=this.dropRings.find(group=>group.position.x===floor.x && group.position.z===floor.z);
    if(shared){
      shared.userData.poses.push(poseKey);
      return;
    }
    const group=new THREE.Group();
    group.userData.poses=[poseKey];
    group.position.copy(floor);
    group.position.y=.035;
    anchor.ring=group;
    group.rotation.x=-PI/2;
    group.visible=false;
    this.root.add(group);
    this.dropRings.push(group);
    // A short gap in the inner orbit makes the spin visible from a low camera.
    this.dropGeometry??=[
      new THREE.RingGeometry(.68,.73,64),
      new THREE.RingGeometry(.55,.58,64,1,0,PI*1.84),
      new THREE.CircleGeometry(.55,48)
    ];
    const rim=new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false,
      blending:THREE.AdditiveBlending,toneMapped:false,fog:false});
    const disc=rim.clone(), idle=new C(0x83dfff),gold=new C(0xffe599);
    // The desk apron can fully cover a drop zone. Keep its outline legible
    // through furniture, while the pool of light remains on exposed paving.
    rim.depthTest=false;
    this.dropGeometry.forEach((geo,i)=>group.add(new THREE.Mesh(geo,i===2?disc:rim)));
    let fade=0,hover=0;
    this.moving.push((t,dt)=>{
      if(!this.dragActive && !group.visible) return;
      fade=THREE.MathUtils.damp(fade,Number(this.dragActive),12,dt);
      if(!this.dragActive && fade<.01){
        group.visible=false;
        fade=hover=rim.opacity=disc.opacity=0;
        group.scale.setScalar(1);
        return;
      }
      group.visible=true;
      hover=THREE.MathUtils.damp(hover,Number(group.userData.poses.includes(this.hoveredPose)),15,dt);
      group.scale.setScalar(1+.28*hover);
      group.rotation.z+=dt*(.55+2.1*hover);
      rim.color.copy(idle).lerp(gold,hover);
      disc.color.copy(rim.color);
      rim.opacity=fade*(.62+.38*hover);
      disc.opacity=fade*(.12+.15*hover)*(.8+.2*sin(t*4));
    });
  }
  prop(name,x,y,z,w,h,d,angle=0){
    // Lightweight picking volumes keep the static, instanced scenery out of raycasts.
    const box=this.mesh(new THREE.BoxGeometry(w,h,d),this.basic(0xffffff),x,y,z);
    box.name=name;
    box.layers.set(0);
    box.userData.foreground=this.fgMode;
    box.rotation.x=angle;
    box.visible=false;
    this.props.push(box);
    this.highlight??=this.glow(0xffedb8,0,0,0,1,0);
    return box;
  }
  activate(kind,prop){
    if(this.outdoorActivate){
      const res=this.outdoorActivate(kind,prop);
      if(res) return res;
    }
    switch(kind){
      case 'lamp':case 'lantern':{
        this.lanternOn=worldState.toggleLantern();
        if(this.name==='library'){
          return {emotion:this.lanternOn?'happy':'thinking',sfx:'lamp',
            voiceKey:this.lanternOn?'prop_lamp_on':'prop_lamp_off',
            text:this.lanternOn?'灯亮啦，接着读上次折角的那一页吧。':'嘘……把灯关了，月光刚好落在书页上。'};
        }
        return {emotion:'happy',sfx:'lantern',
          voiceKey:this.lanternOn?'prop_lantern_on':'prop_lantern_off',
          text:this.lanternOn?'给你留一盏灯，雪夜里也找得到这里。':'小灯休息一下，炉火还亮着呢。'};
      }
      case 'sakura_window':
        this.sway=2.8;
        return {emotion:'surprise',sfx:'sakura_window',voiceKey:'prop_sakura',
          text:'呀，樱花飘进来了！快接一片做书签。',burst:'petals'};
      case 'tea_book':
        this.steam=2;
        return {emotion:'happy',sfx:'tea_book',voiceKey:'prop_tea_book',
          text:'茶还热着呢。你挑一本，我来念给你听？',burst:'steam'};
      case 'fireplace':
        this.fireUntil=performance.now()+6000;
        this.fireBoost=1;
        return {emotion:'happy',sfx:'fireplace',voiceKey:'prop_fireplace',
          text:'噼啪！再添一根柴，你也过来暖暖手吧。'};
      case 'clock':{
        const now=new Date();
        const time=[now.getHours(),now.getMinutes()].map(n=>String(n).padStart(2,'0')).join(':');
        return {emotion:'smug',sfx:'clock',voiceKey:'prop_clock',
          text:'现在是 '+time+' 啦。再陪露露卡坐一会儿，好不好？'};
      }
      case 'candles':
        this.candlesOn=!this.candlesOn;
        return {emotion:'happy',sfx:this.candlesOn?'candle_light':'candle_blow',
          voiceKey:this.candlesOn?'prop_candles_on':'prop_candles_off',
          text:this.candlesOn?'烛光在跳舞呢。':'呼——你刚才许了什么愿？'};
      case 'cocoa':
        this.steam=2;
        return {emotion:'happy',sfx:'cocoa',voiceKey:'prop_cocoa',
          text:'给我的热可可？唔，好甜……谢谢你！',burst:'steam'};
      case 'string_lights':
        this.stringMode=worldState.lanternOn ? (this.stringMode==='pulse'?'off':'pulse') : 'solid';
        worldState.setLanternOn(this.stringMode!=='off');
        return {emotion:'happy',sfx:'string_lights',voiceKey:'prop_string_lights',
          text:{solid:'灯串又常亮啦，可以看清颜料的颜色了。',pulse:'看，灯串在一呼一吸，像星星在眨眼。',off:'只留月光吧，我想试试这支蓝。'}[this.stringMode]};
      case 'easel':
        ++this.artVersion;
        this.paint((this.painting+1)%3);
        return {emotion:'smug',sfx:'easel',voiceKey:'prop_easel',
          text:['这幅晚霞，我悄悄多画了一颗星。','海上的月亮，像不像一枚银币？','这棵樱树，是从书库窗口看见的。'][this.painting]};
      case 'brushes':
        this.wiggle=1.5;
        return {emotion:'happy',sfx:'brushes',voiceKey:'prop_brushes',
          text:'别挠啦！再动一下，鼻尖就要沾上颜料了。'};
    }
  }
  circuit(name){
    if(!this.circuits.has(name)) this.circuits.set(name,{material:this.basic(0xffffff),lamps:[]});
    return this.circuits.get(name);
  }
  connect(name,object){
    this.circuit(name).lamps.push([object,object.isLight?object.intensity:object.material.opacity]);
    return object;
  }
  rand=()=>((this.seed=Math.imul(1664525,this.seed)+1013904223>>>0)/4294967296);
  pick(a){return a[Math.floor(this.rand()*a.length)];}
  animate(t,dt,tint,power,active=true){
    this.sway=Math.max(0,this.sway-dt);
    this.wiggle=Math.max(0,this.wiggle-dt);
    this.steam=Math.max(0,this.steam-dt);
    if(this.fireUntil) this.fireBoost=THREE.MathUtils.clamp((this.fireUntil-performance.now())/1600,0,1);
    if(this.highlight){
      if(this.hovered){
        this.highlight.layers.set(this.hovered.userData.foreground?1:0);
        const {width,height,depth}=this.hovered.geometry.parameters;
        this.highlight.parent.worldToLocal(this.hovered.getWorldPosition(this.highlight.position));
        this.highlight.position.z+=depth*.5+.08;
        this.highlight.scale.setScalar(Math.min(2.3,.72+Math.max(width,height)));
      }
      this.highlight.material.opacity=THREE.MathUtils.damp(this.highlight.material.opacity,this.hovered ? .31 : 0,16,dt);
    }
    if(this.lanternOn!==undefined){
      this.syncLantern();
      const level=!this.lanternOn ? 0 : this.stringMode==='pulse' ? .56+.44*sin(2.55*t) : 1;
      this.warm=THREE.MathUtils.damp(this.warm,level,8,dt);
    }
    if(active && this.lanternOn!==undefined){
      const ambient=this.outdoor||this.name==='cabin' ? .76+.24*this.warm : this.warm;
      if(this.outdoor) this.keyLight.color.setHex(0xa0bcff);
      else this.keyLight.color.setHex(0x739cff).lerp(this.fillColor,ambient);
      this.keyLight.intensity=.39+.76*ambient;
      this.hemi.intensity=(this.outdoor ? .61 : .31)+.74*ambient;
    }
    for(const [name,{material,lamps}] of this.circuits){
      const level=name==='warm'?this.warm:Number(this[name]);
      material.color.setScalar(.024+.976*level);
      for(const [object,base] of lamps){
        if(object.isLight) object.intensity=base*level;
        else object.material.opacity=base*level;
      }
    }
    if(active){
      this.accent.color.lerp(tint,1-Math.exp(-dt*3));
      this.accent.intensity=THREE.MathUtils.damp(this.accent.intensity,(3*power+.26*sin(t*2.4))*this.warm,5,dt);
    }
    for(const update of this.moving) update(t,dt);
  }
  mesh(geo,mat,x,y,z){
    const m=new THREE.Mesh(geo,mat);
    if(this.fgMode) m.layers.set(1);
    m.position.set(x,y,z);
    this.root.add(m);
    return m;
  }
  basic(color,map=null){
    return new THREE.MeshBasicMaterial({color,map,toneMapped:false,fog:false,side:THREE.DoubleSide});
  }
  part(kind,col,x,y,z,w,h,d,rot=null,finish='matte'){
    // Small ground flowers and brass studs do not need full sphere tessellation.
    if(this.outdoor && kind==='orb' && Math.max(w,h,d)<.22) kind='bud';
    const key=this.root.id+':'+kind+finish+(this.fgMode?'_fg':'');
    let batch=this.batches.get(key);
    if(!batch){
      const geo=kind==='box'?new THREE.BoxGeometry():kind==='orb'?new THREE.SphereGeometry(1,14,10):
        kind==='bud'?new THREE.SphereGeometry(1,7,5):new THREE.CylinderGeometry(Number(kind),1,1,20);
      batch={root:this.root,geo,finish,fg:this.fgMode,items:[]};
      this.batches.set(key,batch);
    }
    const tmp=this.temp;
    tmp.position.set(x,y,z);
    tmp.scale.set(w,h,d);
    if(rot?.isQuaternion) tmp.quaternion.copy(rot);
    else tmp.rotation.set(...(rot||[0,0,0]));
    tmp.updateMatrix();
    batch.items.push([tmp.matrix.clone(),new C(col)]);
  }
  box(c,x,y,z,w,h,d,rot,finish){ this.part('box',c,x,y,z,w,h,d,rot,finish); }
  wood(c,x,y,z,w,h,d,rot){ this.box(c,x,y,z,w,h,d,rot,'wood'); }
  orb(c,x,y,z,rx,ry=rx,rz=rx,lit=false){ this.part('orb',c,x,y,z,rx,ry,rz,null,lit?'lit':'matte'); }
  cyl(c,x,y,z,r,h,ratio=1,lit=false,rot){
    this.part(String(ratio),c,x,y,z,r,h,r,rot,lit?'lit':'matte');
  }
  bar(c,a,b,r,square=false){
    const v=new V(...b).sub(new V(...a)), mid=new V(...a).addScaledVector(v,.5);
    const h=v.length(),q=new THREE.Quaternion().setFromUnitVectors(new V(0,1,0),v.normalize());
    this.part(square?'box':'1',c,...mid,r,h,r,q);
  }
  tube(c,points,r,lit=false){
    const curve=new THREE.CatmullRomCurve3(points.map(p=>new V(...p)));
    this.mesh(new THREE.TubeGeometry(curve,32,r,7,false),lit?this.basic(c):new THREE.MeshPhongMaterial({color:c}),0,0,0);
  }
  flush(){
    const grain=texture(512,128,(ctx,w,h)=>{
      ctx.fillStyle='#efdfdb';ctx.fillRect(0,0,w,h);
      for(let i=0;i<500;i++){
        const y=this.rand()*h;
        ctx.strokeStyle=this.pick(['#44151020','#fff6da55','#5a2c1725']);
        ctx.beginPath();ctx.moveTo(0,y);
        ctx.bezierCurveTo(150,y+sin(y*.22)*7,300,y+sin(y*.12)*8,w,y+this.rand()*3);
        ctx.stroke();
      }
    });
    const emissive=manorRooms.has(this.name)?0x221728:0;
    const mats={
      wood:new THREE.MeshPhongMaterial({emissive,map:grain,shininess:28,specular:0x332231}),
      matte:new THREE.MeshPhongMaterial({emissive,shininess:22,specular:0x211926}),
      lit:this.basic(0xffffff)
    };
    for(const {root,geo,finish,fg,items} of this.batches.values()){
      const mesh=new THREE.InstancedMesh(geo,mats[finish]||this.circuit(finish).material,items.length);
      if(fg) mesh.layers.set(1);
      items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c);});
      mesh.receiveShadow=finish==='wood'||finish==='matte';
      mesh.castShadow=mesh.receiveShadow && (!this.outdoor || fg);
      root.add(mesh);
    }
    this.batches.clear();
  }
  light(c,x,y,z,power,reach=5){
    const l=new THREE.PointLight(c,power,reach,1.65);
    this.rimSources.push(l);
    l.layers.enable(1);
    l.position.set(x,y,z);this.root.add(l);return l;
  }
  glow(c,x,y,z,s,opacity=.65){
    this.halo??=texture(128,128,(ctx,w,h)=>{
      const g=ctx.createRadialGradient(64,64,0,64,64,64);
      for(const [at,a] of [[0,1],[.09,.77],[.28,.36],[.62,.08],[1,0]]) g.addColorStop(at,'rgba(255,255,255,'+a+')');
      ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    });
    const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:this.halo,color:c,opacity,
      blending:THREE.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false,fog:false}));
    sprite.position.set(x,y,z);sprite.scale.setScalar(s);
    if(this.fgMode) sprite.layers.set(1);
    this.root.add(sprite);
    return sprite;
  }
  shaft(x,y,z,dx,width,col,alpha){
    const map=texture(128,256,(ctx,w,h)=>{
      const g=ctx.createLinearGradient(0,0,w,0);
      for(const [at,a] of [[0,0],[.09,.84],[.16,.5],[.24,.94],[.48,.7],[.7,.36],[.89,.46],[1,0]])
        g.addColorStop(at,'rgba(255,255,255,'+a+')');
      ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
      ctx.globalCompositeOperation='destination-in';
      const fade=ctx.createLinearGradient(0,0,0,h);
      fade.addColorStop(0,'#fff');fade.addColorStop(1,'#fff0');ctx.fillStyle=fade;ctx.fillRect(0,0,w,h);
    });
    const geo=new THREE.PlaneGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute([
      x,y,z,x+width,y,z,x+dx,.02,z+4.6,x+dx+width*1.7,.02,z+4.6],3));
    this.mesh(geo,new THREE.MeshBasicMaterial({map,color:col,opacity:alpha,transparent:true,depthWrite:false,
      side:THREE.DoubleSide,blending:THREE.AdditiveBlending,toneMapped:false}),0,0,0);
  }

  sky(x,b,w,h){
    const snow=this.name==='teahouse',city=this.name==='salon',pink=this.name==='library'||this.name==='atelier';
    const rand=this.rand, W=1024,H=1024;
    const map=texture(W,H,ctx=>{
      const g=ctx.createLinearGradient(0,0,0,H);
      const colors=this.day?['#769cce','#ffda97','#fff7d4','#ec9a53']:
        snow?['#24355a','#6584ab','#fda99c','#acc6ec']:
        ['#090f38','#304d9d',city?'#e68989':'#a49adf','#534977'];
      colors.forEach((c,i)=>g.addColorStop([0,.45,.74,1][i],c));
      ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
      function oval(x,y,rx,ry,c,angle=0){
        ctx.fillStyle=c;ctx.beginPath();ctx.ellipse(x,y,rx,ry,angle,0,2*PI);ctx.fill();
      }
      for(let i=0;i<420&&!this.day;i++){
        const x=rand()*W,y=rand()*760,r=rand()**4*2.9+.6;
        oval(x,y,r,r,'#fffaffdb');
        if(r>3){oval(x,y,.9,8,'#ffcfff');oval(x,y,7,.8,'#ffffef');}
      }
      const mx=city?382:332,my=snow?420:343;
      if(!snow){
        const halo=ctx.createRadialGradient(mx,my,15,mx,my,295);
        halo.addColorStop(0,'#fffffaff');halo.addColorStop(.21,this.day?'#ffedb4ae':'#c7edff99');halo.addColorStop(1,'#b9bfff00');
        ctx.fillStyle=halo;ctx.fillRect(0,0,W,H);
        ctx.save();
        ctx.translate(mx,my);
        ctx.scale(h*1.42/(w*1.38),1);
        if(city){
          ctx.fillStyle='#fff5df';
          ctx.beginPath();
          ctx.arc(0,0,57,-.5,PI*1.31);
          ctx.bezierCurveTo(-56,9,2,51,50,-27);
          ctx.fill();
        }else oval(0,0,55,55,this.day?'#ffffdb':'#f1fbff');
        ctx.restore();
        if(!this.day&&!city) for(let j=0;j<30;j++) oval(mx+rand()*80-40,my+rand()*80-40,rand()*11,rand()*7,'#cdd9fe33');
      }
      for(let i=0;i<100;i++){
        const cy=rand()*480+160;
        oval(rand()*W,cy,rand()*180,rand()*6,this.day?'#ffffff38':'#f2dfff13',-.08);
      }
      for(let k=0;k<3;k++){
        ctx.fillStyle=(snow?['#919ccd','#586fa1','#cbdbf6']:this.day?['#d6975b','#b06c46','#78544e']:['#6765a5','#44477e','#282553'])[k];
        ctx.beginPath();ctx.moveTo(0,H);
        for(let i=0;i<=W;i+=4) ctx.lineTo(i,674+57*k+43*sin(i*.009+k)+22*sin(i*.025-k)+rand()*9);
        ctx.lineTo(W,H);ctx.fill();
      }
      if(city||this.day){
        for(let i=0;i<60;i++){
          const x=rand()*W,y=545+rand()*300,w=24+rand()*65;
          ctx.fillStyle=city?this.pick(['#261f43','#343159','#423462']):'#b17456';
          ctx.fillRect(x,y,w,H-y);ctx.fillRect(x+w*.5,y-36,3,42);
          for(let j=x+5;j<x+w-5;j+=12) for(let k=y+10;k<940;k+=20){
            ctx.fillStyle=this.pick(['#ffb45f','#ffe8a6','#fff2c3','#784c64']);
            if(rand()<.56) ctx.fillRect(j,k,4,8);
          }
        }
      }else{
        for(let i=0;i<68;i++){
          const x=rand()*W,y=rand()*220+676,s=rand()*170+45;
          for(let k=0;k<9;k++){
            ctx.fillStyle=snow?'#354366':'#151b46';
            ctx.beginPath();ctx.moveTo(x,y-s+k*s*.095);
            ctx.lineTo(x-(k+2)*s*.03,y-s*.74+k*s*.1);
            ctx.lineTo(x+(k+2)*s*.03,y-s*.74+k*s*.1);ctx.fill();
            if(snow) oval(x,y-s*.77+k*s*.1,(k+1)*s*.024,3,'#cbddff');
          }
        }
      }
      if(pink||snow||this.day){
        // Keep blossoms on a separate transparent plane so the moon stays still.
        if(pink){
          const branches=document.createElement('canvas');
          branches.width=W;branches.height=H;
          ctx=branches.getContext('2d');
          const flowers=new THREE.CanvasTexture(branches);
          flowers.colorSpace=THREE.SRGBColorSpace;
          const material=this.basic(0xffffff,flowers);
          material.transparent=true;material.depthWrite=false;
          const crown=this.mesh(new THREE.PlaneGeometry(w*1.38,h*1.42),material,x,b+h*.48,-1.21);
          this.moving.push(()=>{
            const movement=this.sway*sin(this.sway*6.73);
            crown.rotation.z=movement*.018;
            crown.position.x=x+movement*.045;
          });
        }
        function branch(x,y,len,a,n){
          const u=x+cos(a)*len,v=y+sin(a)*len;
          ctx.lineWidth=n*n*.62+1;ctx.strokeStyle=pink?'#261639':'#4b2a39';
          ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo((x+u)*.5,(y+v)*.5+len*.11,u,v);ctx.stroke();
          if(n>1){
            branch(u,v,len*.79,a+rand()*.76-.26,n-1);
            branch(u,v,len*.68,a-rand()*.98+.16,n-1);
          }
          if(n<4) for(let k=0;k<18;k++){
            const p=rand()*2*PI,r=rand()*46;
            oval(u+cos(p)*r,v+sin(p)*r*.7,rand()*8+2,rand()*6+1,
              snow?'#e1eeffd6':pink?['#ad558efe','#eb8ebeff','#ffe0eeeb','#983874ce'][k%4]:'#ffb53dba',p);
          }
        }
        branch(30,640,176,-.81,6);
        branch(1000,414,145,3.6,6);
        branch(32,213,150,-.14,5);
      }
    });
    // Extend the edge texels beyond the reveals for oblique views.
    const backdrop=new THREE.PlaneGeometry(w*1.38+6,h*1.42+4),uv=backdrop.attributes.uv;
    for(let i=0;i<uv.count;i++){
      uv.setXY(i,.5+(uv.getX(i)-.5)*(1+6/(w*1.38)),.5+(uv.getY(i)-.5)*(1+4/(h*1.42)));
    }
    this.mesh(backdrop,this.basic(0xffffff,map),x,b+h*.48,-1.22);
    if(snow) this.dust(x,b,w,h,-.94,.76,true);
  }
  dust(x,b,w,h,z,depth,snow=false){
    const count=snow?260:94,coords=new Float32Array(count*3);
    for(let i=0;i<coords.length;i+=3){
      coords[i]=x+w*(this.rand()-.5);coords[i+1]=b+this.rand()*h;coords[i+2]=z+this.rand()*depth;
    }
    const geo=new THREE.BufferGeometry(),p=new THREE.BufferAttribute(coords,3);
    geo.setAttribute('position',p);
    const m=new THREE.PointsMaterial({color:snow?0xf1faff:0xffdeb0,size:snow ? .058 : .026,
      depthWrite:false,transparent:true,opacity:snow ? .95 : .63,blending:THREE.AdditiveBlending});
    this.root.add(new THREE.Points(geo,m));
    this.moving.push((t,dt)=>{
      for(let i=0;i<coords.length;i+=3){
        coords[i]+=sin(t+i)*dt*.042;
        coords[i+1]+=dt*(snow?-.34:.069)*(1+.44*cos(i));
        if(coords[i+1]<b) coords[i+1]+=h;
        if(coords[i+1]>b+h) coords[i+1]-=h;
      }
      p.needsUpdate=true;
    });
  }
  window(w,b,top,wall,trim,arched=false){
    const x=this.windowX,h=top-b,l=x-w/2,r=x+w/2,arch=arched?w*.4:0,spring=top-arch;
    this.sky(x,b,w,h);
    // Solid wall with a real aperture and recessed jambs.
    const face=new THREE.Shape();
    face.moveTo(-10,0);face.lineTo(-10,8);face.lineTo(10,8);face.lineTo(10,0);face.closePath();
    const hole=new THREE.Path();
    hole.moveTo(l,b);hole.lineTo(r,b);hole.lineTo(r,spring);
    if(arched) hole.absellipse(x,spring,w/2,arch,0,PI,false);
    hole.lineTo(l,spring);hole.closePath();
    face.holes.push(hole);
    const panel=this.mesh(new THREE.ExtrudeGeometry(face,{depth:.18,bevelEnabled:false,curveSegments:36}),
      new THREE.MeshPhongMaterial({color:wall}),0,0,-.18);
    panel.receiveShadow=true;
    const archLine=(cx,y,rad,high,z,c,size)=>{
      const points=Array.from({length:19},(_,i)=>[cx+cos(i*PI/18)*rad,y+sin(i*PI/18)*high,z]);
      this.tube(c,points,size);
    };
    for(const side of [-1,1]){
      const sx=x+side*(w/2+.065);
      this.box(trim,sx,(spring+b)/2,.075,.21,spring-b+.18,.25);
      this.box(brass,sx,(spring+b)/2,.208,.022,spring-b,.018);
      for(const y of [spring,b]) this.wood(trim,sx,y,.13,.29,.14,.32);
    }
    if(arched){
      for(const [off,rad,c] of [[.07,.127,trim],[.16,.022,brass],[-.04,.026,brass]])
        archLine(x,spring,w/2+off,arch+off,.105,c,rad);
      for(const dir of [-1,1]){
        archLine(x+dir*w*.25,spring,w*.25,arch*.56,.06,trim,.039);
        archLine(x+dir*w*.25,spring,w*.225,arch*.5,.06,brass,.012);
      }
      const cy=spring+arch*.63;
      this.mesh(new THREE.TorusGeometry(arch*.275,.038,8,40),new THREE.MeshPhongMaterial({color:trim}),x,cy,.08);
      for(let i=0;i<4;i++){
        const a=i*PI/2;
        this.bar(brass,[x,cy,.08],[x+.26*arch*cos(a),cy+.26*arch*sin(a),.08],.016);
      }
    }else this.wood(trim,x,top,.08,w+.48,.17,.28);
    this.wood(trim,x,b-.06,.17,w+.62,.18,.57);
    this.box(brass,x,b-.06,.462,w+.57,.019,.02);
    const panes=this.name==='teahouse'?3:4;
    for(let i=1;i<panes;i++){
      const cx=l+w*i/panes, end=spring+(arched&&i===2?arch*.36:0);
      this.box(trim,cx,(b+end)/2,.04,i===2 ? .093 : .046,end-b,.12);
    }
    for(const y of [spring,spring-(spring-b)*.54]) this.box(trim,x,y,.04,w,.075,.11);
    this.moon=this.light(this.day?0xffcb6a:0x85acff,x,3.25,.84,this.day?12:6.5,6);
    if(arched||this.name==='atelier'){
      for(let i=0;i<3;i++) this.shaft(l+.08+i*w*.25,spring+.14,.24,2.85+i*.31,
        w*.23,this.day?0xffe097:0x92acff,this.day ? .47 : .22);
      this.glow(this.day?0xffcc6c:0x8cbeff,x-w*.24,spring-.24,.33,3.5,this.day ? .48 : .23);
    }
  }
  shell(){
    const tea=this.name==='teahouse',base=this.day?0xbb6932:tea?0x96704a:0x642f2c;
    for(let i=-17;i<=17;i++){
      const color=new C(base).multiplyScalar(.75+this.rand()*.5);
      this.wood(color,i*.42,-.047,6.25,12.8,.09,.421,[0,PI/2,0]);
    }
    this.wood(ebony,0,5.74,6.25,14.9,.2,12.8);
    for(let i=-7;i<=7;i++) this.wood(0x57302a,i,5.56,6.25,.14,.21,12.8);
    this.wood(ebony,0,2.8,12.5,14.9,6,.2);
    this.wood(ebony,0,.16,.055,18,.32,.15);
    this.box(brass,0,.32,.14,18,.025,.025);
    for(const side of [-1,1]){
      this.wood(0x482130,side*7.3,2.8,6.25,.2,6,12.8);
      for(let i=0;i<=8;i++) this.wood(ebony,side*7.12,2.8,i*1.54,.29,5.6,.25);
    }
    this.dust(0,.1,9,5,.42,5.3);
  }
  rug(color){
    for(const [i,c] of [color,brass,color,brass,color].entries()){
      const s=[0,.08,.11,.22,.24][i];
      this.box(c,0,.004+i*.002,3.55,5.8-s*2,.006,5-s*2);
    }
    for(let i=-9;i<=9;i++) for(const z of [1.22,5.88])
      this.box(gilt,i*.29,.017,z,.065,.006,.065,[0,PI/4,0]);
  }

  books(cx,w,z){
    const trim=this.day?0x783621:0x49202b;
    const covers=[0x394364,0x71303f,0x326163,0xa35338,0x674161,0x513039,0x2c263d,0x92543a,0x34452f];
    this.wood(0x241527,cx,2.46,z,w,4.92,.14);
    for(const side of [-1,1]){
      const x=cx+side*w*.5;
      this.box(trim,x,2.43,z+.24,.16,4.86,.64);
      this.cyl(trim,x,2.37,z+.58,.082,4.47);
      this.cyl(brass,x,2.46,z+.655,.012,4.03);
      for(const y of [.23,.54,4.47,4.66]){
        this.box(trim,x,y,z+.3,.24,.115,.79);
        this.box(brass,x,y+.054,z+.3,.245,.025,.79);
      }
    }
    for(const [y,d,c] of [[.17,.32,trim],[4.81,.18,trim],[4.95,.09,brass],[5.06,.16,trim]])
      this.wood(c,cx,y,z+.35,w+.24,d,.76);
    const points=Array.from({length:17},(_,i)=>[cx+(w*.5-.07)*cos(PI*i/16),4.25+.44*sin(PI*i/16),z+.52]);
    this.tube(trim,points,.085);
    this.tube(brass,points.map(([x,y,z])=>[x,y,z+.084]),.015);
    this.box(brass,cx,4.8,z+.751,.13,.13,.024,[0,0,PI/4]);
    for(let j=0;j<7;j++){
      const y=.39+j*.55;
      this.wood(trim,cx,y,z+.27,w,.092,.59);
      this.box(brass,cx,y+.015,z+.571,w,.012,.012);
      for(let x=cx-w/2+.098;x<cx+w/2-.17;){
        const bw=.069+this.rand()*.093,bh=.29+this.rand()*.158;
        const front=z+.37+this.rand()*.13,bx=x+bw/2,by=y+.052;
        const cover=this.pick(covers);
        this.box(cover,bx,by+bh/2,front-.135,bw-.005,bh,.27);
        this.box(0xe6b988,bx,by+bh,front-.14,bw*.8,.006,.22);
        const foil=this.pick([0xbc894b,0xe5b66a,0x966242]);
        for(const oy of [.039,bh-.046,bh-.069]) this.box(foil,bx,by+oy,front+.004,bw*.92,.009,.006);
        if(this.rand()>.34){
          this.box(ebony,bx,by+bh*.58,front+.004,bw*.76,bh*.26,.01);
          for(let k=0;k<3;k++) this.box(foil,bx,by+bh*.66-.018*k,front+.012,bw*.5,.006,.006);
        }else this.box(foil,bx,by+bh*.47,front+.005,.028,.028,.006,[0,0,PI/4]);
        x+=bw;
      }
    }
  }
  desk(x,y,z,w,d){
    this.desks.push({minX:x-w/2-.08,maxX:x+w/2+.08,minZ:z-d/2-.08,maxZ:z+d/2+.08});
    if(this.fgMode){
      this.surface=new V(x,y,z);
      // Match the wrist line / underside of the folded arms to the oak top.
      // Only the sprite rises with the seat. The shared drop ring stays on the floor.
      if(this.anchors?.sit){
        const unit=rigHeightFor(this)/960;
        this.anchors.sit.floorPos.y=y-(960-493)*unit;
        this.anchors.rest.floorPos.y=y-(960-514)*unit;
      }
      // Recessed oak apron behind the front legs.
      this.wood(0x54252b,x,y*.47,z+d*.28,w-.36,y*.82,.08);
      for(const v of [.24,.29]) this.box(brass,x,y-v,z+d*.28+.045,w-.35,.012,.012);
      for(const side of [-1,1]){
        this.box(brass,x+side*(w*.5-.4),y-.42,z+d*.28+.045,.018,.35,.012);
        this.box(gilt,x+side*(w*.5-.4),y-.37,z+d*.28+.06,.07,.07,.014,[0,0,PI/4]);
      }
    }
    this.wood(oak,x,y-.075,z,w,.15,d);
    this.wood(ebony,x,y-.19,z,w-.13,.11,d-.13);
    this.box(brass,x,y-.074,z+d/2,w,.021,.012);
    for(const side of [-1,1]) for(const end of [-1,1]){
      const u=x+side*(w/2-.18),v=z+end*(d/2-.14);
      this.cyl(0x532322,u,(y-.21)/2,v,.066,y-.21,1.35);
      this.cyl(brass,u,y-.26,v,.112,.047);
      this.orb(oak,u,y-.36,v,.1,.11,.1);
    }
  }
  lantern(x,y,z,hang=false,paper=false){
    const r=paper ? .29 : .19,h=paper ? .78 : .51,c=paper?ebony:brass;
    if(hang) this.cyl(ebony,x,(5.72+y)/2,z,.017,5.72-y);
    const circuit=hang?'warm':'lanternOn';
    if(paper) this.cyl(0xffdf93,x,y,z,r,h,1,true);
    else{
      this.part('1',0xffdf93,x,y,z,r,h,r,null,circuit);
      this.prop('lantern',x,y,z,.51,1.17,.48);
    }
    for(let i=0;i<(paper?16:3);i++){
      const v=y-h/2+h*i/(paper?15:2);
      this.cyl(paper?0xc77039:c,x,v,z,r+.008,paper ? .009 : .024);
    }
    for(let i=0;i<(paper?4:6);i++){
      const a=2*PI*i/(paper?4:6);
      this.cyl(c,x+r*cos(a),y,z+r*sin(a),.014,h);
    }
    for(const sign of [-1,1]){
      this.cyl(ebony,x,y+sign*(h*.5+.03),z,r+.05,.068);
      this.cyl(c,x,y+sign*(h*.5+.067),z,r+.024,.017);
    }
    this.cyl(c,x,y+h*.5+.125,z,r+.04,.12,.32);
    this.orb(c,x,y+h*.5+.215,z,.054);
    if(hang){
      this.orb(brass,x,y-h*.5-.132,z,.074,.12,.074);
      this.cyl(0xa33334,x,y-h*.5-.3,z,.052,.23,.3);
    }else{
      this.mesh(new THREE.TorusGeometry(.1,.016,6,24),new THREE.MeshPhongMaterial({color:c}),x,y+h*.5+.28,z);
    }
    const halo=this.glow(0xff9d39,x,y,z+r+.06,2.44,.91);
    this.lanternLight=this.light(0xff982e,x,y,z+.32,4.4,4.6);
    if(!paper){
      this.connect(circuit,halo);
      this.connect(circuit,this.lanternLight);
    }
  }
  lamp(x,y,z,green=false){
    this.cyl(brass,x,y+.04,z,.245,.08,.85);
    this.cyl(ebony,x,y+.105,z,.158,.06,.55);
    this.cyl(brass,x,y+.44,z,.037,.68);
    for(const v of [.2,.29,.68,.76]) this.orb(brass,x,y+v,z,.069,.046,.069);
    this.part('orb',0xffedaf,x,y+.78,z+.08,.119,.112,.106,null,green?'lit':'warm');
    if(green){
      const mat=new THREE.MeshPhongMaterial({color:0x096848,emissive:0x003221,shininess:58,specular:0x55796c,side:THREE.DoubleSide});
      const shade=this.mesh(new THREE.CylinderGeometry(.211,.211,.78,32,1,true,0,PI),mat,x,y+.81,z+.07);
      shade.rotation.z=PI/2;
      for(const i of [-1,1]){
        this.bar(brass,[x,y+.6,z],[x+i*.42,y+.83,z+.07],.026);
        this.orb(brass,x+i*.414,y+.83,z+.07,.047);
        const cap=this.mesh(new THREE.CircleGeometry(.212,24,0,PI),mat,x+i*.389,y+.81,z+.07);
        cap.rotation.y=PI/2;
      }
      this.box(gilt,x,y+.81,z+.28,.81,.026,.028);
      this.cyl(brass,x+.25,y+.61,z+.121,.008,.32);
      this.orb(gilt,x+.25,y+.45,z+.121,.032);
    }else{
      this.prop('lamp',x,y+.57,z,.65,1.17,.61);
      this.part('0.58',0xffce87,x,y+.9,z,.31,.37,.31,null,'warm');
      for(const a of [-1,1]) this.cyl(brass,x,y+.9+a*.18,z,a>0 ? .19 : .32,.036);
      for(let i=0;i<10;i++){
        const a=i*.2*PI;
        this.bar(brass,[x+.31*cos(a),y+.72,z+.31*sin(a)],[x+.185*cos(a),y+1.08,z+.185*sin(a)],.009);
      }
      this.orb(brass,x,y+1.125,z,.048);
    }
    const halo=this.glow(0xffb341,x,y+.71,z+.32,1.65,green ? .45 : .85);
    this.lampLight=this.light(0xffac49,x,y+.62,z+.17,3.9,4);
    if(!green){
      this.connect('warm',halo);
      this.connect('warm',this.lampLight);
    }
  }
  cup(x,y,z,tea=false){
    if(this.name==='library'||this.name==='cabin')
      this.prop(this.name==='library'?'tea_book':'cocoa',x,y+.22,z,.44,.46,.4);
    const c=tea?0x2e303f:0xf6e0bf;
    this.cyl(c,x,y+.015,z,.207,.03,1.08);
    this.cyl(c,x,y+.153,z,.103,.25,1.35);
    this.cyl(0xffdc95,x,y+.277,z,.142,.017,1,true);
    this.cyl(0x4c2112,x,y+.288,z,.127,.01);
    if(!tea) this.mesh(new THREE.TorusGeometry(.076,.022,6,20),
      new THREE.MeshPhongMaterial({color:c}),x-.135,y+.166,z);
    for(const v of [-.044,.044]){
      const steam=this.mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
        new V(0,0,0),new V(.04,.1,0),new V(-.02,.19,0),new V(.02,.29,0)]),18,.008,5),
        new THREE.MeshBasicMaterial({color:0xfff2df,transparent:true,opacity:.48,depthWrite:false}),x+v,y+.32,z);
      this.moving.push(t=>{
        steam.rotation.y=t*(1.6+this.steam*.01)+v*22;
        steam.scale.set(1+this.steam*.58,1+this.steam*.6,1+this.steam*.58);
        steam.material.opacity=.48+this.steam*.2;
      });
    }
  }
  tomes(x,y,z,count){
    for(let i=0;i<count;i++){
      const u=x+.028*sin(4*i),v=y+.053+i*.106;
      this.box([0x433657,0x753039,0x245060,0x692536][i],u,v,z,.56,.103,.39);
      this.box(0xe6bc84,u,v,z+.014,.53,.067,.39);
      this.box(brass,u-.21,v,z+.212,.023,.091,.009);
    }
  }
  notebook(x,y,z,chart=false){
    // Sloped reading stand, with a raised outer edge on each page.
    const tilt=.31,rot=[tilt,0,0];
    this.wood(ebony,x,y+.073,z-.2,.82,.145,.09);
    this.box(chart?0x552439:0x17475c,x,y+.118,z,.96,.045,.62,rot);
    for(const side of [-1,1]){
      const u=x+side*.222;
      this.box(0xf5cb89,u,y+.166,z+.016,.44,.057,.58,[tilt,0,side*.075]);
      const page=texture(256,320,(ctx,w,h)=>{
        ctx.fillStyle=chart?'#373056':'#ffe6bc';ctx.fillRect(0,0,w,h);
        ctx.strokeStyle=ctx.fillStyle=chart?'#ffe897':'#875e5c';
        ctx.lineWidth=4;
        ctx.strokeRect(12,12,w-24,h-24);
        ctx.beginPath();
        if(chart){
          for(const r of [45,94]){
            ctx.moveTo(128+r,156);ctx.arc(128,156,r,0,PI*2);
          }
          for(let i=0;i<9;i++){
            const a=i*2.4+side,r=i%2?91:47;
            const px=128+cos(a)*r,py=156+sin(a)*r;
            ctx.lineTo(px,py);ctx.fillRect(px-6,py-6,12,12);
          }
        }else{
          for(let i=0;i<6;i++){
            const px=128+side*32*sin(i);
            ctx.ellipse(px,240-i*32,48,16,side*cos(i),0,2*PI);
          }
          ctx.moveTo(128,265);ctx.lineTo(128,59);
        }
        ctx.stroke();
        for(let i=0;i<3;i++) ctx.fillRect(65,265+i*10,126-i*16,4);
      });
      const sheet=this.mesh(new THREE.PlaneGeometry(.44,.58),this.basic(0xffffff,page),u,y+.195,z+.026);
      sheet.rotation.set(tilt,0,side*.075);
      sheet.rotateX(-PI/2);
    }
    this.box(0xba3246,x+.06,y+.106,z+.307,.035,.016,.23,rot);
    if(chart){
      this.prop('tea_book',x,y+.17,z,.99,.31,.65);
      const ink=x+.68;
      this.cyl(ebony,ink,y+.08,z,.106,.16,.75);
      this.cyl(brass,ink,y+.16,z,.082,.035);
      this.bar(gilt,[ink,y+.15,z],[ink+.26,y+.71,z-.04],.012);
      for(let i=0;i<9;i++){
        const a=ink+.105+i*.017,b=y+.38+i*.035;
        for(const s of [-1,1]) this.bar(s>0?gilt:brass,[a,b,z-.02],
          [a+.029+s*.067*sin((i+1)*.31),b+.092,z-.03],.014);
      }
    }
  }
  furniture(name,x,z,build,yaw=0){
    // Keep related instances under one transform, including in finalizeZone's
    // opaque mesh traversal. The picking proxies stay invisible.
    const group=new THREE.Group();
    group.name=name;
    group.position.set(x,0,z);
    group.rotation.y=yaw;
    this.mount(group,build);
    return group;
  }
  deskChair(x,z,timber,fabric){
    const carved=this.name==='library',rustic=this.name==='cabin';
    this.furniture('chair_'+this.name,x,z,()=>{
      this.wood(timber,0,.414,0,1.07,.1,.77);
      this.box(brass,0,.433,0,1.082,.015,.78);
      this.box(fabric,0,.493,0,1,.085,.73);
      this.orb(fabric,0,.518,0,.52,.045,.38);
      for(const s of [-1,1]){
        const u=s*.506;
        for(const v of [-.31,.3]){
          this.bar(timber,[u,.02,v*1.13],[u*.95,.44,v],.091,true);
          this.cyl(brass,u,.052,v*1.12,.068,.072);
          this.orb(timber,u,.333,v,.075);
        }
        this.wood(timber,u,.96,-.33,.091,1.12,.1);
        this.orb(brass,u,1.534,-.33,.06,.088,.06);
        this.cyl(timber,u,.686,.25,.042,.46);
        this.wood(timber,u,.91,0,.125,.084,.76);
        this.orb(fabric,u,.956,0,.064,.04,.342);
        for(const y of [.55,.82]) this.cyl(brass,u,y,.25,.052,.028);
      }
      if(rustic){
        for(let i=-2;i<=2;i++) this.wood(i%2?timber:0xb86b37,i*.18,1,-.33,.105,.92,.078);
        this.wood(timber,0,1.453,-.33,1.08,.155,.12);
        for(const s of [-1,1]) this.orb(brass,s*.4,1.45,-.26,.03);
      }else{
        this.wood(timber,0,1,-.34,.97,.91,.12);
        this.box(fabric,0,1,-.27,.88,.82,.095);
        for(let i=-2;i<=2;i++) for(let j=0;j<3;j++)
          this.orb(brass,i*.18,.81+j*.23,-.215,.019);
        if(carved){
          for(const [r,c,v] of [[.065,timber,-.33],[.015,gilt,-.26]]){
            this.tube(c,[[-.5,1.42,v],[-.32,1.49,v],[0,1.58,v],[.32,1.49,v],[.5,1.42,v]],r);
          }
          this.orb(fabric,0,1.39,-.304,.44,.159,.074);
          for(const s of [-1,1]){
            this.orb(timber,s*.523,1.27,-.317,.136,.31,.089);
            this.orb(fabric,s*.523,1.27,-.261,.106,.273,.062);
            this.tube(brass,[[s*.51,1.01,-.19],[s*.614,1.32,-.19],[s*.565,1.475,-.19],
              [s*.49,1.416,-.19],[s*.545,1.35,-.19]],.013);
            this.tube(brass,[[0,1.55,-.218],[s*.19,1.44,-.218],[s*.29,1.45,-.218],
              [s*.25,1.51,-.218],[s*.21,1.48,-.218]],.013);
            for(let j=0;j<10;j++) this.orb(gilt,s*.421,.65+j*.08,-.213,.014);
          }
          this.box(gilt,0,1.55,-.217,.103,.103,.035,[0,0,PI/4]);
        }else this.wood(timber,0,1.44,-.33,1.08,.104,.15);
      }
    });
  }
  windowBench(){
    this.furniture('window_bench',-1.55,.6,()=>{
      this.wood(ebony,0,.316,0,4.6,.16,.7);
      this.box(brass,0,.354,0,4.62,.025,.71);
      for(const u of [-2.1,0,2.1]) for(const v of [-.244,.244])
        this.cyl(oak,u,.122,v,.064,.244,1.4);
      for(const u of [-1.52,0,1.52]){
        this.box(0x894260,u,.436,0,1.493,.105,.69);
        this.orb(0xb65873,u,.469,0,.747,.043,.349);
        this.box(gilt,u,.443,.346,1.48,.013,.013);
      }
      for(const u of [-2.14,2.14]) this.cyl(0x723354,u,.59,0,.128,.65,1,false,[PI/2,0,0]);
    });
  }
  hearthRug(){
    this.furniture('hearth_rug',-1.8,1.7,()=>{
      this.cyl(0xffebd0,0,.025,0,.95,.023);
      this.cyl(0xd6a472,0,.038,0,.857,.006);
      this.cyl(0xffebd0,0,.042,0,.83,.006);
      for(let i=0;i<80;i++){
        const a=i*PI/40;
        this.orb(i%3?0xffeccf:0xeed5b6,.911*cos(a),.04,.911*sin(a),.059,.031,.059);
        if(i%2===0) this.box(0xe2b47c,.769*cos(a),.046,.769*sin(a),.071,.004,.027,[0,-a,0]);
      }
      for(const s of [-1,1]){
        const x=s*.682,z=s*.125+.274,cloth=s<0?0x962446:0xe2973a;
        this.orb(0x7f4437,x,.049,z,.351,.018,.3);
        this.orb(cloth,x,.153,z,.398,.151,.35);
        this.orb(s<0?gilt:0x8f2039,x,.149,z,.406,.027,.358);
        this.orb(brass,x,.3,z,.036,.012,.036);
      }
    });
  }
  artistStool(){
    this.furniture('artist_stool',1.55,1.74,()=>{
      for(let i=0;i<3;i++){
        const a=i*2*PI/3-PI/2,u=cos(a),v=sin(a);
        this.bar(oak,[u*.34,.024,v*.34],[u*.19,.645,v*.19],.039);
        this.cyl(brass,u*.34,.032,v*.34,.044,.056);
      }
      this.cyl(ebony,0,.618,0,.28,.08);
      this.cyl(0xb76e3f,0,.67,0,.306,.06);
      this.mesh(new THREE.TorusGeometry(.286,.018,7,40),
        new THREE.MeshPhongMaterial({color:gilt}),0,.25,0).rotation.x=PI/2;
    });
  }
  readingRoom(){
    const day=this.day;
    if(day){
      this.window(2.77,.66,5.11,0xa14e2e,0x833b22,true);
      for(const x of [-5.67,-3.72,1.57,3.51,5.45]) this.books(x,1.89,.14);
    }
    this.rug(day?0x94352f:0x731e49);
    if(!day){
      this.lantern(1.54,3.68,2.64,true);
      this.cyl(ebony,1.54,6.42,2.64,.021,1.52);
      for(const x of [-3.17,3.17]){
        this.connect('warm',this.light(0xffbc72,x,3.84,6.28,7.8,6.4));
        this.wood(ebony,x,5.81,7.27,.08,2.83,.08);
        this.part('orb',0xffdb88,x,4.42,7.27,.136,.27,.136,null,'warm');
        this.connect('warm',this.glow(0xffc667,x,4.4,7.07,2.36,.79));
      }
    }
    else{
      this.wood(0x6b2721,.49,2.59,.2,.21,5.18,.38);
      for(const x of [.43,.49,.55]) this.cyl(brass,x,2.59,.41,.013,4.86);
    }
    if(!day){
      this.deskChair(-.25,2.04,0x722b2a,0x98234d);
      this.windowBench();
      this.seat([-.25,2.77,2.25],[-.25,2.53,2.35],[-2.23,3.12,1.15],-1);
      this.addActionAnchor('gaze_up',{pos:[-1.15,3.05,1.35],floorPos:[-1.15,0,1.45],leanDir:-1,scale:.90});
      this.addActionAnchor('fly',{pos:[0,1.55,.2],scale:1,aerial:true});
      this.withForeground(()=>{
        this.desk(-.35,1.24,2.98,4.9,1.12);
        this.lamp(-1.95,1.24,2.86);
        this.tomes(-1.46,1.24,3.24,3);
        this.prop('tea_book',-1.46,1.40,3.24,.56,.34,.4);
        this.notebook(-.65,1.24,3.05,true);
        this.cup(1.28,1.24,3.12);
        this.tomes(1.76,1.24,2.88,4);
        this.prop('tea_book',1.76,1.45,2.88,.57,.43,.4);
      });
      return;
    }
    this.desk(-2.42,1.11,2.98,2.37,1.1);
    this.lamp(-1.53,1.11,2.76,true);
    this.desk(2.69,1.09,3.14,2.46,1.14);
    for(const side of [-1,1]) for(let i=0;i<4;i++){
      const x=side*(side<0?2.56:1.99)+this.rand()*.08,z=3.23+this.rand()*.1;
      this.box(this.pick([0x5b2c3b,0x873c33,0x34525e]),x,1.16+i*.101,z,.59,.101,.38);
      this.box(0xe2b679,x,1.16+i*.101,z+.012,.57,.071,.38);
    }
    this.cup(1.53,1.09,3.28);
  }
  cabin(){
    this.rug(0x96382b);
    const x=this.hearthX;
    this.wood(0x372635,x,2.59,.29,2.47,5.16,.55);
    const stone=[0x80625e,0x634e4e,0x9f7b6d,0x604650,0x956b5d];
    for(let i=0;i<18;i++){
      const y=.16+i*.295;
      if(i>0&&i<7){
        for(const side of [-1,1]) this.box(this.pick(stone),x+side*1.02,y,.77,.42,.286,.71+this.rand()*.12);
      }else{
        const n=i%2?4:5;
        for(let k=0;k<n;k++) this.box(this.pick(stone),x-1.245+(k+.5)*2.49/n,y,.67,2.49/n-.012,.287,.62+this.rand()*.16);
      }
    }
    this.wood(0x471c1a,x,2.37,.78,2.93,.23,1.05);
    this.wood(0x9a4b2a,x,2.51,.81,3.04,.063,1.06);
    // Brass mantel clock, with the dial facing the room.
    const clockX=x+.29;
    this.cyl(ebony,clockX,3.52,1.18,.49,.15,1,false,[PI/2,0,0]);
    this.cyl(brass,clockX,3.52,1.27,.46,.05,1,false,[PI/2,0,0]);
    this.cyl(0xffda9c,clockX,3.52,1.31,.404,.03,1,false,[PI/2,0,0]);
    for(let i=0;i<12;i++){
      const a=i*PI/6;
      this.box(ebony,clockX+.34*sin(a),3.52+.34*cos(a),1.33,.02,.075,.018,[0,0,-a]);
    }
    this.prop('clock',clockX,3.52,1.27,.98,.98,.19);
    const hand=(length,width,z)=>this.mesh(new THREE.BoxGeometry(width,length,.016)
      .translate(0,length*.5,0),this.basic(0x211423),clockX,3.52,z);
    this.hourHand=hand(.213,.042,1.344);
    this.minuteHand=hand(.305,.027,1.362);
    this.moving.push(()=>{
      const now=new Date(),minutes=now.getMinutes()+now.getSeconds()/60+now.getMilliseconds()/60000;
      this.hourHand.rotation.z=-(now.getHours()%12+minutes/60)*PI/6;
      this.minuteHand.rotation.z=-minutes*PI/30;
    });
    this.orb(brass,clockX,3.52,1.36,.042);
    this.box(0x29121b,x,1.12,.61,1.69,1.87,.17);
    this.box(0x685356,x,.165,.855,2.93,.33,1.03);
    this.prop('fireplace',x,1.13,.98,2.5,2.24,.94);
    for(let i=0;i<5;i++) this.bar(0x4c2117,[x-.71,.43+i*.062,1+i*.056],[x+.67,.58+i*.049,1.23-i*.044],.094);
    for(let i=0;i<21;i++){
      const u=x+(this.rand()-.5)*1.25,s=.27+this.rand()*.41;
      const flame=this.mesh(new THREE.SphereGeometry(1,10,10),this.basic(this.pick([0xff8620,0xffc036,0xffef8d])),u,.8,1.08+this.rand()*.21);
      const pos=flame.geometry.attributes.position;
      for(let j=0;j<pos.count;j++) pos.setX(j,pos.getX(j)*(.72-pos.getY(j)*.48)+.33*pos.getY(j)**2);
      flame.scale.set(.16,s,.11);
      this.moving.push(t=>{
        const lift=s*this.fireBoost*(.59+.12*sin(t*12+i));
        flame.scale.y=s*(.87+.21*sin(t*8+i)+.12*sin(t*15+i*7))+lift*.61;
        flame.position.y=.8+lift*.68;
        flame.rotation.z=sin(t*5+i)*.16;
      });
    }
    const fire=this.fire=this.light(0xff6815,x,1.14,1.55,7,5);
    const heat=this.glow(0xff6022,x,1.04,1.51,3.7,.84);
    this.moving.push(t=>{
      fire.intensity=7+sin(t*11)*.65+sin(t*6)*1.44+this.fireBoost*10;
      heat.scale.setScalar(3.7+this.fireBoost*1.3);
      heat.material.opacity=.6+fire.intensity*.042;
    });
    for(const u of [-.85,-.57,.78]){
      const h=.26+this.rand()*.2;
      this.cyl(0xf6c383,x+u,2.54+h/2,1,.07,h);
      this.prop('candles',x+u,2.57+h/2,1,.27,h+.16,.29);
      this.part('orb',0xffdf75,x+u,2.57+h,1,.034,.076,.034,null,'candlesOn');
      this.connect('candlesOn',this.glow(0xff922c,x+u,2.57+h,1.06,.56));
    }
    this.connect('candlesOn',this.light(0xffa643,x,2.97,1.5,1.5,2.6));
    this.deskChair(.95,1.86,0xa05530,0xe2953a);
    this.hearthRug();
    this.seat([.95,2.8,2.06],[.95,2.56,2.25],[1.15,3.15,1.25],1);
    this.addActionAnchor('warm_up',{pos:[-1.75,2.75,1.65],floorPos:[-1.8,0,1.7],leanDir:-1,scale:1});
    this.addActionAnchor('fly',{pos:[0,1.35,.4],scale:1,aerial:true});
    this.withForeground(()=>{
      this.desk(.95,1.26,2.78,3,1.1);
      this.lantern(1.92,1.59,2.62);
      this.cyl(0x583124,.28,1.275,2.92,.265,.03);
      this.cup(.28,1.29,2.92);
      this.tomes(1.05,1.26,2.85,2);
    });
  }

  paint(index,img){
    const canvas=this.art.image,ctx=canvas.getContext('2d'),{width:w,height:h}=canvas;
    this.painting=index;
    this.art.needsUpdate=true;
    if(img){
      const scale=Math.min((w-22)/img.naturalWidth,(h-22)/img.naturalHeight);
      const width=img.naturalWidth*scale,height=img.naturalHeight*scale;
      ctx.fillStyle='#f6e7d1';ctx.fillRect(0,0,w,h);
      ctx.drawImage(img,(w-width)/2,(h-height)/2,width,height);
      return;
    }
    // Use a stable seed so returning to a painting restores the same brushwork.
    let seed=137;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const palette=[['#244276','#f8b5a0','#7372aa'],['#0b1841','#578bc8','#131639'],
      ['#854d83','#f6b5c4','#ffeac5']][index];
    const g=ctx.createLinearGradient(0,0,0,h);
    palette.forEach((color,i)=>g.addColorStop(i*.5,color));
    ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    const disc=(x,y,r,c)=>{
      ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,2*PI);ctx.fill();
    };
    disc(index===1?233:141,index===0?190:141,index===1?48:62,index===1?'#f2ffff':'#ffecc6');
    for(let i=0;i<100;i++){
      ctx.fillStyle='#fff7dfbb';ctx.fillRect(rand()*w,rand()*210,2,4);
    }
    if(index===1){
      for(let i=0;i<1100;i++){
        const y=rand()*222,x=rand()*w;
        ctx.fillStyle=Math.abs(x-233)<rand()*(29+y*.48)?'#b6f6ffb8':'#11255675';
        ctx.fillRect(x,258+y,rand()*36,1+rand()*3);
      }
      ctx.fillStyle='#101336';ctx.beginPath();ctx.moveTo(82,326);ctx.lineTo(157,326);
      ctx.lineTo(123,221);ctx.lineTo(123,316);ctx.lineTo(82,316);ctx.fill();
    }else if(index===2){
      const branch=(x,y,len,a)=>{
        const endX=x+len*cos(a),endY=y+len*sin(a);
        ctx.strokeStyle='#3c2145';ctx.lineWidth=len*.13;
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(endX,endY);ctx.stroke();
        if(len>33){
          branch(endX,endY,len*.72,a+rand()*.71);
          branch(endX,endY,len*.74,a-rand()*.69);
        }else for(let k=0;k<22;k++)
          disc(endX+rand()*62-31,endY+rand()*54-27,rand()*9+2,['#b23e71','#fb7394','#ffe4da'][k%3]);
      };
      branch(37,491,137,-1.14);
    }else for(let k=0;k<6;k++){
      ctx.fillStyle=['#8d7091','#675684','#544678','#3b365c','#252b53','#161d3d'][k];
      for(let i=0;i<w;i+=2) ctx.fillRect(i,234+k*38+39*sin(i*.018+k*1.9)+rand()*16,3,h);
    }
  }
  atelier(){
    this.shaft(-2.5,5.2,1,2.6,1.57,0xc4e3ff,.23);
    for(let i=-2;i<2;i++){
      const pts=[];
      for(let j=0;j<=12;j++){
        const u=j/12,x=(i+u)*2.8,y=4.74-.93*sin(PI*u),z=1.92;
        pts.push([x,y,z]);
        if(j%2===0) continue;
        this.cyl(ebony,x,y-.057,z,.026,.114);
        this.prop('string_lights',x,y-.07,z,.54,.5,.24);
        this.part('orb',0xffedb9,x,y-.15,z,.05,.081,.05,null,'warm');
        this.connect('warm',this.glow(0xffad4d,x,y-.15,z+.05,.59,.8));
      }
      this.tube(ebony,pts,.014);
    }
    const x=2.28;
    for(const s of [-1,1]){
      this.bar(oak,[x+s*.74,.02,1.84],[x+s*.22,3.48,1.19],.114,true);
      this.bar(oak,[x,.02,.38],[x,3.48,1.19],.105,true);
    }
    this.wood(0xad6332,x,1.09,1.67,1.95,.132,.36);
    this.wood(0xad6332,x,3.27,1.28,.64,.103,.32);
    this.wood(0x985028,x,2.18,1.48,1.78,2.13,.106,[-.18,0,0]);
    this.art=texture(384,480,()=>{});
    this.artVersion=0;
    this.paint(0);
    this.mesh(new THREE.PlaneGeometry(1.62,1.97),this.basic(0xffffff,this.art),x,2.192,1.555).rotation.x=-.18;
    this.prop('easel',x,2.19,1.55,1.8,2.19,.16,-.18);
    for(let i=0;i<4;i++){
      const u=-2.04+.48*i,h=2.1-i*.26;
      this.box(oak,u,h/2,.39+i*.106,1.24,h,.092,[-.2,0,.12]);
      this.box(i%2?0xe9c38d:0x8b859d,u,h/2,.445+i*.106,1.15,h-.11,.081,[-.2,0,.12]);
    }
    this.deskChair(-.88,1.98,0x4b2823,0x485576);
    this.artistStool();
    this.seat([-.88,2.8,2.18],[-.88,2.56,2.28],[-1.12,3.15,1.30],-1);
    // Clear the easel ledge at z=1.85, including the rotated edge of the skirt.
    this.addActionAnchor('sketch',{pos:[1.55,2.95,1.75],floorPos:[1.55,0,2.08],leanDir:1,scale:1});
    this.addActionAnchor('fly',{pos:[.2,1.55,0],scale:1,aerial:true});
    this.withForeground(()=>this.worktable());
  }
  worktable(){
    this.desk(-.92,1.28,2.84,2.95,1.04);
    this.prop('brushes',-1.72,1.76,2.82,1.26,1.02,.5);
    this.notebook(-.58,1.28,2.89);
    this.orb(0xbc7944,.19,1.32,2.92,.30,.052,.235);
    this.orb(ebony,.30,1.366,2.99,.052,.008,.035);
    const colors=[0xd42c56,0xffb82e,0x35bac4,0x7543bc,0xffedba];
    for(const [i,color] of colors.entries()){
      const a=i*1.06;
      this.orb(color,.19+.21*cos(a),1.37,2.92-.155*sin(a),.053,.026,.042);
    }
    for(let i=0;i<5;i++){
      const u=-2.18+.24*i,z=2.82+sin(i)*.1;
      this.cyl(colors[i],u,1.415,z,.103,.27,.85);
      this.cyl(brass,u,1.54,z,.101,.04);
      if(i===1||i===3) for(let k=0;k<6;k++){
        const dx=(this.rand()-.5)*.55,h=1.87+this.rand()*.34;
        const length=Math.hypot(dx,h-1.51);
        const brush=this.mesh(new THREE.CylinderGeometry(.016,.016,length,8).translate(0,length/2,0),
          new THREE.MeshPhongMaterial({color:oak}),u,1.51,z);
        const tip=new THREE.Mesh(new THREE.CylinderGeometry(.009,.038,.14,8),new THREE.MeshPhongMaterial({color:0xffdaa4}));
        tip.position.y=length+.07;
        tip.layers.set(1);
        brush.add(tip);
        const rest=-Math.atan2(dx,h-1.51);
        this.moving.push(()=>brush.rotation.z=rest+this.wiggle*.13*sin(this.wiggle*15+k*.54));
      }
    }
    this.connect('warm',this.light(0xffad69,-2,2.34,3.2,2.4));
  }
  salon(){
    this.window(2.85,.61,5,0x551d38,0x341627,true);
    this.rug(0x621131);
    for(const x of [-5.52,-3.65,1.59,3.48,5.37]){
      this.box(0x6e1c38,x,2.7,.05,1.82,5.3,.12);
      for(const y of [.84,3.25]){
        const h=y<1?1.08:3.3;
        for(const s of [-1,1]){
          this.box(brass,x+s*.79,y,.13,.032,h,.057);
          this.box(brass,x,y+s*h/2,.13,1.61,.041,.057);
          this.box(0x42162a,x+s*.87,y,.12,.095,h+.16,.21);
          for(const j of [-1,1]) this.box(brass,x+s*.712,y+j*(h/2-.089),.151,.116,.116,.045,[0,0,PI/4]);
        }
      }
    }
    for(const y of [1.48,5.1,5.22]) this.box(brass,0,y,.18,16,.048,.076);
    for(const x of [-2.88,2.48,4.46]){
      this.orb(brass,x,2.81,.28,.154,.42,.061);
      for(const s of [-1,1]){
        const u=x+s*.179;
        this.tube(brass,[[x,2.71,.26],[u,2.58,.38],[u,2.91,.54]],.025);
        this.cyl(gilt,u,2.91,.54,.058,.13,1.8);
        this.cyl(0xffce80,u,3.105,.54,.072,.275,1.59,true);
        this.glow(0xff8c34,u,3.15,.72,1.92,.69);
      }
      this.light(0xff8e3c,x,3.02,.8,3.6,4.5);
    }
    const cx=1.02,z=1.86;
    this.cyl(ebony,cx,4.89,z,.048,1.75);
    for(let i=0;i<10;i++){
      const a=i*.2*PI,u=cos(a),v=sin(a);
      this.tube(ebony,[[cx,4.03,z],[cx+u*.43,3.76,z+v*.43],[cx+u*.86,3.85,z+v*.86],[cx+u*.96,4.04,z+v*.96]],.034);
      this.tube(brass,[[cx,4.68,z],[cx+u*.37,4.03,z+v*.37],[cx+u*.92,3.92,z+v*.92]],.011);
      this.cyl(brass,cx+u*.96,4.06,z+v*.96,.061,.093,1.64);
      this.orb(0xffeab9,cx+u*.96,4.212,z+v*.96,.05,.122,.05,true);
      this.glow(0xffb03b,cx+u*.96,4.24,z+v*.96+.06,.84,.7);
      this.orb(gilt,cx+u*.6,3.666,z+v*.6,.036,.116,.036);
    }
    this.orb(brass,cx,4.03,z,.173,.27,.173);
    this.light(0xffb44c,cx,4.32,z,3);
    for(const s of [-1,1]){
      const x=s*2.88;
      this.orb(0x4e1228,x,.53,1.71,1.83,.49,.91);
      this.orb(0x9b234e,x,.91,1.86,1.68,.27,.92);
      this.orb(0x7d163a,x,1.25,1.22,1.73,.96,.4);
      for(let i=-4;i<=4;i++){
        const u=i*.333,y=1.23+.22*(1-i**2/24);
        this.orb(brass,x+u,y,1.22+.4*Math.sqrt(1-(u/1.73)**2),.04);
      }
      for(const j of [-1,1]) this.orb(0x911d40,x+j*1.49,1.06,1.84,.3,.51,.82);
      this.tube(brass,Array.from({length:15},(_,i)=>[x+1.7*cos(PI*i/14),1.28+.96*sin(PI*i/14),1.31]),.032);
    }
    this.cyl(ebony,1.96,.95,3.29,.92,.135);
    this.cyl(brass,1.96,.965,3.29,.93,.025);
    this.cyl(brass,1.96,.43,3.29,.14,.89,.6);
  }
  teahouse(){
    this.window(4.17,.65,4.72,0x41272b,0x422229);
    for(const x of [-4.88,-2.64,4.13,6.37]){
      this.box(0xf8b777,x,2.56,.16,2.12,4.82,.074,null,'lit');
      for(let i=-3;i<=3;i++) this.box(0x492226,x+i*.36,2.56,.255,i%3===0 ? .104 : .038,4.86,.085);
      for(let i=0;i<=12;i++) this.wood(0x4a2624,x,.16+i*.4,.268,2.19,i%6===0 ? .122 : .04,.102);
      this.orb(0x271924,x+.81,2.31,.34,.061,.161,.016);
    }
    for(const y of [.22,4.94,5.26]) this.wood(0x44232a,0,y,.24,14,.16,.5);
    for(let i=-4;i<5;i++){
      this.box(0xad874f,i*1.91,.01,3.76,1.86,.028,7.1);
      this.box(0x272c31,i*1.91+.93,.013,3.76,.066,.032,7.1);
    }
    this.lantern(-1.96,3.36,2.21,true,true);
    this.desk(2.3,.88,2.24,2.76,1.31);
    this.cup(1.77,.88,2.56,true);
    this.orb(0x202132,2.27,1.145,2.18,.34,.268,.31);
    this.cyl(brass,2.27,1.398,2.18,.158,.04,.74);
    this.orb(ebony,2.27,1.452,2.18,.056);
    this.tube(ebony,[[2,1.23,2.18],[2.04,1.72,2.18],[2.49,1.72,2.18],[2.54,1.23,2.18]],.032);
    this.bar(0x252439,[2.47,1.15,2.18],[2.74,1.39,2.18],.07);
    this.light(0xff9834,1.8,1.84,1.89,2.62);
    this.orb(0x862831,-1.75,.185,2.41,.91,.19,.65);
  }
  build(){
    if(this.outdoor){
      if(this.name==='courtyard') buildCourtyard(this,THREE);
      this.flush();
      return;
    }
    if(this.name==='cabin'){
      // The lodge faces north. Look towards the hearth from the entry and
      // back through the north windows when turning around at the desk.
      const facade=new THREE.Group();
      facade.position.z=wings.cabin.depth;
      facade.rotation.y=PI;
      this.mount(facade,()=>buildWing(this,THREE));
    }else if(wings[this.name]) buildWing(this,THREE);
    else this.shell();
    switch(this.name){
      case 'library': case 'study': this.readingRoom();break;
      case 'cabin': this.cabin();break;
      case 'atelier': this.atelier();break;
      case 'salon': this.salon();break;
      case 'teahouse': this.teahouse();break;
    }
    this.flush();
  }
}


class ManorWorld{
  constructor(initial){
    const court=new Room('courtyard');
    this.world=court.world;
    this.world.name='ManorWorld';
    this.zones={courtyard:court};
    court.build();
    court.walkBounds={minX:-10.64,maxX:10.64,minZ:-5.82,maxZ:13.84};
    for(const [name,wing] of Object.entries(wings)){
      const zone=this.zones[name]=new Room(name,court);
      zone.build();
      zone.root.updateWorldMatrix(true,true);
      const threshold=zone.entryPoint(wing.entry,1.94,0);
      zone.door.threshold=threshold;
      zone.door.invMatrix=zone.door.doorLeft.parent.matrixWorld.clone().invert();
      // Each pair of proxies inherits the real hinges, including while open.
      for(const inside of zone.props.filter(p=>p.name==='door_courtyard')){
        const outside=inside.clone();
        outside.name='door_'+name;
        outside.userData.doorTarget=name;
        inside.parent.add(outside);
        court.props.push(outside);
      }
      const pin=zone.entryPoint(wing.entry,2.26,-.45);
      court.addPortal({target:name,label:wing.label,subtitle:'推门进入'+wing.label.split(' · ')[1],
        pos:pin.toArray(),lookAt:[0,2.26,1]});
    }
    this.world.updateMatrixWorld(true);
    this.lights=[];
    for(const zone of Object.values(this.zones)){
      zone.finalizeZone();
      this.lights.push(...zone.pointLights);
    }
    this.animate(initial,null,0,0,new C(0xfff5ed),1);
  }
  animate(name,flight,t,dt,tint,power){
    const active=this.zones[name],from=flight?.from;
    const mix=flight?THREE.MathUtils.smoothstep(flight.progress,.18,.82):1;
    for(const zone of Object.values(this.zones)){
      const here=zone===active;
      if(!here||flight){
        zone.dragActive=false;
        zone.hovered=null;
        for(const ring of zone.dropRings) ring.visible=false;
      }
      for(const {ring,rune,glow} of zone.portals) ring.visible=rune.visible=glow.visible=here&&!flight;
      zone.animate(t,dt,tint,power,here);
      // Circuits and the fire animator supply fresh, unattenuated powers each frame.
      const weight=here?mix:zone===from?1-mix:0;
      for(const lamp of zone.pointLights){
        lamp.intensity*=weight;
        lamp.visible=false;
      }
    }
    // Always submit the same four local slots plus moon and accent. Drop the
    // weakest overlap before rendering to avoid shader recompiles on crossings.
    this.lights.sort((a,b)=>b.intensity-a.intensity);
    this.lights.forEach((light,i)=>{
      light.visible=i<4;
      if(i>=4) light.intensity=0;
    });
    active.accent.position.copy(active.accentHome);
    if(from){
      active.accent.position.lerp(from.accentHome,1-mix);
      active.keyLight.color.lerp(flight.keyColor,1-mix);
      active.keyLight.intensity=THREE.MathUtils.lerp(flight.keyPower,active.keyLight.intensity,mix);
      active.hemi.intensity=THREE.MathUtils.lerp(flight.hemiPower,active.hemi.intensity,mix);
    }
  }
  updateArchitecture(camera,actor,flight,now,dt,active){
    for(const zone of Object.values(this.zones)){
      if(!zone.door) continue;
      const eye=camera.position.clone().applyMatrix4(zone.invMatrix);
      for(const wall of zone.interiorWalls){
        // Signed distance from the inside face, including its trim and shelving.
        const distance=wall.radius+wall.normal.dot(eye);
        const visiting=zone===active||zone===flight?.from;
        // During passage keep the entry jambs on both sides of the threshold.
        wall.group.visible=!visiting || (!!flight && wall.front) || distance>wall.clearance;
      }
      const d=zone.door;
      const near=p=>Math.hypot(p.x-d.threshold.x,p.z-d.threshold.z)<1.36;
      if(flight?.doors.includes(d)||near(camera.position)||near(actor)) d.holdUntil=now+600;
      d.doorTarget=Number(now<d.holdUntil);
      d.doorAngle=THREE.MathUtils.damp(d.doorAngle,1.35*d.doorTarget,d.doorTarget?12:6,dt);
      if(d.doorAngle<.001) d.doorAngle=0;
      d.doorLeft.rotation.y=-d.doorAngle;
      d.doorRight.rotation.y=d.doorAngle;
    }
  }
}
