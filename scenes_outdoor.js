// Outdoor builders use the same renderer, picking volumes, layers and lifecycle as Room.
import { worldState } from './world_state.js';
export const OUTDOOR_SCENES = new Set(['courtyard']);

const {PI,sin,cos}=Math, tau=2*PI;
const brass=0xc98640,gold=0xffcc78,mahogany=0x652637,stone=0x9492ac,slate=0x47405c;

function painted(THREE,w,h,draw){
  const canvas=document.createElement('canvas');
  canvas.width=w;canvas.height=h;
  draw(canvas.getContext('2d'),w,h);
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;
  return map;
}

function sky(room,THREE){
  const {rand}=room;
  const map=painted(THREE,2048,1024,(c,w,h)=>{
    // Concentrate texels on the visible sky, keeping the seam behind us.
    c.setTransform(1.4,0,0,2.2,w/2-1536*1.4,h/2-512*2.2);
    const night=c.createLinearGradient(0,240,0,524);
    for(const [p,color] of [[0,'#040923'],[.45,'#101947'],[.72,'#223587'],[.88,'#4961aa'],
      [.97,'#aa88c5'],[1,'#ffb3bd']]) night.addColorStop(p,color);
    c.fillStyle=night;c.fillRect(0,0,1.2*w,h);
    function mist(x,y,r,color){
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,color);g.addColorStop(1,'transparent');
      c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
    }
    // Sphere UVs put due north (-Z) at 3/4 of the image. Curl the band
    // across that meridian, with a dark interstellar dust lane at its core.
    const spine=x=>420+.51*(x-1480)+7*sin(x*.045);
    const scatter=()=>rand()+rand()+rand()-1.5;
    c.globalCompositeOperation='lighter';
    for(let i=0;i<3600;i++){
      const x=1040+rand()*695,y=spine(x)+scatter()*49;
      mist(x,y,2+rand()**3*24,room.pick(['#6eb8ff13','#ee96ff12','#696af623','#affaff0d']));
    }
    c.globalCompositeOperation='source-over';
    for(let i=0;i<520;i++){
      const x=1180+rand()*525;
      mist(x,spine(x)+scatter()*10+6*sin(.09*x),rand()*13,'#15164042');
    }
    for(let i=0;i<10300;i++){
      const x=810+rand()*1460,y=i<6000?rand()*510:spine(x)+scatter()*54;
      if(y<0||y>509) continue;
      const r=.16+rand()**9*.62;
      c.fillStyle=room.pick(['#ffffffce','#d4dbffb8','#fee5b7d9','#c0edffbb']);
      c.beginPath();c.arc(x,y,r,0,tau);c.fill();
      if(r>.72){
        mist(x,y,5,'#a3caff9c');
        c.fillStyle='#fff9e6';
        c.fillRect(x-.25,y-2.7,.5,5.4);c.fillRect(x-1.9,y-.25,3.8,.5);
      }
    }
    // Keep the clamped UV border free of star pixels at the south seam.
    c.fillStyle=night;c.fillRect(800,0,8,h);c.fillRect(2264,0,8,h);
    const x=1581,y=431,r=10.4;
    c.globalCompositeOperation='lighter';
    mist(x,y,77,'#7595ff76');mist(x,y,39,'#94ddff9f');mist(x,y,18,'#ffddbddd');
    c.globalCompositeOperation='source-over';
    c.beginPath();c.arc(x,y,r,0,tau);c.clip();
    c.fillStyle='#fffce5';c.fillRect(x-r,y-r,2*r,2*r);
    for(let i=0;i<65;i++) mist(x+scatter()*14,y+scatter()*18,1+rand()*3,'#e3bdac28');
  });
  map.repeat.set(1.4,2.2);
  map.offset.set(-.2,-.6);
  room.mesh(new THREE.SphereGeometry(165,48,28),
    new THREE.MeshBasicMaterial({map,side:THREE.BackSide,fog:false,toneMapped:false}),0,0,0).rotation.y=PI/2;
  const starlight=[];
  for(let i=0;i<2200;i++){
    const a=rand()*tau,b=.05+rand()*.6;
    starlight.push(112*sin(a),112*sin(b),-112*cos(a));
  }
  const stars=new THREE.BufferGeometry();
  stars.setAttribute('position',new THREE.Float32BufferAttribute(starlight,3));
  room.root.add(new THREE.Points(stars,new THREE.PointsMaterial({
    color:0xd9edff,size:1.5,sizeAttenuation:false,fog:false,toneMapped:false
  })));

  room.meteorBoost=0;
  const trailMap=painted(THREE,256,32,c=>{
    const g=c.createLinearGradient(0,0,256,0);
    g.addColorStop(0,'#7284ff00');g.addColorStop(.8,'#91edffaf');g.addColorStop(1,'#fff');
    c.fillStyle=g;c.beginPath();c.moveTo(0,16);c.lineTo(256,11);c.lineTo(256,21);c.fill();
  });
  for(const wish of [false,true]){
    const mat=room.basic(0xffffff,trailMap);
    Object.assign(mat,{transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
    const streak=room.mesh(new THREE.PlaneGeometry(1,1),mat,0,0,0);
    const head=room.glow(0xcdfaff,0,0,0,wish?4:1.8);
    const length=wish?16:7;
    streak.scale.set(length,wish ? .62 : .24,1);
    streak.rotation.z=-.27;
    room.moving.push((t,dt)=>{
      const u=wish?1-room.meteorBoost:(t%12)/1.65;
      if(wish) room.meteorBoost=Math.max(0,room.meteorBoost-dt*.62);
      streak.visible=head.visible=u<1;
      if(u>=1) return;
      const x=-29+u*58,y=(wish?21:24)-x*Math.tan(.27);
      head.position.set(x,y,-78);
      streak.position.set(x-length*.5*cos(.27),y+length*.5*sin(.27),-78);
      mat.opacity=head.material.opacity=sin(u*PI)*(wish?1:.68);
    });
  }
}

function shoreline(room,THREE){
  const {rand}=room;
  // Closed rings leave no missing wedge when the side panel is collapsed.
  for(const [radius,base,amp,light,dark] of [
    [105,9,8,0xac9cd7,0x464586],[78,5,5,0x6c73b0,0x303466],[56,1.1,2,0x353e75,0x121d46]
  ]){
    const vertices=[],colors=[],indices=[],steps=320;
    for(let i=0;i<steps;i++){
      const a=i*tau/steps,r=radius+4*sin(7*a)+2*cos(19*a);
      const y=base+amp*(.45*cos(9*a+radius)+.29*sin(21*a)+.19*cos(42*a)+.25*rand());
      for(const [d,h,col] of [[r,y,light],[r-3,y*.63,dark],[r-6,-1,dark]]){
        vertices.push(d*sin(a),h,-d*cos(a));
        colors.push(...new THREE.Color(col).multiplyScalar(.76+.24*rand()).toArray());
      }
      const k=i*3,j=((i+1)%steps)*3;
      for(let n=0;n<2;n++) indices.push(k+n,j+n,k+n+1,j+n,j+n+1,k+n+1);
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geometry.setIndex(indices);
    room.mesh(geometry,new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide}),0,0,0);
  }
  // Serrated tiers per pine, batched as a single silhouette mesh.
  const needles=[];
  for(let i=0;i<1350;i++){
    const a=i*tau/1350,d=37+4*sin(a*7)+2*cos(a*19)-rand()*2;
    const h=.7+rand()**2*1.55+.41*cos(a*24);
    for(let j=0;j<5;j++){
      const b=a+.001*h*(5-j),e=2*a-b;
      const y=-.4+j*h*.18;
      needles.push(d*sin(b),y,-d*cos(b),d*sin(e),y,-d*cos(e),d*sin(a),y+h*.38,-d*cos(a));
    }
    if(rand()<.09){
      const x=(d-1)*sin(a),z=-(d-1)*cos(a);
      room.orb(0xffd991,x,.08+rand()*.28,z,.052,.045,.052,true);
      room.orb(0xffb869,x,-.347,z,.034,.008,.38,true);
    }
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(needles,3));
  room.mesh(geometry,room.basic(0x171f46),0,0,0);
}

