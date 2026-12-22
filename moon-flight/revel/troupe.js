// Personal props, instrument and light traces. Larger scenery belongs to
// the stage, which may independently resample the actors' local anchors.
import {PI,add,sub,blend,unit,mix,smooth} from '../sim.js'
import {X,Y,Z,axis,scale,cross} from './choreo.js'
import {geometry,hands} from './players.js'
import {blossom} from './costume.js'
import {dressTroupe} from './troupe-costume.js'
import {troupePose,stringPoint} from './troupe-motion.js'
export {troupePose} from './troupe-motion.js'
const {sin,cos,max,min,abs}=Math, TAU=2*PI
const ink=[.032,.015,.031], lacquer=[.206,.036,.023], wood=[.763,.278,.07]
const gold=[1.72,.846,.145],honey=[.78,.315,.083]
const leaf=[.068,.407,.154],cream=[1.334,1.119,.861],orange=[1.343,.26,.053]
const red=[1.117,.042,.038],mint=[.187,.885,.648],jade=[.037,.242,.181]
const flame=[2.821,.462,.054],hot=[3.054,1.511,.328],purple=[.109,.032,.16]
const pink=[1.682,.106,.315]

function temari(g,p){
  const {center,radius}=p.ball
  const n=g.full?20:g.mid?16:8,m=g.full?10:6
  const angle=PI*p.b/2+.73*p.t
  const x=[cos(angle),0,sin(angle)], z=cross(x,Y)
  const q=(i,j)=>{
    const a=i*TAU/n+.33*cos(PI*j/m), h=PI*(j/m-.5)
    const radial=axis(x,Y,cos(a),sin(a))
    return add(add(center,radial,radius*cos(h)),z,radius*sin(h))
  }
  const colors=[red,cream,leaf,orange,red,gold,pink,cream]
  let prev=Array.from({length:n},(_,i)=>q(i,0))
  for(let j=1;j<=m;j++){
    const next=Array.from({length:n},(_,i)=>q(i,j))
    for(let i=0;i<n;i++){
      const k=(i+1)%n
      const shade=.89+.151*sin(TAU*i/n+.53*angle)
      const tint=colors[(i+abs(2*j-m-1))%colors.length]
      g.quad(prev[i],prev[k],next[k],next[i],scale(tint,shade))
      if(g.full && (j===m/2 || j===1 || j===m-2))g.paint(next[i],next[k],.0029,gold)
    }
    prev=next
  }
}

function wagasa(g,p){
  const c=p.canopy, {hub,x,y,up,spin,slope,radius,handle}=c
  const shaft=v=>add(handle,up,v)
  g.rod(shaft(-.393),shaft(.689),.016,wood,.014,g.sides)
  for(const v of [-.391,-.34,-.149,-.043,.043,.394,.649]){
    g.rod(shaft(v),shaft(v+.028),.02,v<-.2?leaf:gold,.019)
  }
  g.rod(shaft(.64),p.anchors[1],.044,leaf,.021,g.sides)
  g.gem(p.anchors[1],.019,gold)
  const n=g.full?48:g.mid?32:16
  const paper=(i,r,offset=0)=>{
    const a=spin+TAU*i/n
    const ray=axis(x,y,cos(a),sin(a))
    const crease=i%2===1?.008*r/radius:0
    return add(add(hub,ray,r),up,offset-r*slope-crease)
  }
  const rows=g.mid?[.019,.064,.145,.159,.287,.368,.469,.506,.57,.599,.619,radius]:
    [.019,.16,.453,.59,radius]
  const stripes=g.mid?[leaf,cream,gold,orange,orange,cream,gold,orange,cream,leaf,gold]:
    [leaf,orange,cream,leaf]
  for(let i=0;i<n;i++){
    for(let j=1;j<rows.length;j++){
      const u=rows[j-1],v=rows[j]
      let tint=stripes[j-1]
      if(g.mid && i%8<2 && j>=4 && j<=8)tint=j===6?gold:red
      if(g.mid && i%8>=4 && i%8<6 && j>=4 && j<6)tint=cream
      g.quad(paper(i,u),paper(i+1,u),paper(i+1,v),paper(i,v),scale(tint,i%2?.839:1.057))
    }
    if(i%2===0){
      const end=paper(i,radius,-.005)
      g.paint(add(hub,up,-.006),end,.0046,lacquer)
      g.rod(shaft(.389),paper(i,.315,-.007),.0036,honey,.003,4,false)
      if(g.mid)g.gem(end,.011,gold)
      if(g.mid && i%(n/4)===0)g.fringe(end,.082,i%3?red:leaf,p.t*2+i)
    }
    if(g.full && i%4===3){
      const q=paper(i,.432,-.015)
      const u=unit(sub(paper(i,.56),q)),v=unit(cross(up,u))
      g.quad(add(q,u,-.056),add(q,v,.023),add(q,u,.047),add(q,v,-.023),leaf)
      g.gem(q,.012,gold)
    }
  }
  temari(g,p)
}

