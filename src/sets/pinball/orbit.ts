import * as T from 'three';
import type {FrameState} from '../../types';
import {Studio,XYZ,sin,cos,TAU,PI,max,range,mix,lerp3,seed,group,mesh,box,turn,cylinder,ring,flat,paint,annulus,texture,print,dome,weld,mint,yellow} from '../vinyl/studio';
import {R,HIT,cyan,magenta,Finishes,impact,hit,step,path,Node,spotlight,polar} from './shared';
import {beatAt} from '../../time';
import {nightSky} from './orbitSky';
import {clock} from './orbitClock';
import {turret} from './orbitTurret';

const angles=[-2.49,-.48,2.811,.66];
const events=HIT[2];
const marks:Node[]=[[312,[0,.896,4.46],.81],...angles.map((a,i)=>[events[i],polar(a,i===3?2.666:2.672,R+.049),[.44,.66,1.02,.43][i]] as Node),[319.7,[0,.38,0],0]];
function ride(b:number){
 const span=range(b,320,328);
 return .64+span*(24+13*span)
}
export function orbitPosition(b:number):XYZ{
 if(b<319.7)return path(marks,b);
 const u=step(b,319.7,320.84),y=ride(b);
 const radius=1.067*step(b,320,321.48)*(1-step(b,325.6,327.73));
 const a=(b-320)*1.26;
 return polar(a,radius,.38+(y-.38)*u);
}
// Metallic ink on sapphire enamel. The four calibrated return tracks are
// in the ring outside the exposed movement, never printed across its glass.
function starAtlas(){
 return texture(1792,c=>{
  const g=c.createRadialGradient(500,500,215,500,500,500);
  for(const [r,v] of [[0,'#0c2351'],[.35,'#184984'],[.73,'#0d2455'],[1,'#09152b']] as const)g.addColorStop(r,v);
  c.fillStyle=g;c.fillRect(0,0,1000,1000);
  c.save();c.translate(500,500);
  for(let j=0;j<6;j++){
    c.rotate(TAU/6);c.strokeStyle='#83dde682';
    c.lineWidth=1.31;c.beginPath();c.ellipse(0,-289,179,116,-.19,0,TAU);c.stroke()
  }
  for(let j=0;j<1000;j++){
    const r=229+seed(j+1)*226,a=seed(2234+9*j)*TAU;
    c.fillStyle=j%7?'#ffefcf94':'#a9e6ffce';c.beginPath();c.arc(cos(a)*r,sin(a)*r,.28+1.05*seed(341+j),0,TAU);c.fill()
  }
  for(let j=0;j<12;j++){
   c.rotate(TAU/12);
   c.save();c.translate(0,-355);
   for(let j=0;j<2;j++){
     c.rotate(PI/4);c.fillStyle=j?'#ffc96d':'#ab8039';c.beginPath();
     for(let k=0;k<8;k++){
      const r=k%2?5.5:k%4?21:15;
      c.lineTo(cos(k*PI/4)*r,sin(k*PI/4)*r)
     }c.closePath();c.fill()
   }
   c.fillStyle='#fff2d1';c.beginPath();c.arc(0,0,4,0,TAU);c.fill();
   c.restore()
  }
  for(let j=0;j<120;j++){
   c.rotate(TAU/120);c.fillStyle=j%5?'#c6deef':'#ffdf91';
   c.fillRect(j%5?-1:-1.85,-252,j%5?2:3.7,j%5?8:17);
   c.fillRect(-1.4,-437,2.8,j%5?6:11);
  }
  c.restore();
  for(const [r,w,col] of [[231,3,'#ffda72'],[259,2,'#94c9ef'],[293,1.24,'#b7e5ff'],[422,3,'#e1ac5f'],[441,2,'#eddfa4']] as const)annulus(c,col,r,w);
 })
}
const colors=[magenta,cyan,yellow,mint];
export function makeOrbit(s:Studio,m:Finishes,glow:T.Texture){
 const base=group(s.world),machine=group(base),lay=group(machine);
 const sky=nightSky(s,base);
 const cycle=group(machine),rotor=group(machine);
 const navy=paint('#0d264e',.219,.46),gold=paint('#ecc277',.236,.668);
 const turquoise=paint('#07858c',.224,.396);
 turn(lay,navy,0,0,[[0,-1.58],[4.85,-1.58],[5.02,-1.42],[5.13,-1.07],[5.16,-.23],[5.11,-.108],[4.79,-.058],[2.211,-.058],[2.211,-.965],[0,-.965]],156);
 navy.side=T.DoubleSide;
 const panel=new T.RingGeometry(2.173,4.97,160).rotateX(-PI/2);
 const plate=print(starAtlas(),'#ffffff',.262);
 plate.metalness=.084;
 mesh(lay,panel,plate);
 for(const [r,h,w,z] of [[5.14,-.36,.128,s.chrome],[5.08,-.71,.16,s.brass],[5.197,-1.033,.101,m.cyan],[5.068,-1.33,.17,s.gold],
   [4.72,.074,.087,s.chrome],[4.747,.312,.076,gold],[4.662,.48,.052,m.cyan],[4.23,.012,.018,s.brass],
   [4.42,.014,.034,gold],[4.5,.017,.029,s.chrome]] as [number,number,number,T.Material][])ring(lay,z,[0,h,0],r,w,144,8);
 const windows=Array.from({length:4},(_,i)=>flat(colors[i]));
 for(let j=0;j<80;j++){
  const angle=j/80*TAU;
  const node=group(cycle,...polar(angle,4.96,.055));node.rotation.y=-angle;
  box(node,j%5===0?gold:navy,[0,0,0],[.37,.168,.356],.022,1);
  box(node,j%5===0?m.lamp:windows[Math.floor(j/20)],[0,.099,0],[.162,.076,.239],.019,1);
  if(j%5===0){
   const location=group(lay,...polar(angle,4.744,0));cylinder(location,s.brass,[0,.282,0],.088,.536,12);
   dome(location,gold,[0,.548,0],.082,12);
  }
 }
 weld(cycle);
 for(let j=0;j<8;j++){
  const a=j*PI/4;
  const fin=group(rotor,...polar(a,5.48,-.54));fin.rotation.y=-a;
  box(fin,navy,[0,0,0],[1.09,.72,1.04],.141);
  box(fin,s.brass,[.29,.069,0],[.71,.71,.851],.115);
  box(fin,turquoise,[.336,.367,0],[.689,.166,.711],.058);
  for(let k=0;k<3;k++)box(fin,k===1?gold:s.chrome,[.31,.435,.206*k-.205],[.513,.126,.091],.034,1);
  cylinder(fin,s.gold,[.4,-.519,0],.369,.433,18);
  cylinder(fin,m.violet,[.4,-.79,0],.26,.25,16);
 }
 weld(rotor);
 const relay=angles.map((a,i)=>{
  const bright=Array.from({length:5},()=>flat(colors[i]));
  const cap=turret(s,machine,glow,i,a,colors[i]);
  const guide=group(lay);guide.rotation.y=-a;
  for(const sign of [-1,1]){
   const wire=group(guide,2.729,.008,sign*.238);
   wire.rotation.y=-sign*.156;
   box(wire,gold,[0,0,0],[.97,.027,.038],.01);
   for(let j=0;j<5;j++){
    const tile=box(guide,bright[j],[3.068-.166*j,.019,sign*.103],[.083,.018,.231-.015*j],0);
    tile.rotation.y=sign*.48;
   }
  }
  const tone=new T.Color(colors[i]),dark=new T.Color('#2a5c78'),light=new T.Color('#fffacd');
  return (b:number)=>{
   const d=b-events[i];
   cap(b);
   windows[i].color.copy(tone).multiplyScalar(.22+.57*step(d,0,.25)).lerp(light,hit(d,0));
   bright.forEach((led,j)=>led.color.copy(dark).lerp(tone,step(d,-.31-j*.05,-.18-j*.05)).lerp(light,hit(d,j*.064,8)));
  }
 });
 weld(lay);
 const move=clock(s,m,machine,colors);
 function draw(f:FrameState,pos:XYZ){
  const b=f.beat,t=beatAt(f.t),h=impact(b,events);
  spotlight(s,0,max(0,pos[1]-1.3),0,6.7);
  sky(t);
  const advances=events.reduce((v,e)=>v+step(t,e,e+.74),0);
  cycle.rotation.y=t*.052+.086*advances;
  rotor.rotation.y=-t*.096;
  relay.forEach(op=>op(t));move(t);
  const open=step(b,312,313.85),settle=step(b,312.5,318.7),zoom=step(b,318.31,319.97);
  const target=lerp3([pos[0],pos[1]+.091,pos[2]],[0,.38,.68*(1-zoom)],open);
  const eye:XYZ=[target[0],target[1]+mix(mix(1.23,9.37,open),3.22,zoom),target[2]+mix(mix(2.27,5.29,open),.02,settle)];
  const fov=55-6*open-3*zoom;
  const blur=.71+.39*(1-open)+.45*zoom;
  const rush=.14*(1-open)+h*.132+.12*zoom;
  s.aim(eye,target,fov,0,blur,rush,pos);
 }
 return {base,draw}
}
