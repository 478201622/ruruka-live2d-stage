// Carved rocking horses. Tangent +X is the direction of travel. Each
// side of a mount is dressed, so the rear pair also read in profile.
import {add,sub,unit,blend} from '../sim.js'
import {cross} from '../ornaments.js'
import {rod,star,tau,Z} from './stagecraft.js'
import {lathe,scale} from './pavilions.js'
import {ink,leather,brass,gold,milk,ivory,glint,blush,carve,oval,plume,crest} from './carousel-craft.js'

const {cos,sin}=Math
const sides=[1,-1]

function trunk(s,h,coat){
  const {at,out,x,z}=h
  const body=([u,w,r,d])=>r?[at(u,0,w),scale(out,r),scale(z,d)]:[at(u,0,w)]
  const neck=([u,w,r,d])=>r?[at(u,0,w),scale(out,r),scale(x,-d)]:[at(u,0,w)]
  if(s.far){
    carve(s,[[-.223,.025],[-.151,.018,.09,.107],[.108,.009,.074,.088],[.192,.022]].map(body),coat,5)
    rod(s,at(.094,0,.043),at(.196,0,.247),.085,.052,coat,4)
    rod(s,h.head(-.028,0,.022),h.head(.156,0,-.076),.067,.039,coat,5)
    return
  }
  const rows=s.full?[[-.219,.022],[-.208,.024,.053,.069],[-.179,.026,.081,.099],
    [-.133,.023,.094,.114],[-.081,.009,.088,.103],[-.024,.003,.085,.097],
    [.031,.003,.083,.101],[.106,.012,.083,.101],[.151,.021,.071,.089],
    [.178,.032,.043,.062],[.187,.047]]:[[-.219,.022],[-.153,.023,.092,.117],
    [-.044,.003,.087,.098],[.088,.013,.089,.109],[.15,.021,.069,.089],[.191,.052]]
  carve(s,rows.map(body),coat,s.full?14:8)
  const arch=s.full?[[.103,-.052],[.103,.009,.073,.075],[.103,.074,.071,.081],
    [.117,.14,.058,.069],[.14,.193,.049,.061],[.16,.236,.045,.057],
    [.177,.265,.039,.042],[.189,.281]]:[[.108,-.042],[.103,.048,.076,.083],
    [.129,.163,.058,.067],[.164,.238,.047,.058],[.184,.283]]
  carve(s,arch.map(neck),coat,s.full?12:7)
}

function head(s,h,coat,hair){
  const {head,out,x,z}=h
  const px=unit(sub(head(1,0,0),head(0,0,0))),pz=unit(sub(head(0,0,1),head(0,0,0)))
  const brow=([u,w,r,d])=>r?[head(u,0,w),scale(out,r),scale(pz,d)]:[head(u,0,w)]
  if(!s.far){
    const face=s.full?[[-.038,.024],[-.021,.01,.044,.06],[.012,.003,.061,.078],
      [.042,.001,.064,.077],[.063,-.003,.057,.067],[.081,-.017,.047,.052],
      [.112,-.043,.039,.046],[.143,-.072,.042,.042],[.162,-.079,.039,.038],
      [.174,-.083,.022,.03],[.178,-.086]]:[[-.041,.025],[.009,.01,.062,.078],
      [.047,0,.064,.078],[.111,-.042,.04,.043],[.152,-.074,.044,.043],[.178,-.087]]
    carve(s,face.map(brow),coat,s.full?12:7)
  }
  for(const e of sides){
    const at=(u,v,w)=>head(u,e*v,w)
    const ear=[at(.009,.027,.049),at(-.004,.028,.098),at(.014,.033,.137)]
    if(s.far){
      s.tri(ear[0],at(-.029,.029,.05),ear[2],coat)
      oval(s,at(.043,.065,.014),x,z,.014,.014,ink,5)
      continue
    }
    carve(s,[[ear[0],scale(out,.017),scale(px,.019)],[ear[1],scale(out,.013),scale(px,.018)],
      [ear[2]]],coat,s.full?7:4)
    s.tri(at(-.015,.044,.087),at(.012,.044,.091),at(.014,.036,.127),blush)
    if(s.full)s.line(at(.001,.048,.067),at(-.018,.045,.085),.0039,hair)
    // Lacquer eyes with raised gold sockets, brown rim and catchlights.
    if(s.full){
      oval(s,at(.045,.0635,.016),px,pz,.021,.0187,brass,13)
      oval(s,at(.045,.0645,.015),px,pz,.019,.0163,milk,13)
    }
    oval(s,at(.047,.0655,.016),px,pz,.0156,.0151,ink,s.full?14:8)
    oval(s,at(.051,.0666,.021),px,pz,.0052,.0052,glint,s.full?7:5)
    oval(s,at(.15,.041,-.067),px,pz,.0098,.0064,leather,s.full?10:6)
    if(s.full)oval(s,at(.146,.042,-.064),px,pz,.003,.002,milk,6)
    if(s.full){
      oval(s,at(.042,.0666,.009),px,pz,.0033,.0023,gold,6)
      s.line(at(.027,.057,.04),at(.051,.056,.042),.0028,hair)
      s.line(at(.126,.037,-.079),at(.137,.038,-.092),.0023,leather)
      s.line(at(.137,.038,-.092),at(.155,.036,-.098),.0026,leather)
      s.line(at(.155,.036,-.098),at(.174,.02,-.098),.0021,leather)
    }
  }
  if(!s.far){
    const lock=[[0,.082],[.044,.084],[.077,.049],[.088,.018]]
    plume(s,lock.map(([u,w],i)=>head(u,.013*i,w)),pz,[.012,.03,.02,.001],.54,hair,scale(hair,1.56))
  }
}

