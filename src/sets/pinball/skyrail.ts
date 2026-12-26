import * as T from 'three';
import type {FrameState} from '../../types';
import {Studio,XYZ,sin,cos,PI,range,mix,group,box,cylinder,ring,flat,paint,print,circle,dome,tube,weld,milk,mint,yellow} from '../vinyl/studio';
import {R,HIT,chars,cyan,Finishes,hit,step,decalMap,halo,spotlight} from './shared';
import {wing} from './railEscapement';
import {nightExpress} from './railSky';
const curves=HIT[1];
const tint=['#ff5581','#55dfff','#ffb32e','#43ffd2'];
function profile(b:number){
 const t=b-304;
 return [1.66*sin(t*1.283+.1)-.16,.53*t+1.13*sin(t*1.59+.25)-.29,-4.46*t] as XYZ
}
const level=(b:number,x=0,h=0):XYZ=>{
 const p=profile(b);p[0]+=x;p[1]+=h;return p
};
export function railPosition(b:number){return level(b,0,.402)}
export function makeSkyRail(s:Studio,m:Finishes,glow:T.Texture){
 const base=group(s.world),lay=group(base),sun=nightExpress(base);
 const navy=paint('#122056',.225,.469);
 const deep=paint('#134975',.214,.34);
 const amber=flat('#ffbc56'),pearl=flat('#fff0b2');
 // Offset the running rails by normal distance, so the sloped sections
 // touch the sphere at the same depth as the level track.
 const track=(m:T.Material,x:number,h:number,r:number,running=false)=>{
  const pts=Array.from({length:136},(_,i)=>{
   const b=301+i/10.81;
   if(!running)return level(b,x,h);
   const t=b-304,vx=1.66*1.283*cos(t*1.283+.1),vy=.53+1.13*1.59*cos(t*1.59+.25);
   const vv=vx*vx+vy*vy+4.46*4.46;
   const a=1-vy*vy/vv,k=x*vx*vy/vv,c=x*x*(1-vx*vx/vv)-(R+r+.003)**2;
   return level(b,x,.402-(Math.sqrt(k*k-a*c)-k)/a);
  });
  tube(lay,m,pts,r,184,9)
 };
 track(m.black,0,-.297,.246);
 track(s.gold,0,0,.158,true);
 for(const side of [-1,1]){
  track(s.chrome,side*.214,0,.08,true);
  track(s.gold,side*.883,.234,.079);
  track(s.brass,side*.692,-.186,.058);
  track(navy,side*.781,.106,.073);
  track(m.cyan,side*.748,.153,.025);
  track(amber,side*.67,-.292,.021);
 }
 const chase=[0,1,2,3,4,5].map(()=>flat(mint));
 for(let i=0;i<69;i++){
  const b=302.68+i*.1582;
  const [x,y,z]=profile(b);
  const support=group(lay,x,y-.118,z);
  support.rotation.x=Math.atan((profile(b+.01)[1]-y)/.0446);
  support.rotation.y=-Math.atan((profile(b+.01)[0]-x)/.0446);
  box(support,s.brass,[0,0,0],[1.77,.118,.226],.033,1);
  box(support,i%2?navy:deep,[0,.029,0],[1.781,.101,.173],.018,1);
  for(const side of [-1,1]){
   box(support,navy,[side*.811,.154,0],[.169,.44,.156],.024,1);
   box(support,s.brass,[side*.811,.319,0],[.174,.054,.15],.015,1);
   cylinder(support,s.chrome,[side*.814,.379,0],.066,.042,8);
   dome(support,chase[i%6],[side*.818,.398,0],.053,12);
   box(support,s.ebony,[side*.586,.091,0],[.279,.051,.182],.014,1);
   box(support,chase[i%6],[side*.586,.122,0],[.241,.031,.13],.014,1);
  }
  if(i%5===1){
   const wide=group(lay,x,y,z);
   cylinder(wide,navy,[0,-.663,0],.318,.696,16);
   cylinder(wide,s.gold,[0,-.88,0],.352,.114,24);
   cylinder(wide,m.cyan,[0,-1.01,0],.277,.128,24);
   dome(wide,s.brass,[0,-1.09,0],.18,16);
   for(const side of [-1,1]){
    const bracket=group(wide,side*.548,-.61,0);
    bracket.rotation.z=-side*.85;
    cylinder(bracket,s.steel,[0,0,0],.087,1.18,16);
    cylinder(bracket,s.brass,[0,.218,0],.108,.23,16);
   }
  }
 }
 // A linked bank of four tumblers. Each paddle gets struck by the physical ball
 // and flips upward around its pin, leaving the way open for the next one.
 const slots=curves.map((event,i)=>{
  const [x,y,z]=profile(event);
  // The lower edge of the round emblem touches the ball on the sung beat.
  const offsetY=1.98-.94-.439-.402;
  const pin=z-.136-Math.sqrt(R*R-offsetY*offsetY);
  const center=group(lay,x,y,pin);
  const sh=[m.magenta,s.ultramarine,s.canary,m.aqua][i];
  const luminous=flat(tint[i]);
  const wings:((b:number)=>void)[]=[];
  for(const side of [-1,1]){
   const xx=side*1.46;
   cylinder(center,navy,[xx,.679,0],.227,3.0,24);
   for(let j=0;j<7;j++){
    cylinder(center,j%2?luminous:s.brass,[xx,-.44+j*.384,0],.237,j%2?.083:.09,24);
    ring(center,s.gold,[xx,-.373+j*.384,0],.228,.012,24,6);
   }
   cylinder(center,s.brass,[xx,-.773,0],.25,.149,24);
   dome(center,s.steel,[xx,-.87,0],.21,18);
   tube(center,s.gold,[[xx,-.49,0],[xx*.71,-.78,0],[xx*.29,-.8,0],[0,-.6,0]],.075,18,8);
   dome(center,s.gold,[xx,2.25,0],.236,24);
   cylinder(center,s.steel,[side*1.91,.89,-.25],.083,1.22,16).rotation.z=PI/2;
   cylinder(center,s.brass,[side*1.74,.89,-.25],.112,.41,16).rotation.z=PI/2;
   dome(center,s.gold,[side*1.46,.89,-.17],.15,14);
   wings.push(wing(s,base,[x+side*2.19,y+.846,pin],side,i,event,navy,luminous));
  }
  box(center,s.gold,[0,1.98,0],[2.9,.127,.127],.048);
  for(const d of [-1,1]){
    cylinder(center,s.brass,[d*.573,1.98,0],.153,.092,32).rotation.z=PI/2;
    cylinder(center,luminous,[d*.671,1.98,0],.109,.066,32).rotation.z=PI/2;
  }
  const paddle=group(base,x,y+1.98,pin);
  const plate=group(paddle);
  cylinder(plate,sh,[0,0,0],.137,1.08,24).rotation.z=PI/2;
  box(plate,s.chrome,[0,-.422,0],[.314,.7,.131],.044);
  box(plate,s.gold,[0,-.94,-.017],[1.17,1.035,.148],.079,3);
  box(plate,navy,[0,-.94,.058],[1.115,.977,.088],.059,2);
  ring(plate,luminous,[0,-.94,.108],.459,.028,64,8).rotation.x=PI/2;
  for(const d of [-1,1]){
   for(const h of [-1,1])dome(plate,s.gold,[d*.475,-.94+h*.391,.105],.036,12);
  }
  const inset=print(decalMap(chars[i],'#141435',milk,i));
  inset.emissive.set('#352f1b');
  circle(plate,inset,[0,-.94,.136],.439).rotation.x=PI/2;
  weld(plate);
  for(let j=0;j<3;j++){
   const r=1.65+j*.21;
   const crown=ring(center,j===1?navy:s.gold,[0,1.83,-j*.24],r,j===1?.118:.036,64,8,PI);
   crown.rotation.x=PI/2;
   if(j===1)ring(center,luminous,[0,1.83,.118-j*.24],r,.027,64,8,PI).rotation.x=PI/2;
   for(let k=0;k<9;k++){
    const t=PI*k/8;
    dome(center,k%2?luminous:pearl,[cos(t)*r,1.83+sin(t)*r,-j*.24+.047],j===1?.079:.049,12)
   }
  }
  const star=halo(base,glow,x,y+1.13,pin+.29,tint[i],3.6,.21);
  const haloFlare=[-1,1].map(side=>halo(base,glow,x+2.19*side,y+.86,pin+.42,tint[i],2.2,.22));
  const warm=new T.Color('#fff4bc');
  const cold=new T.Color(tint[i]);
  return (b:number)=>{
   // Latch the gate open until the following camera is clear of its sweep.
   const u=range(b,event,event+.51);
   paddle.rotation.x=PI*(.81*(1-(1-u)**3)+1.19*step(b,event+.91,event+1.64));
   const v=hit(b,event);
   const armed=step(b,event-1.28,event-.39);
   star.material.opacity=(.049+v*.137)*(1-step(b,event,event+.19));
   luminous.color.copy(cold).lerp(warm,v*.91).multiplyScalar(.37+.69*armed+.41*v);
   for(const spin of wings)spin(b);
   for(const flare of haloFlare)flare.material.opacity=.04+.14*armed+.58*v;
  }
 });
 const lane=group(base),exit=new T.Group();
 const arch=Array.from({length:15},(_,j)=>{
   const b=310.98+j*.129;
   const [x,y,z]=profile(b);
   const light=flat(cyan);
   const radius=1.34+.52*step(b,310.98,312);
   exit.position.set(x,y+.38,z);
   ring(lane,j%3?navy:s.brass,[x,y+.38,z],radius,.079,60,10).rotation.x=PI/2;
   ring(lane,light,[x,y+.38,z+.067],radius-.026,.024,60,8).rotation.x=PI/2;
   for(let k=0;k<8;k++){
    const a=k*PI*.25+j*.16;
    const lamp=box(lane,s.gold,[x+radius*cos(a),y+.38+radius*sin(a),z],[.183,.095,.22],.013,1);
    lamp.rotation.z=a;
   }
   return (t:number)=>light.color.set(j%2?cyan:yellow).multiplyScalar(.28+1.44*step(t,b-1.24,b-.24));
 });
 weld(lay);weld(lane);lane.add(exit);
 function draw(f:FrameState,pos:XYZ){
  const b=f.beat;
  lane.position.set(0,0,0);
  spotlight(s,pos[0],pos[1],pos[2],8.7);
  sun(b);
  slots.forEach(fun=>fun(b));
  const glow=curves.reduce((n,e)=>Math.max(n,hit(b,e,6)),0);
  chase.forEach((mat,i)=>mat.color.set(i%2?cyan:yellow).multiplyScalar(.45+.31*sin(b*4.17-i*PI/3)+glow*.67));
  arch.forEach(turnOn=>turnOn(b));
  // The boom follows the full four-gate run with a little lead in bends.
  const u=step(b,304,312);
  const back=mix(2.195,2.05,u);
  const pathBehind=profile(b-back/4.46);
  // Keep the camera below the top of the first rings on the final ascent.
  const dip=step(b,310.5,311.44)*(1-step(b,311.7,312.2));
  const eye:XYZ=[
   mix(pathBehind[0],pos[0],.54),
   mix(pathBehind[1],pos[1]-.402,.41-.29*dip)+1.24,
   pos[2]+back
  ];
  const aim:XYZ=[pos[0],pos[1]+mix(.174,.082,u),pos[2]];
  s.aim(eye,aim,66,0,1,.125,pos);
 }
 return {base,draw,exit}
}
