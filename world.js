import * as T from 'three'
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js'
export const {sin,cos,PI,abs,sqrt,hypot}=Math, tau=2*PI,V=(...a)=>new T.Vector3(...a)
let seed=645
export const rand=()=> (seed=seed*16807%2147483647)/2147483647, r=(a,b)=>a+(b-a)*rand(),pick=a=>a[Math.floor(rand()*a.length)]
export const scene=new T.Scene(),cam=new T.PerspectiveCamera(54,1,.045,100),gl=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance'})
document.body.prepend(gl.domElement)
gl.shadowMap.enabled=true
gl.shadowMap.type=T.PCFShadowMap
export function group(p){let o=new T.Group();p?.add(o);return o}
export function mesh(p,g,m,x=0,y=0,z=0){
 let o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;p.add(o);return o
}
export const mat=(color,opts={})=>new T.MeshStandardMaterial({color,...opts})
const sphere=new T.SphereGeometry(1,24,16),rock=new T.IcosahedronGeometry(1,0)
export function ball(p,m,x,y,z,w,h=w,d=w,g=sphere){let o=mesh(p,g,m,x,y,z);o.scale.set(w,h,d);return o}
const up=V(0,1,0), rodG=new T.CylinderGeometry(.66,1,1,8)
export function link(o,a,b,w){o.position.lerpVectors(a,b,.5);o.scale.set(w,a.distanceTo(b)+w*.6,w);o.quaternion.setFromUnitVectors(up,b.clone().sub(a).normalize());return o}
export function rod(p,m,a,b,w){return link(mesh(p,rodG,m),a,b,w)}
export function grid(w,h,f){
 let g=new T.PlaneGeometry(1,1,w,h),a=g.attributes.position
 for(let j=0;j<=h;j++)for(let i=0;i<=w;i++)a.setXYZ(j*(w+1)+i,...f(i/w,j/h))
 g.computeVertexNormals();return g
}
export function batch(p){
 let lists=new Map()
 for(let o of [...p.children]){
 if(!o.isMesh)continue
 o.updateMatrix()
 let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()
 if(!lists.has(o.material))lists.set(o.material,[])
 lists.get(o.material).push(g.applyMatrix4(o.matrix));p.remove(o)
 }
 for(let [m,gs] of lists){let o=mesh(p,mergeGeometries(gs),m);o.castShadow=!m.transparent;o.receiveShadow=p!==plants}
}
function tex(name,repeat=1,bump=false){
 let t=new T.TextureLoader().load(name+'.jpg');t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeat,repeat)
 if(!bump)t.colorSpace=T.SRGBColorSpace;t.anisotropy=2;return t
}
export const dirt=(k,col=0xffffff)=>mat(col,{map:tex('earth',k),bumpMap:tex('height',k,true),bumpScale:1.1,roughness:.94,side:T.DoubleSide})
export function spriteTex(stops){
 let c=document.createElement('canvas');c.width=c.height=128
 let ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64)
 for(let [t,a] of stops)g.addColorStop(t,'rgba(255,255,255,'+a+')')
 ctx.fillStyle=g;ctx.fillRect(0,0,128,128);return new T.CanvasTexture(c)
}
const soft=spriteTex([[0,1],[.45,.62],[1,0]]),plane=new T.PlaneGeometry(),sm=new T.MeshBasicMaterial({color:0x160a08,transparent:true,map:soft,opacity:.83,depthWrite:false})
export function shade(p,x,y,z,w,h=w){
 let o=mesh(p,plane,sm,x,y,z);o.scale.set(w,h,1);o.rotation.x=-PI/2;o.castShadow=false;return o
}
export function glow(p,x,y,z,size,color,opacity=.7){
 let o=new T.Sprite(new T.SpriteMaterial({map:soft,color,opacity,transparent:true,blending:T.AdditiveBlending,depthWrite:false}));o.position.set(x,y,z);o.scale.setScalar(size);p.add(o);return o
}
export const outside=group(scene),inside=group(scene)
export const sun=new T.DirectionalLight(0xffedc4,3.45)
sun.position.set(5,9,-4);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024)
Object.assign(sun.shadow.camera,{left:-11,right:11,bottom:-11,top:11,near:.1,far:34})
sun.shadow.bias=-.00035;sun.shadow.normalBias=.018
export const skyLight=new T.HemisphereLight(0xfff8fa,0xac7f80,1.05)
outside.add(sun,skyLight)
export let rim=new T.DirectionalLight(0xffdfae,1.6);rim.position.set(-4,3,-7);outside.add(rim)
export const sky=mesh(outside,new T.CylinderGeometry(44,44,69,96,1,true),new T.MeshBasicMaterial({map:tex('woods'),side:T.BackSide,fog:false}))
sky.castShadow=false;sky.rotation.y=-.99
export const ground=(x,z)=>(.04*sin(x*3+z)+.036*cos(z*2.7-x)+.068*sin(z+x*.6)+.02*sin(5*x-4*z))*Math.min(1,hypot(x,z)*.4)
const terrain=mesh(outside,grid(138,138,(u,v)=>{let x=40*u-20,z=40*v-20;return [x,ground(x,z),z]}),dirt(10))
terrain.castShadow=false
const surface=terrain.geometry,indices=surface.index.array,kept=[]
for(let i=0;i<indices.length;i+=3){
 let v=surface.attributes.position
 let x=(v.getX(indices[i])+v.getX(indices[i+1])+v.getX(indices[i+2]))/3
 let z=(v.getZ(indices[i])+v.getZ(indices[i+1])+v.getZ(indices[i+2]))/3
 if(Math.abs(x)<1.76&&z<-4.56&&z>-8.9)continue
 kept.push(indices[i],indices[i+1],indices[i+2])
}
surface.setIndex(kept)
const soil=group(outside),plants=group(outside)
const stones=[0xa6937e,0x76604a,0x63554b,0x46362c,0x92755c,0x543b24].map(c=>mat(c,{roughness:.89}))
const green=[0x86a820,0x546d17,0x97ad2f,0x55661a].map(c=>mat(c,{roughness:.89}))
const roundRock=new T.IcosahedronGeometry(1,1)
function peb(x,y,z,s,m=pick(stones),h=.65){
 let o=ball(soil,m,x,y,z,s,h*s,s*r(.5,1.3),s>.16?roundRock:rock);o.rotation.set(r(-.4,.4),rand()*6,r(-.4,.4));return o
}
for(let i=0;i<2150;i++){
 let x=r(-11,11),z=r(-11,11),s=.014+.12*rand()**4
 if(abs(x)>2.6&&rand()<.11)s*=3
 if(abs(x)<1.8&&z<-4.6)continue;peb(x,ground(x,z),z,s)
 if(s>.09)shade(soil,x,ground(x,z)+.015,z,s*4)
}
const wood=mat(0x714124,{map:tex('earth'),bumpMap:tex('height',1,true),bumpScale:.35})
for(let i=0;i<185;i++){
 let x=r(-10,10),z=r(-10,9),s=r(.12,1.5),a=rand()*6
 if(abs(x)<1.9&&z<-4.3)continue
 if(abs(x)<1.9)s*=.44
 let t=V(x,ground(x,z)+.035,z)
 for(let j=0;j<3;j++){a+=r(-.6,.6);let u=t.clone().add(V(s*sin(a)/3,0,s*cos(a)/3));u.y=ground(u.x,u.z)+.037;rod(soil,wood,t,u,.05*s);t=u}
}
// The dark recess is a continuous arch with a soil apron.
let arch=grid(74,38,(u,v)=>{
 let a=u*PI,d=1+v*1.9+.08*sin(4*a+v*7)*v+.03*rand()
 return [-cos(a)*1.65*d,sin(a)*(1.96+1.15*sin(PI*v)-2.15*v*v)*d**.15-.13,-4.8-v*5.4+.12*sin(5*a+v*18)+rand()*.1]
})
mesh(outside,arch,dirt(3))
for(let i=0;i<600;i++){
 let a=r(0,PI),v=rand()**2*.78,s=r(.04,.31)
 let x=-cos(a)*1.65*(1+1.9*v),y=sin(a)*(1.96+1.15*sin(PI*v)-2.15*v*v)-.13,z=-4.8-v*5.4
 peb(x,y,z,s,v>.085&&rand()<.75?pick(green):pick(stones),r(.6,1.25))
}
const leafTex=tex('leaf')
export const leaves=[0xbcf157,0x98da62,0xf5ff8b,0x68bd45,0xffffbf].map(c=>mat(c,{map:leafTex,roughness:.49,side:T.DoubleSide,emissive:0x283808,emissiveIntensity:.31}))
export function leaf(p,x,y,z,a,len,w,h,bend,m=pick(leaves)){
 let g=grid(8,14,(u,t)=>{
 let k=(u-.5)*2,l=w*Math.pow(sin(PI*t),.68)*(1.1-.2*t)
 return [l*k,h*t+bend*sin(t*PI)+l*(.26*abs(k)+.11*k*sin(t*6)),len*t]
 })
 let o=mesh(p,g,m,x,y,z);o.rotation.y=a;return o
}
function grass(x,z,s){
 let y=ground(x,z)-.1
 for(let i=0;i<7;i++){
 let a=rand()*tau,h=r(.55,1.2)*s,b=r(.04,.68)*s,w=r(.023,.084)*s
 let g=grid(1,6,(u,t)=>[(u-.5)*w*2*(1-t*t),h*t*(1.55-t*.73),.16*t*s+t*t*b])
 let o=mesh(plants,g,pick(leaves),x,y,z);o.rotation.y=a
 }
}
for(let i=0;i<185;i++){
 let a=rand()*tau,d=r(8.7,16),x=sin(a)*d,z=cos(a)*d
 if(z<-6&&abs(x)<6)continue;grass(x,z,r(1,4.2))
 if(i<54)leaf(plants,x,0,z,a+PI,r(1,4),r(.3,1.4),r(1.6,4.3),r(.1,2))
}
for(let i=0;i<160;i++){
 let x=r(-9,9),z=r(-8,8)
 if(abs(x)<2.06&&z<4)continue
 let s=abs(x)>3.4?r(.5,2.4):r(.2,.8)
 grass(x,z,s)
 for(let j=0;j<8;j++)peb(x+r(-.32,.32),ground(x,z),z+r(-.28,.28),r(.05,.17),pick(green))
}
for(let [x,z,s] of [[-3,-3,2.4],[-4,-2,3.6],[3.6,-4,3],[2.65,-2,1.32],[-2,1,.85],[2.6,.6,1.6],[-1.85,-4.8,1.35],[1.7,-5,.9],[-3.4,-5.7,4.5],[3,-7,4.4]]){
 for(let i=0;i<5;i++)leaf(plants,x,ground(x,z)-.07,z,tau*i/5,r(.52,.98)*s,r(.14,.28)*s,r(.16,.88)*s,.3*s)
}
const cream=mat(0xffe7c6),red=mat(0xe5400c,{roughness:.41})
function mushroom(x,z,s){
 let y=ground(x,z),h=.82*s
 rod(soil,cream,V(x,y-.05,z),V(x+.11*s,y+h,z),.14*s)
 x+=.11*s
 ball(soil,cream,x,y+h,z,.54*s,.094*s,.54*s)
 let o=mesh(soil,new T.SphereGeometry(1,32,12,0,tau,0,PI/2),red,x,y+h,z);o.scale.set(.57*s,.43*s,.57*s)
 for(let i=0;i<28;i++){
 let a=rand()*tau,t=r(0,1.44),d=.57*s*sin(t)
 ball(soil,cream,x+cos(a)*d,y+h+.43*s*cos(t),z+sin(a)*d,r(.021,.055)*s,undefined,undefined,rock)
 }
 shade(soil,x,y+.094,z,s*1.9)
}
for(let a of [[-2.85,-1.7,1.4],[-2,-1.3,.73],[-2.42,-.8,.47],[2.25,-4,.64],[2.75,-4.3,.95],[4,2,1.2],[-5,4,.9]])mushroom(...a)
// Fine moss stalks, droplets on leaf ribs and a few tiny wild flowers.
const details=group(outside),petal=mat(0xfff6d2),pollen=mat(0xffb40e),stalk=mat(0x75832d)
const drop=mat(0x95c1a8,{roughness:.08,metalness:.4,transparent:true,opacity:.66})
const spark=new T.MeshBasicMaterial({color:0xffffec})
for(let o of plants.children){
 if(o.geometry.attributes.position.count<50||rand()<.47)continue
 let a=o.geometry.attributes.position,i=9*Math.floor(r(4,12))+4
 let point=V(a.getX(i),a.getY(i),a.getZ(i)).applyQuaternion(o.quaternion).add(o.position)
 if(point.length()>7)continue
 let s=r(.035,.097)
 ball(details,drop,point.x,point.y+s*.52,point.z,s,.8*s,s,roundRock)
 ball(details,spark,point.x-.26*s,point.y+s*1.17,point.z+.3*s,.18*s,undefined,undefined,rock)
}
for(let j=0;j<90;j++){
 let a=r(-6,6),b=r(-5,6)
 if(abs(a)<1.8)continue
 for(let k=0;k<16;k++){
 let x=a+r(-.48,.48),z=b+r(-.38,.38),y=ground(x,z),h=r(.08,.38)
 rod(details,pick(green),V(x,y,z),V(x+.07,y+h,z-.08),.018)
 }
 if(j%3)continue
 let h=r(.42,1.62),y=ground(a,b)+h
 rod(details,stalk,V(a,ground(a,b),b),V(a+.15,y,b),.024)
 ball(details,pollen,a+.15,y,b,.085,.072,.089,roundRock)
 for(let i=0;i<8;i++){
 let t=i*PI/4
 let o=ball(details,petal,a+.15+.13*sin(t),y-.032-.064*cos(t),b+.13*cos(t),.063,.032,.141,roundRock)
 o.rotation.set(.34,t,0)
 }
}
batch(details);batch(soil);batch(plants)
export const wind={value:0}
// Cut back foliage in the camera's immediate line of sight.
for(let o of [...plants.children,...soil.children]){
 if(o.material.transparent)continue
 o.material.onBeforeCompile=shader=>{
 if(leaves.includes(o.material)){
 shader.uniforms.wind=wind
 shader.vertexShader='uniform float wind;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
 #include <begin_vertex>
 transformed.x+=uv.y*uv.y*(.03+.032*position.y)*sin(wind*1.55+position.z+position.x*.8);
 `)
 shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
 outgoingLight+=diffuseColor.rgb*pow(max(0.,dot(normal,normalize(vec3(.4,.8,.2)))),2.)*.23;
 #include <opaque_fragment>
 `)
 }
 shader.fragmentShader=shader.fragmentShader.replace('#include <clipping_planes_fragment>',`
 #include <clipping_planes_fragment>
 if(vViewPosition.z < 1.8 || (vViewPosition.z < 4.2 && length(vViewPosition.xy) < .31*vViewPosition.z)) discard;
 `)
 }
}