function leg(s,h,links,fore,coat,side){
  const [root,joint,knee,ankle,hoof]=links
  const strip=(a,b,c,w,d)=>[b,scale(h.out,w),scale(unit(cross(sub(c,a),h.out)),d)]
  if(s.far){
    const mid=blend(knee,ankle,.91)
    rod(s,root,knee,.041,.023,coat,4);s.line(knee,mid,.018,coat);s.line(mid,hoof,.022,ink)
    return
  }
  const upper=fore?.041:.056
  const top=add(root,h.z,.04),bottom=blend(ankle,hoof,.72)
  const pin=blend(joint,knee,.47)
  const shin=blend(knee,ankle,.44),fetlock=blend(ankle,hoof,.24)
  // Forearm, knee and cannon taper differently from hind thigh and hock.
  const rows=[strip(top,top,joint,.036,upper),strip(top,root,joint,.041,upper*1.191),
    strip(root,joint,knee,.032,upper*.801)]
  if(s.full)rows.push(strip(joint,pin,knee,.023,upper*.512))
  rows.push(strip(joint,knee,ankle,.019,.024),
    strip(knee,shin,ankle,.014,.014),strip(knee,ankle,hoof,.019,.022),
    strip(ankle,bottom,hoof,.014,.015))
  carve(s,rows,coat,s.full?8:5)
  const edge=blend(ankle,hoof,.585)
  const foot=add(hoof,h.x,.005)
  carve(s,[strip(ankle,edge,foot,.019,.02),strip(edge,foot,foot,.023,.03),
    [add(foot,h.z,-.006)]],ink,s.full?8:5)
  if(s.full){
    const bearing=add(knee,h.out,.0193*side)
    oval(s,bearing,h.x,h.z,.012,.012,brass,9)
    oval(s,add(bearing,h.out,.001*side),h.x,h.z,.007,.007,milk,7)
    rod(s,blend(shin,ankle,.12),blend(shin,ankle,.69),.0177,.0201,ivory,8)
    rod(s,blend(fetlock,ankle,.45),blend(ankle,hoof,.521),.021,.019,gold,7)
  }
}

