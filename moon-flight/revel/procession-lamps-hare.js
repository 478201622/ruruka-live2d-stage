// A rabbit in a crescent skiff. Both faces of the moon are cut from two
// intersecting circles. Parallax separates the rabbit from the gilt edge.
import {blend,PI,smooth} from '../sim.js'
import {times} from '../ornaments.js'
import {tau,gate} from './stagecraft.js'
import {gold,edge,sun,ice,jade,ocean,milk,ink,rose,silk,jewel,stitch,embroidery,seal} from './procession-lamps-paper.js'

const {acos,atan2,sqrt,cos,sin,max}=Math
const pearl=[1.864,1.68,1.53],petal=[1.972,.54,.594],saffron=[2.67,.833,.097]
const lapis=[.088,.425,1.093],copper=[.631,.082,.077]

function crescent(g,q,at,k){
  const outer=.812,inner=.775,u=.132,v=.238,d=Math.hypot(u,v)
  const theta=atan2(v,u),end=acos((outer*outer+d*d-inner*inner)/(2*outer*d))
  const n=[10,16,24,34][k],flame=q.answer*.27+.064*q.live*cos(q.b)
  let last
  for(let i=0;i<=n;i++){
    const a=theta+end+i*(tau-2*end)/n,x=cos(a),z=sin(a)
    const dot=u*x+v*z,r=dot+sqrt(dot*dot+inner*inner-d*d)
    const width=(outer-r)*.23
    const p=(s,y)=>at(.045+x*s,y-.139,z*s+.163)
    const row=[p(outer,width),p(r,width),p(outer,-width),p(r,-width)]
    if(i){
      const shade=times(gold,1+flame+.102*cos(i*PI)-.17*cos(a))
      g.quad(last[0],row[0],row[1],last[1],shade)
      if(k){
        g.quad(last[2],row[2],row[3],last[3],shade)
        g.quad(last[0],row[0],row[2],last[2],saffron)
        g.quad(last[1],row[1],row[3],last[3],sun)
        for(const j of [0,2]){
          g.line(last[j],row[j],.012*q.size,edge)
          g.line(last[j+1],row[j+1],.01*q.size,sun)
          if(k>1&&i%2===0)g.line(row[j],row[j+1],.004*q.size,saffron)
          if(k>1)g.line(blend(last[j],last[j+1],.17),blend(row[j],row[j+1],.17),.006*q.size,milk)
        }
      }
      if(k>1&&i%3===0&&i<n-1){
        // Inlaid lapis rivets and a finer enamel pattern facing forward.
        jewel(g,at,[.045+x*(r+outer)*.5,-.14-width,z*(r+outer)*.5+.163],.031,lapis)
        if(k===3)jewel(g,at,[.045+x*(r+outer)*.5,-.137+width,z*(r+outer)*.5+.163],.014,lapis)
      }
    }
    last=row
  }
  if(k<2)return
  for(const s of [-1,1]){
    const a=theta-end*s
    const x=.045+outer*cos(a),z=.163+outer*sin(a)
    const dx=.052*q.live*sin(q.phase+s),dy=.043*q.live*cos(q.phase*.83)
    const h=s>0?.21:.242
    const gem=at(x+dx,dy-.14,z-h)
    g.line(at(x,-.14,z),gem,.006*q.size,gold)
    jewel(g,at,[x+dx*.73,dy*.73-.14,z-h*.73],.022,rose)
    jewel(g,at,[x+dx,dy-.14,z-h],.046,ice)
    if(k===3){
      for(let i=-1;i<=1;i++)g.line(gem,at(x+dx*1.63+.014*i,dy*1.42-.14,z-h-.123),.006*q.size,i?jade:gold)
    }
  }
}

function ears(g,q,at,k){
  const {size,b,live,side,answer,festival,phase}=q
  const n=[5,8,12,16][k],m=[3,5,7,11][k]
  for(const s of [-1,1]){
    const twitch=live*(.103*sin(b-s*.73)+answer*(.072*side+.12*cos(b*2+s*.876)))
    const spread=.14+s*.036+(.076+festival*.079)*answer
    const bend=spread+twitch
    const droop=.168*max(0,bend-.112)
    const rim=(f,t)=>{
      const l=sin(PI*f)**.562
      const x=s*(.115+spread*f+twitch*f*f)+.116*l*cos(t)
      const y=.023-.049*f+.075*l*sin(t)+.048*live*sin(phase+s)*f*f
      const z=.365+.526*f-droop*f*f
      return at(x,y,z)
    }
    let last
    for(let j=0;j<=m;j++){
      const row=[]
      for(let i=0;i<n;i++)row.push(rim(j/m,tau*i/n))
      if(j){
        for(let i=0;i<n;i++){
          const ii=(i+1)%n,t=tau*(i+.5)/n
          const center=sin(t)>.62&&j>=2&&j<m
          const color=center?blend(petal,rose,.49*j/m):times(pearl,.854+.082*sin(t)+.12*j/m)
          g.quad(last[i],row[i],row[ii],last[ii],color)
          if(k&&(i===0||i===n/2))g.line(last[i],row[i],.006*size,gold)
          if(k>1&&j>1&&j<m&&i===n/4)g.line(last[i],row[i],.008*size,petal)
        }
      }
      last=row
    }
  }
}

