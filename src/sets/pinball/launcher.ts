import * as T from 'three';
import {Studio,XYZ,PI,TAU,group,weld,box,cylinder,tube,ring,mesh,paint,flat,cos,sin,mix,range} from '../vinyl/studio';
import {Finishes,R,step,halo} from './shared';

const centre=3.77, axis=.277, bearing=6.608;
const rest=4.23, stroke=1.08, release=281.02, driveTime=.204, coast=282.509-release-driveTime;
const launchSpeed=PI*stroke/(2*driveTime), brake=(launchSpeed*coast-(rest+4.78))/(coast*coast);

// The shoe accelerates the ball through a quarter cycle. At the neutral
// position both have the same velocity. Only the plunger is then arrested
// by its rubber stop. The ball coasts to the entrance of the banked turn.
export function plunger(b:number){
 const pull=step(b,280,280.905);
 const age=b-release,theta=range(age,0,driveTime)*PI/2;
 const charge=pull*cos(theta),free=Math.max(0,age-driveTime);
 const recoil=-launchSpeed/21*Math.exp(-10.4*free)*sin(21*free)*(1-step(free,.59,.83));
 const draw=rest+R+.0355+stroke*charge+recoil;
 const squash=step(b,280.79,281)*(1-step(age,.06,driveTime));
 const throwOut=step(free,0,.127)*(1-step(free,.185,.55));
 const lengthScale=1-.119*squash+.136*throwOut;
 const t=Math.min(coast,free);
 const zBall=rest+stroke*charge+R*.119*squash-t*(launchSpeed-brake*t);
 const lift=R/Math.sqrt(lengthScale)+.02+.008*(1-step(b,281.31,281.5))+.032*sin(PI*t/coast);
 return {zBall,lift,draw,charge,lengthScale};
}

// The drawbar slides through the tailstock. Re-pitch the helix rather than
// scaling its wire cross section as the hand pulls the knob back.
function mainspring(parent:T.Group,mat:T.Material){
 const turns=7.125,n=228,sides=12,r=.164,gauge=.033;
 const g=new T.BufferGeometry(),index:number[]=[];
 const pos=new T.BufferAttribute(new Float32Array((n+1)*sides*3),3);
 const norm=new T.BufferAttribute(new Float32Array(pos.array.length),3);
 pos.setUsage(T.DynamicDrawUsage);norm.setUsage(T.DynamicDrawUsage);
 g.setAttribute('position',pos);g.setAttribute('normal',norm);
 for(let i=0;i<n;i++)for(let j=0;j<sides;j++){
  const a=i*sides+j,b=i*sides+(j+1)%sides;
  index.push(a,b,a+sides,b,b+sides,a+sides);
 }
 g.setIndex(index);
 const spring=mesh(parent,g,mat,centre,axis,0);spring.frustumCulled=false;
 let last=0;
 return (start:number)=>{
  if(start===last)return;
  last=start;spring.position.z=start+gauge-.003;
  // A close-wound terminal turn seats against each collar. The intervening
  // windings change pitch without thinning the wire, even at full charge.
  const length=bearing-.0135-gauge+.003-spring.position.z;
  const seat=2.17*gauge,lead=(length-seat)/(turns-1);
  for(let i=0;i<=n;i++){
   const turn=i/n*turns,end=Math.min(turn,turns-turn),a=Math.min(end,1);
   const ds=end*lead+(seat-lead)*a*(1-a*.5);
   const at=turn<turns*.5?ds:length-ds;
   const pitch=mix(seat,lead,a)/(TAU*r),k=1/Math.sqrt(1+pitch*pitch);
   const angle=turn*TAU,ca=cos(angle),sa=sin(angle);
   for(let j=0;j<sides;j++){
    const side=j*TAU/sides,c=cos(side),s=sin(side);
    const x=ca*c-sa*pitch*s*k,y=sa*c+ca*pitch*s*k,z=-s*k;
    pos.setXYZ(i*sides+j,r*ca+gauge*x,r*sa+gauge*y,at+gauge*z);
    norm.setXYZ(i*sides+j,x,y,z);
   }
  }
  pos.needsUpdate=norm.needsUpdate=true;
 };
}

