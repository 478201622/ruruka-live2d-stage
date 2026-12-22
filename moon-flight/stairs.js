// Parasol approach. The navigation grid averages nine cells per sample,
// while the visible stone nosings are spaced 36 cm apart and quantised
// on the harbour mesh's 1/32 m grid. Correct the pose only, never Pilot.
import {rad,mix,smooth,clamp} from './sim.js'
const {abs,cos,sin,round,max}=Math
const depth=.36,center=.145,offset=.081

// The intermediate tread spans -78.4502 to -78.2002. A rolling heel
// can project 128 mm behind its support, farther than the toe in front.
const deck=-78.318
export const onStage=([x,y,h])=>abs(x)<3.6&&abs(y-deck)<2.8&&h>1&&h<2

// The dance hall has a narrow intermediate step. Its two visible
// risers are 25 and 33 cm high; the collision grid averages them.
function deckFit(y,h,c,s){
 const entry=smooth((1.45-abs(y-deck))/.51)
 return ({lateral,forward,rest},level=0)=>{
   const mid=y+s*lateral+c*(forward+offset)
   // A quiet stance shares the central tread. Splitting a pair of heels
   // across a 33 cm drop would exceed the ankle's flexion range.
   const ref=rest?mid-rest.lateral*s-rest.forward*c:mid
   const rung=level||(ref<deck-.184?-1:ref>deck+.164?1:0)
   const at=rung<0?Math.min(mid,-78.668):rung>0?max(mid,-77.976):deck
   const d=at-mid
   const top=rung<0?1.712+.023*smooth((-at-79.44)/.26):rung>0?1.136:1.462
   return {lateral:lateral+d*s,forward:forward+d*c,floor:(top-h)*(rung>0?1:entry),
     entry,level:rung,stage:true}
 }
}
function deckPlan(y,c,pace,phase,stride){
 const length=pace>1.94?1.02:.76
 const lead=c<0?.154:.026
 const diff=((y-deck)/c+offset+lead)/length-phase
 const error=diff-round(diff*2)*.5
 const delta=stride/length
 return {length,lead,phase:phase+delta+clamp(error,-.42*delta,.52*delta)}
}

// Shorten the final street step before a long swing can straddle the
// first riser. Approach works in either direction on the two landings.
export function stairApproach([x,y,h],yaw){
 if(abs(x)>3.6)return 0
 const c=cos(yaw*rad)
 if(abs(y-deck)<2.8&&h>1&&h<2){
   return smooth((2.8-abs(y-deck))/1.35)*smooth(-(y-deck)*c)
 }
 if(y<-.8&&abs(h-1.12)<.1)return smooth((y+2.42)/1.62)*smooth(c/.95)
 if(y>9.9&&abs(h-5.8)<.1)return smooth((11.52-y)/1.62)*smooth(-c/.95)
 return 0
}

export function stairFit([x,y,h],yaw){
 const c=cos(yaw*rad),s=sin(yaw*rad)
 if(abs(y-deck)<1.45&&abs(x)<3.6&&h>1&&h<2)return deckFit(y,h,c,s)
 if(abs(x)>3.6||y<-.8||y>10.1||abs(h-1.22-.5*y)>.4)return null
 const edge=n=>round((n*depth-.035)*32)/32
 return ({lateral,forward},level=0)=>{
   const mid=y+s*lateral+c*(forward+offset)
   const i=Math.floor((mid+.035)/depth)
   const margin=.043+.097*abs(c)
   // The bottom nosing projects 9 mm past the stone. The upper landing
   // has a separate 63 mm brass strip that a boot must step across.
   if(level||i<0||mid>=9.40625){
     const low=level?level<0:i<0
     const d=low?Math.min(0,-.041-margin-mid):max(0,9.438+margin-mid)
     const floor=low?1.111+.009*smooth((-mid-.7)/.45):5.791+.009*smooth((mid-9.92)/.42)
     const entry=smooth((low?y+.8:9.96-y)/.32)
     return {lateral:lateral+d*s,forward:forward+d*c,floor:(floor-h)*entry,level:low?-1:1,entry}
   }
   const step=Math.min(i,25)
   const d=clamp(mid,edge(step)+margin,edge(step+1)-margin)-mid
   return {lateral:lateral+d*s,forward:forward+d*c,floor:1.291+step*.18-h}
 }
}

// On entry the leading boot is 26 mm ahead of the hips. Start partway
// through its support so the other boot has time to clear the riser.
export function stairEntry(y,running){
 const support=center+depth*round((y+offset+.026-center)/depth)
 return clamp((y+offset+.186-support)/((running?4:2)*depth),.065,running?.22:.29)
}

