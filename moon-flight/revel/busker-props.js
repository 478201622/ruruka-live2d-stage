// Solid props, the conjured animals and the translucent iridescent film.
import {PI,add,blend,mix} from '../sim.js'
import {at,axis,scale,cross} from './choreo.js'
import {ribbon} from './costume.js'
const {sin,cos,max,abs}=Math
const ink=[.012,.008,.021],silk=[.051,.034,.089]
const milk=[1.47,1.319,1.149],ice=[.612,.918,1.338],pink=[1.38,.327,.431]
const dawn=[1.398,.622,.408],jade=[.076,.897,.733],grape=[.48,.224,.924]
const gold=[1.837,.839,.143],yellow=[2.174,1.347,.428],bronze=[.641,.189,.034]
const sides=[-1,1],spectrum=[pink,dawn,yellow,jade,ice,grape]
function disc(g,o,x,y,tint,n){
  let prev=add(o,x)
  for(let i=1;i<=n;i++){
    const q=add(o,axis(x,y,cos(i*2*PI/n),sin(i*2*PI/n)))
    g.tri(prev,q,o,tint)
    prev=q
  }
}

function hat(g,p,c){
  const h=p.hat,n=g.full?22:10
  const row=(z,r)=>[at(h,0,0,z),scale(h.x,r),scale(h.y,r*.926)]
  // The internal lining is recessed. The opening stays dark as it turns.
  const shape=g.full?[
    [0,.099,ink],[-.004,.171,gold],[.002,.176,bronze],[.011,.174,silk],
    [.017,.105,c.main],[.026,.107,c.main],[.057,.107,gold],[.066,.109,ink],
    [.137,.114,silk],[.177,.124,gold],[.184,.125,ink],[.192,.118,ink]
  ]:[[0,.1,ink],[0,.176,gold],[.015,.173,silk],[.019,.106,c.main],[.062,.11,ink],[.189,.122,ink]]
  g.shell(shape.map(([z,r])=>row(z,r)),(j,i)=>i%4===0?scale(shape[j][2],1.165):shape[j][2],n,false)
  g.shell([row(.147,.105),row(0,.099)],ink,n,false)
  disc(g,...row(.147,.105),ink,n)
  disc(g,...row(.192,.118),silk,n)
  if(g.full){
    for(const s of sides){
      const base=at(h,s*.076,-.073,.046)
      g.gem(base,.021,gold)
      g.gem(add(base,h.y,-.011),.014,c.inner)
    }
    const point=(u,d)=>{
      const a=2*PI*u
      return at(h,.111*sin(a),-.103*cos(a),.046+d)
    }
    ribbon(g,point,-.005,.005,c.shine,24)
  }
  const {grip,tip,dir}=p.wand
  g.rod(add(grip,dir,-.068),tip,.012,ink,.011,g.full?8:5)
  g.rod(add(tip,dir,-.062),tip,.0129,milk,.0129,g.full?8:5)
  if(g.full){
    for(const t of [-.063,.031,.05,.267])g.rod(add(grip,dir,t),add(grip,dir,t+.011),.014,gold,.014,7,false)
    g.gem(tip,.016,yellow)
  }
}

