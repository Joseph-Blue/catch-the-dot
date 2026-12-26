import * as T from 'three';
import type {SetFactory} from '../../types';
import {perform} from '../../acting';
import {ramp,arc,smooth,lerp,hash} from '../../time';
import {Studio,box,mesh,group,flat,paint,dome,ring,cylinder,tube,weld,texture,print,PI,TAU} from '../vinyl/studio';
const {sin,cos}=Math;
const first=85.89753,second=89.90373;
const navy='#101742',cream='#fff4d6';

function letter(s:Studio) {
 const g=group(s.world);
 const map=texture(1440,c=>{
  c.fillStyle=cream;c.fillRect(0,0,1000,1000);
  for(let i=-1;i<36;i++){
   c.fillStyle=i%2?'#f73527':'#1640eb';
   for(const y of [0,960]){
    c.beginPath();c.moveTo(i*32,y);c.lineTo(i*32+23,y);c.lineTo(i*32+35,y+40);c.lineTo(i*32+12,y+40);c.fill()
   }
   for(const x of [0,978]){
    c.beginPath();c.moveTo(x,i*58);c.lineTo(x,i*58+40);c.lineTo(x+22,i*58+61);c.lineTo(x+22,i*58+21);c.fill()
   }
  }
  c.strokeStyle='#bc986f';c.lineWidth=4;
  c.beginPath();c.moveTo(28,947);c.lineTo(500,338);c.lineTo(972,947);c.stroke();
  c.fillStyle='#fff9df';
  c.beginPath();c.moveTo(29,56);c.lineTo(972,56);c.lineTo(540,634);c.quadraticCurveTo(500,680,460,634);c.closePath();
  c.shadowBlur=11;c.shadowColor='#93672f';c.shadowOffsetY=10;c.fill();
  c.shadowBlur=0;c.shadowOffsetY=0;
  c.translate(500,633);c.scale(.556,1);
  c.fillStyle='#ec3729';c.beginPath();c.arc(0,0,101,0,TAU);c.fill();
  c.fillStyle='#ffe391';c.beginPath();
  for(let i=0;i<10;i++){
   const a=TAU*i/10-PI/2,r=i%2?36:81;
   c.lineTo(cos(a)*r,sin(a)*r)
  }
  c.closePath();c.fill();
 },800);
 box(g,s.ivory,[0,0,-.03],[2.72,1.52,.081],.029);
 const paper=print(map);
 paper.emissive.set(cream).multiplyScalar(.108);
 mesh(g,new T.PlaneGeometry(2.70,1.50),paper,0,0,.012);
 return g;
}
function mailbox(s:Studio,x:number,hit:number){
 const rig=group(s.world,x,0,0),base=group(rig);
 const tint=x>0?paint('#00bf9e',.2,.18):s.lacquer;
 const dark=paint(navy,.23,.3);
 const frame=group(base);
 box(frame,s.ultramarine,[0,-.7,-.13],[4.45,3.24,2.62],.32,5);
 box(frame,s.brass,[0,-.41,-.13],[4.43,3.08,2.56],.31,4);
 box(frame,tint,[0,-.28,-.13],[4.37,3.11,2.51],.32,4);
 box(frame,s.chrome,[0,.81,.01],[4.32,.85,2.48],.32,4);
 box(frame,tint,[0,.947,.01],[4.36,.88,2.54],.32,4);
 // Deep brass mouth with articulated flap and a visible sill.
 box(frame,s.gold,[0,.47,1.23],[3.90,.95,.25],.12);
 box(frame,dark,[0,.47,1.34],[3.63,.62,.24],.111);
 box(frame,s.ebony,[0,.47,1.45],[3.34,.456,.09],.051);
 for(let d of [-1,1]){
  cylinder(frame,s.chrome,[1.84*d,.48,1.35],.068,.07,16).rotation.x=PI/2;
  box(frame,s.ebony,[1.84*d,.48,1.392],[.071,.013,.01],0).rotation.z=.6*d;
  for(let i=0;i<3;i++)box(frame,s.gold,[d*(1.03+.072*i),-.355-.139*i,1.13],[.57-.091*i,.083,.11],.034);
  tube(frame,s.gold,[[d*1.97,-1.55,1.21],[d*1.97,-.12,1.21]],.037,6);
 }
 const mark=group(frame,0,-.478,1.148);
 cylinder(mark,s.gold,[0,0,0],.44,.18).rotation.x=PI/2;
 cylinder(mark,dark,[0,0,.088],.355,.14).rotation.x=PI/2;
 const lit=flat('#39ffce');
 const tick=group(mark,0,0,.183);
 box(tick,lit,[-.10,-.035,.02],[.26,.09,.064],.024).rotation.z=-.75;
 box(tick,lit,[.065,.027,.02],[.39,.09,.064],.024).rotation.z=.876

 for(let d of [-1,1]){
  const g=group(frame,d*1.70,1.32,.61);
  cylinder(g,dark,[0,0,0],.218,.14);
  cylinder(g,s.chrome,[0,.084,0],.202,.09);
  dome(g,lit,[0,.124,0],.181,24);

 }
 weld(base);
 const flap=group(rig,0,.768,1.516);
 box(flap,s.gold,[0,-.255,.091],[3.37,.54,.122],.05);
 box(flap,s.ivory,[0,-.246,.157],[3.12,.353,.043],.028);
 for(let j=-3;j<=3;j++)for(let d of [-1,1])box(flap,j%2?tint:s.ultramarine,[.4*j+.059*d,-.25,.183],[.177,.051,.02],.005).rotation.z=d*.61;
 const lamp=group(rig,0,1.28,-.46);
 cylinder(lamp,s.chrome,[0,.51,0],.089,1.066);
 const badge=group(lamp,0,1.28,0);
 for(const [r,z,m] of [[.757,0,s.ebony],[.715,.107,s.gold],[.633,.165,dark]] as const)cylinder(badge,m,[0,0,z],r,.16).rotation.x=PI/2;
 const check=group(badge,0,0,.3);
 box(check,lit,[-.196,-.074,0],[.5,.17,.092],.04).rotation.z=-.75;
 box(check,lit,[.131,.054,0],[.788,.167,.092],.04).rotation.z=.866;
 for(let i=0;i<20;i++)dome(badge,s.bright,[.688*cos(TAU*i/20),.688*sin(TAU*i/20),.19],.033,8);
 return (b:number)=>{
  const active=smooth(hit-.02,hit+.17,b);
  const right=x>0;
  const fire=right?88.04:84.14;
  const fake=right?smooth(87,87.36,b)*(1-smooth(87.48,87.8,b)):0;
  const press=arc((b-fire+.57)/.57)+.65*fake;
  const cue=right?0:arc((b-82.43)/1.09);
  const latch=right?0:arc((b-82.54)/.93)**2;
  rig.scale.set(.77,.77-.11*press,.77);
  rig.position.y=.08-.18*press;
  lamp.scale.setScalar(.001+active);
  lit.color.set('#33ffbf').multiplyScalar(.27+active*1.22+.76*press+.84*cue);
  flap.rotation.x=1.52*smooth(fire-.48,fire,b)*(1-smooth(fire+.21,fire+.66,b))+.92*fake+.67*latch;
 }
}

