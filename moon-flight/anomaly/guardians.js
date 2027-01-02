import {gold,milk,ice,tau,star} from '../revel/stagecraft.js'
import {box,lathe} from '../revel/pavilions.js'
import {ink,wood,brass,cinnabar,shell,rose,teal,stone,
  sides,ear,oval,smile,ball,stroke} from './craft.js'

const {cos,sin,PI}=Math
const slate=[.184,.24,.341],mist=[.916,1.014,1.084]
const ginger=[1.82,.585,.101],stripe=[.61,.14,.048]

export function stoneLion(s){
  if(!s.seen(2.362,23.5,.916,1.397))return
  const q=s.place(2.362,23.5,0,-.672)
  q.disk([0,0,.009],.834,.791,ink,.658)
  box(q,0,0,0,.51,.461,.112,slate)
  box(q,0,0,.112,.452,.418,.293,stone)
  box(q,0,0,.405,.513,.467,.091,slate)
  star(q,[0,-.424,.244],.112,brass,1,PI/2,.666,6)
  ball(q,[0,.102,.827],.361,.339,.431,stone)
  ball(q,[0,-.017,1.29],.439,.39,.423,stone,10)
  for(const e of sides){
    ball(q,[e*.238,.152,.667],.197,.28,.182,stone)
    ball(q,[e*.196,-.159,.781],.137,.147,.299,mist)
    ball(q,[e*.2,-.247,.564],.17,.164,.116,stone)
    if(!q.far){
      for(let i=-1;i<=1;i++)q.line([e*.2+.062*i,-.406,.563],[e*.212+.057*i,-.38,.612],.009,slate)
      ball(q,[e*.371,-.038,1.537],.138,.122,.154,mist,7)
    }
  }
  const curls=q.far?6:10
  for(let i=0;i<curls;i++){
    const a=(i/(curls-1)*1.52-.26)*PI,x=.411*cos(a),z=1.29+.416*sin(a)
    ball(q,[x,-.104,z],.15,.156,.151,slate,6)
    if(q.near){
      const curl=j=>[x+.009*j*cos(j*.793),-.275,z+.009*j*sin(j*.793)]
      for(let j=0;j<9;j++)q.line(curl(j),curl(j+1),.011,stone)
    }
  }
  ball(q,[0,-.354,1.107],.216,.123,.113,mist)
  oval(q,[0,-.481,1.142],.174,.053,ink)
  for(const e of sides){
    ball(q,[e*.108,-.385,1.221],.151,.123,.092,mist)
    ball(q,[e*.178,-.319,1.382],.099,.089,.099,shell)
    oval(q,[e*.165,-.421,1.392],.046,.061,ink)
    q.line([e*.116,-.401,1.483],[e*.279,-.335,1.554],.032,mist)
    q.tri([e*.086,-.478,1.184],[e*.139,-.478,1.184],[e*.106,-.496,1.097],milk)
  }
  ball(q,[0,-.456,1.274],.097,.073,.062,slate,7)
  if(q.id==='an_lion_dango'){
    const stick=u=>[u,-.529,1.15-.384*u]
    q.line(stick(-.902),stick(.274),.02,gold)
    for(let j=0;j<3;j++){
      const u=-.755+.211*j
      ball(q,stick(u),.117,.117,.117,[rose,milk,[.248,1.59,.28]][j],10)
      q.line([u-.044,-.631,1.208-.384*u],[u-.022,-.631,1.219-.384*u],.015,milk)
    }
  }
}

function stoneLamp(q){
  lathe(q,0,0,[[.244,0,slate],[.237,.125,stone],[.108,.204,stone],[.108,.781,slate],
    [.285,.855,stone],[.285,.919]],8,slate)
  box(q,0,0,.912,.154,.154,.282,[2.844,1.264,.306])
  for(const x of sides)for(const y of sides)box(q,x*.15,y*.15,.91,.026,.026,.282,slate)
  lathe(q,0,0,[[.328,1.187,slate],[.321,1.242,stone],[.091,1.349]],8,slate)
  ball(q,[0,0,1.369],.063,.063,.065,stone,6)
  q.glow([0,-.198,1.01],.652,gold,.213)
  q.disk([0,0,.01],.498,.477,ink,.583)
}