function rabbit(g,p,c){
  const {f,size:r,ears}=p.rabbit
  if(r<.003)return
  const point=(x,y,z)=>at(f,r*x,r*y,r*z)
  const egg=(x,y,z,w,d,h,tint,n=10,m=5)=>{
    g.ellipsoid(point(x,y,z),scale(f.x,w*r),scale(f.y,d*r),scale(f.z,h*r),tint,
      g.full?n:5,g.full?m:3)
  }
  egg(0,0,.047,.083,.069,.093,milk)
  egg(0,-.018,.149,.098,.081,.092,milk,14,7)
  for(const s of sides){
    const a=.244*s+ears*(s<0?.412:.651)
    const z=axis(f.x,f.z,sin(a),cos(a)),x=cross(f.y,z)
    const root=point(.038*s,-.01,.211)
    const section=(h,w,d,y)=>[add(add(root,z,r*h),f.y,r*y),scale(x,r*w),scale(f.y,r*d)]
    const shape=[section(-.018,.017,.014,0),section(.061,.029,.023,.004),
      section(.13,.027,.02,.01),section(.161,.008,.008,.017)]
    g.shell(shape,milk,g.full?9:5)
    g.shell([section(.019,.006,.003,-.019),section(.088,.017,.006,-.017),
      section(.141,.005,.004,-.005)],pink,g.full?6:4,false)
    const eye=point(s*.039,-.092,.155)
    if(g.full){
      egg(s*.039,-.092,.155,.013,.009,.019,ink,8,4)
      egg(s*.038,-.099,.161,.004,.004,.005,milk,5,3)
      egg(s*.059,-.082,.133,.016,.006,.008,pink,7,3)
      egg(s*.016,-.095,.13,.022,.018,.015,milk,8,4)
      for(let i=0;i<3;i++)g.paint(point(s*.037,-.101,.121+i*.004),
        point(s*.108,-.089,.116+.011*i),.0015*r,bronze)
      const knot=point(0,-.085,.074)
      g.tri(knot,point(s*.042,-.078,.092),point(s*.036,-.079,.056),c.shine)
    }else g.gem(eye,.016*r,ink)
    egg(s*.059,-.077,.021,.029,.028,.027,milk,8,4)
  }
  g.gem(point(0,-.111,.135),.009*r,pink)
  g.gem(point(0,-.087,.074),.011*r,gold)
}

function dove(g,{f,flap,size:r,i}){
  if(r<.006)return
  const point=(x,y,z)=>at(f,x*r,y*r,z*r)
  const color=i===0?milk:i===1?ice:dawn
  const n=g.full?9:4
  g.shell([[-.133,.013,.039],[-.047,.054,.008],[.021,.051,0],[.149,.018,.021]]
    .map(([v,w,z])=>[point(0,v,z),scale(f.x,w*r),scale(f.z,-w*r)]),color,n)
  const face=point(0,-.093,.049)
  if(g.full){
    g.ellipsoid(face,scale(f.x,.046*r),scale(f.y,.047*r),scale(f.z,.045*r),color,8,4)
    g.rod(point(0,-.126,.046),point(0,-.176,.04),.018*r,gold,.002*r,6)
  }else g.gem(face,.055*r,color)
  for(const s of sides){
    if(g.full)g.gem(point(.037*s,-.111,.057),.007*r,ink)
    const angle=.205+flap*.798
    const shoulder=point(.025*s,-.037,.007)
    const elbow=add(shoulder,axis(f.x,f.z,s*cos(angle),sin(angle)),r*.089)
    const edge=add(elbow,f.y,.096*r)
    const joint=point(.027*s,.065,0)
    g.quad(shoulder,elbow,edge,joint,color)
    const arc=angle+.447*flap-.291
    const direction=axis(f.x,f.z,s*cos(arc),sin(arc))
    const count=g.full?7:3
    for(let j=0;j<count;j++){
      const feather=u=>add(add(elbow,direction,r*(.106+.051*cos(1.537*u))),
        f.y,r*(-.034+.204*u+.02*u*u))
      const u=j/count,v=(j+1)/count
      const a=blend(elbow,edge,u),b=blend(elbow,edge,v)
      const left=feather(u),right=feather(v)
      g.quad(a,left,right,b,j%2?color:scale(color,.871))
      if(g.full)g.tri(left,right,add(feather((u+v)/2),direction,.031*r),color)
    }
    g.tri(point(0,.087,.016),point(s*.069,.19,.039),point(0,.208,.046),color)
  }
}

