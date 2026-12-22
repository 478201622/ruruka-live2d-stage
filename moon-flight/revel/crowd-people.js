import {add,blend,clamp,mix,rad,smooth,sub} from '../sim.js'
import {times} from '../ornaments.js'
import {rod} from './stagecraft.js'
import {applausePose,cheerArm} from './procession-clap.js'

const {sin,cos,abs,max}=Math,tau=2*Math.PI
const ink=[.019,.01,.025],gold=[1.52,.73,.16],cream=[1.17,.91,.72],wax=[1.15,1.05,.91]
const skin=[.94,.52,.398],tan=[.74,.357,.233],rouge=[.89,.23,.22]
const cherry=[1.15,.19,.31],lilac=[.74,.45,.87],mint=[.29,.92,.74]
const coals=[[.038,.021,.033],[.026,.021,.044],[.098,.043,.047],[.043,.025,.048]]
// Outer silk, sash, contrast lining, thread. Shared across every level of detail.
const dyes=[
  [[.046,.132,.27],[.73,.15,.12],[.031,.046,.11],cream],
  [[.47,.038,.12],[.11,.064,.175],[.234,.021,.09],gold],
  [[.033,.245,.243],[.75,.378,.131],[.032,.089,.128],mint],
  [[.32,.119,.27],[.86,.49,.13],[.12,.048,.099],lilac],
  [[.714,.402,.346],[.201,.047,.105],[.547,.11,.145],cream],
  [[.128,.16,.36],[.488,.089,.05],[.053,.06,.14],lilac],
  [[.074,.081,.149],[.28,.412,.283],[.032,.059,.087],mint],
  [[.59,.074,.033],[.082,.122,.159],[.247,.042,.041],gold],
  [[.32,.527,.485],[.602,.081,.093],[.041,.189,.209],wax],
  [[.53,.296,.134],[.058,.274,.25],[.23,.069,.074],gold],
  [[.145,.062,.213],[.369,.135,.181],[.083,.023,.104],cream]
]

function space(p,yaw,k) {
  const c=cos(yaw*rad)*k,s=sin(yaw*rad)*k
  return (x,y,z)=>[p[0]+c*x+s*y,p[1]-s*x+c*y,p[2]+k*z]
}

// Oval cross sections, from the bottom up. Each row colours the interval below it.
const circles=Array.from({length:17},(_,n)=>Array.from({length:n},(_,i)=>{
  const a=tau*(i+.5)/n
  return [sin(a),cos(a),.796+.18*cos(a-.71)+.053*(i%2)]
}))
function silk(g,P,rows,n) {
  const ring=circles[n]
  let prev
  for(const [z,w,d,tint,x=0,y=0] of rows) {
    const points=[]
    for(const [sx,sy] of ring)points.push(P(x+w*sx,y+d*sy,z))
    if(prev)for(let i=0;i<n;i++){
      const j=(i+1)%n
      g.quad(prev[i],prev[j],points[j],points[i],times(tint,ring[i][2]))
    }
    prev=points
  }
}

function gem(g,P,x,y,z,w,d,h,tint,n=6) {
  const top=P(x,y,z+h),bottom=P(x,y,z-h)
  let l=P(x,y+d,z)
  for(let i=1;i<=n;i++) {
    const r=P(x+sin(tau*i/n)*w,y+cos(tau*i/n)*d,z)
    g.tri(top,l,r,times(tint,.98+.15*sin(tau*i/n)))
    g.tri(bottom,l,r,times(tint,.68+.12*sin(tau*i/n)))
    l=r
  }
}

function petal(g,at,tint,rot=0) {
  const o=at(0,0)
  for(let i=0;i<5;i++){
    const a=i*tau/5+rot,c=cos(a),s=sin(a)
    g.quad(o,at(.52*c-.33*s,.52*s+.33*c),at(c,s),at(.52*c+.33*s,.52*s-.33*c),tint)
  }
}

