// A shrine-side omikuji desk: bell, tied fortunes and a tipped bamboo
// cylinder. The sampled draw never chooses a fate or mutates the ledger.
import {smooth} from '../sim.js'
import {counterLayout} from '../stalls/registry.js'
import {box,lathe,scale} from './pavilions.js'
import {star,tau,rod} from './stagecraft.js'
import {sides,ink,wine,red,brass,gold,paper,cream,pink,timber,mapped,lantern,letter,crest,blossom} from './market-craft.js'

const {cos,sin,abs,PI}=Math
const coral=[1.98,.136,.053],cedar=[.482,.063,.016],tile=[.027,.046,.106],rose=[1.731,.699,.714]
const label={great:'大吉',medium:'中吉',small:'小吉',gentle:'ゆる吉'}
const [cup]=counterLayout('fortune')

function shrine(s){
 const {low}=s
 box(s,0,.472,.046,1.14,.068,2.342,wine)
 box(s,0,.394,.742,1.102,.029,1.528,tile)
 for(const e of sides){
   const x=1.105*e
   box(s,x,.147,.009,.074,.375,2.293,cedar)
   box(s,x,-.246,.122,.038,.023,2.138,red)
   for(const z of [.04,.65,2.113])box(s,x,.145,z,.096,.434,.081,brass)
   if(!low)box(s,x,-.294,.793,.009,.005,1.281,gold)
 }
 // Upturned tiled eaves with a slim line of beaten gold on the fascia.
 box(s,0,.074,2.228,1.195,.529,.109,red)
 const n=low?8:20
 const eave=(i,y,h)=>[1.278*(i/n*2-1),y,h+.123*(i/n*2-1)**4]
 for(let i=0;i<n;i++){
   const a=eave(i,-.626,2.338),b=eave(i+1,-.626,2.338)
   const c=eave(i+1,.036,2.639),d=eave(i,.036,2.639)
   s.quad(a,b,c,d,tile)
   s.quad(c,d,eave(i,.627,2.318),eave(i+1,.627,2.318),tile)
   s.quad(a,b,eave(i+1,-.614,2.229),eave(i,-.614,2.229),cedar)
   s.line(a,b,.017,gold);s.line(d,c,.035,brass)
   if(!low){
     s.line(a,d,.019,[.063,.107,.19])
     s.oval(a[0],a[1]-.011,a[2],.018,.023,gold,6)
   }
 }
 crest(s,'おみくじ処',-.541,2.446,1.244,.393,wine)
 for(const e of sides){
   lantern(s,e*.923,-.429,2.041,.147,coral,e)
   const a=[e*.823,-.249,2.284],b=[e*.436,-.24,2.173],c=[0,-.233,2.139]
   s.path([a,b,c],.023,brass)
   if(!low)for(let j=0;j<2;j++){
     const x=e*(.203+.37*j),z=2.156+.052*j
     s.path([[x,-.25,z],[x-.027,-.25,z-.071],[x+.032,-.25,z-.084],[x,-.25,z-.154]],.019,paper)
   }
 }
 box(s,0,-.024,.038,1.136,.476,.632,timber)
 box(s,0,-.533,.193,1.008,.044,.482,wine)
 if(!low)for(let j=0;j<17;j++){
   const x=(j-8)*.119
   box(s,x,-.57,.223,.013,.013,.411,cedar)
   if(!(j%4))blossom(s,x,-.593,.428,.078,gold,j)
 }
 box(s,0,-.076,.636,1.212,.545,.046,brass)
 box(s,0,-.071,.682,1.207,.56,.13,cedar)
 box(s,0,-.091,.811,1.234,.555,.046,timber)
 s.line([-1.18,-.653,.836],[1.18,-.653,.836],.006,gold)
}

function tiedSlips(s,count){
 // Two cords for folded notes. The newest notes carry a vermilion seal.
 for(const x of [.277,.993]){
   box(s,x,.092,.85,.033,.067,.97,cedar)
   box(s,x,.073,1.795,.047,.081,.042,brass)
   s.ball([x,.074,1.856],[.043,.043,.05],gold,7)
 }
 for(let j=0;j<2;j++){
   const h=1.67-j*.374
   s.path([[.28,.056,h],[.628,.049,h-.051],[.99,.056,h]],.01,brass)
   for(let i=0;i<5;i++){
     const x=.357+i*.138,z=h-.049+abs(i-2)*.019
     const k=i+j*5,a=k<count
     if(!a&&k%3===0)continue
     const d=.026*sin(s.t*1.764+k*5.31)+.019
     const p=(u,w)=>[x+u+d*w,y-.028*w,z-w*.243],y=.012-.016*sin(s.t+k*4.18)
     const c=a?cream:(k%2?rose:paper)
     s.quad(p(-.044,-.102),p(.046,-.102),p(.032,.35),p(-.018,.35),c)
     s.quad(p(-.024,.35),p(.028,.35),p(.039,1),p(-.046,.933),c)
     s.line(p(-.031,.313),p(.03,.348),.012,a?red:brass)
     if(!s.low){
       s.line(p(-.031,.552),p(-.013,.986),.004,brass)
       if(a)blossom(s,x+d*.72,y-.032,z-.179,.021,red,k)
     }
   }
 }
}

