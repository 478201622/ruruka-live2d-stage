// The fitted timber shell has an ivory breast and an enamel back.
// Feather tips rotate around the wing joint independently of the body.
import {blend} from '../sim.js'
import {pearl,star,tau} from './stagecraft.js'
import {offset,scale} from './pavilions.js'
import {ink,ebony,copper,brass,gold,ivory,wine,
  front,ellipse,petal,pin,sides} from './atelier-craft.js'
const {PI,sin,cos,min,max,abs}=Math

function breast(s,q){
  const {pt}=q
  const [dark,feather,coat,flare]=s.dye
  const n=s.far?6:s.simple||q.young?9:14
  const rows=s.far?[[-.217,.007,.017],[-.071,.088,-.015],[.051,.105,.016],[.135,.029,.044]]:
    [[-.226,.012,.014],[-.153,.061,-.007],[-.073,.094,-.01],
      [.021,.114,.005],[.079,.093,.023],[.129,.073,.047],[.157,.01,.066]]
  const row=(j,a)=>{
    const [x,r,h]=rows[j]
    return pt(x,r*.839*cos(a),h+r*sin(a))
  }
  for(let i=0;i<n;i++){
    const a=tau*i/n,b=tau*(i+1)/n
    for(let j=1;j<rows.length;j++){
      const k=sin((a+b)*.5),belly=j>rows.length*.32&&k<-.149
      const tone=belly?(k<-.72?ivory:flare):j===1?dark:k>.5?coat:feather
      s.quad(row(j-1,a),row(j-1,b),row(j,b),row(j,a),scale(tone,.823+.21*k-.091*cos(a)))
    }
  }
}
function tail(s,q){
  const [dark,feather,coat,flare]=s.dye
  const {pt}=q
  const count=s.far?2:s.variation===3?4:5
  for(let j=0;j<count;j++){
    const u=2*j/(count-1)-1
    const lift=(.067+.059*s.flap)*u+.021*sin(s.wind*2.811+.653*u)
    const length=s.variation===3?.281+.168*abs(u):.382-.053*abs(u)
    const a=pt(-.1,.008,.002),b=pt(-length,.043*u,lift-.061)
    const tint=j%2?feather:coat
    petal(s,a,b,q.size*.036,tint,s.far?null:gold)
    if(!s.simple){
      const o=blend(a,b,.8)
      const rim=q.size*.017
      ellipse(s,front(o,.015),rim*1.46,rim,flare,7)
      ellipse(s,front(o,.018),rim*.77,rim*.596,dark,6)
    }
  }
}

function wings(s,q){
  const [dark,feather,coat,flare]=s.dye
  const {pt,size}=q
  for(const side of [1,-1]){
    const lift=s.open*.339+s.flap*.669
    const angle=-.112+lift*(side<0?1.172:1.762)
    const n=s.far?2:s.simple||q.young?5:7
    const shoulder=pt(.023,side*.084,.039)
    const elbow=pt(-.087*cos(angle),side*.109,.023+.106*sin(angle))
    for(let i=0;i<n;i++){
      const v=i/(n-1)
      const a=angle+(.5-v)*(.428+.548*lift)
      const length=(.219+.072*sin(v*PI))*(.819+.257*lift)
      const tip=pt(-.026-length*cos(a),side*(.104+.021*(1-v)),.018+length*sin(a))
      const tone=i%2?dark:feather
      const wide=size*(s.far?.068:.041)
      petal(s,shoulder,tip,wide,tone)
      if(!s.simple){
        petal(s,front(shoulder,.003),front(blend(shoulder,tip,.831),.014),
          wide*.721,i%2?coat:flare,gold)
        s.line(front(blend(shoulder,tip,.69),.013),front(blend(shoulder,tip,.93),.007),.0034,gold)
      }
    }
    if(s.far)continue
    const o=front(blend(shoulder,elbow,.518),.014)
    ellipse(s,o,size*.079,size*.046,coat,11,-angle*q.sign)
    pin(s,front(elbow,.019),.026*size)
    if(!s.simple){
      for(let i=0;i<3;i++){
        const u=(i+1)/5
        const m=front(blend(shoulder,elbow,u),.019)
        star(s,m,size*.014,ivory,1,i*.38,.375)
      }
    }
  }
}
function skull(s,q){
  const [dark,feather,coat,flare]=s.dye
  const {pt,size,song,sign}=q
  const h=.113+.019*song+.009*sin(s.wind*2.716)
  const head=(x,y,z)=>pt(x+.108,y,z+h)
  const o=head(0,0,0)
  const tint=s.variation===3?feather:coat
  const n=s.far?6:s.simple||q.young?9:13
  pearl(s,o,[.106*size,.093*size,.1*size],tint,n,null,s.far?3:s.simple||q.young?5:7)
  const beak=head(.075,0,-.009)
  for(const side of sides){
    const tip=head(.189-.018*(side<0),0,-.01+side*(.006+.039*song))
    const cap=head(.076,0,side*.036-.007)
    for(const e of sides){
      const hinge=head(.084,e*.054,-.008)
      s.tri(hinge,beak,tip,side<0?wine:ebony)
      s.tri(hinge,cap,tip,side<0?copper:gold)
    }
  }
  const eye=head(.027,-.096,.019)
  const blink=max(.061,1-abs(sin(s.wind*1.157+(q.young?1.983:0)))**87)
  if(s.far){
    ellipse(s,eye,.026*size,.026*size,ink,6)
    return
  }
  const crest=s.variation===2?.178:s.variation===1?.119:.093
  for(let i=0;i<3;i++){
    const a=head(-.022+.026*i,.002,.066)
    const b=head(-.144+.049*i,.008*i,crest-.022*abs(i-1)+.018*song)
    petal(s,a,b,.026*size,i===1?coat:feather,gold)
  }
  for(const e of sides){
    const mask=head(.008,.086*e,.017)
    const edge=head(-.12,e*.061,.027+.013*s.sing)
    s.tri(head(.078,.06*e,.016),head(-.007,.097*e,-.036),edge,dark)
    s.tri(head(.058,.08*e,.004),head(.006,.092*e,.056),edge,dark)
    const center=offset(mask,.017*size*sign,e*.013*size,0)
    const eyeAt=d=>offset(center,0,e*d*size,0)
    ellipse(s,eyeAt(.004),.032*size,.034*size,brass,s.simple?8:13)
    ellipse(s,eyeAt(.006),.027*size,.028*size*blink,ink,s.simple?8:14)
    ellipse(s,offset(eyeAt(.009),.008*size*sign,0,.011*size),.009*size,.009*size*blink,ivory,7)
    if(s.simple)continue
    const cheek=head(-.013,e*.091,-.035)
    ellipse(s,cheek,.039*size,.022*size,s.variation===2?ivory:flare,10,.2*sign)
    s.line(head(-.039,e*.087,.051),head(.038,e*.093,.058),size*.006,ivory)
    s.line(head(.038,e*.093,.058),head(.066,e*.079,.039),size*.005,ivory)
    for(let i=0;i<3;i++){
      const p=offset(cheek,(i-1)*.018*size*sign,e*.004,.004*i*size)
      ellipse(s,p,.005*size,.009*size,tint,5,.271)
    }
  }
}

