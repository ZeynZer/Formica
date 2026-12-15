import * as T from 'three'
import {cam,mesh,scene,viewRange} from './world.js'

// Close the exposed edges of a virtual cut with a textured soil section.
// It exists only for this view and never changes the signed terrain field.
const W=64,H=48
const data=new Uint8Array(W*H),mask=new T.DataTexture(data,W,H,T.RedFormat)
mask.minFilter=mask.magFilter=T.LinearFilter
const soil=new T.TextureLoader().load('earth.jpg')
soil.colorSpace=T.SRGBColorSpace
soil.wrapS=soil.wrapT=T.RepeatWrapping
const material=new T.ShaderMaterial({
 uniforms:{center:{value:new T.Vector3()},mask:{value:mask},soil:{value:soil}},
 vertexShader:`
 varying vec2 coord;
 varying vec3 pos;
 void main(){
  coord=uv;
  pos=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
 }`,
 fragmentShader:`
 varying vec2 coord;
 varying vec3 pos;
 uniform sampler2D mask,soil;
 uniform vec3 center;
 void main(){
  float rock=texture2D(mask,coord).r;
  // Keep the entire silhouette clear even with the ant backed into a corner.
  float radius=length((viewMatrix*vec4(pos-center,0.)).xy);
  rock=min(rock,smoothstep(.71,1.3,radius));
  if(rock<.49)discard;
  vec3 clay=texture2D(soil,vec2(pos.x+.58*pos.z,pos.y+.41*pos.z)*.36).rgb;
  gl_FragColor=vec4(clay*mix(.56,.084,smoothstep(.48,.88,rock))+.004,1.);
  #include <colorspace_fragment>
 }`
})
const section=mesh(scene,new T.PlaneGeometry(1,1),material)
section.castShadow=section.receiveShadow=section.visible=false
const start=new T.Vector3(),across=start.clone(),up=start.clone()
export function cutaway(earth,player){
 section.visible=cam.near>.28
 if(!section.visible)return
 material.uniforms.center.value.set(player.x,player.y+.36,player.z)
 let z=Math.min(viewRange.value-.98,cam.near+.015),h=z*2*Math.tan(cam.fov*Math.PI/360)
 section.position.set(0,0,-z).applyMatrix4(cam.matrixWorld)
 section.quaternion.copy(cam.quaternion)
 section.scale.set(h*cam.aspect,h,1)
 across.setFromMatrixColumn(cam.matrixWorld,0).multiplyScalar(section.scale.x/W)
 up.setFromMatrixColumn(cam.matrixWorld,1).multiplyScalar(h/H)
 start.copy(section.position).addScaledVector(across,(1-W)/2).addScaledVector(up,(1-H)/2)
 for(let y=0;y<H;y++){
  let a=start.x+y*up.x,b=start.y+y*up.y,c=start.z+y*up.z
  for(let x=0;x<W;x++){
   const density=earth.air(a,b,c)
   data[y*W+x]=Math.min(255,Math.max(0,119-density*155))
   a+=across.x;b+=across.y;c+=across.z
  }
 }
 mask.needsUpdate=true
}
