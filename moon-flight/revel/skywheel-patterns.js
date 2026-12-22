// The same three paper-cut designs appear in enamel on the axle and, at a
// much larger scale, as the individual stars of the final shell. X is right
// and the second coordinate is height in the slightly inclined picture plane.
import {tau} from './stagecraft.js'

const {PI,sin,cos,hypot,ceil}=Math
const gilt=[3.45,1.32,.145],ivory=[3.35,2.63,1.54],pink=[3.1,.419,.784]
const ruby=[3.14,.113,.068],azure=[.217,1.58,3.05],jade=[.18,2.57,1.86]
const palettes=[
  null,[gilt,ivory,[.68,.637,2.78]],[ruby,pink,gilt],[jade,azure,gilt]
]
export const fireColors=v=>palettes[v]

function design(draw){
  const paths=[]
  // Cubic curves are sampled in arc length so a tight bend doesn't collect
  // more light than the long edge next to it.
  function stroke(tint,coords,weight=1){
    const raw=[coords[0]]
    let length=0
    for(let i=1;i<coords.length;i++){
      const [x,z]=raw.at(-1),p=coords[i]
      if(p.length===2){length+=hypot(p[0]-x,p[1]-z);raw.push(p);continue}
      for(let j=1;j<=32;j++){
        const u=j/32,v=1-u
        const next=[0,1].map(k=>v**3*(k?z:x)+3*v*v*u*p[k]+3*u*u*v*p[k+2]+u**3*p[k+4])
        length+=hypot(next[0]-raw.at(-1)[0],next[1]-raw.at(-1)[1])
        raw.push(next)
      }
    }
    const points=[raw[0]],n=ceil(length/.064)
    let edge=0
    for(let i=1;i<raw.length;i++){
      const [x,z]=raw[i-1],dx=raw[i][0]-x,dz=raw[i][1]-z
      const width=hypot(dx,dz)
      while(width>0&&points.length<n&&points.length*length/n<edge+width){
        const u=(points.length*length/n-edge)/width
        points.push([x+dx*u,z+dz*u])
      }
      edge+=width
    }
    points.push(raw.at(-1))
    paths.push({points,tint,weight})
  }
  function circle(tint,x,z,r,weight=1){
    const n=Math.max(9,ceil(tau*r/.06))
    stroke(tint,Array.from({length:n+1},(_,i)=>[x+r*cos(i*tau/n),z+r*sin(i*tau/n)]),weight)
  }
  draw(stroke,circle)
  return paths
}

const moon=design((stroke,circle)=>{
  // A crescent cups the little hare, leaving negative space between the
  // long ears, the head and the tip of the moon.
  stroke(gilt,[[-.757,1.878],[-1.58,1.653,-2.13,.792,-2.13,-.087],
    [-2.13,-1.26,-1.18,-2.02,-.047,-2.02],[1,-2.02,1.89,-1.22,2,-.17],
    [1.49,-1.01,.85,-1.24,.072,-1.24],[-.893,-1.24,-1.49,-.42,-1.28,.55],
    [-1.201,1.16,-1.046,1.557,-.757,1.878]],1.17)
  stroke(ivory,[[-1.64,1.04],[-2.06,.08,-1.62,-1.42,-.326,-1.62],
    [.36,-1.76,1.031,-1.51,1.392,-1.193]],.51)
  stroke(ivory,[[-.054,.071],[-.173,.22,-.24,.56,-.085,.83],
    [-.56,1.23,-.724,1.832,-.407,1.819],[-.19,1.83,.143,1.27,.22,1.02],
    [.19,1.33,.338,2.02,.616,2.036],[.912,2.047,.781,1.367,.59,1.03],
    [.938,.991,1.156,.764,1.157,.531],[1.405,.418,1.269,.138,1.103,.081],
    [.998,.014,.834,-.028,.711,-.033],[.979,-.204,1.127,-.431,.792,-.494],
    [.744,-.667,.731,-.698,.659,-.774],[.989,-.774,1.059,-1.071,.809,-1.097],
    [.48,-1.088,-.411,-1.208,-.516,-.813],[-.681,-.344,-.37,-.03,-.054,.071]],1.02)
  stroke(pink,[[-.374,1.59],[-.287,1.34,-.126,1.27,-.012,1.075]],.88)
  stroke(pink,[[.544,1.793],[.427,1.374]],.88)
  stroke(pink,[[.701,.211],[.81,.181]],.93)
  stroke(gilt,[[.291,-.861],[.64,-.549,.13,-.231,-.147,-.489]],.641)
  circle(ivory,-.746,-.431,.201,.9)
  circle(gilt,.871,.557,.046,1.31)
  circle(pink,1.23,.386,.024,1.04)
  for(const [x,z,r] of [[1.68,1.22,.223],[1.342,1.59,.085],[-1.79,-.452,.118]]){
    const line=Array.from({length:9},(_,i)=>[x+r*(i%2?.28:1)*cos(i*PI/4),z+r*(i%2?.28:1)*sin(i*PI/4)])
    stroke(ivory,line,.821)
  }
})

