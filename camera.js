import {clamp} from './path.js'

export const zoomMin=.62,zoomMax=2.65
const ease=(a,b,t)=>a+(b-a)*t
export function tracker(){
 let radius,pitch,yaw,lift,near=.045,framing=.08
 return function follow(cam,s,earth,dt,vertical,digging,tilt,auto){
  const portrait=cam.aspect<.86
  const depth=clamp((-s.y-.1)/3.7)
  const desired=clamp(ease(portrait?5.85:4.85,portrait?4.8:4.05,depth)*s.zoom,2.4,14)
  // Use the excavation angle directly. Velocity changes with walking speed
  // and would deflect the camera when using both sticks together.
  const overhead=portrait?.39:.43
  const target=digging
   ?clamp(overhead*(1-Math.abs(s.slope)/90)-s.slope*Math.PI/180,-1.44,1.49)
   :clamp(overhead+tilt-clamp(vertical*.16,-.45,.68),-.62,1.42)
  const heading=s.yaw
  if(radius===undefined){radius=desired;pitch=target;yaw=heading;lift=s.y}
  const blend=k=>1-Math.exp(-dt*k)
  radius=ease(radius,desired,blend(8))
  pitch+=clamp((target-pitch)*blend(9),-dt*2.7,dt*2.7)
  yaw+=Math.atan2(Math.sin(heading-yaw),Math.cos(heading-yaw))*blend(auto?8:24)
  lift=s.y+clamp((lift-s.y)*(1-blend(18)),-.12,.12)
  framing=ease(framing,digging?.015:.075,blend(7))
  const y=lift+.41,x=Math.sin(yaw)*Math.cos(pitch),z=Math.cos(yaw)*Math.cos(pitch),dy=Math.sin(pitch)
  cam.position.set(s.x+radius*x,y+radius*dy,s.z+radius*z)
  cam.rotation.set(-pitch+framing,yaw,0,'YXZ')
  // Trace outwards from the ant. Clip intervening geometry at the last
  // clear point instead of moving the camera through the player.
  let clip=.045
  for(let d=.12;d<radius;d+=.105){
   let clearance=earth.air(s.x+d*x,y+d*dy,s.z+d*z)
   if(clearance<.16){clip=clamp(radius-d+.17,.045,radius-1.08);break}
  }
  near=Math.max(clip,ease(near,clip,blend(12)))
  near=Math.min(near,radius-1.08)
  if(near<.046)near=.045
  cam.near=near
  cam.updateProjectionMatrix();cam.updateMatrixWorld()
  return radius
 }
}
