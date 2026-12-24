// Each figure is modelled around its own scoring centre in units of its
// radius. The same miniature bear can hang on the tank or ride the top rail.
import {pearl,star,tau,X,Z} from './stagecraft.js'
import {lathe,box,scale} from './pavilions.js'

const {sin,cos,PI}=Math,sides=[-1,1]
const ink=[.014,.008,.026],wine=[.249,.011,.036],red=[1.64,.031,.043],rose=[2.05,.245,.591]
const white=[2.14,1.92,1.57],cream=[2.09,1.38,.758],tea=[.804,.22,.036],gold=[3.07,1.36,.126]
const blue=[.029,.135,.79],navy=[.021,.052,.234],ice=[.324,1.924,2.43],jade=[.012,.649,.624]
const mint=[.114,1.46,1.074],purple=[.636,.096,.657],lilac=[1.746,.582,1.706]

// The model's local y points into the stall. Apply the hinge transformation
// to every primitive, including the face paint, eyes and cord ends.
function model(g,map,r,low){
  const s={
    low,view:{R:X,U:Z},
    tri:(a,b,d,c)=>g.tri(map(a),map(b),map(d),c),
    quad:(a,b,d,e,c)=>g.quad(map(a),map(b),map(d),map(e),c),
    line:(a,b,w,c)=>g.line(map(a),map(b),r*w,c)
  }
  s.ball=(x,d,h,a,b,k,c,n=8)=>pearl(s,[x,d,h],[a,b,k],c,low?5:n,null,low?3:Math.max(4,n>>1))
  s.oval=(x,d,h,w,l,c,n=12)=>{
    const at=i=>[x+w*cos(i*tau/n),d,h+l*sin(i*tau/n)]
    for(let i=0;i<n;i++)s.tri([x,d,h],at(i),at(i+1),c)
  }
  s.path=(p,w,c)=>{for(let i=1;i<p.length;i++)s.line(p[i-1],p[i],w,c)}
  return s
}

function bow(s,x,d,z,c,r){
  for(const e of sides){
    const a=[x,d,z],b=[x+e*r,d+.06,z+r*.4],q=[x+e*r*.87,d+.025,z-r*.426]
    const tip=[x+e*r*.52,d-.087,z-.04]
    s.tri(a,b,tip,c);s.tri(a,q,tip,scale(c,.65));s.tri(q,b,tip,scale(c,.82))
    s.line(a,[x+e*.48*r,d-.045,z-r*.73],.054,c)
  }
  s.ball(x,d-.065,z,.096,.08,.102,gold,6)
}

function bag(s,coin){
  const cloth=coin?purple:jade,trim=coin?lilac:mint
  const pinch=([x,y,z])=>[x,y*.611,z]
  const body={
    quad:(a,b,c,d,col)=>s.quad(pinch(a),pinch(b),pinch(c),pinch(d),col),
    tri:(a,b,c,col)=>s.tri(pinch(a),pinch(b),pinch(c),col)
  }
  lathe(body,0,0,[[.38,-.916,cloth],[.715,-.768,cloth],[.838,-.34,cloth],[.786,.026,cloth],
    [.574,.308,trim],[.373,.426,cloth],[.589,.723,trim],[.54,.825]],s.low?8:14,cloth)
  for(const e of sides){
    const cord=coin?gold:red
    s.path([[0,-.292,.427],[e*.55,-.26,.391],[e*.851,-.277,.14],[e*.83,-.33,-.116]],.036,cord)
    s.line([e*.83,-.33,-.116],[e*.85,-.358,-.367],.068,cord)
    if(!s.low){
      s.ball(e*.83,-.34,-.116,.074,.068,.072,gold,6)
      for(let i=0;i<4;i++){
        const x=e*(.122+i*.124)
        s.line([x*.6,-.193,.421],[x,-.316+.66*x*x,.794],.016,trim)
      }
    }
  }
  bow(s,0,-.34,.436,coin?red:rose,.36)
  if(coin){
    s.ball(0,-.46,-.201,.519,.135,.519,tea,14)
    s.oval(0,-.579,-.201,.471,.471,gold,18)
    s.oval(0,-.606,-.201,.389,.389,tea,18)
    star(s,[0,-.627,-.201],.368,gold,1,PI/2,.506,5)
    if(!s.low)star(s,[.35,-.648,.102],.165,white,1,.18,.18,4)
  }else{
    // An ivory paper crane folded over an embroidered sunrise.
    s.oval(0,-.519,-.192,.429,.429,red,16)
    const left=[-.72,-.562,.146],right=[.71,-.563,.176],neck=[-.432,-.582,-.171]
    const a=[-.28,-.581,-.476],b=[.23,-.582,-.486],c=[.05,-.616,-.087],fold=[.018,-.681,-.312]
    s.tri(left,a,c,white);s.tri(right,b,c,white);s.tri(c,b,fold,cream)
    s.tri(c,a,fold,[.628,1.731,1.917]);s.tri(fold,a,b,white)
    s.tri(neck,a,[-.347,-.61,.064],cream);s.tri(neck,[-.347,-.61,.064],[-.547,-.61,.025],white)
    for(const e of sides)star(s,[e*.557,-.55,-.401],.092,cream)
  }
}

