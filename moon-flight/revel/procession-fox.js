// Three tiny paper foxes. The umbrella, the sparks and the street all
// sample the same wrist pose, but the costume can be drawn on its own.
import {add,blend,sub,unit} from '../sim.js'
import {geometry} from './players.js'
import {X,Y,Z,at,scale,cross} from './choreo.js'
import {ink,gold,pearl,panel,round} from './procession-cats-paper.js'
import {space,tau} from './stagecraft.js'
import {foxPose} from './procession-fox-motion.js'
export {foxPose}

const {sin,cos,min,max}=Math
const sides=[-1,1]
const cream=[1.88,1.565,1.135],rice=[2.044,1.948,1.763],snow=[1.757,2.112,2.836]
const rose=[2.045,.311,.423],blush=[2.372,.589,.641],verm=[1.382,.027,.046]
const plum=[.411,.009,.033],cherry=[.892,.013,.068],indigo=[.071,.023,.109]
const coats=[
  {fur:[1.85,.532,.076],shade:[.726,.101,.028],tip:cream,
    coat:[1.755,.054,.037],hem:plum,obi:[.017,.462,.482],light:[2.86,1.26,.121],accent:rose},
  {fur:[1.836,1.936,2.392],shade:[.353,.519,1.102],tip:[.378,1.517,2.419],
    coat:[.063,.357,1.674],hem:[.024,.055,.332],obi:[.057,1.243,1.397],light:[.391,2.41,2.956],accent:snow},
  {fur:[.243,.108,.391],shade:[.067,.022,.154],tip:[1.437,.943,2.726],
    coat:[.843,.213,1.587],hem:indigo,obi:[2.366,.776,.059],light:[1.892,.573,2.975],accent:[1.897,.979,2.81]}
]

// A plum blossom, a snow star and a drooping wisteria cluster are repeated
// on the side comb, the free sleeve and the back of the sash.
function flower(g,f,p,c,r,k){
  const count=[5,6,4][p.variant]
  const point=(a,w,d)=>at(f,r*w*cos(a),r*d,r*w*sin(a))
  for(let i=0;i<count;i++){
    const a=tau*i/count+.354,h=p.variant===1?.25:.52
    const tip=point(a,1,.095),l=point(a+h,.61,0),v=point(a-h,.61,0)
    g.tri(f.p,l,tip,c.accent)
    g.tri(f.p,tip,v,i%2?pearl:c.light)
    if(k===3)g.paint(point(a,.09,.066),point(a,.59,.115),r*.041,c.hem)
  }
  if(k>1)g.gem(at(f,0,.006,0),r*.225,gold)
}

function ears(g,p,k,c,s){
  const f=p.head,pt=(x,d,h)=>at(f,s*x,d,h)
  const top=p.ears[s>0?1:0]
  const inside=pt(.049,.046,.125),outside=pt(.226,.021,.054)
  const rear=pt(.142,-.117,.075),ridge=pt(.172,-.051,.237)
  const front=pt(.151,.066,.151)
  g.tri(inside,top,front,c.fur)
  g.tri(front,top,outside,c.shade)
  g.tri(inside,front,outside,c.fur)
  if(k>1){
    const crease=add(blend(rear,ridge,.417),f.y,-.01)
    for(const base of [inside,outside]){
      const seam=blend(base,ridge,.61),tint=base===inside?c.shade:c.fur
      g.tri(rear,base,crease,tint)
      g.tri(crease,base,seam,tint)
      g.tri(crease,seam,ridge,base===inside?c.fur:c.tip)
    }
  }else{
    g.tri(rear,inside,ridge,c.shade)
    g.tri(rear,ridge,outside,c.fur)
  }
  g.tri(ridge,top,inside,c.shade)
  g.tri(ridge,outside,top,c.shade)
  const a=pt(.084,.068,.148),b=pt(.205,.049,.113)
  const end=add(blend(front,top,.81),f.y,.008)
  g.tri(a,b,end,plum)
  if(!k)return
  const peak=add(blend(front,top,.665),f.y,.012)
  g.tri(pt(.093,.074,.149),pt(.194,.066,.127),peak,rose)
  for(const sign of sides){
    const mid=pt(.146,.071,.132)
    g.tri(mid,pt(.144+.048*sign,.071,.135),pt(.143+.029*sign,.078,.184+.015*sign),rice)
  }
  if(k>1){
    g.paint(inside,top,.0045,c.shade)
    g.paint(top,outside,.0055,c.shade)
  }
}

