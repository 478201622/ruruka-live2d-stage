// Small messengers cut from the same dyed paper as the lanterns. Coordinates
// are local metres (+Y points down the street). The trail owns the flight path.
import {add,blend,sub,unit,smooth} from '../sim.js'
import {cross,times} from '../ornaments.js'
import {space,tau} from './stagecraft.js'

const {sin,cos}=Math
const sides=[-1,1]
const ink=[.012,.008,.037],navy=[.018,.055,.191],plum=[.238,.006,.053]
const gold=[2.78,1.18,.12],sun=[2.88,2.04,.612],milk=[2.19,1.978,1.42]
const paper=[1.57,1.172,.92],pink=[2.18,.274,.564],red=[1.426,.024,.047]
const flame=[2.04,.246,.027],coral=[2.54,.53,.096],bronze=[.794,.102,.025]
const blue=[.029,.303,1.237],aqua=[.033,1.729,2.129],ice=[1.381,2.154,2.724]
const teal=[.006,.447,.454],jade=[.046,1.457,.759]

// Fold each half of a diamond along its spine. The metal strip is a cut
// in the same face, which avoids flicker when looking along the fold.
function fold(g,root,left,tip,right,a,b,foil){
  for(const [v,c] of [[left,a],[right,b]]){
    if(!foil||g.low){g.tri(root,v,tip,c);continue}
    const u=blend(root,tip,.63),w=blend(v,tip,.63)
    const p=blend(root,tip,.695),q=blend(v,tip,.695)
    g.quad(root,v,w,u,c)
    g.quad(u,w,q,p,foil)
    g.tri(p,q,tip,c)
  }
}

// A run of alternating mountain and valley folds around a paper lantern.
function shell(g,rows,scales=false){
  const n=g.low?6:10
  let prev
  for(const [o,x,z,color,shade] of rows){
    const row=[]
    for(let i=0;i<n;i++)row.push([o[0]+x*sin(i*tau/n),o[1],o[2]+z*cos(i*tau/n)])
    if(prev)for(let i=0;i<n;i++){
      const k=(i+1)%n
      const upper=cos((i+.5)*tau/n)
      const tone=times(upper<-.37?shade:color,.785+.21*upper+.067*(i%2))
      if(!scales||g.low||x<.047||upper<-.66){
        g.quad(prev[i],prev[k],row[k],row[i],tone)
        continue
      }
      const a=prev[i],b=prev[k],c=row[k],d=row[i]
      const v=blend(blend(a,b,.5),blend(c,d,.5),.72),w=blend(v,blend(a,b,.5),.21)
      g.tri(a,b,w,tone)
      g.tri(a,w,v,sun);g.tri(w,b,v,gold)
      g.tri(b,c,v,coral);g.tri(a,v,d,red)
      g.tri(v,c,d,bronze)
    }
    prev=row
  }
  for(const j of [0,rows.length-1]){
    const [o,x,z,color]=rows[j]
    for(let i=0;i<n;i++){
      const p=a=>[o[0]+x*sin(a*tau/n),o[1],o[2]+z*cos(a*tau/n)]
      g.tri(o,p(i),p(i+1),color)
    }
  }
}

function gem(g,o,x,y,z,a,b){
  const p=[o[0],o[1],o[2]+z],q=[o[0],o[1],o[2]-z]
  for(const s of sides)for(const k of sides){
    const u=[o[0]+s*x,o[1],o[2]],v=[o[0],o[1]+k*y,o[2]]
    g.tri(u,v,p,s===k?a:b);g.tri(u,v,q,b)
  }
}

// Recessed enamel rings. Successive bands meet at common boundary points.
function seal(g,o,u,v,bands,n=8,base){
  let prev
  for(const [r,c] of bands){
    const row=[]
    for(let i=0;i<n;i++)row.push(add(add(o,u,r*sin(tau*i/n)),v,r*cos(tau*i/n)))
    if(prev)for(let i=0;i<n;i++){
      const k=(i+1)%n
      g.quad(prev[i],prev[k],row[k],row[i],c)
    }
    else for(let i=0;i<n;i++)g.tri(o,row[i],row[(i+1)%n],c)
    prev=row
  }
  if(base)for(let i=0;i<n;i++)g.tri(base,prev[i],prev[(i+1)%n],bands.at(-1)[1])
}

