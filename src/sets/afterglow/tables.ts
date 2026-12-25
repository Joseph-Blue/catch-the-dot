import * as T from 'three';
import {Atmosphere,free,quad,rng,target} from './helpers';

// Only a density/light field is cached. The sun, time of day, viewpoint,
// reflections, moonlight and the moving fringes of the clouds stay live.
const cloudDensity=`
uniform sampler2D grain;
varying vec2 vUv;
float grad(vec3 x) {
  vec3 i=floor(x), r=fract(x);
  vec3 f=r*r*(3.-2.*r);
  vec2 p=i.xy+vec2(37.,103.)*i.z+f.xy;
  vec2 a=textureLod(grain,(p+.5)/256.,0.).rg;
  return mix(a.r,a.g,f.z);
}
float body(vec3 p){
  float h=p.y;
  p.y*=1.24;
  float n=.53*grad(p);
  p=2.085*p.yzx+6.82; n+=.27*grad(p);
  p=2.07*p.yzx+1.61; n+=.13*grad(p);
  p=2.035*p.yzx+12.1; n+=.07*grad(p);
  return n-.505-.178*abs(h-.58);
}
void main(){
  float a=(vUv.x-.5)*6.2831853;
  vec3 dir=vec3(sin(a),vUv.y*.82,-cos(a));
  float v=0.,l=0.,rim=0.,f=0.;
  float off=.25+.33*texture2D(grain,gl_FragCoord.xy/256.).b;
  for(int j=0;j<78;j++){
    float d=2.05+(float(j)+off)*.111;
    vec3 p=d*dir;
    if(p.y>3.1||v>.998)break;
    vec3 pos=p+vec3(9.,0.,0.);
    float n=body(pos);
    if(n>0.){
      float density=min(.81,n*4.5)*(1.-v);
      float light=body(pos+vec3(.044,.116,-.063));
      float rad=body(pos+vec3(.05,.34,.08));
      l+=density*clamp(.38+(n-light)*4.9-rad*1.85,0.,1.);
      rim+=density*clamp(.53-(n+light)*4.2+off*.04,0.,1.);
      f+=density*(d/11.);
      v+=density;
    }
  }
  gl_FragColor=vec4(v,l,rim,f);
}`;

function spectrum(){
  // Integral wave numbers guarantee a seamless periodic normal map.
  const roll=rng(45321);
  let body='';
  for(let j=0;j<52;j++){
    const scale=6*Math.pow(22,j/52),a=(roll()-.5)*1.56+(j%7===0?1.46:0);
    const x=Math.round(scale*Math.sin(a)),z=Math.round(scale*Math.cos(a));
    const amp=.088*Math.pow(.993,j);
    const k=roll()*6.28;
    body+='w+=vec2('+ (amp*x/scale).toFixed(5)+','+(amp*z/scale).toFixed(5)+')*cos(dot(p,vec2('+x+'.0,'+z+'.0))+'+k.toFixed(4)+');\n';
  }
  return `
    varying vec2 vUv;
    void main(){
      vec2 p=vUv*6.2831853;
      vec2 w=vec2(0.);
      ${body}
      gl_FragColor=vec4(.5+w*.5,0.,1.);
    }`;
}
export function tables(renderer:T.WebGLRenderer,u:Atmosphere) {
  const roll=rng(17281);
  const bytes=new Uint8Array(256*256*4);
  for(let i=0;i<bytes.length;i++)bytes[i]=Math.floor(roll()*256);
  for(let i=0;i<65536;i++){
    const f=((i+103*256)&65280)|((i+37)&255);
    bytes[i*4+1]=bytes[f*4];
  }
  const noise=u.grain.value=new T.DataTexture(bytes,256,256,T.RGBAFormat);
  noise.wrapS=noise.wrapT=T.RepeatWrapping;
  noise.minFilter=noise.magFilter=T.LinearFilter;
  noise.needsUpdate=true;
  const clouds=target(3072,512,false,0,false);
  const wave=target(768,768,false,0,false);
  const original=renderer.getRenderTarget();
  const camera=new T.Camera();
  for(const t of [clouds,wave]){
    t.texture.wrapS=T.RepeatWrapping;
    if(t===wave)t.texture.wrapT=T.RepeatWrapping;
    t.texture.minFilter=T.LinearMipmapLinearFilter;
    t.texture.generateMipmaps=true;
    const mesh=quad(t===wave?spectrum():cloudDensity,{grain:u.grain});
    renderer.setRenderTarget(t);
    renderer.render(mesh,camera);
    free(mesh);
  }
  u.cloudMap.value=clouds.texture;u.waveMap.value=wave.texture;
  renderer.setRenderTarget(original);
  return ()=>{noise.dispose();clouds.dispose();wave.dispose()};
}