const fan=design((stroke,circle)=>{
  const bound=1.107
  const tip=(u,r)=>[r*sin(bound*u),-.93+r*cos(bound*u)]
  const arc=(r,detail=32)=>Array.from({length:detail+1},(_,i)=>tip(i/detail*2-1,r))
  stroke(ruby,arc(2.15),1.21)
  stroke(gilt,arc(2.041),.82)
  stroke(pink,arc(1.055),.8)
  stroke(gilt,arc(.783),.83)
  for(let i=0;i<=10;i++){
    const u=i/5-1
    stroke(i%2?gilt:ivory,[tip(u,.139),tip(u,.831)],i%2?.624:.814)
    stroke(i%2?pink:ruby,[tip(u,.84),tip(u,2.11)],i%2?.497:.836)
    if(i<10){
      const [x,z]=tip(u+.1,1.822)
      const stars=Array.from({length:9},(_,k)=>{
        const a=PI*k*.25,r=k%2?.043:.097
        return [x+r*cos(a),z+r*sin(a)]
      })
      stroke(i%2?pink:ivory,stars,.617)
    }
  }
  const wave=[]
  for(let i=0;i<=70;i++){
    const u=i/35-1
    wave.push(tip(u,1.394+.133*cos(5*PI*u)))
  }
  stroke(gilt,wave,.94)
  stroke(gilt,[tip(-1,2.16),tip(-1,.17),tip(0,0),tip(1,.17),tip(1,2.16)],1.14)
  circle(ivory,0,-.93,.151,1.06)
  stroke(pink,[[0,-1.081],[-.197,-1.342,.104,-1.444,-.061,-1.642]])
  for(const side of [-1,1])stroke(ruby,[[-.061,-1.642],[-.054+.125*side,-1.965]],.75)
})

const fish=design((stroke,circle)=>{
  stroke(gilt,[[-1.799,.049],[-1.561,.848,-.686,1.034,-.068,.755],
    [.317,.603,.565,.237,.723,.065],[.49,-.144,.108,-.711,-.571,-.789],
    [-1.114,-.843,-1.726,-.558,-1.799,-.163],[-1.68,-.07],[-1.799,.049]],1.14)
  stroke(ruby,[[-1.16,.713],[-.722,.544,-.706,-.387,-1.122,-.711]],1.14)
  circle(ivory,-1.343,.211,.168,1.09)
  circle(azure,-1.357,.245,.042,.82)
  stroke(ruby,[[-.884,.851],[-.508,1.39,.031,1.618,.471,1.178],
    [.126,1.132,.339,.728,.545,.313]],.952)
  stroke(pink,[[-.122,.799],[-.064,.93,.108,1.108,.292,1.16]],.68)
  stroke(gilt,[[.649,.118],[1.113,1.008,1.633,1.406,2.129,1.329],
    [1.618,.76,2.02,.346,1.121,.053],[1.92,-.112,1.9,-.981,2.282,-1.39],
    [1.614,-1.32,1.004,-1.164,.625,-.053]],1.098)
  stroke(ruby,[[.77,.144],[1.29,.294,1.473,.961,1.89,1.191]],.873)
  stroke(ruby,[[.739,.021],[1.432,-.051,1.437,-.78,1.998,-1.192]],.873)
  stroke(ruby,[[-.879,-.391],[-.021,-.432,-.071,-1.21,.291,-1.398],[-.316,-1.283,-.819,-1.128,-.879,-.391]],.986)
  for(let i=0;i<3;i++){
    const x=i*.323-.636,z=.632-i*.128
    stroke(i%2?pink:ruby,[[x,z],[x+.36,z-.233,x+.263,.086,x,.006],
      [x+.253,-.038,x+.331,-.247,x,-z*.671]],.749)
  }
  circle(jade,-2.055,.47,.097,.774)
  circle(azure,-1.977,1,.181,.781)
  circle(jade,-1.566,1.405,.085,.638)
  stroke(azure,[[-1.91,-1.221],[-1.655,-1.44,-1.402,-1.011,-1.166,-1.185],
    [-.858,-1.374,-.824,-1.459,-.479,-1.342]],.572)
})

export const pictureFor=v=>[null,moon,fan,fish][v]
