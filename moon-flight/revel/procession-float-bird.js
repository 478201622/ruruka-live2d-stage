// Folding metal feathers and brocade inlay on a rising, jointed mount.
import {add,blend,unit,sub} from '../sim.js'
import {cross} from '../ornaments.js'
import {tau,X,Y,Z,pearl,rod} from './stagecraft.js'
import {ink,copper,gold,lemon,milk,scarlet,paper} from './curio-craft.js'
import {scale,offset} from './pavilions.js'
const {sin,cos,PI,abs}=Math
const signs=[-1,1]
const charcoal=[.063,.028,.078]
const ivory=[1.73,1.555,1.369],black=[.009,.006,.021]

// A stamped rosette on a fixed plane. The two faces of the automaton
// are finished separately, so passers-by can also look at the back.
function inset(s,o,x,y,r,h,tint,n=10){
  const pt=a=>add(add(o,x,r*cos(a)),y,h*sin(a))
  let a=pt(0)
  for(let i=1;i<=n;i++){
    const b=pt(tau*i/n)
    s.tri(o,a,b,tint)
    a=b
  }
}

// The centre crease stands proud of both vane halves. The dark flight
// feathers and the shorter enamel coverts have different lapped seams.
function vane(s,root,tip,wide,ridge,r,c0,c1,trim){
  const {tier}=s
  const n=[2,3,4,6][tier]
  let mid=root,l=root,h=root
  for(let i=1;i<=n;i++){
    const t=i/n,k=sin(t*PI)
    const p=add(blend(root,tip,t),ridge,k)
    const w=r*k**.656*(.96+.17*t)
    const a=add(p,wide,-w),b=add(p,wide,w)
    const q=offset(p,0,r*.227*k,.026*k)
    const tint=t>.759?c1:blend(c0,c1,t*.412)
    s.quad(mid,l,a,q,scale(tint,.737+.136*t))
    s.quad(mid,h,b,q,scale(tint,.864+.173*t))
    if(tier>1&&trim){
      s.line(mid,q,.005,gold)
      if(tier===3){
        s.line(l,a,.005,trim)
        if(i===n-1){
          s.line(a,q,.006,gold)
          s.line(q,b,.006,gold)
        }
      }
    }
    l=a;h=b;mid=q
  }
}

function feet(s){
  const {z,tier}=s
  for(const side of signs){
    const hip=[.104*side,.007,z-.183]
    const knee=[.148*side,-.13,z-.324]
    const foot=[.108*side,.042,z-.423]
    for(const [a,b] of [[hip,knee],[knee,foot]]){
      if(tier>=2)rod(s,a,b,.028,.024,copper,6)
      else s.line(a,b,.026,copper)
    }
    if(tier===0)continue
    s.line(offset(knee,-.039,0,0),offset(knee,.039,0,0),.043,gold)
    for(let j=-1;j<=1;j++){
      const toe=offset(foot,j*.052,.181-abs(j)*.042,-.004)
      s.line(foot,toe,.012,gold)
      s.line(toe,offset(toe,0,.011,-.039),.009,copper)
    }
  }
}