function catcher(s:Studio){
 const g=group(s.world);
 // Enamel saucer, complete with two spring-loaded retaining clips.
 const brass=paint('#efb436',.19,.62);
 cylinder(g,s.ultramarine,[0,0,0],1.03,.172);
 cylinder(g,s.ivory,[0,.093,0],1.01,.043);
 ring(g,brass,[0,.055,0],1.02,.053);
 ring(g,s.chrome,[0,-.098,0],.73,.048);
 const clamps=[-1,1].map(d=>{
  const joint=group(g,d*.97,.06,0);
  box(joint,s.canary,[0,.194,0],[.135,.46,.25],.057);
  cylinder(joint,s.chrome,[0,0,.123],.123,.095).rotation.x=PI/2;
  box(joint,s.ultramarine,[0,.405,0],[.208,.22,.342],.067);
  return joint;
 });
 return {g,close:(amount:number)=>clamps.forEach((j,i)=>j.rotation.z=(i?1:-1)*(.81-.94*amount))}
}

function stage(s:Studio){
 const g=group(s.world),teal=paint('#7adad8'),navyBlue=paint('#152d6f');
 box(g,s.canary,[0,-1.87,0],[19,1.21,4.46],.21);
 box(g,s.ultramarine,[0,-2.125,0],[19,1.26,4.65],.19);
 box(g,s.gold,[0,-1.555,0],[19,.096,4.74],.025);
 for(let j=-12;j<=12;j++){
  const x=j*.642;
  cylinder(g,j%5?s.steel:s.canary,[x,-1.32,1.94],.291,1.28,28).rotation.x=PI/2;
  cylinder(g,navyBlue,[x,-1.32,2.566],.215,.047,24).rotation.x=PI/2;
  cylinder(g,s.chrome,[x,-1.32,2.605],.115,.047,8).rotation.x=PI/2;
 }
 for(const d of [-1,1]){
  for(let i=0;i<3;i++){
   const x=d*(5.48+.44*i);
   tube(g,[s.ultramarine,s.gold,s.ivory][i],[[d*4,-.55,.32],[x,-.55,.32],[x,2.2+.54*i,.32],[x,2.83+.54*i,-1.7],[d*3,2.83+.54*i,-2.2],[0,2.83+.54*i,-2.2]],.167);
   for(let j=0;j<2;j++)cylinder(g,s.chrome,[x,.2+j*1.15,.32],.205,.13,28)
  }
 }
 for(let i=-6;i<=6;i++)for(let j=0;j<6;j++){
  const x=i*2.2,y=-1.1+j*1.33,z=-4;
  box(g,navyBlue,[x,y,z],[2.24,1.36,1.2],.076);
  box(g,(j+i)%2?teal:s.ivory,[x,y,z+.6],[2.11,1.235,.14],.07);
  box(g,s.gold,[x,y,z+.805],[1.13,.58,.2],.079);
  box(g,s.ivory,[x,y,z+.917],[.901,.334,.052],.02);
  box(g,navyBlue,[x,y,z+.964],[.666,.038,.06],.012)
 }
 weld(g)
}
function burst(s:Studio){
 const shell=group(s.world);
 const shards=Array.from({length:18},(_,i)=>{
  const a=TAU*i/18;
  const p=box(shell,i%3===0?s.gold:s.canary,[0,0,0],[.41,.45,.25],.054);
  return (d:number)=>{
   p.position.set(cos(a)*(1+hash(i))*4*d,sin(a)*(1+hash(i))*3*d-1.1*d*d,2.6*d*hash(i));
   p.rotation.set(i+d*7*a,-d*3+i,4*d);p.scale.setScalar(smooth(.04,.165,d)*(1-smooth(.48,1,d)))
  }
 });
 const face=box(shell,flat('#ffdc35'),[0,0,0],[8,5,.48],.12);
 return (b:number)=>{
  const u=smooth(80.4,80.96,b),d=ramp(80.42,81.84,b);
  shell.visible=d<1;
  shell.position.set(-2.28,1.62-.62*u,8.0*(1-u)+3.41*u);
  face.visible=u<.72;face.scale.setScalar((1-u)**3);face.rotation.z=u*.43;
  shards.forEach(f=>f(d))
 }
}
export const createSorter:SetFactory=renderer=>{
 const s=new Studio(renderer),items=[letter(s),letter(s)],ball=dome(s.world,s.dotPaint,[0,0,0],.78,64);
 const left=mailbox(s,-4.53,first),right=mailbox(s,4.53,second);
 const tray=catcher(s),explode=burst(s);
 stage(s);s.world.background=new T.Color('#86cbc7');s.key.position.set(-4,8,6);
 s.world.fog=new T.Fog('#82becb',11.3,17.5);
 // Match the adjoining painted surfaces when they fill the lens.
 const wash=new T.Mesh(new T.PlaneGeometry(2,2),new T.MeshBasicMaterial({transparent:true,depthTest:false,depthWrite:false}));
 wash.renderOrder=1;
 s.pass.add(wash);
 const glitter=Array.from({length:50},(_,i)=>mesh(s.world,new T.OctahedronGeometry(.11),[s.canary,s.gold,s.ultramarine,s.lacquer,s.ivory][i%5]));
 return {draw(f){
  const b=f.beat;
  explode(b);left(b);right(b);
  s.aim([0,1.66,12.44],[0,.345,1.84],35.7,0,1.09,0,[0,0,2.2]);

  // The first throw is easy. Then the right-hand chute snatches the
  // letter back, draws the catcher right, and lobs all the way across.
  const arrived=smooth(80.58,82.12,b);
  const bite=smooth(87.08,88.38,b);
  const dive=smooth(89.036,second,b);
  // Follow the glance to the left with a short sidestep. The tray
  // arrives at the same catch mark, a beat after the flap springs back.
  const align=smooth(84.28,85.63,b);
  const x=lerp(-2.21,.06,arrived)-.85*align-.49*(smooth(82.32,83.66,b)-align)
    +2.38*bite-2.84*dive-.13*arc((b-second)/.46);
  const hit=arc((b-first)/.35)+arc((b-second)/.37);
  const prep=arc((b-83.54)/.56)+.68*arc((b-87.1)/.62);
  const launch=arc((b-80.57)/1.55);
  const rock=arc((b-82.45)/1.13);
  let y=-.168+.084*rock+.97*(1-arrived)+.69*launch-.154*prep
    +.142*arc((b-84.26)/1.57)+.205*arc((b-87.55)/.93)
    +.283*arc(dive)-.149*hit+.27*arc((b-first-.3)/.77)
    +.38*arc((b-second-.33)/.6)-.087*arc((b-82.12)/.38);
  const holdA=smooth(first-.068,first+.08,b)*(1-smooth(first+.51,first+.74,b));
  const holdB=smooth(second-.06,second+.08,b)*(1-smooth(second+.31,second+.51,b));
  const z=2.27;
  const tilt=.13*arc(bite)-.175*arc(dive)-.11*arc(arrived)-.115*rock;
  const support=smooth(82.09,82.25,b)*(1-smooth(83.98,84.29,b));
  let lift=.831-.069*hit;
  ball.scale.setScalar(1);
  if(support>0){
    const hop=ramp(82.42,83.57,b),pose=perform(f.t,b).stretch;
    const compression=.11*arc((b-83.57)/.5);
    const stretched=pose+support*(.062*arc(hop*2.4)-compression);
    const ratio=stretched/pose;
    ball.scale.set(1/Math.sqrt(ratio),ratio,1/Math.sqrt(ratio));
    // Keep the lower pole on the roller and the upper one on the tray.
    // The distance to an inclined tangent is the ellipsoid support radius.
    const r=.78*stretched;
    y=lerp(y,-1.029+r+.46*4*hop*(1-hop),support);
    const top=Math.hypot(r*cos(tilt),.78*sin(tilt)/Math.sqrt(stretched));
    lift=lerp(lift,(top+.087)/cos(tilt),support);
  }
  ball.position.set(x,y,z);
  const trayY=y+lift;
  tray.g.position.set(x,trayY,z);
  tray.g.rotation.z=tilt;
  tray.close(holdA+holdB);
  const send=smooth(second+.275,90.75,b);
  for(const [i,letter] of items.entries()){
    const fire=i?88.04:84.14,contact=i?second:first;
    const u=ramp(fire,contact,b),home=i?4.53:-4.53,dest=i?-1.25:-.79;
    const peek=i?smooth(87.08,87.34,b)*(1-smooth(87.43,87.82,b)):0;
    const emerge=smooth(fire-.115,fire+.24,b);
    const release=i?send:ramp(first+.605,first+1.52,b);
    const size=.623*(emerge+.72*peek);
    letter.visible=(size>.001)&&(i===1||release<1);
    if(!letter.visible)continue;
    const caught=b>=contact;
    const xx=caught?x:lerp(home,dest,u+(i?.244:0)*sin(PI*u))-.84*peek;
    const yy=caught?trayY+.112+.761*size:
      lerp(.49,.663+.112+.761*.623,u)+(i?1.73:1.42)*4*u*(1-u)+.68*peek;
    letter.position.set(i?lerp(xx,0,send):xx-1.79*release,
      i?lerp(yy,1.57,send):yy+4.48*release, i?lerp(1.36+.91*emerge,11.99,send):1.36+.91*emerge);
    letter.rotation.set(-.62*(1-emerge)+.118*send,0,(i?-1:1)*.38*sin(TAU*u)+.24*peek-(i?0:.68*release));
    letter.scale.setScalar(size);
  }
  for(const [i,p] of glitter.entries()){
   const t=ramp((b<88?first:second),b<88?first+1.16:second+.79,b);
   p.visible=t>0&&t<1;
   const d=i%2?1:-1,a=hash(i)*1.89-.57;
   p.position.set((b<88?-.79:-1.25)+d*(.96+cos(a)*(1.2+hash(i+23)*1.7)*t),.814+sin(a)*2.31*t+2.25*t*(1-t),2.59+.48*hash(2*i)*t);
   p.scale.setScalar(arc(t)*(.3+.93*hash(4*i)));
   p.rotation.set(a+4*t,t*5+i,a+t);
  }
  wash.material.color.set(b<81?'#ffdc35':'#ebdcc2');
  // Let the moving seal dissolve all the way to the parcel's blank sheet.
  wash.material.opacity=1-smooth(80.445,80.58,b)+smooth(90.565,90.78,b);
  wash.visible=wash.material.opacity>0;
  s.draw(renderer,f);
 },dispose(){wash.material.dispose();wash.geometry.dispose();s.dispose()}}
}
