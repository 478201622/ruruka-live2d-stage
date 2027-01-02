// The title stores counts only. Pick a fish from the live save on arrival,
// never from the URL or from a stale copy in localStorage.
const count=(n,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>0&&n<=max?n:0
export function readProgress(q){
 return {level:count(q?.level,6),guest:count(q?.guest,9),fans:count(q?.fans,2),nights:count(q?.nights),
   seals:count(q?.seals),lamp:count(q?.lamp,8),seen:count(q?.seen,24),clears:count(q?.clears),
   hyakki:count(q?.hyakki),glass:q?.glass===true,echo:count(q?.echo,3),basket:q?.basket===true,rain:q?.rain===true}
}
function windowFish(w){
 const list=w.pond?.angling?.fish||[]
 const home=list.filter(f=>f.where==='tank'||f.where==='cup')
 return {glass:home.findLast(f=>f.echo)||home.at(-1),basket:list.findLast(f=>f.where==='creel')}
}
export function nightProgress(w){
 const h=w.teahouse,a=w.alley,{glass,basket}=windowFish(w)
 return readProgress({level:h?.level,guest:h?.shift?h.shift.served.length+1:0,fans:h?.fans,nights:h?.nights,
   seals:w.rhythm?.stamps,lamp:a?.lamp,seen:a?.seen?.length,clears:a?.clears,hyakki:w.pond?.tackle?.hyakki,
   glass:!!glass,echo:glass?.echo,basket:!!basket,rain:w.purse?.weather?.seen?.includes('fox_rain')})
}
export function nightNote(q,sky){
 const {guest,fans,nights,hyakki,glass,echo,basket,level,seals,lamp,clears,rain}=readProgress(q)
 const tip=(door,text,action=door)=>({door,text,action})
 if(guest)return tip('service','茶还热着，回风月间接待第 '+guest+' 位客人')
 if(fans)return tip('service','散场后有 '+fans+' 位观众预约了下次茶席')
 if(hyakki)return tip('starfish','还有 '+hyakki+' 份百鬼饵，去锦灯市望楼云钓','special:market')
 if(!rain&&sky==='fox_rain'&&(glass||level||seals||lamp||basket||nights))
   return tip('service','趁雨开席，把雨露焙茶拿铁留在菜单里')
 if(nights&&!clears)return tip('alley',lamp>1?'从第 '+lamp+' 盏灯继续，点亮八盏就有百鬼饵':'茶席散了，去八番街点亮八盏灯，领百鬼饵')
 if(!seals&&glass)return echo?
   tip('rhythm','窗边还记得那 '+echo+' 下，去舞殿和 Star Lan 接拍','rhythm/star_duet/'+echo):
   tip('angling','轻敲窗边的玻璃，和 Star Lan 接拍','watch')
 if(!seals&&basket)return tip('angling','鱼篓里有新朋友，带到窗边听听回声','window')
 if(seals&&!nights)return tip('service','演出结束了，去风月间备三道茶点')
 if(level>=6)return tip('service','观星茶台还空着一席，邀旅伴一起喝茶吧','service/rooftop')
 if(clears&&glass)return tip('angling','换一段节奏敲敲缸沿，去舞殿听回声','watch')
 if(clears)return tip('starfish','去屋顶垂钓，看看今夜的星海','roof:tea')
 return tip('angling','先在霞樱汀的花瓣下钓一尾鱼，带回窗边','start')
}
export function noteAction(w,note){
 if(note.action==='watch'||note.action==='window'){
   const {glass,basket}=windowFish(w)
   const fish=note.action==='watch'?glass:basket
   return fish?note.action+':'+fish.id:'start'
 }
 return note.action
}