function lake(room,THREE){
  // Project waves in world space so glints stay aligned across the lake
  // and its side extensions. The moon path follows the viewer.
  const water=new THREE.ShaderMaterial({
    uniforms:{time:{value:0}},
    vertexShader:`
      varying vec3 world;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      varying vec3 world;
      uniform float time;
      float hash(vec2 p){
        vec3 q=fract(p.xyx*vec3(.13,.11,.17));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      float noise(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                   mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
      }
      void main(){
        vec2 p=world.xz;
        vec2 view=normalize(p-cameraPosition.xz);
        float path=abs(view.x+.138+cameraPosition.x/134.);
        float farShore=smoothstep(21.,39.,length(p));
        float a=noise(p*vec2(1.4,6.)+vec2(.25,.63)*time);
        float b=noise(p*vec2(3.,14.)-vec2(.33,1.15)*time);
        float wave=a*.64+b*.36;
        vec3 col=mix(vec3(.075,.116,.31),vec3(.25,.42,.74),wave);
        col=mix(col,vec3(.49,.47,.77),.45*farShore);
        col+=vec3(.24,.33,.44)*smoothstep(.69,.93,wave);
        float halo=exp(-path*15.);
        col+=halo*(vec3(.17,.2,.26)+vec3(.9,.91,.86)*smoothstep(.54,.78,wave));
        col*=1.-.62*farShore;
        gl_FragColor=vec4(col,1.);
      }`
  });
  room.mesh(new THREE.PlaneGeometry(220,180),water,0,-.36,0).rotation.x=-PI/2;
  room.moving.push(t=>water.uniforms.time.value=t);
  const ring=new THREE.RingGeometry(.985,1,64);
  for(const [x,z] of [[-3,-7],[2.5,-9],[5,-5],[-9,-8],[10,-12]]){
    for(let i=0;i<3;i++){
      const mat=room.basic(0xb6e6ff);
      mat.transparent=true;mat.depthWrite=false;
      const ripple=room.mesh(ring,mat,x,-.347,z);
      ripple.rotation.x=-PI/2;
      room.moving.push(t=>{
        const p=(t*.21+i/3+Math.abs(x))%1;
        ripple.scale.setScalar(.12+p*1.8);
        mat.opacity=.6*sin(PI*p);
      });
    }
  }
}

function terrace(room,THREE){
  const {rand}=room;
  const paving=painted(THREE,1024,512,(c,w,h)=>{
    c.fillStyle='#393855';c.fillRect(0,0,w,h);
    for(let j=0;j<12;j++) for(let i=-1;i<14;i++){
      c.fillStyle=room.pick(['#7b7791','#8c86a1','#797991','#9292ab','#76768c']);
      c.fillRect((i+j%2*.5)*74,j*43,73,42);
    }
    for(let i=0;i<50000;i++){
      c.fillStyle=i%2?'#26173818':'#f8e1ce18';
      c.fillRect(rand()*w,rand()*h,rand()*4,1);
    }
  });
  const outline=new THREE.Shape();
  for(const [i,[x,z]] of [[-15,-6.5],[15,-6.5],[19,-2.5],[19,12.5],[14,17.5],[-14,17.5],[-19,12.5],[-19,-2.5]].entries()){
    if(i===0) outline.moveTo(x,-z);
    else outline.lineTo(x,-z);
  }
  outline.closePath();
  const floor=new THREE.ExtrudeGeometry(outline,{depth:.55,bevelEnabled:false});
  const uv=floor.attributes.uv;
  paving.wrapS=paving.wrapT=THREE.RepeatWrapping;
  for(let i=0;i<uv.count;i++) uv.setXY(i,uv.getX(i)/16,uv.getY(i)/9);
  const platform=room.mesh(floor,new THREE.MeshPhongMaterial({map:paving}),0,-.55,0);
  platform.rotation.x=-PI/2;
  platform.receiveShadow=true;
  for(let i=0;i<3;i++){
    room.box(stone,0,-.31-i*.12,-6.66-i*.32,19-i*.38,.48,.36);
    room.box(slate,0,-.09-i*.12,-6.84-i*.32,19-i*.38,.038,.025);
  }
  const compass=painted(THREE,1024,1024,c=>{
    c.translate(512,512);
    c.strokeStyle='#eab568';c.fillStyle='#ffd78b';
    for(const r of [196,225,425,480,494]){
      c.lineWidth=r===480?8:3;
      c.beginPath();c.arc(0,0,r,0,tau);c.stroke();
    }
    for(let i=0;i<96;i++){
      c.rotate(tau/96);c.fillRect(-2,429,4,i%4?18:42);
      if(i%6) continue;
      c.beginPath();c.moveTo(-30,96);c.lineTo(0,i%12?310:416);c.lineTo(30,96);c.stroke();
      c.lineTo(0,100);c.fill();
    }
  });
  const inlay=room.basic(0xffffff,compass);
  inlay.transparent=true;inlay.depthWrite=false;
  room.mesh(new THREE.PlaneGeometry(7.8,7.8),inlay,0,.012,.2).rotation.x=-PI/2;
  for(const s of [-1,1]){
    for(let i=0;i<7;i++){
      const x=s*(2.1+i*1.23),z=-6.22;
      if(i===2) continue; // Side gate opening to the steps.
      room.box(stone,x,.49,z,.22,.98,.22);
      for(const h of [.12,.91]) room.box(0xbfb0b4,x,h,z,.32,.14,.32);
      room.orb(brass,x,1.07,z,.105);
      if(i===6) break;
      if(i===1) continue;
      for(const h of [.24,.8]) room.box(stone,x+s*.615,h,z,1.25,.11,.15);
      for(let j=1;j<=3;j++){
        const u=x+s*j*.308;
        room.cyl(stone,u,.5,z,.071,.5,.58);
        room.orb(0xbfb0b4,u,.42,z,.092,.14,.092);
      }
    }
  }
}

function lantern(room,x,y,z,size){
  const rock=size<.65?mahogany:stone;
  const rim=size<.65?brass:slate;
  const tier=(c,h,r,d,taper=1)=>room.cyl(c,x,y+h*size,z,r*size,d*size,taper);
  tier(slate,.07,.38,.14,.9);
  tier(rock,.19,.31,.12,.62);
  tier(rock,.48,.154,.56,.8);
  tier(brass,.68,.18,.04);
  tier(rock,.79,.21,.19,1.62);
  tier(rim,.91,.37,.076);
  room.part('1',0xffcf75,x,y+1.16*size,z,.215*size,.43*size,.215*size,null,'lanternOn');
  for(let i=0;i<6;i++){
    const a=i*PI/3;
    room.box(rim,x+.226*size*cos(a),y+1.17*size,z+.226*size*sin(a),.034*size,.45*size,.034*size);
  }
  tier(brass,1.37,.28,.05);
  tier(rim,1.43,.46,.08,.91);
  tier(rock,1.52,.425,.14,.54);
  tier(rock,1.65,.23,.13,.44);
  tier(brass,1.73,.096,.07);
  room.orb(gold,x,y+1.81*size,z,.084*size,.111*size,.084*size);
  room.prop('stone_lantern',x,y+1.08*size,z,.78*size,1.64*size,.78*size);
  room.connect('lanternOn',room.glow(0xffa34c,x,y+1.16*size,z+.26*size,2.4*size,.82));
  return room.connect('lanternOn',room.light(0xffab56,x,y+1.2*size,z+.29*size,4.9*size,4.6*size));
}

function telescope(room,THREE){
  const x=2.96,z=-.6;
  for(let i=0;i<3;i++){
    const a=i*tau/3+.41,dx=cos(a),dz=sin(a);
    const foot=[x+dx*.78,.04,z+dz*.78];
    room.bar(mahogany,foot,[x+dx*.12,1.82,z+dz*.12],.106,true);
    room.bar(brass,foot,[x+dx*.73,.19,z+dz*.73],.068);
    room.bar(brass,[x,.7,z],[x+dx*.54,.7,z+dz*.54],.022);
    room.bar(brass,[x+dx*.21,1.56,z+dz*.21],[x+dx*.107,1.84,z+dz*.107],.079);
  }
  room.cyl(brass,x,.7,z,.23,.042);
  room.cyl(brass,x,1.81,z,.24,.11);
  room.cyl(slate,x,1.97,z,.105,.25);
  room.orb(brass,x,2.08,z,.18);
  const dir=new THREE.Vector3(.77,.59,-.35).normalize();
  const q=new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),dir);
  const point=d=>new THREE.Vector3(x,2.24,z).addScaledVector(dir,d);
  const tube=(c,d,r,l,taper=1)=>room.cyl(c,...point(d),r,l,taper,false,q);
  tube(brass,.1,.13,1.48,1.48);
  tube(mahogany,.14,.168,.67,1.13);
  for(const d of [-.135,.325]) tube(brass,d,.18+.048*d,.012);
  for(const d of [-.63,-.42,-.19,.39,.62,.88]) tube(gold,d,.171+.048*d,.046);
  tube(brass,.83,.216,.27);
  tube(0x223366,.968,.197,.018);
  tube(slate,-.8,.087,.32);
  tube(gold,-.96,.113,.073);
  room.bar(brass,[x,2.08,z],[x,2.35,z+.23],.07);
  room.orb(gold,x,2.28,z+.22,.114);
  const highlight=room.glow(0xffedb9,...point(.9).add(new THREE.Vector3(-.1,.13,.1)),.54);
  room.moving.push(t=>highlight.material.opacity=.17+.72*Math.max(0,cos(t*1.9))**14);
  room.prop('telescope',...point(0),.54,2.18,.72).quaternion.copy(q);
  room.prop('telescope',x,1.21,z,.75,1.63,.65);
}

