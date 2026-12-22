// 游龙逐珠 — a paper lantern in flight. Each pair of ribs supports a
// separate bay of painted silk and three rows of raised, gilded scales.
import {PI,add,sub,unit,blend} from '../sim.js'
import {geometry} from './players.js'
import {at,axis,scale,cross,X,Y,Z} from './choreo.js'
import {ribbon} from './costume.js'
import {ink,wine,wood,ruby,red,coral,amber,gold,yellow,straw,brass,milk,teal,jade,mint,
  ice,sides,ring,globe,strand,curve,leaf} from './dragon-ink.js'
import {sharePose} from './sight.js'
import {dragonPose} from './dragon-motion.js'
import {dragonHead} from './dragon-head.js'
export {dragonPose}
const {sin,cos,max,min,abs,floor}=Math
const TAU=2*PI

function silk(g,p){
  const chain=p.spine,n=g.full?16:g.mid?11:7,stride=g.mid?1:2,last=chain.length-1
  const grid=[],make=(f,a)=>{
    const factor=sin(a)
    return at(f,f.r*factor,0,f.r*(cos(a)*.942+.031))
  }
  for(let j=0;j<=last;j+=stride){
    const ring=[]
    for(let k=0;k<n;k++)ring.push(make(chain[j],TAU*k/n))
    grid.push(ring)
  }
  for(let i=1;i<grid.length;i++){
    const pulse=.5+.5*cos(p.t*4.137-i*stride*.619)
    const glow=.789+.246*pulse+.142*p.beat+.143*p.combo
    for(let j=0;j<n;j++){
      const k=(j+1)%n,theta=TAU*(j+.5)/n,z=cos(theta)
      const l=grid[i-1][j],m=grid[i-1][k],r=grid[i][k],s=grid[i][j]
      const belly=z<-.438
      const fabric=belly?(z<-.862?gold:z<-.642?amber:coral):z>.827?ruby:g.mid?red:j%2?red:coral
      const hue=blend(fabric,belly?yellow:amber,p.combo*pulse*.752)
      g.quad(l,m,r,s,scale(hue,glow*(.883+.128*z-.11*sin(theta))))
      if(!g.mid)continue
      // Gilding and dark split-bamboo edging over the paper joins.
      if(i%2===0){
        const f=chain[i],a=blend(f.p,s,1.024),b=blend(f.p,r,1.024)
        g.quad(blend(l,a,.868),blend(m,b,.868),b,a,belly?brass:gold)
        if(g.full)g.quad(blend(l,a,.831),blend(m,b,.831),blend(m,b,.886),blend(l,a,.886),wood)
      }else if(belly)g.quad(blend(l,s,.926),blend(m,r,.926),r,s,straw)
    }
  }
  if(!g.mid)return
  // Evaluate embroidery against the same curved ring lattice as the body.
  const point=(v,a,lift)=>{
    const u=(a/TAU+1)%1*n,j=floor(u),k=(j+1)%n
    const i=min(last-1,floor(v)),t=v-i
    const a0=blend(grid[i][j],grid[i][k],u-j)
    const a1=blend(grid[i+1][j],grid[i+1][k],u-j)
    const o=blend(chain[i].p,chain[i+1].p,t)
    return blend(o,blend(a0,a1,t),1+lift)
  }
  for(let i=0;i<last;i+=2){
    for(const s of sides)for(let j=0;j<3;j++){
      const a=s*(.481+.59*j)
      const color=j===0?teal:j===1?ruby:wine
      const edge=j===0?mint:gold
      const lit=(.5+.5*sin(p.t*4.16-i*.49))*p.combo
      const tint=blend(color,j===0?jade:amber,lit)
      const center=point(i+.646,a,.117)
      const widths=g.full?6:3
      const rim=(u,v)=>{
        const f=PI*u
        const start=.152+.036*j
        const d=.378+(1.122-.093*j)*sin(f)**.957
        return point(i+start+v*d,a+.316*cos(f),.046+.041*sin(f))
      }
      let left=rim(0,1),inner=rim(0,.846),tip=point(i+.169,a+.316,.047)
      for(let k=1;k<=widths;k++){
        const h=k/widths,right=rim(h,1),base=g.full?rim(h,.846):right
        g.tri(center,inner,base,scale(tint,k<widths*.58?1.19:.801))
        if(g.full)g.quad(inner,left,right,base,k===3?yellow:edge)
        else g.paint(left,right,.012,edge)
        left=right;inner=base
      }
      if(g.full){
        const low=point(i+.174,a-.291,.043),high=point(i+.174,a+.291,.043)
        g.tri(center,low,high,tint)
        g.tri(center,low,inner,tint)
        g.tri(center,tip,rim(0,.846),tint)
        if(j===1){
          const side=chain[i+1].y
          const lip=point(i+.652,a,.124)
          g.quad(add(lip,side,-.134),point(i+.671,a-.107,.127),
            add(lip,side,.137),point(i+.671,a+.107,.127),yellow)
        }
      }
    }
    if(g.full){
      for(const s of sides){
        const scallop=(u,v)=>point(i+.179+u*1.537,s*(2.196+v+.229*sin(u*PI)),.038)
        ribbon(g,scallop,-.129,.072,ruby,7)
        ribbon(g,scallop,.071,.137,yellow,7)
      }
      const oval=(u,v)=>point(i+.418+.872*u,PI+v*sin(PI*u),.029)
      ribbon(g,oval,-.167,.167,amber,6)
      ribbon(g,oval,-.056,.056,yellow,6)
    }
  }
}

