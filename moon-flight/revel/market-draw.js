import {dist} from '../sim.js'
import {inView} from './stagecraft.js'
import {shop} from './market-craft.js'
import {fortuneBooth} from './market-fortune.js'
import {capsuleBooth} from './market-capsule.js'
import {snackBooth} from './market-snack.js'

const render={fortune:fortuneBooth,capsule:capsuleBooth,snack:snackBooth}
export function drawMarket(g,frame,t){
 const {market,calm,light}=frame,v=g.view
 for(const site of Object.values(market.sites)){
   const d=dist(site.aim,v.eye),key=site.key
   if(d>(v.mirror?13:27)||!inView(v,site.aim,2.39))continue
   const active=key===market.active
   const far=v.mirror||d>14
   const low=far||d>8||!active&&(light||!!market.active)
   const s=shop(g,site,calm?t*.37:t,low,far,calm)
   render[key](s,market.pulse?.key===key?market.pulse:null,market)
   s.finish()
 }
}
