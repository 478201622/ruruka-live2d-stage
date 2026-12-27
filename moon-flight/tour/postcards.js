import {ease} from './lens.js'
import {mix} from '../sim.js'

// Always take the image from this performance, before any titles, finder
// or other DOM overlays. A skipped shot has only its engraved stamp.
const shots=[
 [8.4,'gate','海上鸟居'],[234.07,'fish','樱花斑'],[336.84,'tea','川床茶会'],
 [416.04,'whale','流灯浅湖'],[450.92,'tide','退潮浅滩'],[512.92,'roof','屋檐合影'],
 [566.27,'sky','寄给你的花火']
]
export const marks=[[232,'fish','金鱼'],[353,'tea','茶盏'],[456,'tide','潮纹'],[513.09,'roof','屋檐']]
const icon=id=>'<svg aria-hidden="true"><use href="#i-'+id+'"/></svg>'
const frames=marks.map(([,id])=>id)
const seal=id=>'<i class="seal">'+icon(id)+'</i>'
const label=id=>shots.find(row=>row[1]===id)[2]
const cord='<svg class="cord" viewBox="0 0 76 170"><path d="M35 0V170M38 86Q-5 26 9 72Q15 91 37 86Q87 43 66 83L38 86Q22 102 7 154M37 86Q64 105 62 130"/><circle cx="36" cy="86" r="4"/></svg>'
const inkgate='<svg class="inkgate" viewBox="0 0 280 152" fill="none" stroke="#ac8260" stroke-width="1.7"><path d="M0 113Q10 100 48 103T113 110M204 102Q235 96 252 102L280 104M62 20Q133 33 218 20L214 27Q134 39 66 27ZM77 30L73 129L82 130L88 31M193 32L197 130H206L203 30M58 46H220V53H58ZM137 32V46H144V33M18 136Q122 127 266 136M51 143H239M127 133H143M152 116L177 119L173 127H155ZM150 119Q165 98 179 119"/><circle cx="237" cy="34" r="17"/></svg>'
function snapshot(source){
 const c=document.createElement('canvas')
 c.width=960;c.height=540
 const w=source.width,h=source.height
 const crop=Math.min(w/c.width,h/c.height)
 const width=crop*c.width,height=crop*c.height
 c.getContext('2d',{alpha:false}).drawImage(source,(w-width)/2,(h-height)/2,width,height,0,0,c.width,c.height)
 return c
}
function vignette(id){
 const c=document.createElement('canvas'),w=c.width=672,h=c.height=378
 const ctx=c.getContext('2d',{alpha:false}),wash=ctx.createLinearGradient(0,0,w,h)
 wash.addColorStop(0,'#344363');wash.addColorStop(.52,'#1b2c4a');wash.addColorStop(1,'#091935')
 ctx.fillStyle=wash;ctx.fillRect(0,0,w,h)
 ctx.strokeStyle='#dbbf85';ctx.lineWidth=2
 for(const r of [120,126]){ctx.beginPath();ctx.arc(w/2,h/2,r,0,Math.PI*2);ctx.stroke()}
 if(frames.includes(id)){
   ctx.save();ctx.translate(w/2-96,h/2-96);ctx.scale(6,6);ctx.lineCap=ctx.lineJoin='round'
   ctx.lineWidth=1.18
   ctx.stroke(new Path2D(document.querySelector('#i-'+id+' path').getAttribute('d')))
   ctx.restore()
 }else if(id==='gate'){
   ctx.save();ctx.translate(98,60);ctx.scale(1.7,1.7)
   ctx.stroke(new Path2D(inkgate.split('<path d="')[1].split('"')[0]));ctx.restore()
 }else{
   for(let i=0;i<48;i++){
     const a=i*Math.PI/24,x=Math.sin(a),y=Math.cos(a)
     ctx.beginPath();ctx.moveTo(336+x*29,189+y*29)
     ctx.lineTo(336+x*(i%2?97:70),189+y*(i%2?97:70));ctx.stroke()
   }
 }
 for(let i=0;i<84;i++){
   const x=i*239%w,y=(i*i*53+19)%h
   if(Math.abs(x-336)<146)continue
   ctx.fillStyle=i%5?'#fff7e478':'#f5bf83'
   ctx.fillRect(x,y,i%3+1,i%3+1)
 }
 c.dataset.illustration=id
 return c
}
const gap=(t,a,b,d=.56)=>ease(t,a,a+d)*(1-ease(t,b-d,b))
const tilt='translate(-50%,-50%) '
const stamp='<em class="period">。</em>'
const stock={
 tail:'<div class="strip"><span>願いごと</span><i></i>'+stamp+'</div>',
 picture:'<div class="mail"><div class="plate">'+inkgate+'</div><small>今夜の月読</small></div>',
 lot:'<div class="slip"><h3>御神签</h3><b>待人　·　停步即在身旁</b><small lang="ja">待ち人　足を止めれば、すぐそばに</small><b>寻物　·　且歇一歇</b><small lang="ja">探し物　ひと休みしてから</small><em>小吉</em></div>',
 wish:'<div class="wish">'+cord+'<div><b>心　愿</b><p>希望今晚，能和你<br>再多走一会儿'+stamp+'</p><small lang="ja">今夜、もう少しだけ、<br>あなたと一緒に歩けますように。</small></div></div>',
 memory:'<div class="aside">✧　你看，水里还映着红绳呢。</div>'
}
function printLeaf(paper,t,pick,photos){
 let key='',x=50,y=45,a=0,turn=0,opacity=0
 if(t>=16.47&&t<22.8){
   key='tail';x=74;y=44+6*ease(t,21.71,22.79);a=5-8*ease(t,20,22)
   turn=-85*ease(t,21.67,22.79);opacity=gap(t,16.47,22.8)
 }else if(t>=23.9&&t<43.72){
   const lift=ease(t,33.83,35.89)
   key='picture';x=42-20*lift;y=51-5*lift;a=-5-4*lift
   opacity=gap(t,23.9,43.72,.86)
 }else if(t>=290.55&&t<298.67){
   key='lot';x=71;y=43+16*(1-ease(t,290.55,291.15));a=1.8
   opacity=gap(t,290.55,298.67,.60)
 }else if(t>=464.81&&t<468){
   const enter=ease(t,464.81,465.61)
   key='picture';x=67.2+2.1*enter;y=61-18*enter;a=8-12*enter
   turn=58*(enter-1);opacity=gap(t,464.81,468,.57)
 }else if(t>=529&&t<534.7&&photos.has('fish')&&innerWidth>=820){
   key='memory';x=50;y=7.4;opacity=gap(t,529,534.7)
 }else if(t>=541.32&&t<550.22){
   key='wish';x=65;y=44;a=3-5.42*ease(t,541.32,544.05)
   turn=-89+89*ease(t,541.32,542.94)
   opacity=gap(t,541.32,550.22,.87)
 }
 if(key!==paper.dataset.item){
   paper.hidden=!key
   paper.dataset.item=key
   paper.innerHTML=stock[key]||''
   if(key==='picture')paper.querySelector('.plate').append(pick('gate'))
 }
 if(!key)return
 if(key==='picture'){
   const fade=t<44?ease(t,34,38.42):1-ease(t,465.13,467.38)
   paper.style.setProperty('--gust',150-225*fade+'%')
   paper.style.setProperty('--lit',String(1-fade))
   paper.style.setProperty('--gleam',String(gap(t,465.15,467.68,.62)))
 }
 if(key==='tail')paper.style.setProperty('--finish',String(ease(t,17.72,18.03)))
 paper.style.left=x+'%';paper.style.top=y+'%'
 paper.style.opacity=String(opacity)
 paper.style.transform=tilt+'perspective(68em) rotate('+a+'deg) rotateY('+turn+'deg)'
}