// Bow around the obi with both ankles still planted. The neck has its own
// pivot, so people can follow the dragon and fireworks above the horizon.
function pitch(P,a,pivot=0) {
  if(!a)return P
  const c=cos(a),s=sin(a)
  return (x,y,z)=>P(x,c*y-s*(z-pivot),pivot+s*y+c*(z-pivot))
}
// A curved mouth, lashes and a catchlight survive the lower detail tier.
// Separate silhouettes keep the same landmarks when the lens moves closer.
function watchingFace(g,v,H,t,action){
  const {seed,scale,tier}=v
  const thin=tier>1,low=tier===0
  const blink=(t+.413*seed)%3.42<.124||
    (v.hello>.58||action.smile>.81)&&sin(seed+t*3.44)>.49
  const depth=thin?.131:.139
  const rise=.008+.013*action.smile+.007*v.hello
  const width=.022+.004*(seed%4)
  const mouth=[.266,.042,.033]
  for(const s of [-1,1]){
    const iris=(x,z,up=0)=>H(s*(.053+x),depth-.42*x+up,z-.023)
    if(blink){
      for(const k of [-1,1])g.line(iris(0,.006),iris(k*.021,-.008),scale*(thin?.005:.008),ink)
    }else{
      if(!low){
        g.line(iris(-.02,-.005,-.002),iris(.018,-.005,-.002),.011*scale,wax)
        g.line(iris(-.018,.008),iris(.02,.01),.004*scale,ink)
      }
      g.line(iris(-.001,.01,.004),iris(-.002,-.017,.004),scale*(thin?.013:.017),ink)
      if(!low)g.line(iris(-.005,.004,.006),iris(-.005,-.003,.006),.0048*scale,wax)
    }
    if(!low){
      const brow=.041+.007*sin(seed)
      g.line(iris(-.017,brow),iris(.009,brow+.004),scale*(thin?.0038:.005),ink)
      g.line(iris(.009,brow+.004),iris(.024,brow-.002),.0039*scale,ink)
      g.line(iris(.01,-.031),iris(.032,-.028),scale*(thin?.0051:.008),rouge)
    }
    const mid=H(0,.137,-.077),edge=H(s*width,.131,-.077+rise)
    g.line(mid,edge,(thin?.0046:.0076)*scale,mouth)
    if(!low&&action.smile>.43)g.tri(mid,edge,H(0,.139,-.076+.008*action.smile),mouth)
  }
}

// Visitors sport small local festival knots, separate from the bearers' uniforms.
function hairPin(g,v,H,t,action){
  const {tier,seed,watching,scale}=v
  const open=smooth(Math.max(v.interest??1,v.hello)*1.8)
  if(tier===0||open<.025||g.view?.mirror)return
  const full=tier>1,side=seed%4===1?1:-1
  const angle=.106*sin(t*3+seed)+action.sway*3
  const C=cos(angle)*open,S=sin(angle)*open
  const P=(x,z,d=0)=>H(side*(.128+x*C-z*S),.095+d-.39*x,.071+z*C+x*S)
  const centre=P(0,0,.01)
  const flutter=sin(t*3.03+seed)*.013*action.live
  if(watching==='moth'){
    for(const s of [-1,1]){
      g.quad(centre,P(s*.009,.036),P(s*.073,.056),P(s*.052,.013),s<0?lilac:mint)
      g.tri(centre,P(s*.046,.004),P(s*.032,-.041),s<0?mint:lilac)
      if(full)g.line(centre,P(s*.059,.043,.004),.0039*scale*open,cream)
    }
    g.line(P(0,.031,.014),P(0,-.022,.014),.006*scale*open,gold)
  }else if(watching==='hare'){
    for(const s of [-1,1]){
      const tip=P(s*.039,.103+.01*s)
      g.quad(centre,P(s*.046,.047),tip,P(s*.011,.061),wax)
      g.tri(centre,P(s*.036,.079,.007),P(s*.017,.041,.009),cherry)
    }
    g.line(centre,P(.012+flutter,-.053,.012),.007*scale*open,mint)
  }else if(watching==='ruby'||watching==='ivory'){
    for(const s of [-1,1]){
      const end=P(.018+s*.022+flutter,-.063+.012*s)
      g.line(centre,end,.006*scale*open,cherry)
      g.tri(end,P(.014+s*.022+flutter,-.104),P(.026+s*.022+flutter,-.104),s<0?cherry:gold)
      if(full)gem(g,H,side*(.146+s*.022+flutter),.098,.008+.012*s,.015,.015,.014,gold,4)
    }
  }else if(watching==='crane'){
    petal(g,(u,w)=>P(.06*u,.06*w),seed%2?cream:cherry,.24)
  }else{
    const leaf=watching==='peacock'?mint:watching==='reed'?lilac:cream
    for(const s of [-1,1])g.quad(centre,P(.018,.028),P(.046+s*.032,.086-s*.039),P(.044,.003),s<0?leaf:gold)
    g.tri(centre,P(.036+flutter,-.067),P(.018,-.041),leaf)
  }
  if(full)gem(g,H,side*.128,.112,.071,.022*open,.018*open,.021*open,gold,4)
}

