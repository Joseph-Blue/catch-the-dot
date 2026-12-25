import * as T from 'three';
import {group,mesh,box,cylinder,dome,ring,tube,flat,paint,texture,paper,seed,weld,PI,TAU,sin,cos} from '../vinyl/studio';
import type {XYZ} from '../vinyl/studio';
import {halo,step} from './shared';

// The floor is lit by two rows of cabinets. Bake the broad, broken
// reflections into its lacquer, so they stay in place as the camera rises.
function terrazzo(){
 return texture(1536,c=>{
  paper(c,'#170e38');
  c.save();c.translate(500,500);c.scale(20,20);
  for(let j=-9;j<9;j++)for(let i=-9;i<9;i++){
   c.fillStyle=(i+j)%2?'#281853':'#211946';c.fillRect(3*i,3*j,2.986,2.986);
  }
  c.globalCompositeOperation='lighter';
  const reflection=(x:number,z:number,w:number,h:number,rgb:string,light:number)=>{
   c.save();c.translate(x,z);c.scale(w,h);
   const grad=c.createRadialGradient(0,0,0,0,0,1);
   grad.addColorStop(0,'rgba('+rgb+','+light+')');
   grad.addColorStop(.25,'rgba('+rgb+','+light*.41+')');
   grad.addColorStop(1,'rgba('+rgb+',0)');
   c.fillStyle=grad;c.fillRect(-1,-1,2,2);c.restore();
  };
  for(const side of [-1,1]){
   for(let j=0;j<5;j++){
    const z=-12+j*6,lit=(j+(side>0?1:0))%2?'191,28,135':'26,115,194';
    reflection(side*8,z,6.9,5.8,lit,.59);
    reflection(side*7.4,z-.7,3.42,.74,lit,.44);
    for(let k=0;k<10;k++)reflection(side*(7.25+seed(k)*.8),z+seed(33*k)*2-1.34,1.63+1.4*seed(k*3),.06,lit,.23);
   }
   reflection(side*5.51,0,.94,11,'185,31,101',.58);
   reflection(side*3.72,-10.42,3.44,8,'40,94,226',.49);
  }
  c.globalCompositeOperation='source-over';
  reflection(0,0,7.36,10.87,'4,2,10',1);
  c.restore();
 });
}

// Original pixel-art attract screen, with a reflected strip light in the glass.
function crt(){
 return texture(384,c=>{
  paper(c,'#19143e');
  const glow=c.createRadialGradient(500,500,10,500,500,617);
  glow.addColorStop(0,'#433388');glow.addColorStop(1,'#121236');
  c.fillStyle=glow;c.fillRect(0,0,1000,1000);
  for(let i=0;i<84;i++){
   c.fillStyle=i%2?'#413a86':'#4f4d9c';
   c.fillRect(995*seed(7*i),995*seed(i+12),8,13);
  }
  for(let i=0;i<12;i++){
   c.fillStyle=i%3?'#89549b':'#6386b4';
   const x=125+i%4*214,y=132+Math.floor(i/4)*136;
   c.fillRect(x+29,y,76,71);c.fillRect(x,y+31,136,19);
   c.fillRect(x+8,y+67,28,28);c.fillRect(x+97,y+67,28,28);
  }
  c.fillStyle='#56a2b6';
  c.fillRect(473,716,48,121);c.fillRect(425,779,147,34);c.fillRect(488,593,14,82);
  c.fillStyle='#bcbafa17';c.beginPath();c.moveTo(0,0);c.lineTo(690,0);c.lineTo(0,675);c.fill();
  c.fillStyle='#0c103428';for(let i=0;i<100;i++)c.fillRect(0,i*10,1000,3);
 });
}

