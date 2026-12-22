import {add,blend} from '../sim.js'
import {at,axis,scale} from './choreo.js'
import {tau} from './stagecraft.js'

const {sin,cos}=Math
export const ink=[.029,.011,.027],gold=[2.58,1.04,.137],pearl=[2.88,2.31,1.54]
const red=[1.56,.056,.035],lacquer=[.52,.018,.024],leaf=[.036,.634,.531]
const sky=[.25,1.79,2.87],blue=[.065,.48,1.23],snow=[2.15,2.39,2.95],pink=[2.43,.345,.561]
const orange=[2.5,.31,.04],amber=[2.9,.879,.061],rose=[2.4,.127,.067]
export const lightTints=[rose,amber,sky]

export function panel(f,x,y,z,t=0){
  return {p:at(f,x,y,z),x:axis(f.x,f.y,cos(t),-sin(t)),y:axis(f.x,f.y,sin(t),cos(t)),z:f.z}
}
// Stamped paper motifs follow the surface rather than facing the camera.
export function round(g,f,x,y,z,w,h,c,n=8){
  const center=at(f,x,y,z)
  let last=add(center,f.x,w)
  for(let i=1;i<=n;i++){
    const t=i*tau/n,p=at(f,x+w*cos(t),y,z+h*sin(t))
    g.tri(center,p,last,c)
    last=p
  }
}
export function pawPrint(g,f,d,r,c,n){
  round(g,f,0,d,-.24*r,.61*r,.461*r,c,n)
  for(const i of [-1,0,1])round(g,f,i*.564*r,d,(i?.32:.585)*r,.234*r,.271*r,c,n)
}

function seal(g,p,k){
  const f=p.lamp,n=[6,8,12,16][k]
  const row=(z,r)=>[at(f,0,0,z),scale(f.x,r),scale(f.y,r)]
  const fan=k<2?[row(-.119,.053),row(-.082,.101),row(0,.125),row(.082,.101),row(.119,.053)]:
    [row(-.114,.057),row(-.091,.094),row(-.05,.119),row(0,.125),row(.05,.119),row(.091,.094),row(.114,.057)]
  g.shell(fan,(j,i)=>scale(rose,(i%2?.927:1.21)*(1-.122*Math.abs(j-2.5))),n)
  if(k>1){
    for(const s of [-1,1]){
      g.shell([row(s*.104,.067),row(s*.116,.074),row(s*.126,.067)],lacquer,n)
      g.shell([row(s*.111,.073),row(s*.116,.077)],gold,n,false)
    }
    for(let j=0;j<n;j+=2){
      const u=cos(j*tau/n),v=sin(j*tau/n)
      let last
      for(const [center,x,y] of fan){
        const tip=add(center,axis(x,y,u*1.004,v*1.004))
        if(last)g.paint(last,tip,.00146,amber)
        last=tip
      }
    }
  }
  if(k===3)for(const [center,x,y] of [fan[1],fan[2],fan[4],fan[5]]){
    let prev
    for(let j=0;j<=n;j++){
      const t=j*tau/n,tip=add(center,axis(x,y,1.012*cos(t),1.012*sin(t)))
      if(prev)g.paint(prev,tip,.00185,amber)
      prev=tip
    }
  }
  if(k)for(const t of k>1?[0,Math.PI]:[0]){
    const stamp=panel(f,0,.127*cos(t),0,t),n=k>1?12:6
    round(g,stamp,0,0,0,.069,.069,lacquer,n)
    round(g,stamp,0,.002,0,.063,.063,pearl,n)
    pawPrint(g,stamp,.004,.056,red,n/2+1)
  }
}