function candy(s){
  const sticks=[[-.571,.569,rose],[.596,.443,mint],[.023,.703,gold]]
  for(const [x,z,c] of sticks){
    s.line([x*.504,0,-.425],[x,0,z],.041,white)
    if(c===gold)star(s,[x,-.031,z],.314,gold,1,PI/2,.64,5)
    else{
      s.ball(x,0,z,.304,.209,.302,c,10)
      if(!s.low){
        const path=[]
        for(let i=0;i<=19;i++){
          const u=i/19,l=u*.249
          path.push([x+l*cos(u*11),-.212+.064*u*u,z+l*sin(u*11)])
        }
        s.path(path,.024,white)
      }
    }
  }
  box(s,0,0,-.865,.666,.34,.915,red)
  box(s,0,0,-.053,.741,.39,.195,rose)
  for(let i=-2;i<3;i++){
    const x=i*.238
    s.quad([x-.146,-.35,-.8],[x-.036,-.35,-.8],[x+.143,-.35,-.058],[x+.033,-.35,-.058],white)
  }
  for(const z of [-.835,-.053,.141])s.line([-.719,-.4,z],[.719,-.4,z],.029,gold)
  s.oval(0,-.393,-.409,.282,.282,wine)
  star(s,[0,-.415,-.409],.241,cream,1,PI/2,.538,5)
  bow(s,0,-.446,.061,red,.432)
}

function fox(s,half){
  const coat=half?blue:white,paint=half?ice:red,trim=half?gold:wine
  // A pair of outward-pointing ears, a convex brow and a tapered snout.
  // The half mask has a shorter hem, no muzzle, and two silver side tufts.
  for(const e of sides){
    const left=[e*.317,-.17,.507],tip=[e*.823,-.096,.991],foot=[e*.845,-.152,.029]
    const back=[e*.58,.263,.375],crease=[e*.681,-.31,.447]
    s.tri(left,tip,back,scale(coat,.55));s.tri(tip,foot,back,scale(coat,.717))
    s.tri(left,tip,crease,coat);s.tri(tip,foot,crease,coat)
    s.tri([e*.411,-.307,.501],[e*.776,-.263,.828],[e*.755,-.318,.164],paint)
    if(!s.low)s.line(tip,foot,.019,trim)
    const outline=[[0,.726],[.45,.587],[.818,.266],[.874,-.109],[.681,-.442],
      [.281,half?-.308:-.756],[0,half?-.55:-.829]]
    const edge=outline.map(([x,z])=>[e*x,-.135,z])
    const peak=[0,-.492,-.096]
    for(let i=0;i<edge.length-1;i++){
      const a=edge[i],b=edge[i+1]
      s.tri(a,b,peak,scale(coat,1.054-i*.057))
      s.tri(a,b,[0,.243,0],scale(coat,.436))
      if(!s.low)s.line(a,b,.016,half?ice:cream)
    }
    // Curled brush strokes follow the cheek instead of a round bullseye.
    const p=(x,z)=>[e*x,-.529+.337*x,z]
    s.tri(p(.083,.084),p(.447,.412),p(.699,.371),paint)
    s.tri(p(.735,.244),p(.308,.038),p(.598,.061),paint)
    const a=p(.153,-.117),b=p(.733,.062),c=p(.551,-.213),d=p(.327,-.222)
    s.quad(a,b,c,d,ink)
    s.line(a,b,.027,half?gold:wine)
    s.line(p(.382,-.119),p(.51,-.064),.032,half?ice:gold)
    s.tri(p(.368,-.292),p(.816,-.139),p(.621,-.344),paint)
    if(!half)s.tri(p(.192,-.406),p(.557,-.389),p(.292,-.516),red)
    const sx=e*.795
    s.line([sx,-.167,-.281],[sx,-.161,-.564],.022,gold)
    s.ball(sx,-.169,-.567,.084,.066,.087,gold,6)
    s.line([sx,-.17,-.626],[sx+e*.048,-.174,-.879],.059,paint)
  }
  if(!half){
    s.ball(0,-.358,-.524,.265,.148,.177,white)
    s.oval(0,-.511,-.44,.117,.068,ink,8)
    s.path([[-.135,-.51,-.618],[0,-.517,-.55],[.135,-.51,-.618]],.015,wine)
  }
  star(s,[0,-.5,.365],.191,half?gold:red,1,0,.375,4)
}

