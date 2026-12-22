// A run of seven lamps reads a footfall, key press or fingertip through
// one voice. It never modifies the navigation mesh or the walking speed.
import {clamp,flat,smooth,blend,add} from '../sim.js'
import {space,onLake,star,tau,milk,gold,sea,lilac,ice,sakura,Z} from './stagecraft.js'

const {cos,sin,abs,round,min,max,PI}=Math
const pitch=.726
const center=i=>(i-3)*pitch
const tunes=[
  [0,1,2,3,4,5,6,5,4,2,3,1,0],
  [2,4,6,5,3,4,1,2,5,4,2,1,0],
  [6,4,2,5,3,1,4,2,0,1,2,3,6]
]
const styles=[
  [lilac,ice,sea,[.45,2.15,.77],gold,sakura,lilac],
  [ice,sea,[.23,1.93,1.15],milk,sea,ice,lilac],
  [sakura,[3.1,.37,.07],gold,milk,[2.89,1.06,.38],sakura,lilac]
]
export const songFor=s=>tunes[s.variation-1].map((key,i)=>[i*.346+.092*(i>>2),key])
function keyAt([x,y,h=0]){
  return abs(x)<=1.09&&abs(y)<3.5*pitch&&abs(h)<.41?round(y/pitch)+3:-1
}

export class Pavement{
  constructor(places){
    this.venues=places.filter(s=>s.floor)
    this.clear()
  }
  clear(foot){
    this.recent=new Map()
    this.last=this.contact(foot)
    this.song=null
  }
  read(s){return this.recent.get(s)||{notes:[],encore:null}}
  play(s,key,sound){
    if(key<0||key>6||!s?.floor)return
    const state=this.read(s)
    const last=state.notes.at(-1)
    if(last?.key===key&&last.age<.073)return
    state.notes.push({key,age:0})
    if(state.notes.length>15)state.notes.shift()
    this.recent.set(s,state)
    sound?.('floorKey',key,s)
    const run=state.notes.slice(-7)
    if(run.length===7&&run[0].age<8.4&&(run.every((v,i)=>v.key===i)||run.every((v,i)=>v.key===6-i))){
      state.encore={age:0,reverse:key===0}
      sound?.('magic',0,s)
    }
  }
  press(s,key,sound){
    this.song=null
    this.play(s,key,sound)
  }
  begin(s,sound){
    const notes=songFor(s)
    this.recent.delete(s)
    this.song={notes,s,age:0,cursor:1}
    this.play(s,notes[0][1],sound)
  }
  contact(p){
    if(!p)return null
    for(const s of this.venues){
      if(flat(p,s.p)>3.1)continue
      const key=keyAt(space(s).local(p))
      if(key>=0)return {s,key}
    }
    return null
  }
  step(p,sound){
    const hit=this.contact(p)
    if(hit&&(this.last?.key!==hit.key||this.last?.s!==hit.s))this.press(hit.s,hit.key,sound)
    this.last=hit
  }
  hit(v,p,u,t,height=.94){
    for(const s of this.venues){
      if(flat(p,s.p)>7.2||abs(p[2]-s.p[2])>height)continue
      const here=onLake(v,s,u,t)
      if(!here)continue
      const index=keyAt(here)
      if(index>=0)return {kind:'pad',index,spot:s}
    }
  }
  tick(dt,sound){
    for(const [s,state] of this.recent){
      for(const n of state.notes)n.age+=dt
      while(state.notes[0]?.age>8.4)state.notes.shift()
      if(state.encore&&(state.encore.age+=dt)>3.72)state.encore=null
      if(!state.notes.length&&!state.encore)this.recent.delete(s)
    }
    const song=this.song
    if(!song)return
    song.age+=dt
    while(song.cursor<song.notes.length&&song.notes[song.cursor][0]<=song.age){
      const [t,i]=song.notes[song.cursor++]
      if(song.age-t<.227)this.play(song.s,i,sound)
    }
    if(song.cursor>=song.notes.length){
      this.song=null
      this.read(song.s).encore={age:0,reverse:song.s.variation===3}
    }
  }
}

