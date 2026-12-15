import * as T from 'three'
import {inside,group,V,mat,dirt,mesh,grid,shade,ball,rod,glow,batch,r,pick,PI,abs,sin,cos} from './world.js'
export const directions=[[0,-1],[1,0],[0,1],[-1,0]],size=8,cell=n=>Math.floor(n/size+.5),key=(x,z)=>cell(x)+','+cell(z)
const stone=new T.IcosahedronGeometry(1,0),egg=new T.SphereGeometry(1,10,7)
const mud=dirt(1.7),roof=dirt(2,0x775443),ground=dirt(2.2,0xcdbca9)
const rock=mat(0x553826,{flatShading:true}),root=mat(0x6a4628),ivory=mat(0xffe6bf),gold=mat(0xffc440,{emissive:0xff870e}),blue=mat(0x7afff9,{emissive:0x25d2c3}),lime=mat(0x9eca3c)
export const lamp=new T.PointLight(0xffbc76,16,10),torch=new T.PointLight(0xffe1b5,8,7)
inside.add(lamp,torch,new T.HemisphereLight(0xffbc8e,0x975452,.62))
const rooms=group(inside)
export function rebuild(state){
 rooms.traverse(o=>{if(o.isMesh)o.geometry.dispose();if(o.isSprite)o.material.dispose()})
 rooms.clear()
 let [cx,cz]=key(state.x,state.z).split(',').map(Number)
 for(let [coord,type] of Object.entries(state.rooms)){
 let [x,z]=coord.split(',').map(Number)
 if(abs(cx-x)>2||abs(cz-z)>2)continue
 let room=group(rooms),p=group(room)
 room.position.set(x*size,0,z*size)
 mesh(p,grid(16,16,(a,b)=>[8*a-4,-.01+.045*sin(a*22)*sin(b*31)*sin(a*PI)*sin(b*PI),8*b-4]),ground)
 mesh(p,grid(14,14,(a,b)=>[8*a-4,r(3.92,4.35),8*b-4]),roof)
 directions.forEach(([dx,dz],i)=>{
 let wall=!state.rooms[[x+dx,z+dz]],angle=-i*PI/2
 function point(h,y,d){return V(h,y,-d).applyAxisAngle(V(0,1,0),angle)}
 if(wall){
 mesh(p,grid(24,16,(u,v)=>point(8.6*u-4.3,v*5-.4,4-r(0,.27)-.4*Math.pow(abs(2*v-1),4)-.13*sin(u*20+v*6)).toArray()),mud)
 for(let j=0;j<57;j++){
 let a=point(r(-3.9,3.9),r(-.08,.24),r(3.13,3.88)),s=r(.06,.48)
 ball(p,rock,...a.toArray(),s,s*r(.55,1.3),s,stone)
 }
 }
 let c=point(3.8,2,3.8)
 ball(p,rock,c.x,2,c.z,.76,3,.76,stone)
 for(let j=0;j<6;j++){
 let a=point(r(-3.8,3.8),4.4,r(2.4,3.7))
 for(let k=0;k<4;k++){
 let b=a.clone().add(V(r(-.23,.23),r(-.69,-.12),r(-.25,.25)));rod(p,root,a,b,.084-k*.02);a=b
 }}
 let m=(x+z+i)%2?blue:gold
 for(let j=0;j<6;j++){
 let a=point(r(2.18,3.12),0,r(2.25,2.95)),s=r(.18,.71)
 rod(p,ivory,a,a.clone().add(V(0,s,0)),s*.12)
 ball(p,m,a.x,s,a.z,s*.4,s*.27,s*.4,egg)
 }
 let q=point(2.7,.58,2.6)
 glow(room,q.x,q.y,q.z,2.6,m===gold?0xff970b:0x16ffe9,.58)
 })
 for(let j=0;j<92;j++){
 let a=r(-4,4),b=r(-4,4)
 ball(p,rock,a,0,b,r(.04,.17),r(.04,.1),r(.04,.15),stone)
 }
 if(type==='hall'){
 for(let j=0;j<7;j++)ball(p,root,0,j*.21,2.2+j*.24,1.6,.18,.7,stone)
 glow(room,0,2,3.3,4,0xffd691,.87)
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
 }
}