function compactHair(g,v,H,face,hair,t,action){
  const {seed,scale}=v
  const rear=times(hair,.85)
  const n=8
  for(let i=0;i<n;i++){
    const a=i*tau/n,b=(i+1)*tau/n
    const front=cos((a+b)*.5)>.23
    const at=(x,r,z)=>H(sin(x)*r,cos(x)*r,z)
    const l=at(a,.142,.053),r=at(b,.142,.053)
    const low=at(a,.13,-.085),next=at(b,.13,-.085)
    g.quad(low,next,r,l,front?face:rear)
    g.tri(low,next,H(0,.028,-.17),times(front?face:hair,.79))
    const top=at(a,.104,.146),edge=at(b,.104,.146)
    g.quad(l,r,edge,top,times(hair,1.08+.38*sin(a)))
    g.tri(top,edge,H(0,-.008,.183),times(hair,1.46))
    if(front)g.tri(l,r,at((a+b)*.5,.15,.019+.013*sin(seed+3*i)),hair)
    else if(seed%3===2)g.quad(low,next,at(b,.144,-.182),at(a,.144,-.198),hair)
  }
  if(seed%3===0)gem(g,H,0,-.099,.17,.082,.079,.083,hair,5)
  else if(seed%3===1)for(const s of [-1,1])gem(g,H,s*.116,-.081,.102,.068,.059,.079,hair,4)
  else g.line(H(-.093,-.11,.146),H(.092,-.129,.146),.012*scale,cherry)
  watchingFace(g,v,H,t,action)
  hairPin(g,v,H,t,action)
}

function ordinaryFace(g,v,H,hair,t) {
  const {seed,tier,scale,hello,cheer}=v,full=tier===3
  const blink=(t+seed*.73)%3.33<.118||(hello+.5*cheer)>.59&&cos(t*3+seed)>.2
  const smile=hello*.01+cheer*.006
  for(const d of [-1,1]){
    const iris=(x,z,depth=0)=>H(d*(.052+x),.127-x*.49+depth,-.025+z)
    if(full){
      g.line(iris(-.019,.039),iris(.005,.043),.0025*scale,hair)
      g.line(iris(.005,.043),iris(.025,.036),.0024*scale,hair)
      g.line(iris(.008,-.032),iris(.029,-.029),.004*scale,rouge)
      if(!blink){
        g.line(iris(-.018,.007,.002),iris(.019,.008,.002),.0035*scale,ink)
        g.line(iris(-.01,-.017),iris(.01,-.017),.003*scale,[.31,.15,.063])
        g.line(iris(-.018,-.003),iris(.016,-.003),.01*scale,wax)
      }
    }
    if(blink){
      for(const k of [-1,1])g.line(iris(0,.006),iris(k*.019,-.007),.004*scale,ink)
    }else{
      g.line(iris(-.001,.009,.004),iris(-.002,-.016,.004),.013*scale,ink)
      g.line(iris(-.005,.004,.006),iris(-.005,-.003,.006),.0037*scale,wax)
    }
    g.line(H(0,.133,-.078),H(.018*d,.13,-.072+smile),.0029*scale,[.382,.083,.052])
  }
}

function head(g,v,hair,face,H,t,action) {
  const {seed,tier,scale}=v,full=tier===3
  const cut=seed%5,short=cut===1||cut===4
  const dark=times(hair,.58)
  silk(g,H,[[-.151,.036,.047,null,0,.039],[-.117,.086,.094,face,0,.028],
    [-.046,.122,.123,face,0,.011],[.041,.132,.124,face,0,.008],[.088,.125,.116,hair]],full?14:9)
  if(full)for(const side of [-1,1])gem(g,H,side*.123,0,-.038,.018,.035,.041,face)

  if(action)watchingFace(g,v,H,t,action)
  else ordinaryFace(g,v,H,hair,t)

  // The front hairline leaves space for the eyes. Behind the ears the same
  // surface extends down to the collar, even as the head turns to the player.
  const n=full?14:9
  const rim=(a,h,r)=>H(sin(a)*r,cos(a)*r-.009,h)
  const fringe=a=>cos(a)>.64?.071:cos(a)>.2?-.098:(short?-.095:cut===2?-.233:-.151)
  for(let i=0;i<n;i++){
    const a=i*tau/n,b=(i+1)*tau/n
    const l=rim(a,.104,.148),r=rim(b,.104,.148)
    const low=rim(a,fringe(a),.146),next=rim(b,fringe(b),.146)
    const upper=rim(a,.168,.09),right=rim(b,.168,.09)
    const tone=times(hair,.9+.26*sin(a))
    g.quad(low,next,r,l,tone)
    g.quad(l,r,right,upper,times(hair,1.31+.24*sin(a)))
    g.tri(upper,right,H(0,-.015,.186),times(hair,1.46+.21*sin(a)))
    if(cos((a+b)*.5)>.51){
      const q=(a+b)*.5
      g.tri(rim(a,.104,.148),rim(b,.104,.148),rim(q+.18*sin(seed),.041+.017*cos(seed+a*5),.161),dark)
    }else if(full){
      g.tri(low,next,rim((a+b)*.5,fringe((a+b)*.5)-.022,.135),dark)
    }
  }
  if(action){
    hairPin(g,v,H,t,action)
    if(cut===1)for(const side of [-1,1]){
      gem(g,H,side*.132,-.07,.108,.061,.071,.068,hair,full?7:5)
      g.line(H(side*.181,-.061,.062),H(side*.145,-.128,.051),.009*scale,gold)
    }
  }
  if(cut===0||cut===3){
    silk(g,H,[[.108,.057,.069,null,0,-.108],[.168,.089,.093,hair,0,-.107],
      [.221,.061,.067,hair,0,-.104],[.237,.008,.009,hair,0,-.104]],full?9:6)
    g.line(H(-.119,-.133,.13),H(.133,-.105,.171),.008*scale,gold)
    if(full)gem(g,H,.134,-.105,.172,.018,.018,.018,cherry)
  }
  if(cut===4)gem(g,H,0,-.157,-.029,.082,.08,.17,hair)
  if(!short){
    const flower=seed%2?cherry:cream
    petal(g,(x,z)=>H(.141+x*.017,.043-x*.05,.087+z*.053),flower,.31)
    gem(g,H,.151,.044,.088,.013,.013,.014,gold,4)
    if(full){
      const end=H(.158,.047+.017*sin(t*4+seed),-.046)
      g.line(H(.148,.045,.078),end,.002*scale,gold)
      g.line(end,add(end,[0,0,-.034],scale),.006*scale,flower)
    }
  }
}

