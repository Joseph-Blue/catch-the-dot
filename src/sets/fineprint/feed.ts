import * as T from 'three';
import {beatTime,clamp} from '../../time';
import type {FrameState} from '../../types';
import type {Studio} from '../vinyl/studio';

// At the end of the stamp stroke the continuous form fills the lens.
// Print the outgoing set without Dot onto a flexible sheet. Its trailing
// edge releases first; Dot is already bouncing on the belt underneath.
export function paperFeed(s:Studio,renderer:T.WebGLRenderer){
 const image=new T.WebGLRenderTarget(1,1,{samples:4});
 const bend={value:0},skew={value:1},shadow={value:new T.Vector4()};
 const paper=new T.Mesh(new T.PlaneGeometry(1,1,48,80),new T.ShaderMaterial({
  uniforms:{page:{value:image.texture},bend,skew,shadow},
  depthFunc:T.AlwaysDepth,side:T.DoubleSide,
  vertexShader:`
   uniform float bend,skew;
   varying vec2 st;
   varying float shade;
   varying vec4 screen;
   void main(){
    st=uv;
    vec3 p=position;
    float curl=smoothstep(0.,.22,bend);
    float height=max(0.,uv.y-.84);
    float arc=height*8.6;
    p.y-=1.32*bend*(.29+.71*sqrt(bend));
    p.y+=curl*(sin(arc)/8.6-height);
    p.y+=skew*curl*p.x*(.095+.08*bend);
    p.z-=curl*(1.-cos(arc))/8.6;
    p.z-=curl*(.02+.015*p.x*p.x)*sin(uv.y*3.14159);
    p.x*=1.+curl*.055;
    shade=1.+curl*(.12*sin(arc*3.)-.36*arc*arc);
    screen=projectionMatrix*modelViewMatrix*vec4(p,1.);
    gl_Position=screen;
   }`,
  fragmentShader:`
   uniform sampler2D page;
   uniform float bend,skew;
   uniform vec4 shadow;
   varying vec2 st;
   varying vec4 screen;
   varying float shade;
   void main(){
    vec2 perforation=vec2(fract(st.x*38.)-.5,(st.y-.955)*21.375);
    if(length(perforation)<.16*smoothstep(.0,.19,bend))discard;
    vec2 d=(.5+.5*screen.xy/screen.w-shadow.xy)*vec2(1.77778,1.)/shadow.z;
    float contact=exp(-dot(d,d*vec2(.93,3.1)))*shadow.w;
    vec3 ink=texture2D(page,st).rgb;
    // Expose the unprinted margin and its pin-feed holes as the form lifts.
    float border=st.y+.105*(st.x-.5)*step(skew,0.);
    float margin=smoothstep(.69,.8,border)*smoothstep(.0,.22,bend);
    vec3 stock=vec3(.983,.919,.705);
    if(abs(st.y-.931)<.002&&fract(st.x*70.)<.68)stock*=.48;
    ink=mix(ink,stock,margin);
    gl_FragColor=vec4(ink*shade*(1.-contact),1.);
    #include <colorspace_fragment>
   }`
 }));
 paper.material.forceSinglePass=true;
 paper.renderOrder=5;paper.frustumCulled=false;paper.visible=false;
 s.world.add(paper);
 let cached=0;
 return {
  // Cache by stroke and frame size, never by the previous playhead position.
  prepare(f:FrameState,stamp:T.Mesh,setup:(state:FrameState)=>void){
   paper.visible=false;
   const end=f.beat>=424?424:408;
   const phase=(f.beat-end)/.79;
   if(phase<0||phase>=1)return false;
   bend.value=phase;skew.value=end===408?-1:1;
   if(cached===end&&image.width===f.width&&image.height===f.height)return true;
   setup({...f,t:beatTime(end)-.0005,beat:end-.001});
   s.camera.aspect=f.aspect;s.camera.updateProjectionMatrix();
   image.setSize(f.width,f.height);
   const prior=renderer.getRenderTarget(),shadows=renderer.shadowMap.enabled;
   stamp.visible=false;
   try{
    renderer.shadowMap.enabled=true;
    renderer.setRenderTarget(image);
    renderer.render(s.world,s.camera);
    cached=end;
   }finally{
    stamp.visible=true;
    renderer.setRenderTarget(prior);
    renderer.shadowMap.enabled=shadows;
   }
   return true;
  },
  release(ball:T.Mesh){
   const c=s.camera;
   c.updateMatrixWorld();
   // Lay down the sheet's depth just behind the ball. The lens then sees
   // the crease itself, with no occlusion contours from the covered belt.
   const distance=-ball.position.clone().applyMatrix4(c.matrixWorldInverse).z;
   const depth=distance+.26;
   const span=2*Math.tan(c.fov*Math.PI/360),height=depth*span;
   paper.quaternion.copy(c.quaternion);
   paper.position.set(0,0,-depth).applyMatrix4(c.matrixWorld);
   paper.scale.set(height*c.aspect,height,height);
   paper.visible=true;
   const p=ball.position.clone().project(c);
   const r=(ball.geometry as T.SphereGeometry).parameters.radius*ball.scale.x/(distance*span);
   shadow.value.set(.5+.5*p.x+.28*r,.5+.5*p.y-.72*r,r,.32*clamp(1.4-ball.position.y));
   s.uniforms.blur.value*=.28+.72*bend.value;
  },
  dispose:()=>image.dispose()
 };
}
