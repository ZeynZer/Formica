import {point,clamp} from './path.js'
import {Earth} from './earth.js'

export function landscape(x,z,ground){
 const width=2.2+clamp((-z-4.2)/5)*2.1
 const mound=clamp((-z-4.45)*2.4)*clamp((z+10.5)*.35)
 return ground(x,z)+3.04*mound*Math.sqrt(clamp(1-(x/width)**2))
}

// Hidden seams. Each is a sinuous chain of overlapping air pockets.
export function natural(){
 let list=[]
 for(let i=0;i<42;i++){
  let angle=2.39996*i,d=11+4.8*Math.sqrt(i)*1.8
  let x=Math.sin(angle)*d,z=-16-Math.cos(angle)*d,y=-8-((i*7)%29)
  if(i===0){x=0;z=-29;y=-8.4}
  if(i===1){x=0;z=-8.6;y=-13.6;angle=0}
  if(i===2){x=0;z=-.4;y=-11.2;angle=0}
  if(i===3){x=14;z=-16;y=-6.8;angle=1.6}
  const path=[]
  for(let j=-18;j<=18;j++){
   let t=j*.54,bend=1.6*Math.sin(.47*t+i)+.028*t*t
   let p=point(x+t*Math.cos(angle)+bend*Math.sin(angle),y+.56*Math.sin(.65*t+i),z-t*Math.sin(angle)+bend*Math.cos(angle))
   path.push({...p,r:2.08+.43*Math.cos(.58*t)+.18*Math.sin(t*1.6)})
  }
  list.push({i,path})
 }
 return list
}
export function terrain(s,ground){
 const earth=new Earth((x,z)=>landscape(x,z,ground))
 earth.carve(0,-6.4,-16,4.76,2.38)
 for(let j=0;j<=40;j++){
  const z=-3.6-j*.29,t=clamp((-z-4.6)/7.4)
  earth.carve(0,-6.4*t*t*(3-2*t),z,1.86,1.56)
 }
 const hidden=natural()
 const opened=new Set()
 function nearby(x,y,z){
  for(let cave of hidden){
   if(opened.has(cave.i))continue
   let p=cave.path[18]
   if(Math.hypot(x-p.x,y-p.y,z-p.z)>19)continue
   for(let q of cave.path)earth.carve(q.x,q.y,q.z,q.r,q.r*.96)
   opened.add(cave.i)
  }
 }
 nearby(0,-6,-16)
 for(let [x,y,z,r,h] of s.strokes){
  nearby(x,y,z)
  earth.carve(x,y,z,r,h)
 }
 nearby(s.x,s.y,s.z)
 return {earth,hidden,nearby}
}