function comb(g,p,k,c){
  const s=-p.hold,f=panel(p.head,.19*s,.108,.109,.56*s)
  flower(g,f,p,c,.061,k)
  if(k<2)return
  const back=panel(p.head,.167*s,-.111,.13,Math.PI-.588*s)
  // The two blossoms share a pin through the base of the ear.
  g.rod(f.p,back.p,.015,gold,.012,5,false)
  flower(g,back,p,c,.053,k)
  const n=[2,1,3][p.variant]
  for(let i=0;i<n;i++){
    const swing=.017*p.amp*sin(p.t*1.56+.789*i)
    const d=.063+.038*i
    const charm=at(f,(.059-.023*i)*s+swing,.017,-d)
    g.paint(f.p,charm,.0037,gold)
    if(p.variant===2){
      const tip=add(charm,f.z,-.038)
      for(const side of sides)g.tri(charm,add(blend(charm,tip,.4),f.x,side*.016),tip,side>0?c.accent:rice)
    }else{
      g.gem(charm,.017,gold)
      const end=add(charm,[.025*swing,.008,-.038])
      g.paint(charm,end,.006,c.coat)
      if(k===3)g.gem(end,.008,c.accent)
    }
  }
}

// The eyelash and temple marks taper toward the ear. Highlights and pupils
// close with the lid, leaving a single ink stroke during a blink or a catch.
function eye(g,p,k,c,s){
  const f=panel(p.head,.101*s,.164,.004,.386*s)
  const pt=(x,d,h)=>at(f,s*x,d,h)
  const n=[6,8,12,18][k],close=max(p.blink,p.grin)
  const h=max(0,1-close*1.146),b=.027-.032*h
  if(h>.043){
    round(g,f,0,.004,.002,.047,.058*h,ink,n)
    if(k){
      round(g,f,0,.006,-.005*h,.036,.047*h,c.light,n)
      round(g,f,0,.008,.007*h,.032,.041*h,ink,n)
      round(g,f,.018,.011,-.018*h,.007,.007*h,rice,6)
    }
    round(g,f,-.014,.013,.024*h,.014,.016*h,pearl,k>1?9:5)
    if(k>1)round(g,f,-.001,.011,-.043*h,.012,.005*h,c.accent,7)
  }
  if(close>.24){
    const middle=pt(0,.013,.009+.011*close)
    for(const t of sides)g.paint(pt(.046*t,.013,-.006+.005*t),middle,.008*close,ink)
  }
  const flick=pt(.078,.003,.053-b)
  g.tri(pt(.009,.009,.047-b),pt(.035,.008,.011-b),flick,ink)
  if(!k)return
  g.tri(pt(.036,.01,.03-b),pt(.044,.009,.008-b),pt(.071,.005,.026-b),ink)
  const brow=panel(p.head,.076*s,.148,.085,.337*s)
  round(g,brow,0,.012,0,.028,.011,p.variant===1?c.shade:cream,k>1?10:6)
  const cheek=panel(p.head,.161*s,.127,-.061,.608*s)
  round(g,cheek,0,.011,0,.041,.021,blush,k>1?12:7)
  if(k>1)for(const i of sides){
    const x=.009*i
    g.paint(at(cheek,x-.005,.015,-.007),at(cheek,x,.015,.007),.0021,rice)
  }
}

