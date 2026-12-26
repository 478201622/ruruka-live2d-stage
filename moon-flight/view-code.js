// MF1 uses fixed-point fields in JSON, packed into groups of safe integers.
// Names, asset paths, chat history and photo IDs never appear in the code.
// Keep these value lists in order, even when the menus are rearranged.
import {clear,flat} from './sim.js'
import {probeRoof,roofLedge} from './rooftops.js'
import {landingCell} from './motion/nearby-landing.js'
const fail=()=>{throw Error('机位码不完整或版本不符，请复制整段 MF1- 开头的文字。')}
const field=(name,min,max,unit=1)=>({name,min,max,unit,n:Math.round((max-min)*unit)+1})
const list=(name,...values)=>({name,values,n:values.length})
const flag=name=>list(name,false,true)
const groups=[
 [field('x',-108,108,100),field('y',-103,245,100),field('z',0,62,100)],
 [field('heading',-180,180,10),field('yaw',-180,180,10),field('pitch',-86,86,10),field('roll',-25,25,10)],
 [field('range',.3,18,100),field('fov',18,85,10),field('progress',0,1,100),field('ev',-1.5,1.5,100),field('bloom',0,2,100)],
 [field('raise',-4,4,100),field('shift',-4,4,100),field('along',-7,7,100),field('focusAt',0,99.99,100)],
 [list('roof','','tea','hat','torii','stage','apron','bridge','gate','book','lamp','sakura','ferry','market','roof','tile'),
  list('stance','stand','sit_ground','sit_ledge','crouch','kneel_wish','lean_sky','tiptoe','hover_sit'),
  list('pose','now','stand','wave','point','think','peace','rally','promise','thumb','clap','cheek'),
  list('weather','clear','fox_rain','tears','aurora','lantern_rain'),
  list('season','sakura','goldfish','tanabata','autumn'),list('light','night','dawn','dusk'),
  list('guest','','anna','fawn','pixie','megan_fox','moongirl','lantern_cap','lady_koi','bao_samurai',
       'cool_ramen','cool_udon','cool_sushi','berry_princess','stitch_witch','shroom_fairy','cat_moth',
       'hiakari-inori','kirishima-mio','arch','ds','star_lan','tml'),
  list('side',-1,1),flag('pair'),flag('keepsake'),flag('eyes'),flag('landscape'),flag('facing'),flag('air'),
  list('stop',0,5.6,2.8,1.4),list('format','16:9','3:2','1:1','4:5','9:16'),field('bodyYaw',-180,180,10)]
]
function check(v){
 if(!v||v.air&&(v.roof||!['stand','hover_sit'].includes(v.stance)||v.z<.94)||
    !v.air&&v.stance==='hover_sit'||v.stance==='sit_ledge'&&!v.roof||
    v.keepsake&&!v.pair||v.pair&&!v.guest)fail()
 return v
}
function pack(fields,v){
 // A leading 1 makes the size predictable even at the extreme map corners.
 let value=1
 for(const {name,min,max,unit,n,values} of fields){
   const raw=v[name]
   if(!values&&(!Number.isFinite(raw)||raw<min||raw>max))fail()
   const k=values?values.indexOf(raw):Math.round((raw-min)*unit)
   if(k<0||k>=n)fail()
   value=value*n+k
 }
 if(!Number.isSafeInteger(value))fail()
 return value
}
function unpack(fields,value,v){
 if(!Number.isSafeInteger(value)||value<1)fail()
 for(let i=fields.length-1;i>=0;i--){
   const {name,min,unit,n,values}=fields[i],k=value%n
   v[name]=values?values[k]:(k+Math.round(min*unit))/unit
   value=Math.floor(value/n)
 }
 if(value!==1)fail()
}
function sum(s){
 let n=0
 for(const ch of s)n=(n*31+ch.charCodeAt(0))%65521
 return n
}
export const stampView=code=>'MF1 · '+sum(code).toString(16).toUpperCase().padStart(4,'0')
export function encodeView(data){
 if(!Array.isArray(data?.p)||data.p.length!==3)fail()
 const [x,y,z]=data.p,v=check({...data,x,y,z})
 const row=[1,...groups.map(group=>pack(group,v))]
 row.push(sum(row.join(',')))
 return 'MF1-'+btoa(JSON.stringify(row)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'')
}
export function decodeView(text){
 try{
   if(typeof text!=='string'||!/^MF1-[A-Za-z0-9_-]{86,136}$/.test(text))fail()
   const row=JSON.parse(atob(text.slice(4).replaceAll('-','+').replaceAll('_','/')))
   if(!Array.isArray(row)||row.length!==groups.length+2||row[0]!==1||row.pop()!==sum(row.join(',')))fail()
   const o={}
   groups.forEach((g,i)=>unpack(g,row[i+1],o))
   const {x,y,z,...other}=check(o),out={...other,p:[x,y,z]}
   if(encodeView(out)!==text)fail()
   return out
 }catch{fail()}
}

// A photo shared in another save cannot grant entry to an unopened room.
// Use the current world's nav mask and measured deck, never a remote height.
export function resolveView(city,v,open=true){
 const [x,y,z]=v.p
 const locked=(a,b,h)=>!open&&h<4.1&&a>76.35&&a<86.2&&b>4.05&&b<13.23
 if(locked(x,y,z))return null
 if(v.air)return clear(city,v.p)?{p:v.p.slice(),roof:null}:null
 if(v.roof){
   const r=probeRoof(city,[x,y,z+1.12])
   if(r?.id===v.roof&&Math.abs(r.z-z)<.36&&flat(v.p,r.p)<.28){
     const seat=v.stance==='sit_ledge'&&!r.standOnly&&roofLedge(city,r.p,v.heading)
     return {p:r.p.slice(),roof:r,adjusted:flat(v.p,r.p)>.04||v.stance==='sit_ledge'&&!seat}
   }
 }
 const ground=(a,b)=>{
   if(!Number.isFinite(a)||!Number.isFinite(b)||Math.hypot(x-a,y-b)>2||!landingCell(city,a,b))return null
   const h=city.height(a,b)
   if(locked(a,b,h)||!Number.isFinite(h)||Math.abs(z-h)>.58||!clear(city,[a,b,h+1.06]))return null
   return {p:[a,b,h],roof:null,adjusted:!!v.roof||a!==x||b!==y||Math.abs(h-z)>.05}
 }
 const direct=ground(x,y)
 if(direct)return direct
 const q=city.nearest?.(x,y,2,1,9)
 return q&&ground(q[0],q[1])||null
}