function bird(s,young){
  const sign=young?-1:1
  const size=young?.625*s.duet:1-.134*s.duet
  const song=young?s.answer:s.sing
  const z=1.428+.466*s.lift+.036*s.air+.019*s.swing
  const x=young?.251+.079*(1-s.duet)+.051*s.swing:
    -.02-.211*s.duet+(.153-.113*s.duet)*s.swing
  const y=-.179-.017*s.air
  const r=sign*.037*s.move*sin(s.wind*2.88)*s.lift
  const hop=size*(.141+.005*sin(s.wind*2.826)+.022*s.lift+.011*song)
  const base=[x+r,y,z+hop]
  const nod=.054*sin(s.wind*2.613)+.069*song+.018*s.pitch
  const pt=(u,v,w)=>{
    const a=u*cos(nod)-w*sin(nod)
    return offset(base,size*sign*(a*.991+v*.131),size*(v*.991-a*.131),
      size*(u*sin(nod)+w*cos(nod)))
  }
  const q={sign,size,pt,young,song}
  for(const e of sides){
    const root=pt(-.019,e*.038,-.062)
    const joint=pt(-.043,e*.038,-.115)
    const toe=[x+size*(e*.032-.057*s.air),y+e*.031,z+.014+.043*s.air]
    s.line(root,joint,size*.012,brass)
    s.line(joint,toe,size*.008,brass)
    if(!s.simple)pin(s,joint,.013*size)
  }
  tail(s,q)
  breast(s,q)
  wings(s,q)
  skull(s,q)
  if(!s.far){
    const bill=pt(.287,0,.113)
    s.halo(front(bill,.031),.162*size,ivory,.087+.331*song)
    if(!s.calm)notes(s,bill,size,sign)
  }
}
function notes(s,o,size,sign){
  const [,,,light]=s.dye
  for(let j=0;j<3;j++){
    const u=s['note'+j]
    if(!u)continue
    const r=(.021+.016*sin(PI*u))*sin(PI*u)**.53*size
    const y=min(.103+.059*j,2.373-o[2])*sin(u*PI*.759)
    const root=offset(o,sign*(.067+.284*u)*size,-.048,y*size)
    const tip=offset(root,r*.436*sign,0,r*2.244)
    const color=j===0?ivory:j===1?gold:light
    ellipse(s,root,1.037*r,.702*r,color,9,.316)
    s.line(offset(root,.746*r*sign,0,0),tip,.143*r,color)
    s.tri(tip,offset(tip,r*.932*sign,0,-r*.538),offset(tip,.042*sign*r,0,-r*.724),color)
    s.halo(front(root,.011),r*4,color,.393)
  }
}
export function singingBirds(s){
  bird(s,false)
  if(s.duet>.011)bird(s,true)
}
