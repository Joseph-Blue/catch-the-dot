import * as T from 'three';
import {smooth} from '../../time';
import type {FrameState,Orchestra} from '../../types';
import {carryDot} from '../vinyl/change';
import {drawRelay} from '../vinyl/relay';
import type {Studio} from '../vinyl/studio';

// The two halves of the gate already form a circular aperture. The rail
// camera shows through it, with just one physical ball between both sets.
export function goldGate(s:Studio){
 const uniforms={rail:{value:null as T.Texture|null},plane:{value:0},rush:{value:0}};
 const lens=new T.Mesh(new T.CircleGeometry(1,192),new T.ShaderMaterial({
  uniforms,depthFunc:T.AlwaysDepth,
  vertexShader:`
   uniform float plane;
   void main(){
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    gl_Position.z=plane*gl_Position.w;
   }`,
  fragmentShader:`
   uniform sampler2D rail;
   uniform float rush;
   void main(){
    vec2 p=(gl_FragCoord.xy/vec2(textureSize(rail,0))-.5)/(1.-.018*rush);
    // The chase was photographed through the studio lens already.
    vec3 c=texture2D(rail,p+.5).rgb;
    gl_FragColor=vec4((c+.006)/(1.04*(1.044-.285*dot(p,p))),1.);
   }`
 }));
 lens.visible=false;lens.renderOrder=5;s.world.add(lens);
 return (renderer:T.WebGLRenderer,f:FrameState,ball:T.Mesh,rail:Orchestra)=>{
  const amount=smooth(139.5,140.36,f.beat);
  const background=s.world.background,order=ball.renderOrder,shadow=ball.receiveShadow;
  try{
   carryDot(s,ball,rail,amount);
   s.world.background=background;
   const z=s.camera.position.z,e=s.camera.projectionMatrix.elements;
   // Project the inner tangent of the chrome torus onto the gate plane.
   const angle=Math.atan2(1.136,z)-Math.asin(.108/Math.hypot(z,1.136));
   lens.scale.setScalar(z*Math.tan(angle)*smooth(139.48,140.24,f.beat));
   uniforms.plane.value=-e[10]+e[14]/(s.uniforms.focal.value+.6);
   uniforms.rail.value=rail.image;
   uniforms.rush.value=s.uniforms.rush.value;
   lens.visible=true;
   // The outgoing buildings must not shadow the traveller inside the gate.
   ball.renderOrder=6;ball.receiveShadow=false;
   drawRelay(s,renderer,f,ball,rail,amount);
  }finally{
   s.world.background=background;
   lens.visible=false;ball.renderOrder=order;ball.receiveShadow=shadow;
  }
 };
}