// Irregular sprays of five-petalled flowers, layered on branches at varying depths.
function sakura(room,THREE){
  const {rand}=room;
  const bloom=painted(THREE,256,256,c=>{
    for(let i=0;i<530;i++){
      const a=rand()*tau,r=Math.sqrt(rand())*(93+14*cos(a*7));
      const x=128+r*cos(a),y=128+r*sin(a),s=3+rand()*6;
      c.save();c.translate(x,y);c.rotate(a);
      c.fillStyle=room.pick(y>138?['#ba5488','#f895b7','#e67da9','#d0659c']:
        ['#fff2f1','#ffb8d4','#ffccdc','#f699c8','#ffdfeb']);
      c.beginPath();
      for(let j=0;j<5;j++){
        c.rotate(tau/5);c.moveTo(0,0);
        c.bezierCurveTo(-s,-s*1.5,s,-s*1.5,0,0);
      }
      c.fill();c.fillStyle='#ffdc8a';c.fillRect(-1,-1,2,2);
      c.restore();
    }
  });
  const shoots=[];
  for(const side of [-1,1]){
    const x=side<0?-5.6:6.4,z=side<0?-1.6:-2.8;
    const at=(u,h,v)=>new THREE.Vector3(x-u*side,h,z+v);
    const branch=(nodes,r)=>{
      const path=new THREE.CatmullRomCurve3(nodes);
      const bark=new THREE.TubeGeometry(path,16,r,8);
      const pos=bark.attributes.position;
      for(let i=0;i<17;i++){
        const mid=path.getPointAt(i/16);
        for(let j=0;j<=8;j++){
          const k=i*9+j;
          const v=new THREE.Vector3().fromBufferAttribute(pos,k);
          v.lerp(mid,i/19+.025*sin(5*j));
          pos.setXYZ(k,...v);
        }
      }
      room.mesh(bark,new THREE.MeshPhongMaterial({color:0x542941,emissive:0x1c101b,shininess:6}),0,0,0);
    };
    branch([at(0,-.15,0),at(.24,1,.16),at(.14,2,.04),at(.59,3.28,0),at(.8,4,-.12),at(.3,5.95,-.25)],.39);
    for(let i=0;i<6;i++){
      const a=tau*i/6;
      branch([at(.14,.6,0),at(.49*sin(a),.13,.49*cos(a)),at(1.13*sin(a),-.01,1.13*cos(a))],.16);
    }
    room.prop('sakura_tree',x-side*.29,2.1,z,.78,4.2,.78);
    const branches=[
      [2.14,1.54,3.85,-.95],[2.85,2.35,4.76,-.46],[3.63,3.1,5.85,.18],
      [3.88,2.15,6.23,1.64],[3.4,1.56,5.08,2.2],[2.65,-2.44,4.34,.25],
      [3.82,-1.61,5.87,1.48],[3.95,-.65,6.68,-1.75],[2.4,-.22,4.46,-2.2]
    ];
    for(const [base,u,h,v] of branches){
      const root=at(base<2.5 ? .21 : .62,base,0);
      // Lift the eastern crown away from the sightline to the central gable.
      const tip=at(u>0 ? u*(side<0 ? .46 : .24) : u,h+(side>0 ? .28 : 0),v);
      const bent=root.clone().lerp(tip,.51);
      bent.y+=.29;
      branch([root,bent,tip],.145);
      room.prop('sakura_tree',...tip,1.58,1.22,1.26);
      for(let i=0;i<9;i++){
        const end=tip.clone().add(new THREE.Vector3((rand()-.5)*(side>0?1.27:1.85),rand()*.87-.36,rand()*1.7-.85));
        if(i%3===0) branch([bent,tip.clone().lerp(end,.4),end],.045);
        const len=i%3===0?3+Math.floor(rand()*6):1;
        for(let j=0;j<len;j++){
          const size=j===0 ? .68+rand()*.88 : (.33+rand()*.29)*(1-j/len*.63);
          const center=end.clone().add(new THREE.Vector3(.08*sin(j),-j*.195,.06*cos(j)));
          shoots.push({center,size,angle:rand()*PI,shade:room.pick([0xffdfed,0xfbbde3,0xfff9ff,0xd6a6de])});
        }
      }
    }
  }
  const flowers=new THREE.InstancedMesh(new THREE.PlaneGeometry(),new THREE.MeshBasicMaterial({
    map:bloom,side:THREE.DoubleSide,alphaTest:.34,toneMapped:false
  }),shoots.length);
  shoots.forEach(({shade},i)=>{
    flowers.setColorAt(i,new THREE.Color(shade));
  });
  room.root.add(flowers);
  // Keep the flower sprays facing the viewer as the orbit crosses the trees.
  const lastView=new THREE.Vector3(Infinity,0,0);
  flowers.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  room.world.onBeforeRender=(_renderer,_scene,camera)=>{
    if(lastView.distanceToSquared(camera.position)<.0001) return;
    lastView.copy(camera.position);
    shoots.forEach(({center,size,angle},i)=>{
      const o=room.temp;
      o.position.copy(center);
      o.lookAt(lastView);
      o.rotateZ(angle);
      const r=size*THREE.MathUtils.smoothstep(center.distanceTo(lastView),.9,2.4);
      o.scale.set(r,r*.83,1);o.updateMatrix();
      flowers.setMatrixAt(i,o.matrix);
    });
    flowers.instanceMatrix.needsUpdate=true;
  };
  room.moving.push(t=>{
    flowers.position.x=(.037+.069*room.sway)*sin(t*1.48+room.sway*5);
    flowers.rotation.z=(.005+.009*room.sway)*sin(t*1.89);
  });
}

function gardenAir(room,THREE){
  const {rand}=room;
  for(const petals of [true,false]){
    const tile=painted(THREE,64,64,c=>{
      if(petals){
        c.fillStyle='#ffd7ed';
        c.beginPath();c.moveTo(5,48);c.quadraticCurveTo(7,7,48,9);
        c.lineTo(46,18);c.lineTo(59,15);c.quadraticCurveTo(52,48,5,48);c.fill();
      }else{
        const g=c.createRadialGradient(32,32,0,32,32,32);
        g.addColorStop(0,'white');g.addColorStop(.14,'#fff7a4');g.addColorStop(.3,'#ffb82c89');
        g.addColorStop(1,'#ffac2100');c.fillStyle=g;c.fillRect(0,0,64,64);
      }
    });
    const seeds=Array.from({length:petals?120:78},()=>[rand()*15-7.5,rand()*6,rand()*10-6]);
    const geo=new THREE.BufferGeometry();
    const pos=new THREE.Float32BufferAttribute(new Float32Array(seeds.length*3),3);
    geo.setAttribute('position',pos);
    const particles=new THREE.Points(geo,new THREE.PointsMaterial({
      map:tile,size:petals ? .26 : .52,transparent:true,depthWrite:false,toneMapped:false,
      blending:petals?THREE.NormalBlending:THREE.AdditiveBlending
    }));
    particles.frustumCulled=false;
    if(petals) room.petalMap=tile;
    room.root.add(particles);
    room.moving.push(t=>{
      seeds.forEach(([x,y,z],i)=>{
        const a=i+t*.84;
        if(petals) pos.setXYZ(i,x+sin(a)*(.52+.29*room.sway),6-(y+t*(.29+i%5*.07))%6,z+.37*cos(a));
        else pos.setXYZ(i,x+.35*cos(a),.42+y*.33+.34*sin(a),z+.54*sin(a*.8));
      });
      pos.needsUpdate=true;
      if(!petals) particles.material.opacity=.81+.19*sin(t*3);
    });
  }
}