function fan(s){
  const n=s.low?8:14
  const p=(i,r,d=0)=>{
    const a=(i/n-.5)*2.143
    return [1.117*r*sin(a),(i%2?.093:-.093)*r+d,-.738+1.487*r*cos(a)]
  }
  for(let i=0;i<n;i++){
    const wash=(a,b,c)=>s.quad(p(i,a),p(i+1,a),p(i+1,b),p(i,b),scale(c,i%2?.741:1))
    wash(.459,.851,i<n*.5?rose:red)
    wash(.851,.956,cream);wash(.956,1,red)
    s.line(p(i,.03,-.008),p(i,.571,-.012),.023,tea)
    s.line(p(i,.457,-.013),p(i,.992,-.016),.009,gold)
    s.line(p(i,.952,-.016),p(i+1,.952,-.016),.017,gold)
    if(i%3===1)star(s,p(i,.722,-.097),.091,white,1,.205*i,.645,5)
  }
  for(const i of [0,n])s.line(p(i,0),p(i,1),.041,gold)
  s.line(p(0,0),[.366,-.024,-.841],.027,red)
  s.ball(.371,-.033,-.843,.082,.048,.08,red,6)
  s.ball(0,-.094,-.716,.112,.052,.109,gold,6)
}

function token(s){
  const n=s.low?12:22
  const p=(i,r,d)=>[r*cos(i*tau/n),d,r*sin(i*tau/n)]
  for(let i=0;i<n;i++){
    s.quad(p(i,.965,.118),p(i+1,.965,.118),p(i+1,.965,-.102),p(i,.965,-.102),i%2?gold:tea)
    s.tri(p(i,.965,.118),p(i+1,.965,.118),[0,.118,0],tea)
    s.quad(p(i,.965,-.102),p(i+1,.965,-.102),p(i+1,.786,-.167),p(i,.786,-.167),i<n/2?gold:cream)
    s.tri(p(i,.789,-.167),p(i+1,.789,-.167),[0,-.167,0],navy)
    if(!s.low)s.line(p(i,.703,-.17),p(i+1,.703,-.17),.017,mint)
  }
  // The token is minted with a tiny capsule dispenser in relief.
  s.oval(0,-.183,.183,.418,.413,ice,16)
  s.oval(0,-.201,.188,.346,.341,blue,16)
  for(const [x,z,c] of [[-.185,.09,mint],[.152,.094,rose],[.043,.326,gold]]){
    s.oval(x,-.227,z,.126,.121,c,10)
    if(!s.low)s.oval(x-.035,-.239,z+.043,.038,.037,white,7)
  }
  s.quad([-.436,-.2,-.536],[.436,-.2,-.536],[.373,-.2,-.062],[-.373,-.2,-.062],red)
  s.line([-.403,-.223,-.064],[.403,-.223,-.064],.034,cream)
  s.line([-.439,-.223,-.539],[.439,-.223,-.539],.032,cream)
  star(s,[0,-.23,-.296],.191,gold,1,PI/2,.497,5)
  star(s,[.622,-.211,.612],.212,white,1,.1)
}

function bear(s){
  const fur=[1.355,.502,.112],honey=[1.911,.859,.227],peach=[1.842,.258,.177]
  s.ball(0,0,-.364,.58,.414,.519,fur,10)
  for(const e of sides){
    s.ball(e*.551,.01,.692,.305,.205,.295,fur,10)
    s.ball(e*.549,-.167,.701,.192,.072,.186,peach)
    s.ball(e*.542,-.041,-.274,.257,.193,.277,honey)
    s.ball(e*.371,-.22,-.687,.264,.257,.246,fur)
    s.oval(e*.393,-.476,-.695,.156,.141,cream,9)
  }
  s.ball(0,-.019,.252,.739,.516,.611,honey,14)
  s.ball(0,-.484,.088,.336,.119,.195,cream,10)
  s.ball(0,-.594,.136,.092,.042,.064,ink)
  for(const e of sides){
    s.ball(e*.269,-.503,.303,.073,.038,.091,ink)
    if(!s.low)s.oval(e*.269-.016,-.544,.339,.021,.025,white,6)
    s.oval(e*.451,-.444,.137,.105,.051,peach,8)
    s.path([[0,-.612,.096],[e*.069,-.615,.033],[e*.154,-.612,.078]],.014,wine)
  }
  bow(s,0,-.414,-.267,red,.552)
  s.ball(0,-.537,-.522,.224,.203,.227,gold,10)
  s.line([-.21,-.72,-.53],[.212,-.72,-.53],.025,tea)
  s.line([0,-.754,-.696],[0,-.755,-.565],.022,wine)
  s.oval(0,-.756,-.568,.042,.042,wine,7)
  if(!s.low)star(s,[-.113,-.737,-.439],.075,white)
}

const designs=[s=>bag(s,false),candy,s=>bag(s,true),s=>fox(s,false),fan,token,s=>fox(s,true),bear]

export function rangePrize(g,slot,map,r,low){
  designs[slot-1](model(g,map,r,low))
}

export function bellCharm(g,at,t,low){
  const sway=.038*sin(1.69*t),x=.848+sway*.33,d=-.447
  g.line(at(.848,-.384,.402),at(x,d,.321),.0063,red)
  g.ring(at(x,d,.333),at.dir(.022),[0,0,.028],.0044,gold,1,10)
  rangePrize(g,8,([u,v,h])=>at(x+.123*u-sway*h*.112,d+.112*v,.211+.117*h+sway*u*.11),.12,low)
  g.line(at(x,d,.124),at(x+sway,d,.005),.0088,red)
  for(const e of sides)g.line(at(x+sway,d,.036),at(x+sway+e*.014,d,-.044),.006,gold)
}
