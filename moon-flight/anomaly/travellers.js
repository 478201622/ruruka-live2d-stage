import {add,sub,blend,rad,smooth,unit} from '../sim.js'
import {cross} from '../ornaments.js'
import {tau,star,gold,milk,lilac,ice,rod,X,Z} from '../revel/stagecraft.js'
import {box,scale} from '../revel/pavilions.js'
import {ink,wood,brass,cinnabar,shell,rose,teal,plum,navy,purple,
  street,sides,towards,ball,oval,smile,wetStone} from './craft.js'
import {fox} from './lanterns.js'

const {sin,cos,abs,max,PI}=Math
const skin=[1.372,.816,.524],hair=[.042,.017,.036]
const robes=[plum,[.026,.183,.525],teal,[.71,.051,.125],[.379,.087,.359],navy]
const obi=[rose,gold,cinnabar,teal,ice,gold]

function shadow(s,x,y,scale,step){
  const reverse=s.id==='an_wrong_shadow'
  const q=s.place(x,y,0,reverse?PI:0,scale)
  const shade=[.013,.009,.046],pos=(u,z,v=0)=>[u-.311*z,v+.837*z,.016]
  const panel=(w,h,r,l)=>q.quad(pos(-w,h),pos(w,h),pos(r,l),pos(-r,l),shade,.61)
  q.disk([0,0,.015],.349,.246,shade,.768)
  panel(.216,.174,.171,.952)
  panel(.171,.952,.296,1.236)
  panel(.296,1.236,.102,1.319)
  panel(.102,1.319,.192,1.491)
  panel(.192,1.491,.132,1.636)
  for(const e of sides){
    const v=e*.139*step
    q.quad(pos(e*.09-.054,0,v),pos(e*.09+.054,0,v),pos(e*.096+.062,.192),pos(e*.096-.062,.192),shade,.67)
    q.quad(pos(e*.284,1.238),pos(e*.374,.827),pos(e*.212,.827),pos(e*.174,1.035),shade,.59)
  }
}

function coat(q,tint,belt,lean,step){
  const half=(x,d,z)=>[x,d+lean*z,z]
  const profile=[[.222,.161,.18],[.154,.143,.899],[.188,.129,1.176],[.157,.109,1.286]]
  for(let j=1;j<profile.length;j++){
    const [l,d,h]=profile[j-1],[r,f,z]=profile[j]
    for(let i=0;i<8;i++){
      const p=(u,w,v,a)=>half(w*cos(a),u*sin(a)+step*.047*cos(a)*(1-v),v)
      const a=i*PI/4,b=a+PI/4
      q.quad(p(d,l,h,a),p(d,l,h,b),p(f,r,z,b),p(f,r,z,a),scale(tint,.834-.187*sin(a)))
    }
  }
  box(q,0,lean,.834,.17,.156,.155,belt)
  if(!q.far){
    for(const e of sides){
      q.line([e*.108,-.091+lean,1.28],[-e*.053,-.148+lean,1.061],.025,shell)
      q.line([e*.106,.167+lean,.909],[e*.212,.211+lean,.945],.071,belt)
    }
    q.line([0,-.167,.856],[-.11,-.166,.201],.009,belt)
    star(q,[.089,-.161,.38],.053,shell,1,.5,.45,5)
    star(q,[.031,-.162,.278],.036,belt,1,.5,.45,5)
  }
}

function twinHair(q){
  for(const e of sides){
    for(let i=0;i<3;i++){
      const x=e*(.052+i*.079),h=.56+.072*i
      const strand=(u,z)=>[x+.056*sin(z*4+q.t+i)+u,.125+.119*(1.61-z),z]
      q.quad(strand(-.071,1.59),strand(.071,1.59),strand(.087,.921),strand(-.084,.921),i%2?plum:navy)
      q.tri(strand(-.084,.921),strand(.087,.921),strand(.023,h),plum)
      if(i===2)q.line(strand(e*.081,1.571),strand(e*.088,.921),.009,lilac)
    }
    const top=[e*.224,.085,1.897]
    q.tri([0,.065,1.651],top,[e*.199,.011,1.607],lilac)
    q.line([0,.065,1.651],top,.013,gold)
  }
  ball(q,[0,.052,1.702],.127,.143,.123,navy)
}

