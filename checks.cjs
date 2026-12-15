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
 for(let i=0;i<n;i++)window.frame(window.t=(window.t||0)+90)
 return JSON.parse(localStorage['formica-1'])
},[id,n])
let s=await act('#dig',55)
console.log(s)
assert.equal(s.rooms['0,-1'],'tunnel')
assert.equal(s.food,21);assert.equal(s.z,-8)
await act('#colony')
s=await act('article button:nth-of-type(2)')
assert.equal(s.rooms['0,-1'],'nursery')
await act('#close')
await p.context().setOffline(true)
await p.reload()
await p.waitForFunction(()=>window.frame!==undefined,null,{polling:100})
s=await act('#none',1)
assert.equal(s.rooms['0,-1'],'nursery')
console.log('offline OK')
await p.evaluate(()=>{window.draw=true;window.frame(20)})
await p.screenshot({path:'/tmp/inside.jpg',quality:90})
await p.evaluate(()=>window.draw=false)
s=await act('#dig',36);assert.equal(s.rooms['0,-2'],'tunnel');await act('#collect',1);s=await act('#collect',28);console.log('surface',s);assert.equal(s.under,false);assert.equal(Object.keys(s.harvest).length,1)
await b.close()
})().catch(e=>{console.log(e);process.exit(1)})
