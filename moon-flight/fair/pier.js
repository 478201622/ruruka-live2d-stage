// Five lanterns on the entrance bridge. Posts stand on the rail edges, not
// the walkable centre. The whole assembly uses the street's depth and HDR pass.
let glowing=[]
export function setLights(values){glowing=values.slice()}
export function fullyLit(){return !!glowing.length&&glowing.every(Boolean)}
const colors=[[4.4,1.52,.16],[.15,2.6,4.1],[3.55,.22,1.32],[4,.48,.10],[1.49,.55,4.66]]
const dim=[.134,.13,.236],wood=[.32,.062,.024],brass=[1.18,.57,.113],silk=[.40,.17,.063]
const y=-22.22,span=3.47
const {cos,sin,PI}=Math
const fade=x=>Math.max(0,Math.min(1,x))
export function pier({walk,t,city,line,quad,lantern,glow,flush}){
 if(!glowing.length||walk.audition||Math.hypot(walk.p[0],walk.p[1]-y)>36)return
 const z=city.height(0,y)
 const cord=x=>[x,y,z+3.12+.4*(x/span)**2]
 // Tapered octagonal uprights and collars stay solid while orbiting.
 function collar(x,a,b,r,s,color){
   const p=(j,h,d)=>[x+d*cos(PI*.25*j),y+d*sin(PI*.25*j),z+h]
   for(let j=0;j<8;j++){
     const shade=.75+.25*cos(PI*.25*j)
     quad(p(j,a,r),p(j+1,a,r),p(j+1,b,s),p(j,b,s),color.map(c=>c*shade))
   }
 }
 for(const dir of [-1,1]){
   const x=span*dir
   collar(x,-.04,3.68,.083,.056,wood)
   for(const h of [1.04,3.49,3.63])collar(x,h,h+.065,.080,.080,brass)
   collar(x,3.69,3.78,.084,0,brass)
 }
 let prev=cord(-span)
 for(let i=1;i<=32;i++){
   const a=cord(span*(i/16-1))
   line(prev,a,.013,silk)
   prev=a
 }
 const light=[]
 for(const [i,on] of glowing.entries()){
   const x=(2-i)*1.22
   const a=cord(x),spin=.33*i+.02*sin(t*1.52+i)
   const p=[x+.034*sin(t*1.45+i*.52),y-.027*sin(t+i*.82),a[2]-.412]
   line(a,p,.009,silk)
   lantern(p,.235,on?colors[i]:dim,spin,false,on)
   const b=[p[0],p[1],p[2]-.324]
   line(b,[p[0],p[1],p[2]-.384],.025,brass)
   if(on)light.push([p,colors[i]])
 }
 flush(0)
 for(const [p,c] of light){
   glow(p,.7,c,.53+.052*sin(t*2+p[0]))
   glow([p[0],p[1],p[2]-.372],.082,c,1.14)
 }
 // A completed pass adds a five-colour response only when the player
 // actually releases a wish at this spot. A camera replay uses the same age.
 const event=walk.event
 if(fullyLit()&&event?.spot.id==='glow'&&event.choice==null){
   for(let i=0;i<5;i++){
     const age=event.age-.34-i*.31
     if(age<0||age>5.7)continue
     const k=fade(age*3)*fade((5.7-age)*1.1)
     const phase=age*1.8+i*PI*.4
     const a=event.from,c=colors[i]
     for(let j=0;j<17;j++){
       const u=phase-j*.059,tail=(1-j/17)**1.5,r=.64+age*.194
       const p=[a[0]+r*cos(u),a[1]-.91-age*.84+.45*sin(u),a[2]+.58+age*.44+.47*sin(2*u)-j*.006]
       glow(p,(j===0?.285:.087)*tail+.013,c,k*tail*2)
     }
   }
 }
 flush(2)
}
