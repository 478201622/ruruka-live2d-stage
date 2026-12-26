export const visionModes={auto:'自动',always:'始终',text:'仅文字'}
const aboutScene=/看(?:(?:一|这|那|得|到|见|下|起|起來|不|过|我|你|清|向|窗|天|身|眼|右|左)|[！!。？?]|$)|好看|好美|穿搭|漂亮|这是|这儿|这里|那是|眼前|什么颜色|拍(?:张|个|一张)?照|合影|留影|屋(?:顶|檐)|楼顶|天气|天色|天象|下雨|天空|风景|夜景|衣服|造型|裙子|姿势|姿态|見て|見える|きれい|綺麗|何色|写真|屋根|天気|服装|ポーズ|\b(?:look|see|view|photo|roof|weather|outfit|pose)\b/iu
export function wantsVision(mode,text,recent=false){
 const privateText=/(?:不[要用想]?|别)(?:附带|传送|发图|拍照?|截图|带图|看画面)|只发文字|仅文字|只聊文字|text only/iu.test(text)
 return mode==='always'||mode==='auto'&&!privateText&&(recent||aboutScene.test(text))
}

const width=640,height=360
export function captureFrame(source){
 if(!source?.width||!source.height)return ''
 const dst=document.createElement('canvas')
 dst.width=width
 dst.height=height
 // A card is already a decoded still, often 2K or 4K. Use the same
 // high-quality downsample before and after the preview canvas draws it.
 const still=typeof ImageBitmap!=='undefined'&&source instanceof ImageBitmap
 const ctx=dst.getContext('2d',{alpha:false,willReadFrequently:still})
 if(still)ctx.imageSmoothingQuality='high'
 const k=Math.min(width/source.width,height/source.height)
 const w=source.width*k,h=source.height*k
 ctx.drawImage(source,(width-w)*.5,(height-h)*.5,w,h)
 // A discarded WebGL buffer can produce a valid, entirely black JPEG.
 const {data}=ctx.getImageData(0,0,width,height)
 let lit=0
 for(let y=4;y<height;y+=12)for(let x=4;x<width;x+=12){
   const i=(y*width+x)*4
   if(data[i]+data[i+1]+data[i+2]>18)lit++
 }
 if(lit<8)return ''
 const image=dst.toDataURL('image/jpeg',.72)
 return image.startsWith('data:image/jpeg;base64,')&&image.length<=23+210*1024*4/3?image:''
}

// Only an explicit send arms the latch. Read synchronously from the scene
// canvas after render and before returning control to the browser.
export class FrameRequest{
 constructor(grab=captureFrame){this.grab=grab}
 take(timeout=1500){
   this.cancel()
   return new Promise(resolve=>{
     this.finish=resolve
     this.attempts=0
     this.timer=setTimeout(()=>this.cancel(),timeout)
   })
 }
 cancel(){
   if(!this.finish)return
   clearTimeout(this.timer)
   this.finish('')
   this.finish=null
 }
 render(canvas){
   if(!this.finish)return
   let image=''
   try{image=this.grab(canvas)}catch{}
   if(!image){if(++this.attempts>=3)this.cancel();return}
   clearTimeout(this.timer)
   this.finish(image)
   this.finish=null
 }
}