// Passers and their cast shadows share one phase. A turn is continuous at
// each end of the short route, so the traveller never jumps across the alley.
function traveller(s,x,y,turn,index,size=1,step=0,lift=0,mirror=null){
  if(!mirror&&!s.seen(x,y,1,1.374))return
  const q=mirror||s.place(x,y,0,turn,size)
  const twin=index===5,walking=index===1,umbrella=index===0
  const wave=twin||!!s.cheer||(!walking&&!umbrella&&q.id==='an_smiling_crowd')
  const color=robes[index],belt=obi[index],skinTone=twin?navy:skin
  const lean=.011*sin(s.t*1.57+index),bob=abs(lift)*.028+lean*.41
  if(!mirror)shadow(s,x,y,size,step)
  for(const e of sides){
    const d=-e*.159*step,h=max(0,lift*e)*.069
    box(q,e*.089,d,h,.061,.123,.061,ink)
    box(q,e*.089,d,h+.061,.049,.076,.154,shell)
  }
  coat(q,color,belt,lean,step)
  const z=1.473+bob
  rod(q,[0,0,1.235],[0,0,1.405],.075,.069,skinTone,6)
  ball(q,[0,.027,z+.028],.206,.177,.209,hair,8)
  if(twin)twinHair(q)
  else{
    ball(q,[0,-.064,z],.173,.141,.167,skinTone,10)
    ball(q,[0,-.025,z+.126],.199,.171,.104,hair,8)
    if(index%2===0)ball(q,[.026,.082,z+.192],.113,.113,.105,hair,7)
    if(!q.far){
      for(const e of sides){
        if(wave){
          smile(q,[e*.069,-.209,z+.011],.026,-.016,ink,.008)
          oval(q,[e*.104,-.188,z-.027],.024,.013,rose,6)
        }else oval(q,[e*.069,-.209,z+.009],.014,.024,ink,6)
        q.line([e*.154,-.116,z+.143],[e*.154,-.117,z-.058],.032,hair)
      }
      smile(q,[0,-.209,z-.053],wave?.042:.026,wave?.024:.008,cinnabar,.007)
      star(q,[.169,-.131,z+.127],.071,belt,1,s.t*.12,.63,5)
    }
  }
  for(const e of sides){
    const greeting=wave&&e===(s.cheer?.hand||1),grip=umbrella&&e===1&&!(mirror&&s.id==='an_umbrella_no_ref')
    const shoulder=[e*.16,0,1.188],d=walking?e*.109*step:0
    const elbow=greeting?[e*.424,-.073,1.273]:[e*.239,-.021+d,.975]
    let hand=[e*.284,-.082+2*d,.762]
    if(grip)hand=[.209,-.174,1.09]
    else if(greeting&&s.cheer){
      const phase=s.cheer.phase
      hand=[e*(.392+.078*sin(phase)),-.23,1.449+.143*cos(phase)]
      const light=add(hand,[-.052*e,-.097,.265])
      q.line(hand,light,.015,wood)
      rod(q,add(light,[0,0,-.138]),add(light,[0,0,.138]),.073,.073,ink)
      ball(q,light,.102,.102,.125,s.cheer.tint,8)
      for(const sign of sides)rod(q,add(light,[0,0,sign*.088]),add(light,[0,0,sign*.108]),.078,.071,gold)
      q.glow(light,.34,s.cheer.tint,.47)
    }
    else if(greeting)hand=[e*.467+.089*sin(q.t*6.41+index),-.146,1.586+.041*cos(q.t*6.41+index)]
    else if(!walking&&!umbrella&&!wave&&e===1)hand=[.23,-.324,1.02+.088*sin(q.t*1.43+index)]
    rod(q,shoulder,elbow,.099,.122,color,5)
    rod(q,elbow,blend(elbow,hand,.744),.126,.107,color,5)
    rod(q,blend(elbow,hand,.734),blend(elbow,hand,.823),.108,.106,belt,5)
    ball(q,hand,.054,.059,greeting?.108:.074,skinTone,6)
    if(greeting)q.line(hand,add(hand,[-.079,0,.056]),.021,skinTone)
  }
  if(twin){
    // The mask follows the same mirrored yaw as the gesturing silhouette.
    fox(s.place(x-.186*sin(-turn),y-.186*cos(turn),z*size,turn),.215,purple,milk,gold)
    q.glow([0,-.288,z],.796,lilac,.206)
    q.glow([0,.19,.881],1.296,lilac,.143)
    if(!q.far)for(let j=0;j<7;j++){
      const a=q.t+j*2.38
      star(q,[.6*cos(a),.35*sin(a),.133+.248*j],.031+.013*sin(a*3),lilac)
    }
  }
}

