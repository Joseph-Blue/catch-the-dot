import * as T from 'three';
import {arc, lerp, ramp, smooth} from '../../time';
import type {Studio} from '../vinyl/studio';
import {strokes} from './strike';

export const release=strokes[3].beat+strokes[3].release;
export const openKey=3.09;

// The echo around the Send switch opens into a window. Its contents
// have the reply camera's perspective even while the rim is still on the key.
export function messageWindow(stage:T.Group,send:{x:number,y:number,w:number,h:number}){
 const uniforms={
  reply:{value:null as T.Texture|null},size:{value:new T.Vector2()},
  span:{value:new T.Vector2()},rim:{value:.1}
 };
 const material=new T.ShaderMaterial({
  uniforms,
  vertexShader:`varying vec2 st;
   void main(){st=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 st;
   uniform vec2 span,size;
   uniform float rim;
   uniform sampler2D reply;
   void main(){
    float r=min(.66*span.y*.5,2.4*rim);
    vec2 q=abs(st*span)-span*.5+r;
    float depth=r-length(max(q,0.))-min(max(q.x,q.y),0.);
    if(depth<0.)discard;
    float edge=depth/rim;
    vec3 scene=texture2D(reply,gl_FragCoord.xy/size).rgb;
    float aa=clamp(fwidth(edge),.002,.24);
    vec3 cyan=vec3(.077,.948,.946);
    vec3 gold=vec3(1.,.59,.034);
    vec3 frame=mix(gold,cyan,smoothstep(.41-aa,.41+aa,edge));
    frame*=.62+.36*smoothstep(.01,.19,edge)-.54*smoothstep(.72,1.,edge);
    frame+=vec3(.45,.38,.21)*exp(-420.*pow(abs(edge-.18),2.));
    frame*=1.-.89*(1.-smoothstep(.043,.088,abs(edge-.41)));
    gl_FragColor=vec4(mix(frame,scene,smoothstep(1.-aa,1.+aa,edge)),1.);
    #include <colorspace_fragment>
   }`,
 });
 const portal=new T.Mesh(new T.PlaneGeometry(1,1),material);
 portal.position.set(send.x,send.y,.826);
 stage.add(portal);
 return (beat:number,backdrop:T.Scene['background'])=>{
  portal.visible=beat>openKey && backdrop instanceof T.Texture;
  if(!(backdrop instanceof T.Texture)||!portal.visible)return;
  const u=ramp(openKey,3.78,beat),v=smooth(0,1,u);
  const aperture=smooth(0,.24,u);
  const w=send.w*aperture+20*v*v, h=send.h*aperture+18*v*v;
  portal.scale.set(w,h,1);
  portal.position.z=.826+.32*v;
  uniforms.span.value.set(w,h);
  uniforms.rim.value=.112+.172*v;
  uniforms.reply.value=backdrop;
  const {width,height}=backdrop.image as {width:number,height:number};
  uniforms.size.value.set(width,height);
 };
}

// A single projected arc crosses the moving cameras. Blend to the native
// trajectory as the cursor arrives, retaining the existing eye performance.
export function sendFlight(s:Studio,ball:T.Mesh,b:number){
 if(b<=release||b>=4.27)return;
 const cam=s.camera;
 cam.updateMatrixWorld();
 const u=ramp(release,4.27,b);
 const x=-.034+.861*smooth(release,4.2,b);
 const y=-.198+.447*u+u*(1-u)*(2.48-3.88*u)+.121*arc(u)**2;
 const atKeyboard=b<3.8;
 const mix=smooth(release,2.974,b)*(1-smooth(4.14,4.27,b));
 const depth=atKeyboard?3.98-.23*u:7.1;
 const r=.182+.12*(1-u)**2;
 const lens=cam.projectionMatrix.elements[5];
 const center=new T.Vector3(x*cam.aspect,y,-lens).multiplyScalar(depth/lens);
 cam.localToWorld(center);
 ball.parent!.worldToLocal(center);
 ball.position.lerp(center,mix);
 const size=depth*r/(lens*(ball.geometry as T.SphereGeometry).parameters.radius);
 ball.scale.lerp(new T.Vector3(size,size,size),mix);
 if(atKeyboard){
  s.uniforms.focal.value=lerp(s.uniforms.focal.value,depth,mix);
  s.uniforms.blur.value*=1-smooth(3.31,3.78,b);
 }
}
