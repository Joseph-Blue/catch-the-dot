import * as T from 'three';
import {Studio,XYZ,group,TAU,PI,V,seed,abs,sin,cos,range,max,min} from '../vinyl/studio';
import {R,HIT,halo,step} from './shared';
import {tablePosition,Aevents} from './table';
import {railPosition} from './skyrail';
import {orbitPosition} from './orbit';

function start(b:number){return b<304?280:b<312?304:312}
export function positionAt(b:number):XYZ{
 return b<304?tablePosition(b):b<312?railPosition(b):orbitPosition(b)
}
const eventList=[...Aevents,...HIT[1],...HIT[2],320];
const vertical=new T.Vector3(0,1,0);
// An analytic trail, recomputed from beat time rather than temporal feedback.
// This keeps frame stepping and parallel workers identical.
function ribbon(s:Studio,n:number,clearance:(point:T.Vector3)=>number){
 const samples=27,across=7;const spine=new T.BufferGeometry();
 const points=new T.BufferAttribute(new Float32Array(samples*across*3),3).setUsage(T.DynamicDrawUsage);
 const colors=new T.BufferAttribute(new Float32Array(samples*across*4),4).setUsage(T.DynamicDrawUsage);
 const indices:number[]=[];
 for(let i=0;i<samples;i++){
  const f=i/(samples-1);
  const color=new T.Color(n===0?'#ffe68f':'#fff9fc').lerp(new T.Color(n===0?'#ff3212':'#ff4d18'),Math.pow(f,.44));
  for(let j=0;j<across;j++){
   const k=i*across+j;
   const p=i*across+(j+1)%across;
   if(i<samples-1)indices.push(k,p,k+across,p,p+across,k+across);
   colors.setXYZ(k,color.r,color.g,color.b);
  }
 }
 spine.setIndex(indices);spine.setAttribute('position',points);spine.setAttribute('color',colors);
 const mat=new T.MeshBasicMaterial({vertexColors:true,depthWrite:false,transparent:true,side:T.DoubleSide,blending:T.AdditiveBlending});
 mat.forceSinglePass=true;
 const item=new T.Mesh(spine,mat);s.world.add(item);item.frustumCulled=false;
 const locations=Array.from({length:samples},()=>new T.Vector3());
 const tangent=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3(),p=new T.Vector3();
 return (b:number,opacity:number)=>{
  mat.opacity=opacity;
  const d=n===0?.316:.245;
  for(let i=0;i<samples;i++)locations[i].set(...positionAt(max(start(b),b-i*d/(samples-1))));
  const speed=Math.min(1,locations[0].distanceTo(locations[samples-1])/.68);
  item.visible=b>281&&speed>.18;
  if(!item.visible)return;
  for(let i=0;i<samples;i++){
   const t=i/(samples-1);
   tangent.subVectors(locations[min(i+1,samples-1)],locations[max(0,i-1)]).normalize();
   right.crossVectors(tangent,abs(tangent.y)>.94?V(1,0,0):vertical).normalize();
   up.crossVectors(tangent,right).normalize();
   const radius=(n===0?.156:.046)*(1-t)*speed;
   const alpha=(1-t)*(n===0?.74:.93);
   for(let j=0;j<across;j++){
    const theta=TAU*j/across;
    p.copy(locations[i]).addScaledVector(right,radius*cos(theta)+(n===0?0:.14*(1-t))).addScaledVector(up,radius*sin(theta));
    points.setXYZ(i*across+j,p.x,p.y,p.z);
    colors.setW(i*across+j,alpha*clearance(p))
   }
  }
  points.needsUpdate=colors.needsUpdate=true
 }
}
export function flashes(s:Studio,glow:T.Texture){
 const center=V(0,0,0),ray=V(0,0,0),delta=V(0,0,0),point=V(0,0,0);
 // The camera can travel directly behind the trail. Fade only the foreground
 // part that crosses the face, measured in projected radii of the ball.
 function clearance(p:T.Vector3){
  delta.copy(p).sub(s.camera.position);
  const k=delta.dot(ray)/ray.lengthSq();
  return k<=0||k>=1?1:step(delta.addScaledVector(ray,-k).length()/(R*k),.65,1.02);
 }
 const trails=[ribbon(s,0,clearance),ribbon(s,1,clearance)];
 const cluster=group(s.world);
 const star=halo(cluster,glow,0,.19,0,'#ffe5a0',2.61,.8);
 const geo=new T.OctahedronGeometry(1),m=new T.MeshBasicMaterial({color:'#ffffff'});
 const pieces=new T.InstancedMesh(geo,m,37);pieces.frustumCulled=false;cluster.add(pieces);
 const unit=new T.Object3D(),dir=new T.Vector3(),axis=V(0,1,0);
 const ringEnergy=new T.MeshBasicMaterial({color:'#ffe578',depthWrite:false,transparent:true,opacity:.81});
 const shock=new T.Mesh(new T.TorusGeometry(1,.021,5,60).rotateX(-PI/2),ringEnergy);cluster.add(shock);
 // A glow sprite spans the entire head, so feather its pixels individually.
 // The ring keeps the same falloff while crossing the eyes in a bend.
 for(const mat of [star.material,ringEnergy]){
  mat.onBeforeCompile=shader=>{
   shader.uniforms.ballCenter={value:center};
   const coord='varying vec3 vBallOffset;\n';
   shader.vertexShader=coord+'uniform vec3 ballCenter;\n'+shader.vertexShader.replace('#include <logdepthbuf_vertex>',`
    #include <logdepthbuf_vertex>
    vec4 ballClip=projectionMatrix*viewMatrix*vec4(ballCenter,1.);
    vec2 lens=vec2(projectionMatrix[0][0],projectionMatrix[1][1]);
    vBallOffset=vec3((gl_Position.xy*ballClip.w-ballClip.xy*gl_Position.w)/lens,gl_Position.w);
   `);
   shader.fragmentShader=coord+shader.fragmentShader.replace('#include <map_fragment>',`
    #include <map_fragment>
    diffuseColor.a*=smoothstep(.61,1.08,length(vBallOffset.xy/vBallOffset.z)/${R});
   `);
  }
 }
 const warm=new T.Color('#ff7f13'),cool=new T.Color('#fff8d4');
 for(let i=0;i<37;i++)pieces.setColorAt(i,warm.clone().lerp(cool,seed(i*3.792)));
 const spark=new T.PointLight('#ffd982',2.22,3.2,2);cluster.add(spark);spark.position.y=.86;
 return (b:number,trail=1)=>{
  center.set(...positionAt(b));
  ray.copy(center).sub(s.camera.position);
  trails[0](b,trail);trails[1](b,trail);
  const startTime=eventList.findLast(t=>b>=t),life=.66;
  cluster.visible=!!startTime&&b-startTime<life&&startTime>=start(b);
  if(!startTime||!cluster.visible)return;
  const u=range(b,startTime,startTime+life),dist=1-(1-u)**2;
  cluster.position.set(...positionAt(startTime));
  spark.intensity=3.176*(1-u)**4;
  shock.scale.setScalar(.31+1.32*dist);
  shock.position.y=.021+dist*.27;
  ringEnergy.opacity=.74*(1-u)**2;
  star.material.opacity=.77*(1-u)**4;
  for(let i=0;i<37;i++){
   const a=(i*2.4+startTime*1.39),z=seed(i+13+startTime*.78)*1.21;
   dir.set(cos(a)*cos(z),sin(z),sin(a)*cos(z));
   const r=seed(i*45.7+startTime);
   unit.position.copy(dir).multiplyScalar(.34+(.4+1.57*r)*dist);unit.position.y-=u*u*.43;
   unit.quaternion.setFromUnitVectors(axis,dir);
   const width=(.024+r*.028)*(1-u);unit.scale.set(width,width*(i%3===1?1.67:4.12),width);
   unit.scale.multiplyScalar(max(.001,clearance(point.copy(unit.position).add(cluster.position))));
   unit.updateMatrix();pieces.setMatrixAt(i,unit.matrix)
  }
  pieces.instanceMatrix.needsUpdate=true
 }
}
