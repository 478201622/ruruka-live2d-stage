import {sharePose} from './sight.js'
import {add,sub,unit,blend,mix,random,smooth,clamp} from '../sim.js'
import {cross,times} from '../ornaments.js'
import {space,gate,tau,Z,pearl,star,wave,gold,sea,ice,milk,lilac,sakura} from './stagecraft.js'
const {PI,sin,cos,exp,sqrt,abs,floor,min,max}=Math
const deep=[.022,.063,.283],blue=[.032,.25,.95],turquoise=[.02,1.21,1.8]
const opal=[.89,1.97,2.46],line=[.021,.028,.105],petrol=[.028,.097,.24]
const bell=(t,m,r)=>exp(-((t-m)**2)/(r*r))

// Constant length articulated centreline. Bend propagates from the shoulder
// to the flukes. Ribs and fins use the local tangent, not the camera axes.
export function spine(c){
  const t=c.time,b=c.beat||0,running=c.playing?gate(b,0,3,45,48):0
  const k=c.calm?.42:1
  const leap=bell(b,41.55,3)*running,breach=bell(b,7.98,2.44)*running
  const splash=bell(b,20,2.71)*running,dip=bell(b,15.2,2.28)*running
  const roll=bell(b,31.8,3.1)*running
  const travel=t*.74+.412*sin(b*.51)*running
  const x=.32*sin(t*.61)-.96*sin(b*.33)*running*k
  const y=.36*sin(t*.44)+running*(.37+.9*cos(b*.37))*k
  const z=1.32+.164*sin(t*1.09)+k*(.88*breach+.57*splash+.89*roll+2.01*leap-1.05*dip)
  const pitch=k*(-.054-.104*sin(t*1.22)+running*(-.186*bell(b,6,2)+.24*bell(b,11,2.3)
    +.36*dip-.26*splash-.28*roll-.42*bell(b,38.7,2.53)+.42*bell(b,44,2)))
  const yaw=.119+.168*cos(t*.53)+k*running*.45*sin((b-3)*.302)
  const bank=.071+sin(t*.84)*.146+k*running*(.187*roll+.117*leap+.1*sin(b*.59))
  const N=32,bones=new Array(N+1),frame=new Array(N+1)
  bones[13]=[x-.38,y,z]
  for(let j=0;j<=N;j++){
    const u=j/N
    const a=yaw+.052*sin(travel*1.61-5*u)+.18*sin(travel*1.17-u*4.36)*u*u
    const p=pitch+(.078+.63*smooth((u-.37)/.63))*sin(travel*1.98-6.76*u)*k+.228*smooth((u-.6)/.4)
    const h=bank-.14*cos(travel*1.63-4*u)
    const A=[cos(a)*cos(p),sin(a)*cos(p),sin(p)]
    const B=[-sin(a),cos(a),0],C=cross(A,B)
    const Y=add(times(B,cos(h)),C,sin(h))
    frame[j]=[A,Y,cross(A,Y)]
  }
  for(let j=14;j<=N;j++)bones[j]=add(bones[j-1],frame[j][0],7.32/N)
  for(let j=12;j>=0;j--)bones[j]=add(bones[j+1],frame[j+1][0],-7.32/N)
  function pos(u,y=0,z=0,x=0){
    const j=clamp(u*N,0,N),i=min(N-1,floor(j)),f=j-i
    const p=k=>add(add(add(bones[k],frame[k][1],y),frame[k][2],z),frame[k][0],x)
    return blend(p(i),p(i+1),f)
  }
  return {pos,bones,frame,leap,splash,roll,breach,dip,travel}
}

const sections=[
 [0,.036,.06,.099],[.012,.24,.29,.094],[.036,.428,.447,.102],[.09,.638,.641,.085],
 [.14,.793,.771,.069],[.218,.966,.894,.052],[.307,1.018,.947,.02],[.421,.969,.874,-.027],
 [.542,.836,.71,-.026],[.642,.662,.542,-.016],[.717,.488,.39,.003],[.778,.337,.303,.023],
 [.85,.226,.234,.043],[.924,.144,.169,.081],[1,.095,.117,.074]
]
function girth(u){
  let i=1
  while(i<sections.length-1&&sections[i][0]<u)i++
  const a=sections[i-1],b=sections[i],k=(u-a[0])/(b[0]-a[0])
  return [mix(a[1],b[1],k),mix(a[2],b[2],k),mix(a[3],b[3],k)]
}