// Sight lines turn slightly outward. A folded cheek behind each iris
// joins the half-profile to the head when the messenger turns back.
function eye(g,o,s,r,rim=milk){
  const h=r*g.open
  if(g.low)gem(g,o,r,.61*r,h,ink,navy)
  else{
    const x=[.896*r,-.445*r*s,0],z=[0,0,1.21*h]
    seal(g,o,x,z,[[.774,ink],[1,rim]],8,add(o,[-r*.524*s,-r*1.38,0]))
    gem(g,add(o,[r*.102*s,r*.053,h*.347]),r*.289,r*.259,h*.308,milk,ice)
  }
}

function stream(g,root,s,cloth,rim,length,width){
  const count=g.low?3:8
  let prev
  for(let i=0;i<=count;i++){
    const u=i/count,phase=g.b*.73+g.t*.58-u*6.1+s*.59
    const x=root[0]+s*u*(.104+.061*g.live*sin(phase))
    const y=root[1]-u*length
    const z=root[2]+u*(.061*g.live*cos(phase)-.123)
    const r=width*(1-.67*u),bend=.43*g.live*cos(phase)
    const row=[[x-r,y,z-r*bend],[x+r,y,z+r*bend]]
    if(i)g.quad(prev[0],prev[1],row[1],row[0],i%3===0?rim:cloth)
    if(i===count){
      const end=[x,y-.026,z-.008]
      g.tri(row[0],row[1],end,rim)
      if(!g.low)gem(g,end,.014,.019,.021,sun,gold)
      g.glow(end,.082,rim,.36)
    }
    prev=row
  }
}

// The dark binding is solid even in profile. Narrow luminous camera-facing
// strokes would disappear against the white plaza and in the reflection.
function piping(g,a,b,r,c,d){
  const axis=unit(sub(b,a))
  const x=unit(cross(axis,Math.abs(axis[2])>.95?[1,0,0]:[0,0,1]))
  const y=cross(axis,x)
  const edge=[x,y,times(x,-1),times(y,-1)]
  for(let i=0;i<4;i++){
    const p=edge[i],q=edge[(i+1)%4]
    g.quad(add(a,p,r),add(a,q,r),add(b,q,r),add(b,p,r),i%2?c:d)
  }
}

// Vermilion crown, white folded sleeves and charcoal primary feathers.
function crane(g){
  const {live,b,t}=g
  const nod=.019*live*sin(b+.28),neck=[0,.133,.044],head=[0,.209,.181+nod]
  shell(g,[[[0,.151,.006],.037,.039,paper,pink],[[0,.021,-.021],.089,.096,milk,paper],
    [[0,-.126,-.012],.058,.066,paper,pink],[[0,-.211,.041],.025,.031,milk,red]])
  const nape=[0,.156,.116+nod*.7]
  for(const s of sides){
    for(const [a,b,w,r] of [[neck,nape,.046,.029],[nape,head,.029,.031]]){
      const l=add(a,[s*w,0,0]),h=add(b,[s*r,0,0])
      g.quad(l,h,add(b,[0,r,0]),add(a,[0,w,0]),milk)
      g.quad(l,h,add(b,[0,-r,0]),add(a,[0,-w,0]),s>0?navy:paper)
    }
    eye(g,add(head,[s*.038,.038,.006]),s,.016,paper)
    const beat=b*.63+.26*sin(t+.25*s)
    const flap=.204+.556*live*sin(beat)
    const root=[.045*s,.084,.017],back=[.044*s,-.099,.002]
    const joint=[s*(.055+.157*cos(flap)),.092,.031+.157*sin(flap)]
    const foldBack=[joint[0]*.756,-.144,joint[2]-.033]
    const reach=flap-.184-.32*live*cos(beat)
    const tip=add(joint,[s*.168*cos(reach),-.135,.168*sin(reach)])
    const edge=add(joint,[s*.066,-.25,-.028+.043*live*cos(beat-.72)])
    fold(g,root,joint,foldBack,back,milk,red,gold)
    g.tri(back,root,[0,.012,.078],plum)
    g.tri(joint,foldBack,edge,red)
    piping(g,root,joint,.016,plum,navy)
    piping(g,joint,tip,.014,navy,ink)
    piping(g,foldBack,edge,.015,plum,ink)
    piping(g,back,foldBack,.014,navy,plum)
    const n=g.low?3:5
    let last=tip
    for(let i=1;i<=n;i++){
      const u=i/n
      const point=add(blend(tip,edge,u),[s*.032*sin(u*Math.PI),-.056*sin(u*Math.PI),-.016*u])
      const mid=add(blend(last,point,.54),[-s*.021,.026,.005])
      const a=blend(joint,last,.527),d=blend(joint,point,.527)
      g.tri(joint,a,d,i%2?milk:paper)
      if(g.low)g.quad(a,d,point,last,i%2?navy:ink)
      else{
        g.tri(a,d,mid,i%2?pink:sun)
        g.tri(a,last,mid,ink);g.tri(d,mid,point,navy);g.tri(mid,point,last,navy)
      }
      last=point
    }
    const tail=[s*.107,-.336,.093+.047*live*sin(beat-.51)]
    fold(g,[0,-.109,.022],back,tail,[0,-.29,.106],red,navy,sun)
    piping(g,back,tail,.013,plum,red)
    stream(g,[s*.04,-.125,-.027],s,red,gold,.212,.016)
    g.glow(tip,.119,pink,.26)
  }
  gem(g,head,.054,.069,.042,milk,paper)
  gem(g,add(head,[0,-.014,.034]),.056,.063,.026,red,plum)
  const beak=add(head,[0,.171,-.023])
  fold(g,add(head,[0,.029,.011]),add(head,[-.027,.043,-.014]),beak,add(head,[.027,.043,-.014]),gold,bronze)
  piping(g,add(head,[0,.056,-.007]),beak,.009,plum,ink)
  // Folded red bib and the bell between the two tails.
  for(const dir of sides){
    const c=[0,dir*.157,.007]
    const P=(x,y,z)=>add(c,[x,dir*y,z])
    fold(g,P(0,-.05,.074),P(-.085,-.02,.011),P(0,.012,-.091),P(.085,-.02,.011),plum,red)
    gem(g,P(0,.016,-.021),.036,.031,.039,gold,navy)
    if(!g.low)gem(g,P(0,.042,-.02),.013,.014,.023,milk,sun)
  }
  g.glow([0,-.196,-.024],.112,gold,.233)
}

