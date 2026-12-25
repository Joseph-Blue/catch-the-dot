import * as T from 'three';
import {Atmosphere,free,quad,target} from './helpers';

const prefilter=`
varying vec2 vUv;
uniform sampler2D source;
uniform vec2 delta;
uniform float threshold;
vec3 tap(vec2 uv){
  vec3 c=texture2D(source,uv).rgb;
  float l=dot(c,vec3(.3,.56,.14));
  return c*max(0.,l-threshold)/max(.1,l);
}
void main(){
  vec3 c=tap(vUv+delta*.5)+tap(vUv-delta*.5);
  c+=tap(vUv+vec2(.5,-.5)*delta)+tap(vUv+vec2(-.5,.5)*delta);
  gl_FragColor=vec4(c*.25,1.);
}`;
const blur=`
uniform sampler2D source;
uniform vec2 delta;
varying vec2 vUv;
void main(){
  vec3 c=texture2D(source,vUv).rgb*.227027;
  c+=texture2D(source,vUv+delta*1.384615).rgb*.316216;
  c+=texture2D(source,vUv-delta*1.384615).rgb*.316216;
  c+=texture2D(source,vUv+delta*3.230769).rgb*.07027;
  c+=texture2D(source,vUv-delta*3.230769).rgb*.07027;
  gl_FragColor=vec4(c,1.);
}`;

const finish=`
uniform sampler2D source,nearGlow,midGlow,farGlow,depthMap;
uniform float focus,aperture,white,exposure,edge,dusk,epoch;
uniform vec2 viewSize;
varying vec2 vUv;
float blurSize(vec2 pos){
  float h=texture2D(depthMap,pos).r;
  float invDepth=1./.04+(1./1250.-1./.04)*h;
  return min(1.,abs(1.-focus*invDepth));
}
vec3 photographic(vec2 uv){
  vec3 c=texture2D(source,uv).rgb;
  if(aperture<.0002)return c;
  vec2 dia=vec2(viewSize.y/viewSize.x,1.)*aperture;
  float coc=blurSize(uv);
  float weight=1.;
  if(coc>.04){
    vec2 p=vec2(1.,0.);
    for(int j=0;j<30;j++){
      float r=sqrt((float(j)+.5)/30.);
      vec2 sampleUV=uv+dia*(coc*r)*p;
      vec3 rgb=texture2D(source,sampleUV).rgb;
      float w=smoothstep(r*coc*.3,r*coc*.8+.001,blurSize(sampleUV))+.0005;
      w*=min(3.,.8+dot(rgb,rgb)*.44);
      c+=w*rgb;
      weight+=w;
      p=mat2(-.737369,.67549,-.67549,-.737369)*p;
    }
  }
  return c/weight;
}
vec3 shoulder(vec3 x){
  vec3 y=max(x-.80,vec3(.0));
  return min(x,vec3(.8))+.21*(1.-exp(-y*4.7));
}
void main(){
  vec2 uv=vUv;
  vec2 p=uv-.5;
  float r=dot(p,p);
  vec3 c=photographic(uv);
  vec3 high=texture2D(nearGlow,uv).rgb;
  vec3 mid=texture2D(midGlow,uv).rgb;
  vec3 low=texture2D(farGlow,uv).rgb;
  c+=high*.153+mid*.231+low*.477;
  c+=white*vec3(.69,.5,.37);
  c*=exposure;
  c=max(c,vec3(.002));
  c=mix(c,vec3(.975,.154,.041),edge);
  c*=1.-.54*r;
  c=shoulder(c);
  // Preserve the lyric line as the gold flock and its reflection accelerate.
  float top=smoothstep(12.86,13.11,epoch)*(1.-smoothstep(23.43,23.91,epoch));
  float bottom=smoothstep(25.78,26.03,epoch)*(1.-smoothstep(44.28,44.74,epoch));
  float caption=exp2(-22.*p.x*p.x)*(top*exp2(-42.*(uv.y-.779)*(uv.y-.779))*.271+
    bottom*exp2(-55.*(uv.y-.204)*(uv.y-.204))*.349);
  c=mix(c,vec3(.052,.044,.139),caption);
  c=mix(c,vec3(.011,.004,.042),.024+.08*dusk*r);
  gl_FragColor=vec4(c,1.);
}
`;
export function grade(renderer:T.WebGLRenderer,u:Atmosphere){
  const s=[3,8,23];
  const buffers=s.map(()=>[target(2,2),target(2,2)]);
  const camera=new T.Camera();
  const params={source:{value:null as T.Texture|null},delta:{value:new T.Vector2()},threshold:{value:.74}};
  const low=quad(prefilter,params), soften=quad(blur,params);
  const finalU={
    ...u,source:{value:null as T.Texture|null},depthMap:{value:null as T.Texture|null},
    nearGlow:{value:buffers[0][0].texture},midGlow:{value:buffers[1][0].texture},farGlow:{value:buffers[2][0].texture}
  };
  const final=quad(finish,finalU);
  function draw(src:T.WebGLRenderTarget,dest:T.WebGLRenderTarget|null){
    let input=src.texture;
    for(let i=0;i<buffers.length;i++){
      const [a,b]=buffers[i];
      const w=Math.ceil(src.width/s[i]),h=Math.ceil(src.height/s[i]);
      a.setSize(w,h);b.setSize(w,h);
      params.source.value=input;
      params.delta.value.set(1/w,1/h);
      params.threshold.value=i===0?.694:0;
      renderer.setRenderTarget(a);renderer.render(low,camera);
      params.source.value=a.texture;
      params.delta.value.set(1/w,0);
      renderer.setRenderTarget(b);renderer.render(soften,camera);
      params.source.value=b.texture;
      params.delta.value.set(0,1/h);
      renderer.setRenderTarget(a);renderer.render(soften,camera);
      input=a.texture;
    }
    finalU.source.value=src.texture;
    finalU.depthMap.value=src.depthTexture;
    renderer.setRenderTarget(dest);renderer.render(final,camera);
  }
  function dispose(){
    buffers.flat().forEach(b=>b.dispose());
    [low,soften,final].forEach(m=>free(m));
  }
  return {draw,dispose};
}