function foreground(room,THREE){
  // Keep the paving inlay below the contact shadow at y=.022.
  room.box(slate,-.25,.003,4.56,5.3,.006,2.68);
  for(let i=0;i<6;i++){
    room.box(0x77778f,-2.45+i*.88,.011,4.57,.872,.01,2.62);
  }
  for(const z of [3.36,3.42,5.75]) room.box(brass,-.25,.018,z,5.27,.003,.018);
  room.desk(-.25,1.24,2.95,4.2,1.05);
  room.lanternLight=lantern(room,-1.78,1.24,2.88,.49);
  room.notebook(-.54,1.24,3.04,true);
  room.cup(.92,1.24,3.02);
  room.prop('garden_tea',.92,1.46,3.02,.48,.43,.44);
  room.tomes(1.46,1.24,2.79,2);
  for(const s of [-1,1]){
    for(let i=0;i<5;i++){
      const x=s*(2.82+i*1.58),z=2.46-i*.12;
      room.box(stone,x,.54,z,.28,1.08,.28);
      for(const y of [.12,.94]) room.box(0xbdaebc,x,y,z,.4,.16,.4);
      room.cyl(slate,x,1.06,z,.23,.106,.69);
      room.orb(brass,x,1.19,z,.1,.14,.1);
      if(i===4) break;
      for(const y of [.28,.83]) room.box(stone,x+s*.79,y,z-.06,1.6,.14,.18,[0,s*.076,0]);
      for(const n of [-1,1]) room.box(stone,x+s*.79,.55,z-.06,.12,.78,.12,[0,0,n*.82]);
    }
  }
  const x=-2.65,z=2.6;
  room.wood(mahogany,-5.26,2.55,z,.18,5.1,.18);
  room.wood(mahogany,-3.96,4.99,z,3.34,.19,.28);
  room.wood(brass,-3.96,4.92,z,3.41,.028,.31);
  room.bar(mahogany,[-5.26,3.85,z],[-3.54,4.98,z],.14,true);
  room.bar(gold,[x,4.92,z],[x,3.78,z],.009);
  const pivot=new THREE.Group();
  pivot.position.set(x,3.78,z);
  room.root.add(pivot);
  const glass=new THREE.MeshPhongMaterial({color:0xb9eaff,transparent:true,opacity:.48,
    specular:0xffffff,shininess:70,side:THREE.DoubleSide,depthWrite:false});
  function hang(geometry,material,h){
    const mesh=room.mesh(geometry,material,0,h,0);
    pivot.add(mesh);
    return mesh;
  }
  hang(new THREE.SphereGeometry(.185,24,15,0,tau,0,2.23),glass,-.2);
  for(const [r,h] of [[.15,-.31],[.065,-.028]]){
    hang(new THREE.TorusGeometry(r,.011,6,32),room.basic(gold),h).rotation.x=PI/2;
  }
  hang(new THREE.CylinderGeometry(.008,.008,.55),room.basic(gold),-.29);
  hang(new THREE.SphereGeometry(.045,10,8),room.basic(0xffae7b),-.39);
  const slip=painted(THREE,64,256,c=>{
    c.fillStyle='#d56590';c.fillRect(0,0,64,256);
    c.strokeStyle=c.fillStyle='#ffe4a1';c.lineWidth=4;c.strokeRect(6,6,52,244);
    for(let i=0;i<5;i++){
      c.translate(32,40+i*43);c.rotate(PI/4);c.fillRect(-7,-7,14,14);c.resetTransform();
    }
  });
  hang(new THREE.PlaneGeometry(.107,.43),room.basic(0xffffff,slip),-.762);
  room.glow(0xa6eaff,x,3.58,z,.65,.35);
  room.prop('wind_chime',x,3.38,z,.47,1.19,.5);
  room.chimeSway=0;
  room.moving.push((t,dt)=>{
    room.chimeSway=Math.max(0,room.chimeSway-dt);
    pivot.rotation.z=.112*sin(t*2.2)+.21*room.chimeSway*sin(t*8);
    pivot.rotation.y=.56*cos(t*1.73);
  });
}

function cloisters(room,T){
  const timber=0x522133,oak=0x994932,ash=0x776782,lead=0x27223e;
  // Local +Z is the facade normal. Static trim uses the room's instanced batches.
  function frame(cx,cz,yaw){
    const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw);
    const at=(x,y,z)=>[cx+cos(yaw)*x+sin(yaw)*z,y,cz-sin(yaw)*x+cos(yaw)*z];
    const rotation=(rx,rz)=>q.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(rx,0,rz)));
    const box=(c,x,y,z,w,h,d,rx=0,rz=0,finish='matte')=>
      room.box(c,...at(x,y,z),w,h,d,rotation(rx,rz),finish);
    const beam=(c,a,b,r)=>room.bar(c,at(...a),at(...b),r,true);
    const halo=(x,y,z,r)=>room.connect('lanternOn',room.glow(gold,...at(x,y,z),r,.38));
    const arch=(x,y,z,r,h,size,c)=>{
      const arc=Array.from({length:17},(_,i)=>at(x+r*cos(i*PI/16),y+h*sin(i*PI/16),z));
      room.tube(c,arc,size);
    };
    return {box,beam,arch,halo};
  }
  for(const side of [-1,1]) gallery(side);
  function gallery(s){
    // Continue the eaves over the return between wing and arcade.
    const length=Math.hypot(4.3,11),a=Math.atan2(-11,-4.3*s);
    const {box,arch,halo,beam}=frame(s*10.35,9,a);
    room.box(ash,s*12.53,.21,4.4,2.86,.47,1.58);
    room.box(lead,s*12.53,3.97,4.4,3.15,.27,1.58);
    box(ash,0,.21,0,length+.85,.49,2.61);
    for(const side of [-1,1]){
      box(timber,0,3.73,side*1.04,length+.54,.34,.23);
      box(lead,0,4.19,side*.69,length+.76,.19,1.72,side*.48);
      box(brass,0,3.84,side*1.43,length+.78,.062,.11);
      for(let i=0;i<=5;i++){
        const u=length*(i/5-.5),z=side*1.02;
        box(ash,u,1.81,z,.28,3.15,.3);
        for(const y of [.59,2.65]) box(stone,u,y,z,.46,.24,.47);
        box(oak,u,3.11,z,.24,1.15,.31);
        if(i===5) continue;
        const mid=u+length/10;
        arch(mid,2.69,z,length/10,.91,.135,timber);
        if(side===1){
          beam(brass,[mid,3.58,0],[mid,3.07,0],.03);
          box(lead,mid,2.92,0,.31,.44,.31);
          box(gold,mid,2.92,0,.32,.31,.32,0,0,'lanternOn');
          halo(mid,2.9,0,1.89);
        }
      }
    }
    box(brass,0,4.55,0,length+.9,.096,.15);
  }

}

// Coordinates in each wing start at the courtyard threshold, +Z into the room.
export const wings={
  library:{center:[-15.2,0,-2.2],yaw:-PI/2,width:11.6,height:7.4,depth:8.4,
    entry:3.65,windows:[[-1.55,6.6]],label:'西翼 · 月夜书房'},
  atelier:{center:[15.2,0,-2.2],yaw:PI/2,width:11.6,height:6.8,depth:8.4,
    entry:-4,windows:[[.94,7]],label:'东翼 · 月下画室'},
  cabin:{center:[0,0,18.8],yaw:PI,width:16.5,height:6.8,depth:9.2,
    entry:5.45,windows:[[-5.86,3.27],[1.36,4.22]],label:'主厅 · 暖光木屋'}
};
const walnut=0x492334,cedar=0x88412b,lead=0x302c50;
function chimney(room,T,x,z){
  for(let i=0;i<24;i++) for(let j=0;j<3;j++){
    room.box(room.pick([0x80625e,stone,0x64556d]),x+(j-1)*.52,5.42+i*.32,z,.51,.312,1.32+room.rand()*.11);
  }
  for(const y of [12.62,12.96]) room.box(slate,x,y,z,1.94,.19,1.76);
  const smoke=painted(T,64,64,c=>{
    const g=c.createRadialGradient(32,32,0,32,32,32);
    g.addColorStop(0,'#d0d6ff70');g.addColorStop(1,'#d0d6ff00');
    c.fillStyle=g;c.fillRect(0,0,64,64);
  });
  const pos=new T.Float32BufferAttribute(new Float32Array(24*3),3);
  const wisps=new T.Points(new T.BufferGeometry().setAttribute('position',pos),
    new T.PointsMaterial({map:smoke,size:2.4,opacity:.22,transparent:true,depthWrite:false}));
  wisps.position.set(x,13.1,z);wisps.frustumCulled=false;room.root.add(wisps);
  room.moving.push(t=>{
    for(let i=0;i<pos.count;i++){
      const v=(i/pos.count+t*.106)%1;
      pos.setXYZ(i,v*v*3+v*sin(11*v+t),v*5.7,v*cos(i+t));
    }
    pos.needsUpdate=true;
  });
}


