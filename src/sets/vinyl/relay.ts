import * as T from 'three';
import {carryDot} from './change';
import {smooth, ramp} from '../../time';
import type {FrameState, Orchestra} from '../../types';
import type {Studio} from './studio';

export const boothIn=159.66, grooveOut=190.73, drumsReady=191.87, hornIn=203;

// Rotate the light tent between the two camera bases as well. Otherwise
// the softboxes jump from one side of the lacquer to the other at the cut.
export function drawRelay(s:Studio,renderer:T.WebGLRenderer,f:FrameState,dot:T.Mesh,plate:Orchestra,amount:number){
  const tent=s.world.environmentRotation.clone(),axis=dot.quaternion.clone();
  const key=s.key.position.clone(),rim=s.rim.position.clone();
  const relative=s.camera.quaternion.clone().multiply(plate.rotation.clone().invert());
  const rotation=new T.Quaternion().slerp(relative,amount);
  try{
    dot.quaternion.premultiply(rotation);
    s.world.environmentRotation.setFromQuaternion(rotation);
    s.key.position.applyQuaternion(rotation);
    s.rim.position.applyQuaternion(rotation);
    s.draw(renderer,f);
  }finally{
    dot.quaternion.copy(axis);
    s.world.environmentRotation.copy(tent);
    s.key.position.copy(key);s.rim.position.copy(rim);
  }
}

// The spindle opens in the plane of the turning record. Project the live
// percussion camera into the aperture; its rim follows the record in 3D.
export function spindleGate(s:Studio){
  const uniforms={stage:{value:null as T.Texture|null},rim:{value:0},spin:{value:0},rush:{value:0},plane:{value:0}};
  const disc=new T.Mesh(new T.CircleGeometry(1,192).rotateX(-Math.PI/2),new T.ShaderMaterial({
    uniforms,depthFunc:T.AlwaysDepth,
    vertexShader:`
      uniform float plane;
      varying vec2 v;void main(){
        v=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        // Keep the through-view free of silhouettes from the old depth buffer.
        gl_Position.z=gl_Position.w*plane;
      }`,
    fragmentShader:`
      uniform sampler2D stage;
      uniform float rim,spin,rush;
      varying vec2 v;
      void main(){
        vec2 p=gl_FragCoord.xy/vec2(textureSize(stage,0))-.5;
        p/=1.-.018*rush;
        vec3 c=texture2D(stage,p+.5).rgb;
        // The view has already passed through a lens; undo its falloff.
        c=(c+.006)/(1.04*(1.044-.285*dot(p,p)));
        float d=(1.-length(v))*rim;
        float aa=max(.0001,fwidth(d));
        float a=atan(v.y,v.x);
        float light=.5+.5*cos(3.*a-1.2);
        float ticks=step(.75,cos((a-spin)*60.));
        float shine=pow(light,8.);
        vec3 gold=mix(vec3(.52,.16,.009),vec3(1.,.87,.36),light);
        vec3 rimColor=gold*(.85+.43*sin(230.*d))+shine*.65;
        if(d<.026) rimColor=vec3(.022,.009,.023);
        else if(d<.11)rimColor=mix(vec3(.64,.033,.014),vec3(.995,.94,.72),ticks);
        else if(d>.165)rimColor=vec3(.013,.012,.028);
        c*=.62+.38*smoothstep(.18,.244,d);
        gl_FragColor=vec4(mix(rimColor,c,smoothstep(.18-aa,.18+aa,d)),1.);
      }`
  }));
  disc.position.y=.017;
  disc.renderOrder=5;disc.visible=false;
  s.world.add(disc);
  return {
    clear(){disc.visible=false},
    open(f:FrameState,dot:T.Mesh,rear:Orchestra){
      const b=f.beat,t=ramp(grooveOut,192,b);
      const q=smooth(191.29,drumsReady,b);
      carryDot(s,dot,rear,q);
      const radius=6.95*t*t*(1.57-.57*t)+2*smooth(.63,.94,t);
      const e=s.camera.projectionMatrix.elements;
      uniforms.plane.value=-e[10]+e[14]/(s.uniforms.focal.value+.6);
      disc.scale.setScalar(radius);
      disc.visible=true;
      uniforms.stage.value=rear.image;
      uniforms.rim.value=radius;
      uniforms.spin.value=-3.52*f.local;
      uniforms.rush.value=s.uniforms.rush.value;
      dot.renderOrder=6;
    }
  };
}
