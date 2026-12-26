import * as T from 'three';
import type {SetInstance,FrameState} from '../../types';
import {Studio,XYZ,group,seed,dome,PI,cos,sin,V} from '../vinyl/studio';
import {clamp,lerp,smooth,arc} from '../../time';
import {palette,seat,storey,sky,city,H,GAP,Paints} from './world';
import {lockImpact} from './impact';
import {orchestraView} from '../vinyl/change';
import {chase} from './chase';
import {goldGate} from './portal';
import {crane,halo} from './crane';
import {cityRelay} from './relay';
const arrivals=[[127.84,123.4,121.34],[133.4,131.38]];
function story(root:T.Group,m:Paints,mirror:boolean){
 const g=group(root);g.rotation.z=mirror?PI:0;
 const hook=crane(g,m,mirror);
 const deck=halo(g,m);
 const impactFx=lockImpact(g,m);
 const town=city(g,m,mirror);
 const dates=arrivals[+mirror]!;
 const floors=Array.from({length:7},(_,i)=>storey(g,m,i,mirror));
 const position=new T.Vector3();
 function animate(t:number){
  const retire=mirror?smooth(134.3,135.76,t):smooth(127.91,129.27,t);
  const active=retire<1 && (!mirror||t>=127.88);
  const offset=mirror?1-smooth(127.79,129.53,t):0;
  g.visible=offset<1;
  const retreat=mirror?0:6.2*(smooth(127.91,128.8,t)-smooth(133.65,135.67,t));
  g.position.y=(mirror?1:-1)*(offset*15+retreat+1.41*(1-smooth(136.66,138.44,t)));
  const recent=dates.findIndex(d=>t>=d);
  impactFx(recent<0?-1:t-dates[recent],seat(recent)-H*.5);
  town(t);hook.base.visible=active;
  // Retract each toy crane into its own skyline while the camera rolls.
  hook.base.scale.setScalar(1-retire);
  hook.base.position.set(4.83*retire,-4.67*retire,0);
  const gate=smooth(134.16,136.24,t);
  deck.visible=gate>.01;deck.scale.y=gate;
  deck.position.y=-GAP*(1-gate);
  for(let i=0;i<floors.length;i++){
   const d=dates[i],floor=floors[i]!;
   const last=dates[i+1]??(mirror?127.88:118.93);
   const drop=d===undefined?0:clamp((t-d+1.029)/1.029);
   const rise=smooth(last+.173,last+.65,t);
   const impact=d!==undefined&&t>=d?Math.exp(-5.04*(t-d))*Math.cos((t-d)*12.8):0;
   const tilt=mirror?-1:1;
   const swing=d!==undefined?Math.sin((d-t)*1.743)*(i%2?1:-1)*tilt:0;
   const travel=d===undefined?0:4.02*(1-drop*drop)+1.01*(1-rise);
   // The next storey unfolds under the retracting hook without a cut.
   const lift=smooth(last+.04,last+.745,t);
   const unfold=d===undefined?1:smooth(last+.27,last+.715,t);
   const x=d===undefined?0:2.75*lift*swing*(1-smooth(0,.94,drop))+seed(i)*.045*impact;
   const h=seat(i)+travel;
   const y=lerp(seat(i+1)+2.445,Math.min(h+2.445,5.77),lift);
   floor.position.set(x,unfold<1?y-unfold*2.445:h-.092*impact,0);
   floor.rotation.z=d===undefined?0:.154*swing*(1-smooth(0,1,drop));
   floor.rotation.y=.024*sin(i*2)+.09*floor.rotation.z;
   floor.scale.set(1+.045*impact,1-.118*impact,1+.045*impact).multiplyScalar(Math.max(.01,unfold));
   floor.visible=unfold>.01;
   if(active&&d!==undefined&&t>=last&&(t<d||i===0)){
    const retract=i===0?2.412*smooth(d,d+.72,t):0;
    hook.draw(x,y+retract,swing*lift,1.663,floor.rotation.z,(1-smooth(d-.284,d+.036,t))*unfold);
   }
  }
  hook.hold.getWorldPosition(position);
  return position
 }
 return {g,hook,animate};
}
function polar(p:XYZ,az:number,height:number,dist:number):XYZ{
 return [p[0]+dist*sin(az),p[1]+height,p[2]+dist*cos(az)]
}
export function createTower(renderer:T.WebGLRenderer):SetInstance{
 const s=new Studio(renderer),m=palette(s);
 const world=group(s.world),root=group(world);
 const background=sky(s.world,m);
 s.world.fog=new T.FogExp2('#c3efff',.018);
 s.world.environmentIntensity=.54;
 s.key.position.set(-5.4,8.3,7.32);
 Object.assign(s.key.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:.05,far:52});s.key.shadow.camera.updateProjectionMatrix();
 const low=story(root,m,false),high=story(root,m,true);
 const relay=cityRelay(low.g,high.hook.base,m);
 const ride=chase(s,m),gate=goldGate(s);
 const joint=lockImpact(world,m);
 const ball=dome(s.world,s.dotPaint,[0,0,0],.351,48);
 function draw(f:FrameState){
  const b=f.beat;
  const roll=PI*(smooth(127.48,130.22,b)-smooth(133.2,136.42,b));
  world.rotation.z=roll;
  background(b,roll,smooth(127.84,129.83,b)-smooth(133.91,138.55,b));
  world.visible=false;
  const tracking=ride(b,ball,b>139.48);
  if(b>=141.09){s.draw(renderer,f);return}
  const rail=tracking?rear.capture(f,ball):null;
  if(rail)ride(b,ball,false);
  world.visible=true;
  const a=low.animate(b),d=high.animate(b);
  relay(f);
  joint(b-138.44,0,true);
  const focus=b<127.9?a:d;
  ball.position.copy(focus);
  if(b>=127.9&&b<129.77){
    const launch=smooth(127.9,128.97,b);
    ball.position.set(.239*(1-launch)-.92*arc(launch),-1.21+2.04*launch,2.156*launch);
    ball.position.lerp(d,smooth(129.23,129.77,b))
  }
  // A single crane move across both cities. Only the world changes gravity.
  const u=(start:number,end:number)=>smooth(start,end,b);
  const establish=u(120,121.6),rise=u(121.42,126),drop=u(126.21,127.98);
  const center=u(127.6,129.91),returning=u(132.89,135.15);
  const reveal=u(126.49,128.65)-u(129.01,130.79)+u(132.58,134.78);
  const join=u(135.14,138.99),zoom=u(138.92,140.63);
  const target:XYZ=[
    -1.71+1.46*rise+1.28*center-1.03*returning,
    -.96-2.57*establish+3.62*rise-.81*drop+.72*returning,0
  ];
  const eye=polar(target,
    -.41+.64*u(120,133.2)-.29*u(133.2,139.1)+.06*zoom,
    1.44+.88*establish-1.14*rise-1.03*join-.15*zoom,
    10.31+2.89*establish-2*rise+3.65*reveal-7.69*join-2.972*zoom);
  const r=-.166*(1-establish);
  const fov=45+2*establish-2.6*join+6.6*zoom;
  if(b>=133.51){
    const p=u(133.51,134.3);
    ball.position.lerp(V(1.52*sin((b-134)*1.52)*(1-u(135,137.52)),.67*sin(b*2.64)*(1-u(137.72,138.614)),.53+.28*sin(b*PI)),p);
    ball.position.lerp(V(.121*sin(b*PI),.26*sin(b*PI),.188+.098*sin(b*PI)),u(135.69,137.17));
  }
  if(b>139.25){
   // The lens passes through the ring instead of racing at the traveller.
   const centre=u(139.25,139.96),dolly=u(139.8,141.35);
   eye[0]*=1-centre;eye[1]*=1-centre;
   eye[2]/=1+4.3*dolly*dolly;
   ball.position.lerp(V(0,0,.13),centre);
  }
  s.aim(eye,target,fov,r,1.34,.025+.15*zoom,target);
  if(rail)gate(renderer,f,ball,rail);else s.draw(renderer,f);
 }
 const rear=orchestraView(s,renderer);
 function orchestra(f:FrameState){
   world.visible=false;
   background(f.beat,0,0);
   ride(f.beat,ball);
   return rear.capture(f,ball);
 }
 return {draw,orchestra,dispose(){rear.dispose();s.dispose()}}
}
