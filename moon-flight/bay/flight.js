// One set of joint channels for the viewer, flight and glTF. Y up, forward +Z.
const tau=Math.PI*2,period=2.8
const limit=(n,a=0,b=1)=>Math.min(b,Math.max(a,n))
const {sin,cos,abs}=Math
const ease=x=>{const u=limit(x);return u*u*(3-2*u)}
const peak=(x,a,b,c)=>ease((x-a)/(b-a))*(1-ease((x-b)/(c-b)))
export const seconds=period
// Lift both hands forward together, keeping the low wrist under the staff.
export const reachTarget={x:-.13,y:-.014,z:-.065,offset:[10,30,12]}
// Original clip and all existing timeline frames remain usable.
export function glideLoop(time){
 const u=tau*time/period
 const drive=.51-.49*cos(u-.42)
 const lean=.371+.338*drive+.016*sin(2*u-.26)
 const bank=.286*sin(u-.34)
 return {drive,lean,bank,turn:.119*sin(u+.14),rise:.029*sin(u+.52)}
}
export const flights=[
 ['loop','连贯','Moon glide','在滑翔和追击之间侧身换向'],
 ['takeoff','起飞','Open sky','离台 · 屈膝蓄力，双臂随起身展开'],
 ['glide','滑翔','Feather drift','流羽 · 舒展双腿，迎风轻摆'],
 ['climb','拔高','Cloud climb','云阶 · 抬膝，仰头看向高处'],
 ['skim','掠水','Tide skim','掠潮 · 压低重心，贴近水面再拉平'],
 ['chase','追击','Comet dash','流光 · 探身前追，双腿向后伸直'],
 ['bank','侧转','Crescent turn','弦月 · 视线先转，内侧收腿，外侧蹬开'],
 ['vault','越顶','Lotus vault','花返 · 双膝收拢，越过屋脊再展腿'],
 ['boost','破风','Ring boost','加速环 · 蓄力，再向前突进'],
 ['spring','弹起','Spring lift','弹射莲 · 双腿蓄力，借力蹬起'],
 ['magnet','引星','Star draw','引力星 · 循着星铃转头，斜身迎接'],
 ['finish','收势','Moon salute','月门 · 减速回身，向同伴致意']
]
// Original acrobatics: an evasive pass and an airborne descending kick.
// The travel clock and the card arc never depend on the pilot's equipment.
export const specials=[
 ['slip','折身闪避','Slipstream dodge','弦月 · 先偏头让过来势，再反向切入'],
 ['kick','凌空下踢','Diving kick','花返 · 收膝转髋，越顶后向斜下方踢出']
]
export const grips=[['carry','单手'],['staff','双手'],['free','空手']]
export function stuntMotion(id,p,sign=1){
 if(id==='slip')return {
   feint:sign*peak(p,.038,.273,.555),cut:sign*peak(p,.316,.604,.907),
   evade:peak(p,.04,.36,.934)}
 if(id==='kick')return {
   chamber:peak(p,.061,.393,.577),strike:ease((p-.393)/.152)*(1-ease((p-.585)/.21)),
   recover:peak(p,.582,.754,.977)}
 return {}
}
export const flightKeys=['feint','cut','evade','chamber','strike','recover','drift','climb','dip','sweep','dart','inside','fold','charge','burst','coil','lift','gather','glance','depart','brake','cheer']
// Each accent is dimensionless. In the game, card progress is sampled from
// distance on the actual curve, not the wall clock. The two cards can blend.
export function cardMotion(id,p){
 const q=limit(p)
 switch(id){
   case 'feather':return {drift:.77+.23*sin(Math.PI*q)**2}
   case 'rise':return {climb:.55+.45*peak(q,0,.44,1)}
   case 'tide':return {dip:peak(q,-.24,.28,.76),sweep:peak(q,.25,.73,1.26)}
   case 'comet':return {dart:.76+.24*peak(q,0,.49,1)}
   case 'curl':return {inside:1}
   case 'lotus':return {fold:peak(q,.04,.48,.94),sweep:.37*peak(q,.5,.89,1.25)}
 }
 return {}
}
// Distance to the mechanism in metres. Only a reached mechanism generates a cue.
export function deviceMotion(id,d,side=1){
 if(id==='boost')return {charge:peak(d,-2.55,-.37,.88),burst:peak(d,-.43,1.42,6.45)}
 if(id==='spring')return {coil:peak(d,-2.81,-.14,1.34),lift:peak(d,-.21,2.4,7.12)}
 if(id==='magnet'){
   const gather=peak(d,-2.3,.52,4.2)
   return {gather,glance:side*peak(d,-3.14,-.05,3.74)}
 }
 return {}
}
export function mixCues(a,b,t){
 const q={}
 for(const k of flightKeys)if(a[k]||b[k])q[k]=(1-t)*(a[k]||0)+t*(b[k]||0)
 return q
}
// Solo takes use the gameplay shapes. Ease the progression only at the loop
// seam. The loop time is shared by secondary movement, playback and export.
export function inspectionPose(time,style='loop'){
 const v=(time/period%1+1)%1,u=tau*v,p=.5-.5*cos(u)
 const drift=.035*sin(u),sway=.015*sin(2*u)
 const seam=ease(Math.min(v,1-v)*6)
 const out=(drive,lean,bank,turn,rise,cues={})=>({drive,lean,bank,turn,rise,...cues})
 switch(style){
   case 'slip':{
     const k=stuntMotion(style,v)
     return out(.38+.56*k.cut,.34+.14*k.feint+.224*k.cut,.045*sin(u),
       -.12*sin(u),.014*sin(u)-.056*k.feint+.031*k.cut,k)
   }
   case 'kick':{
     const k=stuntMotion(style,v)
     return out(.33+.46*k.strike,.267+.081*k.chamber,.045*sin(u),
       -.05*sin(u),.021*sin(u)+.092*k.chamber-.126*k.strike-.036*k.recover,k)
   }
   case 'takeoff':{
     const depart=peak(v,.007,.188,.497),fly=peak(v,.14,.494,.974)
     return out(.21+.48*fly,.113+.152*depart+.329*fly,-.09*sin(u),.069*sin(u),-.057*depart+.083*fly,{depart,flight:.06+.94*fly,flightLoop:true})
   }
   case 'glide':return out(.14,.378+.04*sin(u),.111*sin(u),-.06*sin(u+.3),.026*sin(u+.52),cardMotion('feather',v))
   case 'climb':return out(.38,.287-.134*p,drift,.06*sin(u),-.019+.083*p,cardMotion('rise',v))
   case 'skim':return out(.66,.576+.19*sin(u),-.135*sin(u),.088*sin(u+.41),.026-.072*p,mixCues({},cardMotion('tide',v),seam))
   case 'chase':return out(.985,.741+sway,.067*sin(u),-.029*sin(u+.32),.014*sin(u+.52),cardMotion('comet',v))
   case 'bank':return out(.56,.526+.056*sin(2*u),.415*sin(u-.34),-.18*sin(u+.14),.025*sin(2*u+.52),cardMotion('curl',v))
   case 'vault':return out(.39,.419-.195*sin(u),drift,-drift,.077*p-.026,mixCues({},cardMotion('lotus',v),seam))
   case 'boost':{
     const k=deviceMotion(style,16*(v-.36))
     return out(.35+.65*k.burst,.505-.182*k.charge+.276*k.burst,.077*sin(u),-.057*cos(u),.014*sin(u),k)
   }
   case 'spring':{
     const k=deviceMotion(style,17*(v-.34))
     return out(.33+.37*k.lift,.405+.138*k.coil-.27*k.lift,-drift,drift,.065*k.lift-.062*k.coil,k)
   }
   case 'magnet':{
     const k=deviceMotion(style,14*(v-.44))
     return out(.42,.47-.2*k.gather,drift+.108*k.gather,-.056*sin(u),.039*k.gather,k)
   }
   case 'finish':{
     const brake=peak(v,.05,.298,.49),cheer=peak(v,.27,.53,.935)
     return out(.27,.417-.264*brake-.363*cheer,drift,.12*sin(u),.041*cheer-.026*brake,{brake,cheer})
   }
   default:return glideLoop(time)
 }
}
export function flightPose(o){
 const {time=0,still=false,drift=0,climb=0,dip=0,sweep=0,dart=0,inside=0,fold=0,
   charge=0,burst=0,coil=0,lift=0,gather=0,glance=0,depart=0,brake=0,cheer=0}=o
 const f=limit(o.flight||0),drive=limit(o.drive??.43)
 const lean=o.lean||0,bank=o.bank||0,turn=o.turn||0
 const u=tau*time/period
 const breath=still?0:sin(o.flightLoop?u:tau*time/4)
 const flap=(shift=0)=>still?0:sin(u-shift)
 const trail=f*limit(.74*dart+.84*burst+.25*dip+.21*drift)
 const float=f*drift,rise=f*limit(climb+.84*lift),skim=f*sweep
 const tight=f*limit(fold+coil+.69*charge+.34*depart),curl=f*inside*limit(bank*2.65,-1,1)
 const tilt=f*glance,pull=f*gather,launch=depart,settle=brake
 const air=f*limit(.61+.39*drive+.1*trail-.18*rise-.15*tight-.18*pull,0,1.11)
 const reach=limit(f*(.41+.59*drive-.18*drift-.29*charge-.26*coil-.39*gather+.46*burst+.22*lift+.12*climb-.12*fold-.18*dip)+.42*cheer)
 const idle=(1-f)*breath,bend=f*abs(bank)
 const pose={}
 const add=(name,x,y=0,z=0,t=null)=>{pose[name]={x,y,z,t}}
 add('Body',lean+.02*f*flap(.09)+.087*tight+.067*trail-.062*skim-.054*rise-.102*settle+.067*launch-.076*cheer,
     -.088*bank-.14*curl+.237*tilt+.177*cheer,bank-.115*curl-.152*tilt+.094*skim-.077*cheer)
 add('Head',-lean*.83+.023*idle-.03*f+.024*f*flap(.42)-.132*rise-.064*trail-.045*tight+.086*settle+.072*pull-.039*cheer,
     turn+.031*idle+.188*tilt-.045*curl-.22*cheer,-bank*.59+.08*tilt-.118*cheer+.055*float*flap(.61))
 add('Wand',reachTarget.x*reach-.052*idle,reachTarget.y*reach,
     reachTarget.z*reach+.024*idle,reachTarget.offset.map(n=>n*.00192*reach))
 // Alternate the leading thigh in a turn. The outside leg cuts a long arc
 // while the inside knee folds. Keep the two knees separated under the hem.
 const a=limit(curl),b=limit(-curl)
 add('04a_leg_L',-.103*f+.043*idle+.062*f*flap(.66)-.24*rise+.236*trail-.271*tight-.117*a+.09*b+.123*skim-.103*settle,
     -.041*f-.058*float,-.047*f-.046*bank-.155*float-.187*b-.1*skim-.055*tight)
 add('Knee L',limit(.042*idle+f*(.771+.22*drive+.09*flap(.95))+.095*bend-.37*float-.685*trail+.347*rise+.352*tight+.34*launch+.29*a-.53*b-.47*skim+.268*dip+.117*settle+.324*cheer,-.06,1.48),
     .033*f,-.045*f-.064*float-.106*b)
 add('04b_leg_R',-.043*idle+f*(-.185+.086*drive-.046*flap(.66))+.143*rise+.206*trail-.19*tight-.12*b+.081*a-.124*skim-.047*dip-.125*settle-.092*cheer,
     .034*f+.074*float,.066*f-.089*bank+.117*float+.137*a+.088*skim+.065*tight+.044*cheer)
 add('Knee R',limit(-.039*idle+f*(.184+.097*drive-.055*flap(1.21))+.237*float-.123*trail+.954*tight+.64*launch+.747*b+.725*skim+.32*pull+.14*settle+.104*cheer,-.05,1.39),0,.017*f+.068*float+.076*a)
 add('01_back_veil',.045*idle+.505*air+.422*lean+.07*f*flap(.98)+.135*trail+.107*rise+.086*cheer,
     -turn*.76-.18*bank-.211*tilt,.033*idle-.307*bank+.045*f*flap(1.22)-.101*curl+.068*float)
 add('02_back_hair',.031*idle+.393*air+.41*lean+.044*f*flap(.71)+.092*trail+.112*rise+.092*cheer,
     -turn*.7-.126*bank-.139*tilt,.024*idle-.155*bank+.041*f*flap(1.04)-.071*curl)
 add('04c_skirt',.082*air+.017*idle+.021*f*flap(.32)-.193*tight-.095*rise+.072*trail-.071*settle,-.08*bank,.014*idle-.106*bank)
 for(const s of [-1,1]){
   // Spread the two rear folds as the knees tuck. In a turn only
   // the inside boot needs extra room past the trailing edge.
   const flare=.105*tight+.09*skim+.119*Math.max(0,s*curl)
   add('Train '+s,.136*air+.047*f*flap(.66+.29*s)+.196*tight+.128*rise+.113*trail,-.158*bank,s*(.084*air+.095*float+flare)-.073*bank)
   add('Petal '+s,.037*air+.018*f*flap(.4+.25*s),-.038*bank,.035*s*air-.084*bank+.116*s*tight+.074*s*float)
   add(s<0?'20_side_lock_L':'21_side_lock_R',.034*idle+.094*air+.044*f*flap(.52+.21*s),
       -.05*bank,s*.054*air-.119*bank)
 }
 add('Back bow',.14*air+.041*f*flap(.58)+.1*trail,-.13*bank,.045*f*flap(.49))
 return {pose,reach}
}