// The brows, chin and silk train spring on different fractions of a step.
function lion(g){
  const {live,b,t,low}=g,white=g.id==='ivory'
  const coat=white?ice:red,shadow=white?teal:plum,trim=white?blue:flame
  const braid=white?aqua:jade,lid=white?paper:milk
  const leap=.022*live*sin(b),bite=.026*live*cos(b-.66)
  const h=(x,y,z)=>[x,y,z+leap]
  shell(g,[[h(0,.23,.002),.107,.087,lid,coat],[h(0,.126,.026),.187,.146,coat,shadow],
    [h(0,-.025,.018),.191,.149,trim,coat],[h(0,-.122,.014),.147,.12,coat,shadow],
    [h(0,-.158,.014),.104,.093,shadow,trim]])
  for(const s of sides){
    const flap=.035*live*sin(b*.5+t+.44*s)
    const ear=h(s*.262,.032,.153+flap)
    fold(g,h(.107*s,.014,.061),h(.132*s,-.015,.161),ear,h(.214*s,.079,.066),coat,braid,gold)
    const eye=h(.093*s,.222,.072)
    const n=low?8:11
    for(let j=0;j<n;j++){
      const side=(k,base)=>base?h(.074*s+.061*sin(k*tau/n),.107,.051+.062*cos(k*tau/n)):
        add(eye,[.079*sin(k*tau/n),0,.084*cos(k*tau/n)])
      g.quad(side(j,0),side(j+1,0),side(j+1,1),side(j,1),j%2?trim:shadow)
    }
    seal(g,eye,[.079,0,0],[0,0,.084],low?[[.59,ink],[1,milk]]:
      [[.44,ink],[.58,braid],[.73,ink],[.91,milk],[1,gold]],n)
    gem(g,add(eye,[s*.013,.006,.017]),.012,.009,.015,milk,sun)
    const brow=h(.099*s,.228,.129+.014*live*sin(b+.4*s))
    fold(g,add(brow,[-s*.083,0,.003]),add(brow,[0,.009,.046]),add(brow,[s*.098,-.006,.02]),
      add(brow,[0,0,-.016]),trim,lid,gold)
    gem(g,h(.126*s,.19,-.039),.078,.048,.049,lid,paper)
    const tip=h(s*.188,-.126,-.072+.015*live*sin(t+s))
    fold(g,h(.043*s,-.093,.027),h(s*.17,-.079,.026),tip,h(.116*s,-.126,-.129),trim,shadow,gold)
    stream(g,h(.082*s,-.139,-.026),s,coat,gold,white?.191:.216,.036)
    if(!low){
      gem(g,h(.169*s,-.1,.084),.036,.059,.041,gold,braid)
      const curl=h(.184*s,.047,.014)
      seal(g,curl,[0,.077,0],[0,0,.079],[[.36,braid],[.58,lid],[.86,shadow],[1,gold]])
      for(let j=0;j<3;j++){
        const x=s*(.043+.053*j)
        g.tri(h(x-.024,.207,-.076),h(x+.024,.207,-.076),h(x,.152,-.194+.029*j+bite),lid)
      }
    }
  }
  gem(g,h(0,.251,.002),.064,.039,.032,ink,shadow)
  for(const s of sides){
    g.tri(h(.013*s,.283,.002),h(.052*s,.264,.008),h(.031*s,.278,.021),lid)
    g.tri(h(.011*s,.23,-.038),h(.073*s,.253,-.027),h(.044*s,.247,-.068),shadow)
  }
  gem(g,h(0,.242,-.09+bite),.159,.062,.046,red,bronze)
  gem(g,h(0,.241,-.117+bite),.132,.045,.026,lid,gold)
  gem(g,h(0,.079,.184),.049,.069,.061,braid,gold)
  // Rear rosette and a square-holed coin between the streaming tails.
  const center=h(0,-.177,.008)
  const n=low?6:10
  for(let i=0;i<n;i++){
    const a=tau*i/n+.032*live*sin(b)
    const rim=(r,k)=>h(r*sin(a+k),-.161+r*.104,.008+r*cos(a+k))
    const tip=rim(.159+.008*cos(i*Math.PI),0)
    fold(g,center,rim(.117,-Math.PI/n),tip,rim(.117,Math.PI/n),i%2?braid:coat,i%2?trim:lid,gold)
  }
  seal(g,center,[.089,0,0],[0,0,.089],low?[[.54,braid],[1,gold]]:[[.42,braid],[.73,gold],[.84,shadow],[1,sun]])
  seal(g,h(0,-.181,.008),[.029,0,.029],[-.029,0,.029],[[.61,shadow],[1,milk]],4)
  g.glow(h(0,-.188,.008),.207,white?aqua:gold,.257)
}