// The forward ankle remains planted for half a cycle. Its partner swings
// forward above the steps. The robe and sleeves trail that transfer of weight.
function yukata(g,v,P,step,swing,bob,sway,dye) {
  const {tier,seed,scale,amount}=v,full=tier===3
  const [coat,belt,rim,thread]=dye
  for(const side of [-1,1]){
    const phase=(step+(side>0?.5:0))%1
    const lead=amount*.82*(phase<.5?.25-phase:-.25+.5*smooth(2*phase-1))
    const rise=phase<.5?0:.093*amount*sin((phase-.5)*tau)
    const ankle=P(side*.086,lead,0)
    const floor=clamp((g.city.height(ankle[0],ankle[1])-v.p[2]+.012)/scale,-.14,.14)
    const foot=(x,y,z)=>P(x+side*.086,lead+y,z+rise+floor)
    silk(g,foot,full?[[0,.053,.112,null,0,.031],[.034,.064,.122,ink,0,.031],
      [.046,.062,.121,rim,0,.031],[.08,.05,.059,wax],[.227,.046,.049,wax,0,-lead*.46]]:
      [[0,.053,.11],[.04,.056,.109,ink],[.087,.049,.056,wax],[.22,.043,.049,wax]],full?7:4)
    if(full)for(const s of [-1,1])g.line(foot(.061*s,.035,.048),foot(0,.117,.061),.008*scale,belt)
  }
  const depth=.159+.047*abs(swing),motion=.014*swing
  const collar=times(coat,1.12)
  const rows=[[.135,.239,depth,null,motion],[.171,.239,depth,rim,motion]]
  if(full)rows.push([.185,.238,depth,thread,motion],[.241,.233,depth*.961,coat,motion])
  rows.push([.728+bob,.181,.146,coat,sway*.69],[.821+bob,.165,.131,coat,sway],
    [.982+bob,.163,.121,belt,sway],[1.15+bob,.201,.143,collar,sway],
    [1.222+bob,.19,.108,collar,sway],[1.257+bob,.079,.074,rim,sway])
  silk(g,P,rows,full?14:8)
  const chest=(x,y,z)=>P(x+sway,y,z+bob)
  silk(g,chest,[[1.228,.068,.066],[1.357,.052,.055,times(skin,.82)]],full?8:5)
  // Wrap the collar around the curved front to keep the crossing intact.
  const fold=(s,t,w,offset=0)=>{
    const x=s*(.098-.192*t+w),z=1.243-.263*t
    const y=z>1.15?mix(.15,.103,(z-1.15)/.093):mix(.127,.15,(z-.982)/.168)
    return chest(x,y*Math.sqrt(max(.1,1-(x/.19)**2))+.009+offset,z)
  }
  for(const s of [1,-1]){
    const at=(t,w)=>fold(s,t,w,s<0?.005:0)
    for(let j=0;j<(s>0?3:6);j++){
      const a=j/6,b=(j+1)/6
      g.quad(at(a,-.019),at(a,.024),at(b,.024),at(b,-.019),rim)
      g.quad(at(a,-.033),at(a,-.019),at(b,-.019),at(b,-.033),wax)
      if(full)g.line(fold(s,a,.016,.009),fold(s,b,.016,.009),.0028*scale,thread)
    }
    const knot=chest(0,-.162,.887)
    const u=chest(s*.153,-.191,.944),d=chest(s*.144,-.187,.818)
    g.tri(knot,u,d,belt)
    g.tri(u,d,chest(s*.103,-.12,.861),rim)
    if(full){
      g.line(u,d,.009*scale,thread)
      g.tri(chest(s*.06,-.166,.85),chest(0,-.16,.89),chest(s*.067,-.17,.688),belt)
    }
  }
  if(full){
    silk(g,chest,[[.887,.168,.131],[.905,.169,.13,thread]],14)
    gem(g,chest,0,.135,.896,.04,.019,.022,gold)
    gem(g,chest,0,-.177,.887,.046,.039,.034,thread)
  }
  const silkAt=(a,h)=>{
    const f=(h-.174)/.55
    return P(sin(a)*mix(.245,.189,f)+mix(motion,sway*.69,f),cos(a)*mix(depth+.007,.155,f),h+bob*f)
  }
  for(let j=0;j<(full?11:4);j++){
    const a=2.4*j+.27+seed,h=.306+.277*(.5+.5*sin(j*5.44+seed))
    const r=.038+.018*cos(j*2)
    const at=(x,z)=>silkAt(a+x*r*4.72,h+z*r)
    const tone=j%3===2?belt:thread
    if(full&&seed%3)petal(g,at,tone,j*.48)
    else g.quad(at(0,1),at(1,0),at(0,-1),at(-1,0),tone)
  }
}