function muzzle(g,p,k,c){
  const f=p.head,pt=(...v)=>at(f,...v)
  const nose=pt(0,k?.231:.194,-.047)
  if(k){
    const row=(d,w,r)=>[pt(0,d,-.079),scale(f.x,w),scale(f.z,-r)]
    g.shell([row(.116,.122,.078),row(.189,.086,.062),row(.218,.051,.042)],rice,[0,6,10,14][k])
    const open=.11+.84*p.grin
    if(open>.15){
      round(g,f,0,.22,-.099,.027,.029*open,plum,k===3?12:7)
      round(g,f,0,.221,-.107,.021,.014*open,rose,k===3?10:6)
    }
    for(const s of sides){
      const a=pt(.023*s,.221,-.091)
      g.paint(pt(0,.224,-.081),a,.0039,ink)
      g.paint(a,pt(.045*s,.217,-.076),.0036,ink)
      if(k>1)for(const i of [0,1,2]){
        round(g,f,(.057+.011*i)*s,.216-.011*i,-.068-.009*(i%2),.0025,.003,c.shade,5)
      }
    }
  }
  if(k>1){
    const row=(z,w,d)=>[pt(0,.225,z),scale(f.x,w),scale(f.y,d)]
    g.shell([row(-.068,.009,.009),row(-.043,.038,.021),row(-.035,.027,.016)],ink,k===3?11:8)
    round(g,f,-.011,.246,-.042,.009,.004,rice,7)
    g.paint(pt(0,.232,-.063),pt(0,.224,-.082),.0031,ink)
  }else g.gem(nose,.029,ink)
}

function face(g,p,k,c){
  const f=p.head,pt=(...v)=>at(f,...v)
  const row=(z,w,d)=>[pt(0,0,z),scale(f.x,w),scale(f.y,d)]
  const rows=[row(-.181,.069,.073),row(-.153,.149,.118),row(-.087,.213,.164),
    row(-.031,.241,.181),row(.047,.228,.17),row(.101,.192,.148),row(.152,.128,.109),row(.177,.061,.057)]
  const rings=k>1?rows:[rows[0],rows[2],rows[3],rows[4],rows[6]]
  g.shell(rings,(j,i,n)=>{
    const front=sin(tau*(i+.5)/n)
    if(j<(k>1?3:2)&&front>-.045)return rice
    if(front<-.645&&j<2)return c.shade
    return c.fur
  },[8,11,16,23][k])
  for(const s of sides){
    ears(g,p,k,c,s)
    const temple=panel(f,.168*s,.127,-.04,.628*s)
    const q=(x,y,z)=>at(temple,x*s,y,z)
    // White cheek tufts below the two strokes of red shrine paint.
    for(let i=0;i<(k?3:2);i++){
      const tip=pt(s*(.269-.018*i),.059,-.021-.056*i)
      const root=pt(s*(.221-.014*i),-.043,-.051-.029*i)
      const a=pt(s*(.178-.018*i),.118,-.021-.032*i),b=pt(s*(.165-.018*i),.094,-.099-.021*i)
      g.tri(tip,a,b,i%2?cream:rice)
      g.tri(tip,b,root,i%2?c.shade:c.fur)
      if(k)g.tri(tip,root,a,c.fur)
    }
    g.tri(q(-.046,.024,-.017),q(.038,.013,.002),q(.077,.002,.056),cherry)
    if(k)g.tri(q(-.026,.024,-.047),q(.063,.009,-.024),q(.083,.003,.008),verm)
    eye(g,p,k,c,s)
    const brow=pt(.026*s,.157,.101)
    g.tri(pt(0,.18,.057),brow,pt(0,.128,.145),s>0?verm:cherry)
    if(k>1)g.tri(pt(.019*s,.17,.074),pt(.042*s,.165,.077),pt(.044*s,.15,.106),cherry)
  }
  if(k>1){
    g.gem(pt(0,.164,.092),.014,gold)
    // Nape tufts follow the elliptical back of the skull.
    for(let j=-2;j<=2;j++){
      const tuft=(v,r,z)=>pt(.241*r*sin(.41*j+v),-.182*r*cos(.41*j+v),z)
      const a=tuft(0,.952,.048),ridge=tuft(0,1.123,-.032)
      const b=tuft(.067,.888,-.123+.013*(j%2))
      for(const s of sides){
        const w=tuft(s*.216,1.001,-.031)
        g.tri(a,w,ridge,c.fur)
        g.tri(ridge,w,b,s<0?c.shade:c.fur)
      }
    }
  }
  muzzle(g,p,k,c)
  if(k)comb(g,p,k,c)
}

