import * as T from 'three';
import {makeCanvas} from '../preview';
import type {FrameState} from '../types';
export function finish(renderer:T.WebGLRenderer,width:number,height:number){
 const frame=new T.FramebufferTexture(width,height);frame.magFilter=frame.minFilter=T.LinearFilter;
 const overlay=makeCanvas();overlay.width=width;overlay.height=height;
 const c=overlay.getContext('2d',{alpha:true,willReadFrequently:false})!;
 const layer=new T.CanvasTexture(overlay);layer.minFilter=layer.magFilter=T.LinearFilter;layer.generateMipmaps=false;
 const view=new T.OrthographicCamera(-1,1,1,-1,0,2);
 const scene=new T.Scene();
 const uniforms={raw:{value:frame},title:{value:layer},stamp:{value:0},seed:{value:0},solo:{value:false},signoff:{value:false},opacity:{value:1},bare:{value:false}};
 const pass=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,
 vertexShader:`varying vec2 st;
 void main(){st=uv; gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`precision highp float;
 varying vec2 st;
 uniform sampler2D raw,title;
 uniform float stamp,seed,opacity;
 uniform bool solo,bare,signoff;
 float noise(vec2 s){
  return fract(52.982153*fract(dot(s+seed,vec2(.06711056,.00583715))));
 }
 void main(){
  vec2 v=st-.5;
  float r=dot(v,v);
  vec3 col=vec3(0.);
  if(!solo){
   vec2 d=v*r*.0021;
   col=vec3(texture2D(raw,st+d).r,texture2D(raw,st).g,texture2D(raw,st-d).b);
  }
  vec4 text=bare?vec4(0.):texture2D(title,st);
  if(!bare&&!signoff)col=mix(col,text.rgb,text.a);
  col*=1.-.14*r*r;
  float grain=(noise(gl_FragCoord.xy)+noise(gl_FragCoord.yx*vec2(1.5,2.)) - 1.);
  col+=grain*.026;
  col=mix(col,vec3(1.,.954,.833),stamp);
  col*=opacity;
  if(signoff)col=mix(col,text.rgb,text.a);
  gl_FragColor=vec4(col,1.);
 }`});
 const plane=new T.PlaneGeometry(2,2);scene.add(new T.Mesh(plane,pass));
 return {c,
  clear(){c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,width,height);c.setTransform(width/1920,0,0,height/1080,0,0);c.save()},
  render(f:FrameState,solo:boolean,bare:boolean,stamp=0,opacity=1,signoff=false){
   c.restore();if(!solo)renderer.copyFramebufferToTexture(frame);
   uniforms.signoff.value=signoff;
   uniforms.solo.value=solo;uniforms.bare.value=bare;uniforms.seed.value=Math.floor(f.t*25)*19.124%61;uniforms.stamp.value=stamp;uniforms.opacity.value=opacity;
   if(!bare)layer.needsUpdate=true;renderer.render(scene,view)
  },
  dispose(){plane.dispose();pass.dispose();frame.dispose();layer.dispose()}
 }
}
