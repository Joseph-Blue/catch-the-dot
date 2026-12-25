import * as T from 'three';
import {A, V, clip} from './helpers';

// The bezel, the compass bearings and the armillary frame share a single
// surface program. Output uses the sea's HDR palette, before the bloom pass.
const surface = `
attribute float finish;
varying float alloy;
varying vec3 n,eye,local;
void main(){
  alloy=finish;
  local=position;
  n=normalize(mat3(modelMatrix)*normal);
  vec4 p=modelMatrix*vec4(position,1.);
  eye=cameraPosition-p.xyz;
  gl_Position=projectionMatrix*viewMatrix*p;
}
`;
const tint = `
uniform float elapsed,level,lock;
uniform bool filtered;
vec3 lightColour(){return filtered?vec3(.15,.15,.17):mix(vec3(.24,.81,1.61),vec3(1.93,.817,.137),lock);}
`;
const enamel = `
${tint}
varying float alloy;
varying vec3 n,eye,local;
void main(){
  vec3 N=normalize(n),E=normalize(eye);
  if(dot(N,E)<0.)N=-N;
  vec3 R=reflect(-E,N);
  vec3 lamp=lightColour();
  float edge=pow(max(0.,1.-dot(N,E)),3.);
  float hot=.5+.5*dot(N,normalize(vec3(-.32,.83,.61)));
  float key=pow(max(0.,dot(R,normalize(vec3(-.32,.88,.41)))),18.);
  float sky=smoothstep(-.08,.04,R.y);
  float rim=exp2(-abs(R.y-.12-.09*R.x)*11.);
  float glint=exp2(-abs(R.x-.74)*27.)*sky;
  float pulse=.5+.5*cos(elapsed*5.27);
  vec3 brass=vec3(1.09,.65,.29)*(.24+.31*sky+.26*hot+.62*rim);
  brass+=vec3(.82,.96,1.16)*(.26*edge+.27*glint+.28*sky*hot);
  brass+=vec3(1.64,1.09,.62)*key;
  vec3 navy=vec3(.022,.044,.122)+vec3(.08,.131,.248)*hot;
  navy+=vec3(.21,.36,.56)*(.3*rim+.4*glint+edge+key);
  vec3 c=brass;
  if(alloy<.5)c=navy;
  else if(alloy>1.5){
    float strength=.58+.51*level+.24*lock+.087*pulse;
    if(alloy<2.5){
      c=lamp*(strength+.31*edge)+.116*brass;
    }else if(alloy<3.5){
      // A segmented dial fills clockwise from north with the candidate weight.
      float az=atan(local.x,-local.z)/6.2831853;
      float marked=1.-smoothstep(level-.015,level+.015,fract(az));
      c=mix(vec3(.37,.43,.61),lamp*1.36+.3,marked);
    }else{
      float radial=length(local);
      float faceting=.18+.94*hot*hot+.28*edge;
      c=lamp*faceting*(.89+.64*strength);
      c+=vec3(1.23,1.11,.95)*(1.-smoothstep(.0,.28,radial))*(.46+.65*strength);
      c+=key*.84;
    }
  }
  gl_FragColor=vec4(c,1.);
}
`;

type P=T.Vector3;
function sculpture(){
  const xyz:number[]=[], finishes:number[]=[], norm:number[]=[];
  const on=(r:number,y:number,a:number)=>V(r*Math.sin(a),y,-r*Math.cos(a));
  function facet(k:number,a:P,b:P,c:P){
    const n=b.clone().sub(a).cross(c.clone().sub(a)).normalize();
    for(const p of [a,b,c]){
      xyz.push(p.x,p.y,p.z);
      norm.push(n.x,n.y,n.z);
      finishes.push(k);
    }
  }
  function turning(k:number,r:number,h:number,s:number,j:number){
    for(let i=0;i<80;i++){
      const a=A*i/80,b=A*(i+1)/80;
      const p=on(r,h,a),q=on(r,h,b),u=on(s,j,a),v=on(s,j,b);
      facet(k,p,q,u);if(s>0)facet(k,u,q,v);
    }
  }
  function orbit(k:number,r:number,y:number,gauge:number,tilt=0,az=0){
    const mat=new T.Euler(tilt,az,0,'YXZ');
    const profile=(i:number,j:number)=>{
      const p=A*j/6;
      return on(r+gauge*Math.cos(p),gauge*Math.sin(p),i*A/64).applyEuler(mat).add(V(0,y,0));
    };
    for(let i=0;i<64;i++)for(let j=0;j<6;j++){
      const a=profile(i,j),b=profile(i+1,j),c=profile(i,j+1),d=profile(i+1,j+1);
      facet(k,a,b,c);facet(k,c,b,d);
    }
  }
  function geometry(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('normal',new T.Float32BufferAttribute(norm,3));
    g.setAttribute('finish',new T.Float32BufferAttribute(finishes,1));
    return g;
  }
  return {facet,turning,orbit,on,geometry};
}