// These miniature engravings animate on the programme clock, even
// after a seek. Keep the original photographs free of lettering.
const engravings={
 fish:'<g><path d="M-1 0 Q-9 -8 -14 -8 Q-10 0 -15 8 Q-8 7 -1 0 M-1 0 Q8 -9 17 0 Q8 8 -1 0M4 -4Q8 -11 11 -4"/><circle cx="12" cy="-1" r=".72"/><circle cx="22" cy="-5" r="1.3"/></g>',
 tea:'<g><path d="M-7 9 Q-12 6 -7 1T-6 -6M0 9 Q-5 6 0 0T1 -9M7 8 Q3 6 7 2T8 -4"/></g>',
 tide:'<g><path d="M-17 3Q-5 3 0 -5T12 -4Q8 -7 6 -2T17 3M-15 8Q-5 7 0 3Q5 7 16 8"/></g>',
 roof:'<g><path d="M0 -11Q1 -1 9 0Q1 1 0 11Q-1 1 -9 0Q-1 -1 0 -11Z"/><path d="M14 -10Q15 -5 19 -4Q15 -3 14 2Q13 -3 9 -4Q13 -5 14 -10Z"/></g>'
}
function illuminate(card,id,age){
 const shade=card.querySelector('.gilt')
 const alpha=gap(age,.32,3.68,.66)
 shade.style.opacity=String(alpha)
 if(!alpha)return
 const s=Math.sin(age*4.6),c=Math.cos(age*4.6),r=ease(age,.32,3.6)
 const x=id==='fish'?28*r-14:id==='tide'?60*r-30:0
 const y=id==='tea'?9-r*26:id==='fish'?-2.53*c:0
 const scale=id==='roof'?.86+.16*s:1
 const angle=id==='fish'?13*s:0
 shade.firstChild.setAttribute('transform','translate('+x+' '+y+') rotate('+angle+') scale('+scale+')')
}
function reveal(deck,pick){
 const figures=[]
 for(const id of [...frames,'sky']){
   const node=document.createElement('figure')
   node.dataset.print=id
   const cap=document.createElement('figcaption')
   cap.textContent=label(id)
   node.append(pick(id),cap)
   const sign=document.createElement('span')
   sign.innerHTML=id==='sky'?frames.map(seal).join(''):seal(id)
   node.append(sign)
   if(id!=='sky')node.insertAdjacentHTML('beforeend','<svg aria-hidden="true" class="gilt" viewBox="-40 -28 80 56">'+engravings[id]+'</svg>')
   figures.push(node)
 }
 deck.replaceChildren(...figures)
}
function montage(deck,t,jump,pick){
 if(t<571||t>=586){
   if(!deck.hidden){deck.hidden=true;deck.replaceChildren()}
   return
 }
 if(deck.hidden||jump)reveal(deck,pick)
 deck.hidden=false
 deck.style.opacity=String(gap(t,571,586,.8))
 const merge=ease(t,578.2,580.49),flip=ease(t,584.24,585.92)
 for(const [i,card] of Array.from(deck.children).entries()){
   if(i===4){
     card.style.opacity=String(ease(t,579.56,580.58))
     card.style.transform=tilt+'perspective(80em) scale('+(merge*.28+.72)+') rotate('+(1.8-3*merge)+'deg) rotateY('+(-flip*85)+'deg)'
     continue
   }
   const begin=571.16+i*1.20
   const enter=ease(t,begin,begin+1.12)
   illuminate(card,frames[i],t-begin)
   const x=(i%2-.5)*(1-merge)*107
   const y=(Math.floor(i/2)-.5)*(1-merge)*108+54*(1-enter)
   card.style.opacity=String(enter*(1-ease(t,579.64,580.22)))
   card.style.transform=tilt+'translate('+x+'%,'+y+'%) rotate('+((i-1.5)*1.86*(1-merge)+10*(1-enter))+'deg) scale('+(.79+.21*enter)+')'
 }
}
export function postcards({canvas,souvenirs}){
 const seals=document.getElementById('seals'),paper=document.getElementById('paper')
 const photos=new Map(),cuts=new Map()
 seals.innerHTML=marks.map(([,id])=>seal(id)).join('')
 const pick=id=>{
   if(photos.has(id))return photos.get(id)
   if(!cuts.has(id))cuts.set(id,vignette(id))
   return cuts.get(id)
 }
 let previous=-1
 function print(t,jump){
   if(t<previous)for(const [at,id] of shots)if(at>t)photos.delete(id)
   for(const [at,id] of shots){
     if(t>=at&&t-at<1&&previous<at&&(!jump||t-at<.36))photos.set(id,snapshot(canvas))
   }
   previous=t
   printLeaf(paper,t,pick,photos)
   seals.hidden=t<marks[0][0]||t>=571
   if(!seals.hidden){
     for(const [i,[at]] of marks.entries()){
       const q=seals.children[i],age=t-at
       q.classList.toggle('inked',age>=0)
       const shine=gap(age,0,3.21,.45)
       q.style.setProperty('--flare',String(shine))
       q.style.transform='rotate('+(-5-i*2+18*shine)+'deg) scale('+(1+shine*.34)+')'
     }
   }
   montage(souvenirs,t,jump,pick)
 }
 // The wall owns no images. It borrows the six current canvases and
 // releases the references at the next cut, never opening IndexedDB.
 function wall(){
   return ['fish','roof','tea','gate','tide','whale'].map(id=>({img:pick(id),info:{where:label(id)}}))
 }
 return {print,wall}
}
