import * as T from 'three';
import type {FrameState} from '../../types';
import {ramp,smooth,TAU} from '../../time';
import {Studio,box,flat,group,mesh,ring,weld} from '../vinyl/studio';

// The lever lets go at the centre of a brass ratchet. Its bore shows the
// measuring bed. The actual magnifying glass on that bed then reveals the lab.
// In both cases a single ball in the taking camera carries the performance.
export function aperture(s:Studio,renderer:T.WebGLRenderer,loupe:T.Group){
 const image=new T.WebGLRenderTarget(1,1,{samples:4,depthTexture:new T.DepthTexture(1,1)});
 const material=new T.ShaderMaterial({
  uniforms:{plate:{value:image.texture},depth:{value:image.depthTexture}},
  depthFunc:T.AlwaysDepth,
  vertexShader:`void main(){
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  }`,
  // The studio measures depth for focus and occlusion. Carry it through
  // the bore so the incoming set stays in focus when the glass clears.
  fragmentShader:`uniform sampler2D plate,depth;
  void main(){
    vec2 uv=gl_FragCoord.xy/vec2(textureSize(plate,0));
    gl_FragColor=texture2D(plate,uv);
    gl_FragDepth=texture2D(depth,uv).r;
    #include <colorspace_fragment>
  }`
 });
 const ratchet=group(s.world),teeth=group(ratchet);
 const cyan=flat('#68f5f6'),amber=flat('#ffca5a');
 for(const [r,w,m] of [[1.097,.095,s.ebony],[1.148,.055,s.brass],
     [1.048,.042,s.gold],[1.012,.013,cyan]] as const){
   ring(teeth,m,[0,0,.052],r,w,96,8).rotation.x=Math.PI/2;
 }
 for(let i=0;i<32;i++){
   const a=TAU*i/32;
   const pin=group(teeth);pin.rotation.z=a;
   box(pin,s.gold,[1.211,0,.012],[.163,.131,.145],.019,1);
   box(pin,i%4?amber:cyan,[1.11,0,.147],[.053,i%4?.022:.082,.014],0);
 }
 weld(teeth);
 const feed=mesh(ratchet,new T.CircleGeometry(1.024,96),material);
 const glass=mesh(loupe,feed.geometry,material,0,0,-.035);
 feed.renderOrder=glass.renderOrder=1;
 ratchet.traverse(o=>{o.castShadow=o.receiveShadow=false});
 glass.castShadow=glass.receiveShadow=false;
 const point=new T.Vector3();
 function reset(ball:T.Mesh){
   ratchet.visible=glass.visible=false;
   ball.renderOrder=0;
   s.dotPaint.depthFunc=T.LessEqualDepth;
 }
 // Only the incoming rig and its lights are visible in this pass.
 function capture(f:FrameState,ball:T.Mesh){
   const old=renderer.getRenderTarget(),shadows=renderer.shadowMap.enabled;
   image.setSize(f.width,f.height);
   // Keep the ball's cast shadow on the measuring plate.
   s.dotPaint.colorWrite=s.dotPaint.depthWrite=false;
   try{
     renderer.setRenderTarget(image);
     renderer.shadowMap.enabled=true;
     renderer.render(s.world,s.camera);
   }finally{
     renderer.setRenderTarget(old);
     renderer.shadowMap.enabled=shadows;
     s.dotPaint.colorWrite=s.dotPaint.depthWrite=true;
   }
   ball.renderOrder=2;
   s.dotPaint.depthFunc=T.AlwaysDepth;
 }
 function open(b:number,ball:T.Mesh){
   if(b>349){
     // Begin hidden behind the ball, then fill the lens before its rim
     // passes the edge of the picture.
     glass.visible=true;
     glass.scale.setScalar(smooth(349,349.83,b));
     return;
   }
   const q=ramp(340.32,341.392,b),size=2.14*smooth(0,1,q)**1.23;
   ratchet.visible=true;
   const cam=s.camera;
   cam.updateMatrixWorld();
   point.copy(ball.position).project(cam).multiplyScalar(1-smooth(.24,.8,q));
   const depth=2,h=depth*Math.tan(cam.fov*Math.PI/360);
   ratchet.position.set(point.x*h*cam.aspect,point.y*h,-depth)
     .applyQuaternion(cam.quaternion).add(cam.position);
   ratchet.quaternion.copy(cam.quaternion);
   ratchet.rotateZ(-.56*q);
   ratchet.scale.setScalar(h*size);
 }
 return {reset,capture,open,dispose(){image.dispose()}};
}
