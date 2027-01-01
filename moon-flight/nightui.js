import {icon as I} from './foil.js'
import {liveGestures as responses} from './gestures.js'
import {poseButtons} from './motion/pose-bar.js'
import {formats,levels,qualityName} from './capture.js'
import {moonSeal} from './tarot-art.js'
import {button,heading} from './night-controls.js'
export {button,heading}
const row=(id,label,min,max,step)=>`<label class="dialRow"><span>${label}</span>
 <input id="slide-${id}" data-dial="${id}" type="range" min="${min}" max="${max}" step="${step}">
 <output for="slide-${id}"></output></label>`
const group=(id,opts,caption)=>`<div class="split" id="opts-${id}"${caption?' role="group" aria-label="'+caption+'"':''}>${opts.map(([q,n])=>button(id+'/'+q,'',n)).join('')}</div>`
const pick=(cmd,icon,name)=>button(cmd,icon,name,name,'chip')
export function mount(stage){
 const root=document.createElement('div');root.id='moonTools';root.hidden=true
 root.innerHTML=`
 <div id="walkHud" hidden>
   <div class="moonBar">
     <div class="nearLeft">
       ${button('back','back','飞行','起飞或返回航线','nightBtn','B')}
       <i class="walkSeal" aria-hidden="true"><img alt="" src="${moonSeal()}"><span class="needle"></span></i>
       <div id="whereAmI"><small>月读漫步</small><strong></strong></div>
     </div>
     <div class="nearRight">
       ${button('help','help','','漫步说明','nightBtn')}
       ${button('sound','sound','','声音','nightBtn')}
       ${button('soundscape','moon','声景','城市声景混音','nightBtn')}
       ${button('album','album','','本地相册','nightBtn')}
       <button class="nightBtn" data-night="book" title="夜游手帐  [M]" aria-label="夜游手帐">${I('stamp',18)}<span>手帐</span><b id="visitCount">0 / 8</b></button>
       ${button('photo','camera','摄影','拍下此刻','goldBtn','P')}
     </div>
   </div>
   <button id="lampLabel" data-night="act" hidden></button>
   <div id="pondGuide" hidden></div>
   <div id="walkKeys">
     <span class="roadKeys"><b>W A S D</b> 走动　<b>Shift</b> 跑步　<b>F</b> 回正<br>
     <b>C</b> 找旅伴　<b>I</b> 物品栏　<b>X</b> 画烟花<br>点路面前往，拖动画面转身，滚轮拉近</span>
     <span class="tileKeys" hidden><b>B</b> 原地起飞　<b>N</b> 换屋顶<br>
     <b>P</b> 摄影　<b>/</b> 聊天<br>拖动环绕，滚轮拉近</span>
     <span class="roofKeys"><b>W A S D</b> 小步走　<b>空格</b> 起身<br>
     <b>P</b> 摄影　<b>/</b> 聊天　<b>N</b> 换屋顶<br>拖动环绕，滚轮拉近</span>
   </div>
   <div id="touchWheel"><div></div></div>
   <div id="walkFocus">
     <div id="gestures" class="glassTray poseTray" aria-label="动作与表情" hidden>
       ${poseButtons()}
     </div>
     <div class="walkRow">
       ${button('focus','moon','静坐伴陪','静坐伴陪','nightBtn')}
       ${button('face','aim','','回正视角','nightBtn')}
       ${button('gesture','person','动作','持续姿态、表情、手势与试摆 · 按 G 轮换手势','nightBtn')}
       <button class="goldBtn" id="goSpot" data-night="act"><kbd>E</kbd><span></span>${I('next',16)}</button>
     </div>
   </div>
   <div id="walkSeal" hidden>
     <span></span><div><small></small><b></b></div>
   </div>
 </div>
 <div id="findHud" hidden>
   <div id="viewBox"><div id="gridLines" hidden></div><i id="meter" hidden></i></div>
   <div class="moonBar">
     <div class="nearLeft">
       ${button('back','back','返回','收起相机','nightBtn','Esc')}
       <div id="photoTitle"><small>月读摄影</small><strong></strong></div>
     </div>
     <div id="sceneClock" role="group" aria-label="环境时间">
       <button data-night="scene/still" title="人物和环境一起定格 [D]"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M7 5v10m6-10v10M6 1H1v5m13-5h5v5M1 14v5h5m13-5v5h-5"/></svg>静帧</button>
       <button data-night="scene/live" title="人物保持姿势，周围演出、水面和灯影继续动 [D]"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M1 7q4-4 9 0t9 0M1 12q4-4 9 0t9 0M1 17q4-4 9 0t9 0M14 1v4m-2-2h4"/></svg>环境动态</button><kbd>D</kbd>
     </div>
     <div class="nearRight">
       ${button('skyDraw','','画烟花','手绘烟花','nightBtn','X')}
       ${button('grid','grid','网格','三分网格','nightBtn')}
       ${button('minimal','frame','净屏','隐藏面板','nightBtn','H')}
       ${button('album','album','相册','查看本地相册','nightBtn')}
     </div>
   </div>
   <div id="finderPanel">
     <div class="lensRow">
       <b>取景</b>${button('preset/reset','reset','重置')}
     </div>
     ${group('format',Object.keys(formats).map(s=>[s,s]))}
      <button id="qualitySummary" type="button" data-night="quality" aria-expanded="false" aria-controls="qualitySet" title="设置照片、录像分辨率与帧率">
       <b>画质</b><span>${I('camera',14)}<span id="photoPreset"></span></span><span><i></i><span id="moviePreset"></span></span>
      </button>
      <div id="qualitySet" hidden>
       ${['photo','video','fps'].map((k,i)=>`<div class="outputLabel"><span>${['照片','取景录像','目标帧率'][i]}</span><small id="${k}Size"></small></div>
       ${group(k,levels[k].map(n=>[n,k==='fps'?n+' 帧':qualityName(n)]),['照片分辨率','录像分辨率','目标帧率'][i])}`).join('')}
       <div class="outputLabel"><span>游玩录像</span><small id="playSize"></small></div>
       <small id="captureNote">游玩时沿用窗口比例，实际帧率随设备性能变化。</small>
      </div>
     <div id="lensSet">
       ${['全身','半身','特写','背影'].map((s,i)=>button('preset/'+['wide','bust','close','back'][i],'',s)).join('')}
     </div>
     <div class="split viewKeys">${button('copyView','','复制机位码')}${button('importView','','导入机位码')}</div>
     <button type="button" data-night="restoreView" class="smallBtn" hidden>↶　返回原机位</button>
     <div class="toggleRow">
       ${pick('landscape','moon','纯景')}${pick('eyes','person','眼神看镜头')}${pick('route','star','航线')}
     </div>
     ${row('bodyYaw','人物转体',-180,180,1)}
     <div id="groundShots">
       <button id="pairMoment" data-night="keepsakeB" class="smallBtn" hidden>纪念合拍 · B</button>
       <label class="lensRow" id="poseLabel">动作
         <select id="snapPose" aria-label="拍照动作">
           <option value="now">保留此刻</option><option value="stand">站立</option>
           ${responses.map(([k,n])=>`<option value="${k}">${n}</option>`).join('')}
         </select>
       </label>
       ${row('p','动作进度',0,1,.01)}
       ${row('moment','场景时刻',0,9.8,.02)}
     </div>
     <div class="lensBlock">
       <div class="lensRow"><b>镜头</b><small>点画面选焦点</small></div>
       ${row('fov','视角',18,74,1)}
       ${row('raise','高度',-.95,1.7,.01)}
       ${row('shift','横移',-2,2,.01)}
       ${row('roll','倾斜',-20,20,.5)}
     </div>
     <div class="lensBlock">
       <div class="lensRow"><b>景深</b>${button('autoFocus','aim','自动对焦')}</div>
       ${group('stop',[[0,'清晰'],[5.6,'ƒ5.6'],[2.8,'ƒ2.8'],[1.4,'ƒ1.4']])}
       ${row('ev','曝光',-1.5,1.5,.05)}
       ${row('bloom','辉光',0,2,.05)}
     </div>
   </div>
   <div id="clipControls">
     <button data-night="record" id="cameraRecord" title="录制取景框画面，最长 3 分钟 [R]"><span>取景录像</span><kbd>R</kbd></button>
     <button data-night="playRecord" title="返回场景，边玩边录 [Shift + R]" aria-label="游玩录像"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M3 5h14l2 10-3 1-3-3H7l-3 3-3-1ZM5 9h4m-2-2v4m5-1h1m1-2h1"/></svg><span>游玩录像</span></button>
     <button data-night="spin" title="镜头缓慢环绕，拖动接管 [O]"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><circle cx="10" cy="8" r="3.5"/><path d="M15 7c3 1 4 2 4 4 0 6-18 6-18 0 0-1 1-3 4-4M7 13l3 2.6L7 18"/></svg><span>环绕</span><kbd>O</kbd></button>
   </div>
   <div id="shutterRow">
     ${button('out','minus','','拉远','nightBtn')}
     <button id="shutter" data-night="shoot" title="拍摄  [空格]" aria-label="拍摄">${I('camera',25)}</button>
     ${button('in','plus','','拉近','nightBtn')}
     <div id="lensCaption"></div>
   </div>
   ${button('minimal','settings','','显示面板','tinyPanel','H')}
 </div>
 <div id="moonToast" role="status" hidden></div>
 <dialog id="nightPage" aria-labelledby="nightHeading"></dialog>`
 stage.append(root)
 return root
}
export function manual(){
 return heading('月读漫步')+`<div class="visitText"><p>按 <b>C</b> 与附近旅伴交谈，或点「找旅伴」直达。选一个动作收下信物，按 <b>I</b> 打开物品栏使用。想参加水战或桌游，点「互动游戏」。</p><p>演出就在街上。按 <b>V</b> 回应近处的演员，按 <b>N</b> 翻看巡演表。选中节目可以直接到附近。</p>
 <p>从巡演表选「屋顶」，飞到想看的景色上空。按 <b>B</b> 落地，<b>E</b> 在檐边坐下，空格起身。普通斜瓦面显示「瓦顶驻足」时，可按 <b>E</b> 取景、<b>B</b> 原地起飞。点「动作」叠加手势、表情和道具。<b>P</b> 取景后可单独转动人物。</p>
 <p>点「聊天」或按 <b>/</b> 和露露卡聊聊。发消息前可选附图方式，按 <b>Esc</b> 收起。点「记忆」查看游记、暂停记录或清空。</p>
 <p>在「互动游戏」选「窗边的第一尾鱼」。点花瓣或河灯下竿，浮漂沉下后按住空格收线，进红区就松开。送一枝夜樱开茶寮，在鱼缸上轻敲一至三下。也可以带去放流埠，放生后到鱼灯巡城按 E 唤它回来。</p>
 <p>在「互动游戏」选「灯影捞金鱼」，或走到萤鳞湾按 <b>E</b>。装袋后按 <b>I</b> 查看鱼袋，可以去放流埠放生，再到鱼灯巡城重逢。给风月间店主送过花，就能在窗边养鱼。飞行和使用装备时自动收好鱼袋。</p>
 <p><b>I → 街头游玩</b> 可前往东岸唤潮，拾满五枚星砂换扭蛋券，或选择三条风铃道。走近座位按 <b>E</b> 坐下，起身时按方向键。按 <b>X</b> 在夜空画烟花，拖动左键，松开绽放，按 <b>P</b> 留影。</p>
 <p>日常装按 <b>B</b> 起飞会展开纸飞机。白杖的星耀和黑杖的星雨都能瞄准。点按 <b>K</b> 快放，按住 <b>K</b> 或鼠标右键瞄准，松开施放，<b>Esc</b> 取消。也可以把技能图标拖向目标。</p>
 <p>按 <b>U</b> 拿出或收起水枪，<b>Z</b> 换枪，<b>O</b> 使用配件。按住右键瞄准喷水，按住 <b>K</b> 朝准星喷水。打开物品栏的水战道具可以更换配件。</p>
 <p><b>水枪射靶</b>　在渡船夜市点靶架或按 <b>E</b>。瞄准后点鼠标或按 <b>K</b>，底座亮几颗星就还需几发。<b>Z</b> 换枪，礼装按 <b>U</b> 换白杖。奖品局第一发扣 25 星币，中途离开可续打。练习免费。按 <b>I</b> 打开夜市奖品，放生金鱼也能获得星币。</p>
 <p>面前的小灯笼是夜游地点。点灯笼上方的地名，或按 <b>E</b> 前往。靠近后再按一次 <b>E</b> 做动作、点亮场景，收下一枚纪念印。</p>
 <p>点路面选落脚处。也可以用 <b>W A S D</b>、方向键或左下摇杆移动，按住 <b>Shift</b> 小跑。拖动画面转动视角，滚轮或双指缩放，<b>F</b> 回正。</p>
 <p>按 <b>F2</b> 或点「台词」切换随行配音、仅字幕和关闭。走一段再停下来，或到景点和演出附近听听她的感想。</p>
 <p><b>M</b> 打开手帐，自选沿路走到或直接到达。途中再次按 <b>E</b> 可停下。点人物或按 <b>G</b> 换动作。</p>
 <p><b>P</b> 进入摄影，在「画质」里选照片、录像分辨率和帧率。按 <b>D</b> 切换静帧和环境动态，人物保持姿势。按 <b>O</b> 缓慢环绕，拖动就能接管。点画面对焦，空格拍照，<b>R</b> 录制取景画面。想录下跑步、飞行和施法，点「游玩录像」或按 <b>Shift + R</b>，再按一次停止。按 <b>L</b> 打开相册回看和下载，标题页也能打开。</p>
 <p><b>Esc</b> 返回上一层。回到飞行后继续原来的手牌。</p></div>`
}
