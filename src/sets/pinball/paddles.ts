import * as T from 'three';
import {Studio,XYZ,XY,TAU,PI,sin,cos,group,mesh,weld,box,
  cylinder,ring,tube,paint,flat,lerp3} from '../vinyl/studio';
import {Finishes,step,halo,impact} from './shared';

const brassStar=(r:number,n=4)=>{
 const p:XY[]=[];
 for(let j=0;j<n*2;j++){
  const a=j*PI/n, l=j%2?r*.33:r;
  p.push([cos(a)*l,sin(a)*l]);
 }
 return p;
};
function plate(g:T.Group,mat:T.Material,pts:XY[]|T.Shape,h:number,d:number,bevel=.009,x=0,z=0){
 const shape=pts instanceof T.Shape?pts:new T.Shape(pts.map(([a,b])=>new T.Vector2(a,b)));
 const geo=new T.ExtrudeGeometry(shape,{depth:d,steps:1,bevelThickness:bevel,
   bevelSize:bevel,bevelSegments:2,curveSegments:16,bevelEnabled:bevel>0});
 return mesh(g,geo.rotateX(-PI/2),mat,x,h,z);
}
const shots=[[290.11,294.5],[287.84,290.85,295.37]];

export function makePaddles(s:Studio,base:T.Group,m:Finishes,glow:T.Texture){
 const still=group(base);
 const night=paint('#071745',.22,.47),edge=paint('#711322',.43,.06);
 const tread=paint('#ed293b',.37,.07),copper=paint('#cc6b3f',.21,.77);
 const glass=[paint('#fda400',.19,.18),paint('#0cbec8',.16,.23)];
 const colours=['#ffbb28','#59fff1'];
 // A slotted hex fastener and its washer. These stay still when the
 // flipper swings: the axle carries the torque into the moving shell.
 function stud(g:T.Group,x:number,y:number,z:number,r:number){
  cylinder(g,night,[x,y,z],r,.039,24);
  cylinder(g,s.chrome,[x,y+.022,z],r*.79,.027,6);
  box(g,s.ebony,[x,y+.037,z],[r*1.12,.007,r*.21],.002,1).rotation.y=.6;
 }

 function flipper(i:number){
  const side=i*2-1,ax=2.6*side,az=4.73;
  const pivot=group(base,ax,0,az);
  const body=group(pivot);
  const hits=shots[i];
  const signal=flat(colours[i]),silk=glass[i];
  const ripples=Array.from({length:3},()=>flat(colours[i]));
  // Concentric bearing race and enamel dial under the trailing edge.
  cylinder(still,night,[ax,.027,az],.464,.044);
  ring(still,s.brass,[ax,.056,az],.442,.016,44,7);
  for(let k=0;k<24;k++){
   const a=k*TAU/24;
   box(still,k%3?s.chrome:signal,[ax+.394*cos(a),.052,az+.394*sin(a)],
     [k%3?.034:.067,.009,.018],0).rotation.y=-a;
  }
  function aerofoil(r:number,t:number,tip:number){
   const p=new T.Shape();
   p.moveTo(.07,r);p.lineTo(tip,t);p.absarc(tip,0,t,PI*.5,-PI*.5,true);
   p.lineTo(.07,-r);p.absarc(0,0,r,-PI*.5,PI*.5,true);p.closePath();
   return p;
  }
  // The red elastomer is the actual collision surface. Its outline and
  // axle are shared with the shot coordinates in table.ts.
  const skin=aerofoil(.34,.2,2.03);
  plate(body,night,aerofoil(.303,.17,2.01),.080,.061,.012);
  plate(body,edge,skin,.151,.201,.017);
  plate(body,tread,skin,.187,.135,.02);
  plate(body,s.gold,aerofoil(.327,.183,2.025),.372,.054,.012);
  plate(body,night,aerofoil(.29,.148,2.013),.425,.042,.01);
  plate(body,silk,aerofoil(.248,.116,1.994),.466,.02,.006);
  // Running lights cross three silver vanes in sequence. The relief
  // reads as a pair of folded wings on the postal insignia.
  const wing=(index:number,k:number)=>{
   const w=new T.Shape();
   const ax=[.404,.478,.641][index],end=[1.762,1.643,1.412][index];
   const height=[.178,.004,-.126][index];
   const tip=[.066,.015,-.054][index];
   const y=(v:number)=>-side*v;
   const q=(v:number)=>ax+.026*k+v*(end-ax-.089*k);
   const h=(v:number)=>y(height-.011*k-v*(1-k*.365));
   w.moveTo(q(0),h(.003));
   w.quadraticCurveTo(q(.37),h(-.106+index*.021),q(1),y(tip));
   w.quadraticCurveTo(q(.67),h(.021+index*.045),q(.223),h(.122-.034*index));
   w.quadraticCurveTo(q(.045),h(.148-.028*index),q(0),h(.003));
   return w;
  };
  for(let k=0;k<3;k++){
   plate(body,night,wing(k,0),.486,.012,.007);
   plate(body,ripples[k],wing(k,1),.501,.012,.002);
  }
  cylinder(body,s.gold,[1.894,.49,0],.116,.021,32);
  cylinder(body,night,[1.894,.504,0],.102,.012,32);
  plate(body,s.ivory,brassStar(.085),.512,.008,.003,1.894);
  // Wrap one luminous runner around both sides of the striking shoe.
  for(const dir of [-1,1]){
   tube(body,signal,[[.302,.423,.293*dir],[1.01,.423,.238*dir],[1.97,.423,.17*dir]],.012,13,6);
  }
  cylinder(body,s.gold,[.048,.497,0],.272,.054);
  cylinder(body,night,[.048,.532,0],.22,.032);
  ring(body,signal,[.048,.55,0],.198,.012,36,7);
  for(let j=0;j<6;j++){
   const a=j*TAU/6;
   cylinder(body,s.gold,[.048+.159*cos(a),.55,.159*sin(a)],.016,.011,8);
  }
  stud(still,ax,.556,az,.122);
  weld(body);
  const g=halo(pivot,glow,1.8,.56,0,colours[i],1.08,.08);
  const tone=new T.Color(colours[i]),white=new T.Color('#fff8de');
  return (b:number)=>{
   let lift=0;
   for(const h of hits)lift+=step(b,h-.225,h+.3)-step(b,h+.31,h+.709);
   const a=-.4793+lift*.593;
   pivot.rotation.y=side===1?PI-a:a;
   const strike=impact(b,hits,5.2);
   g.material.opacity=.028+.46*strike;
   signal.color.copy(tone).lerp(white,strike).multiplyScalar(.76+lift*.8);
   for(let j=0;j<3;j++){
    const phase=b+.15-j*.078,heat=impact(phase,hits,6.3);
    ripples[j].color.copy(tone).lerp(white,.55+.44*heat)
      .multiplyScalar(.77+.35*sin(b*4.1-j*.72)+1.12*heat);
   }
  };
 }

 function slingshot(i:number){
  const side=i*2-1;
  const pts:XY[]=[[2.60*side,2.315],[3.006*side,3.81],[1.69*side,3.88]];
  const x=side*2.431,z=3.265;
  const rotor=group(base,x,0,z),spring=group(base,x,0,z);
  const light=flat(colours[i]),face=glass[i],sparks=halo(base,glow,x,.585,z,colours[i],1.54,.21);
  const poly=(ratio:number):XY[]=>pts.map(([X,Z])=>[x+(X-x)*ratio,-z+(z-Z)*ratio]);
  plate(still,night,poly(1.052),.038,.095,.026);
  plate(still,s.gold,poly(1.022),.14,.023,.009);
  plate(still,night,poly(.952),.165,.02,.009);
  // The visible spring motor is driven by the flipper return linkage.
  cylinder(still,face,[x,.202,z],.389,.032,40);
  cylinder(still,night,[x,.227,z],.351,.034,40);
  ring(still,light,[x,.242,z],.36,.015,48,8);
  const spiral=Array.from({length:89},(_,j)=>{
   const r=.08+.215*j/88,a=TAU*3.23*j/88;
   return [r*cos(a),.274,r*sin(a)] as XYZ;
  });
  tube(spring,copper,spiral,.017,96,6);
  ring(rotor,s.gold,[0,.356,0],.283,.03,60,7);
  for(let j=0;j<18;j++){
   const a=j*TAU/18;
   box(rotor,s.gold,[.318*cos(a),.356,.318*sin(a)],[.052,.052,.054],.009,1).rotation.y=-a;
   if(j%3===0){
    box(rotor,s.gold,[.164*cos(a),.35,.164*sin(a)],[.236,.046,.046],.007,1).rotation.y=-a;
   }
  }
  cylinder(rotor,s.chrome,[0,.352,0],.143,.065,32);
  cylinder(rotor,night,[0,.407,0],.124,.053,32);
  plate(rotor,light,brassStar(.105),.435,.009,.003);
  weld(rotor);
  const tensioners:T.Mesh[]=[];
  for(let j=0;j<3;j++){
   const [ax,az]=pts[j],[bx,bz]=pts[(j+1)%3];
   const angle=-Math.atan2(bz-az,bx-ax);
   const p:XYZ=[ax,.34,az],q:XYZ=[bx,.34,bz];
   const span=Math.hypot(bx-ax,bz-az);
   const rubber=box(still,tread,lerp3(p,q,.5),[span,.141,.131],.027);
   rubber.rotation.y=angle;
   const guide=box(still,s.brass,[(ax+bx)*.5,.437,(az+bz)*.5],[span,.067,.106],.016);
   guide.rotation.y=angle;
   const slot=box(still,night,[(ax+bx)*.5,.476,(az+bz)*.5],[span-.18,.021,.078],.009);
   slot.rotation.y=angle;
   const pipe=box(base,light,[(ax+bx)*.5,.492,(az+bz)*.5],[span-.24,.012,.036],.005,1);
   pipe.rotation.y=angle;tensioners.push(pipe);
   cylinder(still,s.chrome,[ax,.267,az],.128,.462,30);
   cylinder(still,night,[ax,.174,az],.14,.148,30);
   ring(still,face,[ax,.17,az],.135,.015,24,6);
   stud(still,ax,.504,az,.127);
  }
  const drive=new T.Color(colours[i]);
  return (b:number)=>{
   const strike=impact(b,shots[i],4.1);
   const clicks=shots[i].reduce((a,t)=>a+step(b,t-.083,t+.46),0);
   rotor.rotation.y=side*(.32*(b-280)+clicks*TAU/3);
   spring.rotation.y=-rotor.rotation.y*1.7;
   rotor.position.y=-.043*strike;
   light.color.copy(drive).multiplyScalar(.77+1.5*strike);
   sparks.material.opacity=.112+strike*.52;
   for(let j=0;j<3;j++)tensioners[j].scale.x=.79+.201*cos(b*4.42-j*1.25);
  };
 }

 // The rolled brass bell faces the playfield. A recessed aperture, three
 // diminishing hoops and a pair of rollers continue into the return chute.
 function drain(){
  const z=6.312;
  const well=group(still,0,.027,6.282);
  well.scale.z=.576;
  cylinder(well,s.ebony,[0,0,0],.728,.037,48);
  ring(well,s.gold,[0,.04,0],.676,.029,48,7);
  ring(well,copper,[0,.037,0],.568,.019,48,7);
  for(const side of [-1,1]){
   const arm=group(well);arm.rotation.y=side*.24;
   ring(arm,m.cyan,[0,.04,0],.488,.013,48,7,.64).rotation.y=side>0?.34:2.17;
  }
  const tunnel=group(still,0,.044,z);
  tunnel.rotation.x=.55;
  const arch=new T.Shape();
  arch.moveTo(-.744,0);arch.absarc(0,0,.744,PI,0,true);
  arch.lineTo(.533,0);arch.absarc(0,0,.533,0,PI,false);arch.closePath();
  const hood=mesh(tunnel,new T.ExtrudeGeometry(arch,{depth:.446,bevelThickness:.017,bevelSize:.018,bevelSegments:2,curveSegments:30}),night);
  hood.position.z=.015;
  for(let i=0;i<3;i++){
   const point:XYZ=[0,0,.013+i*.177];
   ring(tunnel,i===0?s.gold:i===1?copper:s.brass,point,.561-i*.035,i===0?.054:.031,56,8,PI).rotation.x=PI/2;
  }
  ring(tunnel,s.brass,[0,0,.021],.725,.024,48,7,PI).rotation.x=PI/2;
  for(const a of [.07,.26,.42]){
   ring(tunnel,a===.26?copper:s.gold,[0,0,a],.748,.034,48,7,PI).rotation.x=PI/2;
  }
  for(let i=0;i<11;i++){
   const a=(i+1)*PI/12;
   const u=box(tunnel,i%2?s.ivory:s.gold,[.662*cos(a),.662*sin(a),-.008],[.054,.025,.027],.005,1);
   u.rotation.z=a;
  }
  cylinder(tunnel,s.ebony,[0,0,.462],.568,.033,40).rotation.x=PI/2;
  const rollers:T.Group[]=[];
  for(const side of [-1,1]){
   const rail:XYZ[]=[[side*.735,.18,6.719],[side*1.21,.18,6.55],[side*2.08,.18,6.30],[side*2.96,.18,5.960]];
   tube(still,night,rail,.142,32,10);
   tube(still,s.gold,rail.map(([x,y,z]):XYZ=>[x,y+.131,z]),.052,32,8);
   for(let j=0;j<5;j++){
    const [x,,z]=lerp3(rail[1],rail[3],j/4);
    cylinder(still,j%2?s.gold:s.chrome,[x,.208,z],.094,.312,16);
    cylinder(still,m.lamp,[x,.366,z],.067,.018,16);
   }
   const spool=group(base,side*.849,0,6.334);
   cylinder(spool,s.steel,[0,.26,0],.161,.454,28);
   for(let j=0;j<10;j++){
    const a=j*TAU/10;
    box(spool,j%2?copper:edge,[.168*cos(a),.285,.168*sin(a)],[.051,.36,.048],.01,1).rotation.y=-a;
   }
   cylinder(spool,s.gold,[0,.496,0],.196,.061,32);
   stud(spool,0,.541,0,.12);
   rollers.push(weld(spool));
  }
  return (b:number)=>rollers.forEach((r,i)=>{r.rotation.y=(2*i-1)*(b-280)*1.3});
 }
 const moves=[flipper(0),flipper(1),slingshot(0),slingshot(1),drain()];
 weld(still);
 return (b:number)=>{for(const update of moves)update(b)};
}
