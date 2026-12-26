import * as T from 'three';
import type {SetInstance,FrameState} from '../../types';
import {Studio,group,ring,dome,box,cylinder,circle,flat,texture,annulus,paint,mesh,seed,weld,PI,TAU,cos,sin,V,XYZ} from '../vinyl/studio';
import {makeOrbit} from '../pinball/orbit';
import {fluorescent,glowTexture,halo,spotlight,arrows,R} from '../pinball/shared';
import {perform} from '../../acting';
import {beatTime,smooth,lerp,ramp} from '../../time';

// A real trunnion: the forward pin stays in the bed and the back of the
// carriage lifts on two jacks. The shot leaves tangent to this bore.
const axle=.61,seat=.228,baseHeight=1.47,load=1.066,stroke=1.034;
const angle=.80,fire=6.43,end=7.93,slow=.54,tail=.68*PI;
const contact=-.0055+.00055; // Top of the cup's black rubber insert.
const finalPitch=.451,finalCentre=3.513,finalRange=6.22-.396;
const aimY=finalCentre+sin(finalPitch)*finalRange,aimZ=cos(finalPitch)*finalRange;
const releaseHeight=load+stroke+contact+R*perform(beatTime(320+fire),320+fire).stretch;
const z0=axle*(1-cos(angle))+sin(angle)*releaseHeight;
const y0=baseHeight+seat+axle*sin(angle)+cos(angle)*releaseHeight;
const throwZ=aimZ-z0,throwY=throwZ*cos(angle)/sin(angle);
const speed=throwZ*(1+slow)/((end-fire)*sin(angle));
const unlock=fire-stroke*PI/(2*speed);

function strokeAt(t:number,charge:number){
 // Wind the ratchet in three clicks. At the latch each pawl overshoots
 // slightly, then seats. No part of the helix disappears into the lower stop.
 const click=(at:number)=>{
  const d=Math.max(t-at,0);
  return Math.exp(-8*d)*sin(d*17);
 };
 if(t<unlock)return load+stroke*(smooth(.68,2.65,t)-charge)
   -.045*click(3.29)-.057*click(4.29)-.05*click(5.36);
 if(t<fire)return load+stroke*(1-cos(PI/2*ramp(unlock,fire,t)));
 // At the neutral length the payload leaves at peak speed. The buffer
 // absorbs the empty carriage's momentum in a short damped rebound.
 const u=t-fire;
 return load+stroke+speed/13*Math.exp(-3.8*u)*sin(u*13);
}

// Circular sections perpendicular to the helix tangent. Both terminal
// coils have reduced lead to sit flat in their retaining grooves. Radius
// expands slightly under load, conserving the length of the brass wire.
function makeCoil(parent:T.Group,mat:T.Material){
 const turns=5.25,rows=252,sides=12,wire=.0525;
 const geo=new T.BufferGeometry(),index:number[]=[];
 const attr=()=>new T.BufferAttribute(new Float32Array((rows+1)*sides*3),3).setUsage(T.DynamicDrawUsage);
 const coords=attr(),normals=attr();
 const sections=Array.from({length:rows+1},(_,i)=>{
  const u=i/rows,a=u*TAU*turns+tail;
  if(i<rows)for(let k=0;k<sides;k++){
   const j=i*sides+k,q=i*sides+(k+1)%sides;
   index.push(j,q,j+sides,j+sides,q,q+sides);
  }
  // Cubic fillets in the last quarter turn gently close each end.
  const e=.051,v=Math.min(u,1-u),d=Math.max(0,1-v/e);
  const h=(v-.73*e/3*(1-d*d*d))/(1-2*.73*e/3);
  return {c:cos(a),s:sin(a),u,y:u>.5?1-h:h};
 });
 const ring=Array.from({length:sides},(_,j)=>({c:cos(TAU*j/sides),s:sin(TAU*j/sides)}));
 geo.setIndex(index);geo.setAttribute('position',coords);geo.setAttribute('normal',normals);
 const spring=mesh(parent,geo,mat);
 spring.frustumCulled=false;
 const ys=new Float64Array(rows+1);
 function draw(h:number,t:number){
  const span=h-.2705-2*.047,step=TAU*turns/rows;
  const r=Math.sqrt(.467**2-(span/(TAU*turns))**2);
  const kick=Math.max(0,t-unlock);
  for(let i=0;i<=rows;i++){
   const {u,y}=sections[i],v=Math.max(0,kick-.19*u);
   const wave=.056*sin(PI*u)*sin(v*14)*Math.exp(-2.9*v);
   ys[i]=.047+y*span+wave;
  }
  for(let i=0;i<=rows;i++){
   const {s,c}=sections[i],lo=Math.max(0,i-1),hi=Math.min(rows,i+1);
   const grade=(ys[hi]-ys[lo])/(r*step*(hi-lo));
   const y=1/Math.sqrt(1+grade*grade),x=grade*y;
   for(let k=0;k<sides;k++){
    const a=ring[k],j=i*sides+k;
    const nx=c*a.c+s*a.s*x,ny=a.s*y,nz=s*a.c-c*a.s*x;
    coords.setXYZ(j,c*r+wire*nx,ys[i]+wire*ny,s*r+wire*nz);
    normals.setXYZ(j,nx,ny,nz);
   }
  }
  coords.needsUpdate=normals.needsUpdate=true;
 }
 return {spring,draw};
}

