import {add,unit,sub,blend} from '../sim.js'
import {cross} from '../ornaments.js'
import {shows} from '../revel/program.js'
import {geometry,foldingFan,taiko} from '../revel/players.js'
import {festivalAudience} from '../anomaly/travellers.js'
import {drawTroupe} from '../revel/troupe.js'
import {pearl,rod,space,wave,star,gold,ice,sakura,sea,milk,lilac,X,Y,Z,tau} from '../revel/stagecraft.js'

const {sin,cos,PI}=Math
const plum=[.21,.042,.084],goldLeaf=[1.13,.48,.08],pale=[1.44,1.14,.76]
const guest=Object.fromEntries(shows.map(q=>[q.id,q]))
function beatClock(loop){
 const q=loop.cue,time=Math.max(0,q.time),beat=Math.max(0,q.beat)%48
 return {time,age:beat*60/q.bpm,beat,bpm:q.bpm,playing:true,loop:true,
   energy:.86,touches:[],cues:[],calm:false,light:false,far:false,distance:5,focus:true}
}
function instruments(g,l,t){
 const {act,right,props}=l
 if(act==='duet')return
 const stage=geometry(g,{p:right,yaw:0},false)
 if(act==='drum')taiko(stage,{t,drum:{center:[0,-.492,.945],radius:.33}})
 for(const {at,dir,side,lift} of props){
   const p=add(at,dir,-.109),q=add(at,dir,.223)
   if(act==='fan'){
     const grip=sub(at,right)
     foldingFan(stage,{t},{side,grip,prop:{hub:add(grip,dir,.049),dir,
       edge:unit(cross(Y,dir)),radius:.34,open:.55+lift*.44}})
   }else if(act==='drum'){
     rod(g,p,q,.014,.019,pale,10)
     rod(g,p,add(p,dir,.036),.017,.017,plum)
     rod(g,q,add(q,dir,.02),.019,.021,goldLeaf)
   }else{
     rod(g,p,add(at,dir,.145),.014,.019,plum)
     rod(g,add(at,dir,.122),q,.018,.044,goldLeaf)
     pearl(g,q,[.063,.063,.071],side>0?milk:ice,10)
     g.ring(q,[.063,0,0],[0,.063,0],.005,plum)
   }
 }
 g.flush(0)
}
// A matching lacquer dais under the player and both duet partners. These
// thin concentric inlays follow the fixed floor, not the dancers' feet.
function dais(g,l){
 const tone=l.act==='fan'?[.28,.037,.127]:l.act==='drum'?[.35,.037,.018]:
   l.act==='duet'?[.128,.073,.256]:[.01,.157,.17]
 const ink=[.039,.016,.048],rim=[.88,.422,.174],pairs=l.act==='duet'?[l.left,l.right]:[l.right]
 const r=l.act==='drum'?.86:.81
 for(const o of pairs){
   const point=(j,w,z)=>g.around(o,w*r,j*tau/48,z)
   for(let j=0;j<48;j++){
     g.quad(point(j,1,-.126),point(j+1,1,-.126),point(j+1,1,-.017),point(j,1,-.017),ink)
     g.quad(point(j,1,-.017),point(j+1,1,-.017),point(j+1,.98,-.005),point(j,.98,-.005),rim)
     g.tri(point(j,.98,-.005),point(j+1,.98,-.005),add(o,Z,-.005),tone)
     if(!(j%3)){
       const c=point(j,.9,-.003)
       star(g,c,.041,rim,1,j*tau/48,.42,4,[X,Y])
     }
   }
   g.ring(add(o,Z,-.002),[r*.96,0,0],[0,r*.96,0],.008,rim,1,48)
   g.flush(0)
   g.disk(o,[.46,0,0],[0,.29,0],ink,.83)
   g.disk(add(o,Z,.001),[.24,0,0],[0,.093,0],ink,.87)
   g.flush(1)
 }
}
function spark(g,c,age,r,col){
 if(age<0||age>1.08)return
 const fade=1-age/1.08,reach=(1-fade**3)*r
 for(let i=0;i<18;i++){
   const a=tau*i/18,at=x=>[c[0]+cos(a)*x,c[1],c[2]+sin(a)*x-.37*age*age]
   const p=at(reach)
   g.line(at(reach*.86),p,.009*fade,col,.93*fade)
   star(g,p,.059*fade,col,fade,a)
   g.glow(p,.18*fade,col,.45*fade)
 }
}
// Constellation-shaped encore. Draw wide of the dancers at eye level so
// the cue stays readable. These are emissive ribbons with no light source.
function fireflower(g,p,col,age,parity){
 const u=age/1.46
 if(u<0||u>=1)return
 const dist=1.11*(1-(1-u)**4),k=.92*(1-u*u)
 const place=(a,r)=>add(p,[dist*r*Math.cos(a),0,dist*r*Math.sin(a)-.47*u*u])
 const point=j=>place(j*tau/10+PI/2+parity*.26*u,j%2?.44:1)
 for(let j=0;j<10;j++){
   const a=point(j),b=point(j+1)
   g.line(a,b,.012,col,k*.81)
   star(g,a,j%2?.045:.087,milk,k,u*2.48)
   g.glow(a,k*.22,col,k*.76)
   for(const f of [.25,.5,.75])star(g,blend(a,b,f),.037,gold,k)
 }
 for(let j=0;j<18;j++){
   const a=tau*j/18
   const q=place(a,1.19+.056*Math.cos(j*7))
   g.line(q,place(a,1.11),.016,col,k)
   star(g,q,.034,milk,k)
 }
}
function scoreLights(g,l,clock){
 const {act,right,left,cue:q}=l,{time:t}=clock
 const rise=.5+.5*cos(q.beat*tau),active=q.hit&&q.hit!=='miss'
 const tint=act==='fan'?sakura:act==='flute'?gold:act==='duet'?lilac:sea
 const perfect=q.hit==='perfect',ink=perfect?gold:ice
 const at=space({p:l.stage,yaw:0})
 for(const p of [right,left]){
   const o=add(p,Z,.032)
   wave(g,o,.66+.056*rise,.012,tint,.33+.37*rise,44)
   for(let i=0;i<6;i++){
     const a=t*.33+i*tau/6
     star(g,g.around(o,.68,a,.008),.075,tint,.9,a,.27,4,[X,Y])
   }
 }
 const phrase=q.phrase
 if(phrase&&phrase.age<.45){
   const life=1-phrase.age/.45
   const players=phrase.shared?[left,right]:[phrase.lead?left:right]
   for(const o of players){
     const h=act==='drum'?1.14:act==='flute'?1.76:1.98
     const p=add(o,[0,act==='drum'?-.51:-.06,h])
     star(g,p,.17*life,gold,.95,life*.43)
     g.glow(p,.43*life,ice,.7)
     wave(g,add(o,Z,.027),.94-.54*life,.042*life,gold,.92)
   }
 }
 if(active&&q.age>=0&&q.age<.56){
   const u=q.age/.56,side=q.lane<2?-1:1
   const start=l.props?.find(a=>a.side===side)?.at||add(right,Z,1.37)
   wave(g,add(right,Z,.043),.54+.7*u,.032*(1-u),ink,.93*(1-u))
   for(let i=0;i<(perfect?14:7);i++){
     const a=i*2.4+t*.21,r=.1+(.2+.09*(i%4))*u
     const p=add(start,[sin(a)*r,-.06,cos(a)*r+.31*u])
     star(g,p,.05*(1-u),ink,.84,a)
     g.glow(p,.14*(1-u),ink,.5)
   }
 }
 if(act==='fan'||act==='duet'){
   const petals=act==='fan'
   for(let i=0;i<34;i++){
     const u=(i*.637+t*(.26+.013*(i%5)))%1,a=u*5.84+i,r=1.75+.79*sin(i+u*PI)
     const p=at(r*cos(a),r*sin(a),.11+2.3*u)
     if(petals)g.disk(p,[.032*cos(a),.028*sin(i),.038*sin(a)],[.013*cos(a+1.6),.011,.023*cos(a)],i%3?sakura:milk,.83)
     else star(g,p,.025+.022*sin(u*PI),i%2?ice:milk,.84,i+t)
   }
 }
 const souvenir=l.portrait!==undefined
 if(l.cheer&&(souvenir||l.result||q.combo>=12)){
   for(const i of [-1,1]){
     const age=l.sparkTime??((t+(i>0?.44:0))%(240/q.bpm))
     fireflower(g,at(i*(souvenir?2.11:2.74),3.2,souvenir?2.19:2.46),i<0?ice:gold,age,i)
   }
 }else if(l.result||q.combo>=6||q.phrase?.shared&&q.combo){
   const side=Math.floor(q.beat/2)%2===0?-1:1
   spark(g,at(side*2.2,3.2,2.8),t%(120/q.bpm),1.32,side<0?ink:tint)
 }
 if(perfect&&!souvenir)spark(g,at(q.lane<2?-2.1:2.1,2.24,2.56),q.age,1.03,gold)
 if(act==='duet'){
   const a=add(left,Z,1.62),b=add(right,Z,1.62)
   let prev=a
   for(let j=1;j<=24;j++){
     const u=j/24,p=add(blend(a,b,u),Z,(.53+.07*sin(t*2))*sin(PI*u))
     g.line(prev,p,.006,ice,.38);prev=p
   }
   const center=at(0,0,2.17+.07*sin(t*2))
   star(g,center,.084+.044*rise,milk,.95)
   g.glow(center,.26,lilac,.65)
 }
 g.flush(2)
}
export function ensemble(g,frame,draw){
 const l=frame.loop,c=beatClock(l)
 dais(g,l)
 if(l.act!=='duet'){
   const spot={...guest[l.act],p:l.left,yaw:0,bpm:c.bpm}
   draw.stage(g,spot,c,frame)
   if(l.act==='flute'){
     drawTroupe(g,{...guest.koto,p:add(l.stage,[0,1.69,.014]),yaw:0},c)
     festivalAudience(g,{p:l.stage,yaw:0},c.time,c.beat)
   }
 }
 instruments(g,l,c.time)
 scoreLights(g,l,c)
}
