// A stick owns one contact until that contact ends, even outside the button.
// Touch identifiers remain stable when another thumb lands or is lifted.
export function bindStick(element,start,move,finish){
 let owner=null
 const nativeTouch='ontouchstart' in window
 function begin(id,point,time){
  if(owner!==null||start(point,time)===false)return false
  owner=id
  return true
 }
 function end(id,time,cancelled){
  if(id!==owner)return
  owner=null
  finish(time,cancelled)
 }
 if(nativeTouch){
  function touch(e){
   if(e.cancelable)e.preventDefault()
   for(const point of e.changedTouches){
    const id='touch-'+point.identifier
    if(e.type==='touchstart'){
     if(element.contains(point.target))begin(id,point,e.timeStamp)
    }else if(id===owner){
     if(e.type==='touchmove')move(point)
     else end(id,e.timeStamp,e.type==='touchcancel')
    }
   }
  }
  for(const name of ['touchstart','touchmove','touchend','touchcancel']){
   element.addEventListener(name,touch,{passive:false})
  }
 }
 // Mouse, stylus and devices with Pointer Events only.
 element.onpointerdown=e=>{
  if(e.button!==0||(nativeTouch&&e.pointerType==='touch'))return
  if(begin(e.pointerId,e,e.timeStamp))element.setPointerCapture(e.pointerId)
 }
 element.onpointermove=e=>{if(owner===e.pointerId)move(e)}
 element.onpointerup=e=>end(e.pointerId,e.timeStamp,false)
 element.onpointercancel=element.onlostpointercapture=e=>end(e.pointerId,e.timeStamp,true)
 element.oncontextmenu=e=>e.preventDefault()
 return ()=>{owner=null}
}