// A wave travels from the shoulders, through the belly, into the forked tail.
function koi(g){
  const {live,b,t,low}=g
  const wave=b*.73+.28*sin(t)
  const skin=(y,w,h,u,c,d)=>[[u*live*sin(wave-u*7.6),y,.014*live*cos(wave-u*8)],w,h,c,d]
  const rows=[skin(.269,.043,.047,-.016,coral,red),skin(.184,.109,.105,-.008,gold,red),
    skin(.079,.12,.13,0,red,milk),skin(-.013,.108,.128,.021,coral,paper),
    skin(-.094,.092,.109,.039,gold,red),skin(-.191,.059,.069,.08,red,coral),
    skin(-.246,.028,.044,.111,sun,gold)]
  shell(g,rows,true)
  const anchor=rows.at(-1)[0],fin=add(anchor,[.077*live*sin(wave-1.62),-.151,0])
  const lips=add(rows[0][0],[0,.014,-.009])
  const breath=.022+.009*live*sin(b*.49)
  seal(g,lips,[.052,0,0],[0,0,breath],low?[[.63,plum],[1,red]]:[[.45,ink],[.68,red],[1,bronze]],8,rows[0][0])
  const n=low?2:4
  for(const s of sides){
    eye(g,add(rows[1][0],[s*.095,.043,.034]),s,.033,sun)
    const hinge=add(rows[2][0],[s*.101,0,-.011])
    const flap=.087*live*sin(wave+.41*s)
    const leading=add(hinge,[s*.149,.024,flap+.054])
    const wing=add(hinge,[s*.197,-.149,flap-.048])
    const back=add(hinge,[s*.063,-.211,-.07+flap])
    const base=add(hinge,[s*.001,-.11,-.061])
    fold(g,hinge,leading,wing,back,flame,gold,milk)
    g.tri(hinge,back,base,coral)
    if(!low){
      const finlet=add(wing,[-.045*s,.061,.047])
      fold(g,hinge,add(leading,[-.015*s,-.012,.018]),finlet,add(wing,[-.008*s,.018,.016]),gold,red)
      g.glow(wing,.09,gold,.25)
    }
    const tail=add(fin,[s*.038,.017,s*.163])
    const joint=add(anchor,[.015*s,-.054,s*.119])
    const nick=add(fin,[0,.078,0])
    g.tri(anchor,nick,tail,coral)
    for(let i=0;i<n;i++){
      const a=blend(joint,tail,i/n),p=blend(joint,tail,(i+1)/n)
      const v=add(blend(a,p,.5),[s*.026,-.023,s*.024])
      fold(g,anchor,a,v,p,i%2?red:gold,flame,milk)
    }
    if(!low){
      const a=add(rows[0][0],[s*.018,.003,-.014])
      const h=add(a,[s*.108,.021,.018*live*sin(t+s)-.042])
      const bend=add(a,[s*.048,.034,-.018])
      piping(g,a,bend,.006,bronze,gold)
      piping(g,bend,h,.006,bronze,gold)
      gem(g,h,.008,.009,.012,red,flame)
    }
    g.glow(tail,.117,gold,.32)
  }
  const ridge=rows[3][0]
  fold(g,add(rows[1][0],[0,0,.095]),add(ridge,[.014,0,.193]),add(rows[5][0],[0,0,.058]),
    add(ridge,[-.019,-.046,.128]),flame,red,gold)
  gem(g,add(anchor,[0,-.013,0]),.047,.046,.047,sun,red)
  g.glow(add(anchor,[0,-.044,0]),.147,coral,.36)
}