function body(s){
  const {tier,dye:d,z}=s
  const n=[6,9,12,18][tier]
  const rows=tier===0?[[-.569,.061,.021,.041],[-.081,-.024,.271,.276],
    [.224,.01,.255,.27],[.39,.107,.074,.104]]:
    [[-.559,.068,.016,.028],[-.421,.017,.143,.171],[-.23,-.022,.223,.243],
      [-.027,-.042,.282,.267],[.142,-.028,.275,.29],[.269,.013,.223,.233],
      [.364,.089,.149,.157],[.422,.117,.037,.042]]
  const ring=([y,h,w,r],a)=>[w*cos(a),y,z+h+r*sin(a)]
  for(let i=0;i<n;i++){
    const a=i*tau/n,b=a+tau/n,k=sin((a+b)*.5)
    for(let j=1;j<rows.length;j++){
      const c=k<-.31?d.breast:(j<3?d.tips:d.plume)
      const tint=scale(c,.82+.16*k+.158*cos(a+1.45)+.058*j/rows.length)
      s.quad(ring(rows[j-1],a),ring(rows[j-1],b),ring(rows[j],b),ring(rows[j],a),tint)
    }
  }
  if(tier===0)return
  // Enamel breastplate and the cords supporting the pendant jewel.
  const pendant=[0,.336,z-.104]
  for(const side of signs){
    let prev=[.214*side,.136,z+.046]
    const count=tier===3?7:4
    for(let i=1;i<=count;i++){
      const t=i/count
      const p=[.232*side*(1-t),.136+.198*sin(1.57*t),z+.046-.164*t]
      s.line(prev,p,.013,gold)
      if(tier===3)s.line(p,add(p,Z,-.033),.014,s.blue?lemon:d.enamel)
      prev=p
    }
  }
  inset(s,pendant,X,Z,.079,.085,gold,10)
  inset(s,add(pendant,Y,.004),X,Z,.048,.058,d.red,8)
  s.line(offset(pendant,0,.014,-.015),offset(pendant,0,.014,.019),.019,lemon)
  if(tier>=2){
    s.halo(add(pendant,Y,.028),.089,lemon,.167+.15*s.pulse)
    // Consecutive rows overlap like the scales on a repoussé chest guard.
    for(const e of signs){
      const n=tier===3?7:4
      for(let i=0;i<n;i++){
        const u=i/n,t=-1.37+1.96*u
        const o=[.288*cos(t)*e,-.013-.36*sin(t),z+.017-.023*u]
        const down=[o[0]*.768,o[1]*.766-.046,z-.238+.019*sin(t*3)]
        const wide=[.87*e*sin(t),.946*cos(t),.176]
        const path=[.029*cos(t)*e,-.047*sin(t),.018]
        vane(s,o,down,wide,path,tier===3?.084:.135,d.breast,s.blue?d.silk:ivory,null)
        s.line(blend(o,down,.724),down,.0039,gold)
      }
      if(tier===3){
        const tip=offset(pendant,e*.11,.005,.043)
        const knot=offset(pendant,e*.174,-.041,.122)
        const tail=offset(pendant,e*.048,.011,-.097)
        s.quad(pendant,knot,tip,tail,d.red)
        s.line(knot,tip,.006,lemon);s.line(tip,tail,.005,gold)
      }
    }
    const point=(a,r)=>add(add(pendant,X,cos(a)*r),Z,sin(a)*r)
    for(let i=0;i<5;i++){
      const a=i*tau/5+1.571
      const p=(b,r)=>add(point(b,r),Y,.021)
      s.quad(p(a,.008),p(a-.469,.038),p(a,.055),p(a+.469,.038),i%2?milk:paper)
    }
  }
}

// The nape follows the movement of the upper neck. Build rings normal to
// its tangent, so a deep bow never flattens the throat or detaches the bill.
function neck(s){
  const {tier,turn,z,blue,dye:d}=s
  const bow=s.motion*(.044*sin(s.b/4)-.051*s.lightUp)
  const path=t=>[.559*sin(turn)*t*t+.076*sin(tau*t)*turn,.214+.364*t+.157*sin(tau*t)-.086*abs(turn)*t*t,
    z+.025+(.878+bow-(blue?.041:0))*t]
  const steps=[4,5,8,13][tier],sides=[5,7,10,14][tier]
  let previous
  for(let j=0;j<=steps;j++){
    const t=j/steps,o=path(t),a=turn*t
    const r=.079+.082*(1-t)**3+.017*t**4
    const along=unit(sub(path(t+.01),path(t-.01)))
    const front=unit(cross(along,[cos(a),-sin(a),0])),right=cross(front,along)
    const row=[]
    for(let i=0;i<sides;i++){
      const phi=tau*i/sides
      row.push(add(add(o,front,r*cos(phi)),right,r*.985*sin(phi)))
    }
    if(previous)for(let i=0;i<sides;i++){
      const k=(i+1)%sides,lit=cos(tau*(i+.5)/sides)
      const edge=t>.55?.645:.822
      const color=blue?(lit<-.3?d.silk:lit>.88?d.tips:d.red):lit>edge?charcoal:ivory
      const tint=scale(color,.941-.094*lit+.09*sin(i*2.71))
      s.quad(previous[i],previous[k],row[k],row[i],tint)
      if(tier>=2){
        if(abs(cos(tau*i/sides)-.70)<.184)s.line(previous[i],row[i],.0059,gold)
        if(j===2||j===3)s.line(row[i],row[k],j===2?.011:.007,j===2?d.red:lemon)
        if(j===2&&tier===3){
          const tip=offset(blend(row[i],row[k],.5),.008*sin(tau*i/sides),.014*lit,-.043)
          s.tri(row[i],row[k],tip,i%2?gold:d.enamel)
        }
      }
    }
    previous=row
  }
  const angle=turn*1.28
  const tilt=-.038+bow*2+.07*s.stop
  const x=[cos(angle),-sin(angle),0],y=[sin(angle)*cos(tilt),cos(angle)*cos(tilt),sin(tilt)]
  const up=cross(x,y),center=path(1)
  return {x,y,up,at:(u,v,h)=>add(add(add(center,x,u),y,v),up,h)}
}

