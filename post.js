import * as T from 'three'
import {scene,cam,gl} from './world.js'

// One depth-aware macro lens pass. The ant stays in focus at any orbit distance.
const buffer=new T.WebGLRenderTarget(1,1,{
 depthTexture:new T.DepthTexture(1,1,T.UnsignedIntType),
 minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true
})
const display=new T.Scene(),screenCam=new T.OrthographicCamera(-1,1,1,-1,0,1)
const uniforms={
 frame:{value:buffer.texture},depth:{value:buffer.depthTexture},
 focus:{value:5},pixel:{value:new T.Vector2()},amount:{value:1}
}
const lens=new T.ShaderMaterial({
 uniforms,depthTest:false,depthWrite:false,
 vertexShader:`
 varying vec2 coord;
 void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}
 `,
 fragmentShader:`
 uniform sampler2D frame,depth;
 uniform vec2 pixel;
 uniform float focus,amount;
 varying vec2 coord;
 float dist(vec2 uv){
  return 4.5/(100.-texture2D(depth,uv).r*99.955);
 }
 void main(){
  float z=dist(coord);
  float coc=smoothstep(.29,1.55,abs(z-focus)/max(focus,2.7));
  float lod=amount*2.35*coc;
  vec3 center=textureLod(frame,coord,0.).rgb;
  vec3 soft=textureLod(frame,coord,lod).rgb;
  vec3 bloom=textureLod(frame,coord,4.).rgb;
  vec3 halo=textureLod(frame,coord,5.75).rgb;
  float occlusion=0.;
  for(int i=0;i<6;i++){
   float angle=float(i)*1.047;
   vec2 off=vec2(cos(angle),sin(angle))*pixel;
   float gap=z-dist(coord+off*clamp(47./z,2.,18.));
   occlusion+=smoothstep(.012,.19,gap)*(1.-smoothstep(.2,.8,gap));
  }
  vec3 rgb=mix(center,soft,coc);
  rgb*=1.-occlusion*.075;
  rgb+=max(bloom-.38,0.)*.23+max(halo-.24,0.)*.12;
  rgb+=vec3(.001,.002,.003);
  rgb=pow(max(rgb,vec3(0.)),vec3(1.035,1.025,1.015));
  rgb=mix(rgb,1.-exp(-rgb*1.72),smoothstep(.54,1.45,rgb));
  gl_FragColor=vec4(rgb,1.);
  #include <colorspace_fragment>
 }`
})
display.add(new T.Mesh(new T.PlaneGeometry(2,2),lens))
let size=new T.Vector2()
export function post(quality,software,focus){
 if(quality==='Éco'||(software&&quality!=='Haute')){
  gl.render(scene,cam);return
 }
 gl.getDrawingBufferSize(size)
 buffer.setSize(size.x,size.y)
 uniforms.focus.value=focus
 uniforms.amount.value=quality==='Haute'?1.03:.86
 uniforms.pixel.value.set(1/size.x,1/size.y)
 gl.setRenderTarget(buffer)
 gl.render(scene,cam)
 gl.setRenderTarget(null)
 gl.render(display,screenCam)
}