function leviathan(g,at,c,body){
  const low=c.light||c.far,t=c.time,e=c.energy
  const {pos,travel,leap,roll}=body
  const v=(u,y,z,x)=>at(...pos(u,y,z,x))
  function skin(u,a,side=1,bump=0){
    const [r,h,z]=girth(u)
    return v(u,side*(r+bump)*cos(a),z+(h+bump)*sin(a))
  }
  const steps=low?10:18,detail=low?sections.map(r=>r[0]):sections.flatMap((r,i)=>i?[(r[0]+sections[i-1][0])*.5,r[0]]:[0])
  for(const side of [-1,1]){
    let prev
    for(const [i,u] of detail.entries()){
      const row=[]
      for(let j=0;j<=steps;j++){
        const a=PI*(j/steps-.5)
        row.push(skin(u,a,side))
        if(j===0||i===0)continue
        const h=sin(a-PI/steps*.47)
        const bright=.97+.094*sin(1.145*i+j*4.112)+.093*side
        const stripe=smooth((-h-.065+.133*sin(u*4.68))/.23)*(1-smooth((u-.68)*5))
        const moon=blend(turquoise,opal,smooth((-h-.15)/.7))
        const tint=blend(blue,deep,smooth(h*.93+.123))
        const crest=blend(tint,[.26,.56,1.63],smooth((h-.82)*6)*.81)
        const col=times(blend(crest,moon,stripe),bright*.86)
        const col2=times(col,.99+.095*cos(i*2.15+j*7.329))
        g.tri(prev[j-1],row[j-1],row[j],col)
        g.tri(row[j],prev[j],prev[j-1],col2)
      }
      prev=row
    }
    // Pleats on the throat curve away from the lip towards the belly.
    for(let j=0;j<(low?4:9);j++){
      const a=(j+1)/(low?5:10)
      let last
      for(let k=0;k<=17;k++){
        const u=.02+k*.03
        const q=skin(u,-.26-1.23*a-.156*sin(u*PI*2)-.45*smooth((u-.326)*4)*(1-a),side,.012)
        if(k)g.line(last,q,.008,[.086,.54,1.18])
        last=q
      }
    }
    let last
    for(let k=0;k<=18;k++){
      const u=k*.0129
      const q=skin(u,-.208-.13*sin(u*PI*3)+.291*smooth((u-.13)*10),side,.021)
      if(k)g.line(last,q,.019,line)
      last=q
    }
    const ey=skin(.255,.074,side,.019)
    const eyeAxis=body.frame[8].map(d=>at.dir(...d))
    pearl(g,ey,[.122,.055,.104],line,low?8:16,eyeAxis)
    pearl(g,add(ey,eyeAxis[1],.043*side),[.081,.036,.079],gold,low?6:12,eyeAxis)
    const pupil=add(add(ey,eyeAxis[1],.069*side),eyeAxis[0],-.014)
    pearl(g,pupil,[.052,.02,.058],petrol,8,eyeAxis)
    pearl(g,add(add(add(pupil,eyeAxis[1],.022*side),eyeAxis[0],-.014),eyeAxis[2],.022),[.021,.012,.021],milk,6,eyeAxis)
    // Long jointed pectoral flippers, with a pale leading edge and ray tips.
    let prior
    for(let j=0;j<=15;j++){
      const a=j/15
      const beat=.28*sin(t*1.63+side*.46)+.26*roll*side+.33*leap
      const w=(.38*sin((a+.02)*PI)**2+.16)*(1-a)**.52
      const fin=k=>v(.361,side*(.71+a*1.68),-.27-.88*sin(a*1.73)+beat*a*1.8+.27*k*w+.21*a*a,1.69*a+k*w-.25*sin(a*PI))
      const row=[fin(-1),fin(0),fin(1)]
      if(j){
        g.quad(prior[0],prior[1],row[1],row[0],blend(turquoise,opal,a*.83))
        g.quad(prior[1],prior[2],row[2],row[1],blend(blue,turquoise,a))
        g.line(prior[0],row[0],.0115,opal)
        if(j%2===0)g.line(row[1],row[2],.006,sea)
      }
      prior=row
    }
    // Flukes fork at a deep central notch, sweeping back at their tips.
    let old
    for(let i=0;i<=15;i++){
      const a=i/15,w=(.276*sin(PI*a)**.74+.394)*(1-a)**.54
      const point=k=>v(.93,side*(a*1.59+.004),.088+.187*sin(PI*a*.85)+.21*a*sin(travel*1.64)+.136*k*w,
        .369+.949*a**1.42+.061*sin(PI*a)+k*w)
      const row=[point(-1),point(0),point(1)]
      if(i){
        g.quad(old[0],old[1],row[1],row[0],blend(deep,turquoise,a))
        g.quad(old[1],old[2],row[2],row[1],blend(blue,opal,a*.85))
        g.line(row[0],old[0],.019,ice);g.line(row[2],old[2],.013,milk)
        if(i%2)g.line(row[1],row[2],.009,opal)
        if(i%3===0)star(g,add(row[1],Z,.019),.05,milk,1,.2,.38)
      }
      old=row
    }
  }
  const tip=v(.743,0,.848)
  for(const side of [-1,1]){
    const a=v(.59,.122*side,.559),b=v(.706,0,.571),p=v(.733,.09*side,.333)
    g.tri(a,b,tip,blue);g.tri(a,b,p,blue);g.tri(tip,p,b,ice)
    g.line(a,tip,.012,opal)
  }
  g.flush(0)
  if(c.far)return
  for(const side of [-1,1]){
    for(let k=0;k<3;k++){
      let prev
      for(let j=0;j<=34;j++){
        const u=.071+j*.023
        const a=.47+.31*k+.195*sin(u*11-1.6*k+sin(t*.94)*.192)
        const q=skin(u,a,side,.016)
        if(j&&k!==1)g.line(prev,q,.006,ice,.56)
        if(j%4===0){
          const pulse=.75+.25*sin(-t*2+j*4)
          g.glow(q,.117,opal,pulse)
          if(k===1)star(g,q,.047+.04*pulse,opal,1,t*.37,.21)
        }
        prev=q
      }
    }
    const rng=random(12)
    for(let j=0;j<(low?34:109);j++){
      const a=.14+1.32*rng(),u=.055+rng()*.781,q=skin(u,a,side,.019)
      const k=.77+.62*sin(t*2.57-23*u+j*1.55)
      g.glow(q,.022+rng()*.067,j%7===0?gold:sea,k)
    }
    const eye=skin(.25,.135,side,.027)
    g.glow(eye,.208,gold,.23)
  }
  for(let i=0;i<8;i++){
    const u=.105+i*.093
    g.glow(skin(u,PI/2),.66,[.18,.93,2.97],.35+e*.18)
  }
  g.flush(2)
}
function spray(g,at,body,c){
  const {pos,leap,breach,splash,dip}=body
  const b=c.beat,t=c.time,low=c.light
  // Each droplet is a short ballistic path from the blowhole. Sample
  // separate launch times even when the concert is scrubbed backwards.
  const amount=c.playing?max(bell(b,8.5,1.69),bell(b,20.83,1.93),bell(b,33.2,1.43),bell(b,42,1.26)):0
  if(amount>.025){
    const [x,y,z]=pos(.249,0,1.01)
    const n=low?38:114
    const rng=random(114)
    for(let i=0;i<n;i++){
      const k=(c.age*.82+rng())%1
      const a=tau*rng(),v=1.2+2.5*rng(),lift=4.9+1.63*rng()
      const rise=f=>at(x+f*cos(a)*v*.71,y+f*sin(a)*v*.54,z+f*(lift-5.31*f)*(.28+.75*amount))
      const p=rise(k)
      const alpha=amount*(1-smooth((k-.47)*1.9))
      g.line(p,rise(k+.029),.006,sea,alpha)
      g.glow(p,.11,opal,alpha)
      if(i%6===0)star(g,p,.052,milk,alpha,a,.22)
    }
    g.glow(at(x,y,z),.48,ice,amount)
  }
  if(c.playing)for(const [beat,x] of [[6.3,-1.6],[14.3,-2.3],[19,-.8],[30,1.8],[38.3,-1],[44.4,-1.72]]){
    const dt=(b-beat)*60/c.bpm
    if(dt<0||dt>2.4)continue
    wave(g,at(x,0,.066),.54+dt*1.92,.024,opal,1-smooth(dt/2.4))
    for(let i=0;i<(low?41:133);i++){
      const u=tau*i*.6180339,f=dt-.29*abs(cos(1.986*i))
      const r=.58+f*(1.12+.41*sin(i))
      const h=f*(4.06+1.73*sin(45*i)-4.9*f)
      if(h<0)continue
      const p=at(x+cos(u)*r,1.32*sin(u)*r,h+.068)
      g.glow(p,.064+.061*abs(cos(69*i)),i%4?sea:opal,1.2*(1-f*.67))
    }
  }
  for(let i=0;i<(low?5:10);i++){
    const phase=(t*.27+i*.618)%1,x=cos(i*1.43)*3.45,y=sin(i*1.43)*2.63
    wave(g,at(x,y,.064+.011*cos(t+i)),.27+1.26*phase,.011,turquoise,.52*(1-phase),28)
  }
  g.disk(at(0,.03,.038),at.dir(5.2),at.dir(0,2.1),turquoise,.38)
  g.flush(2)
}

