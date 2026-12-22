const byId=id=>document.getElementById(id)
const opening=byId('opening'),message=byId('message')
let done=0
function progress(n){
  done=Math.max(done,Math.min(1,n))
  byId('ink').style.transform='scaleX('+done+')'
  message.textContent=done<.5?'正在点亮海上的灯':done<.9?'正在搭建各处舞台':done<1?'乐师正在调音':'请入席'
}
function fail(err){
  if(document.body.dataset.error)return
  document.body.dataset.error='1'
  console.error(err)
  opening.hidden=false
  opening.classList.remove('depart')
  opening.classList.add('fault')
  message.textContent=(err?.message||String(err))+'　请用本地巡演启动器打开，确认浏览器已开启图形加速。'
  const retry=document.createElement('button')
  retry.textContent='重新入场';retry.onclick=()=>location.reload()
  byId('loading').append(retry)
}
addEventListener('unhandledrejection',e=>fail(e.reason))
addEventListener('error',e=>fail(e.error||e.message))
byId('bay').addEventListener('webglcontextlost',()=>fail(Error('图形设备连接已中断')))
try{
  progress(.025)
  const {start}=await import('./main.js')
  await start(progress)
  progress(1)
  if(!document.body.dataset.error){
    document.body.dataset.ready='1'
    opening.classList.add('depart')
    setTimeout(()=>{if(!document.body.dataset.error)opening.hidden=true},700)
  }
}catch(e){fail(e)}
