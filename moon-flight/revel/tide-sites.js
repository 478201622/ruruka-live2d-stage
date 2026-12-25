// Stable save keys. This module can also be used by the wallet without
// loading the harbour, the WebGL renderer or a live navigation grid.
export const tideIds=Object.freeze(['a','b','c','d','e'])

const {PI,sin,cos,atan2,hypot,exp,min,max}=Math
const c=cos(PI/20),s=sin(PI/20)
// At the eastern side of the torii, +u is seaward and +v follows the pier.
export const tideWorld=(u,v,z=0)=>[u*c-v*s,u*s+v*c-72,z]
export const tideLocal=([x,y,z])=>[x*c+(y+72)*s,-x*s+(y+72)*c,z]
export const slopeStart=16.72,slopeEnd=26.92,crest=1.76
const step=(a,b,x)=>{
 const t=max(0,min(1,(x-a)/(b-a)))
 return t*t*(3-2*t)
}
const edge=(a)=>1+.105*cos(3*a-2.6)+.057*sin(4*a+.17)+.027*sin(7*a+.5)
// A single continuous shoreline feeds ground contact, wavelets, sand and
// walk limits. Small bays stay shallow as the higher inner ridge dries.
export function tideRadius(u,v){
 const x=(u-31.44)/6.47,y=(v-.85)/7.37
 return hypot(x,y)/edge(atan2(y,x))
}
export function tidePoint(a,r){
 const d=edge(a)*r
 return [31.44+6.47*d*cos(a),.85+7.37*d*sin(a)]
}
export function sandHeight(u,v,r=tideRadius(u,v)){
 const low=v+.653-1.249*sin(.863*u+.07*v)
 const ridge=.138+.014*cos(u*1.729+v*.873)+.012*sin(v*1.891-u*.611)
 return .044+(1-step(.38,.98,r))*(ridge-.127*exp(-low*low/.661))-.087*step(.947,1.072,r)
}
// Smooth the first and last tenth of each run, keeping most boards on the
// same grade. The last board meets the beach exactly, at both edges.
function grade(t){
 const d=.107
 if(t<d)return t*t/(2*d*(1-d))
 if(t>1-d)return 1-grade(1-t)
 return (t-d*.5)/(1-d)
}
export function tideFloor(u,v){
 if(u<=slopeStart)return 1.12
 if(u<19.15)return 1.12+(crest-1.12)*grade((u-slopeStart)/(19.15-slopeStart))
 if(u<=20.09)return crest
 if(u<slopeEnd)return crest+(sandHeight(slopeEnd,v)-crest)*grade((u-20.09)/(slopeEnd-20.09))
 return sandHeight(u,v)
}

const approach=(u,v=0)=>tideWorld(u,v,tideFloor(u,v))
const pearls=[[28.72,-1.34],[31.14,-3.88],[34.14,-1.26],[33.64,3.61],[29.6,4.34]]
export const tideSite=Object.freeze({
 p:approach(15.3),yaw:81,entry:approach(slopeStart),beach:approach(28.1),
 shells:pearls.map(([u,v],i)=>({
   id:tideIds[i],p:approach(u,v),aim:tideWorld(u,v,tideFloor(u,v)+.203)
 }))
})