function carp(g,p,k){
  const f=p.lamp,n=[5,8,12,16][k],pt=(...v)=>at(f,...v)
  const row=(x,r,z=0)=>[pt(x,0,z),scale(f.y,.887*r),scale(f.z,r)]
  g.shell([row(-.12,.042),row(-.06,.091),row(.01,.095),row(.071,.072),row(.124,.028)],
    (j,i)=>i>=n*.66&&i<n*.87?pearl:j===2?rose:orange,n)
  const sway=.049*p.amp*sin(p.idle*2)
  for(const s of [-1,1]){
    // A folded forked tail with independent silk vanes.
    const a=pt(.105,0,0),b=pt(.222,sway,.083*s),c=pt(.185,sway,.011*s)
    g.tri(a,b,c,rose)
    g.tri(a,b,pt(.14,0,.055*s),amber)
    if(k)g.paint(a,b,.004,gold)
    if(k===3){
      for(const t of [.28,.56,.84])g.paint(a,blend(b,c,t),.0026,pearl)
      g.paint(b,c,.003,gold)
    }
    const fin=pt(.071,.118*s,-.081)
    g.tri(pt(-.007,.078*s,-.021),pt(.066,.05*s,-.032),fin,rose)
    g.tri(pt(-.007,.078*s,-.021),pt(.026,.095*s,-.046),fin,gold)
    const face=panel(f,-.068,.081*s,.018,s>0?-.23:Math.PI+.23)
    round(g,face,0,0,0,.036,.036,pearl,k>1?10:6)
    round(g,face,0,.004,0,.022,.023,ink,k>1?10:5)
    if(!k)continue
    round(g,face,-.007,.006,.01,.008,.008,snow,6)
    if(k>1){
      if(k===3){
        const a=pt(-.033,.073*s,.047),b=pt(-.013,.087*s,0),c=pt(-.033,.073*s,-.047)
        g.paint(a,b,.003,rose)
        g.paint(b,c,.003,rose)
        g.gem(pt(.109,.037*s,.004),.016,gold)
        g.paint(pt(.004,.081*s,-.022),fin,.0036,pearl)
      }
      for(let i=0;i<3;i++)for(const j of [-1,0,1]){
        const x=-.027+.029*i+.007*j*j,b=(.087-.008*i*i-.008*j*j)*s
        const a=pt(x,b,.038*j+.018),m=pt(x+.017,b-.002*s,.038*j),z=pt(x,b,.038*j-.018)
        g.paint(a,m,.00297,gold)
        g.paint(m,z,.00297,pearl)
      }
    }
  }
  g.tri(pt(-.062,0,.066),pt(.027,.004,.13),pt(.084,0,.052),rose)
  if(k>1){
    g.paint(pt(-.062,0,.075),pt(.027,.004,.13),.005,gold)
    g.rod(pt(-.114,0,0),pt(-.129,0,0),.037,rose,.039,8)
    g.rod(pt(-.13,0,0),pt(-.131,0,0),.026,lacquer,.026,8)
  }
}

function hare(g,p,k){
  const f=p.lamp,n=[5,8,12,16][k],pt=(...v)=>at(f,...v)
  const row=(z,w)=>[pt(0,0,z),scale(f.x,w),scale(f.y,.9*w)]
  g.shell([row(-.105,.055),row(-.073,.111),row(0,.125),row(.065,.105),row(.092,.053)],
    (j,i)=>j===0?blue:j===1||i%2?sky:snow,n)
  for(const s of [-1,1]){
    const a=pt(.044*s,0,.063),b=pt(.081*s,0,.172)
    if(k>1){
      const center=blend(a,b,.5),along=axis(f.x,f.z,.026*s,.073)
      g.ellipsoid(center,scale(f.x,.029),scale(f.y,.028),along,snow,8,4)
      g.ellipsoid(add(center,f.y,.018),scale(f.x,.017),scale(f.y,.015),scale(along,.791),pink,6,3)
    }else g.rod(a,b,.032,snow,.019,4)
    if(k){
      const face=panel(f,.046*s,.106,.005,.347*s)
      round(g,face,0,0,0,.013,.019,ink)
      round(g,face,.024*s,.001,-.027,.019,.011,pink,6)
      if(k>1)round(g,face,-.002,.002,.01,.005,.005,snow,6)
    }
  }
  if(k){
    round(g,f,0,.115,-.01,.013,.009,rose,4)
    for(const s of [-1,1])g.paint(pt(0,.115,-.022),pt(s*.012,.115,-.029),.0026,ink)
  }
  if(k>1){
    if(k===3){
      g.shell([row(-.084,.096),row(-.078,.108)],gold,n,false)
      g.shell([row(-.058,.117),row(-.053,.118)],snow,n,false)
      for(const i of [-1,1]){
        const bow=panel(f,.037*i,.09,-.068,.38*i)
        g.tri(at(bow,0,.002,-.017),at(bow,0,.002,.018),pt(0,.11,-.071),rose)
        g.paint(at(bow,0,.002,-.017),pt(0,.11,-.071),.003,gold)
      }
      g.gem(pt(0,.111,-.071),.014,gold)
    }
    // Gold crescent on the back of the moon lantern.
    let outer,inner
    for(let i=0;i<=16;i++){
      const t=.49+i*(tau-.98)/16,a=pt(.069*cos(t),-.116,.068*sin(t))
      const b=pt(.018+.044*cos(t),-.116,.043*sin(t))
      if(i)g.quad(outer,inner,b,a,gold)
      outer=a
      inner=b
    }
    g.gem(pt(.024,-.118,.004),.022,pearl)
  }
}

