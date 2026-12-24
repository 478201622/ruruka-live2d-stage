// A lacquered prize rack with a tiled canopy, striped shop curtains,
// two ribbed lanterns and four brass tracks. Local +y goes into the wall.
import {box,scale} from './pavilions.js'
import {tau,star,gold,milk} from './stagecraft.js'

const {sin,cos,PI}=Math,sides=[-1,1]
const ink=[.012,.008,.026],wood=[.31,.058,.04],red=[.966,.026,.032],rose=[1.725,.088,.059]
const brass=[.933,.346,.067],navy=[.017,.046,.151],deep=[.008,.019,.081],sea=[.016,.24,.278]
const warm=[3.41,1.219,.192],ivory=[2.21,1.566,.815],shell=[1.03,.672,.303]

// Hand-drawn strokes on separate panels, like the goldfish stall's noren.
const lettering=[
  // 射
  [[[2.9,0],[1.88,1.42]],[[1.11,6.19],[1.11,1.4],[4.49,1.4],[4.49,9.37],[3.21,8.894]],
    [[1.23,3.11],[4.36,3.11]],[[1.19,4.81],[4.34,4.81]],[[.09,6.55],[4.95,5.89]],
    [[.1,9.14],[2.59,7.59],[5.11,5.12]],[[5.35,3.1],[10,3.1]],
    [[8.42,.05],[8.42,9.39],[6.86,8.74]],[[5.76,4.65],[6.91,6.46]]],
  // 靶
  [[[0,1.243],[4.988,1.243]],[[1.145,.024],[1.145,2.72],[3.801,2.72],[3.801,.024]],
    [[2.443,2.87],[2.443,9.632]],[[.494,6.11],[.494,4.11],[4.356,4.11],[4.356,5.893],[.541,5.893]],
    [[.007,7.443],[4.924,7.443]],[[5.43,4.759],[9.425,4.759],[9.425,1.062],[5.434,1.062],[5.434,8.473],[5.928,8.995],[9.44,8.995],[9.935,7.36]],
    [[7.461,1.066],[7.461,4.624]]]
]
function awning(s,t,low){
  box(s,0,.031,3.337,1.827,.523,.099,wood)
  box(s,0,.021,3.386,1.846,.548,.039,brass)
  for(const e of sides){
    const x=e*.256,base=3.09+.014*sin(t*1.28+e)
    const p=(u,z,d=0)=>[x+u,-.463+(.029+u*.036)*sin(t*1.28+e)*(3.389-z)+d,z]
    const grid=([u,z])=>p((u-5)*.036,base+.177-.037*z,-.017)
    s.quad(p(-.247,3.391),p(.247,3.391),p(.242,base-.248),p(-.242,base-.248),red)
    for(const z of [base-.225,3.337])s.line(p(-.231,z,-.006),p(.231,z,-.006),.0067,gold)
    for(const path of lettering[+(e>0)]){
      for(let i=1;i<path.length;i++)s.line(grid(path[i-1]),grid(path[i]),.0131,milk)
    }
  }
  for(const e of sides)for(let j=0;j<3;j++){
    const x=e*(.712+j*.408)
    const drop=.164+.038*cos(2.054*t+j*.581)
    const at=(u,z)=>[x+u,-.437-.016*cos(u*14)+z*.05*sin(1.64*t+j),3.344-z]
    const a=at(-.194,drop),b=at(.194,drop),tip=at(0,drop+.081)
    const c=j===1?sea:navy
    s.quad(at(-.194,0),at(.194,0),b,a,c);s.tri(a,b,tip,c)
    for(const end of [a,b])s.line(end,tip,.0063,gold)
    star(s,[x,-.478,3.249],.068,ivory,1,0,.385,4)
  }
  // Fired clay tiles turn up slightly at the corners of the eaves.
  const n=low?8:24
  for(let i=0;i<n;i++){
    const p=(j,back,z=0)=>[3.744*(j/n-.5),back?.57:-.572,
      3.441+(back?.097:0)+.116*Math.pow(2*j/n-1,6)+z]
    s.quad(p(i,false),p(i+1,false),p(i+1,true),p(i,true),i%2?sea:navy)
    s.quad(p(i,false,-.033),p(i+1,false,-.033),p(i+1,false),p(i,false),navy)
    s.line(p(i,false,-.031),p(i+1,false,-.031),.008,gold)
    if(!low){
      s.line(p(i,false),p(i,true),.018,ink)
      s.line(p(i,false,.013),p(i,true,.013),.0043,shell)
    }
  }
}
function lantern(s,e,t,low){
  const swing=.038*sin(t*1.62+e*1.35)
  const x=e*1.192+swing,d=-.179,z=2.711
  s.line([e*1.192,d,3.35],[x,d,z+.189],.011,brass)
  const n=low?7:13,profile=[[.086,-.238],[.12,-.201],[.197,-.145],[.212,0],[.197,.145],[.116,.201],[.086,.238]]
  for(let i=0;i<n;i++){
    const a=i*tau/n
    const p=(j,k)=>[x+profile[k][0]*cos(j*tau/n),d+profile[k][0]*sin(j*tau/n),z+profile[k][1]]
    for(let k=0;k<profile.length-1;k++){
      const c=k===0||k===5?ink:scale(i%2?rose:red,.848+.097*cos(a+1.458))
      s.quad(p(i,k),p(i+1,k),p(i+1,k+1),p(i,k+1),c)
      if(!low&&k>0&&k<5)s.line(p(i,k),p(i,k+1),.0038,brass)
    }
    for(const k of [1,5])s.line(p(i,k),p(i+1,k),.009,ivory)
  }
  star(s,[x,d-.223,z],.129,ivory,1,PI/2,.575,5)
  star(s,[x,d-.227,z],.067,rose,1,PI/2,.61,5)
  const tip=[x+swing*.49,d,z-.432]
  s.line([x,d,z-.216],tip,.017,brass)
  for(let i=-2;i<=2;i++)s.line([x+.015*i,d,z-.29],[tip[0]+.019*i,d,tip[2]],.009,red)
  s.lights.push([[x,d-.24,z],.484,warm,.378])
}

