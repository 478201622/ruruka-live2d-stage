// Only a stroke starting on an actual instrument owns that pointer.
// A drag begun on the street (including one crossing the stage) still orbits.
export function bindStrokes(canvas,town,visible,answer){
 let stroke=null
 const own=e=>{e.preventDefault();e.stopImmediatePropagation()}
 function reset(){stroke=null}
 function point(e){return town.instrument(e.clientX,e.clientY)}
 canvas.addEventListener('pointerdown',e=>{
   if(stroke||!e.isPrimary||e.button!==0||!visible())return
   const first=point(e)
   if(!first)return
   own(e)
   canvas.setPointerCapture(e.pointerId)
   stroke={id:e.pointerId,x:e.clientX,y:e.clientY,first,previous:null}
 },true)
 function play(p){
   if(!p||!stroke||p.spot!==stroke.first.spot||p.kind!==stroke.first.kind)return
   if(town.playStroke(stroke.previous,p)){
     if(!stroke.previous)answer(p.spot)
     stroke.previous=p
   }
 }
 canvas.addEventListener('pointermove',e=>{
   if(stroke?.id!==e.pointerId)return
   own(e)
   if(!visible())return reset()
   if(!stroke.previous){
     if(Math.hypot(e.clientX-stroke.x,e.clientY-stroke.y)<4)return
     play(stroke.first)
   }
   play(point(e))
 },true)
 canvas.addEventListener('pointerup',e=>{
   if(stroke?.id!==e.pointerId)return
   own(e)
   if(visible()){
     if(!stroke.previous){
       const a=stroke.first
       if(a.kind!=='ink')play(a)
       else if(town.join(a.spot,{feature:{kind:'stamp',x:a.x,z:a.z}}))answer(a.spot)
     }else play(point(e))
   }
   reset()
 },true)
 for(const kind of ['lostpointercapture','pointercancel'])canvas.addEventListener(kind,e=>{
   if(e.pointerId===stroke?.id)reset()
 },true)
 addEventListener('blur',reset)
 document.addEventListener('visibilitychange',reset)
 return reset
}
