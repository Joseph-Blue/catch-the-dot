import {cast} from '../../acting/eyes';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import type {FrameState} from '../../types';
import {makeCanvas,isPreview} from '../../preview';

export type XYZ = [number, number, number];
export type XY = [number, number];
export type Material = T.Material;
export const TAU = Math.PI * 2, PI = Math.PI;
export const {sin, cos, exp, sqrt, abs, pow, max, min, floor} = Math;
export const sat = (n: number) => Math.max(0, Math.min(1, n));
export const frac = (n: number) => n - Math.floor(n);
export const range = (t:number, start:number,end:number) => sat((t-start)/(end-start));
export const mix = (a:number,b:number,x:number) => a+(b-a)*x;
export const smooth = (n:number) => n*n*(3-2*n);
export const ease = (n:number) => 1-(1-n)**3;
export const lerp3 = (a:XYZ,b:XYZ,v:number):XYZ => [mix(a[0],b[0],v),mix(a[1],b[1],v),mix(a[2],b[2],v)];
export const V = (...v:XYZ) => new T.Vector3(...v);
export const palette = {milk:'#fff3cf', ink:'#15131e', red:'#ff3117', blue:'#1c35fe', yellow:'#ffda24', gold:'#ffb433', mint:'#33efce', pink:'#ff95bc'};
export const {milk,ink,red,blue,yellow,mint,pink} = palette;
export const seed = (k:number) => frac(sin(k*13.236+4.1)*9321.2178);
export function group(parent:T.Object3D,x=0,y=0,z=0){
  const g = new T.Group();
  g.position.set(x,y,z);
  parent.add(g); return g;
}
export function mesh(parent:T.Object3D,geometry:T.BufferGeometry,mat:Material,x=0,y=0,z=0){
  const obj = new T.Mesh(geometry,mat);
  obj.castShadow=true; obj.receiveShadow=true; obj.position.set(x,y,z);
  parent.add(obj); return obj;
}
export function box(g:T.Object3D,m:Material,p:XYZ,d:XYZ,r=.02,s=2){
  return mesh(g, r>0?new RoundedBoxGeometry(...d,s,r):new T.BoxGeometry(...d),m,...p);
}
export function cylinder(g:T.Object3D,m:Material,p:XYZ,r:number,h:number,s=64){
  return mesh(g,new T.CylinderGeometry(r,r,h,s),m,...p);
}
export function circle(g:T.Object3D,m:Material,p:XYZ,r:number,s=96){
  const o=mesh(g,new T.CircleGeometry(r,s).rotateX(-PI/2),m,...p);
  o.castShadow=false;
  return o;
}
export function ring(g:T.Object3D,m:Material,p:XYZ,r:number,w:number,s=80,c=10,arc=TAU){
  return mesh(g,new T.TorusGeometry(r,w,c,s,arc).rotateX(-PI/2),m,...p);
}
export function dome(g:T.Object3D,m:Material,p:XYZ,r:number,s=48){
  return mesh(g,new T.SphereGeometry(r,s,s/2),m,...p);
}
export function turn(g:T.Object3D,m:Material,x:number,z:number,points:XY[],s=96){
  return mesh(g,new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),s),m,x,0,z);
}
export function tube(g:T.Object3D,m:Material,points:XYZ[],r:number,res=38,s=12,closed=false){
  return mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p=>V(...p)),closed),res,r,s,closed),m);
}
export function paint(color:string,roughness=.3,metalness=.01){
  return new T.MeshStandardMaterial({color,roughness,metalness});
}
export function flat(color:string){
  return new T.MeshBasicMaterial({color});
}
export function texture(size:number,draw:(ctx:CanvasRenderingContext2D)=>void,h=size){
  const plane=makeCanvas();
  plane.width=size; plane.height=h;
  const c=plane.getContext('2d')!;
  c.scale(size/1000,h/1000);
  draw(c);
  const map=new T.CanvasTexture(plane);
  map.anisotropy=8;
  map.colorSpace=T.SRGBColorSpace;
  return map;
}
export function print(map:T.Texture,color='#ffffff',roughness=.52){
  const m=paint(color,roughness,0);
  m.map=map; return m;
}
export function paper(c:CanvasRenderingContext2D,color:string){
  c.fillStyle=color; c.fillRect(0,0,1000,1000);
}
export function annulus(c:CanvasRenderingContext2D,color:string,r:number,w:number,x=500,y=500){
  c.strokeStyle=color; c.lineWidth=w;
  c.beginPath(); c.arc(x,y,r,0,TAU); c.stroke();
}
export function text(c:CanvasRenderingContext2D, str:string, px:number, color:string,x:number,y:number,weight=900){
  c.textAlign='center'; c.textBaseline='middle';
  c.font=weight+' '+px+'px "Noto Sans CJK SC",Block,sans-serif';
  c.fillStyle=color; c.fillText(str,x,y);
}

