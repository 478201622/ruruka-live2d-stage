// Color, particle size, drift and density are local to the selected scene.
const styles={
  library:{colors:['#ffe0a0','#dfb4ff','#ffc8de'],count:70,speed:13,petals:21,stars:12},
  cabin:{colors:['#ffe982','#fff8bd','#ffbf51'],count:82,speed:21,fire:1,stars:17},
  atelier:{colors:['#e2efff','#9ebeff','#bbe2ee'],count:90,speed:9,stars:8},
  courtyard:{colors:['#ffd1e8','#ffe7a3','#9dc6ff'],count:76,speed:12,petals:18,stars:22},
  study:{colors:['#fff1bc','#ffdaa4'],count:65,speed:8,stars:3},
  salon:{colors:['#ffdeb0','#fff1cc'],count:73,speed:14,stars:21},
  teahouse:{colors:['#ffc27e','#ffda97','#ffecc0'],count:56,speed:10,fire:1,stars:6}
};
function glow(color){
  const tile=document.createElement('canvas');
  tile.width=tile.height=64;
  const c=tile.getContext('2d'),g=c.createRadialGradient(32,32,0,32,32,32);
  for(const [at,alpha] of [[0,'ff'],[.12,'ff'],[.22,'80'],[.46,'38'],[1,'00']]) g.addColorStop(at,color+alpha);
  c.fillStyle=g;c.fillRect(0,0,64,64);
  return tile;
}

export class Scenery{
  constructor(layer,canvas,transparent){
    this.layer=layer;
    this.canvas=canvas;
    this.transparent=transparent;
    this.ctx=canvas.getContext('2d');
    this.dots=[];
    this.extras=[];
    new ResizeObserver(()=>{
      canvas.width=canvas.clientWidth;
      canvas.height=canvas.clientHeight;
    }).observe(canvas);
  }
  async show(role,scene,mode3d=false){
    if(this.scene===scene && this.mode3d===mode3d) return;
    this.scene=scene;
    this.extras.length=0;
    this.mode3d=mode3d;
    if(this.transparent){ this.layer.dataset.scene=scene;return; }
    const spec=styles[scene],rand=Math.random;
    const count=mode3d?Math.ceil(spec.count*.55):spec.count;
    const petals=Math.round((spec.petals||0)*(mode3d ? .42 : 1));
    this.tiles=spec.colors.map(glow);
    this.dots=Array.from({length:count},(_,i)=>({
      x:rand(),y:rand(),phase:rand()*6.28,size:.48+rand()*.85,
      color:i%spec.colors.length,star:i<spec.stars*(mode3d ? .45 : 1),petal:i>=count-petals
    }));
    this.spec=spec;
    if(mode3d || this.layer.lastElementChild?.dataset.scene===scene) return;
    const img=new Image();
    img.alt='';
    const imageScene=scene==='courtyard'?'library':scene;
    img.src='./assets/backgrounds/'+(role==='claude'?'claude_bg_':'ruruka_')+imageScene+'.png';
    img.dataset.scene=scene;
    await img.decode();
    if(scene!==this.scene || this.mode3d || this.layer.lastElementChild?.dataset.scene===scene) return;
    const old=this.layer.lastElementChild;
    this.layer.append(img);
    img.getBoundingClientRect();
    img.classList.add('show');
    if(old) setTimeout(()=>old.remove(),800);
    this.layer.dataset.scene=scene;
  }
  burst(kind,x=.5,y=.26){
    if(this.transparent || !this.spec) return;
    const petals=kind==='petals',rand=Math.random;
    for(let i=0;i<(petals?44:22);i++){
      this.extras.push({petals,x:x+(rand()-.5)*(petals ? .33:.05),y:y-(petals?rand()*.27:.02),
        age:0,life:petals?4+rand()*2:1+rand(),speed:petals?80+rand()*97:-46-rand()*72,
        phase:rand()*6.28,size:.6+rand()*.83});
    }
    if(this.extras.length>120) this.extras.splice(0,this.extras.length-120);
  }
  draw(t,dt){
    if(!this.spec) return;
    const c=this.ctx,{width:w,height:h}=this.canvas;
    if(!w||!h) return;
    c.clearRect(0,0,w,h);
    const spec=this.spec;
    for(const p of this.dots){
      const a=t+p.phase;
      p.y=(p.y+1+dt*(p.petal?35:-spec.speed)*p.size/(h+52))%1;
      const x=p.x*w+Math.sin(a*.93+p.phase)*(p.petal?42:16);
      const y=p.y*(h+52)-26+Math.cos(a*1.3)*6;
      c.globalAlpha=.58+.36*Math.sin(t*1.9+p.phase*5);
      if(p.petal){
        c.save();
        c.translate(x,y);c.rotate(a*.94);
        c.scale(p.size,p.size*(.66+.34*Math.cos(1.7*a)));
        c.fillStyle=p.color===1?'#ffcbeb':'#f896b9';
        c.beginPath();c.moveTo(-8,0);c.quadraticCurveTo(-3,-6,7,-3);
        c.lineTo(5,0);c.lineTo(8,1);c.quadraticCurveTo(2,6,-8,0);c.fill();
        c.restore();
      }else{
        const r=p.size*(spec.fire?15:8);
        c.drawImage(this.tiles[p.color],x-r,y-r,2*r,2*r);
        if(p.star){
          c.fillStyle=spec.colors[p.color];
          c.beginPath();c.moveTo(x,y-r);c.lineTo(x+1,y-1);c.lineTo(x+r*.62,y);
          c.lineTo(x+1,y+1);c.lineTo(x,y+r);c.lineTo(x-1,y+1);
          c.lineTo(x-r*.62,y);c.lineTo(x-1,y-1);c.fill();
        }
      }
    }
    for(let i=this.extras.length-1;i>=0;i--){
      const p=this.extras[i],a=p.age+=dt;
      if(a>=p.life){ this.extras.splice(i,1);continue; }
      c.save();
      c.globalAlpha=Math.min(1,a*8,(p.life-a)*2);
      c.translate(p.x*w+Math.sin(3*a+p.phase)*(p.petals?52:17),p.y*h+p.speed*a);
      c.rotate(a*2.5+p.phase);
      c.scale(p.size,p.size);
      if(p.petals){
        c.scale(1,.66+.34*Math.cos(a*4+p.phase));
        c.fillStyle=i%2?'#ffc5da':'#ff94c0';
        c.beginPath();c.moveTo(-9,0);c.quadraticCurveTo(-3,-8,8,-3);
        c.lineTo(5,0);c.lineTo(8,2);c.quadraticCurveTo(2,7,-9,0);c.fill();
      }else{
        this.spark??=glow('#ffce89');
        const r=12+9*a;
        c.drawImage(this.spark,-r,-r,2*r,2*r);
        c.fillStyle='#fff3bf';c.fillRect(-.65,-6,1.3,12);c.fillRect(-4,-.65,8,1.3);
      }
      c.restore();
    }
    c.globalAlpha=1;
  }
}
