// The clearing and all the rooms share one continuous world space.
export const SIZE=8, HALL=-16, LIP=-4.6, END=HALL+4, DEPTH=6.4
export const cell=n=>Math.floor(n/SIZE+.5)
export const key=(x,z)=>cell(x)+','+cell(z-HALL)
export const center=id=>{let [x,z]=id.split(',').map(Number);return {x:x*SIZE,z:HALL+z*SIZE}}
export const directions=[[0,-1],[1,0],[0,1],[-1,0]]
export const clamp=(x,l=0,h=1)=>Math.max(l,Math.min(x,h))
export const ramp=t=>-DEPTH*(t*t*(3-2*t))
export const depth=z=>ramp(clamp((LIP-z)/(LIP-END)))
export const blocked=id=>id==='0,1'
export function migrate(s){
 if(s.version===2)return
 // Keep old colonies, including galleries below the old southern exit.
 if(s.rooms['0,1']){
  let south=Math.max(...Object.keys(s.rooms).map(k=>+k.split(',')[1]))
  let last=Object.keys(s.rooms).find(k=>+k.split(',')[1]===south)
  let dx=+last.split(',')[0],dz=south+1,rooms={'0,0':'hall'}
  for(let [k,v] of Object.entries(s.rooms)){
   let [x,z]=k.split(',').map(Number)
   rooms[[x-dx,z-dz]]=v==='hall'?'tunnel':v
  }
  s.rooms=rooms
  if(s.under){s.x-=dx*SIZE;s.z-=dz*SIZE}
 }
 if(s.under){s.z+=HALL;let p=center(key(s.x,s.z));s.x=p.x+clamp(s.x-p.x,-2.5,2.5);s.z=p.z+clamp(s.z-p.z,-2.5,2.5)}
 else s.z=Math.max(s.z,-4.3)
 s.version=2
}
export function next(s){
 const x=cell(s.x),z=cell(s.z-HALL),i=Math.round(-s.yaw/(Math.PI/2))
 for(let a of [0,1,-1,2]){
 let [dx,dz]=directions[((i+a)%4+4)%4],id=[x+dx,z+dz].join(',')
 if(!s.rooms[id]&&!blocked(id))return {id,dx,dz,from:[x,z].join(','),x:x*SIZE+4*dx,z:HALL+z*SIZE+4*dz}
 }
}
export function route(rooms,start,end){
 let q=[start],seen=new Map([[start,null]])
 for(let k=0;k<q.length;k++){
  let id=q[k]
  if(id===end){
   let result=[]
   for(let p=id;p;p=seen.get(p))result.unshift(center(p))
   return result
  }
  let [x,z]=id.split(',').map(Number)
  for(let [dx,dz] of directions){
   let v=[x+dx,z+dz].join(',')
   if(rooms[v]&&!seen.has(v)){seen.set(v,id);q.push(v)}
  }
 }
 return []
}
// Each room narrows to an arch at its four edges.
export function valid(s,x,z,m=.62){
 let id=key(x,z),room=s.rooms[id]
 if(!s.under&&z>LIP)return Math.hypot(x,z)<7.8
 if(!s.under&&z>END)return Math.abs(x)<1.75-m
 if(s.under&&z>=END&&Math.abs(x)<1.75-m&&z<END+1)return true
 if(!room&&id!==s.cut?.id)return false
 if(id===s.cut?.id){let c=s.cut;if((x-c.x)*c.dx+(z-c.z)*c.dz>c.progress*5-m||Math.abs((x-c.x)*c.dz-(z-c.z)*c.dx)>1.78-m)return false}
 let p=center(id),a=x-p.x,b=z-p.z
 if(Math.max(Math.abs(a),Math.abs(b))<4-m-.12)return true
 if(Math.min(Math.abs(a),Math.abs(b))>1.78-m)return false
 let dx=Math.abs(a)>Math.abs(b)?Math.sign(a):0,dz=dx?0:Math.sign(b)
 if(id==='0,0'&&dz===1)return true
 const neighbor=key(p.x+dx*SIZE,p.z+dz*SIZE)
 if(s.cut&&(id===s.cut.id||neighbor===s.cut.id)){
  let c=s.cut
  return (id===c.from||neighbor===c.from)&&((x-c.x)*c.dx+(z-c.z)*c.dz<c.progress*5-m)
 }
 return !!s.rooms[neighbor]
}
