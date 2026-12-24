// A postcard is a flat local export. Its only inputs are three saved stills,
// a short diary line and stamps earned by the visitor in this town.
import {heading} from '../night-controls.js'
import {dayKey,signs} from '../stalls/omikuji.js'
import {bySky} from '../atmosphere/weather.js'

export const postcardSize=[1200,840]
export const initialNote='今晚在月读城遇到了……'
const frameRects=[[54,115,667,512],[745,115,401,245],[745,382,401,245]]
const labels=['主图','右上','右下']
const typefaces='"KaiTi","STKaiti","Kaiti SC","Songti SC","Microsoft YaHei",serif'
const plain='"Microsoft YaHei","PingFang SC",sans-serif'
const paper={top:'#f8eace',bottom:'#e8cb9f',edge:'#fff4d8',line:'#9d6b40',ink:'#552f31',wash:'#9f6d42',stamp:['#aa4337','#913d38','#385766']}
const night={top:'#39263e',bottom:'#1d1832',edge:'#f2daba',line:'#e2b674',ink:'#ffebca',wash:'#e5bc8a',stamp:['#ffbe9d','#f2ca86','#a5d7da']}
const clamp=n=>Math.min(1,Math.max(0,n))
const tidy=s=>Array.from(String(s||'').replace(/[\u0000-\u001f\u007f]/g,' ')).slice(0,40).join('')

export function collagePhotos(items){
 const seen=new Set()
 return items.filter(e=>{
   if(!e?.id||seen.has(e.id)||e.video||e.temporary||!e.photo?.size||
      !/^image\/(?:png|jpeg|webp)$/i.test(e.photo.type))return false
   seen.add(e.id);return true
 }).sort((a,b)=>b.at-a.at)
}
export function collageStamps(world,weather){
 const fish=world?.pond,sign=signs.find(s=>s.id===world?.purse?.lot?.tier)
 const caught=fish&&(fish.seq>0||fish.bag||fish.tank?.length||fish.river?.length)
 const sky=Object.hasOwn(bySky,weather)?bySky[weather]:null
 return [
   {id:'fish',name:'夜市金鱼',available:!!caught,hint:'在渡船夜市捞到一条金鱼'},
   {id:'fortune',name:sign?.title||'御神签',mark:sign?.rank,available:!!sign,hint:'在神社抽一支御神签'},
   {id:'sky',name:sky?.name.split(' · ')[0]||'今日天象',mark:sky?.id,available:!!sky,hint:'到城中观察天象'}
 ]
}
export function arrangePhotos(ids,index,id){
 if(ids.length!==3||!Number.isInteger(index)||index<0||index>2||!id)return ids
 const current=ids.indexOf(id),next=ids.slice()
 if(current>=0)next[current]=ids[index]
 next[index]=id
 return next
}