export function sleepyCat(s){
  if(!s.seen(-2.254,27.32,.881,1.84))return
  stoneLamp(s.place(-1.642,28.534,0,.33))
  const large=s.id==='an_big_cat',q=s.place(-2.304,26.8,0,.448,large?2.8:1)
  const breathe=.008*cos(q.t*2.09)
  // World height is kept constant for the contact shadow as the cat grows.
  q.disk([0,0,large?.004:.012],.398,.427,ink,.632)
  ball(q,[0,.048,.217+breathe],.307,.32,.224+breathe,ginger,10)
  for(const e of sides){
    ball(q,[e*.113,-.224,.071],.099,.134,.068,shell,7)
    ear(q,e*.161,-.221,.414+breathe,.101,.183,ginger,rose)
  }
  const z=.313+breathe
  ball(q,[0,-.136,z],.251,.207,.188,ginger,12)
  ball(q,[0,-.291,z-.059],.166,.067,.084,shell)
  for(const e of sides){
    smile(q,[e*.099,-.345,z+.027],.043,.015,ink,.009)
    oval(q,[e*.151,-.311,z-.028],.034,.012,rose,6)
    smile(q,[e*.023,-.362,z-.055],.025,.022,ink,.004)
    for(let j=0;j<2;j++)q.line([e*.142,-.352,z-.047-j*.019],[e*.283,-.313,z-.022-j*.061],.004,shell)
    for(let j=0;j<2;j++)q.line([e*.217,-.238,z+.067*j],[e*.154,-.32,z+.021+j*.043],.012,stripe)
  }
  q.tri([-.024,-.371,z-.036],[.024,-.371,z-.036],[0,-.371,z-.061],ink)
  for(let i=-1;i<=1;i++){
    const marking=t=>[i*(.071-.013*t),-.136-.209*sin(t),z+.193*cos(t)]
    stroke(q,[.444,.687,.873,i?1.037:1.178].map(marking),.014,stripe)
  }
  // A striped, curled tail rests along the right haunch.
  for(let i=0;i<7;i++){
    const a=i*.323
    ball(q,[.238*cos(a)+.065,.192-.402*sin(a),.067+.041*a],.062,.084,.069,
      i===6?shell:i%2?stripe:ginger,6)
  }
}

export function bellStand(s){
  if(!s.seen(2.31,43,1.36,1.668))return
  const q=s.place(2.31,43,0,-.672),cat=s.id==='an_drum_beat'
  for(const e of sides){
    box(q,e*.762,.082,0,.046,.061,2.405,wood)
    box(q,e*.762,.082,0,.139,.141,.157,slate)
    box(q,e*.286,-.053,0,.062,.133,.613,wood)
  }
  box(q,0,.066,2.367,.902,.117,.132,cinnabar)
  box(q,0,.066,2.5,.953,.154,.047,ink)
  q.disk([0,0,.013],1.02,.548,ink,.59)
  const rim=(i,y,r)=>[r*cos(tau*i/16),y,.686+r*sin(tau*i/16)]
  for(let i=0;i<16;i++){
    q.quad(rim(i,-.338,.443),rim(i+1,-.338,.443),rim(i+1,.217,.443),rim(i,.217,.443),i%2?cinnabar:wood)
    q.line(rim(i,-.338,.419),rim(i+1,-.338,.419),.032,ink)
    if(q.near)oval(q,rim(i,-.379,.421),.018,.018,gold,5)
  }
  oval(q,[0,-.342,.686],.41,.41,shell,16)
  star(q,[0,-.351,.686],.211,cinnabar,1,PI/2,.536,5)
  star(q,[0,-.353,.686],.074,gold)
  const clock=q.t*(cat?-3.6:1.26)
  for(let i=-1;i<=1;i++){
    const x=i*.48,z=1.951-.171*Math.abs(i),v=sin(clock+i),dx=v*(cat?.085:.032)
    const tint=cat?rose:i?teal:ice
    q.line([x,.066,2.368],[x+dx,0,z],.008,brass)
    lathe(q,x+dx,0,[[.171,z-.093,brass],[.178,z-.056,tint],[.139,z+.11,tint],[.051,z+.17]],9,gold)
    const end=[x+2.4*dx,-.027,z-.281]
    q.line([x+dx,0,z-.064],end,.011,brass)
    const p=(e,d)=>[end[0]+e*.053+.119*d*v,end[1]-.028*d,end[2]-.294*d]
    q.quad(p(-1,0),p(1,0),p(1,1),p(-1,1),i?ice:rose)
    q.line(p(-1,.914),p(1,.914),.012,gold)
    if(cat){
      for(const e of sides){
        ear(q,x+dx+e*.115,-.08,z+.074,.089,.137,rose,shell,e)
        smile(q,[x+dx+.069*e,-.185,z+.052],.043,.014,ink,.012)
      }
      q.tri([x+dx-.031,-.19,z+.012],[x+dx+.031,-.19,z+.012],[x+dx,-.19,z-.025],ink)
      const wave=.5+.5*cos(clock+i)
      for(const e of sides){
        const arc=j=>[x+dx+e*(.181+.094*wave)*cos(j*.279),-.106,z+.23*sin(j*.279)]
        stroke(q,[-2,-1,0,1,2].map(arc),.011,ice,.793)
      }
      q.glow([x+dx,-.201,z],.568,rose,.219)
    }
  }
}
