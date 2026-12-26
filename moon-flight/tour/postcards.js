import {ease} from './lens.js'

// These small prints exist only for this visit. Copy the current WebGL
// frame before it is presented; no readback of the player's photo store.
const frames=[[65.4,'借风而行'],[416.7,'流灯浅湖'],[521.58,'風月間'],[566.27,'寄给你的花火']]
function photograph(source,caption){
 const card=document.createElement('figure')
 const print=document.createElement('canvas'),label=document.createElement('figcaption')
 print.width=768;print.height=432
 const w=source.width,h=source.height
 const crop=Math.min(w/print.width,h/print.height)
 const width=crop*print.width,height=crop*print.height
 print.getContext('2d',{alpha:false}).drawImage(source,(w-width)/2,(h-height)/2,width,height,0,0,print.width,print.height)
 label.textContent=caption
 card.append(print,label)
 return card
}
export function postcards({canvas,souvenirs}){
 const prints=new Map()
 let previous=-1
 return (t,jump)=>{
   if(t<previous)for(const at of prints.keys())if(at>t)prints.delete(at)
   for(const [at,caption] of frames){
     if(t>=at&&t-at<1&&previous<at&&(!jump||t-at<.32)){
       prints.set(at,photograph(canvas,caption))
     }
   }
   previous=t
   if(t<571||t>=586){
     if(!souvenirs.hidden){souvenirs.hidden=true;souvenirs.replaceChildren()}
     return
   }
   if(souvenirs.hidden||jump){
     const deck=Array.from(prints.values())
     if(!deck.length)deck.push(photograph(canvas,'月读星轨'))
     souvenirs.replaceChildren(...deck)
     souvenirs.hidden=false
   }
   const deck=souvenirs.children,n=deck.length
   const close=ease(t,580.25,582.27)
   souvenirs.style.opacity=String(ease(t,571,571.8)*(1-ease(t,584.41,585.96)))
   Array.from(deck).forEach((card,i)=>{
     const enter=ease(t,571+i*1.23,572.36+i*1.23)
     const top=i===n-1
     const slot=i-(n-1)*.5
     const x=slot*Math.min(20,56/n)*(1-close)
     const y=6*Math.abs(slot)+28*(1-enter)
     const size=(.74+.26*enter)*(n===1?1.35:1+.38*close)
     card.style.opacity=String(enter*(top?1:1-close))
     card.style.transform='translate(-50%,-50%) translate('+x+'vw,'+y+'vh) rotate('+
       (slot*7*(1-close)+14*(1-enter))+'deg) scale('+size+')'
   })
 }
}
