// Eight workshop palettes in the harbour's linear colour space. A pair of
// related dyes alternates along each line. The obi, lamp and lacquer stay
// fixed, so even a lone musician carries the colours of the right procession.
const workshops={
  crane:{
    cloth:[[1.14,.052,.112],[1.38,.248,.344]],skirt:[.912,.043,.152],shade:[.312,.017,.067],
    belt:[.116,.023,.091],accent:[2.12,.564,.827],pale:[1.93,1.264,1.436],
    lamp:[2.986,.803,1.134],lit:[3.63,1.25,1.528],lacquer:[.476,.026,.084]},
  peacock:{
    cloth:[[.013,.438,.27],[.026,.653,.466]],skirt:[.016,.262,.245],shade:[.012,.097,.153],
    belt:[.682,.293,.026],accent:[.103,1.74,1.264],pale:[.76,2.031,1.61],
    lamp:[.275,2.196,1.425],lit:[.448,3.48,2.11],lacquer:[.018,.244,.194]},
  ruby:{
    cloth:[[1.222,.032,.024],[.856,.011,.053]],skirt:[.517,.014,.027],shade:[.111,.009,.019],
    belt:[.042,.018,.026],accent:[2.734,.45,.057],pale:[2.74,1.104,.164],
    lamp:[3.92,.347,.087],lit:[4.3,.813,.196],lacquer:[.582,.026,.019]},
  ivory:{
    cloth:[[1.293,1.259,1.15],[.726,1.147,1.315]],skirt:[.047,.268,.514],shade:[.017,.061,.176],
    belt:[.024,.427,.496],accent:[.151,1.587,1.86],pale:[1.91,1.822,1.641],
    lamp:[2.107,1.823,1.395],lit:[2.68,2.021,1.49],lacquer:[.049,.212,.435]},
  tide:{
    cloth:[[1.575,.295,.025],[1.886,.568,.057]],skirt:[.753,.107,.018],shade:[.029,.101,.158],
    belt:[.021,.04,.106],accent:[.124,1.162,1.394],pale:[2.742,1.413,.328],
    lamp:[3.751,1.243,.148],lit:[4.13,1.643,.325],lacquer:[.553,.112,.018]},
  reed:{
    cloth:[[.046,.11,.377],[.072,.281,.536]],skirt:[.052,.21,.476],shade:[.025,.041,.12],
    belt:[.098,.716,.948],accent:[.217,1.247,1.935],pale:[.754,1.984,2.381],
    lamp:[.335,1.555,3.172],lit:[.431,2.293,3.81],lacquer:[.033,.091,.193]},
  moth:{
    cloth:[[.333,.056,.661],[.653,.172,.91]],skirt:[.211,.04,.467],shade:[.079,.018,.148],
    belt:[.936,.189,.563],accent:[1.832,.485,2.321],pale:[2.161,1.227,2.728],
    lamp:[1.564,.711,3.176],lit:[2.275,.98,3.957],lacquer:[.225,.034,.339]},
  hare:{
    cloth:[[.284,.949,1.276],[.559,1.238,1.59]],skirt:[.833,1.064,1.375],shade:[.021,.203,.386],
    belt:[.137,.11,.332],accent:[2.122,.641,1.084],pale:[1.68,1.912,2.399],
    lamp:[.878,1.952,2.781],lit:[1.267,2.973,3.27],lacquer:[.091,.249,.403]}
}
export function workshop({id,variant}){
  return Object.hasOwn(workshops,id)?id:variant?'reed':'ruby'
}
export const dyes=id=>workshops[id]

