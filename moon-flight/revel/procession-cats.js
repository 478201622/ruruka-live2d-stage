// An alley-scale procession. Even a reflection keeps the ears, moving tail,
// four feet, distinctive coat and the outline of the paper lantern.
import {add,blend,sub,unit} from '../sim.js'
import {geometry} from './players.js'
import {space,star,tau} from './stagecraft.js'
import {X,Y,Z,at,cross,scale} from './choreo.js'
import {kittenPose} from './procession-cats-motion.js'
import {lantern,oban,round,panel,pawPrint,ink,gold,pearl,lightTints} from './procession-cats-paper.js'
export {kittenPose}

const {sin,cos,min,max,abs}=Math
const cream=[1.485,1.236,1.024],milk=[1.77,1.51,1.3],apricot=[1.743,.482,.086]
const orange=[1.055,.189,.039],soot=[.086,.053,.076],night=[.056,.081,.176],indigo=[.128,.181,.352]
const pink=[1.852,.293,.379],rose=[1.295,.103,.146],coral=[1.697,.073,.072],teal=[.048,.914,.684]
const coats=[
  {fur:cream,patch:apricot,ribbon:coral,iris:teal},
  {fur:apricot,patch:cream,ribbon:teal,iris:[.311,1.032,.491]},
  {fur:night,patch:indigo,ribbon:[.985,.086,.368],iris:gold}
]
const sides=[-1,1]

function ear(g,p,k,c,s){
  const f=p.head,pt=(x,y,z)=>at(f,x*s,y,z)
  const flick=.023*p.amp*sin(p.idle*1.37+2*s)
  const tip=pt(.188+flick,.006+flick,.24-abs(flick))
  const a=pt(.043,.079,.11),b=pt(.216,.06,.042),d=pt(.18,-.088,.046)
  const shade=p.variant===0&&s<0?soot:c.fur
  g.tri(a,b,tip,shade)
  g.tri(b,d,tip,scale(shade,.78))
  g.tri(d,a,tip,scale(shade,.64))
  g.tri(d,b,a,shade)
  const mid=blend(a,b,.5)
  const u=blend(mid,a,.66),v=blend(mid,b,.7),w=blend(mid,tip,.767)
  for(const t of [u,v,w])for(let i=0;i<3;i++)t[i]+=.003*f.y[i]
  g.tri(u,v,w,pink)
  if(k>1){
    g.tri(u,w,blend(u,v,.437),rose)
    for(const t of [0,.5,1]){
      const q=blend(u,v,t)
      g.tri(add(q,f.y,.017),add(q,f.x,.022*s),add(q,f.z,.041-.012*t),milk)
    }
    g.paint(b,tip,.006,shade)
    g.paint(a,tip,.006,shade)
  }
}

function eye(g,p,k,c,s){
  const f=panel(p.head,.091*s,.161,-.004,s*.349)
  const close=max(p.blink,p.smile),open=1-close
  if(open>.074){
    const n=[5,8,12,16][k]
    round(g,f,0,.003,0,.049,.055*open,ink,n)
    if(k>1){
      // A sliver of colour catches the light below the pupil.
      round(g,f,0,.005,-.006*open,.039,.044*open,c.iris,n)
      round(g,f,0,.007,.003*open,.033,.042*open,ink,n)
      round(g,f,.018,.009,-.029*open,.0055,.0055*open,pearl,6)
      round(g,f,-.008,.009,-.042*open,.006,.0025*open,milk,6)
    }
    if(k)round(g,f,-.014,.01,.019*open,.012,.014*open,pearl,k>1?8:5)
    if(k===3){
      // Taper both corners into the curved cheek so the eyelid also has
      // depth in profile. Keep the highlight separate from the dark rim.
      const row=(y,w,h)=>[at(f,0,y,0),scale(f.x,w),scale(f.z,-h*open)]
      g.shell([row(-.017,.025,.036),row(.002,.049,.055)],ink,14,false)
      round(g,f,-.031,.011,.003*open,.0042,.0042*open,pearl,6)
    }
  }
  if(close>.2){
    const pt=(x,z)=>at(f,x,.012,z*close)
    for(const i of sides)g.paint(pt(.041*i,-.008),pt(0,.009),.009*close,ink)
  }
  if(!k)return
  const cheek=panel(p.head,.151*s,.125,-.052,s*.655)
  round(g,cheek,0,.005,0,.032,.013,pink,k>1?10:6)
  for(const i of k>1?[-1,0,1]:[-1,1]){
    g.paint(at(cheek,.027*s,.006,i*.013),at(p.head,(.285-.009*i*i)*s,.111,-.045+.033*i),
      k>1?.0021:.003,p.variant===2?milk:soot)
  }
  if(k>1){
    for(const i of sides)g.paint(at(cheek,.009*i,.007,-.005),at(cheek,.009*i-.004,.008,.005),.0024,cream)
    const brow=panel(p.head,.09*s,.132,.074,.43*s)
    round(g,brow,0,.003,0,.021,.009,p.variant===2?gold:cream,8)
  }
}