// The lacquer body has a slightly crowned paulownia top. Keep the end
// pins, individual bridges, strings and picks in their physical locations.
function zither(g,p){
  const {strings}=p.koto
  const x0=-.887,x1=.887,y0=-.297,y1=.069
  const width=u=>mix(y0,y1,u)
  const top=(x,u)=>[x,width(u),.753+.017*sin(PI*u)-.005*x*x]
  const n=g.full?20:10
  for(let i=0;i<n;i++){
    const a=i/n,b=(i+1)/n
    const tint=scale(wood,.77+.153*sin(PI*a)+.075*(i%2))
    g.quad(top(x0,a),top(x1,a),top(x1,b),top(x0,b),tint)
  }
  const side=(x,y,z)=>[x,y,z]
  for(const y of [y0,y1]){
    const levels=[.624,.639,.655,.718,.727,.749]
    const colors=[ink,gold,lacquer,honey,ink]
    for(let j=1;j<levels.length;j++){
      const a=levels[j-1],b=levels[j]
      g.quad(side(x0,y,a),side(x1,y,a),side(x1,y,b),side(x0,y,b),colors[j-1])
    }
  }
  g.quad([x0,y0,.625],[x1,y0,.625],[x1,y1,.625],[x0,y1,.625],ink)
  for(const s of [-1,1]){
    const x=s*.858
    const end=(z,w,d)=>[[x,-.114,z],scale(X,w),scale(Y,d)]
    g.shell([end(.612,.069,.189),end(.642,.082,.196),end(.74,.08,.196),
      end(.776,.067,.188)],j=>j===1?lacquer:ink,g.sides)
    g.rod([x,y0,.78],[x,y1,.78],.0099,gold)
    for(const y of [y0+.052,y1-.047]){
      const foot=[s*.694,y,.015], shoulder=[s*.644,y,.636]
      g.rod(foot,shoulder,.044,ink,.032,8)
      g.rod(foot,blend(foot,shoulder,.1),.048,honey,.046,8)
      g.rod(shoulder,blend(foot,shoulder,.843),.045,lacquer,.039,8)
    }
    g.rod([s*.692,y0-.04,.034],[s*.692,y1+.04,.034],.034,ink)
    g.rod([s*.662,y0+.021,.397],[s*.662,y1-.018,.397],.019,honey)
  }
  if(g.mid){
    for(let j=-4;j<=4;j++){
      const x=j*.174
      blossom(g,(u,v)=>[x+u,y0-.002,.687+v],j%2?.019:.028,j%2?mint:gold,.38*j)
      if(j<4)g.paint([x+.038,y0-.002,.686],[x+.136,y0-.002,.686],.002,honey)
    }
  }
  for(const str of strings){
    const {start,bridge,end,energy,age}=str
    const [x,y,z]=bridge
    for(const s of [-1,1]){
      const a=[x+s*.024,y,z-.068],b=[x+s*.003,y,z-.006]
      g.rod(a,b,.0068,cream,.0054,5)
      if(g.full)g.rod(add(a,X,-.006),add(a,X,.006),.006,honey)
    }
    g.rod([x-.005,y,z-.015],[x+.005,y,z],.008,cream)
    if(g.mid){
      g.gem(start,.006,gold)
      g.gem(end,.006,gold)
    }
    const tint=blend([1.17,.825,.56],[1.783,2.088,1.025],energy)
    if(g.full && energy>.007){
      let a=start
      for(let j=1;j<=12;j++){
        const b=add(blend(start,bridge,j/12),Z,.004*energy*sin(PI*j/12)*sin(61*age))
        g.paint(a,b,.00155,tint)
        a=b
      }
    }else g.paint(start,bridge,.00155,tint)
    const press=stringPoint(str,p.anchors[1][0])
    press[2]-=.009*p.koto.bend*max(0,1-abs(y-p.anchors[1][1])/.02)
    g.paint(bridge,press,.0015,tint);g.paint(press,end,.0015,tint)
  }
}
function pickingHand(g,a){
  const {side:s,grip,wrist,prop:{tip}}=a,skin=[1.078,.647,.497]
  g.rod(wrist,grip,.027,skin,.034)
  g.ellipsoid(grip,scale(X,.045),scale(Y,.039),scale(Z,.021),skin,8,4)
  const count=g.mid?4:2
  for(let j=0;j<count;j++){
    const x=.019*s*j,base=add(grip,[x-.019*s,-.014,-.003])
    const end=add(tip,[x,.008*j,.009*j])
    const knuckle=add(blend(base,end,.55),[0,-.009,.021])
    g.rod(base,knuckle,.0099,skin,.0091,5,false)
    g.rod(knuckle,end,.0094,skin,.0059,5)
    if(s<0 && j<3 && g.mid){
      g.rod(blend(knuckle,end,.54),end,.0086,cream,.0056,5)
      g.rod(blend(knuckle,end,.36),blend(knuckle,end,.52),.010,red,.01,5)
    }
  }
  const thumb=add(grip,[-s*.052,-.028,-.029])
  g.rod(add(grip,X,-.018*s),thumb,.014,skin,.01,6)
}

