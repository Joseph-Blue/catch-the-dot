import * as T from 'three';

export const A = Math.PI*2;
export const V = (x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export const clip = (x:number) => x<0?0:x>1?1:x;
export const lerp = (a:number,b:number,u:number)=>a+(b-a)*u;
export const progress = (a:number,b:number,x:number) => clip((x-a)/(b-a));
export const ease = (a:number,b:number,x:number)=>{const u=progress(a,b,x);return u*u*(3-2*u)};
export function rng(n:number) {
  let seed=n>>>0;
  return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
}

export type Uniforms = Record<string,T.IUniform>;
export function makeUniforms(){
  return {
    epoch:{value:0}, heat:{value:0}, dusk:{value:0}, flight:{value:0}, white:{value:0},
    cloudPan:{value:0}, skyRoll:{value:0}, tempo:{value:0}, pulse:{value:0},
    sun:{value:V()}, jewel:{value:V()},
    boatPlace:{value:V()}, ring:{value:new T.Vector4()}, ring2:{value:new T.Vector4()},
    sunSize:{value:.06}, heart:{value:.4},
    viewSize:{value:new T.Vector2()}, focus:{value:0}, aperture:{value:0}, exposure:{value:1}, edge:{value:0},
    invView:{value:new T.Matrix4()}, invProj:{value:new T.Matrix4()},
    grain:{value:null as T.DataTexture|null}, cloudMap:{value:null as T.Texture|null},
    waterMap:{value:null as T.Texture|null}, waveMap:{value:null as T.Texture|null},
  };
}
export type Atmosphere=ReturnType<typeof makeUniforms>;
export const params=`
uniform float epoch,heat,dusk,flight,white,cloudPan,skyRoll,tempo,pulse;
uniform vec3 sun,jewel,boatPlace;
uniform float sunSize,heart;
uniform vec4 ring,ring2;
uniform mat4 invView,invProj;
uniform vec2 viewSize;
uniform float focus,aperture,exposure,edge;
uniform sampler2D grain,cloudMap,waterMap,waveMap;
const float PI=3.1415926535;
const float TAU=6.283185307;
float sat(float v){return clamp(v,0.,1.);}
float sq(float x){return x*x;}
vec2 turn(vec2 p,float a){float s=sin(a),c=cos(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
float gnoise(vec2 p){return texture2D(grain,p*(1./256.)).r;}
vec3 sunset(){
  return mix(mix(vec3(1.09,.58,.37),vec3(1.25,.78,.39),heat),vec3(.93,.41,.53),dusk);
}
vec3 shade(){
  return mix(mix(vec3(.067,.045,.24),vec3(.123,.098,.41),heat),vec3(.016,.024,.114),dusk);
}
vec3 skyLight(){
  return mix(mix(vec3(.42,.37,.73),vec3(.34,.39,.83),heat),vec3(.125,.18,.44),dusk);
}
vec3 haze(){
  return mix(mix(vec3(.86,.52,.7),vec3(1.,.68,.72),heat),vec3(.56,.27,.57),dusk);
}
`;
export const screen=`
varying vec2 vUv;
void main(){
  gl_Position=vec4(position.xy,1.,1.);
  vUv=uv;
}
`;
export function quad(fragmentShader:string,uniforms:Uniforms) {
  const mat=new T.ShaderMaterial({vertexShader:screen,fragmentShader,uniforms,depthTest:false,depthWrite:false});
  const mesh=new T.Mesh(new T.PlaneGeometry(2,2),mat);
  mesh.frustumCulled=false;
  return mesh;
}
export function free(root:T.Object3D){
  const mats = new Set<T.Material>();
  const geos = new Set<T.BufferGeometry>();
  root.traverse(node=>{
    if (node instanceof T.Mesh || node instanceof T.Points || node instanceof T.Line){
      geos.add(node.geometry);
      if(node instanceof T.InstancedMesh)node.dispose();
      if(Array.isArray(node.material)) node.material.forEach(m=>mats.add(m));
      else mats.add(node.material);
    }
  });
  geos.forEach(g=>g.dispose());
  mats.forEach(m=>m.dispose());
}
export function target(w:number,h:number,depth=false, samples=0, hdr=true){
  return new T.WebGLRenderTarget(w,h,{
    type:hdr?T.HalfFloatType:T.UnsignedByteType,
    depthBuffer:depth, stencilBuffer:false, samples
  });
}