// The train opens from a single hinge. The crest and the two little
// streamers continue to rock while the rigid eyes in the fan turn with it.
function peacock(g){
  const {live,b,t,low}=g
  const nod=.014*live*sin(b*.73+t*.4)
  const head=[0,.184,.128+nod]
  shell(g,[[[0,.226,.005],.038,.041,blue,teal],[[0,.128,-.026],.089,.095,aqua,blue],
    [[0,.041,-.043],.126,.108,teal,navy],[[0,-.123,-.071],.063,.061,blue,gold]])
  for(const s of sides){
    const high=add(head,[s*.036,-.012,-.013])
    const throat=[s*.061,.139,-.018]
    g.quad(high,head,[0,.091,.007],throat,teal)
    g.quad(high,add(head,[0,.034,0]),[0,.198,-.031],throat,blue)
    eye(g,add(head,[.043*s,.033,.006]),s,.019,sun)
    const wing=[s*.257,.014,.03+.091*live*sin(.85*b+.28*s)]
    fold(g,[s*.052,.114,-.025],wing,[s*.178,-.124,-.057],[s*.061,-.077,-.068],blue,jade,gold)
    stream(g,[s*.047,-.079,-.041],s,teal,gold,.208,.017)
  }
  gem(g,head,.063,.079,.057,blue,aqua)
  const gemset=[0,.228,.008]
  seal(g,gemset,[.052,0,0],[0,0,.055],low?[[.59,teal],[1,sun]]:[[.37,aqua],[.69,navy],[1,gold]],8,[0,.17,.004])
  gem(g,add(gemset,[0,.007,0]),.016,.017,.024,sun,milk)
  fold(g,add(head,[0,.032,.018]),add(head,[.029,.053,-.005]),
    add(head,[0,.146,-.026]),add(head,[-.029,.053,-.005]),sun,gold)
  for(let i=-1;i<=1;i++){
    const crest=add(head,[i*.052+.027*live*sin(t),-.047,.109-.021*i*i])
    g.tri(add(head,[-.011,0,.019]),add(head,[.011,0,.019]),crest,gold)
    gem(g,crest,.017,.014,.019,aqua,teal)
  }
  const n=low?2:3,root=[0,-.073,-.112]
  const open=.5+.5*live*cos(.39*b+.24*t)
  for(let j=-n;j<=n;j++){
    const a=(1.097+.523*open)*j/n,c=cos(a),s=sin(a)
    const x=[c,0,-s],v=[s,-.363+.093*live*sin(.71*b+j*.83),c]
    const f=(u,r,d=0)=>add(add(add(root,x,u),v,r),[0,d,0])
    const r=.341-.037*(j/n)**2,w=(.057+.017*open)*(low?1.24:1)
    const left=f(-w,r*.735),right=f(w,r*.735),tip=f(0,r)
    const ridge=f(0,r*.616,-.034)
    g.tri(root,left,ridge,j%2?teal:blue)
    g.tri(root,right,ridge,j%2?aqua:jade)
    g.tri(ridge,left,tip,j%2?jade:aqua);g.tri(ridge,right,tip,j%2?teal:blue)
    if(!low){
      const a=f(-.012,r*.263,-.017),b=f(.012,r*.263,-.017)
      fold(g,root,a,ridge,b,sun,gold)
    }
    const o=f(0,r*.73,-.028)
    const axis=x.map(k=>k*w*.612),up=v.map(k=>k*.067)
    seal(g,o,axis,up,low?[[.52,navy],[1,gold]]:[[.28,sun],[.56,navy],[.78,aqua],[1,gold]],low?5:8,f(0,r*.73,.001))
    if(!low||!j)g.glow(add(o,[0,-.01,0]),.117,aqua,.216)
  }
  gem(g,[0,-.138,-.091],.059,.037,.051,gold,jade)
}

