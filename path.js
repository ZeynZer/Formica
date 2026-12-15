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
 if(s.version>=2)return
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
export const point=(x,y,z)=>({x,y,z})
export const queen=point(0,-DEPTH,HALL),home=point(0,0,0)
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z)
export const asPoint=a=>point(...a)
export const round=v=>Math.round(v*100)/100
export const tuple=p=>[round(p.x),round(p.y),round(p.z)]
export function rampPath(){
 let path=[]
 for(let i=0;i<=26;i++){
  let z=-3-i*.5
  path.push(point(0,depth(z),z))
 }
 return path
}
export function upgrade(s){
 migrate(s)
 if(s.version===3)return
 s.y=s.under?-DEPTH:depth(s.z)
 s.strokes=[];s.steps=[];s.sites=[];s.found=[]
 s.dug=0;s.volume=0
 function connect(a,b,r=2){
  let n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)/.45)
  for(let i=0;i<=n;i++)s.strokes.push([round(a.x+(b.x-a.x)*i/n),-DEPTH,round(a.z+(b.z-a.z)*i/n),r])
 }
 for(let [id,type] of Object.entries(s.rooms)){
  let {x,z}=center(id),p=point(x,-DEPTH,z)
  if(type!=='hall'){
   s.sites.push({...p,type})
   s.dug+=8
   s.strokes.push([...tuple(p),4.5])
  }
  for(let [dx,dz] of directions.slice(0,2)){
   let n=key(x+dx*8,z+dz*8)
   if(s.rooms[n])connect(p,center(n))
  }
 }
 if(s.cut){
  let c=s.cut
  connect({...center(c.from),y:-DEPTH},point(c.x+5*c.progress*c.dx,-DEPTH,c.z+5*c.progress*c.dz))
 }
 delete s.cut;delete s.rooms
 s.version=3
}
// Use the explored paths as a navigation graph. Cross-links are verified
// against the terrain so superposed passages stay separate.
export function route(s,earth,goal,hidden=[]){
 const start=point(s.x,s.y,s.z),nodes=[],buckets=new Map()
 function bucket(x,y,z){return (x*2048+y)*2048+z}
 function nearby(p,fn){
  let a=Math.floor(p.x/3),b=Math.floor(p.y/3),c=Math.floor(p.z/3)
  for(let x=a-1;x<=a+1;x++)for(let y=b-1;y<=b+1;y++)for(let z=c-1;z<=c+1;z++){
   const list=buckets.get(bucket(x,y,z))
   if(list)for(let i of list)if(fn(nodes[i],i))return true
  }
  return false
 }
 function add(p,force=false){
  if(!force&&nearby(p,n=>distance(p,n)<.6))return
  let k=bucket(Math.floor(p.x/3),Math.floor(p.y/3),Math.floor(p.z/3))
  if(!buckets.has(k))buckets.set(k,[])
  buckets.get(k).push(nodes.length);nodes.push(p)
 }
 add(start,true);add(goal,true)
 for(let p of rampPath())add(p)
 for(let x=-7;x<=7;x+=1.75)for(let z=-3.5;z<=7;z+=1.75)if(Math.hypot(x,z)<7.8)add(point(x,0,z))
 for(let a of s.strokes)if(a.length===4)add(asPoint(a))
 for(let a of s.steps)add(asPoint(a))
 for(let i of s.found)for(let p of hidden[i]?.path||[])add(p)
 function clear(a,b){
  let d=distance(a,b)
  if(d>2.95)return false
  for(let i=.1;i<d;i+=.23){
   let t=i/d,x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,z=a.z+(b.z-a.z)*t
   if(earth.air(x,y+.51,z)<.085||earth.air(x,y+.85,z)<.08)return false
  }
  return true
 }
 const q=[0],prev=new Int32Array(nodes.length).fill(-1)
 prev[0]=0
 for(let k=0;k<q.length;k++){
  let i=q[k]
  if(i===1){
   let path=[]
   for(let j=1;j!==0;j=prev[j])path.unshift(nodes[j])
   return path
  }
  nearby(nodes[i],(n,j)=>{
   if(prev[j]===-1&&clear(nodes[i],n)){prev[j]=i;q.push(j)}
  })
 }
 return []
}
