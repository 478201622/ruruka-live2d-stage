// Generated fragments never contain unescaped traveler-supplied names.
export const text=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const aim=(p,yaw,pitch,fov=42)=>({p,yaw,pitch,fov,roll:0})
export function route(id,label,primary=false){
 return '<button type="button" class="loopBtn'+(primary?' high':'')+'" data-loop="'+id+'">'+label+'</button>'
}
export const closeButton='<button class="loopBtn loopX" type="button" data-night="close" aria-label="离开，回到原处">回到原处　×</button>'
export const studs=(n,max=3)=>Array.from({length:max},(_,i)=>i<n?'◆':'◇').join(' ')
