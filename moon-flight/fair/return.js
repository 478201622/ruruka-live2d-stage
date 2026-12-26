// Keep the live document (including WebGL, game clock and the authorized
// MessagePort) in place. Only the lightweight 2D title has a short lifetime.
export function installHome(stage,{suspend,resume}){
 const title=new URL('fair.html',location.href)
 let current=null
 function finish(){
   if(!current)return
   const {panel,frame,mode}=current
   current=null
   const {outfit,climate}=frame.dataset
   panel.close()
   panel.remove()
   delete stage.dataset.home
   resume(mode,outfit,climate)
 }
 function back(mode){
   if(!current)return
   current.mode=mode
   if(history.state?.moonTitle)history.back()
   else finish()
 }
 function show(push){
   if(current)return
   const {mode,place,form}=suspend()
   stage.dataset.home='open'
   const panel=document.createElement('dialog')
   panel.id='fairPause'
   panel.setAttribute('aria-label','月读星轨首页')
   const frame=document.createElement('iframe')
   frame.id='fairOverlay'
   frame.title='星愿夜市'
   frame.dataset.place=place
   const button=document.createElement('button')
   button.type='button'
   button.textContent='继续游玩'
   button.onclick=()=>back()
   panel.addEventListener('cancel',e=>{e.preventDefault();back()})
   // Listen only on this frame, never to postMessages from other windows.
   frame.addEventListener('moon:ready',()=>{
     panel.classList.add('ready')
     frame.focus()
   })
   frame.addEventListener('moon:continue',e=>back(e.detail))
   const url=new URL(title)
   url.searchParams.set('from',mode)
   url.searchParams.set('form',form)
   frame.src=url.href
   current={panel,frame}
   if(push){
     try{history.pushState({moonTitle:true},'','#fair')}catch{}
   }
   panel.append(button,frame)
   document.body.append(panel)
   panel.showModal()
 }
 // Camera's capture listener runs first so any recording is committed
 // to the album before the title opens. Modified clicks remain normal links.
 stage.addEventListener('click',e=>{
   if(e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return
   const a=e.target.closest('#walkHud .fairHome,#airTools .fairHome')
   if(!a||a.origin!==title.origin||a.pathname!==title.pathname)return
   e.preventDefault()
   e.stopPropagation()
   show(true)
 },true)
 window.addEventListener('popstate',()=>{
   if(history.state?.moonTitle)show(false)
   else finish()
 })
 if(history.state?.moonTitle)show(false)
}
