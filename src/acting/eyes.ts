import * as T from 'three';
import type {FrameState} from '../types';
import {perform} from './index';
import type {Pose} from './pose';

// Paint into the lacquer before grading, lens effects and water reflections.
// The tangent basis belongs to the taking camera, including on the mirror pass.
const faceProgram=/*glsl*/`
varying vec3 vFace;
uniform vec4 glance, expression;
float ink(float sdf, float aa) { return 1.-smoothstep(-aa,aa,sdf); }
vec3 portrait(vec3 lacquer){
 vec3 n=normalize(vFace);
 vec2 gaze=glance.xy;
 vec2 xy=n.xy;
 float aa=clamp(.54*length(fwidth(xy)),.00015,.069);
 // The eyes turn as a pair on the red surface. The far eye foreshortens.
 xy-=vec2(gaze.x*.212,.081+gaze.y*.196);
 float side=xy.x<0.?-1.:1.;
 float farEye=side*gaze.x;
 float slant=glance.w;
 float blink=glance.z;
 float smile=expression.x;
 float pinch=expression.y;
 float shut=max(smile,pinch);
 float eyelid=clamp((1.-blink)*1.42,0.,1.);
 vec2 p=xy-vec2(.311*side,.038*side*gaze.x-.012*abs(slant));
 p.x/=1.-farEye*.117;
 p.y-=slant*p.x*side*.42*(1.-shut);
 float w=.207+.018*smoothstep(.019,.048,aa);
 float h=w*(1.10*max(blink,.035));
 vec2 q=p/vec2(w,h);
 float oval=(length(q)-1.)*min(w,h);
 // Natural blink blends into a curved closed lid. Happiness and impact
 // reshape it into a crescent and a pinched chevron respectively.
 float u=p.x/.154;
 float bend=mix(-.033*(1.-u*u),.079-.118*u*u,smile);
 float lid=length(vec2(max(0.,abs(p.x)-.157),p.y-bend))-(.033+smile*.015);
 vec2 corner=vec2(side*p.x+.112,abs(p.y));
 vec2 arm=vec2(.251,.137);
 float crimp=length(corner-arm*clamp(dot(corner,arm)/dot(arm,arm),0.,1.))-.047;
 float a=max(shut,smoothstep(.49,.967,eyelid));
 float shape=mix(oval,mix(lid,crimp,pinch),a);
 // Cut a sloped upper edge when concentrating or looking worried.
 shape=max(shape,(p.y-h*(1.09-.61*abs(slant))+abs(slant)*p.x*p.x*.25)*(1.-a)-a*.45);
 float mask=ink(shape,aa)*smoothstep(.12,.45,n.z)*expression.w;
 float glint=expression.z;
 float accent=(1.-a)*smoothstep(.16,.78,blink);
 vec2 spec=p-vec2(-.060,.075*blink)-gaze*vec2(.054,.032);
 float key=ink(length(spec)-.061*glint,aa);
 float rim=ink(length(p-vec2(.074,-.087*blink))-.027*glint,aa);
 vec3 c=vec3(.005,.004,.012);
 c+=accent*vec3(.023,.015,.031)*(1.-smoothstep(-.2,.02,p.y))*(1.-smoothstep(.68,1.,length(q)));
 c+=accent*vec3(.051,.045,.066)*exp2(-83.*dot(spec,spec));
 c+=accent*(key*vec3(1.6,1.52,1.4)+rim*vec3(.65,.78,1.07));
 float lip=ink(abs(shape-.007)-.004,aa)*smoothstep(.0,.52,n.z)*expression.w;
 return mix(lacquer*(1.-.24*lip),c,mask);
}
`;

export function cast(material:T.Material) {
 const basis=new T.Matrix3(),glance=new T.Vector4(),expression=new T.Vector4();
 const sea=material instanceof T.ShaderMaterial;
 material.customProgramCacheKey=()=>sea?'moon-eyes':'enamel-eyes';
 material.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,{basis:{value:basis},glance:{value:glance},expression:{value:expression}});
  shader.vertexShader='uniform mat3 basis; varying vec3 vFace;\n'+shader.vertexShader.replace(/void main\s*\(\s*\)\s*\{/,
    'void main(){\n vFace=basis*(mat3(modelMatrix)*position);');
  shader.fragmentShader=faceProgram+'\n'+(sea
   ?shader.fragmentShader.replace('gl_FragColor=vec4(col,1.);','gl_FragColor=vec4(portrait(col),1.);')
   :shader.fragmentShader.replace('#include <opaque_fragment>','outgoingLight=portrait(outgoingLight);\n#include <opaque_fragment>'));
 };
 const pos=new T.Vector3(),z=pos.clone(),x=pos.clone(),y=pos.clone(),sc=pos.clone();
 const old=new Map<T.Mesh,T.Vector3>();
 function apply(world:T.Scene,cam:T.PerspectiveCamera,f:FrameState,override?:Partial<Pose>){
   const p=Object.assign(perform(f.t,f.beat),override);
   expression.set(p.smile,p.squeeze,p.glint,0);
   glance.set(p.x,p.y,p.open,p.tilt);
   cam.updateMatrixWorld(true);
   world.traverseVisible(o=>{
    if(!(o instanceof T.Mesh)||o.material!==material||o.scale.x<.00001)return;
    if(!(o.geometry instanceof T.SphereGeometry)||o.geometry.parameters.thetaLength<3.14||o.userData.faceless)return;
    old.set(o,o.scale.clone());
    const stretch=T.MathUtils.clamp(p.stretch,.77,1.24),bulge=1/Math.sqrt(stretch);
    o.scale.multiply(sc.set(bulge,stretch,bulge));
    o.updateWorldMatrix(true,false);
    pos.setFromMatrixPosition(o.matrixWorld);
    z.subVectors(cam.position,pos);
    const rad=o.geometry.parameters.radius*sc.setFromMatrixScale(o.matrixWorld).length()/Math.sqrt(3);
    const ratio=rad/z.length();
    z.normalize();
    y.setFromMatrixColumn(cam.matrixWorld,1);
    x.crossVectors(y,z).normalize();
    y.crossVectors(z,x);
    basis.set(x.x,x.y,x.z,y.x,y.y,y.z,z.x,z.y,z.z);
    expression.w=1-T.MathUtils.smoothstep(ratio,.39,.71);
   });
 }
 function restore(){
   for(const [m,scale] of old)m.scale.copy(scale);
   old.clear();
 }
 return {apply,restore};
}