function panel(s,low){
  box(s,0,.51,.035,1.589,.05,3.359,deep)
  for(let i=0;i<4;i++){
    const h=.435+i*.62
    const color=i%2?[.013,.031,.098]:[.013,.045,.106]
    s.quad([-1.549,.449,h],[1.549,.449,h],[1.549,.449,h+.602],[-1.549,.449,h+.602],color)
  }
  // The moon and its two trailing clouds stay behind the top rail.
  const n=low?20:44
  const p=(i,r,d=.44)=>[r*cos(i*tau/n),d,2.594+r*sin(i*tau/n)]
  for(let i=0;i<n;i++){
    s.tri([0,.441,2.594],p(i,.456),p(i+1,.456),[.161,.048,.096])
    s.line(p(i,.325,.433),p(i+1,.325,.433),.006,brass)
    if(!low){
      s.line(p(i,.458,.436),p(i+1,.458,.436),.009,shell)
      if(i%2===0)s.line(p(i,.493,.432),p(i,i%4?.524:.596,.432),.008,brass)
    }
  }
  for(const e of sides){
    for(let i=0;i<3;i++){
      const x=e*(.771+.073*i),h=2.53+.062*i
      s.line([x-.177,.428,h],[x+.172,.428,h],.011,sea)
    }
    for(let i=0;i<(low?7:25);i++){
      const x=(.11+1.354*Math.abs(sin(16.71*i+e)))*e,z=.599+.246*sin(i*14.91+e)+(i%3)*.62
      star(s,[x,.432,z],.014+.016*Math.abs(cos(5*i)),i%3?sea:shell,1,.31*i)
    }
  }
}

function foot(s,low){
  box(s,0,.088,-.023,1.74,.454,.111,ink)
  box(s,0,.073,.073,1.727,.414,.254,wood)
  box(s,0,-.336,.084,1.543,.018,.244,navy)
  for(const z of [.082,.307])box(s,0,-.347,z,1.59,.023,.019,brass)
  const n=low?5:10
  // Staggered seigaiha scales across the lower apron.
  for(let j=-5;j<=5;j++)for(const r of (low?[.127]:[.126,.094,.059])){
    const at=i=>[.27*j+r*cos(i*PI/n),-.364,.147+r*sin(i*PI/n)]
    for(let i=0;i<n;i++)s.line(at(i),at(i+1),.0057,r>.11?sea:shell)
  }
  box(s,0,-.264,.316,1.755,.166,.051,red)
  box(s,0,-.266,.365,1.762,.166,.016,shell)
  for(const e of sides){
    const x=1.61*e
    for(const d of [-.22,.42]){
      box(s,x,d,.032,.084,.087,3.345,wood)
      for(const [h,len] of [[0,.352],[.388,.078],[2.916,.109],[3.228,.114]])box(s,x,d,h,.099,.105,len,brass)
      if(!low)s.line([x-e*.061,d-.09,.47],[x-e*.061,d-.09,2.918],.011,rose)
    }
    for(let i=0;i<4;i++){
      const z=.747+i*.617
      box(s,x,-.312,z-.089,.065,.023,.178,red)
      star(s,[x,-.351,z],.052,gold)
    }
  }
}
export function booth(g,at,t,low){
  const s={
    view:{R:[1,0,0],U:[0,0,1]},lights:[],
    tri:(a,b,c,col)=>g.tri(at(...a),at(...b),at(...c),col),
    quad:(a,b,c,d,col)=>g.quad(at(...a),at(...b),at(...c),at(...d),col),
    line:(a,b,w,col)=>g.line(at(...a),at(...b),w,col)
  }
  panel(s,low);foot(s,low)
  for(let i=0;i<4;i++){
    const top=.462+i*.62,w=i===3?.675:1.547
    box(s,0,.118,top-.069,w,.311,.067,wood)
    box(s,0,-.186,top-.069,w,.017,.058,red)
    for(const z of [top-.062,top-.006])s.line([-w,-.207,z],[w,-.207,z],.0064,brass)
    box(s,0,0,top-.006,w,.055,.024,brass)
    if(!low){
      for(let j=-Math.floor(w/.132);j<=Math.floor(w/.132);j++){
        const x=j*.132
        s.line([x,-.214,top-.047],[x,-.214,top-.027],.0071,shell)
      }
    }
  }
  awning(s,t,low)
  for(const e of sides)lantern(s,e,t,low)
  g.flush(0)
  if(!g.view.mirror){
    g.disk(at(0,0,.035),at.dir(2.33),at.dir(0,1.086),ink,.77)
    g.flush(1)
  }
  for(const [o,r,color,k] of s.lights)g.glow(at(...o),r,color,k)
  g.glow(at(0,.358,2.588),.849,warm,.121)
  g.flush(2)
}
