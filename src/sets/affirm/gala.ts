import * as T from 'three';
import {Studio,XYZ,group,box,cylinder,dome,mesh,ring,turn,tube,weld,paint,PI,TAU} from '../vinyl/studio';
import {hash,smooth} from '../../time';

const {sin,cos}=Math;

// A pair of enamel bandstands frame the award. The canopy is sewn in
// separate, bowed gores so the scallops catch light as the lens rises.
export function gala(s:Studio,stage:T.Group){
 const set=group(stage);
 const coral=paint('#f65f61',.31),teal=paint('#28c4bd',.35),blue=paint('#3983db',.3);
 const shell=paint('#fff1cc',.42),ink=paint('#33347e',.28);
 const lemon=paint('#ffd54a',.28),peach=paint('#ffa988',.32),honey=paint('#cc8062',.42);
 const lamp=new T.MeshStandardMaterial({color:'#ffefd0',emissive:'#ffda66',emissiveIntensity:.73});
 const panels=16,arc=TAU/panels;
 const canopy=new T.LatheGeometry([[2.54,0],[2.54,.063],[2.17,.19],[1.57,.45],[1.02,.82],[.56,1.26],[.19,1.75],[.08,1.98]].map(v=>new T.Vector2(...v)),6,-arc/2,arc);
 const valance=new T.Shape();
 valance.moveTo(-.484,.02);valance.lineTo(.484,.02);valance.lineTo(.484,-.131);
 valance.bezierCurveTo(.4,-.59,-.4,-.59,-.484,-.131);valance.closePath();
 const trim=new T.ExtrudeGeometry(valance,{depth:.055,bevelSize:.016,bevelThickness:.018,bevelSegments:2,curveSegments:8});
 function pavilion(x:number,y:number,z:number,tint:T.Material,size:number){
  const stagelet=group(set,x,y,z);stagelet.scale.setScalar(size);
  cylinder(stagelet,ink,[0,-6.13,0],2.42,7.77,32);
  cylinder(stagelet,tint,[0,-2.31,0],2.52,.31,32);
  cylinder(stagelet,shell,[0,-2.168,0],2.47,.126,32);
  ring(stagelet,s.gold,[0,-2.47,0],2.43,.094,32,6);
  ring(stagelet,s.gold,[0,-2.092,0],2.09,.059,32,6);
  cylinder(stagelet,honey,[0,-.018,0],2.47,.093,32);
  cylinder(stagelet,tint,[0,-.081,0],1.91,.062,32);
  cylinder(stagelet,s.brass,[0,-1.964,0],.414,.326,18);
  dome(stagelet,lamp,[0,-.422,0],.265,14);
  cylinder(stagelet,s.gold,[0,-.855,0],.101,2.55,16);
  for(let i=0;i<panels;i++){
   const leaf=group(stagelet);leaf.rotation.y=i*arc;
   const cloth=i%2?tint:shell;
   mesh(leaf,canopy,cloth);mesh(leaf,trim,cloth,0,0,2.477);
   dome(leaf,lamp,[0,-.22,2.553],.079,10);
   if(i%2===0){
    cylinder(leaf,s.brass,[0,-1.14,2.079],.062,2.21,12);
    cylinder(leaf,tint,[0,-1.88,2.079],.128,.45,12);
    dome(leaf,lamp,[0,-.602,2.079],.127,12);
   }
   box(leaf,shell,[0,-2.92,2.4],[.41,.83,.085],.032,1);
  }
  ring(stagelet,s.gold,[0,.019,0],2.511,.058,48,7);
  cylinder(stagelet,s.brass,[0,2.51,0],.06,1.55,12);
  dome(stagelet,lemon,[0,2.03,0],.175,12);
  dome(stagelet,s.gold,[0,3.3,0],.146,12)
 }
 for(const side of [-1,1]){
  pavilion(side*7.55,3.31,-6.15,side>0?teal:coral,1);
  pavilion(side*4.48,1.09,-15.2,side<0?teal:peach,.79);
  pavilion(side*12.7,2.09,-9.72,blue,.91);
 }
 // Curved flags follow the actual catenary, with a folded front and back.
 const shape=new T.Shape();
 shape.moveTo(-.36,0);shape.lineTo(.36,0);shape.lineTo(0,-.84);shape.closePath();
 const triangle=new T.ExtrudeGeometry(shape,{depth:.036,bevelThickness:.016,bevelSize:.011,bevelSegments:1});
 const cable=(u:number):XYZ=>[(u-.5)*15.1,6.37-1.54*4*u*(1-u),-6.15-1.21*sin(u*PI)];
 tube(set,s.brass,Array.from({length:17},(_,i)=>cable(i/16)),.031,32,6);
 const paintOrder=[blue,shell,coral,lemon,teal];
 for(let i=0;i<16;i++){
  const u=(i+.5)/16;
  const flag=mesh(set,triangle,paintOrder[i%5],...cable(u));
  flag.rotation.set(-.29+.11*sin(i),.09*cos(i),Math.atan(.409*(2*u-1)),'ZXY');
 }
 // Rim of the orchestra pit behind the belt. Warm lights separate its edge
 // from the sky without adding lines across the medal.
 for(let i=-16;i<=16;i++){
  const bar=group(set,i*.72,-.9-.42*cos(i*.19),-5.34+.005*i*i);
  box(bar,i%2?blue:teal,[0,-.78,0],[.708,2.73,.42],.046,1);
  box(bar,shell,[0,.53,.017],[.712,.38,.49],.045,1);
  dome(bar,lamp,[0,.552,.237],.135,10);
 }
 weld(set);
 for(const piece of set.children)piece.castShadow=false;

 // Silk balloon clusters are tethered to the two short blue posts.
 // Their strings pivot with them, then peel away as the red ball takes off.
 const colors=[paint('#ff849b',.26,.11),paint('#45ddd5',.25,.13),paint('#ffb65e',.25,.14),paint('#7bafff',.246,.16)];
 const balloons=Array.from({length:6},(_,i)=>{
  const d=i<3?-1:1,k=i%3;
  const g=group(stage,d*4.18,2.61,-3.59);
  const tint=colors[(i+1)%4];
  const len=[1.13,2.3,1.36][k]+.26*hash(i+91);
  const radius=[.636,.725,.635][k];
  const top=group(g,0,len,0);top.scale.setScalar(radius);
  turn(top,tint,0,0,[[0,0],[.13,.024],[.055,.176],[.225,.361],[.49,.595],[.717,.873],[.906,1.217],[.983,1.496],[1,1.71],[.978,1.91],[.868,2.172],[.695,2.379],[.527,2.499],[.323,2.586],[.162,2.637],[0,2.656]],28);
  ring(top,s.gold,[0,.165,0],.082,.032,16,5);
  tube(g,ink,[[0,0,0],[.068*d,len*.38,.033],[-.032*d,len*.61,0],[0,len+.108,0]],.022,15,5);
  weld(g);
  return {g,d,k,i}
 });
 return (b:number)=>{
  for(const {g,d,k,i} of balloons){
   const release=111.05+.26*k+.07*d;
   const drift=smooth(release,release+3.36,b);
   const breeze=sin(b*1.77+i*.63);
   g.rotation.z=d*((k-1)*.523-.19+.062*breeze+.027*cos(3.1*b));
   g.rotation.x=(k===1?-.176:.061)+.052*cos(b*1.38+i);
   g.position.y=2.61+drift*(11.1+hash(i+2)*2.23);
   g.position.x=d*(4.18+drift*(3.64+.31*breeze));
   g.position.z=-3.59+drift*(1.6+.51*k);
  }
 }
}