function mane(s,h,hair,foil){
  const {at,out}=h,wave=.029*h.step+.022*h.flutter
  const tail=([x,w,r,d],i)=>r?[at(x,i*i*.0012*h.flutter,w),scale(out,r),scale(h.z,d)]:
    [at(x,.055*h.flutter,w)]
  if(s.far){
    const a=at(-.17,0,.055),b=at(-.317,0,.012+wave),c=at(-.393,0,-.143+wave)
    rod(s,a,b,.035,.043,hair,4);rod(s,b,c,.043,.008,hair,4)
    s.line(at(.142,0,.263),at(.031,0,.088),.029,hair)
    return
  }
  const plumeRows=[[-.153,.048,.022,.032],[-.219,.063,.026,.037],[-.261,.061,.034,.052],
    [-.303,.017+.29*wave,.035,.064],[-.331,-.041+.58*wave,.034,.062],
    [-.352,-.096+wave,.029,.044],[-.381,-.13+wave,.021,.027],[-.426,-.125+wave]]
  const rows=s.full?plumeRows:plumeRows.filter((v,i)=>i!==1&&i!==4&&i!==6)
  carve(s,rows.map(tail),hair,s.full?9:6)
  if(s.full){
    const knot=at(-.218,0,.065)
    const axis=at(-.234,0,.066)
    rod(s,knot,axis,.04,.043,gold,10)
    rod(s,add(knot,h.x,-.005),add(axis,h.x,.005),.042,.044,s.dye.trim,10)
  }
  for(const e of sides){
    const normal=scale(out,e),path=(x,y,w)=>at(x,y*e,w)
    if(s.full){
      for(let i=0;i<3;i++){
        const fall=(i-1)*.033
        const points=[path(-.226,.023,.068),path(-.253,.034,.062+fall),
          at(-.296,.012*h.flutter+.034*e,.017+wave*.284+fall),
          at(-.34-.01*i,.026*h.flutter+.034*e,-.052+wave*.58+fall),
          at(-.38-.011*i,.045*h.flutter+.017*e,-.119+wave+fall),
          at(-.399-.016*i,.052*h.flutter+.012*e,-.101+wave+fall)]
        plume(s,points,normal,[.009,.014,.018,.022,.016,.001],.55,i===1?foil:hair,
          i===1?hair:scale(foil,.758))
      }
    }
    const comb=[[.192,.289],[.149,.271],[.116,.238],[.087,.196],[.064,.153],[.033,.101]]
    const bed=comb.map(([u,w])=>path(u-.014,.034,w+.002))
    plume(s,bed,normal,[.019,.028,.033,.031,.023,.011],.37,hair,hair)
    const count=s.full?5:3
    for(let i=0;i<count;i++){
      const j=s.full?i:i*2,[x,z]=comb[j],[u,w]=comb[j+1]
      const fly=wave*(.38+.06*j)
      const points=[path(x,.021,z-.007),path((x+u)/2-.013,.046,z+.01),
        path(u-.037,.058,w+.027+fly),path(u-.062,.058,w-.006+fly),
        path(u-.086,.031,w+.005+fly)]
      plume(s,points,normal,[.018,.034,.025,.014,.001],.69,hair,j%2?scale(hair,1.37):foil)
    }
  }
}


