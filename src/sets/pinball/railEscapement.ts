import * as T from 'three';
import {Studio,XYZ,sin,cos,TAU,PI,group,box,cylinder,ring,dome,weld,mesh,flat} from '../vinyl/studio';
import {step,hit} from './shared';

function star(s:Studio,o:T.Group,n:number,r:number,h:number){
 const shape=new T.Shape();
 for(let j=0;j<2*n;j++){
  const radius=j%2?r*.325:r;
  const angle=j*PI/n;
  const x=sin(angle)*radius,y=cos(angle)*radius;
  if(j===0)shape.moveTo(x,y);else shape.lineTo(x,y)
 }
 shape.closePath();
 const geo=new T.ExtrudeGeometry(shape,{depth:.032,bevelSegments:2,bevelSize:.012,bevelThickness:.011});
 mesh(o,geo,s.gold,0,0,h);
}

// Two mirrored clockwork escapements wind up the postmark's striking arm.
// The teeth and star points cast separate shadows into the enamel dial.
export function wing(s:Studio,base:T.Group,seat:XYZ,side:number,i:number,event:number,
                     ink:T.Material,lamp:T.Material){
 const pivot=group(base,...seat);
 const rim=group(pivot);
 const dial=group(pivot);
 const blade=group(pivot);
 const back=group(pivot);
 const band=flat('#ffe2a2');
 for(let j=0;j<3;j++){
   const fin=group(back,side*.46,.27-.206*j,-.15);
   fin.rotation.z=side*(.191-.05*j);
   const w=1.08-j*.211;
   box(fin,s.brass,[side*w*.5,0,0],[w,.178,.127],.05,3);
   box(fin,ink,[side*w*.51,0,.049],[w*.929,.124,.07],.031);
   box(fin,band,[side*w*.51,0,.085],[w*.831,.033,.018],.006);
   dome(fin,s.gold,[side*(w-.019),0,.046],.066,14)
 }
 cylinder(rim,s.brass,[0,0,-.17],.31,.232,24).rotation.x=PI/2;
 cylinder(rim,s.ebony,[0,0,0],.721,.18,64).rotation.x=PI/2;
 cylinder(rim,ink,[0,0,.077],.656,.113,64).rotation.x=PI/2;
 ring(rim,s.gold,[0,0,.081],.71,.041).rotation.x=PI/2;
 ring(rim,lamp,[0,0,.119],.629,.039).rotation.x=PI/2;
 ring(rim,s.brass,[0,0,.157],.527,.039).rotation.x=PI/2;
 for(let j=0;j<24;j++){
   const a=j*TAU/24;
   const button=box(dial,s.gold,[.549*cos(a),.549*sin(a),.175],[.095,.058,.069],.009,1);
   button.rotation.z=a;
   if(j%3===0)dome(rim,j%6===0?s.bright:s.brass,[.698*cos(a),.698*sin(a),.132],.041,12);
   const marker=box(dial,j%6===0?lamp:s.ivory,[.435*cos(a),.435*sin(a),.173],[j%6===0?.097:.042,.021,.024],.004,1);
   marker.rotation.z=a;
 }
 const orbit=group(blade);
 star(s,orbit,[4,5,6,8][i],.292,.155);
 cylinder(orbit,s.chrome,[0,0,.187],.096,.056,36).rotation.x=PI/2;
 dome(orbit,lamp,[0,0,.212],.074,16);
 const sweep=ring(blade,s.chrome,[0,0,.204],.364,.018,64,8);
 sweep.rotation.x=PI/2;
 dome(blade,band,[.364,0,.204],.059,16);
 weld(back);weld(rim);weld(blade);weld(dial);
 return (b:number)=>{
   const v=b-event;
   const spin=1-(1-step(v,-.056,.56))**2;
   const recoil=step(v,-.019,.194)-step(v,.25,.64);
   const preload=step(v,-.861,-.181);
   blade.rotation.z=side*(PI*.17+preload*.77+spin*PI*1.62);
   dial.rotation.z=-side*(preload*.55+spin*PI*.875);
   back.rotation.z=side*(-.051+.16*preload+.89*spin);
   pivot.position.x=seat[0]+side*(.06*preload+.306*recoil);
   pivot.position.y=seat[1]+.31*spin;
   pivot.rotation.y=-side*(.076+.204*recoil);
   band.color.set('#ffdd8b').multiplyScalar(.61+.36*preload+1.47*hit(v,0,4.4));
 }
}
