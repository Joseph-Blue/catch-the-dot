import * as T from 'three';
import {Studio,group,cylinder,mesh,flat,circle,dome,TAU,PI,cos,sin,ring,paint,box,texture,print,annulus,weld} from '../vinyl/studio';
import {Finishes,hit,step,HIT,polar} from './shared';

// 24 tooth sun, 16 tooth planet pinions, stationary 56 tooth annulus.
// All three share the same pitch. The carrier advances on each impact.
function cutWheel(z:number,pitch:number,internal=false) {
 const r=z*pitch*.5;
 const blank=new T.Shape(),hole=new T.Path();
 const profile=internal?hole:blank;
 for(let j=0;j<z;j++){
  for(const [f,d] of [[0,-1.045],[.139,-1.045],[.26,-.54],[.375,.817],[.625,.817],[.74,-.54],[.861,-1.045]]){
   const a=TAU*(j+f)/z,rad=r+(internal?-1:1)*pitch*d;
   if(!j&&!f)profile.moveTo(cos(a)*rad,sin(a)*rad);
   else profile.lineTo(cos(a)*rad,sin(a)*rad)
  }
 }
 profile.closePath();
 if(internal)blank.absarc(0,0,r+pitch*1.942,0,TAU,false);
 else hole.absarc(0,0,r-pitch*2.02,0,TAU,true);
 blank.holes.push(hole);
 return new T.ExtrudeGeometry(blank,{depth:.128,bevelSegments:2,bevelSize:.0034,bevelThickness:.009,curveSegments:32}).rotateX(-PI/2)
}
function seal(){
 return texture(768,c=>{
  const g=c.createRadialGradient(456,320,60,510,526,463);
  g.addColorStop(0,'#2c6ea0');g.addColorStop(.65,'#11285e');g.addColorStop(1,'#090b20');
  c.fillStyle=g;c.fillRect(0,0,1000,1000);
  annulus(c,'#ffcd67',463,10);
  const shape=(fill:string,xy:number[])=>{
   c.fillStyle=fill;c.beginPath();
   for(let i=0;i<xy.length;i+=2)c.lineTo(xy[i],xy[i+1]);c.closePath();c.fill()
  };
  // The folded airmail dart echoes the shape of the four swept gold fins.
  shape('#fff4d1',[108,422,818,205,602,779,438,582,345,700,343,512]);
  shape('#f2903d',[345,511,818,205,445,572,344,709]);
  shape('#ffc960',[438,580,818,205,601,779]);
  shape('#a55733',[345,710,395,537,442,578]);
  for(let j=0;j<3;j++){
   c.strokeStyle=j%2?'#ffb65d':'#ffffcf';c.lineWidth=19;c.lineCap='round';
   c.beginPath();c.moveTo(257+j*98,594+j*85);c.lineTo(171+j*98,668+j*85);c.stroke()
  }
 })
}
export function clock(s:Studio,m:Finishes,parent:T.Group,pigments:string[]){
 const fixed=group(parent);
 const brass=paint('#af6927',.31,.74),pale=paint('#ffdb82',.25,.72);
 const enamel=paint('#08375a',.22,.48),hole=paint('#10152a',.35,.28);
 const reflector=flat('#87dbf2');
 cylinder(fixed,hole,[0,-.916,0],2.26,.17,112);
 for(const r of [.38,.96,1.122,1.55,1.96,2.09]){
  ring(fixed,r===1.55?s.gold:enamel,[0,-.779,0],r,.031,104,7)
 }
 mesh(fixed,cutWheel(56,.075,true),pale,0,-.62,0);
 // The thick side wall and consecutive stepped bezels are visible through
 // the lens at the beginning of the move.
 const wall=new T.CylinderGeometry(2.173,2.21,.679,128,1,true);
 const body=paint('#144773',.23,.54);body.side=T.DoubleSide;
 mesh(fixed,wall,body,0,-.387,0);
 for(const [r,y,w,mat] of [[2.15,-.104,.08,s.gold],[2.116,-.26,.025,reflector],
   [2.123,-.41,.043,brass],[2.199,-.026,.042,pale],[2.27,-.01,.016,s.brass],
   [.765,-.013,.031,s.gold],[.838,-.083,.025,m.cyan]] as [number,number,number,T.Material][])
   ring(fixed,mat,[0,y,0],r,w,128,8);
 cylinder(fixed,enamel,[0,-.174,0],.759,.415,72);
 ring(fixed,s.chrome,[0,.006,0],.787,.022);
 circle(fixed,print(seal(),'#ffffff',.28),[0,.059,0],.765,96);
 const train=group(parent,0,-.62,0);
 const sun=group(train),carrier=group(train),wheel=cutWheel(16,.075);
 mesh(sun,cutWheel(24,.075),s.brass);cylinder(sun,brass,[0,.019,0],.789,.083);
 ring(sun,pale,[0,.121,0],.784,.022);weld(sun);
 const planets=Array.from({length:4},(_,i)=>{
   const a=PI*i/2;
   const journal=group(carrier,...polar(a,1.5,0));
   const rotor=group(journal);
   mesh(rotor,wheel,i%2?s.brass:pale);
   ring(rotor,s.gold,[0,.123,0],.449,.021,64,7);
   for(let j=0;j<6;j++){
    const t=j*TAU/6;
    box(rotor,i%2?pale:s.brass,polar(t,.291,.059),[.389,.083,.088],.018,1).rotation.y=-t;
    dome(rotor,s.gold,polar(t,.394,.11),.031,10);
   }
   cylinder(rotor,s.gold,[0,.067,0],.176,.192,24);weld(rotor);
   const axis=group(journal);
   cylinder(axis,s.chrome,[0,.204,0],.079,.243,24);
   ring(axis,s.gold,[0,.256,0],.121,.038,32,7);
   const planetColor=paint(pigments[i],.167,.234);
   planetColor.emissive.set(pigments[i]);planetColor.emissiveIntensity=.173;
   dome(axis,planetColor,[0,.321,0],.218,28);
   const orbit=ring(axis,pale,[0,.321,0],.266,.018,40,8);
   orbit.rotation.z=.87;orbit.rotation.x=.21;
   // A fine equatorial band makes the four jewels small spinning globes.
   const band=ring(axis,i%2?s.steel:m.lamp,[0,.321,0],.218,.008,38,6);
   band.rotation.z=.87;band.rotation.x=.21;
   weld(axis);
   return {rotor,axis,planetColor}
 });
 const compass=group(fixed);
 for(let j=0;j<48;j++){
   const a=j*TAU/48;
   box(compass,j%3?brass:s.gold,polar(a,.836,.013),[j%3?.038:.064,.013,.02],0).rotation.y=-a;
 }
 ring(fixed,enamel,[0,-.026,0],.836,.039,108,9);
 ring(fixed,s.gold,[0,-.005,0],.874,.013,108,9);
 // Channel the four swatches from bumper to lens, each locking a quarter.
 const lamps=pigments.map((v,i)=>{
   const lens=flat(v),mark=flat(v);
   const start=i*PI/2;
   const wedge=ring(fixed,lens,[0,.048,0],.733,.025,48,8,PI*.5-.078);
   wedge.rotation.y=start+.039;
   for(let j=0;j<8;j++){
    const a=(i+(j+.5)/8)*PI/2;
    box(fixed,mark,polar(a,2.09,-.056),[.055,.041,.229],.013,1).rotation.y=-a;
   }
   return {lens,mark,tone:new T.Color(v)}
 });
 const lens=new T.MeshPhysicalMaterial({transparent:true,opacity:.104,color:'#82d8eb',metalness:.57,
   roughness:.19,clearcoat:1,clearcoatRoughness:.135,depthWrite:false});
 weld(fixed);
 const panel=mesh(parent,new T.RingGeometry(.857,2.161,140).rotateX(-PI/2),lens,0,.004,0);
 panel.castShadow=panel.receiveShadow=false;
 const dark=new T.Color('#142951'),ivory=new T.Color('#fffcd6');
 return (b:number)=>{
  const count=HIT[2].reduce((acc,t)=>acc+step(b,t,t+.63),0);
  const elapsed=(b-312),a=elapsed*.129+.166*count;
  carrier.rotation.y=a;
  sun.rotation.y=a*80/24;
  for(let i=0;i<4;i++){
   const {rotor,axis,planetColor}=planets[i];
   rotor.rotation.y=-56/16*a+PI/16;
   axis.rotation.y=-.25*elapsed+i*.77;
   const d=b-HIT[2][i],hot=hit(d,.35,4.9);
   planetColor.emissiveIntensity=.173+.64*hot;
   const {lens,mark,tone}=lamps[i];
   lens.color.copy(dark).lerp(tone,step(d,.26,.46)).lerp(ivory,hot);
   mark.color.copy(dark).lerp(tone,step(d,.09,.26)).lerp(ivory,.64*hit(d,.22));
  }
 }
}
