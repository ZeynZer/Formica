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
await p.setViewportSize({width:390,height:844})
await p.waitForTimeout(140)
await act('#nothing',1)
await show('portrait')
await p.touchscreen.tap(191,613)
await p.waitForTimeout(310)
s=await act('#nothing',1);console.log('tap',s.strokes)
assert.equal(s.strokes.length,1)
await p.touchscreen.tap(293,646)
await p.waitForTimeout(320)
await show('tap')
await p.touchscreen.tap(332,767);s=await act('#nothing',22);assert.ok(s.y< -2)
await show('portraitDig')
console.log('dig',s.y)
await b.close()
})().catch(e=>{console.log(e);process.exit(1)})