// Short upstroke, long swept wrists and a pair of narrow swallow tails.
function swallow(g){
  const {b,t,live,low}=g
  const lean=.021*live*sin(t*.83),head=[lean,.19,.047]
  shell(g,[[[lean,.227,.033],.042,.051,navy,red],[[0,.089,.006],.084,.08,blue,milk],
    [[0,-.043,-.008],.071,.071,navy,ice],[[0,-.182,-.016],.039,.029,aqua,navy]])
  gem(g,head,.068,.073,.065,navy,ink)
  gem(g,add(head,[0,.012,-.044]),.059,.058,.046,red,pink)
  fold(g,add(head,[0,.042,.018]),add(head,[.027,.068,0]),
    add(head,[0,.123,.002]),add(head,[-.027,.068,0]),gold,flame)
  for(const s of sides){
    eye(g,add(head,[s*.051,.032,.015]),s,.019,ice)
    const phase=b*1.089+.153*sin(t)+s*.135
    const lift=.024+live*.129*sin(phase),beat=.054*live*cos(phase)
    const curl=live*.071*sin(phase-.71)
    const root=[s*.046,.099,.029],back=[s*.044,-.123,-.006]
    const elbow=[s*(.182-.34*beat),.145,lift]
    const wrist=[s*(.312+.46*beat),.018,lift+curl*.6]
    const tip=[s*(.369+.25*beat),-.164+beat,lift+curl]
    const edge=[s*.242,-.094,lift*.73-.031]
    const inner=[s*.162,-.117,lift*.51]
    fold(g,root,elbow,inner,back,blue,navy,ice)
    fold(g,elbow,wrist,edge,inner,aqua,blue,milk)
    fold(g,wrist,tip,add(edge,[.049*s,-.059,.003]),edge,ice,navy)
    if(!low){
      g.tri(elbow,add(root,[.005*s,-.028,.016]),add(inner,[0,.038,.039]),aqua)
      for(let j=0;j<3;j++){
        const p=blend(back,inner,j/3),q=blend(back,inner,(j+1)/3)
        const key=add(blend(p,q,.5),[s*.037,-.074+.009*j,.016*live*sin(t+j)])
        g.tri(p,q,key,j%2?ice:blue)
      }
    }
    const tailRoot=[s*.016,-.139,-.017]
    const fork=[s*(.193+.039*live*sin(.69*b)),-.384,-.108+.068*live*sin(b*.68+.84*s)]
    const l=[s*.127,-.193,.014],r=[s*.029,-.244,-.064]
    fold(g,tailRoot,l,fork,r,blue,navy,aqua)
    g.tri(tailRoot,r,[0,-.188,-.011],red)
    if(!low){
      const tuck=add(blend(l,r,.55),[0,-.023,.015])
      fold(g,tailRoot,l,tuck,r,ice,blue,red)
    }
    g.glow(tip,.087,aqua,.262)
    g.glow(fork,.106,ice,.374)
  }
  gem(g,[0,-.091,.044],.029,.062,.035,milk,ice)
  g.glow([0,-.13,.073],.16,aqua,.33)
}

const violet=[1.486,.173,2.24],iris=[.37,.068,1.168],petal=[2.32,.93,1.63]
const fore=[[.024,.016],[.078,.19],[.209,.277],[.35,.256],[.328,.162],[.361,.112],[.273,.024],[.113,-.021]]
const hind=[[.034,-.026],[.17,.024],[.291,-.032],[.306,-.114],[.235,-.172],[.189,-.159],[.13,-.247],[.062,-.162]]

