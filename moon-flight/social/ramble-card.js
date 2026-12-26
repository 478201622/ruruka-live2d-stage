// The souvenir page is drawn offscreen. It never requests a WebGL or
// audio context; its only image is the current outing's own still.
export const stamps={
 glow:'表参道 · 放灯',gate:'鸟居 · 描月',fireworks:'舞殿 · 花火',parasol:'参道 · 转伞',
 wish:'花灯街 · 祈愿',chime:'太鼓桥 · 听铃',sakura:'霞樱汀 · 摇花',river:'川床 · 河灯'
}
export const makeCover={
 anna:'纸风车',fawn:'折纸鹤',pixie:'樱瓣',megan_fox:'狐面',moongirl:'铜书签',lantern_cap:'提灯',
 lady_koi:'锦鳞',bao_samurai:'守门牌',cool_ramen:'汤匙',cool_udon:'鱼风筝',cool_sushi:'海螺',
 berry_princess:'糖纸',stitch_witch:'银线轴',shroom_fairy:'竹叶',cat_moth:'玻璃铃',
 'hiakari-inori':'茶盏','kirishima-mio':'船锚',arch:'兜帽星',ds:'小鲸灯',star_lan:'舞鞋',tml:'白雏菊'
}
const pad=n=>('0'+n).slice(-2)
export const printLine=value=>Array.from(String(value||'').replace(/\s+/g,' ').trim()).slice(0,24).join('')
export function fitPhoto(w,h){
 const s=Math.min(700/w,560/h)
 return {x:Math.max(0,(700-w*s)/2),y:Math.max(0,(560-h*s)/2),w:w*s,h:h*s}
}
export function cardData(trip){
 const {id,name,mode,story,answer,sky,encounter,stops}=trip
 const when=new Date(trip.date),date=[when.getFullYear(),pad(when.getMonth()+1),pad(when.getDate())]
 const mark=Object.hasOwn(makeCover,id)?id:'guest'
 const seals=stops.filter(k=>Object.hasOwn(stamps,k)).slice(-6).map(k=>stamps[k])
 const quote=encounter?.lines?.[0]||(answer&&stops.includes(answer.site)?answer.arrive:null)||answer?.reply||story.greeting
 const phrase=quote?.split(/(?<=[。！？”])/u).find(q=>q.length>=6&&q.length<=24)
 return {name,mode,date:date.join('  /  '),weather:sky.caption,topic:story.topic,
   option:answer?.say||'随心慢走',seals,badge:encounter?.title||'',gift:makeCover[mark]||'同行',
   words:printLine(trip.inscription||phrase||(quote?.length<=24?quote:'今晚走过的路，下次还想和你再走。')),
   code:trip.fingerprint||'',filename:'moon-ramble-'+mark+'-'+date.join('')+'.png'}
}
const pi=Math.PI
const navy='#16283c',ink='#263853',gold='#e7bf7f',paper='#fff2d5',bronze='#936b3c',verm='#a13b30'
export function paintPage(canvas,trip,photo){
 const data=cardData(trip)
 canvas.width=1200;canvas.height=760
 const ctx=canvas.getContext('2d',{alpha:false})
 ctx.imageSmoothingQuality='high'
 const rect=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(x,y,w,h)}
 const edge=(x,y,w,h,col=gold,s=1)=>{ctx.strokeStyle=col;ctx.lineWidth=s;ctx.strokeRect(x,y,w,h)}
 const circle=(x,y,r,col,s=1)=>{ctx.lineWidth=s;ctx.strokeStyle=col;ctx.beginPath();ctx.arc(x,y,r,0,pi*2);ctx.stroke()}
 const disk=(x,y,r,col)=>{ctx.beginPath();ctx.arc(x,y,r,0,pi*2);ctx.fillStyle=col;ctx.fill()}
 function star(x,y,r,c=gold){
   ctx.fillStyle=c;ctx.beginPath()
   for(let i=0;i<8;i++){
     const a=i*pi/4,d=i%2?r*.26:r
     ctx.lineTo(x+d*Math.cos(a),y+d*Math.sin(a))
   }
   ctx.closePath();ctx.fill()
 }
 const line=(txt,x,y,w,size,col=ink,weight=500,center=false)=>{
   ctx.textAlign=center?'center':'left';ctx.textBaseline='middle';ctx.fillStyle=col
   do{ctx.font=weight+' '+size+'px "STSong","Songti SC","SimSun",serif';size--}while(ctx.measureText(txt).width>w&&size>=13)
   ctx.fillText(txt,x,y,w)
 }
 const waves=(x,y,w,h,c)=>{
   ctx.save();ctx.beginPath();ctx.rect(x,y,w,h);ctx.clip()
   for(let j=0;j<=h/15+1;j++)for(let i=-1;i<=w/56+1;i++){
     const X=x+i*56+(j%2)*28,Y=y+j*15+25
     ctx.strokeStyle=c;ctx.lineWidth=1.15
     for(let k=1;k<=4;k++){ctx.beginPath();ctx.arc(X,Y,6*k,pi,2*pi);ctx.stroke()}
   }
   ctx.restore()
 }
 rect(0,0,1200,760,'#0c172a')
 const shade=ctx.createLinearGradient(0,0,1130,700)
 shade.addColorStop(0,'#253f5d');shade.addColorStop(.5,'#142338');shade.addColorStop(1,'#111e36')
 rect(12,12,1176,736,shade)
 waves(12,12,1176,736,'#ebcf9911')
 edge(12,12,1176,736,gold,2);edge(19,19,1162,722,'#e7bf7f94')
 for(const x of [20,1180])for(const y of [20,740]){disk(x,y,8,navy);circle(x,y,7,gold);star(x,y,5)}
 star(57,55,14);line('月 读 星 轨',82,57,180,25,gold,700)
 rect(265,55,591,1,'#e6c18d88');star(562,55,9)
 line('旅 伴 手 帐   /   月 夜 の 散 歩',877,57,286,19,paper,500,true)
 // The picture is always fitted whole. Patterned margins keep portrait
 // and wide shots on the same paper without stretching anyone's face.
 ctx.save();ctx.translate(30,88)
 rect(0,0,700,560,'#1c324b')
 waves(0,0,700,560,'#8bbbda33')
 if(photo){
   const {x,y,w,h}=fitPhoto(photo.width,photo.height)
   ctx.drawImage(photo,x,y,w,h);edge(x+.5,y+.5,w-1,h-1,gold)
   if(y>26)for(const v of [y/2,560-y/2]){rect(206,v,288,1,'#e6c18d99');disk(350,v,15,navy);star(350,v,10)}
   if(x>30)for(const u of [x/2,700-x/2]){
     for(const v of [159,280,401])star(u,v,v===280?19:8)
     circle(u,280,Math.min(44,x*.42),'#e6c18d99')
   }
 }else{
   rect(73,48,554,464,'#12253def');edge(82,57,536,446,'#ccb07880')
   for(let j=0;j<42;j++)star(107+(j*113)%480,84+(j*131)%238,j%5===0?6:2.4,'#f7d49cbb')
   circle(350,212,97,'#eac48570');circle(350,212,104,'#eac48570')
   disk(350,212,75,'#ebce91');disk(380,189,68,'#12253d')
   star(393,200,30,paper);star(366,163,12)
   line('同  行  留  印',350,369,444,35,paper,600,true)
   line('与 '+data.name+' 走过的月夜',350,427,454,24,gold,500,true)
 }
 edge(0,0,700,560,gold,2)
 ctx.restore()
 const wash=ctx.createLinearGradient(750,88,1180,632)
 wash.addColorStop(0,'#fff7e5');wash.addColorStop(.56,'#f7e9cc');wash.addColorStop(1,'#ead5ae')
 rect(750,88,420,560,wash);edge(756,94,408,548,'#ad8a55')
 let seed=8769
 const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
 for(let j=0;j<8100;j++)rect(750+420*rand(),88+560*rand(),.8+rand()*3.2,.6,rand()>.5?'#805c3315':'#fffbe886')
 line(data.mode,784,130,308,18,bronze,600)
 line(data.name,782,179,355,43,navy,800)
 rect(785,214,350,1,'#936b3ca8')
 line(data.topic,785,248,350,24,ink,700)
 line('「'+data.option+'」',782,286,356,21,bronze)
 line('足  迹',785,338,90,18,bronze,700)
 rect(868,337,267,1,'#936b3c7f')
 if(!data.seals.length)line('在八景一起做个动作，留下第一枚印章。',785,387,350,18,bronze)
 for(const [j,text] of data.seals.entries()){
   ctx.save();ctx.translate(868+(j%2)*183,376+Math.floor(j/2)*43)
   ctx.rotate((j%3-1)*.025)
   edge(-82,-16,164,32,verm,1.6);star(-68,0,6,verm)
   line(text,5,1,129,18,verm,600,true)
   ctx.restore()
 }
 if(data.badge){
   rect(784,491,351,41,navy);edge(787,494,345,35,gold)
   star(806,512,10);star(1113,512,10)
   line('奇遇　'+data.badge,960,512,275,19,gold,600,true)
 }else{
   rect(785,513,350,1,'#936b3c77');star(960,514,9,bronze)
 }
 const words=Array.from(data.words)
 if(words.length>14){
   const mid=Math.ceil(words.length/2)
   line(words.slice(0,mid).join(''),960,566,350,23,navy,600,true)
   line(words.slice(mid).join(''),960,600,350,23,navy,600,true)
 }else line(data.words,960,584,350,26,navy,600,true)
 line(data.date,45,694,218,22,gold,600)
 star(279,694,6)
 line(data.weather,308,694,466,20,paper)
 if(data.code)line(data.code,808,695,225,18,gold)
 ctx.save();ctx.translate(1111,693);ctx.rotate(-.059)
 rect(-41,-25,82,50,verm);edge(-38,-22,76,44,'#ffe2b2',1.6)
 line(data.gift,0,1,68,20,paper,800,true);ctx.restore()
 return data
}