function head(s,h){
  const {tier,blue,dye:d}=s
  const {at,x,y,up}=h
  const axes=[x,y,up],n=[6,8,11,16][tier]
  pearl(s,at(0,0,0),[.135,.182,.136],blue?d.plume:ivory,n,axes,[3,4,6,9][tier])
  if(!blue){
    pearl(s,at(0,-.018,.097),[.113,.133,.067],scarlet,n,axes,tier?4:2)
  }else{
    const m=tier<2?3:5
    for(let i=0;i<m;i++){
      const t=2*i/(m-1)-1
      const root=at(.059*t,-.074,.063)
      const tip=at(.189*t,-.333+.069*abs(t),.294-.125*abs(t)+.031*s.flap*s.motion)
      if(tier<2)s.tri(root,at(.067*t,-.168,.206),tip,i===1?d.silk:gold)
      else{
        vane(s,root,tip,x,scale(up,.024),.031,i%2?d.silk:gold,d.edge,copper)
        inset(s,tip,x,up,.023,.034,d.fire,7)
        s.halo(tip,.067,d.fire,.173+.169*s.lightUp)
      }
    }
  }
  const lift=.003+.009*s.motion*s.pulse+.026*s.lightUp
  const tip=at(0,blue?.326:.492,-.012)
  for(const e of signs){
    const base=at(e*.079,.113,-.017),ridge=at(0,.118,blue?.091:.05)
    const edge=at(e*.026,blue?.277:.393,-.013)
    const bridge=at(0,blue?.268:.393,blue?.064:.003)
    s.quad(base,ridge,bridge,edge,e<0?lemon:gold)
    s.tri(bridge,edge,tip,gold)
    s.tri(base,edge,at(0,.117,-.018),copper)
    const jaw=at(e*.073,.119,-.026)
    const lower=at(0,blue?.301:.485,-.019-lift)
    s.tri(jaw,at(0,.109,-.078),lower,blue?gold:charcoal)
    s.tri(jaw,lower,at(0,.117,-.023),copper)
    const cheek=at(.111*e,.039,.008)
    const eye=u=>add(cheek,x,e*(.026+u))
    if(tier===0){
      inset(s,eye(0),y,up,.036,.031,black,5)
      continue
    }
    inset(s,add(eye(-.004),y,-.008),y,up,.077,.048,d.tips,n)
    s.tri(eye(-.003),at(e*.105,.103,-.031),at(e*.079,.14,.018),d.tips)
    const blink=1-.917*abs(sin(.798*s.wind))**96
    inset(s,eye(0),y,up,.048,.041*blink,copper,n)
    inset(s,eye(.004),y,up,.037,.034*blink,black,n)
    inset(s,add(add(eye(.008),y,.011),up,.009*blink),y,up,.011,.012*blink,milk,6)
    if(tier<2)continue
    s.line(at(e*.122,.076,.057),at(e*.129,-.041,.062),.006,blue?lemon:ink)
    s.line(at(e*.129,-.041,.062),at(e*.12,-.15,.036),.005,gold)
    if(blue)for(let i=0;i<3;i++){
      const a=at(.121*e,-.018,-.028-i*.012),b=at(.087*e,-.227+.039*i,.021-i*.05)
      s.tri(a,at(.137*e,-.104,-.029-i*.024),b,i?d.tips:d.silk)
    }
  }
  if(tier>1)s.halo(tip,.068,lemon,.135+.369*s.lightUp)
}