function face(g,p,k,c){
  const f=p.head,pt=(...v)=>at(f,...v)
  const row=(z,w,d)=>[pt(0,0,z),scale(f.x,w),scale(f.y,d)]
  const profile=[row(-.166,.053,.061),row(-.127,.155,.127),row(-.069,.214,.163),row(-.008,.224,.177),
    row(.077,.201,.15),row(.126,.157,.113),row(.162,.075,.067)]
  const rows=k>1?profile:[profile[0],profile[2],profile[3],profile[4],profile[6]]
  g.shell(rows,(j,i,n)=>{
    const t=(i+.5)*tau/n,x=cos(t),y=sin(t),hi=k>1?j-1:j
    if(hi<1||y>0&&abs(x)<.726-.176*hi)return cream
    if(p.variant===0)return x<-.11||y<0&&hi>2?soot:apricot
    if(p.variant===1)return hi>1&&abs(x)>.72&&i%3===1?orange:apricot
    return y<-.4&&hi===4?indigo:night
  },[8,12,16,24][k])
  for(const s of sides){
    ear(g,p,k,c,s)
    eye(g,p,k,c,s)
    if(k>1){
      g.ellipsoid(pt(.037*s,.151,-.066),scale(f.x,.052),scale(f.y,.044),scale(f.z,.037),milk,8,k===3?5:3)
    }
    if(k){
      const corner=pt(.027*s,.198,-.075)
      g.paint(pt(0,.198,-.062),corner,.0037,ink)
      g.paint(corner,pt(.046*s,.195,-.063),.0032,ink)
    }
  }
  const nose=pt(0,.2,-.048)
  g.tri(pt(-.023,.194,-.041),nose,pt(0,.201,-.063),rose)
  g.tri(pt(.023,.194,-.041),nose,pt(0,.201,-.063),pink)
  g.tri(pt(-.023,.194,-.041),nose,pt(.023,.194,-.041),pink)
  if(k<2)return
  if(p.variant===1)for(const i of [-1,0,1]){
    const x=.058*i
    const l=pt(x-.021,.119-.003*i*i,.126),r=pt(x+.021,.119-.003*i*i,.126)
    const u=pt(x-.012,.154-.003*i*i,.077),v=pt(x+.012,.154-.003*i*i,.077)
    g.quad(l,r,v,u,orange)
    g.tri(u,v,pt(x,.164-.003*i*i,.047+.019*i*i),orange)
  }
  // A silk plum blossom pinned by the ear.
  const pin=panel(f,.167,.113,.095,.61)
  for(let j=0;j<5;j++){
    const t=j*tau/5+.29
    round(g,pin,.028*cos(t),0,.028*sin(t),.02,.02,c.ribbon,8)
    g.paint(pin.p,at(pin,.029*cos(t),.002,.029*sin(t)),.00166,pearl)
  }
  g.gem(at(pin,0,.005,0),.017,gold)
  const end=at(pin,.071,.007,-.047+.012*sin(p.idle*2))
  g.paint(at(pin,.03,0,0),end,.003,gold)
  g.gem(end,.015,c.ribbon)
}

function tail(g,p,k){
  const points=p.tail,rows=[]
  for(const i of k>1?[0,1,2,3,4,5,6,7,8,9,10,11]:[0,2,4,6,9,11]){
    const dir=unit(sub(points[min(11,i+1)],points[max(i-1,0)]))
    const r=i===11?.018:.039+.012*sin(i*.29)
    const right=unit(cross(dir,abs(dir[0])>.874?Y:X))
    rows.push([points[i],scale(right,r),scale(cross(dir,right),r)])
  }
  g.shell(rows,(j,i)=>{
    if(j>=rows.length-2)return cream
    if(p.variant===0)return j%4===1?apricot:soot
    if(p.variant===1)return j%2===0?orange:apricot
    return i===2?indigo:night
  },[4,6,8,10][k])
}

function paws(g,p,k,c){
  for(const {hip,knee,paw,front,side,show} of p.feet){
    const fur=p.variant===0&&side<0?soot:c.fur
    const n=[4,5,6,8][k]
    if(k){
      g.rod(hip,knee,.068,fur,.052,n,false)
      g.rod(knee,paw,.053,cream,.039,n,false)
      if(k>1){
        g.ellipsoid(knee,scale(X,.055),scale(Y,.062),scale(Z,.062),fur,n,3)
        if(!front)g.ellipsoid(hip,scale(X,.093),scale(Y,.098),scale(Z,.097),fur,n,4)
      }
    }else g.rod(hip,paw,.064,fur,.044,n,false)
    const h=.044+.024*show
    g.ellipsoid(paw,scale(X,.061),scale(Y,.072-.017*show),scale(Z,h),milk,n,3+(k===3))
    if(k>1){
      if(show>.6)pawPrint(g,{p:paw,x:X,y:Y,z:Z},.057,.053,pink,k===3?8:5)
      else if(k===3)for(const i of [-1,0,1]){
        const tip=add(paw,[i*.029,.053-.006*i*i,-.008])
        g.ellipsoid(tip,scale(X,.021),scale(Y,.026),scale(Z,.026),milk,5,3)
      }
    }
  }
}