// Both palms have a flat inside edge. A pointed ellipsoid only meets
// at one vertex and appears to leave a gap between the fingertips.
function clapHand(g,v,P,c,side,tone){
  const at=(x,y,z)=>P(c[0]+side*(x-.026),c[1]+y,c[2]+z)
  const pad=at(0,-.03,-.03),heel=at(0,.03,-.03)
  const top=at(0,.025,.073),tip=at(0,-.025,.073)
  const wrist=at(.046,-.026,-.029),back=at(.046,.026,-.029)
  const knuckle=at(.036,.028,.061),thumb=at(.036,-.028,.061)
  g.quad(pad,heel,top,tip,tone)
  g.quad(pad,wrist,thumb,tip,tone)
  g.quad(heel,back,knuckle,top,tone)
  g.quad(back,wrist,thumb,knuckle,times(tone,.87))
  g.quad(top,tip,thumb,knuckle,tone)
  if(v.tier>1){
    for(let j=-1;j<=1;j++){
      const upper=at(.013,.019*j+.003,.093-.012*abs(j))
      g.line(at(.022,.018*j,.035),upper,.01*v.scale,tone)
    }
    g.line(at(.019,-.02,-.005),at(.017,-.042,.047),.012*v.scale,tone)
  }
}

// Rotate about the centre of the hand, so the spark keeps touching it
// as the fingers open. The left thumb is on the outside of the upturned palm.
function receiveHand(g,v,P,c,tone,action) {
  const open=action.raise
  const turn=(-.18+.48*action.side)*open,roll=(.88+.36*action.live)*open
  const x=cos(turn),y=sin(turn),s=sin(roll),k=cos(roll)
  const palm=(r,d,h)=>{
    const reach=d*k+h*s
    return P(c[0]+r*x+reach*y,c[1]-r*y+reach*x,c[2]+h*k-d*s)
  }
  if(v.tier===0||g.view?.mirror){
    g.line(P(...c),palm(0,0,.081*open),.027*v.scale,tone)
    return
  }
  silk(g,palm,[[-.048,.01,.008],[-.038,.029,.024,tone],[.034,.043,.035-.016*open,tone],
    [.058,.022,.014,tone],[.059,.001,.001,tone]],v.tier===3?6:4)
  if(v.tier===1)return
  for(let i=-1.5;i<2;i++){
    const end=palm(i*(.017+.006*open),-.012*open,.086+.017*open-abs(i)*.009)
    g.line(palm(i*.016,0,.026),end,.0097*v.scale,tone)
  }
  g.line(palm(-.021,0,-.007),palm(-.037-.032*open,-.014*open,.043),.012*v.scale,tone)
}