const motes=new T.BufferGeometry(),pts=[]
for(let i=0;i<490;i++)pts.push(r(-10,10),r(.18,6),r(-10,10))
motes.setAttribute('position',new T.Float32BufferAttribute(pts,3))
export const dust=new T.Points(motes,new T.PointsMaterial({color:0xffe392,size:.066,map:soft,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));scene.add(dust)

export const rays=group(outside)
const beamTex=spriteTex([[0,1],[.55,.45],[1,0]])
for(let i=0;i<11;i++){
 let o=mesh(rays,plane,new T.MeshBasicMaterial({map:beamTex,color:0xffdf83,blending:T.AdditiveBlending,opacity:r(.035,.13),transparent:true,depthWrite:false}),r(-3,4),4,r(-6,-2))
 o.scale.set(r(.15,1.8),13,1);o.rotation.z=-.49;o.castShadow=false
}
glow(rays,4.6,5.1,-8,14,0xffd26a,.56)
glow(rays,4.6,5.1,-8,5,0xffecb2,.8)

// Broken canopy light, damp earth in the shade.
terrain.material.onBeforeCompile=s=>{
 s.vertexShader='varying vec3 soilPos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n soilPos=position;')
 s.fragmentShader='varying vec3 soilPos;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
 vec2 q=soilPos.xz;
 float fleck=.5+.24*sin(q.x*3.+sin(q.y*4.))+.16*cos(q.y*2.+q.x)+.14*sin(q.y*6.-q.x*3.);
 float ao=smoothstep(.15,2.4,length(vec2(q.x*.74,q.y+5.25)));
 outgoingLight*=mix(.48,1.07,smoothstep(.23,.72,fleck))*(.36+.64*ao);
 #include <opaque_fragment>
 `)
}
