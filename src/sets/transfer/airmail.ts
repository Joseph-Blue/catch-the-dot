import * as T from 'three';
import {box,cylinder,dome,flat,group,mesh,paint,ring,Studio,weld,XYZ} from '../vinyl/studio';
import {arc,beatTime,frac,hash,lerp,ramp,smooth} from '../../time';
import {perform} from '../../acting';

const radius=.383,faceY=.056,firstHit=18.14,foldHit=20,secondHit=22.26;
const takeoff=16.76,loadTime=.21;
// Constant-speed travel with short banks at both ends. While the folder
// window is folding away, ease out longer to meet the desktop trajectory.
function glide(q:number,ease:number){
 const d=Math.min(q,1-q);
 const slide=(d<ease?d*d/(2*ease):d-ease/2)/(1-ease);
 return q<.5?slide:1-slide;
}
const pressure=(age:number)=>age<=0||age>=loadTime?0:Math.sin(Math.PI*age/loadTime);

// A sheet peels up into a paper glider. Its central crease is the ball's seat.
export function foldedLetter(root:T.Group){
 const g=group(root);
 const upper=paint('#fffdf3',.71),under=paint('#91bbf5',.63),fold=paint('#6488d7',.66);
 const stripe=paint('#1c45ce',.56),stamp=paint('#ff4328',.46);
 for(const m of [upper,under,fold,stripe,stamp])m.side=T.DoubleSide;
 const face=(mat:T.Material,a:XYZ,b:XYZ,c:XYZ)=>{
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c],3));
  geo.computeVertexNormals();mesh(g,geo,mat);
 };
 for(const side of [-1,1]){
  const nose:XYZ=[0,.075,-1.68],tip:XYZ=[1.46*side,.31,.995],heel:XYZ=[.12*side,.01,.62],tail:XYZ=[0,-.37,.62];
  face(upper,nose,tip,heel);face(under,nose,heel,tail);
  face(fold,nose,[.067*side,.024,.67],tail);
  const on=(u:number,v:number):XYZ=>[nose[0]*(1-u-v)+tip[0]*u+heel[0]*v,
    nose[1]*(1-u-v)+tip[1]*u+heel[1]*v+.006,nose[2]*(1-u-v)+tip[2]*u+heel[2]*v];
  face(stripe,on(.25,.035),on(.9,.036),on(.85,.124));
  face(stamp,on(.9,.018),on(.991,.004),on(.82,.166));
 }
 weld(g);
 return g;
}
function plane(s:Studio,root:T.Group){
 const g=foldedLetter(root);
 // The crease is higher than the two wing planes. Cache the ten folded
 // triangles before adding the passenger, so the seat follows the actual
 // paper even as the foreshortened glider changes width.
 const faces:T.Triangle[]=[];
 g.traverse(m=>{
  if(!(m instanceof T.Mesh))return;
  const {index,attributes:{position}}=m.geometry;
  const vertex=(i:number)=>new T.Vector3().fromBufferAttribute(position,index?index.getX(i):i);
  for(let i=0;i<(index?.count??position.count);i+=3)
   faces.push(new T.Triangle(vertex(i),vertex(i+1),vertex(i+2)));
 });
 const ball=dome(g,s.dotPaint,[0,.41,.2],radius,48);
 const scaled=faces.map(()=>new T.Triangle());
 const scale=new T.Vector3(),center=scale.clone(),nearest=scale.clone();
 function seat(stretch:number,width:number){
  // Inverse squash reduces the ellipsoid to a sphere. Find the lowest
  // point over the crease with no penetration, to subpixel precision.
  const k=Math.sqrt(stretch);
  scale.set(g.scale.x*k/width,1/stretch,g.scale.z*k*width);
  faces.forEach((face,i)=>{
   const side=scaled[i].copy(face);
   side.a.multiply(scale);side.b.multiply(scale);side.c.multiply(scale);
  });
  center.set(0,0,.2*scale.z);
  let lo=0,hi=2*radius;
  for(let i=0;i<21;i++){
   center.y=(lo+hi)*.5;
   const touch=scaled.some(t=>t.closestPointToPoint(center,nearest).distanceToSquared(center)<radius*radius);
   if(touch)lo=center.y;else hi=center.y;
  }
  return hi*stretch;
 }
 return {g,ball,seat};
}

