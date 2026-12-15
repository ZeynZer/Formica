import * as T from 'three'
import {group,ball,mat,link,rod,V,shade,PI,sin,cos} from './world.js'
const chitin=mat(0x33100a,{metalness:.24,roughness:.27}),body=mat(0x1d0c0a,{metalness:.3,roughness:.245}),joint=mat(0x631c09,{roughness:.32}),eye=mat(0x090508,{roughness:.125}),hair=mat(0x170903)
export function ant(parent,small=false){
 const root=group(parent),torso=group(root),head=group(torso)
 const low=new T.SphereGeometry(1,10,7)
 function piece(p,m,x,y,z,w,h,d){
 return ball(p,m,x,y,z,w,h,d,small?low:undefined)}
 let shadow=shade(root,0,.062,0,1.67,2.86)
 piece(torso,chitin,0,.425,-.15,.202,.22,.38).rotation.x=.1
 piece(torso,joint,0,.434,-.38,.21,.206,.195)
 piece(torso,chitin,0,.395,.15,.111,.14,.18)
 piece(torso,body,0,.434,.287,.123,.16,.13)
 const rear=group(torso)
 rear.position.set(0,.485,.662)
 rear.rotation.x=-.14
 piece(rear,body,0,0,0,.334,.325,.486)
 if(!small){
 for(let z of [-.135,.015,.15,.27]){
 let w=.334*Math.sqrt(1-(z/.486)**2)
 let o=piece(rear,chitin,0,0,z,w*1.019,w*.991,.035)
 }
 }
 head.position.set(0,.432,-.68)
 piece(head,chitin,0,0,0,.29,.26,.278)
 const antennae=[],legs=[],jaws=[]
 for(let side of [-1,1]){
 let s=side
 piece(head,eye,s*.25,.068,-.066,.062,.088,.093)
 let a=group(head);a.position.set(.13*s,.097,-.2)
 rod(a,chitin,V(),V(.195*s,.19,-.31),.022)
 rod(a,body,V(.195*s,.19,-.31),V(.336*s,.144,-.67),.017)
 piece(a,joint,.336*s,.144,-.67,.019,.02,.055)
 antennae.push(a)
 jaws.push(piece(head,body,s*.116,-.098,-.276,.066,.059,.14))
 for(let i=0;i<3;i++){
 let start=V(.113*s,.39,-.365+i*.19)
 let links=Array.from({length:small?3:4},()=>rod(root,chitin,V(),V(0,1,0),.02))
 let knuckle=piece(root,joint,0,0,0,.044,.048,.045)
 legs.push({i,s,start,links,knuckle})
 }
 }
 let phase=0
 function animate(t,speed,dig,dt){
 phase+=dt*speed*12
 jaws.forEach((j,i)=>j.rotation.y=(i?1:-1)*(.49+(dig?.46*sin(t*24):.09*cos(t*4))))
 torso.position.y=sin(t*3)*.008+speed*.022*sin(phase*2)
 head.rotation.x=.18+sin(t*2)*.08+(dig?.54+.34*sin(t*24):0)
 torso.rotation.z=.034*speed*cos(phase)
 rear.rotation.y=.035*sin(t*2)+speed*.064*cos(phase)
 antennae.forEach((a,i)=>{a.rotation.x=.22*sin(t*4+i*3);a.rotation.y=.17*sin(t*3+i*2)})
 for(let {i,s,start,links,knuckle} of legs){
 let f=phase+(i+(s>0?1:0))*PI,lift=Math.max(0,sin(f))*speed,step=cos(f)*.255*speed
 let foot=V(s*[.74,.93,.87][i],.027+lift*.18,[-.84,-.02,1.04][i]+step)
 let knee=V(s*[.55,.615,.54][i],.56+lift*.13+(i===2?.07:0),[-.59,-.106,.478][i]+step*.5)
 let hip=V(.255*s,.29,start.z+(i-1)*.119)
 knuckle.position.copy(knee)
 link(links[0],start,hip,.048);link(links[1],hip,knee,.047);link(links[2],knee,foot,.032)
 if(!small)link(links[3],foot,foot.clone().add(V(.094*s,.003,(i-1)*.155-.045)),.021)
 }
 }
 animate(0,0,false,0)
 const shell=[]
 if(!small){
 const palette=new Map()
 root.traverse(o=>{
 if(o.material===body||o.material===chitin||o.material===joint){
 let src=o.material
 if(!palette.has(src)){
 let m=src.clone();m.onBeforeCompile=src.onBeforeCompile
 palette.set(src,m);shell.push([m,src===body?0:src===chitin?1:2])
 }
 o.material=palette.get(src)
 }
 })
 }
 function skin(k){
 const colors=({classic:[0x1d0c0a,0x33100a,0x631c09],copper:[0x7d290c,0xa13c11,0xd36521],onyx:[0x081323,0x121c32,0x344c5e]})[k]
 for(let [m,i] of shell)m.color.set(colors[i])
 }
 return {root,animate,skin}
}

// A thin glossy shell picks up soft sky and ground reflections along its edges.
for(const m of [chitin,body,eye,joint]){
 m.onBeforeCompile=s=>{
 s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 reflection=reflect(-normalize(vViewPosition),normal);
 float edge=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
 float strip=smoothstep(.53,.98,reflection.y);
 float streak=dot(reflection,normalize(vec3(-.72,.42,.55)));
 float glint=smoothstep(.81,.985,streak)*(1.-smoothstep(.08,.26,abs(reflection.y-.38)));
 outgoingLight+=vec3(.55,.41,.26)*glint*(.27+edge);
 outgoingLight+=vec3(.46,.61,.68)*(.025+edge*.46)*strip+vec3(.32,.092,.026)*edge;
 #include <opaque_fragment>
 `)
 }
}