const lacquer=[.044,.024,.082],brass=[.92,.397,.092]
function lamp(g,at,c,index,color,lit){
  const y=center(index)
  const dot=(x,v,h=.022)=>at(x,y+v,h)
  const edge=[[-1.085,-.19],[-.944,-.306],[.944,-.306],[1.085,-.19],[1.085,.19],[.944,.306],[-.944,.306],[-1.085,.19]]
  const base=dot(0,0,.006),pigment=blend(lacquer,color,.057+.19*lit)
  for(let j=0;j<edge.length;j++){
    const q=dot(...edge[j]),v=dot(...edge[(j+1)%8])
    g.tri(base,q,v,pigment)
    g.line(q,v,.0124,brass)
  }
  if(c.far)return
  for(const sign of [-1,1]){
    g.line(dot(sign*.32,-.035),dot(sign*.901,-.035),.009,brass)
    g.line(dot(sign*.26,.035),dot(sign*.901,.035),.007,brass)
    const x=sign*.91
    g.quad(dot(x-.087,0),dot(x,-.096),dot(x+.087,0),dot(x,.096),color)
  }
}
function emblem(g,at,c,index,color,lit){
  const y=center(index)
  const p=at(0,y,.044),R=at.dir(1),U=at.dir(0,1)
  const eta=c.calm?.64:.455+.22*cos(index*.91-c.time*3.13)
  g.glow(p,.57+.66*lit,color,eta+.687*lit)
  g.line(at(-.95,y-.284,.034),at(.95,y-.284,.034),.012,color,.39+.69*lit)
  if(c.far)return
  const m=.76+.4*lit,a=index*.48+(c.calm?0:c.time*.52)
  star(g,p,.178,color,1.21,a,.31,4,[R,U])
  g.ring(p,at.dir(.224,0),at.dir(0,.224),.012,milk,m,22)
  const step=index+1
  for(let j=0;j<step;j++){
    const x=(j-(step-1)/2)*.173
    g.glow(at(x,y+.211,.066),.105,milk,eta+.72)
  }
  for(const sign of [-1,1]){
    g.glow(at(.91*sign,y,.066),.234,color,.77+lit)
    if(!c.light)star(g,at(.91*sign,y,.066),.074,milk,m,PI*.25,.52,4,[R,U])
  }
  if(lit>.008)g.disk(p,at.dir(1.24,0),at.dir(0,.51),color,.52*lit)
}
function playNote(g,at,c,i,color,age){
  const y=center(i),low=c.light||c.calm
  const k=smooth((1.58-age)/.92)*(c.calm?.47:1)
  const spread=.25+age*.82
  g.ring(at(0,y,.086),at.dir(spread),at.dir(0,spread),.021,color,k*.82,low?14:27)
  for(const sign of [-1,1]){
    const x=sign*.93
    const count=low?3:8
    for(let j=0;j<count;j++){
      const a=tau*j/count+age*2.1,travel=age*(.36+.19*Math.sin(j*2.896))
      const z=.12+age*(1.82+j*.13-age*1.46)*(c.calm?.48:1)
      if(z<.1)continue
      const o=at(x+travel*cos(a),y+travel*sin(a),z)
      const tint=j%3===0?milk:color
      g.glow(o,.197,tint,k)
      if(!low&&j%3===0)star(g,o,.061,tint,k,a,.31,4)
    }
    if(low)continue
    // A tiny pair of joined quavers breaks the surface of each chime.
    const a=x+.098*sin(3*age+i)
    const z=.26+1.21*age
    const head=at(a,y,z)
    g.disk(head,at.dir(.097),[0,0,.065],color,.98*k)
    g.glow(head,.219,color,k)
    g.line(at(a+.065,y,z),at(a+.065,y,z+.28),.013,milk,k)
    g.line(at(a+.065,y,z+.28),at(a+.2,y,z+.21),.023,milk,k)
  }
}
function arch(g,at,c,e,colors){
  const a=e.age
  for(let i=0;i<7;i++){
    const t=a-(e.reverse?6-i:i)*.167,y=center(i)
    if(t<0||t>2.64)continue
    const k=smooth(t*2.73)*smooth((2.62-t)/1.36)*(c.calm?.4:1)
    const d=c.calm||c.light?18:39
    let old
    for(let j=0;j<=d;j++){
      const q=PI*j/d,x=1.28*cos(q),z=.1+2.36*sin(q)
      const p=at(x,y,z)
      if(old)g.line(old,p,.014,colors[i],.72*k)
      if(j%2===0)g.glow(p,.245,colors[i],k*(.72+.36*cos(j+t*4)))
      if(j%5===0&&!c.light)star(g,p,.088,milk,k*.91,t+i,.23,4)
      old=p
    }
  }
}

export function drawPavement(g,s,c){
  const at=space(s),colors=styles[s.variation-1]
  const ages=[9,9,9,9,9,9,9]
  for(const {key,age} of c.notes||[])ages[key]=age
  const lit=ages.map(t=>smooth((1.24-t)/1.07))
  for(let i=0;i<7;i++)lamp(g,at,c,i,colors[i],lit[i])
  g.flush(0)
  for(let i=0;i<7;i++){
    emblem(g,at,c,i,colors[i],lit[i])
    if(!c.far&&lit[i]>.001)playNote(g,at,c,i,colors[i],ages[i])
  }
  if(c.encore&&!c.far)arch(g,at,c,c.encore,colors)
  g.flush(2)
}
