import {smooth} from '../sim.js'
import {tau,rod,star,gate} from './stagecraft.js'
import {lathe,scale,box} from './pavilions.js'
import {sides,brass,cream,gold,ice,ink,night,paper,pink,red,wine,jade} from './market-craft.js'
import {joint,burst} from './vignette-craft.js'
const {sin,cos,PI}=Math
const glass=[.044,.389,1.128],surf=[.273,1.971,2.278],sea=[.065,.447,.748],pearl=[1.936,2.33,2.46]

function fins(s,x,y,z,f){
 const g=joint(s,[x,y,z],-.449*cos(f*PI),.13*sin(f*tau),.383)
 g.ball([0,0,0],[.136,.061,.077],red)
 g.ball([-.061,0,.024],[.063,.064,.049],paper)
 g.oval(-.082,-.061,.018,.019,.023,ink,7)
 g.tri([-.01,0,.071],[.079,.025,.127],[.091,0,.052],pink)
 for(const e of sides){
   g.tri([.104,0,.031*e],[.219,.057*e,.124*e],[.163,0,0],e<0?red:gold)
   g.line([.119,0,.031*e],[.223,.059*e,.123*e],.009,cream)
 }
}

function splash(s,x,y,z,a){
 if(a<0||a>.751)return
 const f=a/.751,r=.031+.225*f
 s.ring([x,y,z],[r,0,0],[0,r,0],.009*(1-f),surf,1,15)
 for(let i=0;i<9;i++){
   const d=.1+.213*f,u=tau*i/9
   const p=[x+d*cos(u),y+d*sin(u),z+(1.36+(i%3)*.511)*f*(1-f)]
   const w=.024*(1-f)
   s.ball(p,[w,w,w*1.81],i%2?ice:pearl,5)
 }
}

export function net(s,q,a){
 const {low,t}=s,n=low?11:20
 // The trial bowl clips to the railing; the fish never swims through
 // the nearby goldfish stall or its playable water rectangle.
 box(s,0,.003,-.274,.511,.236,.047,wine)
 for(const e of sides)box(s,.37*e,.193,-.34,.04,.093,.114,brass)
 lathe(s,0,-.037,[[.259,-.231,night],[.384,-.158,red],[.401,-.056,gold],[.407,-.013]],n,sea)
 s.ring([0,-.037,-.01],[.387,0,0],[0,.387,0],.018,brass,1,n)
 s.ring([0,-.037,-.004],[.358,0,0],[0,.358,0],.008,ice,1,n)
 const side=q.choice==='thick'?1:-1
 const jump=smooth((a-.32)/.974),lift=sin(jump*PI)
 const dart=.153*side*cos(jump*PI)+.027*sin(t*2.32)*(1-lift)
 fins(s,dart,-.175,.012+.611*lift,jump)
 for(const e of sides){
   const thick=e>0,k=e===side?gate(a,0,.472,.67,1.266):0
   const raise=e===side?gate(a,.594,1.07,1.257,1.761):0
   const p=[e*(.229-.185*k),.026-.165*k,.257-.302*k+raise*.282+.02*sin(t*3+e)]
   const g=joint(s,p,-e*(.361+.57*raise),k*1.457)
   const tint=thick?jade:red,r=.188
   // The paper is set inside the hoop. The thicker one has a visible
   // second rim and different dyed handle, also in the resting frame.
   g.oval(0,0,0,r,r,thick?paper:pearl,n)
   g.ring([0,0,0],[r,0,0],[0,0,r],thick?.022:.014,tint,1,n)
   g.ring([0,-.002,0],[r-.024,0,0],[0,0,r-.024],.004,thick?gold:ice,1,n)
   if(thick)g.ring([0,-.009,0],[r-.042,0,0],[0,0,r-.042],.004,brass,1,n)
   rod(g,[0,0,-.193],[0,0,-.517],.016,.028,tint,7)
   g.ball([0,0,-.492],[.034,.034,.039],gold,6)
   if(e===side){
     const torn=gate(a,.65,.94,1.683,2.044)
     if(torn>0){
       // The escaping fish leaves a hole in thin paper, a wet ring in thick.
       g.oval(0,-.009,0,.092*torn,.078*torn,thick?surf:night,10)
       g.path([[-.087,-.014,.038],[-.05,-.014,0],[.021,-.014,.073],[.069,-.014,.032]],.011,cream)
     }
   }
 }
 splash(s,.088*side,-.166,0,a-.326)
 splash(s,-.138*side,-.156,0,a-1.111)
 burst(s,[0,-.171,.597],a-.601,.713,[ice,cream,gold])
}

function valve(g,top){
 const n=g.low?16:32,m=g.low?3:6
 // Fluted radial fans. Adjacent ribs repeat the same wave on the rim.
 const point=(i,j)=>{
   const f=j/m,u=(i/n-.5)*1.897,b=i%2?.956:1
   const r=f*(.398+.14*cos(u*1.951))*b
   return [r*sin(u),-r*cos(u),top*(.126*sin(f*PI)+.019*f+.016*(i%2)*f)]
 }
 for(let i=0;i<n;i++){
   const shade=i%4<2?sea:glass
   for(let j=0;j<m;j++){
     const tint=top<0?scale(surf,.32+.31*j/m):scale(shade,.893+.719*j/m+.373*(i%2))
     g.quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),tint)
     if(i%2===0)g.line(point(i,j),point(i,j+1),.006,ice)
   }
   g.line(point(i,m),point(i+1,m),.012,pearl)
 }
}
export function shell(s,q,a){
 const {t}=s,lift=smooth(a/.914)
 const p=[.091*lift*sin(t*3),.212-.357*lift,.746*lift+.05*lift*sin(3.4*t)]
 const g=joint(s,p,.114*sin(t*1.81)*lift,.046-.17*lift)
 const k=.061+.064*(1+sin(3.16*t))+.28*lift+.906*gate(a,.239,.917,1.014,2.48)
 valve(g,-1)
 valve(joint(g,[0,0,0],0,-k),1)
 for(const e of sides){
   g.tri([0,0,0],[e*.153,.065,.006],[e*.064,-.123,.026],ice)
   g.line([e*.153,.065,.009],[e*.064,-.123,.031],.011,cream)
 }
 const gem=[0,-.284,.041+lift*.077+.032*sin(1.84*t)]
 g.ball(gem,[.084,.084,.092],pearl,10)
 g.glow(gem,.42,ice,.968)
 g.glow([0,-.356,.12],.622,sea,.788)
 for(let i=0;i<(s.low?4:11);i++){
   const f=(i*.389+.598*t)%1,u=i*2.37+2.83*f
   const dot=[.374*cos(u),.266*sin(u),.019+.433*f]
   star(s,dot,.041*sin(PI*f),i%2?ice:cream)
   if(i%3===0)s.glow(dot,.089,ice,sin(PI*f))
 }
 for(let i=0;i<3;i++){
   const f=(t*.611+i/3)%1,r=.113+.411*f
   s.ring([0,0,-.108],[r,0,0],[0,r,0],.009*(1-f),ice,1,s.low?11:23)
 }
 burst(s,p,a-.671,1.181,[ice,surf,cream])
}
