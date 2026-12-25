import type {Act} from './pose';
import {lerp,smooth} from '../time';
import {route} from '../sets/breakout/score';

// Look towards the next catch just before the ball reverses. A shallower
// camera after the cut at 76.54 foreshortens the up/down movement.
const flights=route.slice(1,13).map(({b,p,row},i)=>{
 const from=route[i].p, dx=p[0]-from[0];
 const dy=(from[2]-p[2])*(i<8?.86:.56)+(p[1]-from[1])*.42;
 const gain=(row<0?.72:.86)/Math.hypot(dx,dy);
 return {b,x:dx*gain,y:dy*gain,bat:row<0};
});
export const act:Act=(p,b)=>{
 const pulse=(a:number,inEnd:number,outStart:number,d:number)=>
   smooth(a,inEnd,b)*(1-smooth(outStart,d,b));
 let x=0,y=0,compression=0,lift=0;
 for(let i=0;i<flights.length;i++){
  const h=flights[i],prev=flights[i-1];
  const aim=prev?smooth(prev.b-.19,prev.b+.06,b):smooth(68,68.42,b);
  x=lerp(x,h.x,aim);y=lerp(y,h.y,aim);
  compression+=pulse(h.b-.125,h.b,h.b+.03,h.b+.15)*(h.bat?1:.68);
  lift+=pulse(h.b+.07,h.b+.21,h.b+.23,h.b+.37);
 }
 // A wary drop, a startled first brick, then a relieved catch on 接住.
 const fall=pulse(68,68.31,68.74,69.19);
 const focus=pulse(68.84,69.39,70.12,70.55)+pulse(75.48,76.17,78.45,79.16);
 const smile=pulse(72.76,72.99,73.19,73.56);
 const wince=pulse(70.11,70.26,70.34,70.54)+pulse(76.39,76.53,76.62,76.8);
 const chase=pulse(79.05,79.42,79.76,79.97);
 const surprise=pulse(79.97,80.12,80.24,80.4);
 const held=1-smooth(79.98,80.35,b);
 p.x=x*held;
 p.y=y*held;
 p.open*=1+.19*fall-.13*focus-.22*compression+.14*chase+.22*surprise;
 p.tilt=.52*focus-.32*fall-.16*chase-.23*surprise;
 p.smile=.92*smile;
 p.squeeze=wince;
 p.glint+=.18*fall+.15*chase+.28*surprise;
 // The 3D set already squashes the ball along its direction of travel.
 p.stretch*=1-.065*compression+.038*lift;
};