function bells(g,p){
  if(!g.mid)return
  for(let i=2;i<35;i+=4)for(const s of sides){
    const f=p.spine[i],size=f.r
    const a=at(f,s*.782*size,0,-.643*size)
    const wind=p.amp*sin(p.t*4.976-i*.751+s)
    const b=add(at(f,s*.904*size,(.26+.12*wind)*size,-.842*size),Z,-.057)
    const tip=add(at(f,s*.968*size,(.571+.269*wind)*size,-.961*size),Z,-.155)
    g.paint(a,b,.014,gold)
    g.gem(b,.078*size,yellow)
    g.rod(b,tip,.02*size,i%8===2?red:jade,.089*size,g.full?6:4,false)
    if(g.full)g.paint(b,add(tip,f.x,s*.047*size),.008,gold)
  }
}

function dorsal(g,p){
  const chain=p.spine
  for(let i=1;i<chain.length-1;i+=2){
    const f=chain[i],w=f.r
    const wave=.16*p.amp*sin(p.t*3.161-i*.49)
    const pt=(x,y,z)=>at(f,x*w,y*w,z*w)
    const base=pt(0,-.52,.806)
    const end=pt(wave,1.406,1.865+wave)
    if(!g.mid){
      g.tri(base,end,pt(0,1.01,.841),i%4===1?amber:red)
      continue
    }
    leaf(g,base,pt(wave*.147,-.292,1.813),pt(wave*.667,1.28,1.239),end,f.y,.503*w,
      ruby,amber,g.full?5:3)
    if(g.full){
      const a=pt(0,.167,.859),b=pt(wave*.611,1.64,1.27)
      leaf(g,a,pt(0,.809,1.475),pt(wave,1.129,1.194),b,f.y,.247*w,gold,yellow,4)
    }
  }
}

function legs(g,p){
  for(const [idx,front] of [[6,true],[25,false]])for(const s of sides){
    const f=p.spine[idx]
    const extend=p.amp*(.186*sin(p.t*2.276+s+idx)+.159*p.catchHit)
    const pt=(x,y,z)=>at(f,s*x,y,z)
    const root=pt(.433,0,-.188)
    const elbow=pt(.811,front?.453:-.312,-.625)
    const ankle=pt(.937,front?-.334-extend:.418-extend,-1.016)
    const palm=pt(1.017,front?-.527-extend:.471-extend,-1.214)
    const n=g.full?8:g.mid?6:4
    g.rod(root,elbow,.247,ruby,.217,n,false)
    g.rod(elbow,ankle,.211,red,.112,n,false)
    if(!g.mid){
      g.rod(ankle,palm,.133,gold,.116,4)
      continue
    }
    const band=(u,v,r,color)=>g.rod(blend(elbow,ankle,u),blend(elbow,ankle,v),r,color,r*.919,n,false)
    band(.239,.339,.212,gold)
    band(.348,.66,.189,teal)
    band(.663,.781,.152,gold)
    g.rod(ankle,palm,.119,ruby,.163,n)
    globe(g,elbow,scale(f.x,.226),scale(f.y,.216),scale(f.z,.213),coral,n,4)
    for(let j=-1;j<=1;j++){
      const tip=add(palm,axis(f.x,f.y,s*(.061+.129*j),-.234+.082*j))
      const end=add(tip,axis(f.y,f.z,.061,-.233+.041*abs(j)))
      if(g.full){
        strand(g,t=>curve(palm,add(tip,f.z,.093),add(end,f.y,-.073),end,t),
          t=>.073*(1-.944*t),k=>k<2?straw:milk,6,5)
      }else g.rod(palm,end,.064,milk,.01,5,false)
    }
    if(g.full)for(let j=0;j<3;j++){
      const tip=add(elbow,axis(f.x,f.y,s*(.245+.058*j),.425-.084*j))
      leaf(g,elbow,add(elbow,f.z,.181),add(tip,f.z,.239),add(tip,f.z,.216*j),f.x,.112,
        j%2?coral:gold,j%2?amber:milk,4)
    }
  }
}

