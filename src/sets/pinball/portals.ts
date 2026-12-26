import * as T from 'three';
import type {FrameState} from '../../types';
import type {Studio} from '../vinyl/studio';
import {step} from './shared';

// The astrolabe and the first stretch of rail are visible through the
// openings before crossing them. Only one ball travels through both shots.
export function portals(s:Studio,renderer:T.WebGLRenderer,gate:T.Group,ring:T.Group){
 const image=new T.WebGLRenderTarget(1,1,{samples:4});
 const material=new T.ShaderMaterial({
  uniforms:{view:{value:image.texture}},
  vertexShader:`void main(){
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
  fragmentShader:`uniform sampler2D view;
  void main(){
    gl_FragColor=texture2D(view,gl_FragCoord.xy/vec2(textureSize(view,0)));
    #include <colorspace_fragment>
  }`
 });
 const opening=new T.Shape();
 opening.moveTo(1.21,-1.61);opening.lineTo(1.21,0);
 opening.absarc(0,0,1.21,0,Math.PI);opening.lineTo(-1.21,-1.61);
 const arch=new T.Mesh(new T.ShapeGeometry(opening,32),material);
 const iris=new T.Mesh(new T.CircleGeometry(1.86,60),material);
 gate.add(arch);ring.add(iris);
 arch.renderOrder=iris.renderOrder=1;
 const hidden:T.Object3D[]=[];
 const pivot=new T.Vector3();
 return {
  open(b:number){
   arch.visible=iris.visible=false;
   const first=b<304, start=first?303.32:311.13, end=first?304:312;
   if(b<start||b>=end)return;
   const face=first?arch:iris;
   face.visible=true;
   face.scale.setScalar(step(b,start,start+.22));
   return {frame:first?gate:ring,q:step(b,start+.14,end)};
  },
  // Capture only the incoming machine and lights. The trail, glass
  // highlights and ball stay in the main camera's pass.
  capture(f:FrameState,stage:T.Group){
   image.setSize(f.width,f.height);
   const before=renderer.getRenderTarget(),shadows=renderer.shadowMap.enabled;
   try{
    for(const o of s.world.children)if(o.visible&&o!==stage&&!(o instanceof T.Light)){
     o.visible=false;hidden.push(o);
    }
    renderer.shadowMap.enabled=true;
    renderer.setRenderTarget(image);
    renderer.render(s.world,s.camera);
   }finally{
    for(const o of hidden)o.visible=true;
    hidden.length=0;
    renderer.setRenderTarget(before);
    renderer.shadowMap.enabled=shadows;
   }
  },
  // The back hoop reaches the lens before its camera takes over.
  // Keep the table gate's pistons seated while the arch rises.
  advance({frame,q}:{frame:T.Group,q:number}){
   const rig=frame.parent!;
   pivot.set(0,0,frame===gate?-.76:-.89).applyQuaternion(s.camera.quaternion).add(s.camera.position);
   if(frame===gate){
    pivot.y=rig.position.y+.29;
    rig.scale.y=1+.19*q;
   }
   rig.position.lerp(pivot.sub(frame.position),frame===gate?Math.sqrt(q):q);
   s.uniforms.blur.value*=1-.99*q;
   s.uniforms.rush.value+=((frame===gate?.125:.14)-s.uniforms.rush.value)*q;
  },
  dispose(){image.dispose()}
 }
}
