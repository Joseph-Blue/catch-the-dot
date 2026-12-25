import * as T from 'three';
import {smooth,TAU} from '../../time';
import {box,cylinder,dome,flat,group,mesh,paint,tube,weld} from '../vinyl/studio';
const {sin,cos,PI}=Math;
const axis=(p:T.Object3D,m:T.Material,r:number,w:number,z:number)=>{
 const item=cylinder(p,m,[0,0,z],r,w,48);item.rotation.x=PI/2;return item;
};
function band(g:T.Object3D,m:T.Material,r:number,w:number,z:number,arc=TAU,turn=0){
 const o=mesh(g,new T.TorusGeometry(r,w,8,Math.ceil(110*arc/TAU),arc),m,0,0,z);
 o.rotation.z=turn;return o;
}
function noCast(g:T.Group){
 g.traverse(o=>{o.castShadow=false;});
}

// A warm, recessed bank of flywheels, lamps and stamped metal behind the
// reel box. The pawl advances when either set of three answers locks in.
export function cabinet(root:T.Group){
 const cabin=group(root,0,0,-4.28),frame=group(cabin);
 const casework=paint('#ed7091',.49,.14),pink=paint('#ff9eba',.41,.21),lip=paint('#b23a62',.42,.1);
 const bronze=paint('#e97455',.32,.39),brass=paint('#ffad64',.29,.55);
 const bulbs=Array.from({length:4},()=>flat('#ffca88'));
 const shadow=paint('#a52e5b',.45,.14),trim=paint('#ffb696',.36,.29);
 box(frame,lip,[0,0,-2.43],[66,39,.65],0);
 for(let j=-5;j<=5;j++){
  box(frame,casework,[j*4.76,0,-1.88],[4.74,35,.47],.14);
  box(frame,pink,[j*4.76-2.17,0,-1.678],[.064,35,.172],.018);
 }
 // Curved copper conduits connect the drivers to the meter.
 for(const d of [-1,1]){
  const side=group(cabin);
  side.scale.x=d;
  for(let j=0;j<3;j++){
   const offset=.274*j;
   tube(side,j===1?brass:pink,[[.77+offset,2.7,.37],[.77+offset,4.6+offset,.37],[1.41+offset,5.05+offset,.36],[4.38+offset,5.2+offset,.33],[5.38+offset,4.13+offset,.16],[6.09+offset,1.57,.23]],.104,38,8);
  }
  for(const y of [-1,1]){
   const strip=group(side,0,.42*y,-.95);
   for(const [r,w,m] of [[7.08,.47,lip],[7.43,.12,trim],[6.7,.088,bronze]] as const){
    band(strip,m,r,w,0,PI*.316,y<0?-PI*.5:PI*.184);
   }
   for(let i=0;i<12;i++){
    const a=.607+i*.0834;
    const socket=group(strip,7.08*cos(a),y*7.08*sin(a),.42);
    axis(socket,bronze,.221,.124,0);
    dome(socket,bulbs[i%4],[0,0,.082],.159,12);
   }
  }
  box(side,pink,[10.12,0,-.85],[2.7,20,1.01],.35);
  for(let i=-5;i<=5;i++)box(side,shadow,[10.13,.75*i,-.37],[1.42,.24,.17],.083);
  for(const y of [-1,1]){
   const stud=group(side,10.13,4.73*y,-.31);
   axis(stud,lip,.361,.219,0);axis(stud,brass,.232,.191,.153);
   box(stud,shadow,[0,0,.248],[.324,.048,.031],.013).rotation.z=.89;
  }
  weld(side);noCast(side);
 }
 const wheels=[-1,1].map(d=>{
  const rotor=group(cabin,7.06*d,-.745,.23);
  const drive=group(cabin,6.25*d,2.927,.23);
  for(const [g,n,r] of [[rotor,32,2.49],[drive,16,1.245]] as const){
   band(g,bronze,r-.39,.29,0);band(g,trim,r-.31,.047,.28);
   band(g,lip,r-.68,.102,-.025);
   axis(g,lip,.763,.563,0);axis(g,brass,.615,.213,.286);axis(g,casework,.482,.283,.353);
   axis(g,trim,.227,.167,.493);
   for(let i=0;i<n;i++){
    const a=TAU*i/n;
    box(g,bronze,[r*cos(a),r*sin(a),0],[.416,.208,.437],.045,1).rotation.z=a;
    if(i%4===0){
     box(g,bronze,[r*.51*cos(a),r*.51*sin(a),0],[r*.83,.278,.334],.08,1).rotation.z=a;
     dome(g,brass,[(r-.391)*cos(a),(r-.391)*sin(a),.264],.089,10);
    }
   }
   weld(g);
  }
  return {rotor,drive,d};
 });
 weld(frame);noCast(frame);
 // Pitch circles share a tangent. Place the small wheel half a tooth
 // behind that contact point and keep the two-to-one gear ratio.
 const phase=3*Math.atan2(3.672,-.81)+PI-PI/16;
 return (b:number)=>{
  const step=(b-328)*.106+.28*smooth(329,330.28,b)-.51*smooth(334.5,335.72,b)+.29*smooth(336.92,338.12,b);
  wheels.forEach(({rotor,drive,d})=>{
   rotor.rotation.z=d*step;drive.rotation.z=d*(phase-2*step);
  });
  bulbs.forEach((m,i)=>m.color.set('#ffca88').multiplyScalar(.65+.37*cos(4*b-PI*.5*i)));
 };
}

