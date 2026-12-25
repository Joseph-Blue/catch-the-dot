import * as T from 'three';
import {box,cylinder,flat,group,mesh,paint,ring,Studio,weld} from '../vinyl/studio';
import {frac,hash,smooth} from '../../time';

// A through-hole bezel: when the dialog finishes, we can see through the glass
// and fly out into its desktop wallpaper.
function surround(root:T.Group,mat:T.Material,w:number,h:number,ix:number,iy:number,z:number,d:number,r:number){
 const shape=new T.Shape();
 function round(p:T.Path,width:number,height:number,radius:number){
  const x=width*.5,y=height*.5;
  p.moveTo(-x+radius,-y);p.lineTo(x-radius,-y);
  p.quadraticCurveTo(x,-y,x,-y+radius);p.lineTo(x,y-radius);
  p.quadraticCurveTo(x,y,x-radius,y);p.lineTo(-x+radius,y);
  p.quadraticCurveTo(-x,y,-x,y-radius);p.lineTo(-x,-y+radius);
  p.quadraticCurveTo(-x,-y,-x+radius,-y);
 }
 round(shape,w,h,r);
 const opening=new T.Path();round(opening,ix,iy,r*.85);shape.holes.push(opening);
 const geo=new T.ExtrudeGeometry(shape,{depth:d,bevelSize:.044,bevelThickness:.047,bevelSegments:3,curveSegments:5});
 mesh(root,geo,mat,0,0,z-d);
}
function crt(s:Studio,parent:T.Group){
 const rig=group(parent),panel=group(rig);
 const caseMat=paint('#e6dcc5',.41,.08),shadow=paint('#706575',.44,.09);
 const matte=paint('#292839',.31),glass=paint('#132951',.2,.31),highlight=paint('#fff5da',.36);
 const led=flat('#8effbb'),data=flat('#ffad4d');
 surround(panel,shadow,15.92,8.97,13.66,7.33,-.34,.95,.46);
 surround(panel,caseMat,15.88,8.91,13.62,7.28,0,.46,.42);
 surround(panel,matte,13.94,7.62,13.41,7.14,-.088,.17,.4);
 surround(panel,glass,13.66,7.52,13.21,7,-.16,.16,.4);
 // Horizontally cut speaker slots and a molded top lip.
 for(const x of [-7.32,7.32]){
  for(let j=0;j<17;j++){
   box(panel,shadow,[x,2.89-j*.163,.052],[.74,.077,.023],.012);
   box(panel,matte,[x,2.902-j*.163,.057],[.695,.041,.023],.01);
  }
  box(panel,shadow,[x,-.15,.046],[.73,.02,.027],.006);
 }
 box(panel,highlight,[0,3.845,.04],[13,.049,.015],.007);
 for(let j=0;j<28;j++)box(panel,shadow,[-5+j*.255,4.254,.047],[.136,.08,.02],.009);
 // Drive LEDs, a cream floppy eject switch and two trim dials.
 for(const y of [-1.11,-2.29]){
  const rim=ring(panel,shadow,[7.34,y,.048],.345,.045,36);
  rim.rotation.x=Math.PI/2;
  const dial=cylinder(panel,caseMat,[7.34,y,.159],.291,.204,32);
  dial.rotation.x=Math.PI/2;
  const slot=box(panel,matte,[7.34,y,.266],[.024,.41,.016],.006);
  slot.rotation.z=y*.93;
 }
 box(panel,shadow,[7.32,-3.22,.049],[.49,.31,.052],.026);
 box(panel,matte,[7.32,-3.22,.099],[.405,.244,.071],.032);
 box(panel,led,[7.32,-3.172,.142],[.188,.047,.011],.005);
 box(panel,shadow,[-7.32,-1.55,.052],[.31,2.21,.042],.021);
 box(panel,matte,[-7.32,-1.55,.078],[.197,2.14,.042],.02);
 box(panel,shadow,[-7.32,-3.04,.062],[.49,.4,.046],.023);
 box(panel,caseMat,[-7.32,-3.04,.117],[.41,.306,.11],.04);
 box(panel,matte,[-7.32,-3.052,.178],[.18,.031,.028],.01);
 for(let i=0;i<4;i++)box(panel,[s.lacquer,s.canary,s.ultramarine,led][i],[-6.7+i*.18,-3.966,.055],[.14,.289,.046],.021).rotation.z=-.16;
 box(panel,shadow,[5.97,-3.973,.055],[1.36,.299,.055],.025);
 box(panel,matte,[5.97,-3.973,.09],[1.26,.203,.03],.014);
 weld(panel);
 const meter=Array.from({length:9},(_,i)=>box(rig,i===8?data:led,[5.47+i*.126,-3.973,.12],[.075,.125,.027],.01));
 const disk=group(rig,-7.31,-1.55,.062);
 disk.rotation.y=-Math.PI/2;
 box(disk,matte,[.12,0,0],[1.8,2.005,.139],.038);
 box(disk,s.ultramarine,[.04,0,.073],[1.67,1.941,.059],.027);
 box(disk,caseMat,[.313,0,.111],[.942,1.641,.02],.009);
 box(disk,s.lacquer,[.722,0,.122],[.106,1.637,.015],.005);
 box(disk,s.steel,[-.581,0,.124],[.438,1.21,.044],.018);
 box(disk,matte,[-.602,.34,.163],[.313,.213,.034],.016);
 for(let i=0;i<4;i++)box(disk,shadow,[.006+i*.153,0,.129],[.019,1.339,.012],.006);
 weld(disk);
 const glow=new T.PointLight(0x65daff,5.8,3.7,1.63);
 glow.position.set(6.48,-2.01,1.74);rig.add(glow);
 return (t:number,show:boolean)=>{
  rig.visible=show&&t<33.7;
  if(!rig.visible)return;
  const exit=smooth(30.28,33.65,t);
  rig.position.set(0,.05-exit*18,-2.04-exit*12.9);
  rig.rotation.x=exit*.24;
  const eject=smooth(29.56,30.51,t);
  disk.position.z=-.77+eject*1.37;
  disk.rotation.y=-1.53+eject*.58;
  meter.forEach((light,j)=>{light.visible=j<8.6*frac(t*.5)||t>22});
  glow.intensity=3.2+2.6*Math.sin(t*.88)**2;
 };
}

