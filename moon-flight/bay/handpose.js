// Names L/R in the legacy rig describe screen sides. The external
// control IDs, like nizima LIVE, use the performer's anatomical side.
export const digits=['Thumb','Index','Middle','Ring','Pinky']
export const arms=['06a_arm_L','06b_arm_R']
export const handPoses={
 grip:null,
 fist:[0,0,0,0,0],
 rest:[.56,.74,.63,.55,.47],
 open:[1,1,1,1,1],
 point:[0,1,0,0,0],
 peace:[0,1,1,0,0],
 promise:[0,0,0,0,1],
 thumb:[1,0,0,0,0]
}
export function fingerValues(side,controls){
 const id=side===arms[0]?'HandRight':'HandLeft'
 // Numbered finger IDs follow BluePengcho's skeleton. Explicit studio values take priority.
 return digits.map((d,j)=>controls[id+'Finger'+d]??controls[id+'Finger_'+(j+1)+'_'+d]??controls[id+'Open']??0)
}
const normalized=x=>Math.max(0,Math.min(1,Number(x)||0))
export function handWeights([t,i,m,r,p],gather=0){
 const bent=x=>normalized(1-6*x),straight=x=>normalized(6*x-5)
 const close=bent(t),pair=straight(i)*straight(m)*bent(r)*bent(p)
 return {
   brace:close*bent(m)*(bent(i)+straight(i)),
   tuck:close*pair,
   point:straight(i)*bent(m),
   vsign:pair,
   // Crossfade to the narrow hand only at full extension. The point,
   // V, closed fingers and both staff grips retain their correction poses.
   gather:normalized(gather)*straight(Math.min(i,m,r,p))
 }
}
// Bind once to the interleaved rig buffer. The mesh still has one draw
// group per arm and does not need an additional GPU skinning pass.
export function fingerBank(data,raw){
 const offset=new DataView(raw).getUint32(0,true)+4
 const config=JSON.parse(new TextDecoder().decode(new Uint8Array(raw,4,offset-4)))
 const {items,steps}=config
 const stride=19
 if(config.revision!==3||steps<2)throw Error('手势数据版本不匹配')
 const sides={}
 for(const node of arms){
   const range=data.ranges.find(d=>d.id===node)
   const baseIndex=range.start/4
   const base=Math.min(...data.I.subarray(baseIndex,baseIndex+3))
   const parts=items.filter(a=>a.node===node)
   if(parts.reduce((s,c)=>s+c.length,0)!==range.n)throw Error('手势与手臂数据不一致')
   const palm=parts.find(a=>a.name==='Palm')
   const moving=[...digits,'Palm','Web']
   if(parts.some(a=>a.name==='Cuff'&&a.samples))moving.push('Cuff')
   const bundle=moving.map(name=>{
     const d=parts.find(c=>c.name===name)
     const rest=new Float32Array(6*d.count)
     const start=(base+d.offset)*stride
     for(let i=0;i<d.count;i++)for(let k=0;k<6;k++)rest[6*i+k]=data.V[start+i*stride+k]
     const curves=[]
     for(let i=0;i<d.samples;i++)curves.push(new Float32Array(raw,offset+d.start+i*rest.byteLength,rest.length))
     return {start,d,rest,curves}
   })
   const last=bundle.map(()=>[-1,0,null])
   function set(values,gather=0){
     const q=values===null?null:digits.map((_,i)=>normalized(values[i]))
     const weights=q?handWeights(q,gather):{}
     let first=data.V.length,end=0
     for(let i=0;i<bundle.length;i++){
       const {start,d,curves,rest}=bundle[i]
       const value=!q?-1:d.saddle?normalized(3*q[0]-2):q[i]||0
       const alt=d.extras?.findIndex(c=>weights[c]>0)??-1
       const w=alt<0?0:weights[d.extras[alt]]
       const extra=alt<0?null:curves[steps+1+alt]
       const prev=last[i]
       if(prev[0]===value&&prev[1]===w&&prev[2]===extra)continue
       const k=value*(d.saddle?1:steps),j=d.saddle?0:Math.min(Math.floor(k),steps-1),t=k-j
       const a=value<0?rest:curves[j],b=value<0?rest:curves[j+1]||a
       for(let n=0;n<d.count;n++){
         for(let c=0;c<6;c++){
           const ix=6*n+c
           const base=a[ix]+(b[ix]-a[ix])*t
           data.V[start+n*stride+c]=extra?base+(extra[ix]-base)*w:base
         }
       }
       first=Math.min(first,start);end=Math.max(end,start+d.count*stride)
       last[i]=[value,w,extra]
     }
     return first<end?[first,end]:null
   }
   sides[node]={set,parts,palm,base,baseIndex,bundle}
 }
 return sides
}
