// The older v2 stand files are full-canvas transparent parts. Use the
// authored hip/shoulder pivots, preserving a two-handed staff as one grip.
import {clamp,smooth} from './sim.js'
const valid=p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)
export function layerStride(cfg,parts,[l,t,r,b]){
 const {width:w,height:h}=cfg,pivots=cfg.pivots||{}
 const height=(b-t)*h,center=(l+r)/2*w
 const staff=parts.some(p=>p.group==='staff')
 const legs=[],arms=[]
 const sample=document.createElement('canvas')
 sample.width=sample.height=192
 const ctx=sample.getContext('2d',{willReadFrequently:true})
 for(const part of parts){
   const type=part.group
   if(type!=='leg'&&type!=='arm')continue
   const side=part.file.match(/[_-](L|R)\.\w+$/i)?.[1]?.toUpperCase()
   if(!side)continue
   const key=side==='L'?'Left':'Right'
   const pivot=pivots[(type==='leg'?'hip':'shoulder')+key]
   if(!valid(pivot))continue
   const index=pivot[0]>center?0:1
   if(type==='arm'){
     arms[index]=part;part.arm={index,pivot}
     continue
   }
   ctx.clearRect(0,0,192,192)
   ctx.drawImage(part.img,0,0,192,192)
   const data=ctx.getImageData(0,0,192,192).data
   let n=0,sum=0,base=-1
   for(let y=191;y>=0&&(base===-1||y>base-9);y--){
     for(let x=0;x<192;x++)if(data[(y*192+x)*4+3]>32){
       if(base===-1)base=y
       n++;sum+=x+.5
     }
   }
   const sole=(base+1)/192*h
   if(!n||sole-pivot[1]<.16*height)continue
   const x=sum/n/192*w
   part.leg={index,pivot,x,sole}
   legs[index]=part
 }
 const feet=!!(legs[0]&&legs[1]),hands=!!(arms[0]&&arms[1])
 const profile={legs:feet?'layers':null,arms:hands?(staff?'grip':'layers'):null,
   stance:feet?legs.map(part=>(part.leg.x-center)/height):null}
 function drawLeg(c,part,p){
   const {index,pivot:[,hip],sole}=part.leg
   const f=p.legs[index]
   const dx=(f.x-f.gather*profile.stance[index])*height
   const dy=(b*h-sole-h/192)*p.energy-f.y*height
   const knee=hip+(sole-hip)*.47,ankle=sole-.054*height
   const bend=smooth(f.lift/.04)*p.facing*.041*height
   const chain=[[hip,p.weight*height*.012,-p.rise*height],
     [knee,dx*.5+bend,dy*.42],[ankle,dx-f.roll*height*.011,dy],[sole,dx,dy]]
   // Adjacent affine segments share the same endpoints at every seam.
   for(let k=0;k<3;k++){
     const [y,x0,y0]=chain[k],[end,x1,y1]=chain[k+1],len=end-y
     const sx=(x1-x0)/len,sy=clamp((y1-y0)/len,-.55,.55)
     const top=k?y-.6:0,bottom=k===2?h:end+.6
     c.save()
     c.transform(1,0,sx,1+sy,x0-sx*y,y0-sy*y)
     c.beginPath();c.rect(0,top,w,bottom-top);c.clip()
     c.drawImage(part.img,0,0,w,h)
     c.restore()
   }
 }
 return {profile,drawLeg,transform(c,part,p){
   if(feet)c.translate(p.weight*height*.012,-p.rise*height)
   if(!hands||!part.arm&&part.group!=='staff')return
   const [x,y]=staff?(valid(pivots.chest)?pivots.chest:[center,h*.3]):part.arm.pivot
   c.translate(x,y)
   c.rotate(staff?.044*p.legs[0].arm:-.26*p.legs[part.arm.index].arm)
   c.translate(-x,-y)
 }}
}