// Dense at the root, wide in the middle and tapering to a white flame.
// The diagonal tufts break up the transition between the two fur colours.
function brush(g,p,k,c){
  const curve=p.tail,rows=[]
  const picks=[[0,3,6,8,10],[0,2,4,6,7,9,10],[0,1,2,3,4,5,6,7,8,9,10]][min(k,2)]
  for(const i of picks){
    const dir=unit(sub(curve[min(i+1,10)],curve[max(i-1,0)]))
    const x=unit(cross(dir,X)),y=cross(dir,x)
    const w=[.059,.072,.094,.117,.132,.139,.132,.114,.089,.053,.011][i]
    rows.push([curve[i],scale(x,w*.92),scale(y,w)])
  }
  const n=[5,6,9,14][k]
  g.shell(rows,(j,i,n)=>picks[j]>=6?c.tip:(i===0||i===n-1)?c.shade:c.fur,n)
  if(k>1){
    const pt=(j,a,r=1)=>{
      const [o,x,y]=rows[j]
      return add(add(o,x,r*cos(a)),y,r*sin(a))
    }
    for(let i=0;i<n;i++){
      const a=tau*i/n,b=tau*(i+1)/n
      g.tri(pt(6,a,1.014),pt(6,b,1.014),pt(i%2?4:5,(a+b)*.5,1.104),i%2?rice:c.tip)
      if(k===3){
        g.tri(pt(3,a),pt(3,b),pt(5,(a+b)*.5,1.083),i%3?c.fur:c.shade)
        g.tri(pt(7,a),pt(7,b),pt(9,(a+b)*.5,1.125),i%2?c.tip:rice)
      }
    }
  }
}

function sandals(g,p,k,c){
  for(const {paw,hip,knee,side} of p.feet){
    const n=[4,5,8,11][k]
    if(!k)g.rod(hip,paw,.072,rice,.048,4,false)
    else{
      g.rod(hip,knee,.075,c.shade,.061,n,false)
      g.rod(knee,paw,.062,rice,.053,n,false)
      if(k>1){
        g.ellipsoid(knee,scale(X,.063),scale(Y,.064),scale(Z,.066),cream,n,3)
        g.rod(blend(knee,paw,.234),blend(knee,paw,.473),.065,c.hem,.061,n,false)
        g.rod(blend(knee,paw,.373),blend(knee,paw,.456),.066,gold,.063,n,false)
      }
    }
    const row=(z,w,d)=>[add(paw,Z,z),scale(X,w),scale(Y,d)]
    const foot=[row(-.052,.065,.089),row(-.028,.078,.11),row(.013,.078,.106),row(.05,.051,.068)]
    g.shell(k>1?foot:k?[foot[0],foot[1],foot[3]]:[foot[0],foot[2]],
      j=>j===0?c.hem:rice,n)
    if(k){
      const toe=add(paw,[.009*side,.114,.003])
      for(const s of sides){
        const high=add(paw,[.051*s,.079,.044]),end=add(paw,[.081*s,.019,-.017])
        g.paint(toe,high,.013,c.hem)
        g.paint(high,end,.013,c.hem)
        if(k>1){
          const band=add(high,[0,.002,.004])
          g.paint(add(toe,Y,.004),band,.007,c.coat)
          g.paint(band,add(end,X,.004*s),.007,c.coat)
          g.paint(add(paw,[.076*s,.006,-.038]),add(paw,[.057*s,.083,-.039]),.004,gold)
        }
      }
      if(k>1)g.gem(toe,.013,gold)
    }
  }
}

