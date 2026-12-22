// Faceted silk and wire embroidery, with the lighting baked into each panel.
import {blend,PI} from '../sim.js'
import {times} from '../ornaments.js'
import {tau} from './stagecraft.js'

const {cos,sin}=Math
export const gold=[2.35,1.177,.203],edge=[.671,.235,.054],sun=[3.07,2.14,.734]
export const milk=[1.986,1.85,1.613],ink=[.043,.018,.037],rose=[2.081,.115,.314]
export const ice=[.363,2.03,2.82],jade=[.043,.73,.957],ocean=[.026,.219,.509]

// 'at' bakes in scale and yaw, so every seam touches the lantern even while
// it folds to slip below a gate. The meridians are lashed with gold thread.
export function silk(g,at,[x,y,z],[rx,ry,rz],color,n,m,seam){
  let last
  for(let j=0;j<=m;j++){
    const b=(j/m-.5)*PI,c=cos(b),h=sin(b),row=[]
    for(let i=0;i<n;i++){
      const a=i*tau/n
      row.push(at(x+rx*c*cos(a),y+ry*c*sin(a),z+rz*h))
    }
    if(j>0){
      const base=blend(color,[.29,.279,.587],.165*(1-h))
      for(let i=0;i<n;i++){
        const next=(i+1)%n
        const k=.857+h*.124+c*(.092*sin(tau*(i+.5)/n)+.06*cos(i*PI))
        const hue=times(base,k)
        if(j===1)g.tri(last[i],row[i],row[next],hue)
        else if(j===m)g.tri(last[i],last[next],row[i],hue)
        else g.quad(last[i],row[i],row[next],last[next],hue)
        if(seam&&i%2===0)g.line(last[i],row[i],seam,color===ice?jade:gold)
      }
    }
    last=row
  }
}

export function jewel(g,at,[x,y,z],r,c){
  const a=at(x-r,y,z),b=at(x,y+r,z),d=at(x+r,y,z),e=at(x,y-r,z)
  const top=at(x,y,z+r*1.37),low=at(x,y,z-r*1.37)
  g.tri(top,a,b,c);g.tri(top,b,d,times(c,.82));g.tri(top,d,e,c);g.tri(top,e,a,times(c,.82))
  g.tri(low,a,b,times(c,.73));g.tri(low,b,d,times(c,.61));g.tri(low,d,e,times(c,.73));g.tri(low,e,a,times(c,.61))
}

export function stitch(g,points,width,color){
  for(let i=1;i<points.length;i++)g.line(points[i-1],points[i],width,color)
}

export function embroidery(g,plane,x,z,w,h,color,n){
  let last
  const o=plane(x,z)
  for(let i=0;i<=n;i++){
    const p=plane(x+w*cos(i*tau/n),z+h*sin(i*tau/n))
    if(last)g.tri(o,last,p,color)
    last=p
  }
}

// A four-point cut-paper star in a local vertical plane.
export function seal(g,plane,x,z,r,color){
  const p=plane(x,z)
  let last
  for(let i=0;i<=8;i++){
    const a=i*tau/8,d=r*(i%2?.34:1)
    const q=plane(x+d*cos(a)*.8,z+d*sin(a))
    if(i)g.tri(p,last,q,color)
    last=q
  }
}
