import * as T from 'three';
import {Atmosphere,params,rng} from './helpers';

const orbit=`
float timeOfBurst(){return epoch-38.5908;}
vec3 swirl(float angle,float d,float lane,float offset){
  float age=timeOfBurst();
  float unfold=1.-exp(-2.8*max(.0,age));
  float flightOut=smoothstep(4.29,6.36,age);
  float radius=2.72+.205*sin(3.*angle-.43*age);
  float phi=angle;
  float lift=.0;
  float lean=.145*sin(age*.89);
  if(lane<.34){
    radius*=.689;
    lean+=.19;
    lift=.27*cos(phi*2.+age);
  }else if(lane<.69){
    radius=4.17+.44*cos(2.*angle-age*.59);
    lift=.51*sin(3.*phi-age*.69);
    lean-=.123;
  }else{
    radius=7.58+2.63*cos(2.*phi-.39*age);
    lift=1.66*cos(2.*phi-.63*age);
    lean+=.153;
  }
  radius+=d;
  vec3 q=vec3(cos(phi)*radius,sin(phi)*radius,lift+offset);
  q.yz=turn(q.yz,lean);
  q.xy=turn(q.xy,flightOut*.412);
  q*=.144+1.02*unfold+1.4*flightOut;
  q.z-=.49;
  return q;
}
`;
const dustVS=`
${params}
${orbit}
attribute vec4 bits;
varying vec3 light;
varying float flare;
void main(){
  float x=timeOfBurst();
  float a=position.x,b=position.y,c=position.z;
  float d=bits.x,e=bits.y,f=bits.z,g=bits.w;
  float phase=a*TAU;
  float size=.0;
  float strength=.0;
  vec3 q=vec3(.0);
  float twinkle=.65+.35*sin(epoch*4.24+f*TAU*2.);
  vec3 hot=mix(vec3(1.52,.526,.113),vec3(1.34,1.12,.61),g);
  vec3 cold=mix(vec3(.095,.449,1.18),vec3(.74,.96,1.54),g);
  vec3 hue=c>.53?hot:cold;
  if(x<0.){
    // Fragments of reflected light slip past while the camera chases the plane.
    float old=epoch-25.9842;
    float z=10.-68.*fract(.097*old+d);
    float phi=phase+.052*z;
    float r=2.722+pow(b,1.93)*27.;
    q=vec3(cos(phi)*r,sin(phi)*r,z);
    float stream=smoothstep(31.8,38.65,epoch);
    float h=fract(a+.377*old);
    float radius=.51+pow(d,1.45)*7.;
    vec3 trail=vec3(cos(f*TAU)*radius,(h-.5)*24.,sin(f*TAU)*radius-3.);
    q=mix(q,trail,stream);
    strength=.145+.27*stream;
    strength*=smoothstep(26.,29.9,epoch);
    strength*=smoothstep(-58.,-29.,z)*(1.-smoothstep(6.6,9.9,z));
    size=1.02+.9*stream+3.98*pow(e,8.);
  }else{
    float vanish=1.-smoothstep(4.4,6.22,x);
    float wave=1.-exp(-3.41*x);
    float offset=pow(b,1.9)*(d-.5);
    float t=x*(.396+.143*c);
    float theta=phase+t;
    if(f<.55){
      q=swirl(theta,offset*1.16,c,(e-.5)*1.012);
      strength=1.47*pow(1.-b,2.)+.28;
      size=1.13+3.22*pow(g,3.);
      hue=c<.34?hot:(c<.69?mix(hot,cold,.8):cold);
    }else if(f<.8){
      float radius=.86+14.*pow(d,1.04);
      q=vec3(cos(theta)*radius,sin(theta)*radius,14.*(e-.5));
      q.xy=turn(q.xy,.087*q.z);
      q*=wave+.22+.71*(1.-vanish);
      size=1.36+6.63*pow(b,8.);
      strength=.56;
    }else{
      float reach=pow(b,.59)*(14.*(1.-exp(-1.1*x)));
      vec3 v=normalize(vec3(cos(phase),sin(phase),2.6*(e-.5)));
      q=v*reach;
      q.xy=turn(q.xy,.16*reach-.13*x);
      size=2.27+6.4*pow(d,3.);
      strength=exp(-x*.95)*1.83;
    }
    strength*=vanish;
    strength*=smoothstep(.48,1.2,length(q));
    strength*=smoothstep(.8,3.,length(cameraPosition-q));
  }
  // Pinch the inbound light trails into the pilot before the ring opens.
  strength*=smoothstep(0.,.12,abs(x));
  vec4 loc=viewMatrix*vec4(q,1.);
  size*=viewSize.y/720.;
  size*=clamp(11./max(.3,-loc.z),.56,2.74);
  gl_PointSize=clamp(size,1.,31.);
  light=hue*twinkle*strength*(.916+.21*pulse+.077*cos(PI*tempo));
  flare=step(.947,g);
  gl_Position=projectionMatrix*loc;
  if(strength<.001)gl_Position=vec4(2.,2.,2.,1.);
}
`;
const dustFS=`
varying vec3 light;
varying float flare;
void main(){
  vec2 p=abs(gl_PointCoord-.5)*2.;
  float shape=exp2(-dot(p,p)*9.)+.061*exp2(-dot(p,p)*3.);
  shape+=flare*(1.-smoothstep(.13,1.,max(p.x,p.y)))*exp2(-min(p.x,p.y)*14.)*.43;
  gl_FragColor=vec4(light*shape,1.);
}`;

