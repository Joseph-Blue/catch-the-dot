import * as T from 'three';
import {foldedLetter} from './airmail';

// The plane cuts a V-shaped opening in the sunset as it banks. Throughout
// the pass the pinball camera is live behind the trailing edge of the wing.
export const inFlight=(beat:number)=>beat>279 && beat<281;
export function makeGlide(renderer:T.WebGLRenderer,width:number,height:number){
 const dusk=new T.FramebufferTexture(width,height);
 dusk.magFilter=dusk.minFilter=T.LinearFilter;
 const pass=new T.Scene(),sky=new T.Scene();
 const view=new T.OrthographicCamera(0,1920,1080,0,1,4000);
 view.position.z=1800;
 const pivot=new T.Group();
 sky.add(pivot);
 const plane=foldedLetter(pivot);
 const lamp=new T.DirectionalLight('#fff4ce',2.42);
 lamp.position.set(-.32,1.5,1.4);
 const edge=new T.DirectionalLight('#ffc09b',1.1);
 edge.position.set(-.5,-1,.3);
 sky.add(lamp,edge,new T.HemisphereLight('#fff9ee','#9eadee',1.39));
 const origin=new T.Vector2(),heading=new T.Vector2();
 const curtain=new T.ShaderMaterial({
  uniforms:{dusk:{value:dusk},origin:{value:origin},heading:{value:heading}},
  transparent:true,depthTest:false,depthWrite:false,
  vertexShader:`varying vec2 st;
   void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`varying vec2 st;
   uniform sampler2D dusk;
   uniform vec2 origin,heading;
   void main(){
    vec2 p=st*vec2(1920.,1080.)-origin;
    float span=abs(dot(p,vec2(-heading.y,heading.x)));
    float d=dot(p,heading)+.44*span;
    // A narrow amber edge carries the sunset into the brass rails.
    float front=smoothstep(-3.,3.,d);
    float crease=1.-smoothstep(2.,11.,abs(d));
    float glint=exp(-.033*abs(d));
    vec3 sunset=texture2D(dusk,st).rgb;
    vec3 col=mix(sunset,vec3(1.,.7,.49),glint*.54);
    col=mix(col,vec3(1.,.94,.76),crease*.80);
    gl_FragColor=vec4(col,max(front,glint));
   }`,
 });
 const sheet=new T.Mesh(new T.PlaneGeometry(2,2),curtain);
 sheet.frustumCulled=false;pass.add(sheet);
 return {
  capture(){renderer.copyFramebufferToTexture(dusk)},
  draw(beat:number){
   const u=beat-280;
   // The banking angle is independent of the speed along the flight path.
   const turn=.24+.14*u;
   origin.set(997+1460*u,598+350*u+104*u*u);
   heading.set(Math.cos(turn),Math.sin(turn));
   pivot.position.set(origin.x,origin.y,0);
   pivot.rotation.z=turn-Math.PI/2;
   plane.rotation.set(.97+.12*Math.cos(3.6*u),0,.22+.44*Math.sin(3.2*u));
   plane.scale.setScalar(180-55*u*u);
   const auto=renderer.autoClear;
   renderer.autoClear=false;
   try{
    renderer.render(pass,view);
    renderer.clearDepth();renderer.render(sky,view);
   }finally{renderer.autoClear=auto}
  },
  dispose(){
   sheet.geometry.dispose();curtain.dispose();dusk.dispose();
   plane.traverse(o=>{
    if(o instanceof T.Mesh){o.geometry.dispose();o.material.dispose()}
   });
  },
 };
}
