// Run with node tools/check-landing.mjs. Replay the two sung “错” landings
// with the production geometry and the same squash applied before WebGL draws.
import assert from 'node:assert/strict';
import {build} from 'esbuild';
const {outputFiles:[bundle]}=await build({
 stdin:{resolveDir:process.cwd(),contents:`
  export * as T from 'three';
  export {airmail} from './src/sets/transfer/airmail';
  export {folder} from './src/sets/transfer';
  export {cast} from './src/acting/eyes';
  export {FPS,frameState,beatTime} from './src/time';
 `},bundle:true,platform:'node',format:'esm',write:false
});
const code=Buffer.from(bundle.contents).toString('base64');
const {T,airmail,folder,cast,FPS,frameState,beatTime}=await import('data:text/javascript;base64,'+code);
const material=()=>new T.MeshBasicMaterial();
const scene=new T.Scene(),camera=new T.PerspectiveCamera(49,16/9,.05,80);
const studio={dotPaint:material(),lacquer:material(),ultramarine:material(),ivory:material(),ebony:material(),
 aim(eye,target,fov){
  camera.fov=fov;camera.updateProjectionMatrix();
  camera.position.set(...eye);camera.lookAt(...target);camera.updateMatrixWorld();
 }};
const actor=cast(studio.dotPaint);
const ride=airmail(studio,scene,material(),dock=>folder(studio,dock,1,true));
const {world,ball}=ride(16),glider=ball.parent,radius=ball.geometry.parameters.radius;
const [back,pages,flap]=['back','pages','flap'].map(name=>world.getObjectByName('receiver-'+name));
assert(back&&pages&&flap,'Missing receiver folder');
const pads=world.children.filter(g=>g.children.some(m=>m.geometry?.type==='CylinderGeometry'))
 .sort((a,b)=>a.position.x-b.position.x).map(g=>({
  g,plate:g.children.find(m=>m.geometry?.type==='CylinderGeometry'&&m.position.y>0),
  check:g.children.find(m=>m.isGroup)
 }));
assert.equal(pads.length,2);
assert(pads.every(({plate,check})=>plate&&check),'Missing landing surface or check');

// Use the actual vertices for the hinged parts, and the continuous ellipsoid
// for Dot. The length of each matrix row gives its support along that axis.
const identity=new T.Matrix4(),matrix=new T.Matrix4(),point=new T.Vector3();
function bounds(root,space=identity){
 const box=new T.Box3();
 if(root===ball){
  const m=matrix.multiplyMatrices(space,ball.matrixWorld).elements;
  const r=i=>radius*Math.hypot(m[i],m[i+4],m[i+8]);
  const size=new T.Vector3(r(0),r(1),r(2)).multiplyScalar(2);
  return box.setFromCenterAndSize(point.setFromMatrixPosition(matrix),size);
 }
 root.traverseVisible(mesh=>{
  if(!mesh.isMesh||mesh===ball)return;
  matrix.multiplyMatrices(space,mesh.matrixWorld);
  const p=mesh.geometry.attributes.position;
  for(let i=0;i<p.count;i++)box.expandByPoint(point.fromBufferAttribute(p,i).applyMatrix4(matrix));
 });
 assert(!box.isEmpty(),'Missing solid geometry');
 return box;
}

// The circular rims and angled check marks can overlap Dot's bounding box.
// Invert the deformed ball's transform to measure each triangle in sphere space.
const triangle=new T.Triangle(),origin=new T.Vector3();
function surfaceGap(root){
 const local=ball.matrixWorld.clone().invert();
 let nearest=Infinity;
 root.traverseVisible(mesh=>{
  if(!mesh.isMesh||mesh===ball)return;
  matrix.multiplyMatrices(local,mesh.matrixWorld);
  const {index,attributes:{position:p}}=mesh.geometry;
  const vertex=(v,i)=>v.fromBufferAttribute(p,index?index.getX(i):i).applyMatrix4(matrix);
  for(let i=0;i<(index?.count??p.count);i+=3){
   vertex(triangle.a,i);vertex(triangle.b,i+1);vertex(triangle.c,i+2);
   triangle.closestPointToPoint(origin,point);
   nearest=Math.min(nearest,point.lengthSq());
  }
 });
 return Math.sqrt(nearest)-radius;
}

