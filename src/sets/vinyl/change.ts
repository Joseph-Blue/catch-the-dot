import * as T from 'three';
import type {FrameState,Orchestra} from '../../types';
import {lerp} from '../../time';
import type {Studio} from './studio';

// Cues shared by the stage machinery, live camera handoff and credits.
// Both changes finish before the ball lands on the downbeat.
export const fanfare=35.29, keysUp=43.5, keysDown=49.4, drumsIn=49.98;

// Photograph the other end of the stage without a second ball. Both cameras
// continue to follow their own rigs. Only the soloist passes between them.
export function orchestraView(s:Studio,renderer:T.WebGLRenderer){
 const target=new T.WebGLRenderTarget(1,1,{depthBuffer:false});
 function capture(f:FrameState,dot:T.Mesh):Orchestra {
  const cam=s.camera;
  cam.aspect=f.aspect;cam.updateProjectionMatrix();cam.updateMatrixWorld();
  const pos=dot.getWorldPosition(new T.Vector3()).applyMatrix4(cam.matrixWorldInverse);
  const unit=(dot.geometry as T.SphereGeometry).parameters.radius*cam.projectionMatrix.elements[5]/-pos.z;
  pos.applyMatrix4(cam.projectionMatrix);
  const old=renderer.getRenderTarget(),visible=dot.visible;
  target.setSize(f.width,f.height);
  try{
   dot.visible=false;
   renderer.setRenderTarget(target);
   s.draw(renderer,f);
  }finally{renderer.setRenderTarget(old);dot.visible=visible}
  return {image:target.texture,rotation:cam.quaternion.clone(),x:pos.x,y:pos.y,rx:unit*dot.scale.x,ry:unit*dot.scale.y};
 }
 return {capture,dispose(){target.dispose()}};
}

// Keep one physical ball between both stages. Take its screen coordinates
// before tilting the foreground lens to reveal the stage behind it.
export function carryDot(s:Studio,dot:T.Mesh,other:Orchestra,q:number,tilt=0){
 const cam=s.camera;
 s.world.background=other.image;
 cam.updateMatrixWorld();
 const v=dot.getWorldPosition(new T.Vector3()).applyMatrix4(cam.matrixWorldInverse);
 const k=-v.z/cam.projectionMatrix.elements[5];
 v.x=lerp(v.x,other.x*k*cam.aspect,q);v.y=lerp(v.y,other.y*k,q);
 if(tilt){cam.rotateX(tilt);cam.updateMatrixWorld()}
 dot.position.copy(dot.parent!.worldToLocal(cam.localToWorld(v)));
 const units=k/(dot.geometry as T.SphereGeometry).parameters.radius;
 dot.scale.set(lerp(dot.scale.x,other.rx*units,q),lerp(dot.scale.y,other.ry*units,q),lerp(dot.scale.z,other.rx*units,q));
 s.uniforms.blur.value*=1-q;
 s.uniforms.rush.value*=1-q;
}
