const {chromium}=require('playwright')
const assert=require('node:assert')
;(async()=>{
let b=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader']})
let p=await b.newPage({viewport:{width:820,height:415},hasTouch:true})
p.on('pageerror',console.log);p.on('console',m=>console.log(m.text().slice(0,340)))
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
if(process.argv[2]==='render')await show('field')
s=await act('#dig',29)
if(process.argv[2]==='render')await show('ramp')
s=await act('#none',57)
console.log(s)
if(process.argv[2]==='render')await show('dig')
s=await act('#dig',1)
let c=s.cut
assert.ok(c?.progress>0&&c.progress<1)
await act('#none',20)
s=await act('#dig',43)
console.log(s)
assert.equal(s.rooms['0,-1'],'tunnel')
assert.equal(s.food,21);assert.ok(Math.abs(s.z+24)<.5)
await act('#colony')
s=await act('article > button:nth-of-type(2)')
assert.equal(s.rooms['0,-1'],'nursery')
await act('#close')
await p.context().setOffline(true)
await p.reload()
await p.waitForFunction(()=>window.frame!==undefined,null,{polling:100})
s=await act('#none',1)
assert.equal(s.rooms['0,-1'],'nursery')
console.log('offline OK')
if(process.argv[2]==='render')await show('nest')
s=await act('#dig',66);assert.equal(s.rooms['0,-2'],'tunnel')
s=await act('#collect',137)
console.log('surface',s)
assert.equal(s.under,false)
s=await act('#collect',30)
assert.equal(Object.keys(s.harvest).length,1)
await act('#plan')
await p.evaluate(()=>{let canvas=document.querySelector('article canvas'),r=canvas.getBoundingClientRect();canvas.dispatchEvent(new MouseEvent('click',{clientX:r.x+r.width*.5,clientY:r.y+r.height*130/408}))})
s=await act('#none',125)
assert.ok(s.under&&Math.abs(s.z+32)<.12)
console.log('Route OK')
await b.close()
})().catch(e=>{console.log(e);process.exit(1)})
