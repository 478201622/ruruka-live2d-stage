import {random,clamp} from '../sim.js'

// Physical map coordinates. North goes up, west includes the lantern pier.
export const width=266,height=374
export const plot=p=>[p[0]+136,259-p[1]]
export const position=p=>{
  const [x,y]=plot(p)
  return 'left:'+100*x/width+'%;top:'+100*y/height+'%'
}
const scale=3
export function terrain(city){
  const c=document.createElement('canvas')
  const w=c.width=width*scale,h=c.height=height*scale
  const ctx=c.getContext('2d',{alpha:false})
  const image=ctx.createImageData(w,h),data=image.data,noise=random(2281)
  const levels=new Float32Array(w*h),lanes=new Uint8Array(w*h)
  for(let y=0,j=0;y<h;y++)for(let x=0;x<w;x++,j++){
    const cell=city.cell(x/scale-136,259-y/scale)
    levels[j]=(cell&1023)*.04
    lanes[j]=cell>>10
  }
  const palette=[[7,21,41],[12,37,61],[16,48,69],[33,68,85],[47,83,92],[76,104,106],[99,115,119],[88,96,126]]
  for(let y=0,j=0;y<h;y++)for(let x=0;x<w;x++,j++){
    const z=levels[j],land=z>.1
    const u=x/w-.52,v=y/h-.424,r=u*u+v*v
    const gx=Math.max(0,x-1),gy=Math.max(0,y-1)
    const edge=Math.max(Math.abs(levels[gx+gy*w]-z),Math.abs(levels[j+1]-z))
    const p=palette[!land?z?2:v>.24?1:0:lanes[j]<9?3:z<1.9?4:z<5.25?5:z<10?6:7]
    const lift=land&&edge>.81?1:land&&edge>.19?.28:0
    const shade=land?clamp((z-levels[gx+gy*w])*8,-18,18):0
    const k=(noise()-.5)*(land?9:6)+shade-r*17
    const o=j*4
    data[o]=p[0]+k+lift*114
    data[o+1]=p[1]+k+lift*79
    data[o+2]=p[2]+k+lift*29
    data[o+3]=255
  }
  ctx.putImageData(image,0,0)
  ctx.scale(scale,scale)
  // Chart lines and fine ripples are decorative only. The pins and path
  // below use the very same coordinates as the actual terrain navigation.
  ctx.lineWidth=.33;ctx.strokeStyle='#c9e9ff12'
  ctx.beginPath()
  for(let y=9;y<height;y+=25){ctx.moveTo(0,y);ctx.lineTo(width,y)}
  for(let x=11;x<width;x+=25){ctx.moveTo(x,0);ctx.lineTo(x,height)}
  ctx.stroke()
  ctx.lineCap='round'
  for(let i=0;i<680;i++){
    const x=noise()*width,y=noise()*height
    if(levels[Math.floor(x*scale)+Math.floor(y*scale)*w]>.08)continue
    const d=noise()*3+.43
    ctx.lineWidth=noise()*.3+.28
    ctx.strokeStyle=i%4?'#60aad434':'#a4d9ef63'
    ctx.beginPath()
    ctx.moveTo(x-d,y)
    ctx.quadraticCurveTo(x-.37,y+.65,x+d,y-.2)
    ctx.stroke()
  }
  ctx.save()
  ctx.translate(238,31)
  ctx.strokeStyle='#ffdfad94'
  for(const r of [10.6,12.1]){
    ctx.lineWidth=r>11?.36:.65
    ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.stroke()
  }
  for(let i=0;i<8;i++){
    ctx.rotate(Math.PI/4)
    ctx.fillStyle=i%2?'#ffe4b363':'#ffe4b3be'
    ctx.beginPath();ctx.moveTo(0,-(i%2?15:7.4));ctx.lineTo(-1.87,0);ctx.lineTo(1.9,0);ctx.fill()
  }
  ctx.fillStyle='#fff2c7'
  ctx.font='600 7px Georgia'
  ctx.textAlign='center'
  ctx.fillText('N',0,-17)
  ctx.restore()
  // A few widely spaced place names, away from the densest streets.
  ctx.textAlign='center';ctx.textBaseline='middle'
  ctx.font='6.75px "Microsoft YaHei",sans-serif'
  for(const [label,x,y] of [['北  廊',-71,241],['不 夜 京',-46,130],['天 渡',71,192],
    ['镜  池',74,-60],['海 上 鸟 居',-67,-64],['月  读  湾',-66,4]]){
    const [u,v]=plot([x,y])
    ctx.fillStyle='#081932c2';ctx.fillText(label,u+.37,v+.84)
    ctx.fillStyle='#fce4c492';ctx.fillText(label,u,v)
  }
  return c
}
