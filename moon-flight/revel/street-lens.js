import {mix,smooth} from '../sim.js'

// Tilt up just after the fuse catches, then follow the three flights.
export function streetLens(kind,clock,calm){
  if(kind==='carousel')return [1.074,1.17,3.98,42.48]
  if(kind==='glade')return [1.49,2.35,4.71,46.3]
  if(calm)return [4.14,-15.1,7.72,71.3]
  const at=a=>{
    const launch=smooth((a-.28)/1.15),second=smooth((a-1.61)/.98)
    const top=smooth((a-2.86)/.96),returning=1-smooth((a-5.15)/.85)
    const l=launch*returning,m=second*returning,t=top*returning
    return [1.03+2.42*l+1.68*m+1.7*t,4.2-20.1*l-9.36*m-10.67*t,
      3.6+2.52*l+1.13*m+1.21*t,41.36+15.23*l-4.92*m-9.13*t]
  }
  const now=clock?.age||0,before=clock?.entrance
  const next=at(now)
  if(!before||now>=1.14)return next
  // Start from the exact lens of the preceding shot, including interrupted returns.
  return before.map((v,i)=>mix(v,next[i],smooth(now/1.14)))
}