export function fish(g,o,dir,scale,tint,tail){
  const a=unit(dir),b=unit(cross(Z,a)),h=cross(a,b)
  const v=(x,y,z)=>add(add(add(o,a,x*scale),b,y*scale),h,z*scale)
  const head=v(.54,0,.025),tip=v(-.36,tail*.032,0),top=v(.051,0,.172),bottom=v(.11,0,-.135)
  for(const s of [-1,1]){
    const side=v(.091,.123*s,0),fin=v(-.18,s*.235,-.104)
    g.tri(side,top,head,tint);g.tri(side,head,bottom,milk)
    g.tri(side,bottom,tip,tint);g.tri(side,tip,top,tint)
    g.tri(side,tip,fin,gold)
    g.tri(tip,v(-.73,.159*tail,.234*s),v(-.51,.124*tail,0),tint)
    g.line(v(.27,.092*s,.04),v(.312,.089*s,.04),.025*scale,line)
  }
  g.tri(top,tip,v(-.18,0,.226),gold)
}
function shoal(g,at,c,body){
  const trails=[],low=c.light,time=c.time,e=c.energy,foam=[]
  const passive=low?6:11
  function flying(path,t,scale,hue,tint=gold){
    const o=path(t),next=path(t+.025)
    if(o[2]<.028)return
    fish(g,o,sub(next,o),scale,hue,sin(t*17))
    trails.push({path,t,scale,tint,o})
  }
  for(let i=0;i<passive;i++){
    const t=time*.48+i*2.39996
    const path=u=>at(4.38*cos(u),2.15*sin(u)+.24,.53+.21*sin(i+5.4*u)+.81*e*(1+sin(u*3.81+4*i)))
    flying(path,t,.29+.144*abs(sin(i)),i%3===1?sakura:gold)
  }
  for(const [j,q] of (c.touches||[]).filter(q=>q.kind==='shoal'&&q.age<3.81).slice(-6).entries()){
    let n=low?4:8
    for(let i=0;i<n;i++){
      const age=q.age-.075*i
      if(age<0||age>2.29)continue
      const a=tau*(i/n+q.seed*.317)
      const v=4.5+1.58*sin(1.82*i)
      const path=u=>at(q.x+cos(a)*u*2.17,q.y+sin(a)*u*1.58,.012+u*(v-4.9*u))
      if(age<v/4.9)flying(path,age,.47,i%2?opal:gold,ice)
      else{
        const h=v/4.9,d=age-h
        foam.push([add(path(h),Z,.051),d+.09,turquoise,1-smooth(d)])
      }
    }
    foam.push([at(q.x,q.y,.064),q.age*1.51,sea,1-smooth(q.age/1.8)])
  }
  g.flush(0)
  for(const {path,t,scale,tint,o} of trails){
    g.glow(o,scale*1.16,tint,.49)
    let prev=o
    for(let i=1;i<=(low?4:10);i++){
      const f=i/(low?4:10),q=path(t-f*.51)
      if(q[2]<.032)break
      g.line(prev,q,scale*.033,tint,.67*(1-f))
      g.glow(q,.125,tint,.54*(1-f))
      prev=q
    }
  }
  for(const [o,r,t,k] of foam)wave(g,o,r,.014,t,k,24)
  g.flush(2)
}
export function drawWhale(g,s,c,frame){
  const at=space(s),body=spine(c)
  sharePose(frame,g,s,mark=>{
    for(const [i,q] of body.bones.entries()){
      const size=i<3?.42:i<18?.87:i<25?.52:.29
      mark(at(...q),size)
    }
  })
  leviathan(g,at,c,body)
  if(c.far)return
  spray(g,at,body,c)
  shoal(g,at,c,body)
}