function wing(s,e){
  const {tier,blue,dye:d,z,spread,flap,motion}=s
  const rise=.857+motion*(.202*flap+.048*s.arch+.027*sin(s.b/2+e*.21))
  const start=[e*.177,.117,z+.006]
  const elbow=[e*(.27+.168*spread),-.045,z+.31+.113*flap*motion]
  const wrist=[e*(.161+.451*spread),.083,z+rise*.646]
  const hinge=t=>t<.53?blend(wrist,elbow,t/.53):blend(elbow,start,(t-.53)/.47)
  const tip=t=>[
    e*(.183+(spread-.183)*(1-.047*t-.596*t*t)),
    -.012-.866*t+.048*sin(PI*t),
    z+.081+rise*(1-t)**1.773-.113*t+.017*motion*sin(s.b/2-2*t)]
  const n=[5,7,9,12][tier]
  for(let i=0;i<n;i++){
    const t=i/(n-1),p=tip(t),q=hinge(t)
    const wide=unit([e*(.142+.669*t),.586,.79-.64*t])
    const curve=[e*.021,.079,.048+.029*t]
    const light=scale(d.breast,.833+.124*cos(i*2.56))
    const tint=blue?i%2?d.silk:d.plume:light
    const r=[.316,.227,.182,.144][tier]
    vane(s,q,p,wide,curve,r,tint,blue?(i%2===0?d.edge:d.tips):d.tips,tier===3?gold:null)
    if(i%2===0&&tier>1){
      s.halo(p,.114,d.jewel,.091+.182*s.stop+.494*s.lightUp)
      if(tier===3)s.line(p,offset(p,-.032*e,.012,-.019),.01,gold)
    }
    // Gaps between steel pins are backed by a continuous silk web.
    const u=(i+.5)/n
    const a=hinge(i/n),b=hinge((i+1)/n)
    s.quad(a,b,blend(b,tip((i+1)/n),.596),blend(a,tip(i/n),.596),d.plume)
    if(tier===0)continue
    const root=offset(hinge(u),-.047*e,.021,.011)
    const end=offset(blend(root,tip(u),.591+.034*cos(i*2.6)),0,.114,.019)
    vane(s,root,end,wide,[0,.108,.034],r*.857,blue?d.silk:ivory,i%2?d.plume:d.edge,gold)
  }
  // The leading edge has a pair of hinged spars with revolving brass pins.
  for(const [a,b] of [[start,elbow],[elbow,wrist],[wrist,tip(0)]]){
    if(tier<2)s.line(a,b,.027,gold)
    else{
      rod(s,a,b,.044,.035,copper,6)
      s.line(offset(a,0,.027,.024),offset(b,0,.027,.024),.009,lemon)
      if(tier===3)s.line(offset(a,0,-.031,.02),offset(b,0,-.031,.02),.008,gold)
    }
  }
  if(!tier)return
  if(tier>=2){
    // The outer case shields the spar where it enters the shoulder.
    const h=blend(start,elbow,.22)
    pearl(s,h,[.088,.109,.097],d.plume,tier===3?9:6,null,tier===3?5:3)
    rod(s,start,elbow,.066,.048,d.breast,tier===3?10:6)
    // The cross-pin extends through both cheeks of the hinge.
    rod(s,add(elbow,Y,-.122),add(elbow,Y,.122),.082,.082,copper,tier===3?10:6)
    for(const end of signs){
      const post=add(elbow,Y,.115*end)
      const link=add(elbow,Y,.056*end)
      rod(s,post,link,.109,.081,d.wood,tier===3?12:7)
    }
  }else s.line(add(elbow,Y,-.106),add(elbow,Y,.106),.071,gold)
  for(const end of signs){
    const o=y=>offset(elbow,0,end*y,0)
    const n=tier>=2?12:7
    inset(s,o(.12),X,Z,.108,.108,gold,n)
    inset(s,o(.125),X,Z,.084,.084,d.red,n)
    if(tier>=2){
      for(let j=0;j<6;j++){
        const a=j*tau/6+.5*motion*flap*e
        const p=(r,u)=>offset(o(.133),r*cos(u),0,r*sin(u))
        s.quad(o(.141),p(.051,a-.36),p(.086,a),p(.051,a+.36),j%2?gold:d.edge)
      }
      inset(s,o(.147),X,Z,.031,.031,lemon,n)
      if(tier===3)for(let i=0;i<8;i++){
        const a=tau*i/8+.193
        const p=offset(o(.129),.094*cos(a),0,.094*sin(a))
        s.line(p,add(p,Y,end*.017),.006,lemon)
      }
    }
  }
  if(tier>=2){
    const root=offset(elbow,.012*e,.111,-.077)
    const u=.046*s.motion*sin(2.58*s.wind+e*1.53)
    const tip=offset(root,u,-.019*s.speed,-.166)
    s.line(root,tip,.0056,gold)
    for(const side of signs){
      s.tri(tip,offset(tip,.03*side,0,-.048),offset(tip,0,0,-.091),side<0?gold:d.enamel)
      s.tri(tip,offset(tip,0,.026*side,-.048),offset(tip,0,0,-.091),side<0?copper:d.red)
    }
    s.line(offset(tip,0,0,-.086),offset(tip,0,0,-.12),.014,lemon)
    s.halo(offset(tip,0,0,-.121),.107,d.jewel,.26+.36*s.lightUp)
  }
}