const eps=1e-6,hits=[250.14,254.26];
let count=0,leastRear=Infinity,leastFlap=Infinity,leastWing=Infinity;
function sample(t){
 const f=frameState(t,1920,1080),where=' at frame '+(t*FPS).toFixed(3);
 assert(ride(f.beat-232),'Inactive landing scene'+where);
 actor.apply(scene,camera,f);
 scene.updateMatrixWorld(true);
 count++;
 // Use world Z for the pages and local Z for the tilted flap. The inverse
 // transform's third row converts the flap gap back to world units.
 const rear=Math.max(bounds(pages).max.z,bounds(back).max.z);
 const local=flap.matrixWorld.clone().invert(),inner=bounds(flap,local).min.z;
 const m=local.elements,flapUnit=1/Math.hypot(m[2],m[6],m[10]);
 const solid=root=>{
  const box=bounds(root);
  const dz=box.min.z-rear,df=inner-bounds(root,local).max.z;
  const label=root===ball?'Dot':root===glider?'Glider':'Pad';
  assert(dz>0,label+' lost page clearance'+where);
  assert(df>0,label+' lost cover clearance'+where);
  leastRear=Math.min(leastRear,dz);
  leastFlap=Math.min(leastFlap,df*flapUnit);
  return box;
 };
 const dot=solid(ball),wing=solid(glider);
 const foldGap=surfaceGap(glider);
 assert(foldGap>=-eps,'Dot crosses glider'+where);
 const screen=dot.getCenter(point).project(camera);
 const x=960*(1+screen.x),y=540*(1-screen.y);
 const spread=(dot.max.x-dot.min.x)/(dot.max.z-dot.min.z);
 const state=pads.map(({g,plate,check},i)=>{
  const pad=solid(g),top=bounds(plate).max.y;
  // During deployment the wing tip passes the circular rim diagonally.
  // Check for a separating plane along the direction from pad to tip.
  const center=plate.matrixWorld.elements;
  const yaw=Math.atan2(wing.max.z-center[14],(i?wing.max.x:wing.min.x)-center[12]);
  const axis=new T.Matrix4().makeRotationY(yaw);
  const clearance=bounds(glider,axis).min.x-bounds(g,axis).max.x;
  assert(clearance>0,'Wing lost pad clearance'+where);
  leastWing=Math.min(leastWing,clearance);
  if(pad.intersectsBox(dot))assert(surfaceGap(g)>=-eps,'Pad or check crosses Dot'+where);
  const gap=dot.min.y-top;
  return {gap,top,x,y,foldGap,spread,check:check.visible,stretch:(dot.max.y-dot.min.y)/(2*radius),
   offset:Math.hypot(ball.matrixWorld.elements[12]-center[12],ball.matrixWorld.elements[14]-center[14])};
 });
 actor.restore();
 return state;
}

// Include the intervals between displayed frames, from docking through the
// last syllable. Also sample exact beats regardless of the export frame rate.
const hz=FPS*8;
for(let n=Math.ceil(beatTime(248)*hz);n<=Math.floor(beatTime(255.2)*hz);n++)sample(n/hz);
for(const [i,hit] of hits.entries()){
 const at=dt=>sample(beatTime(hit+dt))[i];
 const impact=at(0),load=at(.1),rebound=at(.26),rest=at(.46);
 assert(impact.offset<.15&&Math.abs(impact.gap)<eps,'Missed pad on beat '+hit);
 assert(load.top<impact.top&&Math.abs(load.gap)<eps,'Lost support under load on beat '+hit);
 assert(load.spread>1.15,'Missing overhead squash on beat '+hit);
 assert(impact.stretch<1&&rebound.stretch>1&&rebound.gap>.05,'Missing elastic rebound on beat '+hit);
 assert(!load.check&&rebound.check&&rest.check,'Incorrect check timing on beat '+hit);
 assert(Math.abs(rest.top-impact.top)<eps,'Pad did not spring back on beat '+hit);
}

// The middle bounce must touch the paper, load it and leave it again.
const fold=dt=>sample(beatTime(252+dt))[0];
const land=fold(0),press=fold(.10),launch=fold(.34);
assert(land.foldGap<eps&&press.foldGap<eps&&press.y>land.y,'Missed the paper crease');
assert(press.spread>1.1&&launch.foldGap>.16,'Missing glider rebound');
for(const [start,end] of [[250.35,252],[252.21,254.26]]){
 const at=b=>sample(beatTime(b))[0].y;
 assert(at((start+end)/2)<Math.min(at(start),at(end))-110,'Flat arc after '+start);
}
// At the native export rate, a reversal in one frame reads as a cut.
const track=[];
for(let n=Math.ceil(beatTime(248)*FPS);n<=Math.floor(104.64*FPS);n++)track.push(sample(n/FPS)[0].x);
const maxChange=Math.max(...track.slice(2).map((x,i)=>Math.abs(x-2*track[i+1]+track[i])));
assert(maxChange<5,'Abrupt horizontal reversal before minimizing');
console.log('Landing', {hits,samples:count,leastRear,leastFlap,leastWing,maxChange});
