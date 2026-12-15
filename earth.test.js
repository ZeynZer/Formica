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