function tack(s,h,cloth){
  const {head,out,at,x,z}=h
  const tone=h.j===2?s.dye.jewel:s.dye.bright
  if(s.far){
    for(const e of sides){
      const a=at(.047,.089*e,-.04),b=at(-.082,.089*e,-.042)
      s.quad(at(-.101,.089*e,.072),at(.06,.089*e,.078),a,b,tone)
      s.line(a,b,.0074,gold)
    }
    return
  }
  const n=s.full?10:6
  const a=j=>tau*j/n
  for(const e of sides){
    const mark=(u,v,w)=>at(u,v*e,w)
    // Caparison edged in gilt. The hem and its little pendants follow
    // the arc of the barrel as the mount pitches.
    let prev
    for(let j=0;j<=n;j++){
      const u=j/n,p=-.118+.201*u
      const hem=-.023-.045*sin(Math.PI*u)**2
      const crown=.108+.025*cos(a(j))
      const pts=[mark(p,0,crown),mark(p,.069,.077+.007*cos(a(j))),
        mark(p,.097,.034),mark(p,.096,hem+.013),mark(p,.096,hem)]
      if(prev)for(let k=0;k<4;k++)
        s.quad(prev[k],pts[k],pts[k+1],prev[k+1],[tone,cloth,cloth,gold][k])
      if(!j||j===n)for(let k=0;k<4;k++)s.line(pts[k],pts[k+1],.0042,gold)
      prev=pts
    }
    if(s.full){
      oval(s,mark(-.043,.098,.006),x,z,.042,.041,tone,14)
      oval(s,mark(-.043,.1,.006),x,z,.036,.036,cloth,14)
      crest(s,mark(-.043,.102,.006),x,z,.032,milk)
      for(let i=0;i<5;i++){
        const u=i/4
        const start=mark(-.118+.201*u,.095,-.023-.045*sin(Math.PI*u)**2)
        const end=add(add(start,x,-.008*h.step),z,-.022)
        s.line(start,end,.0035,milk)
        oval(s,end,x,z,.005,.006,gold,5)
      }
    }
    // Leather saddle, toe loop, chest strap and reins with brass bit.
    const p=mark(.031,.107,-.079),q=mark(.061,.107,-.074)
    s.line(mark(.015,.107,.054),p,.0047,leather)
    s.line(mark(.015,.107,.054),q,.0047,leather)
    s.line(p,q,.005,gold)
    if(s.full){
      oval(s,mark(.015,.108,.054),x,z,.011,.011,brass,8)
      oval(s,mark(.015,.109,.054),x,z,.006,.006,milk,6)
      s.line(mark(.022,.107,-.016),p,.0038,gold)
      s.line(mark(.039,.107,-.016),q,.0038,gold)
    }
    const band=[mark(.058,.089,.048),mark(.121,.087,-.003),mark(.175,.052,.016),mark(.193,0,.039)]
    for(let j=1;j<band.length;j++)s.line(band[j-1],band[j],.009,cloth)
    oval(s,mark(.123,.089,-.001),x,z,.011,.011,milk,8)
    const cheek=(u,v,w)=>head(u,e*v,w)
    const bit=cheek(.104,.045,-.045)
    const path=[cheek(.002,0,.08),cheek(.007,.052,.049),
      cheek(.017,.064,-.002),bit,cheek(.133,.032,-.013),cheek(.135,0,-.009)]
    for(let j=1;j<path.length;j++)s.line(path[j-1],path[j],.0068,cloth)
    oval(s,cheek(.016,.067,.001),x,z,.009,.01,gold,8)
    oval(s,bit,x,z,.013,.013,gold,9)
    if(s.full)oval(s,add(bit,out,.002*e),x,z,.007,.007,leather,8)
    const reins=[bit,mark(.232,.073,.126),mark(.169,.081,.11),
      mark(.096,.084,.101),mark(.042,.065,.142)]
    for(let j=1;j<reins.length;j++){
      s.line(reins[j-1],reins[j],.0048,leather)
      if(s.full)s.line(add(reins[j-1],z,.003),add(reins[j],z,.003),.0019,gold)
    }
  }
  const saddle=([x,w,r,d])=>[at(x,0,w),scale(out,r),scale(z,d)]
  carve(s,[[-.114,.123,.066,.011],[-.096,.122,.071,.036],[-.065,.113,.067,.016],
    [-.013,.104,.067,.014],[.039,.118,.069,.018],[.051,.131,.068,.024],
    [.065,.132,.062,.012]].map(saddle),leather,s.full?9:5)
  rod(s,at(.041,-.066,.152),at(.041,.066,.152),.009,.009,gold,6)
}