function openHand(g,a,p){
  const {wrist,grip,side:s}=a, {x,y,z}=p.waist
  const skin=[1.081,.624,.467],open=smooth(a.prop.open/.35)
  const center=add(grip,y,.018*(1-open))
  g.rod(wrist,center,.027,skin,.035)
  g.ellipsoid(center,scale(x,.038),scale(y,.021),scale(z,.042),skin,8,4)
  for(let j=0;j<4;j++){
    const q=(j-1.5)*.018
    const base=blend(add(add(grip,z,q),x,-.023),add(add(grip,x,s*q),z,.026),open)
    const middle=blend(add(add(grip,z,q),y,-.035),add(base,z,.036),open)
    const end=blend(add(add(add(grip,z,q),x,.023),y,-.013),
      add(add(base,x,s*(j-1.5)*.012),z,.067-.006*abs(j-1)),open)
    g.rod(base,middle,.0094,skin,.009,5,false)
    g.rod(middle,end,.009,skin,.006,5)
  }
  g.rod(add(center,x,-s*.021),add(add(center,x,-s*.049),z,.032),.013,skin,.009,5)
}

function carriedHands(g,p){
  for(const a of p.arms){
    if(p.koto){pickingHand(g,a);continue}
    if(p.canopy && a.side<0){openHand(g,a,p);continue}
    const dir=p.canopy?p.canopy.up:unit(add(p.waist.z,p.waist.x,-a.side*.29))
    const edge=scale(unit(cross(p.waist.y,dir)),-a.side)
    hands(g,p,{...a,prop:{dir,edge,glove:p.canopy?null:purple}})
  }
}

