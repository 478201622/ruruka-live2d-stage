// Keep the entire fish inside the glass. Ease the *centre* into a turn
// instead of clipping vertices or squashing a tail as it touches the wall.
const brake=(d,edge)=>{
 const band=Math.min(edge*.52,.052),a=edge-band
 if(Math.abs(d)<=a)return d
 return Math.sign(d)*(a+band*Math.tanh((Math.abs(d)-a)/band))
}
// The eel mesh extends both ways along the spine. Allow for its full
// side-to-side stroke, and for the rays' fins on the other silhouettes.
const eel=kind=>kind==='s_ribbon_eel'||kind==='w_jade_loach'
const span=(kind,size)=>size*(eel(kind)?1.04:.77)
export function withinGlobe([x,y,z],kind,size,radius,water){
 const edge=radius-.009-span(kind,size)
 const h=brake(z,water-.006-size*(eel(kind)?.64:.56))
 const d=Math.hypot(x,y,h)
 const k=d?brake(d,edge)/d:1
 return [x*k,y*k,h*k]
}
export function withinTank(q,fish,arriving){
 const ratio=fish.kind?.755+.0059*fish.cm:1
 // Reserve turning space at full size even during the arrival animation.
 const size=Math.min(.44,q.size*ratio)*(eel(fish.kind)?.79:1)
 const reach=span(fish.kind,size)
 const [x,y,z]=q.p
 return {p:[brake(x,.964-reach),brake(y,.368-reach),
   brake(z,(z>0?.325:.379)-size*(eel(fish.kind)?.605:.515))],size:size*arriving}
}
