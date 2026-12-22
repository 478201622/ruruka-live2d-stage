// Local-space geometry for the three leaf-hatted belly drummers.
import {add} from '../sim.js'
import {geometry} from './players.js'
import {at,scale,frame} from './choreo.js'
import {drummer,coats,milk,ivory,umber} from './procession-tanuki-costume.js'
import {ink,gold,pearl,round,panel} from './procession-cats-paper.js'
import {tanukiPose} from './procession-tanuki-motion.js'
import {space,tau,star} from './stagecraft.js'
export {tanukiPose}

const {sin,cos,max}=Math
const blush=[2.017,.357,.225],tongue=[1.758,.101,.121],glaze=[1.141,.415,.117]
const tastes=[[2.45,.649,.896],[.671,1.858,.501],[2.43,2.181,1.882]]
const sides=[-1,1],paleBlue=[.358,2.37,2.79]

function ear(g,p,k,c,s){
  const f=panel(p.head,.193*s,0,.135+.011*p.amp*sin(s+p.idle*1.73),.226*s)
  const row=(d,r)=>[at(f,0,d,0),scale(f.x,.085*r),scale(f.z,-.094*r)]
  const rows=k>1?[row(-.055,.47),row(-.019,1),row(.025,.98),row(.052,.701)]:[row(-.04,.78),row(.037,1)]
  g.shell(rows,c.mask,[4,6,10,14][k])
  if(k){
    const d=k>1?.053:.039
    round(g,f,0,d,0,.058,.069,c.fur,k>1?12:6)
    if(k>1){
      round(g,f,0,d+.001,-.005,.042,.058,blush,10)
      round(g,f,0,d+.002,-.013,.032,.044,c.shade,8)
    }
  }
}

// Each ear clip has its own silhouette. The wind chime, river carp and
// five-petal plum distinguish the three players even from the same side.
function earClip(g,p,k,c){
  const s=p.variant===1?-1:1
  const f=panel(p.head,.157*s,.118,.147,s*.566),pt=(x,d,z)=>at(f,s*x,d,z)
  const v=.019*p.amp*sin(p.idle*1.9)
  if(p.variant===0){
    for(const q of sides){
      const end=pt(.058*q,0,.018)
      g.tri(pt(.052*q,0,-.028),end,f.p,c.cloth)
      if(k>1){
        g.paint(pt(.052*q,0,-.028),end,.004,gold)
        g.paint(f.p,pt(.045*q,.001,.005),.0025,pearl)
      }
    }
    g.gem(f.p,.022,gold)
    if(k>1){
      const charm=pt(.053,.018,-.054)
      g.paint(f.p,charm,.004,c.cloth)
      const b={...f,p:charm}
      g.ellipsoid(charm,scale(f.x,.028),scale(f.y,.025),scale(f.z,.027),gold,6,3)
      round(g,b,0,.027,-.003,.007,.007,umber,6)
      g.paint(at(b,0,.026,-.004),at(b,0,.021,-.024),.0026,ink)
      g.paint(charm,pt(.06+v,.027,-.111),.009,c.cloth)
    }
  }else if(p.variant===1){
    const tail=pt(.041,.004,.004)
    g.tri(tail,pt(.099,0,.057+v),pt(.086,0,-.038+v),c.cloth)
    round(g,f,0,.007,0,.06,.036,c.cloth,k>1?12:7)
    round(g,f,.021,.009,.004,.014,.014,pearl,6)
    if(k>1){
      round(g,f,.023,.011,.004,.007,.007,ink,6)
      for(const u of [-1,0,1]){
        g.paint(pt(0,.012,.011*u),pt(.014,.012,.023*u+.012),.0026,gold)
        g.paint(tail,pt(.092,.001,.042*u+v),.0026,gold)
      }
      const gem=pt(.071+v,.02,-.09)
      g.paint(tail,gem,.003,gold)
      g.gem(gem,.018,paleBlue)
    }
  }else{
    for(let i=0;i<5;i++){
      const t=tau*i/5+.267
      round(g,f,.039*cos(t),0,.039*sin(t),.023,.023,tongue,k>1?7:4)
      if(k>1)g.paint(f.p,pt(.036*cos(t),.002,.036*sin(t)),.0031,blush)
    }
    g.gem(f.p,.019,gold)
    if(k>1)for(const i of [0,1]){
      const charm=pt(.051+.028*i+v,.017,-.108+.046*i)
      g.paint(pt(.025,0,-.017),charm,.0026,gold)
      g.gem(charm,.013,i?milk:tongue)
    }
  }
}

