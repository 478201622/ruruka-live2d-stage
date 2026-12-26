const params=new URLSearchParams(location.search)
const atelier=params.has('atelier'),night=!atelier&&params.get('night')==='1'
if(night){
 const css=document.createElement('link')
 css.rel='stylesheet';css.href='night.css';document.head.append(css)
 document.title='月读星轨 · 夜游纪念册'
}
const curtain=document.getElementById('curtain'),message=document.getElementById('message')
const progress=q=>{
 document.getElementById('loaded').style.width=Math.round(q*100)+'%'
 message.textContent=atelier?'正在展开白色礼装':q<.79?'正在点亮月读的灯海':night?'正在翻开夜游纪念册':q<.95?'正在绘制星铃与月门':'航线已就绪'
}
function fail(error){
 if(document.body.dataset.error)return
 document.body.dataset.error='1'
 curtain.hidden=false;curtain.classList.remove('clear')
 message.textContent=(error?.message||String(error))+'　请从启动脚本重新打开，确认浏览器已启用硬件加速。'
 const again=document.createElement('button')
 again.type='button';again.textContent='重新载入';again.onclick=()=>location.reload()
 message.append(document.createElement('br'),again)
}
addEventListener('unhandledrejection',event=>fail(event.reason))
addEventListener('error',event=>{
 // The browser retries deferred size notifications on the next paint.
 // Keep the listener transparent to devtools and preserve real exceptions.
 if(event.error==null&&(event.message==='ResizeObserver loop completed with undelivered notifications.'||
                         event.message==='ResizeObserver loop limit exceeded'))return
 fail(event.error||event.message)
})
addEventListener('webglcontextlost',()=>fail(new Error('图形设备连接已中断。')),true)
progress(.03)
try{
 const fair=!atelier&&params.get('fair')==='1'?await import('./fair/links.js'):null
 if(fair)await fair.prepare(night)
 else if(!atelier){
   const [{forms},{prepareForm}]=await Promise.all([import('./fair/forms.js'),import('./wardrobe.js')])
   prepareForm(forms)
   if(!night)await (await import('./fair/links.js')).prepareVisits()
 }
 const page=atelier?await import('./atelier.js'):night?await import('./night.js'):await import('./main.js')
 const stage=document.getElementById('stage')
 const closet=await page.start(stage,progress)
 if(!atelier&&closet){
   const {outfitControls}=await import('./wardrobe.js')
   outfitControls(stage,closet)
 }
 fair?.mount(night)
 progress(1)
 document.body.dataset.ready='1'
 curtain.classList.add('clear')
 setTimeout(()=>{if(!document.body.dataset.error)curtain.hidden=true},650)
}catch(error){fail(error)}