function piston(s:Studio,base:T.Group,m:Finishes,navy:T.Material,copper:T.Material){
 const moving=group(base,centre,axis,0),fixed=group(base,centre,axis,0);
 function shaft(parent:T.Group,mat:T.Material,z:number,r:number,length:number,sides=40){
  const axle=cylinder(parent,mat,[0,0,z],r,length,sides);axle.rotation.x=PI/2;
 }
 function rim(parent:T.Group,mat:T.Material,z:number,r:number,w:number){
  ring(parent,mat,[0,0,z],r,w,48,10).rotation.x=PI/2;
 }
 // Rubber tip against the ball. Its front face is 0.0345 ahead of the origin.
 shaft(moving,s.ebony,.013,.155,.095);
 rim(moving,s.lacquer,.022,.156,.019);
 shaft(moving,copper,.071,.182,.056);
 shaft(moving,navy,.129,.179,.092);
 shaft(moving,s.chrome,.184,.194,.034);
 rim(moving,s.gold,.199,.183,.014);
 for(let i=0;i<20;i++){
  const a=TAU*i/20;
  box(moving,i%5?m.gold:m.cyan,[.177*cos(a),.177*sin(a),.126],[.014,.027,.056],.004,1).rotation.z=a;
 }
 shaft(moving,s.steel,1.42,.072,2.49);
 shaft(moving,s.gold,.26,.106,.115);
 shaft(moving,copper,.336,.086,.047);
 // Sliding garnet handle with a fluted brass ferrule at its neck.
 shaft(moving,navy,2.765,.112,.703);
 shaft(moving,s.gold,2.995,.167,.213);
 for(let i=0;i<3;i++)rim(moving,copper,2.932+.062*i,.173,.012);
 shaft(moving,copper,3.153,.306,.147,12);
 rim(moving,s.chrome,3.202,.282,.026);
 shaft(moving,s.lacquer,3.305,.334,.185);
 for(let i=0;i<24;i++){
  const a=TAU*i/24;
  box(moving,i%6===0?s.gold:navy,[.33*cos(a),.33*sin(a),3.305],[.018,.024,.131],.005,1).rotation.z=a;
 }
 rim(moving,s.gold,3.389,.295,.033);
 shaft(moving,navy,3.408,.261,.046);
 rim(moving,m.gold,3.432,.2,.009);
 shaft(moving,s.brass,3.445,.115,.023,8);
 // Bronze tailstock, dark enamel band, illuminated grooves.
 shaft(fixed,navy,6.89,.268,.54,12);
 shaft(fixed,s.brass,bearing+.022,.254,.071);
 for(const [z,metal] of [[6.673,s.gold],[6.72,s.chrome],[6.989,s.gold],[7.088,copper]] as const)
  rim(fixed,metal,z,.263,.022);
 for(let j=0;j<12;j++){
  const a=TAU*(j+.5)/12;
  box(fixed,j%3?m.gold:m.cyan,[.259*cos(a),.259*sin(a),6.85],[.017,.06,.174],.007,1).rotation.z=a;
 }
 shaft(fixed,s.steel,7.183,.282,.067);shaft(fixed,copper,7.236,.209,.062,10);
 shaft(fixed,s.ebony,7.265,.146,.055);
 weld(fixed);weld(moving);
 const pitch=mainspring(base,s.gold);
 return (draw:number)=>{
  moving.position.z=draw;pitch(draw+.201);
 };
}