function bubbleTools(g,p,c){
  const h=p.ring,r=h.radius,w=p.wand
  g.rod(add(w.grip,w.dir,-.073),w.tip,.012,c.edge,.009,g.full?8:5)
  if(g.full)for(const u of [-.074,.062,.121,.168]){
    g.rod(add(w.grip,w.dir,u),add(w.grip,w.dir,u+.011),.014,gold,.014,7,false)
  }
  const n=g.full?26:12
  const band=[]
  for(let i=0;i<=n;i++){
    const a=i*2*PI/n
    const d=axis(h.x,h.z,cos(a),sin(a))
    band.push([add(h.p,d,r),scale(d,.008),scale(h.y,.008)])
  }
  g.shell(band,gold,g.full?6:3,false)
  if(g.full)for(let i=0;i<8;i++){
    const a=i*PI/4
    g.gem(at(h,r*cos(a),0,r*sin(a)),.011,i%2?milk:c.main)
  }
  g.gem(w.tip,.019,c.shine)
  const bottle=p.flask
  const shape=g.full?[[-.086,.036,bronze],[-.077,.057,c.shine],[-.052,.061,c.main],
    [.022,.049,c.inner],[.058,.051,gold],[.069,.027,c.main],[.101,.025,gold],[.115,.033,ice]]:
    [[-.081,.039,c.shine],[-.049,.061,c.main],[.056,.053,c.inner],[.076,.027,gold],[.109,.033,gold]]
  g.shell(shape.map(([z,w])=>[at(bottle,0,0,z),scale(bottle.x,w),scale(bottle.y,w)]),
    j=>shape[j][2],g.full?11:6)
  if(g.full)g.fringe(at(bottle,.042,-.012,.038),.121,c.shine,p.t*2.634)
}

function butterfly(g,{f,i,flap,size}){
  if(size<.01)return
  const r=(i===0?1.131:.841)*size
  const point=(x,y,z)=>at(f,x*r,y*r,z*r)
  if(g.full){
    g.rod(point(0,-.054,.005),point(0,.074,-.018),.011*r,ink,.005*r,5)
    g.gem(point(0,-.048,.004),.016*r,bronze)
  }
  for(const s of sides){
    const a=.419+.766*flap
    const dir=axis(f.x,f.z,s*cos(a),sin(a))
    const pt=(x,y)=>add(f.p,axis(dir,f.y,x*r,y*r))
    const colors=[pink,jade,dawn,grape,ice]
    const shapes=[[[0,-.027],[.053,-.084],[.116,-.104],[.146,-.044],[.119,.007],[.088,.022],[0,.014]],
      [[0,.004],[.094,.01],[.113,.066],[.063,.092],[.021,.062],[0,.042]]]
    for(const [j,shape] of shapes.entries()){
      const patch=(x,y,k)=>pt(mix(.051,x,k),mix(j?.044:-.032,y,k))
      const center=patch(0,0,0)
      for(let u=0;u<shape.length;u++){
        const v=(u+1)%shape.length
        const edge=g.full?.889:1
        const a=patch(...shape[u],edge),b=patch(...shape[v],edge)
        g.tri(a,b,center,u%3?colors[i%5]:colors[(i+2)%5])
        if(g.full){
          g.quad(a,b,patch(...shape[v],1),patch(...shape[u],1),ink)
          if(u%2)g.gem(a,.006*r,yellow)
          if(u%2===0){
            g.paint(center,a,.0027*r,bronze)
            g.gem(blend(a,center,.276),.009*r,milk)
          }
        }
      }
    }
    if(g.full)g.paint(point(0,-.047,.008),point(s*.034,-.084,.04),.002*r,gold)
  }
}

export function props(g,p,c){
  if(p.magic){
    hat(g,p,c)
    rabbit(g,p,c)
    for(const q of p.doves)dove(g,q)
  }else{
    bubbleTools(g,p,c)
    for(const q of p.butterflies)butterfly(g,q)
  }
}

