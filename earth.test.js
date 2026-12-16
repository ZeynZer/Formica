import assert from 'node:assert/strict'
import {Earth,net} from './earth.js'
import {upgrade,route,queen,home} from './path.js'
import {terrain} from './caves.js'

const flat=()=>0
const earth=new Earth(flat)
for(let i=0;i<80;i++)earth.carve(i*.17,-7-i*.06,Math.sin(i*.08)*3)
for(let i=0;i<80;i++)assert.ok(earth.air(i*.17,-6-i*.06,Math.sin(i*.08)*3)>.4)
assert.ok(earth.air(0,-3,0)<0)
assert.ok(earth.air(0,-8,0)<0)
for(let m of earth.dirty){
 const {idx,norm,pos}=net(m)
 assert.equal(norm.length,pos.length)
 assert.ok(pos.every(Number.isFinite))
 assert.ok(idx.every(i=>i>=0&&i*3<pos.length))
 for(let i=0;i<idx.length;i+=3){
  let a=idx[i]*3,b=idx[i+1]*3
  assert.ok(Math.hypot(pos[a]-pos[b],pos[a+1]-pos[b+1],pos[a+2]-pos[b+2])<1.1)
 }
}
for(let legacy of [1,2]){
 let s={rooms:{'0,0':'hall','0,1':'nursery','1,1':'well','1,0':'farm'},under:true,version:legacy,x:8,z:legacy===2?-16:0}
 upgrade(s)
 assert.equal(s.sites.filter(o=>o.type!=='tunnel').length,3)
 let {earth}=terrain(s,flat)
 assert.ok(route(s,earth,queen).length)
 assert.ok(route(s,earth,home).length)
}
console.log('Continuous slopes, chunk edges and previous saves OK')

import {prepare,dispatch,tickCrew,crewStatus,shift} from './workers.js'
import {tracker,zoomMax} from './camera.js'
import {PerspectiveCamera,Vector3} from 'three'
{
 const s={...home,pop:15,tool:0,rooms:{'0,0':'hall'}}
 upgrade(s)
 prepare(s)
 assert.equal(s.crew,1)
 s.crew=4;prepare(s)
 assert.equal(s.crew,3)
 const {earth,nearby}=terrain(s,flat)
 const carve=(...a)=>{nearby(...a);return earth.carve(...a)}
 for(let i=0;i<1100;i++)tickCrew(s,.05,carve)
 assert.equal(crewStatus(s).done,3)
 assert.ok(s.workerLength>0)
 const copy=JSON.parse(JSON.stringify(s))
 prepare(copy)
 const loaded=terrain(copy,flat)
 for(const w of copy.workers){
  assert.ok(w.marks.length>0)
  assert.ok(w.marks.every(i=>copy.strokes[i][3]===1.66))
  assert.ok(route(copy,loaded.earth,w).length)
 }
 dispatch(s)
 assert.ok(s.workers.every(w=>w.remaining===shift))
 s.crew=0;prepare(s)
 for(let i=0;i<100;i++)tickCrew(s,.05,carve)
 assert.ok(s.workers.every(w=>w.remaining===shift))
}
{
 const follow=tracker(),cam=new PerspectiveCamera(54,2,.045,100)
 const s={...queen,yaw:0,zoom:zoomMax}
 let clearance=12
 const air=(x,y,z)=>clearance-(z-s.z)
 const frame=()=>follow(cam,s,{air},1/60,0,false,0,false)
 const radius=frame(),pos=cam.position.clone()
 assert.ok(radius>10)
 clearance=.52;frame()
 assert.ok(cam.near>8&&cam.near<radius-.9)
 assert.ok(pos.distanceTo(cam.position)<.001)
 const ant=new Vector3(s.x,s.y+.3,s.z).project(cam)
 assert.ok(Math.abs(ant.y)<.3&&Math.abs(ant.z)<1)
 clearance=12
 for(let i=0;i<80;i++)frame()
 assert.equal(cam.near,.045)
}
{
 const cam=new PerspectiveCamera(54,2,.045,100)
 const s={...queen,yaw:0,zoom:1,slope:45}
 const follow=tracker()
 const aim=vertical=>follow(cam,s,{air:()=>4},1/60,vertical,true,0,false)
 for(let i=0;i<60;i++)aim(0)
 const upward=cam.rotation.x
 assert.ok(upward>0)
 for(let i=0;i<60;i++)aim(3)
 assert.ok(Math.abs(cam.rotation.x-upward)<.001)
 s.slope=-60
 for(let i=0;i<100;i++)aim(-2)
 assert.ok(cam.rotation.x<0)
}
console.log('Workers, saved galleries, wall clearance, aim and zoom OK')