export function makeLauncher(s:Studio,base:T.Group,m:Finishes,glow:T.Texture){
 const deck=group(base);
 const navy=paint('#081d45',.24,.37),copper=paint('#dc7835',.25,.74);
 const drive=piston(s,base,m,navy,copper);
 const lane=group(deck,centre,0,0);
 const curves:T.CatmullRomCurve3[]=[];
 const lanterns=12;
 const turnLights=new T.InstancedMesh(new T.SphereGeometry(.043,14,8),flat('#ffffff'),lanterns*2);
 base.add(turnLights);
 box(lane,navy,[0,.005,1.04],[.831,.016,11.43],.008,1);
 for(const d of [-1,1]){
  box(lane,copper,[.31*d,.015,1.04],[.026,.009,11.39],.003,1);
  const x=.402*d;
  // A cutout in the inboard rail clears the spring-loaded starboard bumper.
  const segments=d===1?[[-4.64,6.72]]:[[-4.64,.172],[1.55,6.72]];
  for(const [a,b] of segments){
   const z=(a+b)/2;
   box(lane,navy,[x,.083,z],[.092,.157,b-a],.025,1);
   box(lane,s.brass,[x,.098,z],[.099,.029,b-a],.007,1);
   cylinder(lane,s.chrome,[x,.182,z],.044,b-a,16).rotation.x=PI/2;
   for(const p of [a+.068,b-.068]){
    cylinder(lane,s.gold,[x,.181,p],.058,.118,16).rotation.x=PI/2;
   }
  }
  const profile=(y:number):XYZ[]=>[[x,y,-4.57],[x,y,-4.77],[.402*d-.066,y,-5.09],
    [-.43+.361*d,y,-5.83-.283*d],[-1.19+.122*d,y,-6.26-.416*d],[-1.54+.074*d,y,-6.327-.436*d]];
  tube(lane,copper,profile(.067),.061,44,10);
  tube(lane,s.chrome,profile(.18),.044,44,12);
  const guide=new T.CatmullRomCurve3(profile(.18).map(p=>new T.Vector3(...p)));
  curves.push(guide);
  for(let j=0;j<lanterns;j++){
   const t=(j+.38)/(lanterns-.57),centreline=guide.getPointAt(t);
   const x=centreline.x,z=centreline.z;
   const size=j===lanterns-1?.084:j%4===0?.067:.053;
   cylinder(lane,copper,[x,.123,z],size,.208,14);
   cylinder(lane,s.gold,[x,.23,z],size,.027,16);
   turnLights.setMatrixAt(2*j+(d===1?1:0),new T.Matrix4().makeTranslation(centre+x,.239,z));
  }
  // Recessed brass graduation marks on either side of the launch lane.
  for(let j=0;j<78;j++){
   const z=6.552-.143*j,w=j%5===0?.096:.042;
   box(lane,j%5?copper:s.ivory,[d*(.293-w/2),.016,z],[w,.009,j%5?.012:.023],0);
  }
  for(let j=0;j<15;j++){
   const z=6.415-.737*j;
   if(d<0&&z>-.034&&z<1.738)continue;
   cylinder(lane,copper,[x,.181,z],.058,.095,12).rotation.x=PI/2;
   cylinder(lane,s.gold,[x,.236,z],.033,.015,6);
   box(lane,s.ebony,[x,.245,z],[.046,.005,.009],0).rotation.y=.34;
  }
 }
 // Dark curved enamel channel beneath the runner lights.
 const ribbon=new T.Shape();
 for(let j=0;j<2;j++)for(let k=0;k<=30;k++){
  const p=curves[j].getPointAt(j?1-k/30:k/30);
  if(!j&&!k)ribbon.moveTo(p.x,-p.z);else ribbon.lineTo(p.x,-p.z);
 }
 ribbon.closePath();
 const enamel=mesh(lane,new T.ShapeGeometry(ribbon).rotateX(-PI/2),navy,0,.012,0);
 enamel.castShadow=false;
 for(let j=0;j<7;j++){
  const t=(j+.66)/7.3;
  const p=curves[0].getPointAt(t).lerp(curves[1].getPointAt(t),.5);
  const tangent=curves[0].getTangentAt(t).lerp(curves[1].getTangentAt(t),.5);
  const stamp=group(lane,p.x,.016,p.z);
  stamp.rotation.y=Math.atan2(-tangent.x,-tangent.z);
  for(let d of [-1,1])box(stamp,s.gold,[d*.073,0,0],[.192,.007,.048],0).rotation.y=-.595*d;
 }
 // Outboard scale on the brass carriage. Each light has its own lens.
 const power=group(lane,.548,0,5.387);
 box(power,copper,[0,.103,0],[.178,.19,2.671],.039,2);
 box(power,navy,[0,.189,0],[.151,.06,2.592],.019,1);
 for(const z of [-1.203,1.203]){
  cylinder(power,s.gold,[0,.219,z],.059,.039,8);
  box(power,s.ebony,[0,.239,z],[.071,.004,.013],0).rotation.y=z;
 }
 const count=16;
 const lamps=new T.InstancedMesh(new T.BoxGeometry(.094,.014,.095),flat('#ffffff'),count);
 for(let j=0;j<count;j++)lamps.setMatrixAt(j,new T.Matrix4().makeTranslation(centre+.548,.222,6.46-.143*j));
 base.add(lamps);
 const carriage=group(base,centre+.549,.265,0);
 box(carriage,s.gold,[0,0,0],[.205,.061,.084],.011);
 box(carriage,m.lamp,[0,.031,0],[.154,.007,.024],0);
 // Physical light inlays along the two runners. Their amber sweep is tied to
 // the spring. Its discharge changes to cyan and follows the shot up the lane.
 const ticks=24,strips=new T.InstancedMesh(new T.BoxGeometry(.051,.012,.315),flat('#ffffff'),2*ticks);
 const arrows=new T.InstancedMesh(new T.BoxGeometry(.212,.009,.069),flat('#ffffff'),2*ticks);
 const zAt=(j:number)=>4.573-.38*j;
 const matrix=new T.Matrix4();
 for(let j=0;j<ticks;j++)for(let k=0;k<2;k++){
  const z=zAt(j),d=k*2-1;
  strips.setMatrixAt(2*j+k,matrix.makeTranslation(.33*d+centre,.029,z));
  arrows.setMatrixAt(2*j+k,matrix.makeRotationY(-.595*d).setPosition(centre+.081*d,.021,z));
  box(lane,s.ebony,[.082*d,.016,z],[.242,.005,.099],0).rotation.y=-.595*d;
 }
 base.add(strips,arrows);
 const wake=halo(base,glow,centre,.12,4.57,'#35dffd',1.11,0);
 const spark=halo(base,glow,centre+.549,.285,5.1,'#ffd46b',.724,0);
 weld(deck);
 const hot=new T.Color('#fff5ab'),gold=new T.Color('#f7ac2e'),aqua=new T.Color('#51faff');
 const sleep=new T.Color('#253c66'),shade=new T.Color('#41335a'),ember=new T.Color('#ff5329'),led=new T.Color();
 return (b:number)=>{
  const {zBall,draw,charge}=plunger(b);
  drive(draw);
  carriage.position.z=6.46-2.145*charge;
  spark.position.z=carriage.position.z;spark.material.opacity=.112+.67*charge;
  const warm=step(b,280,280.37)*(1-step(b,281.02,282.64));
  for(let j=0;j<count;j++){
   const t=j/(count-1);
   led.copy(t>.81?ember:t>.52?gold:aqua).multiplyScalar(.055+.945*step(charge,t-.061,t+.003));
   lamps.setColorAt(j,led);
  }
  const launch=step(b,281.02,281.06)*(1-step(b,282.51,282.97));
  wake.position.z=zBall+.36;wake.material.opacity=.49*launch;
  for(let j=0;j<ticks;j++){
   const z=zAt(j),h=z-zBall;
   const flash=launch*Math.exp(-h*h*2.01);
   const ice=launch*step(h,-1.63,.07)*(1-step(h,.06,3.62));
   const fill=charge*step(charge,j/ticks-.09,j/ticks+.11);
   const pulse=.5+.5*sin(b*4.42-.541*j);
   led.copy(shade).lerp(gold,.122+.24*warm+.54*fill).lerp(aqua,ice).lerp(hot,flash);
   strips.setColorAt(j*2,led);strips.setColorAt(j*2+1,led);
   led.copy(sleep).lerp(gold,.24*pulse+.14*warm+.56*fill).lerp(aqua,ice).lerp(hot,flash);
   arrows.setColorAt(j*2,led);arrows.setColorAt(j*2+1,led);
  }
  const sweep=range(b,282.42,283.48);
  const sweepFade=step(b,282.25,282.54)*(1-step(b,283.52,284.02));
  for(let j=0;j<lanterns;j++){
   const delta=j/(lanterns-1)-sweep;
   const energy=sweepFade*Math.exp(-delta*delta*15);
   const tip=sweepFade*Math.exp(-delta*delta*98);
   led.copy(gold).multiplyScalar(.46+.14*cos(b*2-j*.75)).lerp(aqua,energy).lerp(hot,tip);
   turnLights.setColorAt(j*2,led);turnLights.setColorAt(j*2+1,led);
  }
  for(const obj of [lamps,strips,arrows,turnLights])obj.instanceColor!.needsUpdate=true;
 };
}