function tail(s){
  const {tier,blue,dye:d,z}=s
  const n=[3,5,7,11][tier]
  const flare=.476+.461*s.open
  for(let i=0;i<n;i++){
    const t=i*2/(n-1)-1,a=t*1.468
    const root=[.08*t,-.273,z-.037]
    const tail=[.374*t,-1.084+.203*t*t,z+.037+.134*t*t+.074*s.motion*cos(s.b/4+t)]
    const quill=[flare*sin(a),-1.022+.135*t*t,z+.052+(.603+.176*s.open)*cos(a)]
    const wide=blue?[cos(a),0,-sin(a)]:[.969,.077*t,.158*t]
    const bend=[0,-.098,.134],tip=blue?quill:tail
    const r=[.31,.241,.174,.122][tier]*(blue?.75+.28*s.open:.697)
    vane(s,root,tip,wide,bend,r,i%2?d.tips:d.plume,blue?d.silk:d.tips,gold)
    if(tier===0)continue
    if(!blue){
      if(tier>=2){
        const up=offset(root,0,-.054,.146)
        const pennant=offset(blend(root,tip,.668),0,-.102,.253)
        vane(s,up,pennant,wide,[0,-.093,.083],r*.819,ivory,i%2?paper:d.plume,gold)
      }
      continue
    }
    // Concentric enamel eyes are visible from the rear of the blue float.
    const o=offset(blend(root,tip,.773),0,-.087,.093)
    const axis=unit(sub(tip,root)),size=r*.674
    inset(s,o,wide,axis,size,.119,gold,tier===3?11:7)
    inset(s,add(o,Y,-.008),wide,axis,size*.793,.089,d.tips,8)
    if(tier>1){
      inset(s,add(o,Y,-.014),wide,axis,size*.528,.058,d.silk,8)
      inset(s,add(o,Y,-.018),wide,axis,size*.312,.021,milk,6)
      s.halo(o,.152,d.fire,.088+.232*s.lightUp)
    }
  }
  if(tier>=2){
    // A pair of curled brocade ribbons hangs below the tail fan.
    for(const e of signs){
      const pt=(t,v)=>[e*(.091+.184*sin(4.17*t)+.017*cos(s.wind+t*4))+v*.033,
        -.423-.552*t+.049*sin(s.wind*1.67+e)*t*s.motion,
        z+.01+.039*sin(5.3*t)-.359*t*t+v*.014*sin(4*t)]
      const count=tier===3?12:7
      for(let i=0;i<count;i++){
        const u=i/count,v=(i+1)/count
        s.quad(pt(u,-1),pt(v,-1),pt(v,1),pt(u,1),i%2?d.red:d.enamel)
        s.line(pt(u,1),pt(v,1),.0054,gold)
      }
      const tip=pt(1,0)
      s.line(tip,add(tip,Z,-.062),.021,gold)
      s.halo(add(tip,Z,-.047),.09,d.fire,.238+.181*s.lightUp)
    }
  }
}

export function automaton(s){
  feet(s)
  body(s)
  const h=neck(s)
  head(s,h)
  for(const side of signs)wing(s,side)
  tail(s)
}