function entrance(room,T,x){
  const h=3.74,r=1.28;
  const door=room.door={x,r,h,doorAngle:0,doorTarget:0,holdUntil:0};
  for(const side of [-1,1]){
    const leaf=new T.Group();
    leaf.name=side<0?'doorLeft':'doorRight';
    door[leaf.name]=leaf;
    leaf.position.set(x+side*r,0,0);
    room.mount(leaf,()=>{
      const u=-side*r/2;
      room.prop('door_courtyard',u,h/2,0,r,h,.28).userData.doorTarget='courtyard';
      room.wood(walnut,u,h/2,0,r-.012,h,.126);
      for(let i=0;i<6;i++) room.wood(i%2?0x773328:0x893e2b,-side*(i+.5)*r/6,h/2,0,r/6-.009,h-.16,.14);
      for(const face of [-1,1]){
        for(const y of [.18,1.16,3.55]){
          room.wood(walnut,u,y,face*.09,r,.138,.06);
          room.box(brass,u,y,face*.124,r,.018,.015);
        }
        for(const dx of [-.51,.51]) room.box(brass,u+dx,h/2,face*.081,.037,h-.16,.027);
        for(const y of [.68,2.31]){
          const size=y<1?.38:.62;
          room.box(brass,u,y,face*.086,size,size,.032,[0,0,PI/4]);
          room.box(walnut,u,y,face*.107,size-.07,size-.07,.02,[0,0,PI/4]);
          room.orb(gold,u,y,face*.12,.055,.13,.046,true);
        }
        room.orb(brass,-side*(r-.22),1.57,face*.16,.09);
      }
    });
    const post=x+side*(r+.14);
    room.wood(walnut,post,h/2,0,.27,h,.52);
    for(const y of [.24,3.55]) room.box(brass,post,y,0,.37,.095,.58);
    room.box(lead,post,2.57,-.41,.24,.59,.26);
    room.part('box',gold,post,2.57,-.42,.26,.42,.29,null,'warm');
    room.connect('warm',room.glow(0xffab54,post,2.58,-.63,1.8,.64));
  }
  room.wood(walnut,x,h+.14,0,3.27,.29,.55);
  room.box(brass,x,h+.13,0,3.28,.034,.58);
  room.box(slate,x,4.32,-.62,3.62,.16,1.68,[-.22,0,0]);
  room.box(brass,x,4.15,-1.44,3.68,.071,.08);
  room.box(stone,x,.008,-.73,3.12,.015,1.62);
  room.addPortal({target:'courtyard',label:'推门 · 星夜樱庭',pos:[x,2.19,.32]});
}

function windowBay(room,T,x,w,glass){
  const arch=room.name==='library',r=w/2,b=.48,spring=arch?3.48:5.12,rise=arch?2.25:0;
  const left=x-r,right=x+r;
  const path=new T.Shape();
  path.moveTo(left,b);path.lineTo(right,b);path.lineTo(right,spring);
  if(arch){
    // Two lancet arcs share a pointed crown. The spandrels fill only the
    // space between the arch and the lintel.
    for(const s of [1,-1]){
      const arc=Array.from({length:25},(_,i)=>{
        const u=i/24;
        return [x+s*r*(1-u),spring+rise*Math.sqrt(u),0];
      });
      room.tube(walnut,arc,.135);
      room.tube(brass,arc.map(([u,y])=>[u,y,-.136]),.027);
      const fill=new T.Shape();
      fill.moveTo(x,spring+rise);
      fill.lineTo(x+s*r,spring+rise);
      for(const [u,y] of arc) fill.lineTo(u,y);
      room.mesh(new T.ExtrudeGeometry(fill,{depth:.22,bevelEnabled:false}),
        new T.MeshPhongMaterial({color:0x724558}),0,0,-.11);
      for(const [u,y] of s===1?arc:arc.reverse()) path.lineTo(u,y);
      const tracery=Array.from({length:17},(_,i)=>[x+s*r*(.5+.46*cos(i*PI/16)),spring+1.01*sin(i*PI/16),0]);
      room.tube(walnut,tracery,.056);
    }
    for(const radius of [.37,.45]) room.mesh(new T.TorusGeometry(radius,.035,6,32),
      new T.MeshPhongMaterial({color:brass}),x,4.84,0);
    room.prop('sakura_window',x,2.13,0,w,3.27,.06);
  }
  path.lineTo(left,spring);path.closePath();
  room.mesh(new T.ShapeGeometry(path),glass,0,0,0);
  for(const u of [left,right]){
    room.wood(walnut,u,(spring+b)/2,0,.18,spring-b+.2,.45);
    room.box(brass,u,(spring+b)/2,0,.036,spring-b+.2,.47);
  }
  for(const y of [b,spring]){
    room.wood(walnut,x,y,0,w+.24,.14,.41);
    room.box(brass,x,y,0,w+.28,.025,.44);
  }
  room.box(slate,x,b-.12,0,w+.42,.145,.73);
  const count=w>5?4:3;
  for(let i=1;i<count;i++){
    const u=left+i*w/count;
    room.wood(walnut,u,(spring+b)/2,0,.07,spring-b,.119);
    room.box(brass,u,(spring+b)/2,0,.016,spring-b,.135);
  }
  room.box(walnut,x,1.08,0,w,.051,.105);
}

function roof(room,T,width,h,d,glass){
  const studio=room.name==='atelier',rise=studio?2.1:3.24;
  const slope=Math.hypot(d/2,rise),a=Math.atan2(rise,d/2);
  const gable=new T.Shape();
  gable.moveTo(-d/2,0);gable.lineTo(0,rise);gable.lineTo(d/2,0);gable.closePath();
  for(const s of [-1,1]){
    const end=room.mesh(new T.ShapeGeometry(gable),studio?glass:new T.MeshPhongMaterial({color:cedar,side:T.DoubleSide}),s*width/2,h,d/2);
    end.rotation.y=PI/2;
    const y=h+rise/2,z=d/2+s*d/4;
    if(studio) room.mesh(new T.PlaneGeometry(width+.8,slope+.93),glass,0,y,z).rotation.x=s*a-PI/2;
    else room.box(lead,0,y,z,width+.88,.16,slope+.98,[s*a,0,0]);
    for(let i=-6;i<=6;i++) room.box(i%3?walnut:brass,i*width/12,y,z,.114,.24,slope+1.05,[s*a,0,0]);
    for(let i=1;i<=7;i++) room.box(studio?brass:0x514b74,0,h+rise*(1-i/7)+.09,d/2+s*d*i/14,width+.86,.058,.091,[s*a,0,0]);
    room.orb(gold,s*(width/2+.39),h+rise+.25,d/2,.105,.247,.105,true);
  }
  room.box(brass,0,h+rise+.08,d/2,width+1,.18,.28);
  if(room.name==='library'){
    const x=-5.52,z=d+.12;
    for(const [y,r,top,height,color] of [[5,1.58,1.58,10.4,0x53435e],[11.8,2.04,.1,3.42,lead],[13.71,.18,.01,.86,brass]]){
      room.mesh(new T.CylinderGeometry(top,r,height,8),new T.MeshPhongMaterial({color}),x,y,z).rotation.y=PI/8;
    }
    for(const y of [1,4.3,7.3,8.2,10.13]) room.cyl(brass,x,y,z,1.65,.144);
    for(let i=0;i<8;i++){
      const a=i*PI/4;
      room.bar(brass,[x+1.96*cos(a),10.17,z+1.96*sin(a)],[x,13.54,z],.04);
      room.part('box',gold,x+1.49*cos(a),9.15,z+1.49*sin(a),.095,1.34,.47,[0,-a,0],'warm');
    }
    room.orb(gold,x,14.13,z,.13,.19,.13,true);
  }
  if(room.name==='cabin') chimney(room,T,-room.hearthX,d-.68);
}

