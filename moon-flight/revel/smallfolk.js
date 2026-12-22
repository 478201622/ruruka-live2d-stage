// Pocket-sized festival visitors. Every point, including the face and ears,
// is in the same turning frame so these can also sit beside paths and boats.
import {add,rad,unit,blend} from '../sim.js'
import {times,cross} from '../ornaments.js'
import {space,pearl,rod,milk,gold,Z} from './stagecraft.js'

const {sin,cos,abs,max}=Math
const ink=[.039,.018,.033],rose=[1.57,.43,.46],white=[1.08,.898,.758],fur=[1.21,.539,.174]
export function mascot(g,o,yaw,kind,pose){
  const {s=1,t=0,wave=0,hop=0,look=0,cheer=0,squint=0,low=false}=pose
  const rabbit=kind==='rabbit',fox=kind==='fox',calico=kind==='calico'
  const tint=pose.tint||(rabbit?white:fox?fur:calico?[1.15,.906,.721]:[.145,.111,.169])
  const bib=pose.bib||[1.46,.076,.108]
  const a=space({p:add(o,Z,s*hop),yaw}),A=a.dir(1),B=a.dir(0,1),axes=[A,B,Z]
  const at=(x,y,z)=>a(x*s,y*s,z*s)
  const N=low?7:12,small=low?5:8
  const body=(p,x,y,z,c,n=small,ax=axes)=>pearl(g,p,[x*s,y*s,z*s],c,n,ax)
  const b=.012*sin(3*t)+.036*cheer
  for(const j of [-1,1]){
    body(at(j*.085,-.052,.059),.086,.104,.058,tint)
    const paw=(j>0?wave:cheer)
    body(at(j*(.129+.072*paw),-.088-.046*paw,.177+.137*paw+b),.061,.076,.081,tint,small)
  }
  if(!rabbit){
    let end=at(0,.105,.119)
    for(let i=1;i<=6;i++){
      const f=i/6,p=at(-.29*f+.069*f*sin(2.14*t+f),.115+.084*f,.115+.225*f*f+.065*f*sin(t*2.43))
      const r=s*(fox?.083:.037)
      rod(g,end,p,r,r,i>4?white:tint,6);end=p
    }
  }
  body(at(0,0,.188+b),.154,.146,.188,tint,N)
  body(at(0,-.107,.16+b),.105,.059,.117,rabbit?milk:white)
  body(at(0,0,.299+b),.18,.168,.057,bib,N)
  body(at(0,-.174,.264+b),.038,.036,.039,gold,small)
  const centre=at(.021*look,-.042,.455+b)
  const turn=space({p:centre,yaw:yaw+look*23}),D=turn.dir(1),E=turn.dir(0,1)
  const face=(x,y,z)=>turn(s*x,s*y,s*z),head=[D,E,Z]
  body(centre,.229,.192,.189,tint,N+2,head)
  const blink=squint||Math.pow(max(0,sin(1.73*t)),133)
  for(const j of [-1,1]){
    const sw=j*(.16+.19*cheer)+.099*sin(t*2.32+j)+.076*wave
    if(rabbit){
      const long=unit(add(Z,D,sw)),short=unit(cross(E,long)),ax=[short,E,long]
      const p=face(.092*j+.091*sw,.005,.239)
      body(p,.059,.048,.172,tint,small,ax)
      body(add(p,E,-s*.035),.033,.016,.129,rose,small,ax)
    }else{
      const root=face(.154*j,.044,.121),tip=face((.201+.036*sw)*j,.021,.277+.014*cos(t*2.153+j))
      const v=face(.052*j,-.054,.159),w=face(.216*j,-.029,.062)
      const shade=calico?(j>0?fur:ink):tint
      g.tri(root,tip,w,shade);g.tri(root,tip,v,shade);g.tri(tip,v,w,shade)
      g.tri(face(.183*j,-.013,.228),v,face(.199*j,-.056,.083),rose)
      if(calico)body(face(.117*j,-.02,.117),.102,.132,.065,shade,small,head)
      if(!low)for(let i=0;i<2;i++)g.line(face(.13*j,-.156,-.061-.019*i),face(.25*j,-.209,-.062-.055*i),.0035*s,milk)
    }
    const h=.034*(1-.93*blink),p=face(.083*j,-.176,.006)
    body(p,.023,.015,h,ink,small,head)
    if(!low){
      if(blink<.4)body(face(.083*j-.006,-.19,.017),.007,.005,.008,milk,5,head)
      body(face(.133*j,-.155,-.045),.033,.008,.014,rose,6,head)
    }
    body(face(.034*j,-.175,-.055),.054,.028,.036,white,small,head)
    g.line(face(0,-.211,-.053),face(.019*j,-.206,-.068),.004*s,ink)
    g.line(face(.019*j,-.206,-.068),face(.034*j,-.203,-.057),.004*s,ink)
  }
  body(face(0,-.205,-.039),.022,.012,.016,rabbit?rose:ink,7,head)
}
