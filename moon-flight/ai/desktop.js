// The Windows "tailscale:" protocol is for Tailnet Lock signing. The game
// uses a separate, opt-in, per-user shortcut with no URL arguments.
export const appURL='moonflight-tailscale://open'
const command='"C:\\Program Files\\Tailscale\\tailscale-ipn.exe"'
const key='HKEY_CURRENT_USER\\Software\\Classes\\moonflight-tailscale'

export function shortcutText(){
 const escaped=command.replaceAll('\\','\\\\').replaceAll('"','\\"')
 return ['Windows Registry Editor Version 5.00','',
   '['+key+']','@="URL:Moon Flight - Open Tailscale"','"URL Protocol"=""','',
   '['+key+'\\shell\\open\\command]','@="'+escaped+'"','',''].join('\r\n')
}

export function installLink(section){
 const link=section.querySelector('[data-tail-open]')
 const help=section.querySelector('details')
 const note=section.querySelector('[data-tail-note]')
 link.href=appURL
 help.addEventListener('toggle',()=>{
   if(!section.hidden)section.scrollTop=help.open?section.scrollHeight:0
 })
 link.addEventListener('click',()=>{
   note.textContent='请在浏览器提示里确认打开。没有反应时，请展开「首次设置」。'
 })
 section.querySelector('[data-tail-setup]').addEventListener('click',e=>{
   if(!e.isTrusted||!help.open)return
   // Generate a small, readable .reg locally. Only the fixed official
   // executable is named. No shell, script, address or custom argument.
   const source='\ufeff'+shortcutText()
   const bytes=new DataView(new ArrayBuffer(source.length*2))
   for(let i=0;i<source.length;i++)bytes.setUint16(i*2,source.charCodeAt(i),true)
   const url=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}))
   const a=document.createElement('a')
   a.href=url;a.download='MoonFlight-Open-Tailscale.reg'
   a.click()
   setTimeout(()=>URL.revokeObjectURL(url),30000)
   note.textContent='核对安装路径后双击保存的 .reg，确认导入，再点「打开 Tailscale」。'
 })
}