function mask(g,p,k,c,s){
  const f=panel(p.head,.119*s,.184,.013,s*.409)
  const close=max(p.grin,p.blink),h=max(0,1-close*1.63)
  const n=[6,9,12,18][k]
  // Dark teardrop eye patches wrap onto the cheek and taper toward the nose.
  const row=(w,y,r)=>[at(f,w*s,y,0),scale(f.x,.114*r),scale(f.z,-.089*r)]
  if(k>1){
    g.shell([row(.016,-.044,.826),row(.012,-.012,1),row(-.008,.012,.874)],c.mask,n)
    const outer=panel(p.head,.202*s,.114,.002,.861*s)
    g.tri(at(outer,-.01*s,.016,.047),at(outer,-.063*s,.023,-.044),at(outer,.086*s,.006,-.083),c.mask)
  }else round(g,f,0,.009,0,.116,.089,c.mask,n)
  const d=.017
  if(h>.043){
    round(g,f,-.015*s,d,0,.052,.061*h,ink,n)
    if(k){
      round(g,f,-.015*s,d+.003,-.008*h,.04,.045*h,gold,n)
      round(g,f,-.015*s,d+.005,.004*h,.036,.044*h,ink,n)
      round(g,f,-.015*s+.016,d+.007,-.025*h,.007,.007*h,ivory,7)
    }
    round(g,f,-.015*s-.016,d+.009,.021*h,.014,.016*h,pearl,k>1?8:4)
  }
  if(close>.58){
    const v=at(f,-.015*s,d+.006,.012*close)
    for(const t of sides)g.paint(v,at(f,-.015*s+t*.042,d+.006,-.012*close),.007*close,pearl)
  }
  if(!k)return
  const brow=panel(p.head,.09*s,.147,.119,s*.364)
  round(g,brow,0,.004,0,.038,.016,ivory,k>1?10:6)
  const cheek=panel(p.head,.174*s,.159,-.054,.637*s)
  round(g,cheek,0,.009,0,.041,.019,blush,n)
  if(k>1)for(const i of sides){
    g.paint(at(cheek,i*.009,.013,-.006),at(cheek,i*.009-.004,.013,.006),.0025,ivory)
  }
}

function face(g,p,k,c){
  const f=p.head,pt=(...v)=>at(f,...v)
  const row=(z,w,d)=>[pt(0,0,z),scale(f.x,w),scale(f.y,d)]
  const all=[row(-.186,.066,.062),row(-.143,.193,.15),row(-.068,.255,.197),row(.017,.267,.204),
    row(.09,.241,.181),row(.157,.176,.126),row(.195,.076,.064)]
  const rows=k>1?all:[all[0],all[2],all[3],all[4],all[6]]
  g.shell(rows,(j,i,n)=>{
    const t=tau*(i+.5)/n
    if(j<(k>1?2:1)&&sin(t)>-.42)return milk
    if(sin(t)<-.569&&j<(k>1?4:3))return c.shade
    return c.fur
  },[7,10,16,24][k])
  for(const s of sides){
    ear(g,p,k,c,s)
    mask(g,p,k,c,s)
    if(k>1)for(let i=0;i<3;i++){
      const z=-.092+.036*i
      g.tri(pt(.212*s,.083,z+.042),pt(.198*s,.073,z-.038),
        pt((.279-.009*i*i)*s,.076,z-.029),i===0?milk:c.fur)
    }
  }
  if(k){
    g.ellipsoid(pt(0,.179,-.059),scale(f.x,.135),scale(f.y,.071),scale(f.z,.076),ivory,
      [0,6,9,14][k],[0,3,4,6][k])
    const mouth={...f,p:p.mouth}
    if(p.open>.05){
      round(g,mouth,0,.008,0,.036,.037*p.open,umber,k>1?12:6)
      round(g,mouth,0,.011,-.013*p.open,.024,.017*p.open,tongue,k>1?10:6)
    }
    if(k>1){
      if(k===3)g.paint(pt(0,.254,-.084),pt(0,.254,-.053),.003,umber)
      for(const s of sides){
        const a=pt(.029*s,.253,-.099),b=pt(.068*s,.237,-.083)
        g.paint(pt(0,.257,-.084),a,.0039,umber)
        g.paint(a,b,.0038,umber)
        for(const i of [0,1,2])round(g,f,(.068+.018*i)*s,.243-.009*i,-.049-.015*(i%2),.004,.004,c.shade,6)
      }
    }
  }
  if(k)earClip(g,p,k,c)
  const snout=pt(0,k?.244:.206,-.027)
  if(k>1){
    g.ellipsoid(snout,scale(f.x,.052),scale(f.y,.038),scale(f.z,.035),ink,k===3?12:8,4)
    round(g,f,-.015,.282,-.014,.014,.008,pearl,8)
    for(const s of sides)round(g,f,.021*s,.279,-.035,.008,.005,c.shade,6)
  }else g.gem(snout,.046,ink)
}

