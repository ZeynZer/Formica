const {chromium}=require('playwright')
const assert=require('node:assert')
;(async()=>{
let b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
let p=await b.newPage({viewport:{width:820,height:415},hasTouch:true})
p.on('pageerror',e=>{throw e});p.on('console',m=>{if(m.type()==='error')throw Error(m.text())})
await p.addInitScript(()=>{
 window.requestAnimationFrame=f=>{window.frame=f}
 window.draw=false
 for(let fn of ['drawArrays','drawElements']){
 let old=WebGL2RenderingContext.prototype[fn]
 WebGL2RenderingContext.prototype[fn]=function(...args){if(window.draw)return old.apply(this,args)}
 }
})
await p.goto('http://localhost:3000')
await p.waitForFunction(()=>window.frame!==undefined,null,{polling:100})
await p.evaluate(()=>navigator.serviceWorker.ready.then(()=>true))
let act=(id,n=0)=>p.evaluate(([id,n])=>{
 document.querySelector(id)?.click()
 for(let i=0;i<n;i++){
  window.frame(window.t=(window.t||0)+90)
  window.onblur()
  const state=JSON.parse(localStorage['formica-1'])
  if(window.lastPosition&&Math.hypot(state.x-lastPosition.x,state.z-lastPosition.z)>.57)throw Error('Discontinuous travel')
  window.lastPosition=state
 }
 return JSON.parse(localStorage['formica-1'])
},[id,n])
let s; await p.evaluate(()=>window.frame(window.t=20))
const show=async(name)=>{
 console.log('capturing',name)
 await p.evaluate(()=>{window.draw=true;window.frame(window.t+=16);window.draw=false})
 await p.screenshot({path:'/tmp/'+name+'.jpg',quality:90,timeout:60000})
}
async function snap(name){
 if(process.argv[2]==='render')await show(name)
}
const pause=async()=>act('#dig',1)
const slope=async value=>p.evaluate(v=>{const el=document.querySelector('#slope');el.value=v;el.oninput({target:el})},value)
const rotate=async dx=>p.evaluate(dx=>{
 const canvas=document.querySelector('canvas')
 const evt=(t,x)=>canvas.dispatchEvent(new PointerEvent(t,{pointerId:6,clientX:x,clientY:180}))
 canvas.setPointerCapture=()=>{}
 evt('pointerdown',360);evt('pointermove',360+dx);evt('lostpointercapture',360+dx)
},dx)
const info=s=>console.log([s.x,s.y,s.z].map(v=>v.toFixed(2)),s.strokes.length,s.found)
await snap('newfield')
s=await act('#dig',28);await snap('newhole')
info(s)
assert.ok(s.y< -4&&s.strokes.length>20)
s=await act('#none',43)
await snap('newcave');info(s)
assert.ok(s.found.length&&s.dew===14)
s=await act('#collect',132);info(s);console.log(await p.locator('#toast').textContent());assert.ok(!s.under)
await act('#target',125)
s=await act('#none',2);info(s)
assert.ok(s.z< -15&&s.y< -6)
await snap('queen')
await act('#dig',0);await slope(0)
s=await act('#none',34);info(s)
assert.ok(s.z< -22)
await rotate(-133)
s=await act('#none',30);info(s)
assert.ok(s.x< -4&&s.z< -25)
s=await pause();info(s)
await snap('diagonal')
const n=s.strokes.length
s=await act('#none',15)
assert.equal(s.strokes.length,n)
await act('#build')
s=await act('article > button:nth-of-type(2)')
assert.equal(s.sites[0].type,'nursery')
await act('#close')
await p.context().setOffline(true)
await p.reload()
await p.waitForFunction(()=>window.frame!==undefined,null,{polling:100})
s=await act('#none',2)
assert.equal(s.sites[0].type,'nursery')
assert.equal(s.strokes.length,n)
console.log('offline OK')
await rotate(240)
await act('#dig',0);await slope(-32)
s=await act('#none',22)
assert.ok(s.y< -8)
s=await act('#collect',180);info(s)
assert.ok(!s.under)
await b.close()
})().catch(e=>{console.log(e);process.exit(1)})