function fanTail(g,p){
  const f=p.spine.at(-1),t=p.t
  const n=g.mid?7:3
  for(let i=0;i<n;i++){
    const v=2*i/(n-1)-1,a=abs(v)
    const wind=.329*p.amp*sin(3.749*t+v)
    const pt=(x,y,z)=>at(f,x,y,z)
    const side=unit(axis(f.x,f.z,.474*v+.146,1))
    const start=pt(.047*v,-.338,.071*v)
    const end=pt(.479*v+wind,2.964-1.133*a+.18*wind,1.436*v+.097*wind)
    const tint=i%2?wine:i===3?teal:red
    leaf(g,start,pt(.28*v,.471,.817*v),pt(wind,1.479,.329*v+wind),
      end,side,.273-.091*a,tint,i%2?gold:i===3?mint:yellow,g.full?9:g.mid?5:3)
  }
  if(g.mid)for(const s of sides){
    const silk=(u,v)=>at(f,s*(.133+.183*sin(6*u-p.t*2.675)*p.amp+v),2.819*u,
      .713*s*u+.429*u*sin(7*u-p.t*3.841)*p.amp)
    ribbon(g,silk,-.061,.061,s>0?jade:ruby,15)
    ribbon(g,silk,.058,.078,gold,15)
  }
}

function pearl(g,p){
  const {p:o,r}=p.pearl,t=p.t
  const x=axis(X,Z,cos(t),sin(t)),z=cross(x,Y)
  const core=blend(milk,yellow,.613+p.combo*.331)
  globe(g,o,scale(x,r),scale(Y,r),scale(z,r),core,g.full?16:g.mid?10:6,g.full?8:g.mid?5:3)
  if(!g.mid)return
  for(let j=0;j<3;j++){
    const a=j*PI/3+t*.983
    const h=axis(x,Y,cos(a),sin(a))
    const film=(u,v)=>{
      const q=TAU*u
      return add(o,axis(h,z,(r+.013+v)*cos(q),(r+.013+v)*sin(q)))
    }
    ribbon(g,film,-.019,.019,j===0?jade:gold,g.full?26:15)
  }
  const wind=.393*sin(2.73*t)*p.amp
  for(const s of [-1,0,1]){
    const root=add(o,[.413*s*r,.146*r,.386*r])
    const first=add(o,[r*(1.357*s-.446),.146*r,1.382*r])
    const second=add(o,[r*(.622*s+.833),.29*r,1.257*r])
    const tip=add(o,[r*(.673*s-.799+.461*wind),.46*r,r*(2.417-.613*abs(s)+.587*p.pearl.air)])
    leaf(g,root,first,second,tip,X,.467*r,s===0?amber:red,s===0?yellow:gold,g.full?8:4)
  }
  const orbit=(u,v)=>{
    const a=TAU*u+t*1.846
    return add(o,[(r+.204+v)*cos(a),.336*sin(a),.169*sin(a+.514)])
  }
  ribbon(g,orbit,-.018,.018,u=>blend(amber,yellow,u),g.full?31:16)
  g.gem(orbit(0,0),.053,milk)
  // Three quick invitations call three little orbs, each with its own wake.
  if(p.combo>.01)for(let j=0;j<3;j++){
    const angle=TAU*j/3+3.477*t
    const dot=u=>add(o,[(.546+.381*p.combo)*cos(angle-u),
      .319*sin(angle-u),(.559+.221*p.combo)*sin(angle-u)])
    const color=[gold,mint,ice][j],size=.119*p.combo
    globe(g,dot(0),scale(X,size),scale(Y,size),scale(Z,size),color,g.full?8:5,g.full?4:3)
    ribbon(g,(u,v)=>add(dot(.769*u),Z,v*(1-.962*u)*p.combo),-.047,.047,color,9)
  }
}