// Reuse the robes, footwear and faces when the street crowd turns to
// follow the band. No clue state or alley-specific ambience is inherited.
export function festivalAudience(g,anchor,t,beat){
  const s=street(g,g.view,anchor,{t})
  for(const side of sides)for(let i=0;i<3;i++){
    s.cheer={hand:side,phase:PI*beat-i*.51,tint:i===1?rose:[2.45,1.28,.442]}
    const turn=-side*(1.1+.087*sin(PI*beat*.5+i))
    traveller(s,side*(2.41+.21*i),-.19+i*1.21,turn,2+(side+i+3)%3,.894+i*.041)
  }
  s.finish()
}

// Each panel of a parasol has a dark spoke, a broad silk band and a gilt hem.
// Pass the actual canopy triangles to the wet-stone projection as well.
function parasol(q,[x,y,z],r,tilt,cloth,band,n){
  const c=cos(tilt),s=sin(tilt)
  const point=(j,f,depth=0)=>{
    const a=tau*j/n,v=sin(a)*f,h=depth-f*.346
    return [x+r*f*cos(a),y+r*(s*v-c*h),z+r*(c*v+s*h)]
  }
  for(let j=0;j<n;j++){
    const a=point(j,1),b=point(j+1,1)
    const dye=scale(cloth,j%2?.79:1)
    q.tri([x,y,z],point(j,.678),point(j+1,.678),dye)
    q.quad(point(j,.678),point(j+1,.678),point(j+1,.808),point(j,.808),band)
    q.quad(point(j,.808),point(j+1,.808),b,a,dye)
    q.line(point(j,0,.01),point(j,1,.01),.005,brass)
    q.line(a,b,.009,gold)
  }
  q.line(point(0,0,.073),point(0,0,-.014),.037,ink)
}

export function parasolRack(s){
  if(!s.seen(2.296,34.5,1.87,4.24))return
  const q=s.place(2.861,34.5)
  for(const e of sides){
    box(q,0,e*3.185,0,.08,.08,2.376,wood)
    box(q,0,e*3.185,0,.127,.129,.197,navy)
  }
  box(q,0,0,2.265,.14,3.314,.138,cinnabar)
  box(q,.023,0,2.396,.293,3.413,.106,navy)
  box(q,-.139,0,2.371,.152,3.415,.043,brass)
  for(let j=-2;j<=2;j++){
    const y=34.5+j*1.299,air=s.id==='an_tall_passer'
    const lift=air?1.2+.14*sin(q.t*1.471+j*.724):0
    const stand=s.place(2.267,y,1.674+lift,-1.103)
    const color=[teal,cinnabar,plum,teal,cinnabar][j+2]
    if(!air)q.line([0,y-34.5,2.33],[-.53,y-34.5,2.061],.016,brass)
    else{
      stand.line([0,.052,-.134],[0,.651,-.47],.015,wood)
      stand.glow([0,0,-.38],.72,lilac,.147)
    }
    parasol(stand,[0,-.172,0],.619,.441+.052*sin(q.t+j),color,shell,q.far?8:16)
    if(!q.far)star(stand,[0,-.24,.031],.124,gold,1,.42,.55,5)
  }
}

// A convex patch of water below the red umbrella. Project the virtual image
// through the actual eye onto z=.022, then clip its polygons to that patch.
// The virtual visitor can let go of her parasol without affecting the real one.
const water=[-1.258,12.711],rx=1.736,ry=4.246
const edge=Array.from({length:24},(_,i)=>[rx*cos(tau*i/24),ry*sin(tau*i/24),.013])
function clipWater(poly){
  if(poly.every(([x,y])=>(x/rx)**2+(y/ry)**2<.973))return poly
  for(let j=0;j<edge.length&&poly.length;j++){
    const [x,y]=edge[j],[u,v]=edge[(j+1)%edge.length]
    const inside=p=>(u-x)*(p[1]-y)-(v-y)*(p[0]-x)
    const next=[]
    let last=poly[poly.length-1],d=inside(last)
    for(const p of poly){
      const f=inside(p)
      if((d<0)!==(f<0))next.push(blend(last,p,d/(d-f)))
      if(f>=0)next.push(p)
      last=p;d=f
    }
    poly=next
  }
  return poly
}

