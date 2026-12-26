import * as T from 'three';
import {Studio,box,mesh,group,flat,dome} from '../vinyl/studio';
import {frac,hash,lerp,ramp,smooth,TAU} from '../../time';
import type {FrameState} from '../../types';

export function rain(s:Studio,w:T.Group,paper:T.Material){
 const scene=group(w);
 const leaf=new T.PlaneGeometry(.88,1.12);
 const stream=Array.from({length:51},()=>{
  const o=mesh(scene,leaf,paper);
  o.castShadow=false;o.receiveShadow=false;
  return o
 });
 const ball=dome(scene,s.dotPaint,[0,0,0],.405,48);
 const pointer=group(scene);
 const path=new T.Shape();
 path.moveTo(0,0);
 for(const [x,y] of [[.08,-1.09],[.35,-.85],[.62,-1.25],[.84,-1.12],[.59,-.7],[.99,-.66],[0,0]])path.lineTo(x,y);
 const fill=flat('#fffef6');
 const rim=new T.ExtrudeGeometry(path,{depth:.085,bevelThickness:.045,bevelSize:.061,bevelSegments:2});
 mesh(pointer,rim,s.ebony);
 mesh(pointer,new T.ShapeGeometry(path),fill,0,0,.14);
 const pads=[[-3.35,.18,36],[3.21,.32,40],[-.61,.06,44]].map(([x,y,hit],j)=>{
  const root=group(scene,x,y,.13);
  const geo=new T.PlaneGeometry(3.26,2.36,30,12);
  const page=mesh(root,geo,paper);
  const flash=group(root);
  for(let i=0;i<9;i++){
   const a=Math.PI*(.07+.86*i/8);
   const p=box(flash,i%2?fill:s.canary,[Math.cos(a)*.87,Math.sin(a)*.87,0],[.073,.42,.065],.026);
   p.rotation.z=a-Math.PI/2;
  }
  return {x,y,hit,root,page,geo,flash};
 });
 // The ball's last flight meets the incoming red wipe exactly at beat 278.25.
 const keys=[[33.11,-1.12,3.94],[36,-3.35,.18],[40,3.21,.32],[44,-.61,.06],[46.25,6.03,3.25]];
 return (f:FrameState)=>{
  const t=f.beat-232;
  scene.visible=t>=31.5;
  if(!scene.visible)return;
  const open=smooth(31.5,35,t),close=smooth(43.5,46.25,t);
  s.aim([.07*(1-open),0,9.74-.68*open],[.07*(1-open),.21*open,.2],43+1.6*open,0,.77,.09);
  stream.forEach((o,i)=>{
   const h=hash(i+66);
   const u=frac(hash(i+34)+(t-32)*(.039+.052*h));
   const a=TAU*hash(i+178);
   const radius=(2.5+hash(i+9)*8)*(1-.64*smooth(31.5,33,t)*(1-open));
   o.position.set(Math.cos(a+t*.083)*radius,Math.sin(a+t*.083)*radius*.63+1.9-3*u,-12+11*u);
   o.rotation.set(i*.6+t*.52,i+.61*t,.23*t+i);
   o.scale.setScalar((.35+.61*h)*open*Math.min(1,8*u,8*(1-u))*(1-.74*close))
  });
  const which=t<36?0:t<40?1:t<44?2:3;
  const [start,x0,y0]=keys[which],[end,x1,y1]=keys[which+1];
  const q=ramp(start,end,t),arc=4*q*(1-q);
  const sag=(d:number)=>d<0?.23*smooth(-.14,0,d):.23*Math.exp(-d*3.4)*Math.cos(d*5.7);
  const press=(which===0?0:sag(t-start))+(which<3?sag(t-end):0);
  const size=.405*smooth(33,33.55,t)*(1-.69*close);
  const squash=1-.26*Math.max(0,press/.23);
  ball.scale.set(size/.405/Math.sqrt(squash),size/.405*squash,size/.405);
  ball.visible=t>=33&&t<46.25;
  ball.position.set(lerp(x0,x1,q),lerp(y0,y1,q)+arc*[.43,2.23,2.4,.71][which]+size*squash-press,.13+.23*arc);
  // Take off behind the departing seal and keep the apex below the top
  // of the shot. Rejoin the original arc well before the first landing.
  ball.position.y-=2*(1-smooth(33.3,34.38,t));
  const target=pads[Math.min(which,2)],prev=pads[Math.max(0,which-1)];
  const run=smooth(.075,.73,q);
  const arrival=smooth(32.8,35.63,t);
  pointer.visible=t>32.8;
  pointer.position.set(lerp(6.9,lerp(prev.x,target.x,run)*.892+.74,arrival)+6*close,
    lerp(-.84,lerp(prev.y,target.y,run)+.16,arrival)+.5*4*arrival*(1-arrival)+.67*4*run*(1-run)-press+4*close,1.13);
  pointer.rotation.set(0,-.17,.06+press*.65);pointer.scale.setScalar(.93-.62*press);
  pads.forEach(({x,y,hit,root,page,geo,flash},j)=>{
   const age=t-hit;
   const u=smooth(hit-3,hit-1.21,t),v=smooth(hit+1.17,hit+2.82,t);
   root.visible=u>0&&v<1;if(!root.visible)return;
   root.position.set(x+(1-u)*(j===1?3:-3)+2*v,y-.8*(1-u)-2.91*v,.13-6*(1-u)-4*v);
   const strike=sag(age);
   root.rotation.set(.02+(1-u)*.66+v*1.2,.41*(1-u)+v*2,.29*(1-u)+v*1.16);
   root.scale.setScalar(.6+.4*u-.44*v);
   const pos=geo.attributes.position,uv=geo.attributes.uv;
   for(let i=0;i<pos.count;i++){
    const a=2*uv.getX(i)-1,b=2*uv.getY(i)-1;
    pos.setXYZ(i,a*1.66,a*a*(.34+strike)+.058*Math.sin(t*1.76+a*3)*a-b*.46-strike,b*1.21)
   }
   page.geometry.computeVertexNormals();pos.needsUpdate=true;
   const burst=ramp(-.06,.8,age);
   flash.visible=burst>0&&burst<1;
   flash.scale.setScalar(.64+1.63*burst);
   flash.children.forEach(o=>o.scale.setScalar(1-burst));
  });
 }
}