function body(g,p,k,c){
  const f=p.torso,pt=(...v)=>at(f,...v)
  const row=(d,w,h)=>[pt(0,d,0),scale(f.x,w),scale(f.z,-h)]
  const rows=[row(-.232,.052,.048),row(-.196,.128,.104),row(-.117,.154,.137),
    row(.044,.139,.128),row(.149,.152,.137),row(.211,.107,.108),row(.252,.058,.074)]
  g.shell(k<2?[rows[0],rows[2],rows[4],rows[6]]:rows,(j,i,n)=>{
    const a=(i+.5)*tau/n
    if(sin(a)>.617||j===5)return cream
    if(p.variant===0)return j<2&&cos(a)<0?soot:j%3===2?cream:apricot
    return p.variant===1&&j===2||p.variant===2&&sin(a)>.14?c.patch:c.fur
  },[5,8,12,16][k])
  if(!k)return
  const band=z=>[pt(0,.152,z),scale(f.x,.164),scale(f.y,.127)]
  g.shell([band(-.034),band(.027)],c.ribbon,k>1?14:8,false)
  const bell=pt(0,.299,-.032)
  if(k>1){
    const trim=z=>[pt(0,.152,z),scale(f.x,.166),scale(f.y,.129)]
    for(const z of [-.032,.021])g.shell([trim(z),trim(z+.006)],gold,14,false)
    const cord=d=>[pt(0,-.095+d,0),scale(f.x,.164),scale(f.z,-.149)]
    g.shell([cord(-.023),cord(.023)],c.ribbon,12,false)
    for(const s of sides){
      const knot=pt(s*.067,-.099,.158)
      g.ellipsoid(knot,scale(f.x,.052),scale(f.y,.026),scale(f.z,.034),c.ribbon,k===3?8:6,3)
      g.paint(knot,pt(s*.134,-.158,.091),.012,c.ribbon)
    }
    g.gem(add(p.saddle,f.z,.034),.033,gold)
    if(k===3){
      // Woven saddle trim and alternating enamel studs on the silk collar.
      for(const s of sides){
        g.shell([cord(.022*s),cord(.026*s)],gold,12,false)
        for(let i=1;i<6;i++){
          const t=.339*i
          const stud=panel(f,.166*s*sin(t),.152+.129*cos(t),-.003,t*s)
          round(g,stud,0,0,0,.013,.012,gold,4)
          round(g,stud,0,.001,0,.006,.006,i%2?pearl:c.ribbon,4)
        }
        const tab=panel(f,s*.165,-.095,.004,s*Math.PI/2)
        round(g,tab,0,0,0,.047,.047,gold,12)
        round(g,tab,0,.002,0,.041,.041,c.ribbon,12)
        pawPrint(g,tab,.005,.035,milk,6)
      }
    }
    g.ellipsoid(bell,scale(f.x,.045),scale(f.y,.042),scale(f.z,.047),gold,10,4)
    const b={...f,p:bell}
    round(g,b,0,.043,-.011,.009,.01,soot,8)
    g.paint(at(b,0,.042,-.011),at(b,0,.032,-.042),.0035,ink)
    g.paint(at(b,-.033,.029,.012),at(b,.033,.029,.012),.003,pearl)
  }else g.gem(bell,.046,gold)
}

export function drawKitten(gfx,a){
  const k=min(a.tier??3,gfx.view.mirror?0:a.far?1:a.light?2:3)
  const p=kittenPose(a,gfx.city?.height?(x,y)=>gfx.city.height(x,y):null)
  const g=geometry(gfx,a,k<3),c=coats[p.variant]
  body(g,p,k,c)
  tail(g,p,k)
  paws(g,p,k,c)
  face(g,p,k,c)
  lantern(g,p,k)
  if(p.coin)oban(g,p,k)
  gfx.flush(0)
  if(gfx.view.mirror)return
  const world=space(a),shadow=[.003,.002,.009]
  gfx.disk(world(0,0,.007),world.dir(.227),world.dir(0,.366),shadow,.46-.78*p.jump)
  if(k>1)for(const f of p.feet){
    if(f.lift<.125)gfx.disk(world(f.paw[0],f.paw[1],f.ground+.008),world.dir(.085),world.dir(0,.096),shadow,.44-3*f.lift)
  }
  gfx.flush(1)
  const light=lightTints[p.variant]
  gfx.glow(g.world(p.lamp.p),.43,light,.28+.036*sin(p.idle)+.11*p.hello)
  if(k>1){
    const h=at(p.lamp,.106,.046,.08)
    star(gfx,g.world(h),.026+.006*cos(p.idle),pearl,.67,.16*p.idle)
    if(p.coin){
      const d=.11*p.coin.size
      star(gfx,g.world(at(p.coin,d,.022,d*.53)),.47*d,pearl,p.coin.size,p.idle)
      gfx.glow(g.world(at(p.coin,0,.027,0)),.22,gold,.26*p.coin.size)
    }
  }
  gfx.flush(2)
}
