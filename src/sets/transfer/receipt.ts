import * as T from 'three';
import {arc,lerp,smooth} from '../../time';
import type {FrameState} from '../../types';
import {box,flat,group,mesh,Studio,weld} from '../vinyl/studio';

// The flight is a live window on the CRT. Unfold it from the outgoing
// paper, then minimize it back onto the desk after both checks.
export function receipt(s:Studio,renderer:T.WebGLRenderer){
 // Keep the lower rim above the CRT lyric through beat 243.97. At that
 // point the sung line moves into the foreground and the window can fill.
 const openBeat=243.49,fullBeat=244.47,start=104.64,end=105.02;
 const target=new T.WebGLRenderTarget(1,1,{samples:4,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
 const frame=group(s.world),rim=group(frame);
 const nickel=flat('#ccd3d6'),blue=flat('#123999'),light=flat('#f8fcff'),ink=flat('#121333');
 box(rim,ink,[.055,.29,-.18],[16.61,10.18,.22],.04);
 box(rim,nickel,[0,.35,-.105],[16.52,10.17,.16],.035);
 box(rim,light,[-8.20,.35,-.006],[.10,10.10,.046],0);
 box(rim,light,[0,5.38,-.006],[16.43,.087,.046],0);
 box(rim,blue,[0,4.96,.006],[16.11,.63,.08],.012);
 for(const i of [-1,1])box(rim,light,[-7.60+i*.065,4.96+i*.065,.09+i*.02],[.28,.33,.035],.008);
 box(rim,ink,[7.62,4.93,.07],[.55,.51,.07],0);
 box(rim,nickel,[7.59,4.96,.12],[.55,.51,.06],0);
 box(rim,ink,[7.59,4.84,.17],[.30,.06,.05],0);
 weld(rim);
 mesh(frame,new T.PlaneGeometry(16,9),new T.MeshBasicMaterial({map:target.texture}));
 frame.traverse(o=>{o.castShadow=o.receiveShadow=false});
 const cam=s.camera,originalKey=s.key.position.clone(),originalRim=s.rim.position.clone();
 const flightView=new T.Quaternion(),identity=new T.Quaternion();
 const focal=()=>540/Math.tan(cam.fov*Math.PI/360);
 function project(ball:T.Mesh){
  cam.updateMatrixWorld();
  const pos=ball.getWorldPosition(new T.Vector3()).applyMatrix4(cam.matrixWorldInverse);
  const d=-pos.z;
  pos.applyMatrix4(cam.projectionMatrix);
  const r=(ball.geometry as T.SphereGeometry).parameters.radius*ball.getWorldScale(new T.Vector3()).x;
  return {x:960*pos.x,y:540*pos.y,r:r*focal()/d,d,rush:s.uniforms.rush.value};
 }
 let flight:ReturnType<typeof project>;
 return {
  begin(f:FrameState){
   frame.visible=false;
   s.key.position.copy(originalKey);s.rim.position.copy(originalRim);
   s.world.environmentRotation.set(0,0,0);
   if(f.beat>openBeat&&f.beat<fullBeat)return {opening:true,v:1-smooth(openBeat,fullBeat,f.beat)};
   if(f.t>start&&f.t<end)return {opening:false,v:smooth(start,end,f.t)};
  },
  capture(f:FrameState,ball:T.Mesh){
   flight=project(ball);
   flightView.copy(cam.quaternion).invert();
   target.setSize(f.width,f.height);
   const prior=renderer.getRenderTarget(),shadows=renderer.shadowMap.enabled;
   ball.visible=false;
   try{
    renderer.shadowMap.enabled=true;
    renderer.setRenderTarget(target);
    renderer.render(s.world,cam);
   }finally{
    renderer.setRenderTarget(prior);
    renderer.shadowMap.enabled=shadows;
    ball.visible=true;
   }
  },
  compose(ball:T.Mesh,{opening,v}:{opening:boolean,v:number}){
   const desk=project(ball);
   const turn=arc(v),k=(1-v)**1.4;
   const unproject=(x:number,y:number,d:number)=>cam.localToWorld(new T.Vector3(x*d/focal(),y*d/focal(),-d));
   frame.visible=true;
   frame.position.copy(unproject(v*desk.x,v*(desk.y-60),6.2));
   frame.scale.setScalar(120*k*6.2/focal());
   frame.quaternion.copy(cam.quaternion);
   frame.rotateZ(-.105*turn);frame.rotateY(.17*turn);frame.rotateX(.11*turn);
   // Project both live paths to the same screen plane before blending. This
   // keeps the landing in register even as the sheet oscillates at 99%.
   // On entry, pull Dot in front before the growing title bar reaches it.
   const d=lerp(5,desk.d,smooth(opening?.86:.8,1,v));
   const pos=unproject(lerp(flight.x,desk.x,v),lerp(flight.y,desk.y,v)-26*turn,d);
   ball.position.copy(ball.parent!.worldToLocal(pos));
   ball.scale.multiplyScalar(lerp(flight.r,desk.r,v)*d/(desk.r*desk.d));
   // Keep the overhead highlights as Dot clears the rim, then let the
   // light rotate into the orientation of the desktop camera.
   const turnLight=cam.quaternion.clone().multiply(flightView).slerp(identity,smooth(0,.52,v));
   s.key.position.applyQuaternion(turnLight);s.rim.position.applyQuaternion(turnLight);
   s.world.environmentRotation.setFromQuaternion(turnLight);
   if(opening)s.uniforms.rush.value=lerp(flight.rush,desk.rush,smooth(.02,.5,v));
   s.uniforms.focal.value=lerp(6.2,s.uniforms.focal.value,smooth(opening?.8:.1,1,v));
  },
  dispose(){target.dispose()}
 };
}