// Draw a mon in a unit square. The same stencil is printed on curved
// lanterns, on the coat and on the drum skin. Small detail is a second ink
// pass, raised just above the first to keep stitches visible in motion.
const pair=[-1,1]
function stencil(draw){
  const shapes=[]
  const put=(detail,...points)=>shapes.push({detail,points})
  const diamond=(d,x,z,w,h)=>put(d,[x-w,z],[x,z+h],[x+w,z],[x,z-h])
  const oval=(d,x,y,w,h)=>{
    for(let i=0;i<8;i++){
      const a=i*Math.PI/4,b=a+Math.PI/4
      put(d,[x,y],[x+w*Math.sin(a),y+h*Math.cos(a)],[x+w*Math.sin(b),y+h*Math.cos(b)])
    }
  }
  draw(put,diamond,oval)
  return shapes
}
const motifs={
  crane:stencil((put,diamond)=>{
    for(const s of pair){
      put(0,[0,-.37],[s*.976,.61],[s*.754,-.072])
      put(0,[0,-.37],[s*.66,-.133],[s*.47,-.408])
      put(1,[s*.27,-.067],[s*.766,.328],[s*.512,-.011])
    }
    put(0,[-.177,-.29],[.052,.723],[.197,.697],[.166,-.341])
    put(0,[.058,.735],[.224,.711],[.61,.42],[.188,.521])
    put(0,[-.221,-.327],[.221,-.327],[0,-.941])
    diamond(1,.139,.754,.158,.123)
  }),
  peacock:stencil((put,diamond)=>{
    for(let i=-2;i<=2;i++){
      const a=i*.689,x=Math.sin(a),z=Math.cos(a)
      const P=(u,v)=>[x*u+z*v,z*u-x*v-.208]
      const t=i===0?1.16:Math.abs(i)===1?1.07:.944
      put(0,P(.09,0),P(.715,.219),P(t,0),P(.715,-.219))
      put(1,P(.47,0),P(.72,.113),P(t-.164,0),P(.72,-.113))
    }
    diamond(0,0,-.48,.282,.403)
    diamond(1,0,-.48,.124,.206)
  }),
  ruby:stencil((put,diamond)=>{
    for(const s of pair){
      put(0,[s*.047,.038],[s*.295,.507],[s*.97,.592],[s*.68,.257])
      put(0,[s*.173,-.04],[s*.887,.139],[s*.578,-.414],[s*.33,-.252])
      put(0,[s*.74,-.426],[s*.303,-.341],[s*.243,-.872])
      diamond(1,s*.479,-.084,.144,.139)
    }
    diamond(0,0,.582,.158,.358)
    diamond(0,0,-.346,.287,.218)
  }),
  ivory:stencil((put,diamond)=>{
    diamond(0,0,0,.298,.327)
    for(let i=0;i<6;i++){
      const a=i*Math.PI/3,x=Math.sin(a),z=Math.cos(a)
      const P=(u,v)=>[x*u+z*v,z*u-x*v]
      put(0,P(.192,0),P(.674,.287),P(.991,0),P(.674,-.287))
      put(1,P(.338,0),P(.643,.093),P(.786,0),P(.643,-.093))
    }
    diamond(1,0,0,.116,.13)
  }),
  tide:stencil((put,diamond,oval)=>{
    oval(0,0,.451,.406,.407)
    for(const s of pair){
      put(0,[s*.479,.517],[s*.852,.344],[s*.475,.228])
      put(0,[0,-.053],[s*.631,-.213],[s*.858,-.34],[0,-.293])
      put(0,[0,-.402],[s*.617,-.458],[s*.5,-.579],[0,-.711])
    }
    diamond(1,0,.441,.201,.2)
  }),
  reed:stencil((put,diamond)=>{
    for(const s of pair){
      put(0,[0,-.807],[s*.154,.032],[s*.875,.478],[s*.631,-.158])
      put(0,[s*.16,-.764],[s*.651,-.31],[s*.911,-.196],[s*.645,-.595])
      put(1,[s*.245,-.297],[s*.667,.274],[s*.43,-.159])
    }
    diamond(0,0,.451,.182,.534)
    diamond(1,0,.461,.064,.261)
  }),
  moth:stencil((put,diamond)=>{
    for(const s of pair){
      put(0,[s*.061,-.159],[s*.372,.559],[s*.923,.799],[s*.769,.045])
      put(0,[s*.107,-.259],[s*.816,-.06],[s*.496,-.744],[s*.289,-.654])
      put(0,[s*.034,.259],[s*.113,.591],[s*.261,.745])
      diamond(1,s*.57,.31,.144,.167)
      diamond(1,s*.46,-.382,.117,.107)
    }
    diamond(0,0,0,.111,.708)
  }),
  hare:stencil((put,diamond,oval)=>{
    for(const s of pair){
      put(0,[s*.121,-.018],[s*.133,.575],[s*.438,.972],[s*.498,.459])
      diamond(0,s*.839,.042,.112,.199)
      put(1,[s*.23,.109],[s*.343,.616],[s*.378,.321])
    }
    oval(0,0,-.352,.566,.509)
    for(const s of pair)diamond(1,s*.226,-.305,.088,.116)
    diamond(1,0,-.478,.089,.061)
  })
}
export function mon(g,d,P,base,accent){
  for(const shape of motifs[d.id]){
    const {detail,points}=shape
    if(detail&&!accent)continue
    const c=detail?accent:base
    const A=i=>P(points[i][0],points[i][1],detail)
    if(points.length===3)g.tri(A(0),A(1),A(2),c)
    else g.quad(A(0),A(1),A(2),A(3),c)
  }
}
