// A static triangle buffer shared by every shoal and every frame. The tens
// digit of each panel is its silhouette, the units digit is the material.
export function skyVertices(){
 const out=[]
 let form=0
 function tri(a,b,c,k=0){k+=form;out.push(...a,k,...b,k,...c,k)}
 function quad(a,b,c,d,k=0){tri(a,b,c,k);tri(a,c,d,k)}
 const rings=[[-.34,.024],[-.193,.098],[-.053,.151],[.038,.16],[.115,.151],[.207,.12],[.264,.089],[.306,.05],[.321,.009]]
 const point=(j,i)=>{
   const [x,r]=rings[j],a=i*Math.PI/5
   return [x,r*.75*Math.cos(a),r*Math.sin(a)]
 }
 for(let j=1;j<rings.length;j++)for(let i=0;i<10;i++){
   quad(point(j-1,i),point(j,i),point(j,i+1),point(j-1,i+1))
 }
 tri([.13,0,.122],[-.086,0,.224],[-.24,0,.062],1)
 tri([.1,0,-.128],[-.083,0,-.196],[-.17,0,-.075],1)
 for(const s of [-1,1]){
   const top=[-.651,0,s*.245],base=[-.274,0,s*.008]
   quad(base,[-.48,.015,s*.17],top,[-.55,0,s*.022],1)
   tri(base,[-.49,0,s*.095],top,2)
   tri([.103,.086*s,0],[-.141,.242*s,-.079],[-.077,.073*s,-.048],2)
   // Eyes are raised slightly above the curved cheek.
   const iris=(r,x,y,z,layer)=>{
     const edge=i=>[x+r*Math.cos(i*.785398),s*y,z+r*Math.sin(i*.785398)]
     for(let j=0;j<8;j++)tri([x,s*y,z],edge(j),edge(j+1),layer)
   }
   iris(.026,.196,.1,.02,3);iris(.009,.204,.102,.028,4)
 }
 // A rounded snout, low-set eyes and horizontal crescent flukes.
 form=10
 const spine=[[-.46,.024,.031,.026],[-.36,.034,.047,.018],[-.27,.058,.079,.012],
   [-.16,.091,.112,.004],[-.042,.123,.145,0],[.082,.145,.169,0],
   [.192,.152,.177,.002],[.271,.143,.169,.003],[.336,.116,.142,.004],
   [.382,.077,.098,.01],[.406,.042,.049,.011],[.414,0,0,.012]]
 const hull=(j,i)=>{
   const [x,w,r,z]=spine[j],a=Math.PI*i/8
   return [x,w*Math.cos(a),z+r*Math.sin(a)]
 }
 for(let j=1;j<spine.length;j++)for(let i=0;i<16;i++){
   quad(hull(j-1,i),hull(j,i),hull(j,i+1),hull(j-1,i+1))
 }
 tri([-.097,0,.123],[-.233,0,.187],[-.202,0,.072],1)
 for(const s of [-1,1]){
   const root=[-.38,0,.024],tip=[-.594,.21*s,.146],fork=[-.534,0,.012]
   const a=[-.422,.112*s,.064],b=[-.528,.188*s,.123]
   const c=[-.538,.088*s,.047]
   tri(root,a,c,1);tri(a,b,c,1);tri(b,tip,c,1);tri(root,c,fork,1)
   tri(root,[-.489,.136*s,.08],tip,2)
   const joint=[.083,.142*s,-.022],elbow=[.017,.236*s,-.067],end=[-.179,.284*s,-.133]
   const low=[-.092,.277*s,-.117],high=[-.075,.21*s,-.095]
   quad(joint,elbow,low,high,5)
   tri(low,end,high,5)
   tri(joint,high,[-.044,.113*s,-.056],5)
 }
 // The scalloped glass bell opens above five freely swaying ribbons.
 form=20
 const profile=[[.242,0],[.231,.071],[.193,.136],[.139,.188],[.079,.213],[.026,.224],[-.022,.243]]
 const bell=(j,i)=>{
   const [z,r]=profile[j],u=i*Math.PI/8
   return [r*Math.cos(u),r*Math.sin(u),z+(j===6?.034*(i%2):0)]
 }
 for(let i=0;i<16;i++){
   for(let j=1;j<profile.length;j++)
     quad(bell(j-1,i),bell(j,i),bell(j,i+1),bell(j-1,i+1))
   const a=bell(6,i),b=bell(6,i+1)
   const trim=([x,y,z])=>[x,y,z+.015]
   quad(a,b,trim(b),trim(a),2)
   tri(a,b,[0,0,.019],1)
 }
 for(let i=0;i<5;i++){
   const u=(i-.5)*Math.PI*.4
   const strip=(j,side)=>{
     const x=.137*Math.cos(u)-.033*j
     const y=.137*Math.sin(u)+.021*Math.sin(1.1*j+u)
     return [x+side*.021,y+side*.006,j*(-.093+.013*Math.cos(u*2))]
   }
   for(let j=0;j<5;j++)quad(strip(j,-1),strip(j,1),strip(j+1,1),strip(j+1,-1),j===4?2:1)
 }
 return new Float32Array(out)
}