// Four pleated sheets take the air in turn. A heavier bead on the lower
// pair keeps swinging through the change of direction of the upper pair.
function butterfly(g){
  const {b,t,live,low}=g
  shell(g,[[[0,.174,.032],.036,.031,gold,navy],[[0,.056,.022],.048,.047,violet,iris],
    [[0,-.096,-.003],.032,.031,navy,iris],[[0,-.192,-.032],.016,.016,gold,petal]])
  for(const s of sides){
    eye(g,[.028*s,.192,.037],s,.02,petal)
    const hand=[.037*s,.149,.025]
    const feeler=[s*(.109+.027*live*sin(t+s)),.269,.123+.021*live*cos(t+.49*s)]
    g.tri(hand,add(hand,[-s*.018,0,.015]),feeler,gold)
    gem(g,feeler,.017,.02,.02,milk,gold)
    for(const upper of [true,false]){
      const flap=1.27*b+.21*sin(t)+.075*s+(upper?0:-.63)
      const tilt=(upper?.279:-.032)+.416*live*sin(flap)
      const P=(u,y,d=0)=>[s*(.012+u*cos(tilt)-d*sin(tilt)),y,
        .013+u*sin(tilt)+d*cos(tilt)+y*(upper?.063:.207)]
      const x=upper?.212:.164,y=upper?.126:-.096
      const base=P(x,y,.043)
      const edge=upper?fore:hind
      const main=upper?violet:iris,trim=upper?petal:aqua
      const a=upper?[0,.11,.028]:[0,-.024,.017],d=upper?[0,.005,.016]:[0,-.13,-.009]
      g.quad(a,P(...edge[1]),P(...edge[0]),d,trim)
      g.tri(d,P(...edge[0]),P(...edge.at(-1)),main)
      if(!upper)g.tri(d,P(...edge.at(-1)),P(...edge.at(-2)),iris)
      for(let j=0;j<edge.length;j++){
        const a=P(...edge[j]),b=P(...edge[(j+1)%edge.length])
        if(low){g.tri(a,b,base,j%2?main:trim);continue}
        const l=blend(a,base,.208),r=blend(b,base,.208)
        g.quad(a,b,r,l,j%2?navy:iris)
        g.tri(l,r,base,j%2?main:trim)
        const lobe=blend(l,r,.5)
        fold(g,blend(a,b,.46),blend(lobe,l,.159),blend(lobe,base,.341),blend(lobe,r,.159),gold,milk)
      }
      const eye=P(x,y,.045)
      const X=[s*.053*cos(tilt),0,.053*sin(tilt)],Y=[0,.062,upper?.004:.013]
      seal(g,eye,X,Y,low?[[.5,navy],[1,gold]]:[[.27,milk],[.57,navy],[.803,upper?aqua:pink],[1,gold]],low?5:8,P(x,y,.014))
      if(upper)g.glow(eye,.126,petal,.28)
      else{
        const tail=P(.156,-.356,.032+.044*live*sin(flap-.97))
        fold(g,P(.14,-.151),P(.168,-.219),tail,P(.109,-.228),aqua,violet,sun)
        gem(g,tail,.018,.029,.018,gold,petal)
        g.glow(tail,.09,violet,.414)
      }
    }
  }
  gem(g,[0,.16,.025],.053,.046,.042,iris,violet)
  gem(g,[0,.008,.068],.038,.083,.047,gold,sun)
  g.glow([0,-.138,.026],.165,petal,.311)
}