export function airmail(s:Studio,root:T.Group,paper:T.Material,folder:(parent:T.Group)=>((b:number,p:number,j:number)=>void)){
 const world=group(root),craft=plane(s,world);
 const dock=group(world,-3.54*3.5,-2.6,-13.5);
 dock.scale.setScalar(3.5);
 const catchFile=folder(dock);
 const corridor=group(world);
 const cobalt=paint('#113ed8',.32),navy=paint('#091c66',.5),white=paint('#fff8dc',.3),signal=flat('#ffde14'),rim=paint('#ffa41c',.37);
 box(corridor,navy,[0,-3.01,-3],[21,.19,34]);
 for(let k=0;k<27;k++){
  const z=11-k;
  box(corridor,k%4?cobalt:white,[0,-2.9,z],[6,.05,.11],0);
 }
 for(const side of [-1,1]){
  box(corridor,cobalt,[side*3,-2.77,-3],[.54,.37,34]);
  box(corridor,signal,[side*2.96,-2.55,-3],[.092,.074,34]);
  for(let j=0;j<7;j++){
   const z=8-3*j;
   // Repeated index tabs act as mileposts. Successive tabs pass the dolly.
   box(corridor,cobalt,[side*4.85,-.04,z],[.49,6.58,.38],.08);
   box(corridor,rim,[side*4.5,2.66,z],[.4,.46,.41],.04);
   box(corridor,signal,[side*4.51,2.66,z+.23],[.31,.23,.04],.02);
   for(let k=0;k<3;k++)box(corridor,white,[side*4.8,-.82+k*.38,z+.21],[.3,.18,.062],.02);
  }
 }
 weld(corridor);
 const pages=Array.from({length:36},(_,i)=>{
  const side=i%2?1:-1,z=9-1.04*Math.floor(i/2);
  const g=group(world,side*4.05,-2.28,z);
  const page=mesh(g,new T.PlaneGeometry(2.63,5.4),paper,0,2.7,0);
  page.rotation.y=.19*side;page.castShadow=false;
  return {g,side,z};
 });
 const streaks=Array.from({length:28},(_,i)=>{
  const g=box(world,i%3?white:signal,[0,0,0],[.025,.025,.34+hash(i)*1.22],0);
  g.castShadow=false;g.receiveShadow=false;
  const side=(i%2?1:-1);
  g.position.set(side*(1.88+hash(i+3)*2.04),-2+hash(i+68)*4.3,0);
  return g;
 });
 // At the end of the flight, look over the lip of the actual folder.
 // On the two sung "错" the receiver punches a pair of enamel check marks.
 const catches=[-1,1].map((side,i)=>{
  const g=group(world,side*1.72,.35,-8.79);
  cylinder(g,navy,[0,-.08,0],.74,.14);
  cylinder(g,white,[0,faceY-.04,0],.66,.08);
  ring(g,rim,[0,.049,0],.676,.056);
  const tick=group(g);
  for(const [x,z,angle,len] of [[-.215,.106,-.68,.39],[.098,.002,.84,.748]]){
   const bar=box(tick,side<0?s.lacquer:s.ultramarine,[x,.13,z],[len,.15,.168],.048);
   bar.rotation.y=angle;
  }
  weld(tick);return {g,tick};
 });
 return (b:number,minimizing=false)=>{
  const u=ramp(11.97,16,b),beyond=smooth(15.1,18,b);
  world.visible=minimizing||(b>=11.97&&b<23.22);
  if(!world.visible)return false;
  const dive=smooth(.72,1,u),run=lerp(7.55,-8.55,u)-beyond*.17;
  const x=1.03*Math.sin(2*Math.PI*u-.61)*(1-dive);
  const y=.04+.36*arc(u)+1.31*dive-1.14*beyond;
  craft.g.position.set(x,y,run);
  craft.g.rotation.set(-.13+.06*dive,-.26*Math.cos(2*Math.PI*u-.61)*(1-dive),.29*Math.sin(2*Math.PI*u-.61)*(1-dive));
  craft.g.scale.set(1-.35*beyond,1,1-.59*dive);
  const overhead=smooth(14.74,16.86,b),push=smooth(17,22,b);
  const eye:XYZ=[-.28+.46*arc(u)+.28*overhead,2.01+3.82*overhead-.44*push,run+4.22-3.21*overhead];
  const ball=craft.ball;
  ball.scale.set(1/craft.g.scale.x,1,1/craft.g.scale.z);
  ball.position.set(0,.415+.19*arc(frac(b))*(1-beyond)+.26*beyond,.2);
  if(b>16){
   // Four beats between stamps would leave Dot floating across the
   // folder. Spring off the glider's crease on the intervening downbeat.
   const stretch=perform(beatTime(b+232),b+232).stretch;
   const cs=Math.cos(craft.g.rotation.x),sn=Math.sin(craft.g.rotation.x);
   // Keep volume constant. The pads compress along the crease as well
   // as vertically so the overhead camera can see the squeeze.
   const flex=pressure(b-foldHit);
   const width=1+.106*(pressure(b-firstHit)+pressure(b-secondHit))+.077*flex;
   const seat=craft.seat(stretch,width);
   ball.scale.x*=width;
   ball.scale.z/=width;
   craft.g.position.y-=.081*flex;
   if(b<=takeoff){
    ball.position.y=lerp(ball.position.y,seat,smooth(16,16.58,b));
   }else{
    const left=b<foldHit,hit=left?firstHit:secondHit;
    const inbound=b<=hit,press=pressure(b-hit);
    const q=inbound?ramp(left?takeoff:foldHit+loadTime,hit,b):
     ramp(hit+loadTime,left?foldHit:23.48,b);
    const toPad=inbound?q:1-q,loft=4*q*(1-q);
    const height=left?(inbound?.77:1.02):(inbound?1.16:.48);
    const depth=left?(inbound?.205:.29):(inbound?.28:.135);
    const extent=radius*Math.hypot(cs*stretch,sn/(width*Math.sqrt(stretch)));
    const pad=.49+faceY+extent-.123*press;
    const keel=craft.g.position.y+seat*cs-.2*craft.g.scale.z*sn;
    const top=lerp(keel,pad,toPad)+height*loft;
    const bank=glide(toPad,.066);
    const z=lerp(run+sn*seat+.2*craft.g.scale.z*cs,-8.79,bank)-depth*4*bank*(1-bank);
    // The camera is nearly overhead. Bank the arc towards the back of the
    // folder, and compensate the lateral travel for perspective at the apex.
    const travel=glide(toPad,!left&&!inbound?.2:.11);
    const x=(left?-1:1)*1.72*travel*(eye[1]-top)/(eye[1]-.49-faceY-radius);
    const dy=top-craft.g.position.y,dz=z-run;
    ball.position.set(x/craft.g.scale.x,cs*dy+sn*dz,(cs*dz-sn*dy)/craft.g.scale.z);
   }
  }
  catchFile(1,1,0);
  catches.forEach(({g,tick},i)=>{
   const dt=b-(i?secondHit:firstHit),press=pressure(dt);
   const reveal=smooth(16.24+.46*i,17.43+.35*i,b);
   // Both pads give beneath the passenger and recoil before the tick rises.
   g.position.y=lerp(-1.42,.49,reveal)-.123*press;
   g.position.z=-8.79-.52*(1-reveal);
   g.scale.setScalar(.01+.99*reveal);
   // Raise the check from its foot once the ball has cleared the face.
   const stamp=smooth(loadTime,.455,dt),size=stamp+.52*arc(stamp);
   tick.visible=size>0;
   tick.scale.setScalar(size);
   tick.position.y=faceY-.055*size;
  });
  pages.forEach(({g,side,z})=>{
   const open=smooth(-3.8,.1,z-run);
   g.rotation.z=side*(.39-.92*open);
  });
  streaks.forEach((o,i)=>{
   o.visible=b<16;o.position.z=run-7+13*frac(hash(i+88)+u*1.58)
  });
  const boarding=1-smooth(12.01,13.64,b);
  const target:XYZ=[x*.47,y-.41-.533*boarding,run-.12+.68*overhead];
  s.aim(eye,target,49-.8*arc(u),0,.84,.29-.28*dive,[x,y,run]);
  return {world,ball:craft.ball};
 };
}