// Fit keeps all pixels of a portrait. Fill lets the photographer pan along
// exactly the axis cropped by the slot. Values are arguments for drawImage.
export function frameCrop(w,h,rect,fit=false,position=.5){
 const [x,y,width,height]=rect
 const scale=fit?Math.min(width/w,height/h):Math.max(width/w,height/h)
 const sw=Math.min(w,width/scale),sh=Math.min(h,height/scale)
 const dw=sw*scale,dh=sh*scale
 return [(w-sw)*clamp(position),(h-sh)*clamp(position),sw,sh,x+(width-dw)/2,y+(height-dh)/2,dw,dh]
}
function star(g,x,y,r){
 g.beginPath()
 for(let i=0;i<8;i++){
   const angle=i*Math.PI/4,arm=i%2?r*.28:r
   g.lineTo(x+Math.cos(angle)*arm,y+Math.sin(angle)*arm)
 }
 g.closePath();g.fill()
}
function line(g,x,y,u,v){
 g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()
}
function ring(g,x,y,r,fill=false){
 g.beginPath();g.arc(x,y,r,0,Math.PI*2)
 if(fill)g.fill()
 else g.stroke()
}
function stationery(g,p,date){
 const gradient=g.createLinearGradient(40,0,1080,840)
 gradient.addColorStop(0,p.top);gradient.addColorStop(1,p.bottom)
 g.fillStyle=gradient;g.fillRect(0,0,1200,840)
 let seed=15197
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 g.save()
 g.fillStyle=p.wash
 for(let i=0;i<9000;i++){
   g.globalAlpha=.03+.14*rnd()
   g.fillRect(rnd()*1200,rnd()*840,1+rnd()*2,rnd()+.3)
 }
 if(p===night){
   g.globalAlpha=.6
   for(let i=0;i<96;i++)star(g,rnd()*1200,rnd()*840,1+rnd()*2.3)
 }
 g.restore()
 g.strokeStyle=p.line;g.fillStyle=p.line
 for(const d of [17.5,23.5])g.strokeRect(d,d,1200-2*d,840-2*d)
 for(const x of [29,1171])for(const y of [29,811]){
   g.save();g.translate(x,y);g.scale(x>600?-1:1,y>400?-1:1)
   line(g,0,19,19,0);star(g,5,5,5);star(g,18,18,7)
   g.restore()
 }
 g.textBaseline='middle';g.fillStyle=p.ink
 g.font='bold 37px '+typefaces;g.fillText('月读城游记',58,68)
 g.font='16px Georgia,serif';g.fillText('T S U K U Y O M I',271,70)
 g.font='22px Georgia,serif';g.textAlign='right';g.fillText(date.replaceAll('-','  ·  '),1140,68)
 g.textAlign='left';g.fillStyle=p.line
 line(g,447,68.5,673,68.5);line(g,742,68.5,951,68.5)
 for(const [x,r] of [[685,4],[707,12],[729,4]])star(g,x,68,r)
 line(g,54,658.5,1146,658.5)
}
function printPhoto(g,p,bitmap,rect,settings){
 const [x,y,w,h]=rect
 g.fillStyle=p.edge;g.fillRect(x-6,y-6,w+12,h+12)
 g.strokeStyle=p.line;g.strokeRect(x-6.5,y-6.5,w+13,h+13)
 const args=frameCrop(bitmap.width,bitmap.height,rect,settings.fit,settings.position)
 g.save()
 g.beginPath();g.rect(x,y,w,h);g.clip()
 if(settings.fit){
   g.drawImage(bitmap,...frameCrop(bitmap.width,bitmap.height,rect))
   g.filter='blur(19px)'
   g.drawImage(bitmap,...frameCrop(bitmap.width,bitmap.height,[x-36,y-36,w+72,h+72]))
   g.filter='none'
   g.fillStyle='#120e23a6';g.fillRect(x,y,w,h)
 }
 g.drawImage(bitmap,...args)
 g.restore()
}
function weatherMark(g,id){
 if(id==='tears'){
   g.beginPath();g.moveTo(0,-24);g.bezierCurveTo(31,10,-31,10,0,-24);g.fill()
   for(let i=0;i<3;i++)line(g,-18+i*4,7+i*4,18-i*4,7+i*4)
 }else if(id==='fox_rain'){
   g.beginPath();g.arc(0,0,20,Math.PI,2*Math.PI);g.closePath();g.stroke()
   line(g,0,-24,0,10);line(g,0,10,-6,10)
   for(let i=-1;i<=1;i+=2)line(g,i*13,5,i*13-4,12)
 }else if(id==='lantern_rain'){
   g.beginPath();g.moveTo(-13,-18);g.quadraticCurveTo(0,-25,13,-18)
   g.lineTo(9,7);g.lineTo(-9,7);g.closePath();g.stroke()
   line(g,-6,11,6,11);star(g,0,-6,8)
 }else if(id==='aurora'){
   for(let i=-1;i<=1;i++){
     g.beginPath();g.moveTo(-22,4+i*7)
     g.bezierCurveTo(-6,-27+i*7,3,19+i*7,22,-12+i*7);g.stroke()
   }
   star(g,-10,-20,5)
 }else{
   g.beginPath();g.arc(-3,-5,17,-1.3,1.4,true)
   g.quadraticCurveTo(23,-3,-3+Math.cos(1.3)*17,-5-Math.sin(1.3)*17);g.fill()
   star(g,10,-7,7);star(g,19,-19,4)
 }
}
function stamp(g,s,color,x,rot){
 g.save();g.translate(x,733);g.rotate(rot);g.strokeStyle=g.fillStyle=color
 g.lineWidth=2;ring(g,0,0,47);g.lineWidth=1;ring(g,0,0,44)
 g.setLineDash([1.5,4]);ring(g,0,0,40);g.setLineDash([])
 g.textAlign='center';g.lineWidth=2.1;g.lineCap='round'
 if(s.id==='fish'){
   g.beginPath();g.ellipse(-5,-7,17,12,-.33,0,Math.PI*2);g.stroke()
   g.beginPath();g.moveTo(10,-12);g.quadraticCurveTo(22,-27,26,-13)
   g.quadraticCurveTo(20,-10,23,1);g.quadraticCurveTo(17,5,10,-8);g.fill()
   ring(g,-13,-6,2.1,true);ring(g,-17,-21,2);ring(g,-9,-26,1.7)
   line(g,-14,9,2,9);line(g,10,8,15,8)
 }else if(s.id==='fortune'){
   g.font='bold 25px '+typefaces;g.fillText(s.mark,0,-7)
   line(g,-22,9,22,9)
 }else weatherMark(g,s.mark)
 g.font='bold 13px '+plain;g.fillText(s.name,0,23,64)
 g.restore()
}
export function drawCollage(canvas,prints,{theme='paper',note=initialNote,marks=[],date=dayKey()}={}){
 if(prints.length!==3||new Set(prints.map(s=>s.id)).size!==3||prints.some(s=>!s.bitmap?.width))
   throw Error('请选择三张不同的照片')
 const p=theme==='night'?night:paper
 canvas.width=postcardSize[0];canvas.height=postcardSize[1]
 const g=canvas.getContext('2d',{alpha:false})
 g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high'
 stationery(g,p,date)
 prints.forEach((s,i)=>printPhoto(g,p,s.bitmap,frameRects[i],s))
 g.fillStyle=p.line;g.font='16px '+plain;g.fillText('月  夜  手  记',59,694)
 const end=marks.length?1138-marks.length*112:1138
 g.strokeStyle=p.line;g.setLineDash([2,5]);line(g,58,777.5,end,777.5);g.setLineDash([])
 const text=tidy(note)
 let size=34
 do{g.font=size+'px '+typefaces;size--}while(size>17&&g.measureText(text).width>end-68)
 g.fillStyle=p.ink;g.fillText(text,60,745,end-68)
 marks.forEach((s,i)=>stamp(g,s,p.stamp[['fish','fortune','sky'].indexOf(s.id)],
   1096-(marks.length-i-1)*112,[-.13,.09,-.08][i]))
 return canvas
}

