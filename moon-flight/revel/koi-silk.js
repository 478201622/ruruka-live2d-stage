// A fin is a curved fan of silk. The ribs, pleats, dipped tips and sheer hem
// all sample the same surface; the outermost rays lag behind the root.
import {blend,mix} from '../sim.js'
import {times} from '../ornaments.js'
import {sides,ease} from './koi-frame.js'
import {brass,lemon,cream,bezier,gem,cord} from './koi-craft.js'
const {sin,cos,PI}=Math

function fan(s,at,rays,steps,kind){
  const {mid,dye,light,pearl,foil,glaze}=s.coat
  const tail=kind==='tail',wing=kind==='wing'
  const lightLevel=(.886+.153*s.active+.042*sin(s.phase))*s.flare
  const color=times(foil,lightLevel)
  let prev
  for(let j=0;j<=rays;j++){
    const v=j/rays,row=[]
    for(let i=0;i<=steps;i++)row.push(at(i/steps,v,j%2===0?1:-1))
    if(j){
      const stripe=.694+.243*(j%2)+.11*cos(v*7.42)
      const flank=tail?v<.132||v>.812:wing?v<.176||v>.871:v<.203||v>.892
      for(let i=1;i<=steps;i++){
        const u=(i-.5)/steps
        let tint
        if(flank)tint=blend(mid,dye,.329+.671*sin(PI*u*.826))
        else{
          const pale=tail?.374+.274*sin(3.5*v):.689
          const white=ease(u,.1,.506)*(1-ease(u,pale,pale+.341))
          tint=blend(blend(dye,glaze,.441+.371*sin(u*4.319)),pearl,white)
        }
        if(s.mid&&i===steps)tint=blend(light,foil,.427)
        s.quad(prev[i-1],prev[i],row[i],row[i-1],times(tint,stripe*lightLevel))
        if(s.mid&&i===steps){
          const tip=a=>blend(a[i-1],a[i],1+(tail?.033:.041)*i)
          s.film(prev[i],tip(prev),tip(row),row[i],j%2?light:pearl,.523)
        }
      }
      if(!s.mid&&tail)s.line(prev[steps],row[steps],.06,color)
      if(s.mid){
        const i=steps
        s.line(prev[i],row[i],tail?.044:.036,color)
        if(s.full){
          s.line(prev[i-1],row[i-1],.019,s.coat.mid)
          const a=prev[i-2],b=row[i-2]
          const end=blend(prev[i-1],row[i-1],.5)
          s.tri(a,b,end,j%3?color:cream)
        }
      }
    }
    if(s.mid&&(j===rays||j%2===0)){
      const edge=j===rays||j===0
      for(let i=1;i<=steps;i++){
        if(!s.full&&!edge&&i%2)continue
        const start=!s.full&&!edge?i-2:i-1
        const r=(edge?.057:tail?.034:.031)*(1-.439*i/steps)
        s.line(row[start],row[i],r,edge?color:i<=steps*.282?brass:lemon)
      }
      if(s.full&&j>0&&j<rays&&j%4===2){
        gem(s,row[steps-2],tail?.067:.051,color,4)
        if(tail)s.halo(row[steps-2],.412,lemon,.218+.311*s.flash)
      }
    }
    prev=row
  }
}
function caudal(s,e){
  const at=(u,v,rib)=>{
    const wave=s.move*sin(s.phase-3.347-1.31*u+e*.303*v+v*.47)
    const end=-10.105-3.051*v**1.631-.511*sin(PI*v)+.056*sin(PI*v*6)
    const h=(3.462+.146*e)*sin(.468*PI*v)+.084*sin(PI*4*v)
    const d=bezier(-7.94+.848*v,-8.531-.234*v,end+1.831,end,u)
    const z=e*bezier(.636*v,2.302*v,h*(1.352-.172*v),h,u)
    const fold=.108*rib*sin(PI*u*.911)
    const x=fold+(.37+.427*v)*wave*u*u+.11*sin(v*PI)*e
    return s.at(d,x,z+.106*wave*v*u+.116*e*wave*u*v)
  }
  fan(s,at,s.full?22:s.mid?12:5,s.full?15:s.mid?8:4,'tail')
}
function pectoral(s,e){
  const at=(u,v,rib)=>{
    const wave=s.move*sin(s.phase*1.076-.341-1.412*u+e*.266)
    const end=-2.127+3.361*(1-v)**1.493-.061*sin(6*PI*v)
    const d=bezier(2.673-.998*v,2.696-1.698*v,end+1.288,end,u)
    const span=4.451+.715*sin(PI*v*.891)-.247*v-.179*wave
    const x=e*bezier(2.163-.133*v,3.276-.053*v,span+.564,span,u)
    const z=mix(-.614-.649*v,-1.119-1.212*v+.761*wave,u)+.193*sin(PI*u)
      +.079*rib*sin(PI*u*.836)
    return s.at(d,x,z)
  }
  fan(s,at,s.full?16:s.mid?8:4,s.full?10:s.mid?6:3,'wing')
}
function pelvic(s,e){
  const at=(u,v,rib)=>{
    const d=mix(-2.511-.491*v,-4.39-1.495*v,u)
    const x=e*mix(1.237,2.996-.871*v+.084*s.move*cos(s.phase*1.244-u),u)
    const beat=s.move*sin(s.phase-1.084-1.237*u)
    const z=-1.801-(.424+.149*v-.387*beat)*u+.058*rib*u+.151*sin(PI*u)
    return s.at(d,x,z)
  }
  fan(s,at,s.full?10:s.mid?6:3,s.full?8:s.mid?4:2,'small')
}
function dorsal(s){
  const at=(u,v,rib)=>{
    const wave=s.move*sin(s.phase-2.146*v-.951*u+.146)
    const d=mix(2.711-8.215*v,1.131-7.764*v,u)
    const h=2.455-.71*v-1.069*v*v+.358*sin(v*PI)
    const height=4.117-2.769*v**1.328+.409*sin(v*PI*2.231)-.093*sin(PI*11*v)
    const z=mix(h,height,u)
    return s.at(d,.163*u*wave+.068*rib*u,z)
  }
  fan(s,at,s.full?22:s.mid?12:6,s.full?8:s.mid?4:2,'crest')
  // Rounded bamboo leading edge, visible even directly along the fin.
  if(s.mid){
    const root=t=>at(t,0,0)
    const width=t=>.049+.097*(1-t)+.052*sin(PI*t)
    cord(s,root,width,t=>t>.83?s.coat.foil:s.coat.mid,s.full?11:6,s.full?8:5)
    if(s.full){
      const thread=t=>{
        const p=root(t),v=s.frame(2.711-1.58*t).f
        return [p[0]+v[0]*s.scale*width(t),p[1]+v[1]*s.scale*width(t),p[2]+v[2]*s.scale*width(t)]
      }
      cord(s,thread,.031,lemon,11,4)
    }
  }
}
export function fins(s){
  for(const e of sides){
    caudal(s,e)
    pectoral(s,e)
    pelvic(s,e)
  }
  dorsal(s)
}