export function makeArcadeHall(base:T.Group,glow:T.Texture){
 const hall=group(base);
 const cabinet=paint('#20123d',.41,.11),bezel=paint('#120d25',.34,.1),trim=paint('#503c77',.32,.29);
 const teal=flat('#3095a6'),rose=flat('#b6387d'),violet=flat('#704ab4'),gold=flat('#c68465');
 const screen=new T.MeshBasicMaterial({map:crt()});
 const floor=new T.MeshBasicMaterial({map:terrazzo()});
 mesh(hall,new T.PlaneGeometry(50,50).rotateX(-PI/2),floor,0,-4.72,0);
 box(hall,cabinet,[0,-3.46,0],[9.68,2.44,13.95],.23,1);
 box(hall,rose,[0,-2.36,0],[9.76,.076,14.01],.033,1);
 box(hall,bezel,[0,-3.65,0],[9.99,1.09,14.27],.18,1);
 // Cabinets face the aisle, with stepped side panels, raked CRTs, joysticks,
 // coin returns and an illuminated chase across each projecting marquee.
 for(const side of [-1,1]){
  for(let j=0;j<5;j++){
   const z=-12+6*j,accent=(j+(side>0?1:0))%2?rose:teal;
   const cab=group(hall,side*11.91,0,z);
   cab.rotation.y=-side*(1.21+.053*sin(j));
   box(cab,cabinet,[0,-2.69,0],[5.31,4.04,2.97],.12,1);
   box(cab,bezel,[0,-2.61,1.53],[1.85,1.92,.16],.061,1);
   box(cab,accent,[0,-3.98,1.5],[4.79,.075,.045],0);
   box(cab,cabinet,[0,1.29,-.46],[5.28,4.16,2.13],.13,1);
   box(cab,trim,[0,-.79,.43],[5.46,.49,4.33],.09,1);
   box(cab,bezel,[0,-.53,1.58],[5.02,.083,1.77],.03,1);
   box(cab,accent,[0,-.78,2.613],[5.07,.09,.045],0);
   const monitor=group(cab,0,1.09,.95);
   monitor.rotation.x=-.326;
   box(monitor,bezel,[0,0,-.26],[4.89,3.47,.66],.13,1);
   box(monitor,trim,[0,0,.053],[4.29,3.02,.14],.06,1);
   mesh(monitor,new T.PlaneGeometry(3.94,2.74),screen,0,0,.131);
   box(cab,bezel,[0,3.32,-.03],[5.54,1.29,3.46],.13,1);
   box(cab,accent,[0,3.29,1.713],[5.04,.96,.09],.039,1);
   for(let n=0;n<6;n++)box(cab,cabinet,[1.55-n*.619,3.28,1.79],[.27,.82,.04],0).rotation.z=-.57;
   for(const k of [-1,1]){
    box(cab,cabinet,[k*2.61,1.24,.54],[.21,3.84,1.74],.08,1);
    box(cab,accent,[k*2.61,1.12,1.38],[.068,3.2,.075],0);
    box(cab,gold,[k*.39,-2.14,1.626],[.25,.16,.037],0);
    cylinder(cab,trim,[k*1.2-.45,-.162,1.76],.072,.72,10);
    dome(cab,accent,[k*1.2-.45,.183,1.76],.205,10);
    for(let q=0;q<3;q++)cylinder(cab,q===0?gold:violet,[k*1.2+.29+.31*q,-.42,1.91-.22*(q%2)],.136,.126,10);
   }
   halo(base,glow,side*10.18,3.3,z+.53,accent===rose?'#f62695':'#308cff',6,.185);
  }
 }
 // An illuminated return tube continues the machine into the suspended rail.
 // Sparse ribs become visible through the three lifting gates at the exit.
 const chase=[teal,violet,rose];
 for(let j=0;j<8;j++){
  const z=-10.66-3.71*j;
  const rib=group(hall,0,.26,z);
  rib.rotation.x=PI/2;
  ring(rib,cabinet,[0,0,0],4.13,.35,48,8);
  ring(rib,chase[j%3],[0,.28,0],4.02,.097,48,7);
  for(let i=0;i<12;i++){
   const a=i*TAU/12;
   const unit=group(rib,4.13*cos(a),.17,4.13*sin(a));unit.rotation.y=-a;
   box(unit,trim,[0,0,0],[.78,.49,.54],.04,1);
   box(unit,i%3?chase[j%3]:gold,[-.382,.114,0],[.05,.28,.29],0);
  }
 }
 for(let i=0;i<8;i++){
  const a=i*TAU/8;
  box(hall,cabinet,[4.25*cos(a),.26+4.25*sin(a),-23.71],[.46,.62,27.1],0).rotation.z=a;
 }
 // At the cut the incoming track is 1.766 units across. Its two outside
 // guards and paired rolling rails already run under the ball at that gauge.
 const path=(d:number,x:number,h:number):XYZ=>[x,.822+h-.38*step(d,1,9),-7.18-d];
 const lane=(x:number,h:number,r:number,material:T.Material)=>{
  tube(hall,material,Array.from({length:14},(_,j)=>path(j*2.18,x,h)),r,32,8);
 };
 lane(0,-.308,.236,bezel);lane(0,-.082,.154,gold);
 box(hall,bezel,[0,.145,-7.39],[2.01,.911,.438],.076,1);
 box(hall,violet,[0,.36,-7.162],[1.71,.088,.034],0);
 for(const side of [-1,1]){
  box(hall,trim,[side*.845,.361,-7.267],[.165,.911,.21],.036,1);
  lane(side*.214,.061,.078,trim);
  lane(side*.883,.234,.079,trim);
  lane(side*.78,.106,.055,side<0?teal:rose);
 }
 for(let j=0;j<28;j++){
  const d=j*.97;
  box(hall,cabinet,path(d,0,-.209),[1.91,.14,.23],.032,1);
  for(const side of [-1,1]){
   if(j%4===3)box(hall,cabinet,path(d,side*.67,-2.2),[.24,3.92,.25],.036,1);
   box(hall,trim,path(d,side*.86,.013),[.13,.43,.142],0);
   box(hall,chase[j%3],path(d,side*.65,-.13),[.23,.046,.153],0);
  }
 }
 const exit=group(hall,0,.26,-36.9);
 exit.rotation.x=PI/2;
 ring(exit,violet,[0,0,0],3.84,.27,56,8);
 halo(base,glow,0,.42,-35.8,'#8656ff',13,.63);
 for(const k of [-1,1]){
  box(hall,bezel,[k*11,1,-16.57],[12.1,13,1],0);
  for(let j=0;j<3;j++)box(hall,j===1?rose:violet,[k*9.64,1+j*.43,-16.04],[8.94,.086,.072],0);
 }
 const night=new T.MeshBasicMaterial({color:'#180e39',side:T.BackSide});
 mesh(hall,new T.SphereGeometry(46,24,12),night);
 weld(hall);
 hall.traverse(o=>{o.castShadow=o.receiveShadow=false});
 return (b:number)=>{
  const phase=(b-280)*1.38;
  const charge=step(b,302.2,304);
  chase.forEach((m,j)=>m.color.set(['#3095a6','#704ab4','#b6387d'][j]).multiplyScalar(.9+.105*cos(phase-j*TAU/3)+charge*.41));
 };
}