async function decode(item){
 if(typeof createImageBitmap==='function'){
   const long=Math.max(item.w,item.h)
   const resize=long>1800?{[item.w>item.h?'resizeWidth':'resizeHeight']:1800,resizeQuality:'high'}:{}
   try{return await createImageBitmap(item.photo,resize)}catch{}
 }
 const img=new Image(),url=URL.createObjectURL(item.photo)
 try{
   img.src=url
   await img.decode()
   return img
 }finally{URL.revokeObjectURL(url)}
}
const push=(key,name,style='smallBtn')=>`<button type="button" data-collage="${key}" class="${style}">${name}</button>`
const backButton=push('back','返回寻景')
const perPage=6
function editor(marks){
 const panes=frameRects.map(([x,y,w,h],n)=>`<button type="button" data-collage="slot:${n}" title="选择${labels[n]}"
  style="left:${x/12}%;top:${y/8.4}%;width:${w/12}%;height:${h/8.4}%"><span>${labels[n]}</span></button>`).join('')
 const buttons=marks.map(s=>`<button type="button" class="smallBtn" data-collage="stamp:${s.id}"
   ${s.available?'':'disabled'} title="${s.available?'添加或移除这枚印章':s.hint}">${s.name}</button>`).join('')
 return `<div class="pcBar">${backButton}<div>${push('theme:paper','暖米纸')}${push('theme:night','夜幕紫')}</div>
    ${push('export','导出 PNG · 1200 × 840','smallGold')}</div>
  <div class="pcWork">
    <div class="pcProof"><div class="pcCard"><canvas width="1200" height="840" aria-label="明信片预览"></canvas>${panes}</div>
      <label class="pcNote">手记<input type="text" maxlength="40" value="${initialNote}" aria-label="明信片手记"></label>
    </div>
    <div class="pcSettings">
      <div class="pcSlots">${labels.map((s,i)=>push('slot:'+i,s)).join('')}</div>
      <small>选好画框，点下方照片替换。选已用照片可交换位置。</small>
      <div class="pcShelf"></div>
      <div class="pcPages">${push('prev','上一页')}<span></span>${push('next','下一页')}</div>
      <div class="pcCrop">${push('fit','完整保留')}${push('fill','铺满画框')}
        <input type="range" min="0" max="100" aria-label="调整画面取景" title="调整画面取景"></div>
      <b>旅行印章</b><div class="pcStamps">${buttons}</div>
    </div>
  </div><div class="pcFeedback" role="status"></div>`
}

