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
const cdp=await p.context().newCDPSession(p)
const touch=async(type,...touchPoints)=>{
 await cdp.send('Input.dispatchTouchEvent',{type,touchPoints})
 await p.waitForTimeout(70)
}
await p.evaluate(()=>{window.t=1;window.frame(t)})
const step=n=>p.evaluate(n=>{
 for(let i=0;i<n;i++)window.frame(t+=50)
 return {
  left:document.querySelector('#stick').style.transform,
  right:document.querySelector('#dig').classList.contains('steering'),
  ...JSON.parse(localStorage['formica-1'])
 }
},n)
const center=async(selector,id)=>{
 const box=await p.locator(selector).boundingBox()
 return {id,x:box.x+box.width/2,y:box.y+box.height/2}
}
const left=await center('#joy',1),right=await center('#dig',2)
const a={...left,x:left.x-50},d={...right,x:right.x+32}
// Turn the camera right while digging left. A stray finger cannot take over.
await touch('touchStart',right)
await touch('touchMove',d)
await touch('touchStart',d,left)
await touch('touchMove',d,a)
const before=await step(3)
assert.ok(before.right&&before.left.startsWith('translate(-'))
const extra={...left,id:3,x:left.x+22}
await touch('touchStart',d,a,extra)
await touch('touchEnd',extra)
const after=await step(4)
assert.equal(after.left,before.left)
assert.ok(after.right)
await touch('touchEnd',d)
const first=await step(1)
assert.ok(!first.right&&first.left===before.left)
assert.ok(first.x<-.45&&first.yaw<-.65&&first.angle>0&&first.strokes.length)
await touch('touchEnd')
// The game saves on shovel release. Save the extra walking frame too.
await p.evaluate(()=>window.onblur())
const walked=await step(1)
assert.equal(walked.left,'none')
assert.ok(walked.x<first.x-.08)

// Reverse the press and release order and test both directions in portrait.
await p.setViewportSize({width:390,height:844})
await p.waitForTimeout(150)
const joy=await center('#joy',4),dig=await center('#dig',5)
const east={...joy,x:joy.x+55},west={...dig,x:dig.x-50}
await touch('touchStart',joy)
await touch('touchMove',east)
await touch('touchStart',east,dig)
await touch('touchMove',east,west)
const both=await step(7)
assert.ok(both.right&&both.left.startsWith('translate('))
await touch('touchEnd',east)
const onlyRight=await step(1)
assert.ok(onlyRight.right&&onlyRight.left==='none')
await touch('touchEnd')
const second=await step(1)
assert.ok(!second.right&&second.yaw>first.yaw+.75)
assert.ok(second.x>walked.x+.45&&second.strokes.length>first.strokes.length)
console.log('Simultaneous digging and movement, both release orders and contact ownership OK')
await b.close()
})().catch(e=>{console.log(e);process.exit(1)})