export function buildWing(room,T){
  const {width,height:h,depth:d,entry,windows}=wings[room.name];
  const cabin=room.name==='cabin',library=room.name==='library',half=width/2;
  const glass=new T.MeshPhongMaterial({color:0x97ceff,opacity:.14,transparent:true,
    side:T.DoubleSide,depthWrite:false,shininess:76,specular:0x526993});
  const wallColor=cabin?cedar:library?0x70435a:0x687198;
  const panel=(l,r,b,t)=>{
    if(r-l<.001) return;
    room.wood(wallColor,(l+r)/2,(b+t)/2,0,r-l,t-b,.22);
    if(cabin) for(let y=b+.16;y<t-.145;y+=.32)
      room.cyl(room.pick([0x884428,0x9a4d2b,0x703525]),(l+r)/2,y,0,.168,r-l,1,false,[0,0,PI/2]);
  };
  const side=(x,z,angle,w,front=false)=>{
    const group=new T.Group();
    group.position.set(x,0,z);
    group.rotation.y=angle;
    const normal=new T.Vector3(sin(angle),0,cos(angle));
    if(cabin) normal.negate();
    room.interiorWalls.push({group,front,normal,
      radius:x===0?d/2:half,clearance:library&&angle===PI?.94:.29});
    room.mount(group,()=>{
      if(front){
        let cursor=-half;
        const bays=[...windows,[entry,2.56]].sort((a,b)=>a[0]-b[0]);
        for(const [u,span] of bays){
          const l=u-span/2,r=u+span/2;
          panel(cursor,l,0,h);
          if(u===entry){
            panel(l,r,3.74,h);
            entrance(room,T,u);
          }else{
            panel(l,r,0,.48);
            panel(l,r,library?5.73:5.12,h);
            windowBay(room,T,u,span,glass);
          }
          cursor=r;
        }
        panel(cursor,half,0,h);
      }else{
        panel(-w/2,w/2,0,h);
        for(let i=0;i<=5;i++){
          const u=w*(i/5-.5);
          room.wood(walnut,u,h/2,0,.23,h,.43);
          room.box(brass,u,1.2,0,.26,.055,.46);
          if(i===5) continue;
          const cx=u+w/10;
          room.wood(walnut,cx,.92,.13,w/5-.22,1.61,.09);
          for(const y of [.21,1.64,5.15]) room.box(brass,cx,y,.19,w/5,.034,.04);
          room.box(brass,cx,3.39,.13,.83,.83,.09,[0,0,PI/4]);
          room.box(lead,cx,3.39,.18,.72,.72,.046,[0,0,PI/4]);
          room.orb(gold,cx,3.39,.23,.07,.22,.052,true);
        }
        if(library && angle===PI) for(let i=-2;i<=2;i++) room.books(i*2.13,2.08,.15);
      }
      for(const u of [-w/2+.12,w/2-.12]){
        room.wood(walnut,u,h/2,0,.26,h,.56);
        for(let i=0;i<4;i++) room.box(stone,u,.15+.33*i,0,i%2?.51:.65,.3,.64);
      }
      for(const y of [h-.18,h-.96]){
        room.wood(walnut,0,y,0,w+.29,.24,.51);
        room.box(brass,0,y+.11,0,w+.32,.04,.54);
      }
      for(let i=-5;i<=5;i++) room.box(brass,i*w/12,h-.57,-.16,.23,.23,.088,[0,0,PI/4]);
    });
  };
  room.hearthX=-2.14;
  side(0,0,0,width,true);
  side(0,d,PI,width);
  for(const s of [-1,1]) side(-s*half,d/2,s*PI/2,d);
  room.box(slate,0,-.44,d/2,width+.38,.82,d+.36);
  for(let i=0;i<32;i++) room.wood(new T.Color(0x77382b).multiplyScalar(.72+.47*room.rand()),
    0,-.044,(i+.5)*d/32,width,.091,d/32-.003);
  for(let i=0;i<=6;i++) room.wood(walnut,0,h-.29,d*i/6,width,.27,.18);
  roof(room,T,width,h,d,glass);
  room.dust(0,.1,width-1,5,.42,d-1);
}

function grounds(room,T){
  // A humpback bridge with two parapets and a clear span over the water.
  for(const side of [-1,1]){
    const z=-24+side*.79;
    for(let i=0;i<24;i++){
      const x=-6+i*.5,y=u=>1.95-.055*u*u;
      const a=[x-22,y(x),z],b=[x-21.5,y(x+.5),z];
      room.bar(0xa8a1c1,a,b,.52,true);
      room.bar(stone,[a[0],a[1]+.91,z],[b[0],b[1]+.91,z],.102,true);
      if(i%2===0) room.box(stone,x-22,y(x)+.56,z,.14,.8,.14);
      if(i%6===0) room.orb(gold,x-22,y(x)+1.06,z,.109,.151,.109,true);
      if(side===1) room.box(slate,x-21.75,y(x+.25),-24,.53,.19,1.65,[0,0,-.11*(x+.25)]);
    }
    room.box(stone,-22+side*5.8,.14,-24,1.66,1.03,2.29);
  }
  const roof=new T.MeshPhongMaterial({color:0x373452});
  room.cyl(stone,20,.04,-26,3,.84);
  room.mesh(new T.ConeGeometry(3.69,2.47,8),roof,20,4.86,-26);
  room.cyl(brass,20,3.66,-26,3.67,.1);
  room.orb(gold,20,6.14,-26,.127,.29,.127,true);
  for(let i=0;i<8;i++){
    const x=20+2.49*sin(i*PI/4),z=-26+2.49*cos(i*PI/4);
    room.box(mahogany,x,2,z,.2,3.42,.2);
    room.orb(gold,x-.22,3.12,z+.19,.156,.243,.156,true);
    room.glow(0xffbb64,x-.22,3.13,z+.2,1.25,.52);
  }
  for(const s of [-1,1]){
    for(let j=0;j<19;j++){
      const z=3.34+.54*j;
      room.box(0xada2ab,s*6.43,.024,z,2.42,.045,.52);
      for(const d of [-1,1]) room.box(brass,s*6.43+d*1.13,.05,z,.04,.02,.54);
    }
    for(const z of [5.52,10.73]){
      const x=s*4.26;
      room.prop('flowerbed',x,.38,z,1.61,.76,3.81);
      room.box(slate,x,.14,z,1.61,.31,3.81);
      room.box(0x26394a,x,.33,z,1.42,.18,3.63);
      for(let j=0;j<68;j++){
        const u=x+room.rand()*1.3,v=z+room.rand()*3.46-1.73;
        room.orb(0x385353,u,.41,v,.17,.16,.18);
        room.orb(room.pick([0xef8aaf,0xfdc8cf,0xae90db]),u,.48+room.rand()*.16,v,.094,.074,.09);
      }
      // Place the pairs at the outer ends of the beds, off the camera path.
      const u=s*4.94,v=z+(z>8?1.97:-1.97);
      room.box(stone,u,.68,v,.42,1.36,.42);
      for(const y of [.13,1.25,1.99]) room.box(slate,u,y,v,.68,.18,.68);
      room.part('1',gold,u,1.64,v,.246,.58,.246,null,'lanternOn');
      room.cyl(stone,u,2.16,v,.49,.32,.17);
      room.connect('lanternOn',room.glow(gold,u,1.6,v,2.28,.71));
    }
  }
}

function gardenSeats(room){
  room.furniture('chair_courtyard',-.22,2.04,()=>{
    room.box(lead,0,.43,0,1,.08,.74);
    room.box(0xa99ad7,0,.49,0,.98,.1,.73);
    room.orb(0xd6bdff,0,.52,0,.5,.055,.37);
    for(const s of [-1,1]){
      for(const v of [-.3,.3]) room.tube(lead,[[s*.52,.02,v],[s*.42,.24,v],[s*.46,.44,v]],.036);
      room.tube(lead,[[s*.47,.44,.27],[s*.5,.81,.32],[s*.5,.88,-.14],[s*.48,.74,-.34]],.029);
      room.tube(lead,[[s*.46,.44,-.32],[s*.49,1.16,-.35],[s*.33,1.49,-.35],[0,1.58,-.35]],.036);
      room.tube(brass,[[0,.57,-.35],[s*.38,1.12,-.35],[s*.23,1.34,-.35],
        [s*.09,1.22,-.35],[s*.19,1.15,-.35],[s*.22,1.21,-.35]],.022);
    }
    room.orb(gold,0,1.56,-.35,.062,.093,.062);
  });
  const x=-3.2,z=-2.55,yaw=.18,edge=.45;
  room.furniture('moon_bench',x,z,()=>{
    for(const s of [-1,1]){
      const u=s*.85;
      room.box(stone,u,.068,0,.33,.136,.76);
      room.box(slate,u,.401,0,.32,.092,.76);
      for(const side of [-1,1]){
        room.tube(0xb9aec5,[[u,.1,side*.28],[u,.22,side*.07],[u,.334,side*.23],
          [u,.245,side*.306],[u,.214,side*.218]],.066);
        room.orb(brass,u,.249,side*.32,.052);
      }
      room.tube(stone,[[s*1,.53,.28],[s*1,.79,.31],[s*1,.848,-.17],[s*1,1.03,-.35]],.049);
      room.orb(gold,s,1.042,-.35,.074);
    }
    room.box(slate,0,.453,0,2.2,.086,.73);
    room.box(brass,0,.459,0,2.21,.018,.746);
    for(let j=-2;j<=2;j++) room.wood(j%2?0xbc7146:0xd68a55,0,.526,j*.144,2.2,.068,.137);
    for(const y of [.702,.878]) room.wood(cedar,0,y,-.36,2.08,.135,.07);
    room.tube(brass,[[-1,.97,-.36],[-.6,.992,-.36],[0,1.102,-.36],[.6,.992,-.36],[1,.97,-.36]],.027);
  },yaw);
  room.prop('moon_bench',x,.54,z,2.2,1.08,.79).rotation.y=yaw;
  room.addActionAnchor('bench',{pos:[x,.56,z],floorPos:[x+edge*sin(yaw),room.seatedOrigin(.56),z+edge*cos(yaw)],scale:1});
  room.anchors.bench.closeView=[x+1.04,1.18,z];
}

