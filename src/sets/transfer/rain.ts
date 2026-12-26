import * as T from 'three';
import {Studio,box,mesh,group,flat,dome} from '../vinyl/studio';
import {arc,clamp,frac,hash,lerp,ramp,smooth,TAU} from '../../time';
import {perform} from '../../acting';
import type {FrameState} from '../../types';
import {market} from './market';
import {prospectus} from './prospectus';

// These sheets peel out of the paper rain in the side lanes. Keep the
// headlines upright and the fold moving while the figures pass the lens.
function reports(parent:T.Group,pages:T.Material[]){
 const lanes=[
  [3,109.56,110.93, 4.56, .17],
  [5,110.57,112.67,-4.3, .34],
  [4,112.24,114.17, 3.97, .83],
 ];
 const sheets=lanes.map(([id])=>{
  const o=mesh(parent,new T.PlaneGeometry(2.33,2.95,16,14),pages[id]);
  o.castShadow=o.receiveShadow=false;
  return o;
 });
 return (time:number)=>{
  sheets.forEach((o,i)=>{
   const [kind,start,end,x,y]=lanes[i];
   const u=ramp(start,end,time);
   o.visible=u>0&&u<1;
   if(!o.visible)return;
   const approach=1-smooth(0,.32,u),fly=smooth(.68,1,u);
   const side=Math.sign(x),move=approach-fly;
   const drift=.32*Math.sin(Math.PI*u);
   o.position.set(x+side*(3.07*approach+3.77*fly-drift),y+2.66*move-.31*u,-1.58*approach+.42+.92*fly);
   o.scale.setScalar((kind===4?1.24:kind===5?1.19:1.04)-.24*approach);
   o.rotation.set(-.068+.43*move,-.19*side+.96*move,-.088*side+.13*move);
   const a=o.geometry.attributes.position;
   for(let j=0;j<a.count;j++){
    const px=a.getX(j),py=a.getY(j);
    a.setZ(j,.094*px*px+.063*Math.sin(time*5.54+py*1.6+px)+.15*move*px*py);
   }
   a.needsUpdate=true;o.geometry.computeVertexNormals();
  });
 };
}

export function rain(s:Studio,w:T.Group,paper:T.Material){
 const scene=group(w);
 const leaf=new T.PlaneGeometry(.88,1.12);
 const forms=Array.from({length:6},(_,i)=>prospectus(i));
 const moveReports=reports(scene,forms);
 const stream=Array.from({length:32},(_,i)=>{
  const o=mesh(scene,leaf,forms[i%forms.length]);
  o.castShadow=false;o.receiveShadow=false;
  return o
 });
 const ball=dome(scene,s.dotPaint,[0,0,0],.405,48);
 const head=new T.Vector3();
 const bubbles=market(scene);
 const fill=flat('#fffef6');
 const pads=[[-3.35,.18,36],[3.21,.32,40],[-.61,.06,44]].map(([x,y,hit],j)=>{
  const root=group(scene,x,y,.13);
  const geo=new T.PlaneGeometry(3.26,2.36,30,12);
  const page=mesh(root,geo,j===2?paper:prospectus(j===0?0:1,true));
  const flash=group(root);
  for(let i=0;i<9;i++){
   const a=Math.PI*(.07+.86*i/8);
   const p=box(flash,i%2?fill:s.canary,[Math.cos(a)*.87,Math.sin(a)*.87,0],[.073,.42,.065],.026);
   p.rotation.z=a-Math.PI/2;
  }
  return {x,y,hit,root,page,geo,flash};
 });
 return (f:FrameState)=>{
  const t=f.beat-232,time=f.t;
  s.key.intensity=1.54;
  s.rim.intensity=.35;
  scene.visible=t>=31.5;
  if(!scene.visible)return;
  const open=smooth(31.5,35,t),close=smooth(40.3,44,t);
  const catchUp=smooth(112.82,114.36,time);
  const camZ=9.74-.68*open-1.92*catchUp;
  const aim=.21*open+.37*catchUp;
  s.aim([.07*(1-open),0,camZ],[.07*(1-open),aim,.2],43+1.6*open,0,.59,.04);
  stream.forEach((o,i)=>{
   const h=hash(i+66);
   const u=frac(hash(i+34)+(t-32)*(.039+.052*h));
   const a=TAU*hash(i+178);
   const radius=(2.5+hash(i+9)*8)*(1-.64*smooth(31.5,33,t)*(1-open));
   o.position.set(Math.cos(a+t*.083)*radius,Math.sin(a+t*.083)*radius*.63+1.9-3*u-4*close,-12+10*u);
   o.rotation.set(i*.6+t*.52,i+.61*t,.23*t+i);
   o.scale.setScalar((.33+.61*h)*open*Math.min(1,8*u,8*(1-u))*(1-close));
   o.visible=o.scale.x>.001;
  });
  moveReports(time);
  const sag=(d:number)=>d<0?.23*smooth(-.14,0,d):.23*Math.exp(-d*3.4)*Math.cos(d*5.7);
  const press=sag(t-36)+sag(t-40)+sag(t-44);
  const size=.405*smooth(33,33.55,t);
  const squash=1-.26*Math.max(0,press/.23);
  ball.scale.set(size/.405/Math.sqrt(squash),size/.405*squash,size/.405);
  ball.visible=t>33;
  const stretch=clamp(perform(time,f.beat).stretch,.77,1.24);
  const bottom=size*squash*stretch-press;
  if(t<36){
   const approach=smooth(33.09,34.32,t),jab=smooth(34.39,34.92,t);
   const recoil=arc((t-34.92)/.49),fall=ramp(34.91,36,t);
   const x=-1.03-.7*approach-.78*jab+.12*recoil-.84*fall**1.43;
   const y=2.27-.68*approach+.127*jab+.093*recoil-1.537*fall*fall;
   ball.position.set(x,y+bottom,.13);
  }else if(t<44){
   const first=t<40,q=ramp(first?36:40,first?40:44,t),arc=4*q*(1-q);
   const [x0,y0]=first?[-3.35,.18]:[3.21,.32],[x1,y1]=first?[3.21,.32]:[-.61,.06];
   const breakout=first?.11*Math.sin(Math.PI*q*2)*arc:0;
   ball.position.set(lerp(x0,x1,q)+breakout,lerp(y0,y1,q)+arc*(first?1.67:1.99)+bottom,.13+.23*arc);
  }else{
   const lift=smooth(113.414,114.02,time),drift=smooth(114.01,114.64,time);
   ball.position.set(-.61+.57*lift+.14*drift,.06+bottom+.37*lift+.085*drift,.13+.81*lift);
  }
  // Let the bubble lift free, then settle into the spring's cradle
  // behind the passing wing. Dot stays in the same plane as the sunset.
  head.copy(ball.position);
  head.y+=size*squash*stretch;
  bubbles(f,head);
  const land=smooth(114.66,115.17,time);
  ball.position.y-=.29*land;
  ball.position.x+=.075*land;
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
    pos.setXYZ(i,a*1.66,a*a*(.34+strike)+.058*Math.sin(t*1.76+a*3)*a-b*(j===2?.46:.86)-strike,b*1.21)
   }
   page.geometry.computeVertexNormals();pos.needsUpdate=true;
   const burst=ramp(-.06,.8,age);
   flash.visible=burst>0&&burst<1;
   flash.scale.setScalar(.64+1.63*burst);
   flash.children.forEach(o=>o.scale.setScalar(1-burst));
  });
 }
}
