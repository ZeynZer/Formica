import * as T from 'three'
import {scene,inside,viewRange,group,V,mat,dirt,mesh,shade,ball,rod,glow,batch,holes,ground} from './world.js'
import {net} from './earth.js'
import {terrain} from './caves.js'
import {ant} from './ant.js'
import {distance} from './path.js'

export const lamp=new T.PointLight(0xffb664,14,9),torch=new T.PointLight(0xffe6c6,8,7)
export const ambient=new T.HemisphereLight(0xffc099,0x855234,.52)
const bounce=new T.PointLight(0x57ffef,7,6)
const shellLight=new T.PointLight(0xff9f58,0,6)
inside.add(shellLight)
const contact={value:V()},playerAngle={value:0},shadowStrength={value:1}
inside.add(lamp,torch,ambient,bounce)
const queen=ant(inside)
queen.root.scale.setScalar(1.38)
queen.root.position.set(-1.75,-6.18,-16.8)
queen.root.rotation.y=-2.3
const earthMat=dirt(1)
earthMat.side=T.FrontSide
earthMat.onBeforeCompile=s=>{
 Object.assign(s.uniforms,{contact,playerAngle,shadowStrength,viewRange})
 s.vertexShader='varying vec3 soilPos,soilNorm;\n'+s.vertexShader.replace('#include <begin_vertex>',`
 #include <begin_vertex>
 soilPos=position;soilNorm=normal;
 `)
 s.fragmentShader='uniform float viewRange,playerAngle,shadowStrength; uniform vec3 contact; varying vec3 soilPos,soilNorm;\n'+s.fragmentShader.replace('#include <map_fragment>',`
 vec3 p=soilPos*.29;
 vec3 blend=pow(abs(soilNorm),vec3(5.));
 blend/=max(.001,blend.x+blend.y+blend.z);
 diffuseColor*=texture2D(map,p.zy)*blend.x+texture2D(map,p.xz)*blend.y+texture2D(map,p.xy)*blend.z;
 // Fine grain and iron-rich bands in the lower layers.
 vec3 detail=texture2D(map,p.xz*4.8+.28*p.y).rgb;
 diffuseColor.rgb*=.87+detail*1.35;
 float layer=sin(soilPos.y*3.+.84*sin(.53*soilPos.z)+.6*cos(.42*soilPos.x));
 diffuseColor.rgb*=mix(vec3(.8,.68,.59),vec3(1.,.98,.96),.55+.45*layer);
 diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.62,.85,1.31),smoothstep(10.,28.,-soilPos.y));
 `).replace('#include <normal_fragment_maps>',`
 float h=texture2D(bumpMap,p.zy).r*blend.x+texture2D(bumpMap,p.xz).r*blend.y+texture2D(bumpMap,p.xy).r*blend.z;
 normal=perturbNormalArb(-vViewPosition,normal,vec2(dFdx(h),dFdy(h))*.087,faceDirection);
 `).replace('#include <opaque_fragment>',`
 vec2 q=soilPos.xz;
 float fleck=.5+.24*sin(q.x*3.+sin(q.y*4.))+.16*cos(q.y*2.+q.x)+.14*sin(q.y*6.-q.x*3.);
 outgoingLight*=mix(.52,1.09,smoothstep(.22,.74,fleck));
 float mouth=1.-smoothstep(1.3,2.55,length(vec2(q.x,(q.y+6.6)*.66)));
 outgoingLight*=mix(1.,.07,mouth*smoothstep(-3.,.15,soilPos.y)*(1.-smoothstep(1.2,2.7,soilPos.y)));
 vec3 toAnt=soilPos-contact;
 vec2 st=mat2(cos(playerAngle),sin(playerAngle),-sin(playerAngle),cos(playerAngle))*toAnt.xz;
 float soft=exp(-dot(st*vec2(1.95,1.31),st*vec2(1.95,1.31))-5.*toAnt.y*toAnt.y);
 outgoingLight*=1.-.73*soft*shadowStrength;
 outgoingLight*=mix(.67,1.,smoothstep(.15,.83,h));
 outgoingLight*=mix(1.,.75+.25*smoothstep(-.35,.95,soilNorm.y),smoothstep(.6,4.,-soilPos.y));
 #include <opaque_fragment>
 `)
}
export let earth,nearby,hidden
let holeDirty=true
export function initNest(s){
 ;({earth,nearby,hidden}=terrain(s,ground))
 for(let i=0;i<8;i++){
  const z=-5-i*.84
  fungi(i%2?1.32:-1.32,z,i,1)
 }
 for(let i=0;i<8;i++){
  const a=i*.7854
  if(i!==0)fungi(3.21*Math.sin(a),-16+3.21*Math.cos(a),i,5)
 }
 for(let i of s.found)reveal(i)
 for(let site of s.sites)furnish(site)
}
export function reveal(i){
 const path=hidden[i].path
 nearby(path[18].x,path[18].y,path[18].z)
 for(let j=2;j<path.length;j+=5){
  const q=path[j]
  fungi(q.x+(j%2?1:-1)*1.25,q.z,j,6,q.y)
 }
}
export function carve(x,y,z,r,h){
 nearby(x,y,z)
 if(y>-4)holeDirty=true
 return earth.carve(x,y,z,r,h)
}
function renderBlock(m){
 const {pos,norm,idx}=net(m)
 if(m.obj)m.obj.geometry.dispose()
 if(!idx.length){m.obj?.removeFromParent();m.obj=null;return}
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 g.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
 g.setIndex(idx)
 if(!m.obj)m.obj=mesh(scene,g,earthMat)
 else m.obj.geometry=g
 m.obj.castShadow=false
}
export function animateNest(t,s,factor){
 contact.value.set(s.x,s.y,s.z);playerAngle.value=s.angle
 shadowStrength.value=.88
 shellLight.position.set(s.x-1.6*Math.cos(s.yaw),s.y+1.85,s.z+1.6*Math.sin(s.yaw))
 shellLight.intensity=3.15*factor
 if(holeDirty){
  for(let i=0;i<128*128;i++){
   let x=(i%128-63.5)*20/128,z=((i>>7)-63.5)*20/128
   holes.image.data[i]=earth.air(x,ground(x,z)-.135,z)>0?255:0
  }
  holes.needsUpdate=true;holeDirty=false
 }
 // No rebuild for distant terrain until the camera approaches.
 for(let m of earth.dirty){
  if(Math.abs(m.a*4.8+2.4-s.x)>22||Math.abs(m.c*4.8+2.4-s.z)>22||Math.abs(m.b*4.8+2.4-s.y)>18)continue
  renderBlock(m);earth.dirty.delete(m)
 }
 queen.root.visible=distance(s,queen.root.position)<15&&earth.air(-1.75,-6.5,-16.8)<0
 queen.animate(t,0,false,0)
 let closest=Infinity,source
 for(let o of decor){
  let d=distance(s,o.position)
  o.visible=d<16&&earth.air(o.position.x,o.position.y-.15,o.position.z)<0
  if(o.visible&&o.userData.light&&d<closest){
   closest=d;source=o
  }
 }
 if(source){
  bounce.position.lerp(source.position,.15);bounce.position.y+=.107
  bounce.color.lerp(source.userData.light,.12)
 }
 bounce.intensity=factor*4.3*Math.max(0,1-closest/7)*(1+.09*Math.sin(t*1.54))
}
const egg=new T.SphereGeometry(1,10,7),gold=mat(0xffc440,{emissive:0xff9a22}),blue=mat(0x71fff8,{emissive:0x25d2c3}),lime=mat(0x9eca3c),ivory=mat(0xffe6bf)
const decor=[]
function fungi(x,z,i,n,y){
 let h=earth.floor(x,(y??(-6.4*Math.min(1,Math.max(0,(-z-4.6)/7.4))))+1.6,z,3.8)
 if(h===null)return
 const p=group(inside);p.position.set(x,h,z);p.userData.light=new T.Color(i%2?0xff9834:0x36ebe3);decor.push(p)
 for(let j=0;j<n;j++){
 let a=Math.sin(j*31)*.34,b=Math.cos(j*11)*.26,s=.36+.23*Math.cos(j*5+i)
 rod(p,ivory,V(a,-.08,b),V(a,s,b),s*.13)
 ball(p,i%2?gold:blue,a,s,b,s*.42,s*.27,s*.4,egg)
 }
 glow(p,0,.49,0,2.14,i%2?0xff970b:0x16ffe9,.54)
 batch(p)
}
export function furnish(site){
 if(site.type==='tunnel')return
 let p=group(inside);p.position.copy(site);decor.push(p)
 shade(p,0,.06,0,2.1)
 for(let j=0;j<20;j++){
 let a=Math.sin(13*j)*.68,b=.45*Math.cos(21*j),h=.22+.14*Math.sin(j)
 if(site.type==='nursery')ball(p,ivory,a,h,b,.166,.14,.29,egg).rotation.y=j
 if(site.type==='farm'){
 rod(p,ivory,V(a,0,b),V(a,h*2,b),.046)
 ball(p,lime,a,h*2,b,.29,.07,.17,egg).rotation.y=j
 }
 if(site.type==='well')ball(p,gold,a,h,b,.14,h,.14,egg)
 }
 batch(p)
}