// Phase follows distance over a pair of treads (four on a run). Ease
// towards the nearest centre without a phase jump on entry or at a jog.
export function stairPlan(y,yaw,pace,phase,stride,starting,previous){
 if(abs(y-deck)<2.8)return deckPlan(y,cos(yaw*rad),pace,phase,stride)
 const up=cos(yaw*rad)>0?1:-1
 // Complete a running step on the chosen tread. Switching to a one-
 // tread walk during that swing would halve the time left to land.
 let length=pace>2.55?4*depth:2*depth
 if(previous&&length<previous.length&&phase%.5>.06)length=previous.length
 const lead=up>0?.186:length>1?-.022:.034
 if(starting&&up>0)phase=stairEntry(y,length>1)
 const period=depth/length
 const diff=(up*(y-center)+offset+lead)/length-phase
 const error=diff-round(diff/period)*period
 const delta=stride/length
 return {length,lead,phase:phase+delta+clamp(error,-.45*delta,.55*delta)}
}

export function stairFoot(fit,k,clearance){
 const {u,depart,entry=0,pause}=k
 if(!pause&&!(u&&depart))return fit(k)
 const a=pause?pause.from:fit(depart)
 const b=pause?fit(pause.to):fit({lateral:k.lateral,forward:k.forward+k.landing})
 // Raise the toe before moving forward. Going down, keep the heel clear
 // until it has crossed the last riser. Both endpoints are stationary.
 // A swing already in progress on the landing follows its street
 // trajectory. Guide the last part of the arc to the chosen contact.
 if(!pause&&a.level&&a.level===b.level){
   const forward=mix(k.forward,b.forward,smooth((u-.57)/.42))
   return fit({lateral:k.lateral,forward},a.level)
 }
 const v=pause?pause.u:clamp((u-entry)/(1-entry),0,1)
 const down=b.floor<a.floor-.015
 if((a.stage||b.stage)&&abs(b.floor-a.floor)>.07){
   // When the other foot carries the middle tread, the free boot
   // passes two edges. Clear them in sequence to avoid overfolding
   // the knee while the ankle is still behind the hip.
   const both=a.level&&b.level
   const upper=!a.level&&b.level===-1
   const advance=down?smooth((v-.05)/.66):smooth((v-(both?.18:upper?.28:.125))/.668)
   const rise=down?smooth((v-.41)/.54):both?
     .568*smooth((v-.03)/.315)+.432*smooth((v-.332)/.236):upper?smooth((v-.026)/.5):smooth((v-.075)/.427)
   const over=(pause?.045:upper?.097:both?.078:.073)*smooth(v/.237)*smooth((1-v)/.26)
   const floor=mix(a.floor,b.floor,rise)+max(0,over-clearance*.72)
   return {lateral:mix(a.lateral,b.lateral,advance),
     forward:mix(a.forward,b.forward,advance),floor}
 }
 const swing=down?smooth((v-.102)/.69):smooth((v-.137)/.75)
 const bump=(pause?.168:down?.174:.162)*smooth(v/(down?.47:.261))*smooth((1-v)/(down?.316:.299))
 // At a landing the stride can pass a level section in addition to
 // the risers. Clear that extra edge before descending or reaching out.
 const edge=a.level?smooth(v/.26)*smooth((1-v)/.39)*(down?.072:.038):0
 const height=max(0,bump+edge-clearance*.9)*(a.level||b.level?1:smooth(abs(a.floor-b.floor)/.15))
 // Integrate the step already in the air on entry instead of moving
 // the trailing ankle back to the launch point in one frame.
 const weight=a.entry??1
 return {lateral:mix(a.lateral,b.lateral,swing),
   forward:mix(k.forward,mix(a.forward,b.forward,swing),weight),
   floor:(mix(a.floor,b.floor,swing)+height)*weight}
}

// Height of the highest lip under the footprint during an in-place turn.
// Yaw changes the footprint projected on the stair run.
export function stepClearance([,y,h],yaw,lateral,forward){
 const c=cos(yaw*rad),s=sin(yaw*rad)
 const mid=y+s*lateral+c*(forward+offset)
 const margin=.113*abs(c)+.047*abs(s)
 if(abs(y-deck)<1.45){
   const heel=mid-margin-.006
   return (heel< -78.509?1.712:heel< -78.449?1.592:heel< -78.197?1.462:1.136)-h
 }
 const toe=mid+margin
 if(toe<-.041)return 1.111-h
 if(toe>=9.375&&mid-margin<9.438)return 5.849-h
 return 1.291+clamp(Math.floor((toe+.047)/depth),0,25)*.18-h
}
