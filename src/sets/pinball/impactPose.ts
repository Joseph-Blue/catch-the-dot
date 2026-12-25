import type {Mesh} from 'three';
import {smooth} from '../../time';
import {R,HIT} from './shared';
import {Aevents} from './mission';
import {positionAt} from './motion';
import {plunger} from './launcher';

// A circular bumper's surface normal is parallel to the impulse. Sample the
// solved path on either side of the hit so the pose tracks the actual shot.
const beats=[...Aevents.filter(h=>h>=285.1),...HIT[1],...HIT[2]];
const impacts=beats.map((h,i)=>{
 const end=Math.min(.41,(beats[i+1]??320)-h-.082);
 if(h>=304&&h<312)return {h,end,gate:true as const};
 const [x,,z]=positionAt(h);
 const [a,,b]=positionAt(h-.0001),[c,,d]=positionAt(h+.0001);
 const [u,,v]=positionAt(h+.14);
 const power=smooth(1,5,Math.hypot(u-x,v-z)/.14);
 const paddle=h<304&&z>4;
 let dx=c+a-2*x,dz=b+d-2*z;
 if(h>=312){dx=-x;dz=-z} // Inside the outer ring.
 else if(paddle){dx=-Math.sign(x)*.327;dz=-1} // Rubber bevel.
 else if(h===285.1||h===293.65){dx=1;dz=0} // Fixed left-hand contacts.
 const len=Math.hypot(dx,dz);
 return {h,end,gate:false as const,low:paddle&&h>=294,dx:dx/len,dz:dz/len,power,exit:Math.atan2(v-z,u-x)};
});

export function impactPose(ball:Mesh,b:number){
 ball.rotation.set(0,0,0);
 ball.scale.setScalar(1);
 if(b<282.509){
  const {lengthScale}=plunger(b),radius=1/Math.sqrt(lengthScale);
  ball.scale.set(radius,radius,lengthScale);
  return;
 }
 // Allow for the relief of the raised dial inlay.
 if(b>296.1&&b<296.33)ball.position.y+=.008*smooth(296.1,296.18,b)*(1-smooth(296.25,296.33,b));
 const hit=impacts.find(q=>b>=q.h-.082&&b<q.h+q.end);
 if(!hit)return;
 const t=b-hit.h;
 const press=smooth(-.082,-.015,t)*(1-smooth(.025,.125,t));
 const leap=smooth(.125,.205,t)*(1-smooth(.232,hit.end,t));
 if(hit.gate){
  // The overhead signs squeeze the top-front edge. Let the ball
  // widen sideways and keep its underside on the rail on release.
  const y=1-.068*press+.059*leap,z=1-.054*press-.028*leap;
  ball.scale.set(1/(y*z),y,z);
  ball.position.y+=R*.059*leap;
  return;
 }
 // Flatten along the impact normal, then stretch along the departure
 // vector. Preserve volume, the contact patch and playfield clearance.
 const {dx,dz,power,exit,low}=hit;
 const k=1-(low?.089:.124+.055*power)*press+(.073+.031*power)*leap;
 // The last two flipper saves are seen head-on. Let the body settle
 // lower on the rubber as well so the squash reads over the paddle.
 const y=low&&press>0?1-.067*press:1/Math.sqrt(k);
 ball.rotation.y=press>0?-Math.atan2(dz,dx):-exit;
 ball.scale.set(k,y,1/(k*y));
 const delta=Math.min(0,k-1)*R;
 ball.position.x+=dx*delta;
 ball.position.z+=dz*delta;
 ball.position.y+=R*(y-1);
}
