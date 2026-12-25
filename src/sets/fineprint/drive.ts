import type {Group} from 'three';
import {box,cylinder,flat,group,paint,ring,TAU,weld} from '../vinyl/studio';

// Below the paper path, the return shafts and flywheels run at the
// conveyor's surface speed. Keep the whole drive in the blue shadow.
export function returnDrive(parent:Group){
 const frame=group(parent),floor=group(frame);
 const black=paint('#060d4c',.53,.32),blue=paint('#112291',.52,.21);
 const enamel=paint('#1b39c4',.41,.13),steel=paint('#415ec4',.37,.51);
 const signal=flat('#4e8aff');
 box(floor,black,[0,-4.77,0],[72,.4,64],0);
 for(let i=-7;i<=7;i++){
  box(floor,blue,[i*6.1,-4.32,0],[5.91,.49,44],.13,1);
  box(floor,enamel,[i*6.1,1.94,-17],[5.91,13.1,.53],.19,1);
  for(let j=0;j<5;j++)box(floor,blue,[i*6.1,.04+.47*j,-16.71],[4.8,.24,.13],.056,1);
  box(floor,steel,[i*6.1,4.11,-16.67],[5.77,.061,.21],0);
 }
 const wheel=group(frame);
 cylinder(wheel,blue,[0,0,0],2.35,.34,48);
 ring(wheel,steel,[0,.18,0],2.08,.044,56,6);
 cylinder(wheel,black,[0,.18,0],1.86,.07,48);
 cylinder(wheel,enamel,[0,.25,0],.78,.25,32);
 cylinder(wheel,steel,[0,.41,0],.49,.17,6);
 for(let i=0;i<24;i++){
  const a=i*TAU/24,x=Math.sin(a),z=Math.cos(a);
  box(wheel,blue,[2.4*x,0,2.4*z],[.297,.34,.39],.03,1).rotation.y=a;
  if(i%4===0)box(wheel,enamel,[1.2*x,.216,1.2*z],[.35,.104,1.45],.04,1).rotation.y=a;
 }
 box(wheel,signal,[0,.231,2.08],[.13,.029,.39],0);
 weld(wheel);
 const wheels:Group[]=[];
 for(const d of [-1,1]){
  for(let j=-2;j<=2;j++){
   const w=wheel.clone();
   w.position.set(d*6.72,-3.48,j*5.09);
   frame.add(w);wheels.push(w);
  }
  for(const x of [4.02,9.42,11.3]){
   box(floor,blue,[x*d,-2.8,0],[1,.65,34],.13,1);
   box(floor,black,[x*d,-2.46,0],[.56,.04,34],.01,1);
   for(let j=-8;j<=8;j++){
    box(floor,j%3?steel:signal,[x*d,-2.42,j*1.9],[.137,.037,j%3?.53:1.2],0);
   }
  }
 }
 frame.remove(wheel);
 weld(floor);
 frame.traverse(o=>o.castShadow=false);
 return (feed:number)=>{
  wheels.forEach((w,i)=>w.rotation.y=(i%2?1:-1)*feed/2.54+(i%2)*TAU/48);
 };
}