function sleeve(g,v,P,a,b,c,dye,t,clap=0,receive=null) {
  const [coat,belt,rim,thread]=dye
  const side=Math.sign(a[0]),full=v.tier===3
  const shoulder=P(...a),elbow=P(...b),hand=P(...c)
  const q=blend(elbow,hand,.84)
  const n=full?7:5
  rod(g,shoulder,elbow,.093*v.scale,.102*v.scale,coat,n)
  const handTone=v.watching&&v.seed%5===1?tan:skin
  rod(g,elbow,q,.1*v.scale,(.074-.022*clap)*v.scale,coat,n)
  rod(g,q,hand,(.046-.014*clap)*v.scale,(.036-.014*clap)*v.scale,handTone,n)
  rod(g,blend(elbow,q,.875),q,(.081-.017*clap)*v.scale,(.079-.022*clap)*v.scale,rim,n)
  gem(g,P,...a,.089,.093,.082,coat,n)
  gem(g,P,...b,.098,.096,.076,coat,n)
  const tail=.215+.038*sin(v.seed*.8+t*2.35)
  const outer=(point,x,z)=>P(point[0]+side*x,point[1]-.021,point[2]+z)
  const end=blend(b,c,.76)
  for(const s of [-1,1]){
    const l=outer(b,s*.08,-.024),r=outer(end,s*.061,-.032)
    const low=outer(b,s*.079,-tail-.084),next=outer(end,s*.067,-tail)
    g.quad(l,r,next,low,s>0?coat:rim)
    g.line(low,next,.011*v.scale,thread)
    if(full&&s>0){
      const mid=blend(low,r,.56)
      const at=(x,z)=>add(add(mid,sub(l,r),x*.258),[0,0,z*.035],v.scale)
      petal(g,at,thread)
    }
  }
  for(const [point,x,h] of [[b,.08,-.084],[end,.061,0]]){
    const l=outer(point,x,-tail+h),r=outer(point,-x,-tail+h)
    g.quad(outer(point,x,0),outer(point,-x,0),r,l,coat)
    g.line(l,r,.008*v.scale,belt)
  }
  if(clap>.43)return clapHand(g,v,P,c,side,handTone)
  if(receive)return receiveHand(g,v,P,c,handTone,receive)
  if(full||v.watching){
    const palm=(x,y,z)=>P(c[0]+x,c[1]+y,c[2]+z)
    silk(g,palm,[[-.054,.009,.01],[-.043,.03,.027,handTone],[.026,.043,.035,handTone],
      [.056,.024,.021,handTone],[.058,.001,.001,handTone]],n===5?4:6)
  }else gem(g,P,...c,.045,.042,.066,handTone,n)
  if((full||v.watching)&&c[2]>1.23){
    for(let i=-1;i<=1;i++){
      g.line(P(c[0]+i*.016,c[1],c[2]+.02),P(c[0]+i*.025,c[1]+.004,c[2]+.086-abs(i)*.013),
        .011*v.scale,handTone)
    }
  }
}

function accessory(g,v,P,hand,t,swing,dye,lights,flourish) {
  const [x,y,z]=hand,{prop,seed,tier,scale,cheer}=v
  const [coat,belt,rim,thread]=dye,lit=[3.4,1.17,.26],full=tier===3
  const h=P(x,y,z)
  if(prop==='shade'){
    const A=(x,y,z)=>P(x+.026,y-.046,z)
    const top=A(0,0,2.038),n=full?24:tier===2?16:tier?10:7
    const color=seed%2?[.694,.042,.103]:[.047,.265,.342]
    const edge=(a,r)=>A(sin(a)*r,cos(a)*r,2.038-.43*r-.07*r*sin(a))
    g.line(P(x+.029,y+.026,z-.151),top,.015*scale,ink)
    for(let i=0;i<n;i++){
      const a=i*tau/n+flourish,b=(i+1)*tau/n+flourish
      const left=edge(a,.561),right=edge(b,.561)
      g.tri(top,left,right,times(color,.85+.13*(i%2)+.19*sin(a)))
      if(tier>0){
        g.line(left,right,.008*scale,thread)
        g.line(top,left,.0048*scale,rim)
      }
      if(tier>1){
        g.line(edge(a,.462),edge(b,.462),.013*scale,cream)
        if(i%(full?6:4)===0)
          petal(g,(x,y)=>add(edge(a+.095+x*.107,.36+y*.041),[0,0,.006*scale]),thread,a)
        if(full&&i%3===0)g.line(edge(a,.388),A(0,0,1.78),.004*scale,gold)
      }
    }
    if(tier>1)gem(g,A,0,0,2.042,.045,.045,.069,ink)
  }else if(prop==='lamp'||prop==='bag'){
    const lamp=prop==='lamp'
    const L=(r,d,h)=>P(x+r+.021*sin(3.1*t+seed),y-.026*swing+d,z-.315+h)
    const tone=lamp?lit:belt
    if(tier>1){
      for(const s of [-1,1])g.line(h,L(s*.062,0,.127),.007*scale,lamp?ink:gold)
      silk(g,L,[[-.137,.065,.065],[-.107,.075,.075,ink],[-.071,.11,.104,tone],
        [.07,.109,.108,tone],[.106,.075,.073,tone],[.138,.067,.063,ink],[.141,0,0,ink]],full?10:6)
      if(full){
        for(const z of [-.067,-.031,.004,.039,.074]){
          const ribbon=lamp?[1.43,.18,.017]:thread
          silk(g,L,[[z,.112,.109],[z+.006,.112,.109,ribbon]],9)
        }
        g.line(L(0,0,-.136),L(0,.026*swing,-.224),.01*scale,cherry)
      }
    }else{
      g.line(h,L(0,0,.089),.007*scale,ink)
      gem(g,L,0,0,0,.132,.12,.153,tone,4)
    }
    if(lamp)lights.push([L(0,0,.013),.54*scale,[2.58,.62,.095],.51])
  }else if(prop==='fan'){
    const a=.33+.51*sin(4.1*t+seed)+.37*cheer+flourish
    const fan=(u,r)=>P(x+sin(a+u)*r,y+.061+r*.21,z+cos(a+u)*r)
    const n=full?12:tier>1?8:tier?5:3
    const base=fan(0,.04)
    g.line(h,base,.013*scale,gold)
    for(let i=0;i<n;i++){
      const l=1.86*(i/n-.5),r=l+1.86/n,outer=fan(l,.252),next=fan(r,.252)
      const shade=times(seed%2?cream:cherry,.72+.24*(i%2))
      if(tier>1){
        g.quad(fan(l,.084),fan(r,.084),next,outer,shade)
        g.line(outer,next,.007*scale,rim)
        g.line(base,outer,.003*scale,gold)
      }else g.tri(base,outer,next,shade)
    }
  }else if(prop==='wand'){
    const tilt=.9*sin(t*4+seed)*cheer+flourish
    const tip=P(x+.29*sin(tilt),y,z+.29*cos(tilt))
    const c=seed%3?[.47,2.2,3.5]:[3.87,.51,1.23]
    g.line(h,tip,.016*scale,c)
    g.line(h,blend(h,tip,.18),.021*scale,ink)
    lights.push([blend(h,tip,.71),.35*scale,c,.5])
  }
}