function leafHat(g,p,k,c){
  const f=p.leaf
  // Two quilted halves share their centre vein. The curled front becomes
  // a serving lip as the entire leaf lifts off the head and turns around.
  const n=[4,5,9,14][k]
  let last
  for(let j=0;j<=n;j++){
    const t=j/n,v=sin(Math.PI*t),d=-.204+.433*t
    const w=.229*v**.658*(1.16-.35*t),z=.035*v+.052*t*t
    const point=s=>at(f,w*s,d,z-.064*v*(1-p.up)-.019*v*s*sin(t*tau))
    const row=[point(-1),at(f,0,d,z-.053*p.up*v),point(1)]
    if(j){
      for(const i of [0,1]){
        const tint=scale(c.leaf,(i?1.037:.714)+(j%2)*.109)
        g.quad(last[i],last[i+1],row[i+1],row[i],tint)
        if(k>1){
          const index=2*i
          g.paint(last[index],row[index],.0035,c.bright)
          if(j%2)g.paint(last[1],row[index],.0022,c.bright)
        }
      }
      if(k)g.paint(last[1],row[1],.005,c.bright)
    }
    last=row
  }
  const root=at(f,0,-.195,0),stem=at(f,.045,-.257,.078)
  if(k>1){
    g.rod(root,stem,.013,c.leaf,.009,6)
    g.gem(stem,.017,c.bright)
  }else g.paint(root,stem,.011,c.leaf)
  if(k){
    const bow=panel(f,.071,.177,.021,.237)
    for(const s of sides)g.tri(at(bow,.049*s,0,.022),at(bow,.049*s,0,-.022),bow.p,c.cloth)
    g.gem(bow.p,.019,gold)
    if(k>1){
      const charm=at(bow,.026*sin(p.idle*2),.01,-.068)
      g.paint(bow.p,charm,.003,gold)
      g.gem(charm,.016,c.cloth)
    }
  }
}

function dumpling(g,q,k){
  const f=frame(q.p,q.spin,0,-q.spin*.25),r=.098*q.size
  const t=tastes[q.taste]
  if(!k){
    const row=(z,w)=>[at(f,0,0,z*r),scale(f.x,w*r),scale(f.y,w*r)]
    g.shell([row(-.838,.59),row(0,1),row(.838,.59)],t,4)
    return
  }
  g.ellipsoid(q.p,scale(f.x,r),scale(f.y,r),scale(f.z,.973*r),t,[0,5,8,12][k],[0,3,4,6][k])
  if(k<2)return
  const pt=(x,y,z)=>at(f,r*x,r*y,r*z)
  for(const s of sides){
    const eye=panel(f,.36*s*r,.936*r,.042*r,.342*s)
    if(q.u>.24){
      for(const i of sides)g.paint(at(eye,r*.112*i,.012*r,-.02*r),at(eye,0,.014*r,.053*r),.034*r,umber)
    }else round(g,eye,0,.014*r,0,.071*r,.113*r,ink,8)
    round(g,eye,.188*s*r,.018*r,-.17*r,.106*r,.058*r,blush,6)
    g.paint(pt(0,1,-.173),pt(.144*s,1,-.087),.028*r,umber)
  }
  if(k===3){
    for(let i=0;i<5;i++){
      const t=tau*i/5+.315
      g.gem(pt(.337*cos(t),.89,.367+.312*sin(t)),.06*r,i%2?glaze:pearl)
    }
  }
}

export function drawTanuki(gfx,a){
  const k=Math.min(a.tier??3,gfx.view.mirror?0:a.far?1:a.light?2:3)
  const p=tanukiPose(a,gfx.city?.height?(x,y)=>gfx.city.height(x,y):null)
  const g=geometry(gfx,a,k<3),c=coats[p.variant]
  drummer(g,p,k,c)
  face(g,p,k,c)
  leafHat(g,p,k,c)
  for(const q of p.sweets)dumpling(g,q,k)
  gfx.flush(0)
  if(gfx.view.mirror)return
  const world=space(a),shade=[.002,.002,.01]
  gfx.disk(world(0,0,.008),world.dir(.33),world.dir(0,.352),shade,.52-1.73*p.jump)
  if(k>1)for(const f of p.feet){
    if(f.lift<.14)gfx.disk(world(f.paw[0],f.paw[1],f.ground+.009),world.dir(.135),world.dir(0,.166),
      shade,.43-2.37*f.lift)
  }
  gfx.flush(1)
  if(k>1){
    for(const h of p.hands){
      if(h.press>.35){
        const atHand=g.world(add(h.paw,[.051*h.side,.051,.037]))
        star(gfx,atHand,.048*h.press,gold,p.amp*.811,.3*h.side)
        gfx.glow(atHand,.128,c.bright,.335*p.amp*h.press)
      }
    }
    if(p.prop){
      const crest=at(p.leaf,.135,.062,.065)
      star(gfx,g.world(crest),.061*p.up,pearl,.63*p.amp,-p.idle)
      gfx.glow(g.world(p.prop.p),.412,gold,.27*p.up)
    }
  }
  gfx.flush(2)
}
