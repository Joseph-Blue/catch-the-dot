import * as T from 'three';
import {box,cylinder,dome,flat,group,mesh,paint,ring,Studio,weld,XYZ} from '../vinyl/studio';
import {arc,beatTime,frac,hash,lerp,ramp,smooth} from '../../time';
import {perform} from '../../acting';

const radius=.383,faceY=.056,firstHit=18.14,secondHit=22.26;

// A sheet peels up into a paper glider. Its central crease is the ball's seat.
function plane(s:Studio,root:T.Group){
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
 const ball=dome(g,s.dotPaint,[0,.41,.2],radius,48);
 return {g,ball};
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
  const left=ramp(16.94,firstHit,b),right=ramp(firstHit,secondHit,b),recover=ramp(secondHit,23.23,b);
  const bx=-1.72*left+3.44*right-1.72*recover;
  const jump=.86*arc(left)+.96*arc(right)+.65*arc(recover);
  craft.ball.scale.set(1/craft.g.scale.x,1,1/craft.g.scale.z);
  craft.ball.position.x=bx/craft.g.scale.x;
  craft.ball.position.y=.415+.19*arc(frac(b))*(1-beyond)+.26*beyond+jump;
  catchFile(1,1,0);
  catches.forEach(({g,tick},i)=>{
   const dt=b-(i?secondHit:firstHit),press=arc(dt/.36);
   const reveal=smooth(16.24+.46*i,17.43+.35*i,b);
   // Slide along the sloping inside cover as the receiver unfolds and yields.
   g.position.y=lerp(-1.42,.49,reveal)-.16*press;
   g.position.z=-8.79-.52*(1-reveal)-.11*press;
   g.scale.setScalar(.01+.99*reveal);
   const contact=1-smooth(.035,.17,Math.abs(dt));
   if(contact>0){
    // The glider is pitched, so squash and sideways bulge both contribute
    // to the vertical radius. Hold the bottom on the moving pad at impact.
    const stretch=perform(beatTime(b+232),b+232).stretch;
    const cs=Math.cos(craft.g.rotation.x),sn=Math.sin(craft.g.rotation.x);
    const extent=radius*Math.hypot(cs*stretch,sn/Math.sqrt(stretch));
    const seat=(g.position.y+faceY+extent-y+sn*craft.ball.position.z*craft.g.scale.z)/cs;
    craft.ball.position.y=lerp(craft.ball.position.y,seat,contact);
   }
   // Raise the check from its foot once the ball has cleared the face.
   const stamp=smooth(.105,.42,dt),size=stamp+.52*arc(stamp);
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
  const overhead=smooth(14.74,16.86,b),push=smooth(17,22,b);
  const eye:XYZ=[-.28+.46*arc(u)+.28*overhead,2.01+3.82*overhead-.44*push,run+4.22-3.21*overhead];
  const boarding=1-smooth(12.01,13.64,b);
  const target:XYZ=[x*.47,y-.41-.533*boarding,run-.12+.68*overhead];
  s.aim(eye,target,49-.8*arc(u),0,.84,.29-.28*dive,[x,y,run]);
  return {world,ball:craft.ball};
 };
}