// Pair of closed eyes, mask markings and a red bib on the guardian fox.
function guardian(s){
 const x=-.8,y=-.143
 box(s,x,y,.86,.215,.23,.079,red)
 box(s,x,y,.941,.222,.232,.032,brass)
 s.ball([x,y,1.169],[.145,.155,.212],paper,11)
 s.ball([x,y,1.483],[.196,.17,.164],cream,12)
 s.ball([x,y-.118,1.431],[.111,.089,.079],cream,9)
 for(const e of sides){
   s.tri([x+e*.052,y-.05,1.575],[x+e*.179,y-.06,1.51],[x+e*.19,y-.093,1.775],cream)
   s.tri([x+e*.077,y-.104,1.579],[x+e*.164,y-.106,1.53],[x+e*.175,y-.111,1.721],coral)
   s.ball([x+e*.064,y-.113,1.025],[.056,.061,.054],cream,7)
   s.path([[x+e*.058,y-.168,1.492],[x+e*.093,y-.162,1.489],[x+e*.133,y-.14,1.512]],.007,ink)
   s.line([x+e*.11,y-.158,1.471],[x+e*.141,y-.139,1.48],.006,red)
 }
 s.ball([x,y-.21,1.451],[.022,.008,.015],ink,6)
 s.tri([x-.146,y-.131,1.342],[x+.146,y-.131,1.342],[x,y-.2,1.124],red)
 s.ball([x,y-.19,1.273],[.039,.03,.04],gold,8)
 blossom(s,x,y-.176,1.559,.033,red,.267)
}

export function fortuneMotion(age=4,calm=false){
 const f=smooth(age/.739),shake=sin(f*PI)*(calm?.28:1)
 const retire=1-smooth((age-2.863)/.504)
 return {
   lift:.167*shake,roll:.318*sin(f*PI*5)*shake,
   stick:smooth((age-.489)/.442)*retire,
   reveal:smooth((age-.772)/.33)*retire
 }
}

function drawCup(s,m){
 const {x,y}=cup
 lathe(s,x,y,[[.302,.86,wine],[.304,.892,brass],[.276,.938]],12,wine)
 const p=([u,d,h])=>[x+u*cos(m.roll)-h*sin(m.roll),y+d,.941+m.lift+u*sin(m.roll)+h*cos(m.roll)]
 const tilted=mapped(s,p)
 lathe(tilted,0,0,[[.212,0,brass],[.212,.044,wine],[.198,.071,red],[.198,.487,brass],
   [.213,.5,gold],[.213,.539,wine],[.186,.553]],8,ink)
 for(const h of [.073,.453])lathe(tilted,0,0,[[.2,h,brass],[.2,h+.021]],8)
 const diamond=[[-.153,-.212,.259],[0,-.212,.419],[.153,-.212,.259],[0,-.212,.101]]
 tilted.quad(...diamond,cream)
 s.path([...diamond,diamond[0]].map(p),.009,brass)
 letter(tilted,'吉',(u,v)=>[(u-5)*.014,-.219,.255+(5-v)*.014],.006,wine)
 const n=s.low?9:16
 for(let i=0;i<n;i++){
   const a=i*tau/n,r=.149*(i%2?.608:1),h=.698+.087*cos(2.484*i)
   const q=(z,k)=>[k*r*cos(a),k*r*sin(a),z]
   rod(tilted,q(.536,1),q(h,1.304),.018,.018,i%3?paper:gold,5)
   tilted.line(q(h-.031,1.23),q(h+.003,1.307),.018,i%2?red:wine)
 }
 const k=m.stick,b=[0,-.079-.248*k,.492+.277*k],tip=[k*.16,-.102-.256*k,.842+.333*k]
 rod(tilted,b,tip,.018,.022,cream,6)
 tilted.line(tip,[tip[0],tip[1],tip[2]-.049],.024,red)
 if(k>.1)s.glow(p(tip),.253*k,gold,.546)
}

function unfold(s,k,fortune){
 if(k<.01)return
 const x=cup.x+.127,y=-.739,z=2.012,h=.994*k
 const width=.243*smooth(k/.36),bottom=z-h
 const at=(u,v,depth=0)=>[x+u*width,y-.073*v*v-depth,z-v*h]
 for(let j=0;j<6;j++){
   const a=j/6,b=(j+1)/6
   s.quad(at(-1,a),at(1,a),at(1,b),at(-1,b),scale(paper,1.064-.192*b))
   for(const e of sides)s.line(at(e*.889,a,.004),at(e*.889,b,.004),.005,red)
 }
 for(const v of [0,1]){
   rod(s,at(-1.159,v),at(1.159,v),.022,.022,cedar,7)
   for(const e of sides)s.ball(at(1.162*e,v),[.027,.029,.03],gold,7)
   s.line(at(-.895,v?.934:.063,.005),at(.895,v?.934:.063,.005),.005,red)
 }
 if(k<.399)return
 const words=label[fortune]||'吉'
 for(const [i,ch] of [...words].entries()){
   letter(s,ch,(u,v)=>at((u-5)*.107,.472+(i-(words.length-1)/2)*.308+(v-5)*.0238,.013),.009,wine)
 }
 blossom(s,x+.097,y-.081,bottom+.151,.061,red,.434)
 for(let j=0;j<9;j++){
   const a=tau*j/9+.22*s.t
   const v=[x+.421*cos(a),y-.017,1.531+.489*sin(a)]
   star(s,v,.027*k*(1+.446*sin(s.t*6.14+j)),j%2?pink:gold,1,a)
 }
 s.glow([x,y+.154,1.561],.964,gold,.147*k)
}

export function fortuneBooth(s,pulse,state){
 shrine(s)
 tiedSlips(s,state.count||0)
 guardian(s)
 const motion=fortuneMotion(pulse?.age,s.calm)
 drawCup(s,motion)
 unfold(s,motion.reveal,pulse?.fortune||state.fortune)
}