// The far side of the arcade. The footprint stays beyond the pinball rim,
// so the whole bridge is out of sight during the overhead match.
function marquee(s:Studio,glow:T.Texture){
 const bridge=group(s.world,.78,-1.62,-6.94);
 bridge.rotation.y=-.11;
 const frame=group(bridge);
 const rail=flat('#271259'),edge=flat('#7434d9'),rim=flat('#462596');
 const lamps=Array.from({length:6},()=>flat('#ad76ff'));
 for(const [radius,z,width,mat] of [
   [7.89,-.69,.14,rail],[7.91,-.54,.045,rim],
   [7.43,.04,.128,rail],[7.94,.04,.128,rail],
   [7.39,.151,.037,edge],[7.96,.156,.033,edge],
   [7.11,-.12,.025,rim],[8.73,-1.03,.051,rim]
 ] as [number,number,number,T.Material][]){
   ring(frame,mat,[0,0,z],radius,width,160,8).rotation.x=PI/2;
 }
 const blooms:T.Sprite[]=[];
 for(let i=-35;i<=36;i++){
   const a=i*PI/36;
   const socket=group(frame,7.69*sin(a),7.69*cos(a),0);
   socket.rotation.z=-a;
   box(socket,rail,[0,0,0],[.46,.55,.21],.052,1);
   cylinder(socket,rim,[0,0,.14],.191,.09,12).rotation.x=PI/2;
   dome(socket,lamps[Math.abs(i)%6],[0,0,.198],.117,12);
   box(socket,rail,[0,.21,-.31],[.1,.088,.732],.01,1);
   box(socket,rim,[.332,-.015,-.021],[.068,.77,.065],0).rotation.z=i%2?.905:-.905;
   if(Math.abs(i)<=21&&i%3===0)blooms.push(halo(bridge,glow,7.69*sin(a),7.69*cos(a),.314,'#a955ff',1.84,.25));
 }
 weld(frame);
 frame.children.forEach(o=>{o.castShadow=false;o.receiveShadow=false});
 const low=new T.Color('#7735cb'),high=new T.Color('#dbb6ff');
 return (b:number,energy:number)=>{
   lamps.forEach((mat,i)=>{
     const v=.5+.5*cos(TAU*(i/6+b*.49));
     mat.color.copy(low).lerp(high,.15+.59*v*v+.24*energy);
   });
   blooms.forEach(light=>light.material.opacity=.19+.18*energy);
 };
}

