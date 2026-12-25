import * as T from 'three';
import {wingPose,seatShadows} from './riders';
import {Atmosphere,params,V} from './helpers';

type P=[number,number,number];
function paperGeometry(){
  const pos:number[]=[],face:number[]=[];
  const facet=(a:P,b:P,c:P,k:number)=>{
    pos.push(...a,...b,...c);face.push(k,k,k);
  };
  for(const dir of [1,-1]){
    // Classic dart fold with a double keel, overfold, trailing edge and winglet.
    const nose:P=[0,.043,-1.724];
    const tail:P=[.052*dir,.02,1.03], keel:P=[.006*dir,-.29,.89];
    const inner:P=[.384*dir,.119,.91],tip:P=[1.437*dir,.341,.727];
    const rear:P=[1.126*dir,.283,.354];
    const fold:P=[1.491*dir,.476,.732];
    const point:P=[.146*dir,.046,.993];
    facet(nose,tail,keel,0);
    facet(nose,tail,point,1);
    facet(nose,point,inner,2);
    facet(nose,inner,tip,3);
    facet(rear,tip,fold,4);
    const edge:P=[.813*dir,-.018,.539];
    facet(nose,tip,edge,5);
    facet(nose,edge,keel,6);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('fold',new T.Float32BufferAttribute(face,1));
  g.computeVertexNormals();
  return g;
}
const planeVS=`
${params}
${wingPose}
attribute float fold;
attribute vec2 identity;
varying vec3 p,world,n;
varying float face,id,hero;
void main(){
  p=position;
  face=fold;
  id=identity.x;
  hero=identity.y;
  mat3 basis=mat3(instanceMatrix);
  vec3 local=position*wingScale(instanceMatrix,hero);
  local.y+=flutter(local.x,local.z,id);
  world=(instanceMatrix*vec4(local,1.)).xyz;
  n=normalize(basis*normal);
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}`;
const planeFS=`
${params}
varying vec3 p,world,n;
varying float face,id,hero;
${seatShadows}
float stripe(float x,float width) {
  float aa=max(.00035,.56*fwidth(x));
  return (1.-smoothstep(width-aa,width+aa,abs(x)))*min(1.,width*1.96/aa);
}
void main(){
  vec3 eye=normalize(cameraPosition-world);
  vec3 norm=normalize(n);
  if(dot(norm,eye)<.0)norm=-norm;
  vec3 whitePaper=vec3(1.015,.973,.932);
  vec3 vermilion=vec3(1.11,.175,.097);
  vec3 gold=vec3(1.147,.597,.214);
  vec3 blue=vec3(.16,.283,.792);
  vec3 stripeColor=id>.68?blue:vermilion;
  if(id>.89)stripeColor=gold;
  vec3 base=whitePaper;
  if(face<.5)base=blue*.65;
  else if(face<1.5)base=vermilion;
  else if(face<2.5)base=vec3(.772,.844,1.);
  else if(face<3.5){
    base=mix(whitePaper,vec3(.97,.806,.682),smoothstep(-.5,1.,p.z)*.36);
  }else if(face<4.5)base=stripeColor;
  else if(face<5.5)base=vec3(.809,.791,.937);
  else base=vec3(.49,.496,.777);
  float s=abs(p.x);
  if(id>.79&&hero<.5)base=mix(base,stripeColor,.66);
  if(id<.089&&hero<.5)base=mix(base,vec3(.49,.718,1.25),.77);
  float outer=(p.z+1.724)*.586-s;
  float back=.991-.18*s-p.z;
  float ink=stripe(outer-.071,.028)+stripe(outer-.137,.009);
  ink+=stripe(back-.043,.013);
  ink+=smoothstep(1.12,1.128,s+.066*p.z);
  if(face>=2.5)base=mix(base,stripeColor,min(1.,ink));
  if(face>=2.5&&face<3.5&&hero>.5){
    vec2 q=vec2(s-.722,p.z-.366);
    float r=length(q);
    float stamp=stripe(r-.175,.012)+stripe(r-.133,.004);
    stamp+=1.-smoothstep(.361,.392,sqrt(abs(q.x))+sqrt(abs(q.y)));
    base=mix(base,vermilion,min(1.,stamp));
    float dash=stripe(outer-.216,.012)*step(fract((p.z+s)*6.8),.36);
    base=mix(base,blue,dash);
  }
  if(face>=2.5&&id<.54)base=mix(base,vermilion,1.-smoothstep(-1.426,-1.408,p.z));
  float angle=.5+.5*dot(norm,normalize(sun+vec3(-.46,.62,.13)));
  float scatter=.5+.5*dot(-norm,sun);
  float daylight=sat(.24+.51*angle+.29*norm.y);
  vec3 indirect=mix(vec3(.227,.214,.493),vec3(.615,.64,.895),daylight);
  vec3 direct=vec3(1.,.63,.32)*(.32+.42*angle+.19*scatter);
  float vein=exp2(-sq(s-.067)*149.);
  vec3 col=base*(indirect+direct)*(1.-.29*vein);
  col*=1.-hero*.127;
  if(hero>.5)col*=1.-.16*smoothstep(.066,1.,p.z);
  col+=sunset()*.217*pow(1.-abs(dot(eye,norm)),3.);
  float d=length(world-cameraPosition);
  float shadow=length(world-jewel)-heart;
  col*=1.-.39*exp2(-max(0.,shadow)*3.);
  col+=vec3(.23,.045,.012)*exp2(-max(0.,shadow)*5.);
  if(hero>.5){
    vec3 localShadow=world-jewel;
    float zone=length(localShadow.xz-vec2(.082,.118));
    col*=1.-.241*exp2(-zone*zone*6.6);
    col+=vec3(.112,.023,.009)*exp2(-zone*zone*8.);
  }
  if(epoch>=25.9365&&face>1.5&&face<3.5)col*=1.-seatContact(p.xz,hero);
  col+=.079*(gnoise(p.xz*138.)-.5);
  float depth=1.-exp2(-max(0.,d-6.)*.029);
  vec3 fog=mix(skyLight(),haze(),.55)+sunset()*.121;
  col=mix(col,fog,depth*.86);
  float ignition=flight*smoothstep(34.,38.5,epoch);
  float scatterNear=exp2(-.7*abs(length(world)-3.5));
  vec3 rimLight=vec3(1.22,.595,.14)*scatterNear;
  col+=ignition*(rimLight*(.13+.184*angle)+vec3(.073,.095,.16));
  col+=vec3(.255,.159,.053)*white;
  gl_FragColor=vec4(col,1.);
}
`;
export function planes(u:Atmosphere,count:number,seeds:number[]){
  const geom=paperGeometry();
  const ids=new Float32Array(count*2);
  for(let i=0;i<count;i++){
    ids[2*i]=i===0?.37:seeds[i];
    ids[2*i+1]=i===0?1:0;
  }
  geom.setAttribute('identity',new T.InstancedBufferAttribute(ids,2));
  const mat=new T.ShaderMaterial({vertexShader:planeVS,fragmentShader:planeFS,uniforms:u,side:T.DoubleSide});
  const group=new T.InstancedMesh(geom,mat,count);
  group.instanceMatrix.setUsage(T.DynamicDrawUsage);
  group.frustumCulled=false;
  return group;
}

// Each ribbon is a sampled world-space flight path. Its width stays legible
// across camera edits even when the plane itself is approaching a point.
const lineVS=`
${params}
attribute vec3 nextPoint;
attribute vec4 tint;
attribute float side;
varying vec4 light;
void main(){
  vec4 p=viewMatrix*vec4(position,1.);
  vec4 q=viewMatrix*vec4(nextPoint,1.);
  vec2 delta=q.xy*p.z-p.xy*q.z;
  vec2 offset=normalize(vec2(-delta.y,delta.x)+vec2(.00000001,.0));
  float thick=max(.0011,-p.z*.00063);
  p.xy+=side*offset*thick;
  gl_Position=projectionMatrix*p;
  light=tint;
}
`;
const lineFS=`
varying vec4 light;
void main(){
  gl_FragColor=light;
}`;
export function streamers(u:Atmosphere,n:number,detail:number){
  const m=2*n*(detail+1);
  const ipos=new Float32Array(m*3);
  const next=new Float32Array(m*3);
  const sign=new Float32Array(m);
  const tint=new Float32Array(m*4);
  const ix:number[]=[];
  for(let i=0;i<n;i++)for(let j=0;j<=detail;j++){
    const k=2*(i*(detail+1)+j);
    sign[k]=1;sign[k+1]=-1;
    if(j<detail)ix.push(k,k+1,k+2,k+1,k+3,k+2);
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.BufferAttribute(ipos,3).setUsage(T.DynamicDrawUsage));
  geo.setAttribute('nextPoint',new T.BufferAttribute(next,3).setUsage(T.DynamicDrawUsage));
  geo.setAttribute('side',new T.BufferAttribute(sign,1));
  geo.setAttribute('tint',new T.BufferAttribute(tint,4).setUsage(T.DynamicDrawUsage));
  geo.setIndex(ix);
  const mat=new T.ShaderMaterial({
    uniforms:u,vertexShader:lineVS,fragmentShader:lineFS,side:T.DoubleSide,
    transparent:true,depthWrite:false,blending:T.AdditiveBlending
  });
  mat.forceSinglePass=true;
  const mesh=new T.Mesh(geo,mat);
  mesh.renderOrder=23;
  mesh.frustumCulled=false;
  const q=V();
  function plot(i:number,step:number,p:T.Vector3,colour:T.Vector3,intensity:number){
    const b=2*(i*(detail+1)+step);
    const fall=(1-step/detail);
    for(let j=b;j<=b+1;j++){
      const k=j*3;
      ipos[k]=p.x;ipos[k+1]=p.y;ipos[k+2]=p.z;
      const k4=j*4;
      tint[k4]=colour.x;tint[k4+1]=colour.y;tint[k4+2]=colour.z;
      tint[k4+3]=fall*fall*intensity;
      if(step>0){
        next[k-6]=p.x;next[k-5]=p.y;next[k-4]=p.z;
        if(step===detail){
          q.set(ipos[k-6],ipos[k-5],ipos[k-4]);
          next[k]=2*p.x-q.x;next[k+1]=2*p.y-q.y;next[k+2]=2*p.z-q.z;
        }
      }
    }
  }
  function send(amount:number){
    geo.attributes.position.needsUpdate=true;
    geo.attributes.nextPoint.needsUpdate=true;
    geo.attributes.tint.needsUpdate=true;
    geo.setDrawRange(0,amount*detail*6);
  }
  return {mesh,plot,send};
}
