import type {XYZ} from '../vinyl/studio';
import {type Node,path} from './shared';

const slope=.68, radius=1.053;
const from=285.1, gate=303.04;
type Contact={b:number,p:XYZ,paddle:boolean,post:XYZ|null};
type Leg={k:number,dt:number,transfer:boolean};

// Between strikes the ball rolls down the sloping playfield with linear
// drag. The damped trajectory hits the next surface on its scored beat.
function leg(a:Contact,b:Contact):Leg{
 const transfer=a.paddle&&b.paddle;
 const k=a.b===295.37?.044:a.b>295.37?.354:.224;
 return {k,dt:b.b-a.b,transfer};
}
function coefficient(l:Leg,outgoing:boolean){
 const {k,dt}=l;
 const scale=outgoing?-k/Math.expm1(-k*dt):k/Math.expm1(k*dt);
 return {scale,dz:slope*(1-scale*dt)/k};
}
function solve(route:Node[]){
 // Drop the old mid-air waypoints between the flippers. A pass across
 // the drain has one smooth apex and only two physical contacts.
 const hits:Contact[]=[];
 for(const [b,q] of route){
  if(b<from||b>gate||q[2]>2&&q[0]===0)continue;
  const p:XYZ=[...q],paddle=p[2]>4;
  if(paddle){
   // The shoe's rubber bevel at impact plus the widened equator of the
   // compressed ball. Leave as the tip swings up, without interpenetration.
   p[2]=4.561;
  }
  const post:XYZ|null=paddle?null:[p[0]+Math.sign(p[0])*radius,0,p[2]];
  hits.push({b,p,paddle,post});
 }
 const cut=path(route,gate);
 hits.push({b:gate,p:cut,paddle:false,post:null});
 const legs=hits.slice(1).map((q,i)=>leg(hits[i],q));
 // A circular bumper adds impulse along its outward normal. With fixed
 // arrival times, that normal is proportional to v(out)-v(in). Iterating
 // the neighbouring contacts solves the coupled tangency conditions.
 // Preserve both the launch-rail handoff and the low camera's match cut.
 for(let pass=0;pass<10;pass++)for(let i=1;i<hits.length-1;i++){
  const {post,p,b}=hits[i];
  if(!post||b===293.65)continue;
  const left=hits[i-1].p,right=hits[i+1].p;
  const a=coefficient(legs[i-1],false),z=coefficient(legs[i],true);
  const dx=(left[0]-post[0])*a.scale+(right[0]-post[0])*z.scale;
  const dz=(left[2]-post[2])*a.scale+(right[2]-post[2])*z.scale+z.dz-a.dz;
  const scale=radius/Math.hypot(dx,dz);
  p[0]=post[0]+scale*dx;p[2]=post[2]+scale*dz;
 }
 return {hits,legs};
}
// Match the horizontal entry speed in the camera change, then feed
// the ball smoothly into the centre groove. The last small dip loads
// the ramp before the ball clears its raised lip and enters the rail.
function leave(hits:Contact[],legs:Leg[],b:number):XYZ{
 const u=Math.min(1,(b-gate)/(304-gate));
 const [x,y,z]=hits[hits.length-1].p;
 const q=hits[hits.length-2].p;
 const {scale,dz}=coefficient(legs[legs.length-1],false);
 function cubic(t:number,start:number,end:number,v0:number,v1:number){
  return start+(end-start)*t*t*(3-2*t)+t*(1-t)*(v0*(1-t)-v1*t);
 }
 const hand=.593;
 return [
  cubic(Math.min(1,u/hand),x,0,(x-q[0])*scale*(304-gate)*hand,0),
  cubic(u,y,1.23,0,-.21)-.226*Math.sin(Math.PI*u)**2,
  cubic(u,z,-7.4,((z-q[2])*scale+dz)*(304-gate),-4.46*(304-gate))
 ];
}
const solutions=new WeakMap<Node[],ReturnType<typeof solve>>();
export function rebound(route:Node[],b:number):XYZ {
 if(b<from)return path(route,b);
 let table=solutions.get(route);
 if(!table){table=solve(route);solutions.set(route,table)}
 const {hits,legs}=table;
 if(b>=gate)return leave(hits,legs,b);
 const i=hits.findLastIndex(q=>q.b<=b);
 const a=hits[i],c=hits[i+1],{dt,k,transfer}=legs[i];
 const age=b-a.b,u=age/dt;
 const [x,y,z]=a.p;
 if(transfer){
  // Short, banked tip-to-tip passes. A firmer kick on the second one
  // clears the rising left shoe before the right one catches the ball.
  const rise=dt>.8?1.622:1.555;
  const arc=4*u*(1-u);
  return [x+(c.p[0]-x)*u,y+.173*arc,z-rise*arc];
 }
 const s=Math.expm1(-k*age)/Math.expm1(-k*dt);
 const dx=(c.p[0]-x)*s,dz=(c.p[2]-z)*s+slope*(age-s*dt)/k;
 // A shallow hop after each kick settles on the glass. The final shot
 // climbs the exit ramp instead of floating across the lane.
 const flight=Math.min(1,age/Math.min(dt,a.paddle?.52:.38));
 const skip=(a.paddle?.094:.043)*4*flight*(1-flight);
 const center=c.b===gate?y+(c.p[1]-y)*u*(2-u):y+(c.p[1]-y)*u+skip;
 return [x+dx,center,z+dz];
}