// The small silhouettes use the same poses and hand anchors as close shots.
function outline(g,v,P,H,face,hair,dye,sway,bob,swing,t,action) {
  const {tier,scale}=v,[coat,belt,rim,thread]=dye
  for(const s of [-1,1]){
    const offset=-s*swing*.17
    const ankle=P(s*.089,offset,.045)
    g.line(ankle,P(s*.089,0,.181),.049*scale,wax)
    g.line(ankle,P(s*.089,offset+.13,.037),.052*scale,ink)
  }
  silk(g,P,[[.114,.241,.19],[.772+bob,.173,.135,coat,sway],
    [.965+bob,.182,.136,belt,sway],[1.181+bob,.225,.13,coat,sway],[1.26+bob,.094,.09,rim,sway]],tier?6:4)
  const detailed=action&&tier&&!g.view?.mirror
  if(detailed){
    g.line(P(sway,0,1.222+bob),P(sway,0,1.32+bob),.051*scale,face)
    compactHair(g,v,H,face,hair,t,action)
  }else{
    const cap=(a,r,h)=>H(sin(a)*r,cos(a)*r,h-1.408)
    const n=tier?8:6
    for(let i=0;i<n;i++){
      const a=i*tau/n,b=(i+1)*tau/n,front=cos((a+b)*.5)>.23
      const l=cap(a,.145,1.474),r=cap(b,.145,1.474)
      const low=cap(a,.138,1.313),next=cap(b,.138,1.313)
      const tint=front?face:hair
      g.quad(low,next,r,l,tint)
      g.tri(low,next,H(0,0,-.198),times(tint,.74))
      g.tri(l,r,H(0,0,.214),times(hair,1.27))
      if(tier&&front)g.tri(l,r,cap((a+b)*.5,.147,1.429),hair)
    }
    if(action&&!g.view?.mirror)watchingFace(g,v,H,t,action)
    if(tier&&v.seed%3)gem(g,H,.01,-.116,.115,.091,.078,.11,hair,4)
  }
  if(tier)for(const s of [-1,1]){
    if(!detailed){
      const x=.054*s
      g.line(H(x,.137,-.019),H(x,.137,-.044),.013*scale,ink)
    }
    g.line(P(.079*s,-.17,.897),P(.134*s,-.19,.889),.062*scale,belt)
    g.line(P(s*.11,.122,1.214),P(0,.153,1.105),.014*scale,thread)
    g.line(P(s*.093,.161,.366),P(s*.083,.166,.419),.027*scale,thread)
  }
}

// One pose for the guest and the neighbour passing them a spark. No state
// depends on whether this person is in frame, near the camera or reflected.
function guestPose(v,t,calm) {
  const {seed,p,amount,yaw,scale,prop,cheer}=v
  const base=space(p,yaw,scale)
  const step=(v.distance/(.82*scale)+seed*.35)%1
  const swing=amount*cos(step*tau)
  const live=calm?.31:1
  const breath=sin(t*(1.67+.053*(seed%7))+seed)*live
  const action=v.watching?applausePose(v,t,calm):null
  const bob=.011*breath+.015*amount*abs(swing)+.042*cheer+(action?.bob||0)
  const sway=.019*swing+.014*breath+(action?.sway||0)
  const time=t*(calm?.45:1)
  const age=v.greeting?.age??-1
  const bow=-.24*live*smooth(age/.31)*smooth((.81-age)/.42)*(1-.38*amount)+(action?.lean||0)
  const offer=live*smooth((age-.12)/.46)*smooth((2.09-age)/.76)
  const torso=pitch(base,bow,.81)
  const P=bow?(x,y,z)=>z>.81?torso(x,y,z):base(x,y,z):base
  // Lantern pairs on the tidal flats lift in a travelling wave, then turn
  // to one another at each pause. Their hands share the timing of the gift.
  const parade=!v.stage&&p[2]<.12&&prop==='lamp'?
    (.26+.16*sin(time*2.35-.71*(p[0]+p[1]))+.25*(1-amount))*live:0
  return {P,action,step,swing,live,bob,sway,time,age,bow,offer,breath,parade}
}