function meteor(g,p,a){
  const {grip,side:s,prop:{tip,dir}}=a
  const pos=u=>blend(grip,tip,u)
  g.rod(pos(0),pos(.94),.0059,ink,.0059,5,false)
  g.paint(pos(.087),pos(.92),.0028,gold)
  for(const u of [.097,.681,.809])g.gem(pos(u),.012,gold)
  const x=unit(cross(p.waist.y,dir)), y=cross(dir,x)
  const r=.07
  g.rod(pos(.797),pos(.914),.014,purple,.037,g.sides)
  g.ellipsoid(tip,scale(x,r),scale(y,r),scale(dir,.082),s>0?flame:pink,g.sides,5)
  if(!g.mid)return
  for(let j=0;j<6;j++){
    const a=j*TAU/6,side=axis(x,y,cos(a),sin(a))
    const knot=add(tip,side,r)
    g.rod(pos(.895),knot,.005,gold,.004,4,false)
    g.rod(knot,add(tip,dir,.087),.005,hot,.004,4,false)
    g.gem(knot,.012,hot)
  }
}

function poiLight(gfx,g,stage,p,clock){
  const n=!g.mid?3:clock.calm?5:g.full?17:9
  const span=min(clock.calm?.119:.258,clock.age)
  const history=[p.anchors.map(g.world)]
  const power=p.idle?0:smooth(p.b/.71)*smooth((48-p.b)/.86)*(clock.calm?.43:1)
  if(power>0){
    // Re-evaluate at absolute offsets. Trail width and timing do not depend
    // on frame rate or on whether a paused frame was drawn before this one.
    for(let i=1;i<=n;i++){
      const dt=span*i/n
      const cues=(clock.cues||[]).map(c=>({...c,age:c.age-dt}))
      const sample=troupePose(stage.id,{...clock,cues,time:clock.time-dt,
        beat:clock.beat-dt*clock.bpm/60,age:clock.age-dt})
      history.push(sample.anchors.map(g.world))
    }
  }
  for(let k=0;k<2;k++){
    const start=history[0][k],tint=k?flame:pink
    gfx.glow(start,.31,tint,.24+.19*power)
    gfx.glow(start,.166,hot,.35)
    if(g.full && !clock.calm && power>0){
      const drag=unit(sub(history[1][k],start))
      const side=unit(cross(drag,gfx.view.F))
      // The hot core fans out opposite the endpoint velocity, then fades
      // into the measured path. A steady envelope avoids frame flashes.
      for(const sign of [-1,0,1]){
        const a=add(start,side,.026*sign)
        const end=add(add(a,drag,.137-.032*abs(sign)),side,
          .019*sin(8*p.t+sign*1.78)+sign*.013)
        gfx.tri(add(a,side,.026),add(a,side,-.026),end,hot,.61*power)
      }
    }
    let edge
    for(let i=1;i<history.length;i++){
      const last=history[i-1][k],q=history[i][k],u=1-i/n
      const tangent=unit(cross(sub(last,q),gfx.view.F))
      const wide=scale(tangent,.051*u)
      if(!edge)edge=scale(tangent,.05)
      gfx.quad(add(last,edge),sub(last,edge),sub(q,wide),add(q,wide),tint,.48*u*power)
      gfx.line(last,q,.009*u,hot,.78*u*power)
      if(i%3===1)gfx.glow(q,.146*u,tint,.14*u*power)
      edge=wide
    }
  }
}

export function drawTroupe(gfx,stage,clock){
  const p=troupePose(stage.id,clock),g=geometry(gfx,stage,clock.light)
  dressTroupe(g,p)
  if(p.canopy)wagasa(g,p)
  else if(p.koto)zither(g,p)
  else for(const a of p.arms)meteor(g,p,a)
  carriedHands(g,p)
  gfx.flush(0)
  if(gfx.view.mirror)return
  g.shadow(p.root,.615,.433,0,.48)
  for(const f of p.feet)g.shadow(f.ankle,.119,.232,f.yaw,.76-6*f.lift)
  if(p.koto)g.shadow([0,-.085,0],1.074,.478,0,.52)
  gfx.flush(1)
  if(p.id==='poi'){
    poiLight(gfx,g,stage,p,clock)
    gfx.flush(2)
  }else if(p.koto && g.mid && !p.idle){
    for(const q of p.koto.strings)if(q.energy>.03){
      gfx.glow(g.world(q.bridge),.086,mint,.38*q.energy)
    }
    gfx.flush(2)
  }
}
