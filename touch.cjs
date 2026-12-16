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
const cdp=await p.context().newCDPSession(p)
const touch=(type,...touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
const button=async selector=>{
 const r=await p.locator(selector).boundingBox()
 return {x:r.x+r.width/2,y:r.y+r.height/2,id:1}
}
const advance=n=>p.evaluate(n=>{
 for(let i=0;i<n;i++)window.frame(window.t+=50)
 return document.querySelector('#dig span').textContent
},n)
// Chromium can deliver a touch move on the next compositor frame.
// Wait for the actual pointer event before stepping the simulation clock.
const direction=sign=>p.waitForFunction(sign=>{
 const dx=document.querySelector('#dig').style.getPropertyValue('--dx')
 return Math.sign(parseFloat(dx))===sign
},sign,{polling:25,timeout:5000})
const state=()=>p.evaluate(()=>JSON.parse(localStorage['formica-1']))
const start=await button('#dig')
await p.touchscreen.tap(start.x,start.y)
assert.equal(await advance(1),'Creuser')
await touch('touchStart',start)
await touch('touchMove',{...start,x:start.x+39,y:start.y-22})
await direction(1)
assert.equal(await advance(9),'Diriger')
await show('portraitSteer')
await touch('touchEnd')
assert.equal(await advance(1),'Creuser')
const right=await state()
assert.ok(right.yaw<-.75&&right.angle<-.65&&right.x>s.x)
assert.ok(right.slope>s.slope+15)
assert.ok(right.strokes.length>s.strokes.length)
await p.setViewportSize({width:820,height:415})
await p.waitForTimeout(150)
const from=await button('#dig')
await touch('touchStart',from)
await touch('touchMove',{...from,x:from.x-80,y:from.y+43})
await direction(-1)
assert.equal(await advance(10),'Diriger')
await touch('touchMove',from)
await direction(0)
await advance(5)
await touch('touchEnd')
const left=await state()
assert.ok(left.yaw>right.yaw+.9&&left.yaw<right.yaw+1.12)
assert.ok(left.angle>right.angle&&left.slope<right.slope-18)
assert.equal(await advance(1),'Creuser')
// From level, aim up, release pressure at the centre, then aim down.
const vertical=async sign=>{
 await touch('touchMove',{...from,y:from.y+sign*44})
 await p.waitForFunction(sign=>{
  const y=parseFloat(document.querySelector('#dig').style.getPropertyValue('--dy'))
  return Math.sign(y)===sign
 },sign,{polling:25,timeout:5000})
}
const slope=()=>p.locator('#slope').evaluate(el=>+el.value)
await touch('touchStart',from)
await p.evaluate(()=>document.querySelector('#flat').click())
assert.equal(await slope(),0)
await vertical(-1)
assert.equal(await advance(9),'Diriger')
assert.equal(await slope(),45)
await vertical(0)
await advance(4)
assert.equal(await slope(),45)
await show('uphill')
await touch('touchEnd')
const up=await state()
console.log('Vertical steering',left.y,up.y,up.slope)
assert.ok(up.y>left.y+.45&&up.slope===45)
await touch('touchStart',from)
await vertical(1)
assert.equal(await advance(21),'Diriger')
assert.equal(await slope(),-60)
await vertical(0)
await advance(3)
await touch('touchEnd')
const down=await state()
assert.ok(down.y<up.y-.4&&down.slope===-60)
assert.equal(down.yaw,up.yaw)
assert.equal(await advance(1),'Creuser')
await touch('touchStart',from)
await touch('touchCancel')
assert.equal(await advance(1),'Creuser')
await touch('touchStart',from)
await p.waitForTimeout(405)
await touch('touchEnd')
assert.equal(await advance(1),'Creuser')
console.log('Shovel steering, release, cancellation and tap OK')
await b.close()
})().catch(e=>{console.log(e);process.exit(1)})