function sash(g,p,k,c){
  const f=p.torso,row=(z,w,d)=>[at(f,0,0,z),scale(f.x,w),scale(f.y,d)]
  const n=[6,9,13,18][k]
  const torso=[row(-.217,.166,.137),row(-.167,.19,.159),row(-.091,.154,.142),
    row(-.011,.144,.136),row(.089,.17,.134),row(.147,.122,.108)]
  g.shell(k>1?torso:[torso[0],torso[1],torso[3],torso[5]],
    (j,i)=>j===0?c.hem:i%3===0&&k>1?scale(c.coat,.893):c.coat,n)
  const obi=[row(-.105,.162,.149),row(-.09,.169,.152),row(-.017,.163,.148),row(-.004,.152,.143)]
  if(k)g.shell(k>1?obi:[obi[1],obi[2]],j=>k>1&&j!==1?gold:c.obi,n,false)
  for(const s of sides){
    const pt=(x,y,z)=>at(f,s*x,y,z)
    // The second lapel overlaps the first at the knot.
    const a=pt(-.083,.118,.156),b=pt(-.148,.088,.092)
    const end=pt(.067,.154+.004*s,-.021),tip=pt(.018,.155+.004*s,-.036)
    if(k){
      const start=blend(a,b,.414),stop=blend(end,tip,.524)
      g.quad(a,start,stop,end,rice)
      g.quad(start,b,tip,stop,c.hem)
      g.paint(blend(a,b,.733),blend(end,tip,.781),.004,gold)
    }else g.quad(a,b,tip,end,rice)
    const wing=pt(.156,-.177,.043),low=pt(.149,-.186,-.097),knot=pt(0,-.175,-.037)
    g.tri(knot,wing,low,c.obi)
    if(k>1){
      const crest=pt(.149,-.219,-.019)
      g.tri(knot,crest,wing,c.light)
      g.tri(knot,low,crest,c.hem)
      g.paint(wing,crest,.005,gold)
      g.paint(crest,low,.005,gold)
      const flap=pt(.145,-.167,-.166+.014*p.amp*sin(p.t+s))
      g.tri(knot,low,flap,c.obi)
      g.paint(low,flap,.004,c.light)
    }
  }
  if(k>1){
    g.shell([row(-.181,.186,.157),row(-.169,.193,.161)],gold,n,false)
    g.shell([row(-.056,.168,.154),row(-.047,.167,.154)],c.hem,n,false)
    for(const s of sides){
      const tip=at(f,s*.078,.131,-.13)
      g.paint(at(f,s*.026,.156,-.048),tip,.005,c.light)
      g.gem(tip,.012,c.accent)
    }
    flower(g,panel(f,0,-.185,-.034,Math.PI),p,c,.062,k)
    if(k===3)for(let i=0;i<12;i++){
      const a=tau*i/12
      const fold=(w,d,z)=>at(f,.176*sin(a+w)*d,.152*cos(a+w)*d,z)
      g.tri(fold(-.146,.97,-.2),fold(.146,.97,-.2),fold(0,1.038,-.166),i%3?c.coat:c.accent)
    }
  }
  // A red cord and brass bell lie in the open V below the chin.
  const bob=.023*p.amp*sin(p.t*1.593)
  const bell=panel(f,bob,.173,.026-.012*p.press)
  if(k<2)g.gem(bell.p,.041,gold)
  else{
    for(const s of sides)g.paint(at(f,.097*s,.123,.101),bell.p,.006,verm)
    g.ellipsoid(bell.p,scale(f.x,.049),scale(f.y,.046),scale(f.z,.046),gold,k===3?11:7,5)
    round(g,bell,0,.046,-.011,.01,.009,ink,7)
    round(g,bell,-.013,.046,.009,.012,.008,pearl,8)
    g.paint(at(bell,0,.046,-.011),at(bell,0,.034,-.034),.003,plum)
    const tip=at(bell,bob,.012,-.078)
    g.paint(bell.p,tip,.006,verm)
    g.gem(tip,.015,c.accent)
  }
  return bell.p
}

