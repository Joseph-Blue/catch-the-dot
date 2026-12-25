import * as T from 'three';
import {type Studio,type XY,PI,TAU,sin,cos,group,box,mesh,weld,paint,ring,cylinder} from '../vinyl/studio';
import {type Finishes,impact,step} from './shared';
import {Aevents} from './mission';

const paintCodes=['#ff5186','#69cfff','#ffbd33','#3bffdb','#ffb934','#5bffe7','#95efef'];
const shoes=[[Aevents[8],Aevents[13]],[Aevents[5],Aevents[9],Aevents[14]]];
const white=new T.Color('#fff7c4'),amber=new T.Color('#ffb523');
const violet=new T.Color('#394470'),slate=new T.Color('#263554');

type Lamp={station:number,phase:number,colour:T.Color};
function punch(points:XY[]){
 const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
 return new T.ShapeGeometry(shape).rotateX(-PI/2);
}

// A strip of sunk glass arrows, a pair of apron runways and a bank of four
// award lights. All offsets follow the playfield, including the soft bloom.
export function makeInserts(s:Studio,base:T.Group,m:Finishes,glow:T.Texture,caps:[number,number][],times:number[][]){
 // The metal lips sit flush in the glass. Keep even the top of a lens
 // under the ball when a paddle sends it rolling over the star bank.
 const panel=group(base,0,.001,0);panel.scale.y=.4;
 const stock=group(panel),rim=paint('#d2a254',.28,.69);
 const deep=paint('#061232',.28,.28);
 const arrow=punch([[0,.14],[-.235,-.036],[-.235,-.153],[0,-.02],[.235,-.153],[.235,-.036]]);
 const pointer=punch([[0,.133],[-.21,-.118],[0,-.061],[.21,-.118]]);
 const palm:XY[]=[];
 for(let j=0;j<10;j++){
  const a=j*PI/5,r=j%2?.082:.167;
  palm.push([r*sin(a),r*cos(a)]);
 }
 const star=punch(palm);
 const dash=new T.PlaneGeometry(.039,.105).rotateX(-PI/2);
 const pool=new T.PlaneGeometry(1,1).rotateX(-PI/2);
 const glint=punch([[-.115,.105],[-.042,.152],[.051,.158],[-.048,.133]]);
 const events=[...times,...shoes,[303.52]];
 const channels=events.flatMap((list,i)=>list.map(beat=>({beat,i}))).sort((a,b)=>a.beat-b.beat);
 const colours=paintCodes.map(t=>new T.Color(t));
 const active=new Float32Array(events.length),flash=new Float32Array(events.length);
 const rankLights=Array.from({length:4},()=>new T.Color());
 const banks=new Map<T.BufferGeometry,{where:T.Matrix4,source:Lamp,gain:number}[]>();
 const sources:Lamp[]=[];
 const place=new T.Object3D();
 function lamp(station:number,phase:number):Lamp{
  const source={station,phase,colour:new T.Color()};
  sources.push(source);return source;
 }
 function add(shape:T.BufferGeometry,source:Lamp,x:number,z:number,a:number,scale:number,gain=1){
  place.position.set(x,shape===pool?.023:.016,z);
  place.scale.setScalar(scale);place.rotation.y=a;place.updateMatrix();
  if(!banks.has(shape))banks.set(shape,[]);
  banks.get(shape)!.push({where:place.matrix.clone(),source,gain});
 }
 function recess(geo:T.BufferGeometry,x:number,z:number,a:number,k:number){
  const trim=mesh(stock,geo,rim,x,.007,z);
  trim.scale.setScalar(k*1.29);trim.rotation.y=a;
  const well=mesh(stock,geo,deep,x,.011,z);
  well.scale.setScalar(k*1.16);well.rotation.y=a;
 }
 // A lane has a luminous point, two feathers and ten passing lights. The
 // first and second halves of each side track point in opposite directions.
 function lane(i:number,from:XY,to:XY,size:number){
  const [x,z]=from,rx=to[0]-x,rz=to[1]-z;
  const a=Math.atan2(-rx,-rz),n=Math.hypot(rx,rz);
  const w=size*.344;
  for(const d of [-1,1]){
   const xx=x+d*w*cos(a),zz=z-d*w*sin(a);
   box(stock,deep,[xx+rx*.5,.006,zz+rz*.5],[.098*size,.006,n+size*.191],0).rotation.y=a;
   box(stock,rim,[xx+rx*.5+d*.052*size*cos(a),.006,zz+rz*.5-d*.052*size*sin(a)],[.016*size,.008,n+size*.191],0).rotation.y=a;
   for(let k=0;k<5;k++){
    const t=k/4;
    add(dash,lamp(i,t),xx+rx*t,zz+rz*t,a,size*.9);
   }
  }
  for(let k=0;k<3;k++){
   const u=k*.5,xx=x+rx*u,zz=z+rz*u;
   const shape=k===2?pointer:arrow,source=lamp(i,u);
   recess(shape,xx,zz,a,size);
   add(shape,source,xx,zz,a,size);
   add(pool,source,xx,zz,a,.72*size,.32);
  }
 }
 for(let i=0;i<4;i++){
  const [x,z]=caps[i],[u,v]=caps[(i+2)%4];
  const span=Math.hypot(x-u,z-v);
  const back=(r:number):XY=>[x+(u-x)*r/span,z+(v-z)*r/span];
  const k=i%2?.94:.812;
  lane(i,back(1.335+k*.65),back(1.335),k);
 }
 for(const d of [-1,1])lane(d<0?4:5,[1.25*d,2.61],[1.002*d,3.432],.975);
 lane(6,[0,-3.402],[0,-4.054],.897);

 // Four star portholes follow the lower rim of the planetarium. Each one
 // echoes its station's colour with a small matched jewel in the surround.
 for(let i=0;i<4;i++){
  const x=(i-1.5)*.546,z=1.277-.166*x*x;
  cylinder(stock,deep,[x,.004,z],.258,.007,40);
  ring(stock,s.gold,[x,.01,z],.232,.012,44,6);
  ring(stock,s.chrome,[x,.01,z],.199,.005,44,5);
  const jewel=lamp(i+7,0);
  add(star,jewel,x,z,0,1.035);
  add(pool,jewel,x,z,0,.892,.38);
  mesh(stock,glint,m.lamp,x,.018,z);
  for(const d of [-1,1]){
   box(stock,s.gold,[x+d*.217,.01,z],[.048,.012,.029],0).rotation.y=.22*x;
  }
 }
 weld(stock);
 stock.traverse(o=>{o.castShadow=false});
 // All lit surfaces share four draw calls. Their halos are horizontal as well,
 // so no sprite can pass in front of a character or the floating gears.
 const tint=new T.Color();
 const update=Array.from(banks,([shape,list])=>{
  const mat=shape===pool?new T.MeshBasicMaterial({map:glow,blending:T.AdditiveBlending,transparent:true,depthWrite:false}):new T.MeshBasicMaterial();
  const inst=new T.InstancedMesh(shape,mat,list.length);
  list.forEach(({where},k)=>inst.setMatrixAt(k,where));
  panel.add(inst);
  return ()=>{
   for(const [k,{source,gain}] of list.entries())inst.setColorAt(k,tint.copy(source.colour).multiplyScalar(gain));
   inst.instanceColor!.needsUpdate=true;
  };
 });
 return (b:number)=>{
  const next=channels.findIndex(event=>event.beat>b);
  active.fill(0);
  if(next>=0){
   const {i}=channels[next];
   const start=channels[next-1]?.beat??283.41;
   active[i]=step(b,start,start+.115);
  }
  for(let i=0;i<events.length;i++)flash[i]=impact(b,events[i],6.5);
  for(let i=0;i<4;i++){
   const [first]=times[i],last=times[i].at(-1)!;
   const remembered=step(b,first,first+.087)*(1-step(b,Aevents[14]-.32,Aevents[14]));
   const locked=step(b,last,last+.072);
   const lit=Math.max(remembered,locked);
   rankLights[i].copy(violet).lerp(colours[i],lit).lerp(white,flash[i]*.78)
    .multiplyScalar(.775+.36*lit+.44*locked+flash[i]);
  }
  for(const {station:i,phase,colour} of sources){
   if(i>=7){colour.copy(rankLights[i-7]);continue;}
   const attack=active[i],hit=flash[i];
   const sweep=(.5+.5*cos(TAU*(b*1.811-.475*phase)))**2;
   colour.copy(slate).lerp(amber,attack).lerp(white,attack*sweep*.95)
    .lerp(colours[i],Math.min(1,hit*2.3)).lerp(white,hit*.75)
    .multiplyScalar(1+attack*sweep*.92+hit*.76);
  }
  for(const send of update)send();
 };
}