function sakuraSwing(room,T){
  const x=5.2,z=-1.65,beam=3.22,length=beam-.64;
  const pendulum=new T.Group(),seat=new T.Group();
  pendulum.position.y=beam;
  seat.position.y=-length;
  room.furniture('sakura_swing',x,z,()=>{
    for(const s of [-1,1]){
      const u=s*1.12;
      room.wood(cedar,u,beam/2,0,.154,beam,.176);
      room.box(stone,u,.16,0,.352,.32,.45);
      for(const y of [.32,.46,2.7,3.06]) room.box(brass,u,y,0,.189,.058,.21);
      room.bar(mahogany,[u,2.66,0],[s*.65,beam,0],.109,true);
      room.orb(gold,s*1.34,beam+.144,0,.082,.142,.082);
      room.cyl(brass,s*.842,beam,0,.127,.09,1,false,[0,0,PI/2]);
    }
    room.wood(mahogany,0,beam,0,2.92,.18,.216);
    room.box(brass,0,beam+.049,0,2.94,.027,.226);
    room.tube(cedar,[[-1.49,3.44,0],[-.89,3.36,0],[0,3.49,0],[.89,3.36,0],[1.49,3.44,0]],.061);
    for(let i=-10;i<=10;i++){
      const u=i*.133,y=3.43+.055*cos(i*.62);
      for(let k=0;k<5;k++) room.orb(k%2?0xffc5df:0xeb8eb6,u+.06*cos(k*tau/5),y+.056*sin(k*tau/5),.105,.044);
      room.orb(gold,u,y,.143,.026);
    }
    room.mount(pendulum,()=>{
      for(const s of [-1,1]){
        const u=s*.842;
        room.cyl(0xffd599,u,-length/2,0,.024,length);
        for(const y of [-.21,-.32,-length+.22,-length+.1]) room.cyl(brass,u,y,0,.04,.075);
        room.tube(0xff86b9,[[u,-.26,0],[u+s*.199,-.19,.074],[u+s*.138,-.36,.089],
          [u,-.26,.04],[u-s*.061,-.52,.053],[u+s*.034,-.76,.058]],.034);
      }
      room.mount(seat,()=>{
        for(let i=-4;i<=4;i++){
          const u=.203*i,h=.005*i*i;
          room.wood(i%2?0xd48a53:0xb9683b,u,h-.061,0,.207,.12,.57,[0,0,.049*i]);
          room.box(0xff8fb7,u,h-.073,0,.208,.038,.58,[0,0,.049*i]);
          room.orb(gold,u,h-.071,.294,.018);
        }
        room.prop('sakura_swing',0,.021,0,1.9,.34,.66);
      });
    });
  });
  room.prop('sakura_swing',x,1.78,z,2.48,3.49,.38);
  room.swingAngle=room.swingBoost=0;
  let amplitude=.041;
  const contact=new T.Vector3();
  const lip=.37,angleAt=t=>amplitude*sin(t*Math.sqrt(9.81/length));
  room.addActionAnchor('swing',{pos:[x,.64,z],floorPos:[x,room.seatedOrigin(.64),z+lip],scale:1,
    getWorldPos(t){
      const angle=angleAt(t);
      return contact.set(x,room.seatedOrigin(beam-length*cos(angle)),z-length*sin(angle)+lip);
    }});
  const anchor=room.anchors.swing;
  anchor.closeView=[x,1.63,z];
  room.moving.push((t,dt)=>{
    const drive=Math.max(room.riding ? .72 : 0,room.swingBoost);
    amplitude=T.MathUtils.damp(amplitude,.041+.31*drive,3.8,dt);
    room.swingBoost=Math.max(0,room.swingBoost-dt*.18);
    room.swingAngle=angleAt(t);
    pendulum.rotation.x=room.swingAngle;
    seat.rotation.x=-room.swingAngle;
    anchor.floorPos.copy(anchor.getWorldPos(t));
    anchor.pos.copy(anchor.floorPos);
    anchor.pos.y-=room.seatedOrigin(0);
    anchor.ring.position.set(x,.035,anchor.floorPos.z);
  });
}