const guestX=-1.93,guestY=15,guestTurn=.401,canopy=[.235,-.364,2.177]
const redPaper=[2.12,.021,.031]
function reflection(s,q){
  const c=cos(guestTurn),h=sin(guestTurn),[a,b,height]=s.eye
  const project=([u,v,z])=>{
    const x=guestX+c*u-h*v,y=guestY+h*u+c*v
    const w=z/(max(.17,height-.022)+z)
    return [x+(a-x)*w-water[0],y+(b-y)*w-water[1],.022]
  }
  // Reuse the visitor's mesh, pose and cloth markings. Projecting flattens
  // depth, so paint the far side first, measured from the eye below the floor.
  const dx=a-guestX,dy=b-guestY,eye=[c*dx+h*dy,-h*dx+c*dy,-height]
  const faces=[]
  const polygon=(points,col)=>{
    const poly=clipWater(points.map(project))
    if(poly.length<3)return
    let depth=0
    for(const [x,y,z] of points)depth+=(eye[0]-x)**2+(eye[1]-y)**2+(eye[2]-z)**2
    faces.push({poly,col,d:depth/points.length})
  }
  const mirrored={
    view:{R:X,U:Z},id:s.id,t:s.t,near:false,far:false,
    tri:(p,v,r,col)=>polygon([p,v,r],col),
    quad:(p,v,r,w,col)=>polygon([p,v,r,w],col),
    line(p,v,w,col){
      const n=unit(cross(sub(p,v),sub(eye,p)))
      polygon([add(p,n,w),add(p,n,-w),add(v,n,-w),add(v,n,w)],col)
    }
  }
  if(s.id!=='an_umbrella_no_ref'){
    parasol(mirrored,canopy,.811,1.235,redPaper,shell,16)
    mirrored.line([.208,-.173,.916],canopy,.022,wood)
  }
  traveller(s,guestX,guestY,guestTurn,0,1,0,0,mirrored)
  faces.sort((u,v)=>v.d-u.d)
  for(const {poly,col} of faces){
    const dye=blend(col,[.048,.151,.279],.237)
    const opacity=poly.map(([x,y])=>.88*smooth((1-Math.hypot(x/rx,y/ry))/.245))
    for(let j=2;j<poly.length;j++)q.wash(poly[0],poly[j-1],poly[j],dye,opacity[0],opacity[j-1],opacity[j])
  }
}

export function redParasol(s){
  if(!s.seen(water[0],water[1],.79,4.553))return
  const q=s.place(...water)
  wetStone(q,edge,[.044,.094,.182])
  q.disk([-.74,.31,.016],.46,3.61,[.68,.232,.145],.115)
  q.disk([.42,-.67,.016],.39,3,ice,.049)
  if(!q.far){
    reflection(s,q)
    for(let i=0;i<24;i++){
      const x=1.276*cos(i*6.691),y=2.818*sin(i*8.68)
      const a=.5+.5*sin(i+s.t*1.56)
      q.disk([x,y,.027],.084+.13*a,.037,ice,.085+.138*a)
    }
  }
  traveller(s,guestX,guestY,guestTurn,0)
  const woman=s.place(guestX,guestY,0,guestTurn)
  woman.line([.208,-.173,.916],canopy,.022,wood)
  parasol(woman,canopy,.811,1.235,redPaper,shell,woman.far?10:20)
}

export function travellers(s){
  const a=s.t*.431,sign=s.id==='an_walk_backwards'?-1:1
  const turn=PI*smooth((.16-cos(a))/.32)
  const stride=sign*a*16,pace=smooth(abs(cos(a))/.29)
  traveller(s,-1.956,34-sign*2.69*sin(a),turn,1,1.027,pace*sin(stride),pace*cos(stride))
  for(let j=0;j<4;j++){
    const e=j<2?-1:1,x=e*(j%2?1.942:2.486),y=47.754+e*.324+(j%2?.747:-.747)
    const look=s.id==='an_smiling_crowd'?towards(s,x,y):j%2?e*.336:PI+e*.351
    traveller(s,x,y,look,2+j%3,.94+.047*j)
  }
  if(s.id==='an_ruruka_twin')traveller(s,1.982,56,s.yaw*rad,5,1.041)
}
