import * as T from 'three'
import {scene,inside,group,V,mat,dirt,mesh,grid,shade,ball,rod,glow,batch,PI,abs,sin,cos} from './world.js'
import {directions,center,key,DEPTH,END,LIP,HALL,depth,clamp} from './path.js'
import {ant} from './ant.js'
const stone=new T.IcosahedronGeometry(1,1),egg=new T.SphereGeometry(1,12,8)
const mud=dirt(1.7),roof=dirt(2,0x92745f),floor=dirt(2.2,0xe1cebb)
const rock=mat(0x584339),root=mat(0x69402a),ivory=mat(0xffe6bf),gold=mat(0xffc440,{emissive:0xff9a22}),blue=mat(0x71fff8,{emissive:0x25d2c3}),lime=mat(0x9eca3c)
export const lamp=new T.PointLight(0xffb664,18,9),torch=new T.PointLight(0xffe6c6,9,7)
export const ambient=new T.HemisphereLight(0xffc099,0x855234,.52)
const bounce=new T.PointLight(0x57ffef,7,6)
inside.add(lamp,torch,ambient,bounce)
const rooms=group(inside),passage=group(scene)
rooms.position.set(0,-DEPTH,HALL)
const queen=ant(rooms)
queen.root.scale.setScalar(1.44)
queen.root.position.set(-1.6,.02,-.8)
queen.root.rotation.y=-2.3
export function animateNest(t,x,z,factor){
 queen.root.visible=abs(x)<14&&abs(z-HALL)<14
 queen.animate(t,0,false,0)
 bounce.position.set(Math.round(x/8)*8+2.55,-DEPTH+1.12,HALL+Math.round((z-HALL)/8)*8-2.55)
 bounce.intensity=factor*8;shadeDepth.value=clamp(factor*1.7)
}
// The surface mouth joins the vaulted hall, with the same slope used by the legs.
const tunnel=grid(40,56,(u,v)=>{
 let z=LIP+.15+v*(END-LIP-.3),a=u*PI
 return [-cos(a)*(1.77+.08*sin(4*a+v*21)),depth(z)-.15+sin(a)**.72*(2.15+1.2*Math.min(1,4*v)+.08*sin(7*a+v*29)),z]
})
const liner=dirt(2.1)
liner.fog=false;let shadeDepth={value:0}
liner.onBeforeCompile=shader=>{
 shader.uniforms.depthFactor=shadeDepth
 shader.fragmentShader='uniform float depthFactor;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
 outgoingLight*=mix(.004+.2*pow(vMapUv.y/2.1,14.),1.,depthFactor);
 #include <opaque_fragment>
 `)
}
mesh(passage,tunnel,liner)
mesh(passage,grid(16,54,(a,b)=>{
 let z=LIP+.18+b*(END-LIP-.32)
 return [4*a-2,depth(z)+.012,z]
}),dirt(1.7))
for(let i=0;i<8;i++){
 let z=LIP-.75-i*.88,x=(i%2?1:-1)*1.46,y=depth(z)+.38
 ball(passage,i%2?blue:gold,x,y,z,.105,.17,.1,egg)
 glow(passage,x,y,z,1.35,i%2?0x24efa8:0xffa43a,.62)
}
const cache=new Map()
function dispose(p){
 p.traverse(o=>{if(o.isMesh)o.geometry.dispose();if(o.isSprite)o.material.dispose()})
 p.removeFromParent()
}
function build(x,z,type,doors){
 let seed=1+Math.abs((x*71237+z*4177)%200003)
 const r=(a,b)=>a+(b-a)*((seed=seed*16807%2147483647)/2147483647)
 let room=group(rooms),p=group(room)
 room.position.set(x*8,0,z*8)
 mesh(p,grid(22,22,(a,b)=>[8*a-4,-.01+.045*sin(a*22)*sin(b*31)*sin(a*PI)*sin(b*PI),8*b-4]),floor)
 mesh(p,grid(22,22,(a,b)=>[8*a-4,r(3.88,4.14)-.48*((2*a-1)**4+(2*b-1)**4),8*b-4]),roof)
 directions.forEach(([dx,dz],i)=>{
 function point(h,y,d){return V(dx*d-dz*h,y,dz*d+dx*h)}
 // Stone shoulders and ceiling stay in place as the clay face is removed.
 mesh(p,grid(50,9,(u,v)=>{
  let a=u*PI,k=1-v
  let w=-cos(a)*1.85*k+v*(u*8.48-4.24)
  let y=sin(a)**.68*3.13*k+v*4.44-.12
  let d=4-.18*sin(PI*v)-r(0,.1)
  return point(w,y,d).toArray()
 }),mud)
 for(let side of [-1,1]){
 mesh(p,grid(13,15,(u,v)=>{
  let a=u*PI*.5
  return point(side*((1-v)*1.85*cos(a)+v*4.24),sin(a)**.68*3.13-.12,4-.28*sin(v*PI)-r(0,.16)).toArray()
 }),mud)
 }
 if(!doors[i]){
 mesh(p,grid(20,18,(u,v)=>point(4.4*u-2.2,3.8*v-.22,4-r(0,.105)-.06*sin(u*20+v*6)).toArray()),mud)
 }
 for(let j=0;j<25;j++){
 let a=point((j%2?1:-1)*r(1.94,3.98),r(-.08,.22),r(3.22,3.9)),s=r(.06,.48)
 ball(p,rock,...a.toArray(),s,s*r(.55,1.3),s,stone)
 }
 for(let j=0;j<10;j++){
 let a=point((j%2?1:-1)*r(1.63,3.82),4.15,r(2.7,3.75))
 let l=r(.16,.66)
 for(let k=0;k<6;k++){
 let b=a.clone().add(V(r(-.19,.19),-l*r(.4,1),r(-.21,.21)));rod(p,root,a,b,.09-k*.014);a=b
 }}
 let m=i%2?gold:blue
 for(let j=0;j<8;j++){
 let a=point(r(2.26,3.26),0,r(2.33,3.03)),s=r(.14,.66)
 rod(p,ivory,a,a.clone().add(V(0,s,0)),s*.12)
 ball(p,m,a.x,s,a.z,s*.4,s*.27,s*.4,egg)
 }
 let q=point(2.7,.58,2.6)
 glow(room,q.x,q.y,q.z,3.4,m===gold?0xff970b:0x16ffe9,.55)
 shade(p,q.x,.055,q.z,2.6)
 })
 for(let j=0;j<82;j++){
 let a=r(-4,4),b=r(-4,4);shade(p,a,.042,b,.52,.33)
 ball(p,rock,a,0,b,r(.04,.17),r(.04,.1),r(.04,.15),stone)
 }
 if(type==='hall'){
 glow(room,0,2.88,3.4,1.3,0xffd691,.12)
 shade(p,-1.7,.06,-1,3)
 for(let i=0;i<16;i++)ball(p,ivory,r(-2.85,-1.74),.16,r(-2.55,-1.16),.14,.135,.21,egg)
 }else if(type!=='tunnel'){
 shade(p,-1.7,.06,-1.55,3.6)
 for(let j=0;j<28;j++){
 let a=r(-2.6,-.9),b=r(-2.4,-.84),h=r(.1,.45)
 if(type==='nursery')ball(p,ivory,a,h,b,.166,.14,.29,egg).rotation.y=r(-1,1)
 if(type==='farm'){
 rod(p,root,V(a,0,b),V(a,h*2,b),.046)
 ball(p,lime,a,h*2,b,.29,.07,.17,egg).rotation.y=r(-2,2)
 }
 if(type==='well')ball(p,gold,a,h,b,.14,h,.14,stone)
 }
 }
 batch(p)
 return room
}
export function rebuild(state){
 let centerX=Math.round(state.x/8),centerZ=Math.round((state.z-HALL)/8)
 let keep=new Set()
 for(let x=centerX-2;x<=centerX+2;x++)for(let z=centerZ-2;z<=centerZ+2;z++){
 let id=[x,z].join(','),type=state.rooms[id]||(state.cut?.id===id?'tunnel':null)
 if(!type)continue
 let doors=directions.map(([a,b])=>{
 let n=[x+a,z+b].join(',')
 return (id==='0,0'&&n==='0,1')||!!state.rooms[n]||state.cut?.id===n
 })
 let hash=id+type+doors.join('')
 keep.add(hash)
 if(!cache.has(hash))cache.set(hash,build(x,z,type,doors))
 }
 for(let [hash,obj] of cache)if(!keep.has(hash)){dispose(obj);cache.delete(hash)}
 face.visible=!!state.cut
 if(state.cut)excavate(state.cut)
}
// A bowed, uneven face recedes in the direction of the working ant.
// Near completion the last clods drop below the floor.
const face=mesh(inside,grid(44,30,()=>[0,0,0]),dirt(1.65))
face.frustumCulled=false
export function excavate(c){
 face.position.set(c.x,-DEPTH,c.z)
 face.rotation.y=Math.atan2(-c.dx,-c.dz)
 const p=face.geometry.attributes.position,f=c.progress
 for(let j=0;j<=30;j++)for(let i=0;i<=44;i++){
 let u=i/22-1,v=j/30,x=u*4.22,y=v*4.65-.24
 let wave=.1*sin(i*1.41+j*1.1+f*29)+.075*cos(j*2.7-i+f*37)+.15*sin(6*u+v*17)
 let inset=1.12*clamp(f*6)*clamp((1-f)*10)*Math.exp(-x*x*.35-(y-.45)**2*.36)
 p.setXYZ(i+j*45,x,y-5.1*clamp((f-.84)/.16),-5*f+wave-inset+.12)
 }
 p.needsUpdate=true;face.geometry.computeVertexNormals()
}