// The old computer becomes a small city after dark. The two silhouettes
// sit on opposite sides of the action, with room between them for the paper.
function skyline(parent:T.Group){
 const city=group(parent);
 const indigo=flat('#1b154b'),side=flat('#302366'),edge=flat('#524597'),aqua=flat('#90eafa'),peach=flat('#ffce8a');
 for(const sign of [-1,1]){
  const bank=group(city,sign*9.3,-4.3,-7.7);
  bank.rotation.y=-sign*.36;
  for(let j=0;j<8;j++){
   const x=sign*(j-4)*1.186;
   const h=1.2+j*.26+1.36*hash(21*j+sign);
   const z=-.3-.35*j;
   const block=group(bank,x,-3.22,z);
   box(block,indigo,[0,h*.5,0],[1.135,h,1.41],.088);
   box(block,side,[0,h-.58,.714],[1.081,1.148,.13],.061);
   box(block,indigo,[0,h-.55,.791],[.924,.812,.056],.027);
   box(block,edge,[0,h-.53,.821],[.774,.667,.031],.012);
   box(block,j%3?aqua:peach,[-.245,h-.586,.844],[.114,.139,.018],0);
   for(let k=0;k<3;k++)box(block,side,[0,h-1.36-k*.17,.72],[.85,.064,.048],.014);
   if(j===5||j===7){
    box(block,side,[0,h+.34,0],[.067,.79,.067],0);
    box(block,peach,[0,h+.73,0],[.114,.114,.114],0);
   }
   box(block,edge,[0,h-.012,0],[1,.048,1.28],.017);
  }
 }
 weld(city);
 return (t:number)=>{
  city.visible=t>32;
  city.position.y=-5.3*(1-smooth(32.22,37,t))-.43*smooth(42,46,t);
 };
}
export function computerWorld(s:Studio,parent:T.Group){
 const cabinet=crt(s,parent),town=skyline(parent);
 return (beat:number,show:boolean)=>{cabinet(beat,show);town(beat)};
}