function face(g,q,at,k){
  const {phase,answer,live,size}=q,n=[6,8,14,20][k]
  const front=(x,z,d=.008)=>at(x,.105+d+.318*sqrt(max(0,1-(x/.391)**2-((z-.151)/.318)**2)),z)
  const blink=live*gate((phase+4.12)%8.89,0,.12,.19,.34)
  for(const s of [-1,1]){
    const x=s*.161,eye=(u,v)=>front(u,v,.014)
    const h=.066*(1-.893*blink)
    embroidery(g,eye,x,.162,.042,h,ink,n)
    if(k){
      const gloss=(u,v)=>front(u,v,.02)
      if(blink<.55){
        embroidery(g,gloss,x,.142,.024,h*.353,copper,8)
        embroidery(g,gloss,x-.012,.186,.013,.016,milk,8)
        if(k>1)embroidery(g,gloss,x+.017,.134,.006,.006,sun,6)
      }
      embroidery(g,eye,s*.245,.076,.062,.031,blend(petal,rose,.293*answer),n)
      if(k>1)for(let i=-1;i<=1;i++){
        const u=s*.245+i*.021
        g.line(gloss(u-.006,.064),gloss(u+.003,.087),size*.003,rose)
      }
    }
  }
  g.tri(front(-.03,.111),front(.03,.111),front(0,.078),copper)
  if(!k)return
  for(const s of [-1,1])stitch(g,[front(0,.081),front(s*.017,.058),front(s*.043,.054),front(s*.063,.068)],.005*size,ink)
  if(k>1){
    seal(g,front,0,.338,.054,saffron)
    for(const s of [-1,1])embroidery(g,front,s*.054,.346,.009,.01,gold,6)
  }
}

function ribbons(g,q,at,k){
  const {size,live,phase,b,answer}=q
  const n=k>1?14:9
  silk(g,at,[0,.04,-.103],[.297,.269,.082],ocean,n,4)
  for(const s of [-1,1]){
    // Both ends of the sash follow the forward motion of the procession.
    let p
    for(let i=0;i<=n;i++){
      const t=i/n
      const x=s*(.17+.68*t+.067*live*sin(phase-t*3.4+s)*t)
      const y=.043-smooth(2.24*t)*.448+.057*live*t*sin(phase*1.53-5*t+s*.458)
      const z=-.098+(.065+.126*answer)*live*t*sin(b*.5+s-4.78*t)
      const r=.056*(1-.38*t)
      const pair=[at(x,y-r*.658,z-r),at(x,y+r*.658,z+r)]
      if(i){
        g.quad(...p,pair[1],pair[0],times(jade,.73+.297*cos(4*PI*t)))
        g.line(p[1],pair[1],.006*size,gold)
        if(k>1)g.line(p[0],pair[0],.006*size,ice)
      }
      p=pair
    }
    if(k>1){
      silk(g,at,[s*.123,.279,-.126],[.136,.057,.071],rose,10,4)
      silk(g,at,[s*.123,-.206,-.128],[.136,.057,.071],rose,9,4)
    }
  }
  jewel(g,at,[0,.344,-.157],.064,gold)
  if(k>1){
    jewel(g,at,[0,-.272,-.136],.049,gold)
    const f=(x,z)=>at(x,.39,z)
    g.line(f(-.021,-.192),f(.021,-.192),.006*size,ink)
  }
}

export function hare(g,q,at,k){
  const {size,live,b,answer}=q
  const n=[7,10,14,22][k],m=[4,5,7,11][k]
  crescent(g,q,at,k)
  silk(g,at,[0,.036,-.218],[.274,.241,.291],pearl,n,m,k>1?.004*size:0)
  ears(g,q,at,k)
  silk(g,at,[0,.105,.151],[.391,.318,.318],pearl,n,m)
  face(g,q,at,k)
  if(!k)return
  ribbons(g,q,at,k)
  for(const s of [-1,1]){
    const wave=live*answer*((q.side===s?1:.58)*(.19+.092*sin(b*1.5+s)))
    silk(g,at,[s*(.232+wave*.42),.225,-.235+wave],[.091,.091,.113],milk,n-2,m-1)
    silk(g,at,[s*.146,.216,-.431],[.108,.126,.082],pearl,n-2,m-1)
    if(k>1)embroidery(g,(x,z)=>at(s*.146+x,.344,z-.431),0,0,.044,.026,petal,9)
  }
  silk(g,at,[.124,-.217,-.29],[.141,.152,.144],milk,n-1,m)
  if(k>1){
    for(let i=0;i<5;i++){
      const a=tau*i/5+q.phase*.12*live
      silk(g,at,[-.255+.077*cos(a),.209,.372+.065*sin(a)],[.057,.025,.051],i%2?rose:petal,7,4)
    }
    jewel(g,at,[-.255,.241,.372],.041,gold)
  }
}