function luminousRing(room,T,color,r,thickness,x,y,z){
  const material=room.basic(color);
  Object.assign(material,{transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  const ring=room.mesh(new T.RingGeometry(r-thickness,r,80),material,x,y,z);
  ring.visible=false;
  return ring;
}

function clockTower(room,T){
  // South-east facet of the octagonal turret on the library's rear corner.
  const {center,depth}=wings.library,yaw=PI/4;
  const x=center[0]-depth/2-.12+1.56*sin(yaw),z=center[2]-5.52+1.56*cos(yaw);
  const dial=new T.Group();
  dial.position.set(x,9.14,z);
  dial.rotation.y=yaw;
  room.prop('clock_tower',x,9.14,z,1.64,1.64,.44).rotation.y=yaw;
  let age=3;
  room.mount(dial,()=>{
    for(const [r,c,d] of [[.79,brass,0],[.724,lead,.045],[.662,0xffdf90,.076]]){
      room.cyl(c,0,0,d,r,.06,1,d>.07,[PI/2,0,0]);
    }
    for(let i=0;i<12;i++){
      const a=i*PI/6;
      room.box(lead,.557*sin(a),.557*cos(a),.119,.04,i%3?.092:.17,.024,[0,0,-a]);
    }
    const hand=len=>{
      const geo=new T.BoxGeometry(.044,len,.027).translate(0,len/2,0);
      return room.mesh(geo,room.basic(lead),0,0,.143);
    };
    const hour=hand(.32),minute=hand(.485);
    room.orb(brass,0,0,.18,.072);
    const halo=luminousRing(room,T,gold,.81,.032,0,0,.175);
    const petals=new T.BufferGeometry();
    const points=new T.Float32BufferAttribute(new Float32Array(36*3),3).setUsage(T.DynamicDrawUsage);
    petals.setAttribute('position',points);
    const swirl=new T.Points(petals,new T.PointsMaterial({map:room.petalMap,size:.54,
      transparent:true,depthWrite:false,toneMapped:false}));
    swirl.visible=swirl.frustumCulled=false;
    dial.add(swirl);
    let lastMinute=-1;
    room.moving.push((t,dt)=>{
      const now=Math.floor(Date.now()/60000);
      if(lastMinute!==now){
        const date=new Date();
        minute.rotation.z=-tau*date.getMinutes()/60;
        hour.rotation.z=-tau*(date.getHours()+date.getMinutes()/60)/12;
        lastMinute=now;
      }
      if(age>=3) return;
      age=Math.min(3,age+dt);
      halo.visible=swirl.visible=age<3;
      halo.scale.setScalar(1+age*1.46);
      halo.material.opacity=swirl.material.opacity=1-age/3;
      for(let i=0;i<points.count;i++){
        const a=i*2.4+age*(2+i%3*.34),r=.8+age*(.52+i%7*.138);
        points.setXYZ(i,r*cos(a),r*sin(a)-age*.36,.26+age*(.44+.22*sin(i)));
      }
      points.needsUpdate=true;
    });
  });
  return ()=>{
    age=0;
    room.sway=3;
    return new Date().toTimeString().slice(0,5);
  };
}

function lakeAndFireflies(room,T){
  // The north stairs end at z=-7.5. Start the throw on the terrace and
  // keep every ripple just above the water shader, beyond the last step.
  room.prop('lake_wish',0,.24,-5.2,4,.6,1.55);
  const surface=-.338;
  const pebble=room.mesh(new T.OctahedronGeometry(.112),room.basic(0xfff5b4),0,0,0);
  pebble.visible=false;
  const hops=[[-.85,.73,-5.2],[.61,surface,-8.42],[-.28,surface,-10.81],[.33,surface,-12.57]];
  const duration=.49;
  const circles=[];
  for(let i=1;i<hops.length;i++){
    for(const j of [0,1]){
      const ring=luminousRing(room,T,j?0x66edff:0xffce69,1,.033,...hops[i]);
      ring.rotation.x=-PI/2;
      circles.push({ring,start:i*duration+j*.22});
    }
  }
  const glow=painted(T,64,64,c=>{
    const g=c.createRadialGradient(32,32,0,32,32,32);
    for(const [p,col] of [[0,'#ffffff'],[.17,'#fff9c3'],[.3,'#ffd561'],[.52,'#ffb42977'],[1,'#ff9d1600']])
      g.addColorStop(p,col);
    c.fillStyle=g;c.fillRect(0,0,64,64);
  });
  function stars(n,size){
    const geometry=new T.BufferGeometry();
    const points=new T.Float32BufferAttribute(new Float32Array(n*3),3).setUsage(T.DynamicDrawUsage);
    geometry.setAttribute('position',points);
    const cloud=new T.Points(geometry,new T.PointsMaterial({map:glow,size,transparent:true,
      depthWrite:false,toneMapped:false,blending:T.AdditiveBlending}));
    cloud.visible=cloud.frustumCulled=false;
    room.root.add(cloud);
    return cloud;
  }
  const spray=stars(66,.29),flies=stars(108,.245),origin=new T.Vector3();
  let age=6;
  room.fireflyBoost=0;
  room.moving.push((t,dt)=>{
    if(age<6){
      age=Math.min(6,age+dt);
      const segment=Math.floor(age/duration),u=age/duration-segment;
      pebble.visible=segment<3;
      if(pebble.visible){
        const a=hops[segment],b=hops[segment+1];
        pebble.position.set(T.MathUtils.lerp(a[0],b[0],u),T.MathUtils.lerp(a[1],b[1],u),T.MathUtils.lerp(a[2],b[2],u));
        pebble.position.y+=4*u*(1-u)*[1.13,.76,.44][segment];
        pebble.rotation.set(age*8,age*6,0);
      }
      for(const {ring,start} of circles){
        const p=(age-start)/4.1;
        ring.visible=p>=0 && p<1;
        if(!ring.visible) continue;
        ring.scale.setScalar(.09+2.24*Math.sqrt(p));
        ring.material.opacity=(1-p)*.98;
      }
      spray.visible=age>duration && age<5.4;
      const points=spray.geometry.attributes.position;
      for(let i=0;i<points.count;i++){
        const k=1+i%3,[x,y,z]=hops[k],v=age-k*duration;
        const a=i*2.4+v*.53,r=(.23+i%8*.127)*Math.sqrt(Math.max(0,v));
        points.setXYZ(i,x+r*sin(a),v<0?-1:y+v*(.26+.13*(i%5))+.13*sin(i+v*4),z+r*cos(a));
      }
      points.needsUpdate=true;
      spray.material.opacity=Math.min(1,(5.4-age)*.73);
    }
    if(room.fireflyBoost<=0) return;
    room.fireflyBoost=Math.max(0,room.fireflyBoost-dt/7);
    const elapsed=(1-room.fireflyBoost)*7,points=flies.geometry.attributes.position;
    flies.visible=room.fireflyBoost>0;
    flies.material.opacity=Math.min(1,room.fireflyBoost*4);
    for(let i=0;i<points.count;i++){
      const a=i*2.4+elapsed*(1+i%5*.26),r=.36+(i%11)*.084;
      const v=Math.max(0,elapsed-i%8*.09);
      // A few eddies carry the swarm from the selected bed to the lake.
      const drift=T.MathUtils.smoothstep(v,0,3.3+i%5*.53)*(i%3?1:.19);
      points.setXYZ(i,origin.x*(1-.39*drift)+r*cos(a),.55+v*(.18+.088*(i%7))+.22*sin(a),
        origin.z-(origin.z+2.65)*drift+1.42*r*sin(a));
    }
    points.needsUpdate=true;
  });
  return {
    wish(){age=0;},
    awaken(prop){
      origin.copy(prop?.position??room.props.find(p=>p.name==='flowerbed').position);
      room.fireflyBoost=1;
    }
  };
}

export function buildCourtyard(room,THREE){
  room.outdoor=true;
  room.actorHome=[0,0,4.6];
  room.walkBounds={minX:-11.2,maxX:11.2,minZ:-3.6,maxZ:13.4};
  room.lanternOn=worldState.lanternOn;
  room.world.fog=new THREE.FogExp2(0x161c3d,.0085);
  room.cameraPresets={
    wide:{eye:[0,3.05,11.2],aim:[0,2.55,-6.0]},
    close:{eye:[.22,2.35,8.2],aim:[0,2.28,-1.2]},
    window:{eye:[2.8,4.5,-7.2],aim:[-.4,3.8,16.5]}
  };
  room.moon=room.light(0x8db8ff,-6,14,-22,6.5,45);
  room.keyLight.color.setHex(0xa0bcff);
  room.keyLight.position.set(-4,8,-5);
  room.hemi.intensity=1.35;
  sky(room,THREE);
  shoreline(room,THREE);
  lake(room,THREE);
  terrace(room,THREE);
  grounds(room,THREE);
  cloisters(room,THREE);
  sakura(room,THREE);
  gardenAir(room,THREE);
  lantern(room,-4.12,0,-1.56,1.13);
  lantern(room,4.25,0,-.8,1.08);
  telescope(room,THREE);
  room.seat([-.22,2.80,2.25],[-.22,2.55,2.35],[-1.45,3.08,1.45],-1);
  room.withForeground(()=>foreground(room,THREE));
  room.addActionAnchor('gaze_up',{pos:[2.15,2.88,.35],floorPos:[2.25,0,.2],leanDir:1,scale:.90});
  gardenSeats(room);
  sakuraSwing(room,THREE);
  room.addActionAnchor('fly',{pos:[.4,3.6,-4.6],floorPos:[.4,2.25,-4.6],scale:1,aerial:true});
  const chime=clockTower(room,THREE),garden=lakeAndFireflies(room,THREE);
  room.outdoorActivate=(kind,prop)=>{
    switch(kind){
      case 'lake_wish':
        garden.wish();
        return {emotion:'surprise',sfx:'water_skip',voiceKey:'prop_telescope',
          text:'一下、两下、三下！等最后一圈水纹散开前，快许个愿吧。'};
      case 'clock_tower':
        return {emotion:'thinking',burst:'petals',sfx:'bell_tower',voiceKey:'prop_clock',
          text:'咚——现在是 '+chime()+'。听，钟声还在湖对岸回响呢。'};
      case 'flowerbed':
        garden.awaken(prop);
        return {emotion:'happy',sfx:'firefly_chime',voiceKey:'prop_wind_chime',
          text:'轻一点……看，花丛里的小灯笼全飞起来了！'};
      case 'sakura_swing':
        room.swingBoost=1;
        room.sway=2.4;
        return {emotion:'happy',burst:'petals',sfx:'swing_creak',voiceKey:'prop_sakura_tree',
          text:'再推高一点点！我快碰到那枝樱花啦。'};
      case 'moon_bench':
        room.sway=2;
        return {emotion:'shy',sfx:'wind_chime',voiceKey:'prop_wind_chime',
          text:'长椅上还空着半边，来坐呀。湖上的风刚好吹到这里。'};
      case 'stone_lantern':
        room.lanternOn=worldState.toggleLantern();
        return {emotion:room.lanternOn?'happy':'thinking',sfx:'lantern',voiceKey:'prop_stone_lantern',
          text:room.lanternOn?'灯亮啦！这下看得清星图上的小字了。':'把灯熄一会儿……看，湖里也藏着星星。'};
      case 'sakura_tree':
        room.sway=3;
        return {emotion:'surprise',burst:'petals',sfx:'sakura_window',voiceKey:'prop_sakura_tree',
          text:'呀，下起樱花雨了！你头发上也落了一片。'};
      case 'telescope':
        room.meteorBoost=1;
        return {emotion:'smug',burst:'steam',sfx:'star_wish',voiceKey:'prop_telescope',
          text:'快看，流星！我已经许好愿了，你呢？'};
      case 'wind_chime':case 'garden_tea':case 'tea_book':
        room.chimeSway=2.4;
        room.steam=2;
        return {emotion:'happy',sfx:'wind_chime',voiceKey:'prop_wind_chime',
          text:'听，风铃响了。趁茶还热，来陪我坐一会儿吧。'};
    }
  };
}