export function postcardPng(canvas){
 return new Promise((resolve,reject)=>{
   canvas.toBlob(blob=>blob?resolve(blob):reject(Error('图片编码中断，请再试一次。')),'image/png')
 })
}
function download(blob,date){
 const a=document.createElement('a'),url=URL.createObjectURL(blob)
 a.download='月读城游记-'+date+'.png';a.href=url
 a.click()
 setTimeout(()=>URL.revokeObjectURL(url),5000)
}

export async function openCollage({env,photos,world,weather,back=()=>env.close()}){
 env.page('collage',heading('游记明信片','close','本机相册')+
   '<div id="postcardDesk"><p class="nightEmpty">正在翻看相册…</p></div>')
 const root=document.getElementById('postcardDesk')
 const one=key=>root.querySelector(key)
 const button=key=>one('[data-collage="'+key+'"]')
 const stampList=collageStamps(world,weather)
 const checked=new Set(stampList.filter(s=>s.available).map(s=>s.id))
 const decoded=new Map(),failed=new Set(),settings=new Map()
 const date=dayKey()
 let items=[],ids=[],slot=0,page=0,theme='paper',note=initialNote,busy=true
 root.inert=true
 function release(){
   for(const bitmap of decoded.values())bitmap.close?.()
   decoded.clear()
 }
 const observer=new MutationObserver(()=>{
   if(root.isConnected)return
   observer.disconnect();release()
 })
 observer.observe(root.parentElement,{childList:true})
 function empty(text){
   release()
   root.innerHTML=`<div class="pcEmpty"><b>把今晚的三张照片寄给未来</b><p>${text}</p>
     <p>按 P 取景，按空格保存照片。录像和临时照片会留在相册，拼贴只选已保存的照片。</p>
     ${backButton}</div>`
 }
 function feedback(text){
   const el=one('.pcFeedback')
   if(el)el.textContent=text
 }
 async function reload(){
   const {items:list,failed:readFailed}=await photos.all()
   if(!root.isConnected)return false
   if(readFailed){empty('相册暂时无法打开，请稍后重试。');return false}
   items=collagePhotos(list).filter(s=>!failed.has(s.id))
   return repair()
 }
 function repair(){
   if(items.length<3){
     empty('现有 '+items.length+' 张可用照片，再拍 '+(3-items.length)+' 张就能制作明信片。')
     return false
   }
   const valid=new Set(items.map(s=>s.id))
   const spare=items.filter(s=>!ids.includes(s.id))
   ids=labels.map((_,i)=>valid.has(ids[i])?ids[i]:spare.shift().id)
   page=Math.min(page,Math.ceil(items.length/perPage)-1)
   return true
 }
 function draw(){
   const canvas=one('canvas')
   if(!canvas||!root.isConnected)return
   const prints=ids.map(id=>({id,bitmap:decoded.get(id),...settings.get(id)}))
   drawCollage(canvas,prints,{theme,note,marks:stampList.filter(s=>checked.has(s.id)),date})
 }
 function shelf(){
   const pages=Math.ceil(items.length/perPage),first=page*perPage
   const host=one('.pcShelf')
   host.replaceChildren()
   items.slice(first,first+perPage).forEach((item,i)=>{
     const n=ids.indexOf(item.id)
     const b=document.createElement('button'),label=document.createElement('span')
     b.type='button';b.dataset.collage='pick:'+(first+i)
     b.title=item.where||'本机照片';b.setAttribute('aria-pressed',String(n===slot))
     b.setAttribute('aria-label',b.title+' · '+(n<0?'替换'+labels[slot]:'当前'+labels[n]))
     label.textContent=n<0?b.title:labels[n]
     const thumb=new Image(),blob=item.thumb?.size?item.thumb:item.photo
     const url=URL.createObjectURL(blob)
     thumb.onload=()=>URL.revokeObjectURL(url)
     thumb.onerror=()=>{URL.revokeObjectURL(url);thumb.remove()}
     thumb.alt='';thumb.src=url
     b.append(thumb,label);host.append(b)
   })
   button('prev').disabled=page===0;button('next').disabled=page===pages-1
   one('.pcPages span').textContent=(page+1)+' / '+pages
 }
 function controls(){
   const config=settings.get(ids[slot])
   for(const b of root.querySelectorAll('button[data-collage]')){
     const [action,arg]=b.dataset.collage.split(':')
     const flag={theme:theme===arg,slot:slot===+arg,stamp:checked.has(arg),fit:config.fit,fill:!config.fit}[action]
     if(flag!==undefined)b.setAttribute('aria-pressed',String(flag))
   }
   const pan=one('.pcCrop input')
   pan.value=Math.round(config.position*100);pan.disabled=config.fit
   shelf()
 }
 async function prepare(){
   let replaced=false
   for(let i=0;i<ids.length;i++){
     const id=ids[i]
     if(decoded.has(id))continue
     try{
       const bitmap=await decode(items.find(s=>s.id===id))
       if(!root.isConnected){bitmap.close?.();return}
       decoded.set(id,bitmap)
       if(!settings.has(id))settings.set(id,{fit:bitmap.width<bitmap.height,position:.5})
     }catch{
       failed.add(id);items=items.filter(s=>s.id!==id);replaced=true
       if(!repair())return
       i--
     }
   }
   for(const [id,bitmap] of decoded)if(!ids.includes(id)){
     bitmap.close?.();decoded.delete(id)
   }
   controls();draw()
   if(replaced)feedback('有照片无法读取，已补上相册里的其他照片。请确认画面。')
 }
 async function save(){
   const chosen=ids.slice()
   if(!await reload())return
   if(chosen.some((id,i)=>ids[i]!==id)){
     await prepare()
     feedback('有照片已从相册移除，已换上另一张。请确认画面后再导出。')
     return
   }
   const blob=await postcardPng(one('canvas'))
   if(!root.isConnected)return
   download(blob,date)
   feedback('明信片已生成，请在浏览器下载记录中查看。')
 }
 root.addEventListener('input',e=>{
   if(busy)return
   if(e.target.type==='range')settings.get(ids[slot]).position=+e.target.value/100
   else if(e.target.type==='text')note=tidy(e.target.value)
   else return
   draw()
 })
 root.addEventListener('click',async e=>{
   const b=e.target.closest('button[data-collage]')
   if(!b||b.disabled||busy)return
   const [action,arg]=b.dataset.collage.split(':')
   if(action==='back')return back()
   busy=root.inert=true
   try{
     feedback('')
     if(action==='export')return await save()
     if(action==='prev'||action==='next'){page+=action==='prev'?-1:1;return shelf()}
     if(action==='theme')theme=arg
     if(action==='stamp')checked.has(arg)?checked.delete(arg):checked.add(arg)
     if(action==='slot')slot=+arg
     if(action==='fit'||action==='fill')settings.get(ids[slot]).fit=action==='fit'
     if(action==='pick'){
       ids=arrangePhotos(ids,slot,items[+arg].id)
       return await prepare()
     }
     controls();draw()
   }catch{feedback('未能完成操作，请确认相册中的照片仍可打开。')}
   finally{busy=root.inert=false}
 })
 try{
   if(!await reload())return
   root.innerHTML=editor(stampList)
   await prepare()
 }catch{empty('相册暂时无法打开，请稍后重试。')}
 finally{busy=root.inert=false}
}