// The transparent shell has real depth. The bright outer film and the
// reflected arcs on the near hemisphere share the same spherical coordinates.
export function soapFilm(gfx,g,p){
  const {F,R,U}=gfx.view
  for(const {center,radius:r,alpha:k,i} of p.bubbles){
    if(r<.002||k<.003)continue
    const o=g.world(center),n=g.full?(i===0?24:13):i===0?10:7
    const rows=g.full?[-.18,0,.137,.366,.742,1.146,PI*.5]:[0,.267,1.159,PI*.5]
    const pt=(a,v)=>{
      const w=r*cos(v)
      return add(add(o,axis(R,U,w*cos(a),w*sin(a))),F,-r*sin(v))
    }
    let prev=rows.map(v=>pt(0,v))
    for(let j=1;j<=n;j++){
      const a=j*2*PI/n
      const next=rows.map(v=>pt(a,v))
      const t=6*(a/(2*PI)+1)+p.amp*.794*p.t+.586*i
      const h=Math.floor(t),col=blend(spectrum[h%6],spectrum[(h+1)%6],t-h)
      for(let u=1;u<rows.length;u++){
        const alpha=g.full?[0,.527,.816,.328,.193,.116,.072][u]:[0,.706,.228,.084][u]
        gfx.quad(prev[u-1],prev[u],next[u],next[u-1],col,k*alpha)
      }
      prev=next
    }
    const streak=(start,end,v,w,col,n)=>{
      for(let j=0;j<n;j++){
        const a=mix(start,end,j/n),b=mix(start,end,(j+1)/n)
        const l=v+w*sin(PI*j/n),h=v+w*sin(PI*(j+1)/n)
        gfx.quad(pt(a,v),pt(b,v),pt(b,h),pt(a,l),col,.867*k)
      }
    }
    streak(1.731,2.738,.582,.171,milk,g.full?8:4)
    if(g.full){
      streak(4.01,5.618,.386,.087,jade,8)
      streak(.097,.864,.207,.124,pink,7)
      if(i===0){
        streak(1.922,3.051,.427,.124,pink,11)
        streak(1.924,2.701,.839,.149,yellow,9)
        streak(.166,1.473,.544,.134,ice,10)
        streak(3.631,5.267,.722,.081,grape,12)
        streak(4.221,5.817,.627,.082,dawn,12)
      }
    }
  }
}
export function sparks(gfx,g,p,c){
  const spark=(o,r,tint,k)=>gfx.glow(g.world(o),r,tint,k)
  if(p.magic){
    const pulse=max(0,1-abs(p.a-1.45)/.364)
    spark(p.wand.tip,.078+.196*pulse*p.amp,yellow,.35+.376*pulse)
    if(!p.calm&&p.a>1.45&&p.a<2.7){
      const t=(p.a-1.45)/1.25
      const n=g.full?16:7
      for(let i=0;i<n;i++){
        const a=i*2*PI/n
        const q=add(p.hat.p,[t*.396*cos(a),t*.287*sin(a),t*(.646+.38*sin(i*4.476))-.19*t*t])
        spark(q,(.059+.044*sin(i*3.67))*sin(PI*t),i%2?c.shine:yellow,.617)
      }
    }
    for(const q of p.doves)spark(q.f.p,.206*q.size,yellow,.264)
  }else{
    spark(p.wand.tip,.093,ice,.427)
    for(const q of p.bubbles){
      const o=g.world(q.center)
      const light=add(o,axis(gfx.view.R,gfx.view.U,-.471*q.radius,.567*q.radius))
      gfx.glow(light,q.radius*.387,milk,q.alpha*.796)
    }
    for(const q of p.butterflies)spark(q.f.p,.193*q.size,c.inner,.431)
    if(p.butterflies.length&&!p.calm&&p.a>=4&&p.a<4.26){
      const t=(p.a-4)/.26
      spark(p.butterflies[0].f.p,.39,c.thread,.419*sin(PI*t))
    }
  }
}