// Keep the last pinball bed as a practical floor. Its central plunger opens
// into a clockwork jack, filmed on a single crane with zero horizon roll.
export function createSling(renderer:T.WebGLRenderer):SetInstance{
 const s=new Studio(renderer),m=fluorescent(s),glow=glowTexture(),floor=makeOrbit(s,m,glow);
 const lights=marquee(s,glow);
 // Replace the four word bumpers with mechanical chevrons as the bed opens.
 const chevrons=texture(512,c=>{
   c.fillStyle='#131230';c.fillRect(0,0,1000,1000);
   annulus(c,'#fff3cf',432,24);arrows(c,500,347,0,417,169,'#fff3cf',3)
 });
 let seal:T.Material|undefined;
 floor.base.traverse(o=>{
   if(!(o instanceof T.Mesh))return;
   if(o.material.map?.image.width===512)o.material.map=chevrons;
   if(o.material.map?.image.width===768&&o.geometry.type==='CircleGeometry')seal=o.material;
 });
 const ball=dome(s.world,s.dotPaint,[0,.38,0],R,64);
 const glint=halo(s.world,glow,0,.38,0,'#ff4c1c',R*4.21,.34);
 const hot=new T.PointLight('#ff3420',1.3,2.6);s.world.add(hot);
 const machine=group(s.world),pod=group(machine),drive=group(machine);
 const carriage=group(pod,0,seat,axle);
 const bore=group(carriage,0,0,-axle);
 const head=group(bore),plate=group(pod);
 const enamel=paint('#0f3857',.233,.37),amber=paint('#f1ab38',.245,.76);
 cylinder(plate,s.steel,[0,-1.052,0],.479,.915);
 cylinder(plate,enamel,[0,-1.31,0],.56,.38);
 ring(plate,s.chrome,[0,-1.141,0],.534,.049);
 ring(plate,m.cyan,[0,-.903,0],.495,.037);
 cylinder(plate,m.black,[0,-.36,0],.77,.68);
 cylinder(plate,enamel,[0,-.08,0],.765,.156);
 ring(plate,s.chrome,[0,-.047,0],.751,.057);
 ring(plate,m.hot,[0,-.27,0],.762,.041);
 ring(plate,m.cyan,[0,-.54,0],.762,.038);
 for(let i=0;i<36;i++){
   const a=i*TAU/36;
   box(plate,i%3?s.gold:m.lamp,[.745*cos(a),-.419,.745*sin(a)],[.08,.13,.078],.008,1).rotation.y=-a;
 }
 cylinder(plate,s.gold,[0,.037,0],.812,.114);
 ring(plate,m.lamp,[0,.092,0],.716,.027);
 cylinder(plate,s.ebony,[0,.09,0],.578,.095);
 cylinder(plate,s.chrome,[0,seat,axle],.052,.644).rotation.z=PI/2;
 const shoe=group(bore);
 cylinder(shoe,s.steel,[0,-.046,0],.554,.081);
 cylinder(shoe,s.ebony,[0,-.011,0],.527,.022);
 ring(shoe,amber,[0,-.024,0],.54,.019);
 ring(shoe,s.chrome,[0,.019,0],.465,.022);
 // The brass ferrules clamp both ends of the wire into the carrier.
 function socket(g:T.Group,a:number,y:number){
   const mount=group(g,.464*cos(a),y,.464*sin(a));
   mount.rotation.y=-a;
   cylinder(mount,enamel,[0,0,0],.077,.14,24).rotation.x=PI/2;
   for(const side of [-1,1])cylinder(mount,s.gold,[0,0,.055*side],.082,.026,24).rotation.x=PI/2;
 }
 socket(shoe,tail,.046);
 socket(head,tail+PI/2,-.3165);
 const jacks=[-1,1].map(sign=>{
   box(plate,amber,[sign*.275,.152,axle],[.1,.166,.164],.038);
   cylinder(plate,enamel,[sign*.278,seat,axle],.076,.11).rotation.z=PI/2;
   cylinder(plate,s.gold,[sign*.344,seat,axle],.047,.025,6).rotation.z=PI/2;
   box(shoe,s.steel,[sign*.164,-.024,.537],[.093,.089,.196],.021);
   cylinder(shoe,s.brass,[sign*.164,0,axle],.077,.103).rotation.z=PI/2;
   const foot=V(sign*.358,.102,-.318),pin=V(sign*.358,-.044,-.318);
   dome(plate,s.chrome,foot.toArray(),.067,16);
   dome(shoe,s.chrome,pin.toArray(),.067,16);
   const ram=group(pod,...foot.toArray());
   const shaft=cylinder(ram,s.steel,[0,0,0],.041,1,20);
   const sleeve=cylinder(ram,amber,[0,0,0],.061,1,20);
   const up=V(0,1,0),to=V(0,0,0);
   return ()=>{
     to.copy(pin).add(bore.position).applyQuaternion(carriage.quaternion).add(carriage.position).sub(foot);
     const h=to.length();
     ram.quaternion.setFromUnitVectors(up,to.normalize());
     shaft.scale.y=h;shaft.position.y=h/2;
     sleeve.scale.y=.56*h;sleeve.position.y=.28*h;
   };
 });
 weld(plate);weld(shoe);
 // The piston slides into a polished sleeve. Its two bearing races
 // stay fixed to their respective ends while the copper wire winds up.
 const rod=group(bore);
 cylinder(rod,enamel,[0,.316,0],.151,.632);
 cylinder(rod,s.brass,[0,.59,0],.163,.108);
 ring(rod,m.cyan,[0,.583,0],.163,.012,36,8);
 ring(rod,s.chrome,[0,.644,0],.152,.018,36,8);
 for(let k=0;k<10;k++){
   const a=k*TAU/10;
   box(rod,s.steel,[.15*cos(a),.274,.15*sin(a)],[.014,.421,.018],.004,1).rotation.y=-a;
 }
 weld(rod);
 const {spring,draw:drawSpring}=makeCoil(bore,s.gold);
 const bar=cylinder(bore,s.chrome,[0,0,0],.121,1);
 cylinder(head,s.steel,[0,-.218,0],.627,.105);
 cylinder(head,enamel,[0,-.115,0],.657,.141);
 cylinder(head,m.black,[0,-.041,0],.634,.071);
 ring(head,s.gold,[0,-.072,0],.625,.054);
 const aqua=flat('#102938'),pink=flat('#241533'),cold=aqua.color.clone(),warm=pink.color.clone();
 ring(head,aqua,[0,.003,0],.578,.018);
 ring(head,pink,[0,.003,0],.482,.023);
 ring(head,s.chrome,[0,.001,0],.310,.05);
 ring(head,s.brass,[0,-.259,0],.587,.018);
 cylinder(head,amber,[0,-.284,0],.177,.055);
 for(let j=0;j<24;j++){
   const a=j*TAU/24;
   box(head,j%3?s.gold:m.lamp,[.654*cos(a),-.142,.654*sin(a)],[.027,.066,.091],.008,1).rotation.y=-a;
 }
 weld(head);
 // The paper-dart motif follows the cup out of the clock face.
 const stamp=seal?circle(head,seal,[0,-.00534,0],.765):null;
 // Brass watch key, counterrotating escape wheels and the two light ladders.
 const dial=group(drive,0,-.315,.865);
 dial.rotation.x=PI/2;
 const drum=group(dial);
 cylinder(drum,s.steel,[0,.057,0],.444,.21);
 cylinder(drum,m.black,[0,.154,0],.394,.075);
 ring(drum,s.gold,[0,.201,0],.383,.037);
 ring(drum,m.cyan,[0,.206,0],.301,.012);
 for(let k=0;k<16;k++){
   const t=TAU*k/16;
   box(drum,k%4?m.lamp:m.hot,[.326*cos(t),.214,.326*sin(t)],[.064,.012,.022],.005,1).rotation.y=-t;
 }
 weld(drum);
 const needle=group(dial,0,.217,0);
 box(needle,s.lacquer,[.114,.016,0],[.416,.032,.071],.019);
 cylinder(needle,s.chrome,[0,.043,0],.071,.034);
 const key=group(drive,1.951,-.314,0);
 cylinder(drive,s.gold,[1.315,-.314,0],.108,1.33).rotation.z=PI/2;
 for(const sign of [-1,1]){
   ring(key,s.gold,[.203,.284*sign,0],.271,.077).rotation.x=PI/2;
 }
 cylinder(key,s.brass,[.039,0,0],.142,.26).rotation.z=PI/2;
 const gearSet=[-1,1].map((sign,i)=>{
   const fixed=group(drive);
   const gear=group(drive,.846*sign,-.313,.649);
   gear.rotation.x=PI/2;
   const rotor=group(gear);
   for(let k=0;k<18;k++){
     const a=k*TAU/18;
     box(rotor,s.gold,[.419*cos(a),0,.419*sin(a)],[.15,.16,.093],.012,1).rotation.y=-a;
   }
   ring(rotor,s.brass,[0,0,0],.373,.062);
   ring(rotor,s.gold,[0,.044,0],.307,.023);
   for(let k=0;k<3;k++)box(rotor,s.gold,[0,0,0],[.661,.071,.074],.017).rotation.y=k*PI/3;
   cylinder(rotor,s.chrome,[0,.074,0],.138,.14,12);
   cylinder(rotor,m.hot,[0,.15,0],.079,.02);
   weld(rotor);
   cylinder(fixed,s.steel,[.846*sign,-.313,.484],.093,.37,24).rotation.x=PI/2;
   box(fixed,enamel,[.96*sign,-.446,0],[.861,.608,.7],.141);
   box(fixed,s.gold,[1.11*sign,-.736,0],[.64,.139,.749],.051);
   const lamps=group(drive,1.3*sign,-.473,-.19);
   lamps.rotation.z=-sign*.278;
   const frame=group(lamps);
   box(frame,m.black,[0,.948,0],[.478,2.04,.237],.139,4);
   box(frame,s.chrome,[0,.912,-.03],[.548,2.18,.232],.12);
   cylinder(frame,s.gold,[0,2.031,0],.188,.109);
   dome(frame,m.hot,[0,2.078,0],.138);
   for(const d of [-1,1])box(frame,m.cyan,[.216*d,1,.116],[.018,1.68,.018],.005);
   weld(frame);weld(fixed);
   const leds=Array.from({length:8},(_,j)=>{
     const mat=flat('#20104b');
     const y=.176+j*.226;
     box(lamps,mat,[0,y,.117],[.294,.156,.055],.025);
     const shine=halo(lamps,glow,0,y,.178,'#ffe188',.67,.3);
     return {mat,shine,on:new T.Color(j>=6?'#ff2971':j>=3?'#ffd727':'#42fdfb'),y};
   });
   return (q:number,burst:number,w:number)=>{
     rotor.rotation.y=sign*(5*w+.11);
     leds.forEach(({mat,shine,on},j)=>{
       const active=smooth(j-.096,j+.32,q*8)*(1-burst);
       mat.color.setRGB(.033,.027,.153).lerp(on,active);
       shine.material.opacity=active*.35;
     });
   }
 });
 const party=group(machine);
 const confetti=Array.from({length:87},(_,i)=>{
   const o=box(party,[s.ivory,s.canary,s.gold,m.hot,m.aqua,s.ultramarine][i%6],[0,0,0],[.057,.173,.023],0);
   o.castShadow=false;
   return o;
 });
 function draw(f:FrameState){
   const t=f.beat-320;
   floor.draw({...f,beat:319.999},[0,.38,0]);
   const tilt=smooth(0,3.37,t),rise=smooth(.025,2.73,t);
   // The shot carries on past the sight mark. Only the launcher stops.
   const travel=Math.max(0,(t-fire)/(end-fire));
   const shoot=Math.min(travel,1),release=smooth(unlock,fire,t);
   const energy=.285*smooth(2.64,3.38,t)+.31*smooth(3.69,4.37,t)+.405*smooth(4.64,5.43,t);
   lights(t,energy*(1-release));
   const bottom=lerp(-load-seat-.009,baseHeight,rise);
   const h=strokeAt(t,energy);
   const a=angle*smooth(4.97,5.98,t);
   carriage.rotation.x=a;
   jacks.forEach(extend=>extend());
   head.position.y=h;
   const engage=smooth(.22,.69,t);
   stamp?.scale.setScalar(1-.421*engage);
   aqua.color.copy(cold).lerp(m.cyan.color,engage);
   pink.color.copy(warm).lerp(m.hot.color,engage);
   pod.position.y=bottom;
   const deploy=smooth(1.34,2.58,t);
   drive.position.y=bottom;
   drive.visible=deploy>0;
   drive.scale.setScalar(Math.max(.001,deploy));
   drawSpring(h,t);
   bar.scale.y=h-.27;bar.position.y=bar.scale.y*.5;
   const w=energy-smooth(unlock,6.91,t);
   needle.rotation.y=-3.6+4.06*energy-4.01*release;
   key.rotation.x=TAU*w;
   gearSet.forEach(update=>update(energy,release,w));

   // The ball remains tangent to the rubber insert through every squash.
   // At the first frame it still sits on the glass dial underneath.
   const r=R*perform(f.t,f.beat).stretch;
   const held=h+contact+r;
   const z=axle*(1-cos(a))+sin(a)*held;
   const y=Math.max(.0595+r,bottom+seat+axle*sin(a)+cos(a)*held);
   const eased=travel*(1+slow*(1-travel));
   const shot:XYZ=t<fire?[0,y,z]:
     [0,y0+throwY*eased+(aimY-y0-throwY)*eased*eased,z0+throwZ*eased];
   ball.rotation.x=a;
   ball.position.set(...shot);hot.position.copy(ball.position);hot.position.y+=.17;
   glint.position.copy(ball.position);glint.material.opacity=(.34+.22*energy)*(1-shoot);
   const pitch=lerp(PI/2-.0062,.176,tilt)+.071*energy+.204*smooth(5.51,7.74,t);
   const yaw=-.258*tilt+.258*smooth(3,fire,t);
   // Keep the frame on the winding stem through the charge so the last
   // click actually travels downward on screen. Follow the shot after lift.
   const rest=bottom+seat+.65+.066*(1-energy)*smooth(.68,2.65,t);
   const distance=3.22+3.27*tilt-.58*energy+.31*release;
   const fov=46-2.6*tilt-6.4*shoot;
   // Invert the perspective projection to follow the physical trajectory.
   // A little headroom remains as the face expands into the final wipe.
   const screenY=.405*(1-smooth(6.55,7.87,t));
   const extent=screenY*Math.tan(fov*PI/360);
   const follow=shot[1]-(sin(pitch)*shot[2]+extent*(distance-cos(pitch)*shot[2]))/
     (cos(pitch)+extent*sin(pitch));
   const centre=lerp(lerp(y,rest,tilt),follow,smooth(6.24,6.49,t));
   const target:XYZ=[0,centre,0];
   const eye:XYZ=[sin(yaw)*cos(pitch)*distance,centre+sin(pitch)*distance,cos(yaw)*cos(pitch)*distance];
   const bloom=ramp(fire-.04,7.98,t);
   party.visible=bloom>0;
   confetti.forEach((o,i)=>{
     const a=TAU*seed(i+87),radius=.87+5.24*bloom*(.367+seed(i+3)*.7);
     o.position.set(cos(a)*radius,bottom+1.81+(seed(i)*2.17+1.87)*bloom-2.2*bloom*bloom,sin(a)*radius);
     o.rotation.set(1.7*i+3*bloom,i+6*bloom,i*2-4*bloom);o.scale.setScalar((1-bloom*bloom)*smooth(0,.19,bloom));
   });
   // Match the counter lens at beat 328. Its eye is 1.461 ball radii
   // away at .3074 rad elevation and looks just below the ball's centre.
   const match=smooth(7.61,8,t);
   if(match>0){
     const range=1.461*R+1.95*(8-t)**2;
     const lens=lerp(pitch,.3044,match);
     eye[1]=lerp(eye[1],shot[1]+sin(.3074)*range,match);
     eye[2]=lerp(eye[2],shot[2]+cos(.3074)*range,match);
     target[0]=distance*.21*match*(8-t); // Lead into the lateral dolly.
     target[1]=eye[1]-distance*sin(lens);
     target[2]=eye[2]-distance*cos(lens);
   }
   // Bring the counter's key and softbox into the lacquer together.
   const fill=smooth(7.44,7.95,t)*(1-match);
   s.dotPaint.emissive.setRGB(.136*fill,.017*fill,.014*fill);
   spotlight(s,0,centre*.5,0,6.7);
   if(match>0)s.key.position.addScaledVector(V(1,-4,2.8),match);
   s.world.environmentIntensity=lerp(.52,.68,match);
   s.aim(eye,target,lerp(fov,39,match),.053*match,lerp(.83,.82,match),lerp(.12+.36*shoot,.074,match),shot);
   s.draw(renderer,f);
 }
 return {draw,dispose(){s.dispose()}};
}
