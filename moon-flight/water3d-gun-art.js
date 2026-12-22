import {paint} from './water3d-mesh.js'
import {kits,weapon,xyz} from './water3d-guns.js'
const {sin,cos,PI}=Math
const rim=[.17,.22,.34],steel=[.43,.57,.67],milk=[.92,.97,1.07]
const pearl=[1.44,1.3,.96],cyan=[.05,1.42,2.31]
// Units are metres along the barrel, above the grip, across the sights.
export function gunArt(d,g,gun,id,ratio){
 const k=kits[id],c=k.tone,l=k.length,{gold,ink}=paint
 const pt=(...v)=>xyz(gun.point(...v))
 const strut=(a,b,r,col,style=4)=>d.rod(pt(...a),pt(...b),r,col,style)
 const tube=(a,b,r,col,z=.084,side=0,style=4)=>strut([a,z,side],[b,z,side],r,col,style)
 const blob=(a,b,s,w,h,t,col,style=4,batch=d)=>{
  const o=pt(a,b,s),axis=(x,y,z)=>pt(a+x,b+y,s+z).map((n,i)=>n-o[i])
  batch.add('ball',o,axis(w,0,0),axis(0,h,0),axis(0,0,t),col,style)
 }
 const cap=(at,r,t=.009,col=gold)=>tube(at,at+t,r,col,.084,0,3)
 function bottle(x,z,r,h){
  const a=[x,z,0],b=[x,z+h,0]
  strut([x,z-.013,0],a,r+.007,rim)
  strut(b,[x,z+h+.009,0],r+.003,pearl,3)
  strut([x,z+h+.009,0],[x,z+h+.022,0],r*.59,c)
  strut([x,z+h+.015,0],[x,z+h+.018,0],r*.615,gold,3)
  strut([x,z-.003,0],[x,z+.002,0],r+.003,gold,3)
  g.rod(pt(...a),pt(...b),r,[.64,1.55,2.06,.77],9)
  if(ratio>.001){
   strut(a,[x,z+h*ratio,0],r*.89,cyan,1)
   strut([x,z+h*ratio,0],[x,z+h*ratio+.002,0],r*.91,[1.09,1.91,2.13],0)
  }
  for(const s of [-1,1]){
   for(let j=1;j<=3;j++)tube(x-.009,x+.009,.0018,pearl,z+j*h/4,s*r,0)
   strut([x-r*.4,z+.01,s*r*.92],[x-r*.4,z+h-.009,s*r*.92],.0016,milk,0)
  }
 }
 // Curved trigger guard, trigger, rubber ridges and the hand stop.
 strut([-.021,-.065,0],[.015,.066,0],.0225,ink)
 for(let j=0;j<5;j++)strut([-.02+j*.0045,-.06+j*.016,0],[-.019+j*.0045,-.056+j*.016,0],.0238,rim)
 strut([-.022,-.074,0],[-.018,-.061,0],.029,gold,3)
 strut([.011,-.012,0],[.067,.002,0],.0054,rim)
 strut([.067,.002,0],[.077,.053,0],.0054,rim)
 const trigger=.031-.008*(gun.press||0)
 strut([.042,.043,0],[trigger,.021,0],.0059,gold,3)
 strut([trigger,.021,0],[trigger+.006,.012,0],.0054,gold,3)
 const width=[.047,.057,.06,.077][id]
 tube(-.077,.119,width,milk)
 tube(-.063,.032,width+.003,c)
 cap(-.082,width+.002,.012)
 cap(.032,width+.005)
 if(id!==0){
  strut([.093,.06,0],[.082,.016,0],.022,rim)
  strut([.072,.015,0],[.134,.015,0],.021,c)
 }
 function nozzle(s,r,z=.084){
  tube(l-.046,l-.012,r,milk,z,s)
  tube(l-.041,l-.034,r*1.034,ink,z,s)
  tube(l-.034,l-.006,r*1.14,gold,z,s,3)
  tube(l-.009,l-.002,r*.84,ink,z,s)
  tube(l-.006,l-.001,r*.695,steel,z,s)
  tube(l-.004,l,r*.57,ratio>0?cyan:steel,z,s,0)
 }
 if(id===0){
  tube(.108,l-.032,.033,c)
  cap(.148,.041,.021,rim)
  nozzle(0,.032)
  bottle(-.018,.128,.038,.084)
  blob(-.061,.085,0,.047,.041,.045,c)
  for(const s of [-1,1])strut([.082,.118,s*.02],[.121,.148,s*.023],.01,gold,3)
 }else if(id===1){
  tube(.11,l-.041,.026,rim)
  tube(.132,.31,.033,milk);tube(.317,.42,.024,c)
  for(let j=0;j<5;j++)cap(.16+j*.027,.034,.006,j%2?steel:gold)
  cap(.309,.038);cap(.413,.038,.03,c);cap(.442,.039)
  tube(.094,.24,.024,c,.161);tube(.212,.244,.026,gold,.161,0,3)
  tube(.244,.246,.021,ink,.161);tube(.246,.247,.016,cyan,.161,0,9)
  tube(.092,.102,.026,rim,.161)
  strut([.134,.105,0],[.134,.158,0],.012,steel)
  bottle(-.036,.135,.046,.102)
  nozzle(0,.038)
 }else if(id===2){
  blob(.166,.085,0,.107,.071,.083,c,12)
  for(const s of [-1,1]){
   blob(.119,.067,s*.066,.056,.031,.053,gold,3)
   blob(.192,.113,s*.072,.022,.022,.015,milk)
   blob(.2,.114,s*.081,.012,.012,.009,ink)
   strut([.084,.086,s*.047],[.111,.141,s*.084],.014,c)
  }
  bottle(-.044,.14,.052,.094)
  tube(.218,l-.032,.049,milk)
  for(const j of [-1,0,1]){
   strut([.21,.084,0],[l-.029,.084,j*.064],.026,c)
   nozzle(j*.064,.028)
  }
 }else{
  blob(.134,.087,0,.143,.11,.115,c,11)
  tube(.214,l-.031,.081,c)
  cap(.239,.09,.016,rim)
  bottle(-.058,.154,.061,.104)
  for(const s of [-1,1]){
   blob(.076,.063,s*.1,.054,.019,.047,c)
   blob(.055,.057,s*.126,.035,.013,.029,c)
   blob(.196,.109,s*.099,.018,.018,.013,ink)
   blob(.2,.117,s*.11,.005,.005,.004,milk)
   strut([.127,.168,s*.01],[.109,.211,s*.037],.0115,milk)
   blob(.107,.213,s*.037,.013,.017,.013,cyan,1)
   blob(.103,.238,s*.043,.007,.008,.007,pearl)
  }
  nozzle(0,.076)
 }
 for(const s of [-1,1]){
  blob(-.021,.084,s*width,.022,.022,.008,gold,3)
  blob(-.021,.084,s*(width+.006),.015,.015,.006,rim)
  blob(-.021,.084,s*(width+.011),.008,.008,.005,cyan,0)
 }
}