function wings(s,h){
  const {out,at}=h,k=s.wing
  if(k<=.002)return
  // Fan the vanes about a brass pivot on each shoulder. A small rocking
  // motion runs down the fan after it opens.
  for(const side of sides){
    const normal=scale(out,side),count=s.far?3:s.full?8:5
    const sweep=1-k,fold=sweep*1.051
    const wing=(u,d,w)=>at(.081+k*(u*cos(fold)-w*sin(fold)),
      side*(.074+k*d),.051+k*(w*cos(fold)+u*sin(fold)))
    for(let j=0;j<count;j++){
      const t=j/(count-1)
      const flick=.034*h.step+.019*h.flutter+.023*s.stars
      const u=-.346+.146*t-.046*sin(Math.PI*t)
      const w=.252+.018*sin(3.1*t)-.302*t+flick*(1-.638*t)
      const d=.093+.012*t+.021*h.beat
      const start=wing(.002,.002,.006)
      const tip=wing(u,d,w)
      if(s.far){
        s.tri(start,tip,add(wing(u,d,w-.08),h.z,.003),j===1?milk:gold)
        continue
      }
      const shaft=[start,wing(.241*u,.29*d,.34*w+.035),wing(.491*u,.631*d,.591*w+.008),
        wing(.783*u,.893*d,.688*w-.009),wing(.913*u,.978*d,.832*w-.011),tip]
      const r=k*(.031+.006*t)
      plume(s,shaft,normal,[.023*k,r*1.016,r*1.147,r*1.104,r*.663,.001*k],.675,
        j%2?ivory:s.dye.light,milk)
      if(s.full){
        const ridge=[0,.753,.823,.812,.491,.032]
        for(let i=2;i<6;i++){
          s.line(add(shaft[i-1],normal,r*ridge[i-1]),add(shaft[i],normal,r*ridge[i]),.0023*k,gold)
        }
      }
    }
    if(!s.far){
      for(let j=0;j<4;j++){
        const u=-.178+.023*j
        const points=[wing(-.003,.024,.005),wing(u*.407,.078,.088-j*.017),
          wing(u*.743,.107,.127-j*.037),wing(u,.119,.147-j*.046)]
        plume(s,points,normal,[.02*k,.032*k,.023*k,.001*k],.413,
          j%2?gold:milk,j%2?s.dye.light:gold)
      }
      const pin=wing(-.036,.112,.031)
      rod(s,wing(-.036,-.007,.031),pin,.029*k,.041*k,brass,s.full?11:6)
      oval(s,pin,h.x,h.z,.042*k,.041*k,gold,s.full?12:6)
      oval(s,add(pin,normal,.002),h.x,h.z,.032*k,.031*k,s.dye.jewel,s.full?10:5)
      if(s.full)star(s,add(pin,normal,.003),.024*k,milk,1,.22,.416,5,[h.x,h.z])
    }
  }
  if(s.far||s.stars<.002)return
  const glow=s.stars*(s.calm?.5:1)
  s.sparks.push(()=>{
    const n=s.full?7:4
    for(let i=0;i<n;i++){
      const u=tau*i/n+h.j*.54+.413*s.wind
      const at=a=>h.at(.324*cos(a),.137+.018*sin(3*a),.304*sin(a)-.048)
      const p=at(u)
      const r=(i%2?.035:.053)*glow
      star(s,p,r,glint,glow,.238+.561*h.step,.186,4,[h.x,h.z])
      s.halo(p,r*2.16,gold,.673*glow)
      if(!s.calm&&s.full){
        s.line(p,at(u-.082),.0024*glow,gold,.476*glow)
        s.line(at(u-.082),at(u-.217),.0016*glow,gold,.227*glow)
      }
    }
  })
}

function shaft(s,h){
  const [x,y,z]=h.center
  if(s.far){
    s.line([x,y,.445],[x,y,1.754],.015,gold)
    return
  }
  const n=s.full?10:6
  const rows=[[.044,.451,gold],[.034,.493,brass],[.017,.519,gold],[.017,1.615,brass],[.05,1.666]]
  lathe(s,x,y,rows,n)
  const trims=[[.023,z+.127,brass],[.024,z+.159,gold],[.032,z+.168,s.dye.bright],
    [.031,z+.193,gold],[.023,z+.205]]
  lathe(s,x,y,trims,n)
  if(!s.full)return
  let last
  for(let i=0;i<=80;i++){
    const a=tau*i/10+h.angle,p=[x+.0175*cos(a),y+.0175*sin(a),.508+i*.014]
    if(last)s.line(last,p,.0057,brass)
    last=p
  }
}

export function paintPony(s,h){
  const [coat,hair,foil]=s.dye.ponies[h.j]
  shaft(s,h)
  trunk(s,h,coat)
  for(const [i,links] of h.legs.entries())leg(s,h,links,i<2,coat,i%2?-1:1)
  head(s,h,coat,hair)
  mane(s,h,hair,foil)
  tack(s,h,h.j===1?s.dye.jewel:s.dye.trim)
  wings(s,h)
}
