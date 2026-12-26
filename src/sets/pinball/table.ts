import * as T from 'three';
import type {FrameState} from '../../types';
import {Studio,XYZ,sin,cos,PI,mix,lerp3,group,box,cylinder,ring,flat,dome,weld,milk,yellow} from '../vinyl/studio';
import {R,HIT,cyan,Finishes,impact,step,Node,spotlight} from './shared';
import {Aevents} from './mission';
import {climb,makeFlyover} from './flyover';
import {makeInserts} from './inserts';
import {rebound} from './rebound';
import {makeCrown} from './crown';
import {makeOrrery} from './orrery';
import {makePaddles} from './paddles';
import {makeTargets} from './targets';
import {makeLauncher,plunger} from './launcher';
import {makeEnamel} from './enamel';
import {makeArcadeHall} from './arcadeHall';
import {makeShieldProjector} from './projection';

const caps:[number,number][]=[[-2.55,-2.88],[2.37,-3.83],[-2.82,1.32],[2.679,.86]];
const points:XYZ[]=caps.map(([x,z])=>[x-Math.sign(x)*1.053,R+.03,z] as XYZ);
export {Aevents};
const fl=(b:number,side:number,h=.1):Node=>[b,[side*.88,R+.006,4.573],h];
const cap=(b:number,n:number,h=.09):Node=>[b,points[n],h];
const route:Node[]=[
 [282.509,[3.77,R+.02,-4.78],.13],
 [283.05,[3.34,R+.06,-5.83]],
 [283.37,[2.58,R+.04,-6.26]],
 [283.91,[.36,R+.04,-6.44],.16],
 cap(285.1,0),cap(286.8,3),fl(287.84,1),cap(288.54,2),cap(289.69,3),fl(290.11,-1,.079),[290.48,[0,.639,3.018],.079],fl(290.85,1),
 cap(291.71,0),cap(292.64,1),cap(293.65,2),fl(294.5,-1,.079),[294.935,[0,.639,2.951],.079],fl(295.37,1,.21),
 cap(HIT[0][0],0,.31),cap(HIT[0][1],1,.41),cap(HIT[0][2],2,.48),cap(HIT[0][3],3,.32),
 [303.51,[0,.59,-5.19],.28],[304,[0,1.23,-7.4]],
];
export function tablePosition(b:number):XYZ{
 if(b<282.509){
  const {lift,zBall}=plunger(b);
  return [3.77,lift,zBall];
 }
 if(b<=285.10)return climb(b);
 return rebound(route,b)
}
export function makeTable(s:Studio,m:Finishes,glow:T.Texture){
 const base=group(s.world),g=group(base);const arcade=makeArcadeHall(base,glow);
 const project=makeShieldProjector(s,base,m,glow);
 const times=points.map(p=>route.filter(([,point])=>point===p).map(([b])=>b));
 const mechanisms=[
  makeEnamel(s,base,m,caps,times),makeOrrery(s,base,m,glow),
  makeFlyover(s,base,m,glow),makeInserts(s,base,m,glow,caps,times),
  makeLauncher(s,base,m,glow),makePaddles(s,base,m,glow),
  makeCrown(s,base,m,glow),makeTargets(s,base,m,glow,caps,times)
 ];
 // The exit stays flush during launch. On the fourth hit three pistons
 // clear the ball and open a sightline along the incoming sky rail.
 const gate=group(base),exit=new T.Group();
 for(let j=0;j<3;j++){
  const z=-5.82-.431*j;
  exit.position.z=z;
  ring(gate,j===1?m.cyan:s.gold,[0,0,z],1.21,.083,64,10,PI).rotation.x=PI/2;
  ring(gate,j===1?m.cyan:m.gold,[0,.009,z-.08],1.137,.03,52,8,PI).rotation.x=PI/2;
  for(const side of [-1,1]){
   const x=side*1.21;
   cylinder(gate,s.chrome,[x,-.805,z],.083,1.61);
   cylinder(gate,j===1?m.cyan:m.gold,[x,-.13,z],.126,.2);
   cylinder(gate,s.ebony,[x,-.36,z],.098,.26);
   cylinder(gate,m.gold,[x,-.55,z],.109,.081);
  }
 }
 weld(gate);gate.add(exit);
 const lights=Array.from({length:8},(_,i)=>flat(yellow));
 for(let i=0;i<64;i++){
  const side=i%2===0?1:-1,j=Math.floor(i/2);
  const x=side*4.968,z=(j-15.5)*.407;
  cylinder(g,s.ebony,[x,.028,z],.117,.095,12);
  dome(g,lights[j%8],[x,.084,z],.089,12);
 }
 weld(g);

 function draw(f:FrameState,pos:XYZ){
  const b=f.beat,h=impact(b,Aevents),push=h*.116+f.kick*.017;
  // Ease left to keep the right of the frame clear for the flight computer.
  const shift=185*step(b,282.46,283.82)*(1-step(b,303.13,303.93));
  s.camera.setViewOffset(1920,1080,shift,0,1920,1080);
  gate.scale.y=1;
  gate.position.set(0,mix(-1.32,1.51,step(b,HIT[0][3],303.4)),0);
  for(const run of mechanisms)run(b);
  project(f);
  lights.forEach((mat,i)=>mat.color.set(i>=4?'#96fff4':'#ffce78').multiplyScalar(.44+.91*((.5+.5*cos((i+b*3)*PI/4))**4)+.13*f.kick));
  spotlight(s,0,0,0,9.3);
  arcade(b);
  // One continuous dolly over the table. The joins straddle the bank and
  // paddle strokes so the ball remains in motion as the camera changes size.
  type Rig=[eye:XYZ,aim:XYZ,fov:number,blur:number,rush:number];
  const bank=step(b,283.17,284.62),drop=step(b,292.69,294.34);
  const lift=step(b,295.17,296.68),chase=step(b,HIT[0][3],303.32);
  let rig:Rig|undefined;
  function to(q:number,eye:XYZ,aim:XYZ,fov:number,blur:number,rush:number){
   if(!rig||q===1){rig=[eye,aim,fov,blur,rush];return}
   const [p,a,z,h,r]=rig;
   rig=[lerp3(p,eye,q),lerp3(a,aim,q),mix(z,fov,q),mix(h,blur,q),mix(r,rush,q)];
  }
  if(bank<1){
   // Reveal the compression in profile, then settle onto the rail's axis
   // under acceleration. Rejoin the existing camera before the first bank.
   const pull=step(b,280,280.71),launch=step(b,281.02,283.91);
   const side=1-step(b,281.1,282.46),d=.389+(2.93-.53*side)*pull,align=step(b,282.55,283.87);
   const tilt=.67+.56*launch;
   const x=(.6*(1-launch)+.13)/3.32,z=cos(tilt),yaw=.77*side;
   // Let the eye catch the ball leaving the spring before tracking it.
   const lag=(.53-.68*plunger(b).charge)*step(b,280.21,280.56)*(1-step(b,281.224,281.72));
   const z0=pos[2]+lag;
   to(1,[pos[0]+(x*cos(yaw)+z*sin(yaw))*d,pos[1]+sin(tilt)*d+2.13*launch,z0+(z*cos(yaw)-x*sin(yaw))*d+1.21*launch],
       [pos[0]+.197*align,pos[1],z0+(.68*side-.33)*pull+1.469*align],41+(14-6*side)*pull+3*launch,1.12,.53*(1-pull)+.18+push);
  }
  if(bank>0&&drop<1){
   // Hold the table's axis as the ball changes direction on each bumper.
   const drift=step(b,283.91,293.65),down=step(b,283.91,286.4),trim=step(b,290.8,292.65);
   const z=-1.81+2.89*down-.74*trim,align=1-step(b,283.91,285.2);
   to(bank,[-1.7+1.42*drift,11.9-1.08*drift,z+7.9-3.53*drift],[.261*align,.24,z-1.176*align],49,.56,.04+push);
  }
  if(drop>0&&lift<1){
   const u=step(b,293.65,295.55);
   // Get down to the glass just before the left flipper saves the ball.
   const entry=1-step(b,293.57,294.5),exit=step(b,294.6,295.71);
   const aim:XYZ=[-.26*entry+.39*exit,.29+1.74*entry+.94*exit,3.47+.29*u];
   to(drop,[.43,3.84-.94*u,8.19],aim,49,.93,.087+push);
  }
  if(lift>0&&chase<1){
   // The entire four-hit sequence stays in frame, clear of the caption bar.
   const u=step(b,295.55,297.13),v=step(b,297.15,303.04);
   const z=1.87-2.32*u-.13*v,align=step(b,302.42,303.04);
   to(lift,[0,11.13-1.13*u-.75*v,z+3.7-1.44*v],[.373*align,.23,z-1.249*align],49,.48,.034+push);
  }
  if(chase>0){
   const u=step(b,303.04,304),align=1-step(b,303.09,303.8);
   to(chase,[pos[0],pos[1]+2.41-1.11*u,pos[2]+3.13-.9*u],[pos[0]-.087*align,pos[1]+.17,pos[2]-.057+.919*align],58,1.05,.16+u*.21);
  }
  const [eye,aim,fov,blur,rush]=rig!;
  s.aim(eye,aim,fov,0,blur,rush,pos);
 }
 return {base,draw,exit}
}