// Photograph the held mesh once in the existing context, before the first
// frame. The small RGBA previews need no model copies or network images.
export function portraits(gl,batch){
 const d=batch(),g=batch(),w=400,h=196
 const fb=gl.createFramebuffer(),tex=gl.createTexture(),depth=gl.createRenderbuffer()
 gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
 gl.bindTexture(gl.TEXTURE_2D,tex)
 gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,w,h)
 gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,tex,0)
 gl.bindRenderbuffer(gl.RENDERBUFFER,depth)
 gl.renderbufferStorage(gl.RENDERBUFFER,gl.DEPTH_COMPONENT16,w,h)
 gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,depth)
 if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw Error('水枪卡片绘制失败')
 gl.viewport(0,0,w,h)
 const canvas=document.createElement('canvas')
 canvas.width=w;canvas.height=h
 const ctx=canvas.getContext('2d'),image=ctx.createImageData(w,h),pixels=new Uint8Array(w*h*4)
 const cards=kits.map((k,id)=>{
  d.clear();g.clear()
  const view={VP:new Float32Array(16),eye:[1.51,-.43,1.53]}
  const a={kit:id,yaw:0,x:id?-.01:-.203,y:0,z:-1.163}
  if(!id)gunArt(d,g,weapon({...a,y:-.15,z:a.z+.03,x:-.43},1),id,1)
  gunArt(d,g,weapon(a),id,1)
  const span=[.78,.815,.787,.85][id],x=1.56/span,y=x*w/h
  // Slight three-quarter elevation. The longitudinal axis rises to the right.
  const ctr=[.272,.458,.387,.399][id]
  view.VP.set([.34*x,-.26*y,-.78,0,.937*x,.205*y,.23,0,0,.942*y,-.3,0,-ctr*x,-(.094+ctr*.19)*y,0,1])
  gl.clearColor(0,0,0,0)
  gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
  d.draw(view,0);g.draw(view,0,true)
  gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){
   const t=(j*w+i)*4,s=((h-1-j)*w+i)*4
   for(let k=0;k<3;k++)image.data[t+k]=255*Math.pow(pixels[s+k]/255,.65)
   image.data[t+3]=pixels[s+3]
  }
  ctx.putImageData(image,0,0)
  return canvas.toDataURL()
 })
 gl.bindFramebuffer(gl.FRAMEBUFFER,null)
 gl.deleteFramebuffer(fb);gl.deleteTexture(tex);gl.deleteRenderbuffer(depth)
 return cards
}