function guestArm(v,pose,s) {
  const {seed,prop,hello,cheer}=v
  const {sway,bob,swing,parade,action,offer,time,breath}=pose
  const greeting=s<0?hello:0
  const special=s>0&&prop==='shade'
  const fan=s>0&&prop==='fan',stick=s>0&&prop==='wand'
  const lift=max(greeting,cheer*(s>0||seed%3===1?1:.4),s>0&&!special?max(parade,.84*offer):0)
  const wave=sin(time*(6.8+.22*(seed%4))+seed)
  const shoulder=[s*.173+sway,.004,1.143+bob]
  const elbow=[s*(.249+.104*lift)+sway,.024+.061*s*swing,.91+.236*lift+bob]
  const x=s*(.285+.09*lift+.105*lift*wave)+sway
  const y=.173+.151*s*swing+.086*lift
  const z=.779+.774*lift+.025*breath+bob
  const hand=special?[.201,.154,1.084+bob]:
    fan?[.234+.107*lift+.029*wave,.264,1.018+.499*lift+bob+.05*wave]:
    stick?[x,.232,1.031+.582*lift+bob]:[x,y,z]
  if(action)return cheerArm(v,action,s,shoulder,elbow,hand,bob,sway)
  return {shoulder,elbow,hand}
}

export function relayPalm(v,t,calm) {
  const pose=guestPose(v,t,calm)
  return pose.P(...guestArm(v,pose,-1).hand)
}

export function drawGuest(g,v,t,calm,lights) {
  const {seed,tier,yaw,scale,prop,hello}=v
  const dye=dyes[(seed+Math.floor(seed/11)*4)%dyes.length]
  const hair=coals[(seed*13)%4],face=seed%5===1?tan:skin
  const pose=guestPose(v,t,calm)
  const {P,action,step,swing,live,bob,sway,time,age,bow,offer}=pose
  const sky=v.stage?.id==='dragon'||v.stage?.id==='hanabi'
  const gaze=sky?(.33+.084*live*sin(time*1.46+seed*.055))*(1-hello):(v.gaze||0)
  let look=v.look,tilt=gaze+1.57*bow+(action?.tilt||0)
  if(action?.raise){
    const focus=action.raise*(calm?.38:1)*(1-.3*hello)
    look=mix(look,-34+16*action.side,focus)
    tilt=mix(tilt,.286+.055*action.side,focus)
  }
  const H=pitch(space(P(sway,.006,1.408+bob),yaw+look,scale),tilt)
  if(tier>1){
    yukata(g,v,P,step,swing,bob,sway,dye)
    head(g,v,hair,face,H,time,action)
  }else outline(g,v,P,H,face,hair,dye,sway,bob,swing,time,action)

  let flourish=.62*offer*sin(age*6.72)+(action?.wave||0)
  if(prop==='shade')flourish=calm?.22*offer:tau*((v.greeting?.repeat?2:1)*smooth((age-.12)/1.58)%1)
  for(const s of [-1,1]){
    const handProp=s>0&&prop!=='sleeve'
    const {shoulder,elbow,hand}=guestArm(v,pose,s)
    const clap=action?.clap||0
    const receive=s<0&&action?.raise?action:null
    if(tier>1)sleeve(g,v,P,shoulder,elbow,hand,dye,time,clap,receive)
    else{
      const a=P(...shoulder),b=P(...elbow),c=P(...hand)
      g.line(a,b,.118*scale,dye[0])
      const wrist=action?blend(b,c,.78):c
      g.line(b,wrist,(.084-.022*clap)*scale,dye[0])
      g.line(blend(b,c,action?.81:.84),c,(.04-.015*clap)*scale,face)
      if(tier)g.quad(b,wrist,add(wrist,[0,0,-.161],scale),add(b,[0,0,-.231],scale),dye[0])
      if(receive&&clap<=.43)receiveHand(g,v,P,hand,face,receive)
      else if(action&&tier&&!g.view?.mirror){
        if(clap>.43)clapHand(g,v,P,hand,s,face)
        else{
          const palm=(x,y,z)=>P(hand[0]+x,hand[1]+y,hand[2]+z)
          silk(g,palm,[[-.04,.032,.027],[.04,.04,.034,face],[.069,.015,.014,face]],4)
        }
      }
    }
    if(handProp)accessory(g,v,P,hand,time,swing,dye,lights,flourish)
  }
}