function paper(gfx,g,p){
  if(!p.gold)return
  const n=p.calm?13:g.full?97:37
  const phase=(p.b-44.65)*.5
  for(let i=0;i<n;i++){
    const x=.5+.5*sin(i*4.56),age=phase-.53*x
    if(age<=0)continue
    const angle=i*2.3999
    const center=[9.243*cos(angle)+age*.736*sin(i*1.841),2.139+3.714*sin(angle),
      8.94+2.693*sin(i*4.913)+age*(1.831-3.356*age)]
    const roll=6*age+angle
    const a=axis(X,Z,.049*cos(roll),.049*sin(roll)),b=axis(Y,Z,.133*sin(6*age),.133*cos(roll))
    const pt=(u,v)=>g.world(add(center,axis(a,b,u,v)))
    gfx.quad(pt(-1,-1),pt(1,-1),pt(1,1),pt(-1,1),i%3?gold:milk,p.gold*.917)
  }
}

function glow(gfx,g,p){
  const shine=(o,r,c,k)=>gfx.glow(g.world(o),r,c,k)
  const {p:o,r}=p.pearl
  shine(o,3.323*r,yellow,.416+.34*p.catchHit)
  if(!g.mid){
    for(let i=0;i<p.spine.length;i+=4)shine(p.spine[i].p,1.421,amber,.287)
    return
  }
  const head=p.head
  shine(at(head,0,-.557,.831),.619,mint,.378)
  for(let j=0;j<p.spine.length;j+=2){
    const f=p.spine[j],lit=.5+.5*sin(p.t*4.16-j*.49)
    shine(f.p,f.r*2.189,amber,.122+.134*lit+.153*p.beat)
    if(g.full){
      const {R,U,eye}=gfx.view,o=g.world(f.p)
      const lamp=add(o,unit(sub(eye,o)),f.r*1.014)
      const r=f.r*1.194
      gfx.disk(lamp,scale(R,r),scale(U,r),amber,.074+.067*lit+.052*p.beat)
    }
    if(p.combo){
      const u=at(f,f.r*.906,0,.441*f.r)
      shine(u,.682,yellow,lit*p.combo)
    }
  }
  if(p.calm)return
  const count=p.combo?3:1
  const burst=max(p.catchHit,p.combo)
  for(let i=0;i<count;i++){
    const axisA=axis(X,Z,cos(i*2.09+.086),sin(i*2.09+.086))
    const n=g.full?19:10
    for(let j=0;j<n;j++){
      const a=2.43*p.t+.404*j+i*1.691,d=.585+.216*sin(a+3.92*p.t)
      const center=add(add(o,axis(axisA,Y,d*cos(a),d*sin(a))),Z,.189*sin(a+.514))
      shine(center,.084+.096*burst,i?mint:yellow,.341+.559*burst)
    }
  }
}

export function drawDragon(gfx,stage,c,frame){
  const p=dragonPose(c)
  const far=c.far||gfx.view.mirror
  const g=geometry(gfx,stage,c.light||far)
  sharePose(frame,gfx,stage,mark=>{
    for(const rib of p.spine)mark(g.world(rib.p),rib.r)
    mark(g.world(p.head.p),1.17)
    mark(g.world(p.pearl.p),p.pearl.r)
  })
  // Unlike the human performers the principal camera is sixteen metres out.
  g.full=!far&&!c.light
  g.mid=!far
  silk(g,p)
  dorsal(g,p)
  bells(g,p)
  legs(g,p)
  fanTail(g,p)
  dragonHead(g,p)
  pearl(g,p)
  gfx.flush(0)
  if(gfx.view.mirror)return
  if(!far){
    paper(gfx,g,p)
    gfx.flush(1)
  }
  glow(gfx,g,p)
  gfx.flush(2)
}