const lamps=[seal,carp,hare]
export function lantern(g,p,k){
  const {saddle,bend,hook,lamp,variant}=p
  const r=[.01,.013,.014,.015][k]
  if(k>1){
    for(const [a,b] of [[saddle,bend],[bend,hook]])g.rod(a,b,r,[.343,.08,.024],r*.86,6)
    for(const t of [.21,.68,.946])g.rod(blend(saddle,bend,t),blend(saddle,bend,t+.034),.017,gold,.017,6)
    for(const v of [bend,hook])g.gem(v,.023,gold)
    if(k===3){
      const charm=add(bend,[.048*sin(p.idle),-.029,-.135])
      g.paint(bend,charm,.003,gold)
      g.gem(blend(bend,charm,.42),.013,pearl)
      g.gem(charm,.022,lightTints[variant])
      for(const t of [.12,.16,.746,.79])g.rod(blend(saddle,bend,t),blend(saddle,bend,t+.016),.016,red,.016,6)
    }
  }else{
    g.paint(saddle,bend,r,gold)
    g.paint(bend,hook,r,gold)
  }
  g.paint(hook,lamp.p,.0046,pearl)
  lamps[variant](g,p,k)
  if(k){
    const lock=at(lamp,0,0,-.141),end=at(lamp,.037*sin(p.idle),0,-.224)
    g.paint(lamp.p,lock,.004,gold)
    g.gem(lock,.017,gold)
    const c=variant===0?leaf:variant===1?red:blue
    if(k>1){
      g.rod(lock,end,.009,c,.021,6)
      for(const i of [-1,0,1])g.paint(lock,add(end,lamp.x,.018*i),.002,pearl)
    }else g.paint(lock,end,.013,c)
  }
}

export function oban(g,p,k){
  const f=p.coin,r=f.size
  const n=[5,8,12,20][k],w=.106*r,h=.131*r
  if(k>1){
    const row=(d,b)=>[at(f,0,d*r,0),scale(f.x,b*w),scale(f.z,-b*h)]
    g.shell([row(-.018,.89),row(-.012,1),row(.012,1),row(.018,.89)],
      (j,i)=>j===1?amber:i%2?gold:pearl,n)
  }
  round(g,f,0,.019*r,0,w,h,gold,n)
  if(!k)return
  round(g,f,0,.022*r,0,.841*w,.858*h,lacquer,n)
  round(g,f,0,.024*r,0,.786*w,.82*h,amber,n)
  pawPrint(g,f,.026*r,.073*r,pearl,k>1?9:4)
  if(k>1)for(const s of [-1,1]){
    round(g,f,0,.027*r,.082*r*s,.011*r,.011*r,red,4)
    for(const t of [-1,1])g.paint(at(f,.021*t*r,.027*r,.08*r*s),at(f,.044*t*r,.027*r,.071*r*s),.0033*r,lacquer)
  }
}