function sleeve(g,p,k,c,h){
  const {side:s,shoulder,elbow,paw,holds}=h
  const n=[4,5,8,11][k],cuff=blend(elbow,paw,.654)
  const axis=unit(sub(paw,shoulder)),x=unit(cross(axis,Z)),z=cross(axis,x)
  const row=(o,w)=>[o,scale(x,w),scale(z,w)]
  const seam=blend(elbow,cuff,.669)
  const rows=[row(shoulder,.073),row(elbow,.079),row(seam,.084),row(cuff,.078)]
  g.shell(k>1?rows:[rows[0],rows[1],rows[3]],j=>j===2?c.hem:c.coat,n,false)
  // The sleeve falls freely from the elbow even when the paw turns upward.
  const wave=p.amp*sin(1.741*p.t+.72*s)
  const a=add(elbow,[s*.064,-.024,.009]),b=add(cuff,[s*.051,.012,-.014])
  const l=add(a,[s*.002,-.028+.018*wave,-.192+.014*wave])
  const r=add(b,[s*.002,.006+.01*wave,l[2]-b[2]+.017])
  const inner=v=>add(v,[-s*.078,.002,0])
  g.quad(a,b,r,l,c.coat)
  g.quad(b,inner(b),inner(r),r,c.coat)
  g.quad(a,l,inner(l),inner(a),c.hem)
  if(k){
    g.quad(inner(a),inner(l),inner(r),inner(b),c.hem)
    g.quad(l,r,inner(r),inner(l),c.hem)
    g.paint(l,r,.007,gold)
    g.paint(r,inner(r),.006,gold)
    if(k>1){
      const t=blend(blend(l,r,.5),blend(a,b,.5),.466)
      const crest={p:add(t,X,.004*s),x:scale(Y,-s),y:scale(X,s),z:Z}
      flower(g,crest,p,c,.034,k)
      const front=blend(b,r,.59)
      const patch={p:add(front,[-s*.039,.005,0]),x:X,y:Y,z:Z}
      flower(g,patch,p,c,.034,k)
      g.paint(blend(a,l,.812),blend(b,r,.812),.004,c.light)
      g.paint(blend(b,r,.812),blend(inner(b),inner(r),.812),.004,c.light)
      g.shell([row(blend(seam,cuff,.579),.084),row(blend(seam,cuff,.795),.081)],gold,n,false)
    }
  }
  if(!k){g.gem(paw,.065,rice);return}
  if(k===1){
    g.shell([-.045,0,.045].map((v,i)=>[add(paw,Z,v),scale(X,i===1?.063:.042),
      scale(Y,i===1?.061:.043)]),rice,5)
    return
  }
  g.rod(cuff,paw,.058,c.fur,.045,n,false)
  g.ellipsoid(paw,scale(X,.061),scale(Y,.058),scale(Z,.064),rice,n,k===3?5:3)
  const palm=panel({p:paw,x:X,y:Y,z:Z},0,.054,0)
  if(!holds)round(g,palm,0,.002,-.007,.024,.02,rose,9)
  for(const i of [-1,0,1]){
    const toe=holds?add(paw,[-s*(.034-.007*i*i),.038,i*.031]):
      add(paw,[i*.031,.032,.034-.009*i*i])
    if(k===3)g.ellipsoid(toe,scale(X,.024),scale(Y,.026),scale(Z,.027),cream,5,3)
    if(!holds)round(g,palm,i*.026,.005,.026-.008*i*i,.009,.011,blush,6)
    else g.paint(add(toe,X,-.011),add(toe,X,.011),.0037,c.shade)
  }
}

export function drawFox(gfx,a,pose){
  const mirror=gfx.view.mirror
  const k=min(a.tier??3,mirror?0:a.far?1:a.light?2:3)
  const p=pose||foxPose(a,gfx.city?.height?(x,y)=>gfx.city.height(x,y):null)
  const g=geometry(gfx,a,k<3),c=coats[p.variant]
  brush(g,p,k,c)
  sandals(g,p,k,c)
  const bell=sash(g,p,k,c)
  for(const h of p.hands)sleeve(g,p,k,c,h)
  face(g,p,k,c)
  gfx.flush(0)
  if(mirror)return
  const world=space(a),shade=[.003,.002,.011]
  gfx.disk(world(0,-.037,.008),world.dir(.296),world.dir(0,.325),shade,.47)
  if(k>1)for(const f of p.feet){
    gfx.disk(world(f.paw[0],f.paw[1],f.ground+.009),world.dir(.123),world.dir(0,.135),
      shade,max(0,.405-2.674*f.lift))
  }
  gfx.flush(1)
  if(k>1){
    gfx.glow(g.world(bell),.126+.022*p.press,gold,.145+.154*p.press*p.amp)
    gfx.glow(g.world(p.tail.at(-1)),.146,c.light,.086+.119*p.grin)
    gfx.flush(2)
  }
}