// Vernier calipers slide along a pair of runners outside the sample tray.
export function carriage(root:T.Group){
 const base=group(root,0,0,-2.31),rig=group(base);
 const enamel=paint('#2438b3',.46,.21),dark=paint('#142170',.42,.24);
 const metal=paint('#798ce5',.31,.53),pin=paint('#ffb52c',.33,.5),lit=flat('#4ebce4');
 for(const y of [-1,1]){
  const rail=group(rig,0,3.86*y,0);
  box(rail,dark,[0,0,-.19],[35,.84,.52],.155);
  for(const k of [-1,1])box(rail,metal,[0,.31*k,.04],[35,.076,.132],.03);
  for(let i=-74;i<=74;i++)box(rail,lit,[.182*i,0,.085],[.038,i%5?.12:.33,.029],0);
 }
 const forks=[-1,1].map(d=>{
  const claw=group(base);
  for(const k of [-1,1]){
   box(claw,enamel,[0,3.76*k,.45],[1.25,1.14,.54],.142);
   box(claw,pin,[0,3.76*k,.684],[.394,.7,.141],.054);
   tube(claw,metal,[[0,k*3.76,.54],[0,k*2.756,.56],[-.373*d,k*2.187,.56],[-.719*d,k*1.906,.56]],.123,24,8);
   box(claw,dark,[0,3.76*k,.784],[.159,.37,.04],.032);
  }
  box(claw,dark,[-.69*d,0,.539],[.53,4.41,.53],.133);
  box(claw,metal,[-.81*d,0,.773],[.341,4.22,.18],.085);
  box(claw,lit,[-.998*d,0,.634],[.076,3.96,.274],.028);
  for(let i=-4;i<=4;i++)box(claw,enamel,[-.76*d,i*.347,.862],[.207,.144,.068],.029);
  weld(claw);return {d,claw};
 });
 weld(rig);noCast(base);
 return (b:number)=>{
  const lock=smooth(344.32,346.484,b)-smooth(347.56,349.38,b);
  lit.color.set('#4ebce4').multiplyScalar(1+1.4*lock);
  for(const {d,claw} of forks)claw.position.x=d*(10.04-3.531*lock);
 };
}

// Optical bench seen down the bore. Longitudinal ribs join the apertures.
// The last lenses physically open past the camera frame to expose the sky.
export function collimator(root:T.Group){
 const shaft=group(root),rack=group(shaft);
 const indigo=paint('#172571',.52,.21),baffle=paint('#293597',.41,.23);
 const cobalt=paint('#434bc2',.46,.31),edge=paint('#5e73f8',.28,.35);
 const tubeLight=flat('#4e91ff'),shine=flat('#73caff'),amber=flat('#ffb76c');
 const train=Array.from({length:6},(_,j)=>{
  const r=3.58+.078*j;
  const ring=group(shaft,0,0,-2.6-j*2.82);
  band(ring,indigo,r+.214,.461,0);
  band(ring,cobalt,r+.017,.277,.322);
  band(ring,edge,r+.143,.089,.585);
  band(ring,tubeLight,r-.282,.055,.115);
  for(let i=0;i<12;i++){
   const a=i*TAU/12+j*.198;
   band(ring,i%4?shine:amber,r-.081,.031,.615,.183,a);
   box(ring,baffle,[r*cos(a),r*sin(a),.633],[.629,.169,.21],.052,1).rotation.z=a;
  }
  return weld(ring);
 });
 for(let i=0;i<18;i++){
  const a=TAU*i/18;
  box(rack,indigo,[4.31*cos(a),4.31*sin(a),-10.46],[.394,1.63,19.76],.059,1).rotation.z=a;
  box(rack,cobalt,[3.923*cos(a),3.923*sin(a),-10.46],[.516,.227,19.32],.087,1).rotation.z=a;
  box(rack,edge,[3.711*cos(a),3.711*sin(a),-10.46],[.118,.076,19.31],0).rotation.z=a;
 }
 weld(rack);noCast(shaft);
 const field=mesh(root,new T.PlaneGeometry(86,55),new T.ShaderMaterial({
  uniforms:{release:{value:0},iris:{value:0}},
  vertexShader:'varying vec2 point;void main(){point=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`varying vec2 point; uniform float release,iris;
  void main(){
   float l=length(point);
   vec3 col=mix(vec3(.113,.32,1.),vec3(.006,.009,.086),smoothstep(.1,5.1,l));
   col=mix(col,vec3(.016,.05,.93),release);
   float glow=1.-smoothstep(2.,17.,l);
   col+=vec3(.037,.166,.23)*iris*glow;
   gl_FragColor=vec4(col,1.);
   #include <colorspace_fragment>
  }`
 }),0,0,-21.88);
 field.castShadow=field.receiveShadow=false;
 return (b:number)=>{
  const phase=b-350.63;
  const expand=smooth(358.22,359.98,b);
  shaft.scale.x=shaft.scale.y=1+4.25*expand**2.62;
  train.forEach((g,i)=>{
   g.rotation.z=.115*phase*(i%2?1:-1);
  });
  const uniforms=(field.material as T.ShaderMaterial).uniforms;
  uniforms.release.value=smooth(358.07,359.84,b);
  uniforms.iris.value=smooth(358.4,359.38,b)*(1-smooth(359.38,359.993,b));
 };
}