// The ears lag the nose by half a hop. The two folded soles spring back
// separately and have contrasting pads so that a chase reads from behind.
function rabbit(g){
  const {b,t,live,low}=g
  const hop=sin(b*.71+.153*sin(t)),tilt=live*.028*hop
  const chin=[0,.163,.017+tilt]
  shell(g,[[add(chin,[0,.12,-.003]),.048,.045,milk,pink],
    [chin,.133,.117,milk,paper],[[0,.068,.01],.089,.084,ice,milk],
    [[0,-.049,-.041],.136,.108,milk,paper],[[0,-.169,-.037],.089,.082,ice,milk]])
  for(const s of sides){
    const root=add(chin,[s*.044,-.019,.059])
    const twitch=live*sin(b*.71-.971+s*.327)
    const spread=.176+.047*twitch
    const tip=[s*spread,-.083+.032*live*hop,.236-.026*twitch]
    const outer=add(blend(root,tip,.62),[s*.066,.007,-.016])
    const inner=add(blend(root,tip,.48),[-s*.051,-.013,.039])
    fold(g,root,outer,tip,inner,milk,paper)
    const l=add(blend(root,tip,.16),[0,-.012,.012]),r=add(blend(root,tip,.89),[0,-.01,.009])
    fold(g,l,add(blend(l,r,.59),[s*.041,0,-.011]),r,add(blend(l,r,.44),[-s*.032,-.009,.023]),pink,petal)
    eye(g,add(chin,[.062*s,.111,.019]),s,.03,plum)
    gem(g,add(chin,[s*.086,.082,-.012]),.026,.017,.015,petal,pink)
    g.tri(add(chin,[0,.129,-.006]),add(chin,[0,.127,-.024]),add(chin,[.025*s,.128,-.011]),plum)
    if(!low)for(let i=0;i<2;i++){
      const cheek=add(chin,[s*.078,.085,-.011-.015*i])
      const end=add(cheek,[s*.093,.024,.014-.026*i])
      g.tri(cheek,add(cheek,[0,0,.006]),end,teal)
    }
    const foot=live*sin(.71*b-.33+s*.393)
    const sole=[s*.132,-.225+.053*foot,-.127-.047*foot]
    const hip=[s*.088,-.089,-.064]
    fold(g,hip,add(hip,[s*.048,-.048,.042]),sole,add(hip,[-s*.047,-.061,-.061]),paper,milk)
    gem(g,sole,.058,.064,.071,milk,ice)
    if(!low){
      gem(g,add(sole,[0,-.048,-.019]),.027,.021,.036,pink,petal)
      for(const k of sides)gem(g,add(sole,[k*.018,-.034,.021]),.011,.018,.016,pink,petal)
    }
    gem(g,[s*.084,.159+.036*foot,-.105+.021*foot],.043,.094,.057,milk,ice)
    const bow=[s*.082,.012,.032]
    fold(g,bow,[s*.198,-.018,.117],[s*.247,-.123,.083+tilt],[s*.163,-.071,-.04],aqua,blue,gold)
    stream(g,[s*.141,-.063,.004],s,aqua,gold,.226,.027)
  }
  gem(g,add(chin,[0,.126,-.001]),.021,.014,.015,pink,plum)
  shell(g,[[[0,.076,.004],.099,.095,blue,teal],[[0,.044,-.003],.12,.107,aqua,blue],
    [[0,.033,-.008],.122,.11,gold,gold]])
  const tuft=[0,-.186,.015-tilt]
  gem(g,tuft,.087,.077,.088,blue,teal)
  const star=add(tuft,[0,-.058,0])
  seal(g,star,[.055,0,0],[0,0,.058],low?[[.68,milk],[1,gold]]:[[.55,milk],[.77,blue],[1,gold]],8,tuft)
  gem(g,add(star,[0,-.019,0]),.024,.027,.031,sun,gold)
  g.glow(add(star,[0,-.04,.013]),.134,aqua,.218)
}

const models={crane,ruby:lion,tide:koi,peacock,reed:swallow,ivory:lion,moth:butterfly,hare:rabbit}
export function drawGuide(g,q,calm=false,light=false){
  if(!(q.scale>0)||!Object.hasOwn(models,q.id))return
  const scale=q.scale,at=space(q),mirror=!!g.view?.mirror
  const live=calm?.216:1,b=tau*q.beat,t=q.age*2.4+(q.seed*.618034%1)*tau
  const roll=.061*live*sin(.397*b+.27*t),pitch=.039*live*sin(.5*b-.39*t)
  const cr=cos(roll),sr=sin(roll),cp=cos(pitch),sp=sin(pitch)
  // Blend an X-axis nod into the shoulders. Keep the outer wing tips
  // and ribbons on their original stroke, including through a U-turn.
  const bow=(q.id==='crane'?.114:.221)*live*(q.bow||0)
  const cb=cos(bow)-1,sb=sin(bow)
  const P=([x,y,z])=>{
    if(bow&&y>0){
      const w=smooth(y/.169)*smooth((.228-Math.abs(x))/.119)
      const forward=y+(cb*y+sb*z)*w
      z+=(cb*z-sb*y)*w
      y=forward
    }
    const h=x*sr+z*cr
    return at((x*cr-z*sr)*scale,(y*cp-h*sp)*scale,(y*sp+h*cp)*scale)
  }
  const open=1-.812*live*(.5+.5*cos(t))**79
  const view={id:q.id,low:light||mirror,b,t,live,open,
    tri:(a,b,c,dye)=>g.tri(P(a),P(b),P(c),dye),
    quad:(a,b,c,d,dye)=>g.quad(P(a),P(b),P(c),P(d),dye),
    glow:(p,r,c,k)=>{if(!mirror)g.glow(P(p),r*scale,c,k*scale*(calm?.69:1))}}
  models[q.id](view)
}