function bezel(){
  const {turning,orbit,on,facet,geometry}=sculpture();
  turning(0,.72,-.16,.96,.027);
  turning(2,.96,.027,1,.078);
  turning(2,1,.078,.991,.127);
  turning(1,.991,.127,.963,.165);
  turning(0,.963,.165,.923,.251);
  turning(1,.923,.251,.885,.28);
  turning(0,.885,.28,.46,.28);
  turning(1,.46,.28,.361,.326);
  turning(2,.361,.326,.31,.331);
  turning(0,.31,.331,0,.333);
  orbit(1,.58,.28,.014);
  orbit(2,.874,.28,.015);
  // Major points of the compass are folded into alternating facets like the boat.
  for(let i=0;i<48;i++){
    const a=A*i/48;
    if(i%6===0){
      const wide=i%12===0;
      const tip=on(.849,.294,a),foot=on(wide?.408:.538,.304,a);
      const ridge=on(.674,.361,a);
      for(const d of [-1,1]){
        const p=on(.658,.29,a+d*(wide?.129:.094));
        facet(d===1?1:2,p,ridge,tip);facet(d===1?2:1,p,ridge,foot);
      }
    }else{
      const w=i%3===0?.031:.023;
      const r=i%3===0?.63:.712;
      const b=on(.83,.285,a-w),c=on(.83,.285,a+w),d=on(r,.285,a+w),e=on(r,.285,a-w);
      facet(3,b,c,d);facet(3,d,e,b);
    }
  }
  orbit(1,.576,.9,.025,Math.PI/2,.562);
  orbit(1,.567,.9,.018,Math.PI/2,-.91);
  orbit(2,.54,.9,.014,.37,.562);
  return geometry();
}

function northStar(){
  const {on,facet,geometry}=sculpture();
  // Alternating long and short points catch the light as the rose turns.
  for(let i=0;i<16;i++){
    const radius=(k:number)=>k%2?.142:k%4?.319:.511;
    const a=on(radius(i),0,i*A/16),b=on(radius(i+1),0,(i+1)*A/16);
    for(const h of [-1,1]){
      const apex=V(0,h*.579,0);
      const p=on(.12,h*.136,i*A/16),q=on(.12,h*.136,(i+1)*A/16);
      facet(4,p,q,apex);facet(4,p,a,b);facet(4,p,b,q);
    }
  }
  return geometry();
}

export function makeBeacon(){
  const object=new T.Group(),body=new T.Group();
  const uniforms={elapsed:{value:0},level:{value:0},lock:{value:0},filtered:{value:false}};
  const material=new T.ShaderMaterial({
    vertexShader:surface,fragmentShader:enamel,uniforms,side:T.DoubleSide
  });
  const frame=new T.Mesh(bezel(),material);
  const star=new T.Mesh(northStar(),material);
  const shimmer=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 p;
      void main(){
        p=position.xy*2.;
        vec4 v=modelViewMatrix[3];
        v.xy+=p*length(modelMatrix[0].xyz);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      ${tint}
      varying vec2 p;
      void main(){
        float r=length(p);
        float sparkle=pow(.5+.5*cos(elapsed*6.8),3.);
        float spike=exp2(-min(abs(p.x),abs(p.y))*57.)*(1.-smoothstep(.15,.97,r));
        float light=.39*exp2(-r*r*7.)+spike*(.22+.43*sparkle);
        gl_FragColor=vec4(lightColour()*light*(.6+level+.4*lock),1.);
      }`
  }));
  object.add(body);body.add(frame,star,shimmer);
  function update(t:number,strength:number,chosen:number,filtered=false){
    const level=clip(strength),lock=clip(chosen);
    uniforms.elapsed.value=t;
    uniforms.level.value=level;
    uniforms.lock.value=lock;
    uniforms.filtered.value=filtered;
    shimmer.visible=!filtered;
    body.rotation.set(.041*Math.sin(t*1.62),.093*Math.sin(t*.82),.052*Math.cos(t*1.83));
    body.position.y=.017*Math.cos(t*2.03);
    star.position.y=.89+.038*Math.sin(t*3.1);
    star.rotation.set(.068*Math.sin(t*2.4),t*.79+lock*.773,.063*Math.cos(t*2.4));
    star.scale.setScalar(.72+.18*level+.097*lock+.056*Math.cos(t*5.27));
    shimmer.position.copy(star.position);
    shimmer.scale.setScalar(.69+.16*level+.15*lock);
  }
  update(0,0,0);
  return {object,update};
}