const filamentVS=`
${params}
${orbit}
attribute vec3 seed;
varying vec3 glow;
varying float transverse;
void main(){
  float age=timeOfBurst();
  float phase=seed.x*TAU;
  float span=2.8+2.4*seed.y;
  float theta=phase+age*(.68+.27*seed.z)-position.x*span;
  float lane=seed.z;
  float q=(seed.y-.5)*.29;
  vec3 pt=swirl(theta,q,lane,.51*sin(phase));
  vec3 next=swirl(theta+.013,q,lane,.51*sin(phase));
  vec4 v=viewMatrix*vec4(pt,1.);
  vec4 v2=viewMatrix*vec4(next,1.);
  vec2 d=v.xy*v2.z-v2.xy*v.z;
  vec2 side=normalize(vec2(-d.y,d.x)+vec2(.00001,0.));
  transverse=position.y;
  v.xy+=side*position.y*max(.015,-v.z*.00341);
  float mask=smoothstep(.0,.42,age)*(1.-smoothstep(4.51,5.79,age));
  float tail=smoothstep(.0,.031,position.x)*pow(1.-position.x,2.23);
  vec3 tint=lane<.34?vec3(1.93,.796,.163):vec3(.181,.68,1.625);
  glow=tint*tail*mask*(.43+.85*seed.y);
  gl_Position=projectionMatrix*v;
}`;
const filamentFS=`
varying vec3 glow;
varying float transverse;
void main(){
  float r=abs(transverse);
  gl_FragColor=vec4(glow*(.19*exp2(-r*4.6)+.81*exp2(-r*r*68.)),1.);
}
`;

export function galaxy(u:Atmosphere){
  const random=rng(169436);
  const count=24960;
  const pos=new Float32Array(count*3),bits=new Float32Array(count*4);
  for(let i=0;i<pos.length;i++)pos[i]=random();
  for(let i=0;i<bits.length;i++)bits[i]=random();
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.BufferAttribute(pos,3));
  geom.setAttribute('bits',new T.BufferAttribute(bits,4));
  const opts={uniforms:u,transparent:true,blending:T.AdditiveBlending,depthWrite:false};
  const m=new T.ShaderMaterial({...opts,vertexShader:dustVS,fragmentShader:dustFS});
  const dust=new T.Points(geom,m);
  dust.frustumCulled=false;
  dust.renderOrder=32;
  const paths=36,steps=166;
  const path:number[]=[],seeds:number[]=[],index:number[]=[];
  for(let i=0;i<paths;i++){
    const s=[random(),random(),random()];
    for(let k=0;k<=steps;k++){
      const n=path.length/3;
      path.push(k/steps,-1,0,k/steps,1,0);
      seeds.push(...s,...s);
      if(k<steps)index.push(n,n+1,n+2,n+1,n+3,n+2);
    }
  }
  const linegeo=new T.BufferGeometry();
  linegeo.setAttribute('position',new T.Float32BufferAttribute(path,3));
  linegeo.setAttribute('seed',new T.Float32BufferAttribute(seeds,3));
  linegeo.setIndex(index);
  const lineMat=new T.ShaderMaterial({...opts,vertexShader:filamentVS,fragmentShader:filamentFS,side:T.DoubleSide});
  lineMat.forceSinglePass=true;
  const lines=new T.Mesh(linegeo,lineMat);
  lines.frustumCulled=false;
  lines.renderOrder=31;
  const group=new T.Group();
  group.add(lines,dust);
  return {group,draw(t:number){group.visible=t>=229.0607&&t<247.89;lines.visible=t>241.6673}};
}