/** Consolidate a static assembly by finish. All hinges and other moving parts stay separate. */
export function weld(g:T.Group){
  g.updateWorldMatrix(true,true);
  const inv=g.matrixWorld.clone().invert();
  const buckets=new Map<Material,T.BufferGeometry[]>();
  g.traverse(n=>{
    if(!(n instanceof T.Mesh))return;
    const geo=(n.geometry as T.BufferGeometry).clone();
    if(!geo.index)geo.setIndex(Array.from({length:geo.attributes.position!.count},(_,i)=>i));
    geo.applyMatrix4(inv.clone().multiply(n.matrixWorld));
    geo.clearGroups();
    if(!buckets.has(n.material))buckets.set(n.material,[]);
    buckets.get(n.material)!.push(geo);
  });
  g.clear();
  buckets.forEach((geos,m)=>{
    mesh(g,geos.length===1?geos[0]!:mergeGeometries(geos),m);
  });
  return g;
}

// Several broad softboxes and colored flags reflected in the polished hardware.
// The analytical light tent keeps the shot entirely self-contained.
function lightTent(){
  const w=768,h=384;
  const colors=new Float32Array(w*h*4);
  for(let j=0;j<h;j++){
    const lat=((j+.5)/h-.5)*PI, y=sin(lat);
    for(let i=0;i<w;i++){
      const theta=((i+.5)/w-.5)*TAU, x=cos(lat)*cos(theta),z=cos(lat)*sin(theta);
      const a=(j*w+i)*4;
      let r=.035,b=.06,g=.04;
      if(y<-.18){r=.52;g=.42;b=.32;}
      if(y>.45){r=.85;g=.88;b=.95;}
      if(y<-.68){r=.12;g=.09;b=.19;}
      if(z>.65&&y>-.13&&y<.35&&x<.32&&x>-.6){r=1.35;g=1.32;b=1.42;}
      if(x<-.72&&z>-.42&&z<.31&&y>-.21){r=3.7;g=3.6;b=3.2;}
      if(x>.74&&y>-.08&&y<.54&&z>-.34){r=3.7;g=4.3;b=5.2;}
      if(z<-.52&&y>.18&&y<.60&&x>-.12){r=4.2;g=4;b=3.45;}
      if(z<-.52&&y>-.32&&y<.18&&x<-.16){r=.17;g=.32;b=1.5;}
      if(x<-.34&&z>.4&&y<-.02&&y>-.4){r=1.15;g=.10;b=.045;}
      if(y>.65&&x>-.68&&x<.28&&z>.13&&z<.53){r=5.2;g=5.1;b=5;}
      if(y>.72&&x>-.74&&x<.25&&z>-.08&&z<.035){r=4;g=4;b=4;}
      if(y<.055&&y>.02){r=.90;g=.93;b=1.1;}
      const dim= .66;
      colors[a]=r*dim; colors[a+1]=g*dim; colors[a+2]=b*dim; colors[a+3]=1;
    }
  }
  const map=new T.DataTexture(colors,w,h,T.RGBAFormat,T.FloatType);
  map.mapping=T.EquirectangularReflectionMapping;
  map.minFilter=map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

// The baked tent is immutable. Each world still rotates and lights it
// independently, while studios on a different WebGL context get their own.
const tents=new WeakMap<T.WebGLRenderer,{target:T.WebGLRenderTarget,users:number}>();
function bakeTent(renderer:T.WebGLRenderer){
  const source=lightTent(),bake=new T.PMREMGenerator(renderer);
  try{return bake.fromEquirectangular(source)}
  finally{source.dispose();bake.dispose()}
}
function acquireTent(renderer:T.WebGLRenderer){
  if(!isPreview(renderer))return bakeTent(renderer);
  let tent=tents.get(renderer);
  if(!tent){
    tent={target:bakeTent(renderer),users:0};
    tents.set(renderer,tent);
  }
  tent.users++;
  return tent.target;
}
function releaseTent(renderer:T.WebGLRenderer){
  const tent=tents.get(renderer)!;
  if(--tent.users===0){
    tents.delete(renderer);
    tent.target.dispose();
  }
}

const frag=/*glsl*/`
uniform sampler2D colorMap;
uniform sampler2D depthMap;
uniform float focal;
uniform float blur;
uniform float rush;
uniform float aspect;
varying vec2 vUv;
float distAt(vec2 v){return 4.0/(80.0-texture2D(depthMap,v).x*79.95);}
void main(){
  vec2 p=vUv-.5;
  vec2 uv=.5+p*(1.-.018*rush);
  float depth=distAt(uv);
  float focus=clamp(abs(depth-focal)/max(.1,depth)*blur,0.,1.);
  float radius=.0064*focus;
  float fr=length(p);
  vec2 ab=p*fr*fr*(rush*.021);
  vec3 color=texture2D(colorMap,uv).rgb;
  color.r=texture2D(colorMap,uv+ab).r;
  color.b=texture2D(colorMap,uv-ab).b;
  float weight=1.;
  vec2 d=vec2(1./aspect,1.);
  vec2 spin=vec2(1.,0.);
  vec3 glow=vec3(0.);
  float occlusion=0.;
  // Measure on adjacent depth texels. A contracted rush UV can repeat the
  // same texel on both sides of a derivative quad, leaving grid lines.
  vec2 texel=1./vec2(textureSize(depthMap,0));
  vec2 slope=(vec2(distAt(uv+vec2(texel.x,0.)),distAt(uv+vec2(0.,texel.y)))-depth)/texel;
  for(int i=0;i<14;i++){
    float a=(float(i)+.5)/14.;
    vec2 offset=spin*d*sqrt(a);
    vec2 aoOffset=offset*.019;
    float delta=(depth+dot(aoOffset,slope)-distAt(uv+aoOffset))/max(.1,depth);
    occlusion+=smoothstep(.001,.015,delta)*(1.-smoothstep(.091,.215,delta));
    vec2 tap=uv+offset*radius+p*(a-.5)*rush*.06;
    vec3 tex=texture2D(colorMap,tap).rgb;
    float luma=dot(tex,vec3(.25,.55,.2));
    float w=1.+smoothstep(.74,1.,luma)*.7;
    color+=tex*w;weight+=w;
    vec3 light=texture2D(colorMap,uv+offset*.013).rgb;
    glow+=max(light-.81,0.);
    spin=mat2(-.73737,.67549,-.67549,-.73737)*spin;
  }
  color=color/weight*(1.-min(.52,.048*occlusion))+glow*.012;
  color*=1.044-.285*dot(p,p);
  color=clamp((color-.15)*1.04+.15,0.,1.);
  gl_FragColor=vec4(color,1.);
  #include <colorspace_fragment>
}`;

// One camera shared by all three sets. The focus plane is measured on the optical axis.
export class Studio{
  world=new T.Scene();
  camera=new T.PerspectiveCamera(42,16/9,.05,80);
  key=new T.DirectionalLight(0xfff6ec,1.54);
  rim=new T.DirectionalLight(0xc1dfff,.35);
  env:T.WebGLRenderTarget;
  target=new T.WebGLRenderTarget(32,18,{samples:4,depthTexture:new T.DepthTexture(32,18)});
  pass=new T.Scene();
  lens=new T.OrthographicCamera(-1,1,1,-1,0,1);
  uniforms={colorMap:{value:this.target.texture},depthMap:{value:this.target.depthTexture},focal:{value:10},blur:{value:.9},rush:{value:0},aspect:{value:16/9}};
  screen=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position,1.0);}',fragmentShader:frag,uniforms:this.uniforms,depthTest:false,depthWrite:false,
  }));
  chrome=paint('#eff4ff',.13,.985);
  steel=paint('#ccd4e3',.27,.86);
  gold=paint('#ffc451',.17,.93);
  brass=paint('#ffad39',.27,.89);
  lacquer=paint(red,.21,.14);
  ultramarine=paint(blue,.28,.13);
  canary=paint(yellow,.27,.17);
  ivory=paint(milk,.33,.055);
  ebony=paint(ink,.31,.12);
  bright=flat('#fff9dc');
  dotPaint=new T.MeshPhysicalMaterial({color:'#ff230b',roughness:.19,metalness:.17,clearcoat:1,clearcoatRoughness:.11});
  private eyes=cast(this.dotPaint);
  private disposed=false;
  constructor(private readonly renderer:T.WebGLRenderer){
    this.env=acquireTent(renderer);
    this.world.background=new T.Color(milk);
    this.world.environment=this.env.texture;
    this.world.environmentIntensity=.52;
    this.key.position.set(-4,10,4);
    this.rim.position.set(4,4,-7);
    this.key.castShadow=true;
    Object.assign(this.key.shadow.camera,{near:.6,far:42,left:-7,right:7,bottom:-7,top:7});
    this.key.shadow.camera.updateProjectionMatrix();
    this.key.shadow.mapSize.set(2048,2048);
    this.key.shadow.radius=3.5;
    this.key.shadow.bias=-.00018;
    this.key.shadow.normalBias=.014;
    this.world.add(this.key,this.key.target,this.rim);
    this.pass.add(this.screen);
  }
  aim(eye:XYZ,at:XYZ,fov:number,roll=0,blur=1,rush=0,focus?:XYZ){
    const cam=this.camera;
    cam.position.set(...eye);
    cam.fov=fov;
    cam.lookAt(...at);
    cam.rotateZ(roll);
    cam.updateProjectionMatrix();
    this.uniforms.blur.value=blur;
    this.uniforms.rush.value=rush;
    this.uniforms.focal.value=focus
      ?V(...focus).sub(cam.position).dot(cam.getWorldDirection(new T.Vector3()))
      :cam.position.distanceTo(V(...at));
  }
  draw(renderer:T.WebGLRenderer,f:FrameState){
    const old=renderer.getRenderTarget(), shadows=renderer.shadowMap.enabled;
    const resized=this.target.width!==f.width||this.target.height!==f.height;
    this.target.setSize(f.width,f.height);
    this.uniforms.aspect.value=f.aspect;
    this.camera.aspect=f.aspect;
    this.camera.updateProjectionMatrix();
    try{
      this.eyes.apply(this.world,this.camera,f);
      renderer.shadowMap.enabled=true;
      // Initialize the complete MSAA/depth pair before its first exported readback.
      for(let i=resized?0:1;i<2;i++){
        renderer.setRenderTarget(this.target);
        renderer.render(this.world,this.camera);
        renderer.setRenderTarget(old);
        renderer.render(this.pass,this.lens);
      }
    }finally{
      this.eyes.restore();
      renderer.shadowMap.enabled=shadows;
      if(renderer.getRenderTarget()!==old)renderer.setRenderTarget(old);
    }
  }
  dispose(){
    if(this.disposed)return;
    this.disposed=true;
    const materials=new Set<T.Material>();
    const geometries=new Set<T.BufferGeometry>();
    const textures=new Set<T.Texture>();
    this.world.traverse(obj=>{
      if(obj instanceof T.Mesh||obj instanceof T.Sprite){
        if(obj instanceof T.Mesh)geometries.add(obj.geometry);
        for(const m of Array.isArray(obj.material)?obj.material:[obj.material]){
          materials.add(m);
          if(m.map)textures.add(m.map);
        }
      }
    });
    materials.forEach(m=>m.dispose()); geometries.forEach(g=>g.dispose()); textures.forEach(t=>t.dispose());
    this.world.environment=null;
    if(isPreview(this.renderer))releaseTent(this.renderer);
    else this.env.dispose();
    this.key.shadow.dispose(); this.target.dispose();
    this.screen.material.dispose(); this.screen.geometry.dispose();
  }
}
