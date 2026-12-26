import * as T from 'three';
import {lerp,smooth} from '../../time';
import type {FrameState} from '../../types';
import type {Studio} from '../vinyl/studio';

// The rotating drums and the concertina are movable fronts of the press.
// Shoot their moving geometry with its own lens, leaving the apertures
// transparent so the first die can start its descent before the downbeat.
export function pressFront(s:Studio,renderer:T.WebGLRenderer){
 const image=new T.WebGLRenderTarget(1,1,{samples:4});
 const plate=new T.Mesh(new T.PlaneGeometry(1,1),
   new T.MeshBasicMaterial({map:image.texture,alphaTest:.5,depthFunc:T.AlwaysDepth}));
 plate.frustumCulled=false;
 plate.renderOrder=5;
 plate.visible=false;
 s.world.add(plate);
 // The last printed length of the belt runs between the real rollers.
 // Reproject it at the back of the throat so the nearer cylinders mask it.
 const stock=new T.Mesh(new T.PlaneGeometry(18,1),new T.ShaderMaterial({
   transparent:true,
   uniforms:{ink:{value:image.texture},exposure:{value:1}},
   vertexShader:`
    varying vec4 screen;
    void main(){
      screen=projectionMatrix*modelViewMatrix*vec4(position,1.);
      gl_Position=screen;
    }`,
   fragmentShader:`
    varying vec4 screen;
    uniform sampler2D ink;
    uniform float exposure;
    void main(){
      vec2 st=.5+.5*screen.xy/screen.w;
      vec3 scene=texture2D(ink,st).rgb;
      gl_FragColor=vec4(scene,exposure);
      #include <colorspace_fragment>
    }`
 }));
 stock.visible=false;
 s.world.add(stock);
 const camera=s.camera;
 function project(ball:T.Mesh){
   camera.updateMatrixWorld();
   const p=ball.getWorldPosition(new T.Vector3()).applyMatrix4(camera.matrixWorldInverse);
   const depth=-p.z,span=depth*Math.tan(camera.fov*Math.PI/360);
   const size=(ball.geometry as T.SphereGeometry).parameters.radius/span;
   return {p:p.applyMatrix4(camera.projectionMatrix),radius:ball.scale.clone().multiplyScalar(size),depth};
 }
 return {
  clear(){plate.visible=false;stock.visible=false},
  capture(f:FrameState,ball:T.Mesh,peel?:T.Plane){
    image.setSize(f.width,f.height);
    const target=renderer.getRenderTarget(),shadows=renderer.shadowMap.enabled;
    const background=s.world.background,alpha=renderer.getClearAlpha();
    const clipping=renderer.localClippingEnabled,planes=renderer.clippingPlanes;
    ball.visible=false;
    try{
      s.world.background=null;
      renderer.setClearAlpha(0);
      renderer.localClippingEnabled=true;
      if(peel)renderer.clippingPlanes=[peel];
      renderer.shadowMap.enabled=true;
      renderer.setRenderTarget(image);
      renderer.render(s.world,camera);
      return project(ball);
    }finally{
      ball.visible=true;
      s.world.background=background;
      renderer.setClearAlpha(alpha);
      renderer.localClippingEnabled=clipping;
      renderer.clippingPlanes=planes;
      renderer.setRenderTarget(target);
      renderer.shadowMap.enabled=shadows;
    }
  },
  // Only one ball is drawn. Let it keep falling through both lenses and
  // meet the new rig at its exact size, position and squash on impact.
  drop(ball:T.Mesh,from:ReturnType<typeof project>,phase:number,slot=false){
    const to=project(ball),p=from.p.lerp(to.p,smooth(slot ? .55 : .7,1,phase));
    const depth=to.depth-1.6*(1-phase);
    const span=depth*Math.tan(camera.fov*Math.PI/360);
    ball.position.set(p.x*span*camera.aspect,p.y*span,-depth).applyMatrix4(camera.matrixWorld);
    const size=span/(ball.geometry as T.SphereGeometry).parameters.radius;
    ball.scale.copy(from.radius).lerp(to.radius,smooth(.12,.98,phase)).multiplyScalar(size);
    if(slot)return;
    const d=depth+.47,w=2*span*d/depth;
    plate.position.set(0,0,-d).applyMatrix4(camera.matrixWorld);
    plate.quaternion.copy(camera.quaternion);
    plate.scale.set(w*camera.aspect,w,1);
    plate.visible=true;
    s.uniforms.blur.value*=lerp(.23,1,phase);
  },
  close(axles:T.Group[],t:number){
    const [bottom,top]=axles;
    stock.visible=true;
    stock.scale.y=top.position.y-bottom.position.y;
    stock.position.set(0,(top.position.y+bottom.position.y)/2,.005-.62*(1-smooth(0,.22,t)));
    const light=1-smooth(-.08,.22,t);
    stock.material.uniforms.exposure.value=light*light;
  },
  dispose:()=>image.dispose()
 };
}
