import * as T from 'three';
import type {FrameState,SetFactory} from '../../types';
import {arc,hash,lerp,out,pop,ramp,smooth,TAU} from '../../time';
import {Studio,blue,box,cylinder,dome,flat,group,ink,mesh,milk,paint,paper,print,red,ring,texture,tube,weld,yellow,type XYZ} from '../vinyl/studio';
import {createLens} from './lens';
import {aperture} from './aperture';
import {fingerprintReader} from './reader';
import {cabinet,carriage,collimator} from './chamber';
import {font} from '../../art/draw';
const {sin,cos,PI}=Math;
const hit=(b:number,t:number)=>b<t?0:Math.exp(-6*(b-t));
const snap=(b:number,t:number)=>smooth(t-.43,t+.015,b)+.041*hit(b,t+.015)*sin(18*(b-t-.015));
const R=.54;
// Pair distance and field of view across each optical handoff.
const bedDepth=5.25,labDepth=4.62;
function disc(g:T.Object3D,m:T.Material,p:XYZ,r:number,d:number,n=56){
 const o=cylinder(g,m,p,r,d,n);o.rotation.x=PI/2;return o;
}
function hoop(g:T.Object3D,m:T.Material,p:XYZ,r:number,w:number,n=72){
 const o=ring(g,m,p,r,w,n,8);o.rotation.x=PI/2;return o;
}
function billboard(g:T.Object3D,m:T.Material,p:XYZ,w:number,h:number){
 return mesh(g,new T.PlaneGeometry(w,h),m,...p);
}
function tile(letter:string,bg:string,fg:string){
 return print(texture(512,c=>{
  paper(c,bg);
  c.fillStyle=fg;c.font=font(letter==='?'?876:820);c.textBaseline='middle';c.textAlign='center';
  c.fillText(letter,500,463);
 }));
}
function playfield(s:Studio){
 const root=group(s.world),g=group(root);
 const shell=paint('#ffb609',.3,.18),lip=paint('#ee6817',.26,.13);
 const lamps=[flat('#fff4bf'),flat('#fff4bf')];
 const dark=paint('#26204d',.27,.13);
 const updateCabinet=cabinet(root);
 // Oversize cream enamel chassis, punched ventilation slots and latches
 box(g,s.lacquer,[0,0,-1.16],[8.7,4.57,1.76],.61,4);
 box(g,lip,[0,0,-.69],[8.95,4.76,1.83],.57,4);
 box(g,shell,[0,0,-.36],[8.96,4.79,1.61],.56,4);
 box(g,s.ivory,[0,0,.02],[8.92,4.76,1.49],.51,4);
 box(g,s.gold,[0,0,.46],[8.25,4.01,.73],.33,4);
 box(g,dark,[0,0,.56],[8.08,3.81,.72],.3,4);
 box(g,s.ebony,[0,0,.76],[7.53,3.28,.39],.195,4);
 for(const d of [-1,1]){
  for(let i=0;i<21;i++){
   const x=(i-10)*.36;
   box(g,s.gold,[x,d*1.773,.919],[.22,.198,.056],.028,1);
   box(g,lamps[i%2],[x,d*1.773,.955],[.164,.146,.056],.028,1);
  }
  for(let i=-3;i<=3;i++){
   disc(g,s.gold,[d*3.88,i*.439,.907],.124,.09,20);
   dome(g,lamps[(i+3)%2],[d*3.88,i*.439,.966],.092,14);
  }
  for(let i=-1;i<=1;i+=2){
   disc(g,s.steel,[4.11*d,1.96*i,.768],.099,.068,20);
   box(g,dark,[4.11*d,1.96*i,.808],[.127,.021,.012],0).rotation.z=.84;
   tube(g,s.chrome,[[d*3,1.77*i,-.6],[d*3,2.82*i,-.6],[d*3.58,3.51*i,-.68],[d*4.73,3.71*i,-.73],[d*6.62,4.51*i,-.92],[d*11,6*i,-.2],[d*19,16*i,1.8],[d*27,34*i,4.6]],.17,96);
   tube(g,s.gold,[[d*2.46,1.89*i,-.92],[d*2.38,3.35*i,-.92],[d*3.56,4*i,-1],[d*7.25,5.54*i,-1],[d*8,9*i,-.31],[d*18,30*i,3]],.104,80);
   for(let j=0;j<3;j++)cylinder(g,j===1?s.ebony:s.chrome,[d*3,i*(2.4+j*.127),-.6],.28-j*.023,.138,24);
  }
  for(let i=-3;i<=3;i++)box(g,dark,[4.446*d,i*.32,-.62],[.11,.146,1.014],.05,2);
  box(g,s.ultramarine,[1.187*d,0,1.003],[.109,3.204,.19],.03,1);
  for(const sign of [-1,1])box(g,s.chrome,[1.187*d+sign*.041,0,1.082],[.022,3.22,.061],0);
  for(let j=0;j<9;j++){
   const y=j*.35-1.4;
   box(g,s.chrome,[d*3.666,y,1.008],[.061,.168,.079],.021,1);
  }
 }
 // Each rotating die has its own stop, so all six answers are on the actual syllable.
 const blanks=tile('?',milk,ink);
 const reels=Array.from({length:3},(_,i)=>{
  const die=group(root,(i-1)*2.378,0,.16);
  box(die,s.chrome,[0,0,0],[2.236,2.20,2.20],.21,4);
  const labels=[blanks,tile('没问题'[i],blue,milk),blanks,tile('不一定'[i],red,milk)];
  labels.forEach((label,j)=>{
   const side=group(die);side.rotation.x=-PI/2*j;
   const m=[s.ivory,s.ultramarine,s.ivory,s.lacquer][j];
   box(side,m,[0,0,1.059],[2.113,2.068,.166],.08,2);
   billboard(side,label,[0,0,1.146],1.941,1.941);
   for(const d of [-1,1])box(side,s.ebony,[d*1.014,0,1.139],[.055,.283,.021],.008,1);
  });
  weld(die);
  return die;
 });
 // The confidence gauge
 const dial=group(g,0,2.246,-.36);
 disc(dial,s.lacquer,[0,0,0],1.817,.526);disc(dial,s.ivory,[0,0,.23],1.733,.232);
 hoop(dial,s.gold,[0,0,.36],1.668,.075);
 const scaleMark=print(texture(768,c=>{
  paper(c,milk);c.translate(500,500);
  for(let j=0;j<29;j++){
   c.save();c.rotate((j/28-.5)*2.487);
   c.fillStyle=j>20?red:ink;
   c.fillRect(j%4?-3:-7,-458,j%4?6:14,j%4?39:78);c.restore();
  }
  c.strokeStyle=blue;c.lineWidth=18;c.beginPath();c.arc(0,0,360,-PI*.889,-PI*.306);c.stroke();
  c.strokeStyle=red;c.beginPath();c.arc(0,0,360,-PI*.282,-PI*.111);c.stroke();
  c.fillStyle=ink;c.font=font(128,'mono');c.textAlign='center';c.fillText('%',0,-209);
 }));
 mesh(dial,new T.CircleGeometry(1.58,96),scaleMark,0,0,.365);
 const needle=group(root,0,2.441,.089);
 box(needle,s.lacquer,[0,.641,0],[.083,1.362,.066],.03);
 disc(needle,s.ebony,[0,0,.032],.255,.12);
 // Red punctuation becomes the handle and flies loose on the rewind.
 const pivot:XYZ=[4.96,-.298,-.05];
 const axle=group(root,...pivot);
 for(const [x,r,d,m] of [[-.51,.85,.446,s.lacquer],[-.323,.716,.36,s.gold],[-.182,.59,.29,dark],[0,.44,.44,s.chrome],[.26,.32,.17,s.gold],[.371,.191,.08,dark]] as const){
  cylinder(axle,m,[x,0,0],r,d).rotation.z=PI/2;
 }
 for(let i=0;i<9;i++){
  const a=i*TAU/9;
  cylinder(axle,s.ivory,[-.105,.508*sin(a),.508*cos(a)],.047,.195,12).rotation.z=PI/2;
 }
 cylinder(axle,s.chrome,[0,1.312,0],.137,2.26);
 for(let i=0;i<6;i++)cylinder(axle,i===0?s.gold:dark,[0,.381+.1*i,0],.256-.016*i,.075,32);
 cylinder(axle,s.gold,[0,1.887,0],.249,.24);cylinder(axle,dark,[0,2.016,0],.176,.12);
 weld(axle);weld(needle);weld(g);
 const shards=Array.from({length:60},(_,i)=>{
  const m=[s.gold,s.ultramarine,s.ivory,s.lacquer,s.canary,s.chrome][i%6];
  return box(root,m,[0,0,0],[.121+hash(i)*.08,.343,.039],0)
 });
 const position=(b:number):XYZ=>{
  const rot=.184+2.101*snap(b,329.34)-2.139*snap(b,335.04)+2.081*snap(b,337.378)-2.13*snap(b,340.37);
  axle.rotation.x=rot;
  const e=ramp(340.37,341.42,b);
  return [pivot[0]-e*4.93,pivot[1]+2.471*cos(rot)+e*(3.91-5.61*e),pivot[2]+2.471*sin(rot)+4.57*e];
 };
 function draw(f:FrameState,p:XYZ){
  const b=f.beat;

  reels.forEach((die,i)=>{
   const a=[330,330.7,331.369][i],c=[337.923,338.679,339.449][i];
   // The gauge falls and the lever springs back. Reset all three dice to
   // their second question-mark face before the red answer starts to land.
   die.rotation.x=PI/2*(snap(b,a)+snap(b,335.04)+snap(b,c));
   die.position.z=.16+.192*(hit(b,a)+hit(b,c));
  });
  needle.rotation.z=.92-1.85*pop((b-329.49)/1.9)+1.533*pop((b-334.66)/1.2)+.135*sin(b*TAU*1.3);
  lamps.forEach((m,i)=>m.color.set((Math.floor(b*4)+i)%2?milk:(b<335?yellow:red)));
  shards.forEach((o,i)=>{
   const u=ramp(331.41+hash(91*i)*.44,335.24,b);
   o.visible=u>0&&u<1;
   if(!o.visible)return;
   const w=hash(i*.733),d=i%2?1:-1;
   o.position.set((2.886+u*(w*8-3.54))*d,.353+u*(10+hash(i*51)*9-22*u),1.392+u*hash(i*2.33)*5);
   o.rotation.set(i+7*u,23*u,12*u*(w+.45));
   o.scale.setScalar(.958+hash(i+17)*.71);
  });
  // One dolly along the face of the machine. Let the lever and reels do
  // the jolting. Keep both versions of the answer on the same axis.
  const pull=smooth(328,329.82,b),drift=smooth(329,333.94,b);
  const rise=smooth(332.42,334.38,b),fall=smooth(335.12,337.82,b);
  const gauge=rise-fall,handle=arc(fall);
  const turn=smooth(337.26,340,b);
  const arm=smooth(339.81,340.68,b),catchUp=smooth(340.35,341.392,b);
  const eye:XYZ=[4.96+3.35*arc(pull)-1.6*pull-4.41*drift+2.77*fall+2.36*handle+1.16*turn,
   2.37-2.34*pull+4.38*gauge+1.02*fall,
   1.154+9.324*pull-5.46*gauge+.18*turn];
  const at:XYZ=[4.96-4.038*pull-.44*drift-.522*gauge+2.317*handle+.351*fall+.196*turn,
   2.13-2.69*pull+3.434*gauge+1.258*handle-.524*arc(smooth(328.67,329.92,b))-.258*turn,
   .39+.618*pull-1.033*gauge];
  const follow=arm*.72+.28*catchUp;
  for(let i=0;i<3;i++){
   eye[i]=lerp(eye[i],p[i]+(i===2?bedDepth:0),catchUp);
   at[i]=lerp(at[i],p[i],follow);
  }
  const focus=1-smooth(.5,.94,pull)+arm;
  s.aim(eye,at,39+1.84*pull-5.24*gauge-.84*catchUp,.053-.106*drift+.09*fall-.037*arm,.82+.02*catchUp,.074+.158*arc(pull)+.31*arc(catchUp)+.007*catchUp,
   [lerp(at[0],p[0],focus),lerp(at[1],p[1],focus),lerp(at[2],p[2],focus)]);
  updateCabinet(b);
 }
 return {root,draw,position};
}
// The analysis carousel. The first loupe tries to pin down the dot, then eight
// more copies appear one syllable at a time around the measurement bed.
function measure(s:Studio){
 const root=group(s.world);
 const updateCarriage=carriage(root);
 const plate=group(root,0,0,-1.02),track=group(root,0,0,-.88);
 const cyan=flat('#62ffed'),lumen=flat('#fff9ce');
 const bg=new T.MeshBasicMaterial({map:texture(2048,c=>{
  paper(c,'#1345ce');
  for(let i=-64;i<=64;i++){
   const a=500+i*8;
   c.fillStyle=i%5?'#416ee9':'#6f98ff';
   c.fillRect(a,0,.41,1000);c.fillRect(0,a,1000,.41);
  }
  c.translate(500,500);
  for(let i=0;i<24;i++){
   c.rotate(TAU/24);
   c.fillStyle='#80ccff';c.fillRect(-.22,0,.44,364);
   c.fillRect(-.6,154,1.2,49);
  }
  for(const r of [148,161,194,274,334,362]){
   c.beginPath();c.strokeStyle='#78b5fc';c.lineWidth=r%2===0?.92:.42;c.arc(0,0,r,0,TAU);c.stroke();
  }
  const fade=c.createRadialGradient(0,0,324,0,0,498);
  fade.addColorStop(0,'#1345ce00');fade.addColorStop(1,'#1345ce');
  c.fillStyle=fade;c.fillRect(-501,-501,1002,1002);
 })});
 const blueprint=billboard(root,bg,[0,0,-2.89],30,30);
 blueprint.castShadow=false;
 disc(plate,s.ebony,[0,0,-.34],5.29,.35,112);
 disc(plate,s.steel,[0,0,-.21],5.141,.24,112);
 disc(plate,s.ivory,[0,0,-.12],4.927,.214,112);
 hoop(plate,s.gold,[0,0,-.124],5.212,.108,112);
 hoop(plate,s.chrome,[0,0,-.073],4.998,.061,112);
 hoop(plate,s.ultramarine,[0,0,-.009],4.601,.032,112);
 for(let j=0;j<144;j++){
  const a=j*TAU/144;
  box(plate,j%18===0?s.lacquer:s.ebony,[4.774*cos(a),4.774*sin(a),0],[j%6===0?.244:.12,j%6===0?.032:.018,.021],0).rotation.z=a;
 }
 disc(plate,s.ebony,[0,0,.05],2.082,.168,96);
 disc(plate,s.gold,[0,0,.134],1.894,.13,96);
 disc(plate,s.ultramarine,[0,0,.163],1.765,.131,96);
 hoop(plate,cyan,[0,0,.23],1.417,.027,96);
 hoop(plate,s.ivory,[0,0,.23],.858,.019,96);
 for(let j=0;j<36;j++){
  const a=j*TAU/36;
  box(plate,j%3?lumen:s.canary,[1.584*cos(a),1.584*sin(a),.229],[j%3?.125:.228,j%3?.043:.088,.032],0).rotation.z=a;
 }
 const onsets=[343.844,344.124,344.625,344.932,345.285,345.621,346.031,346.377];
 const lead=createLens(s,root);
 const copies=onsets.map((_,j)=>{
  const a=j*PI/4,r=3.268;
  const o=group(track,cos(a)*r,sin(a)*r,0);
  disc(o,s.ebony,[0,0,-.07],1.089,.086);
  hoop(o,s.gold,[0,0,-.024],1.057,.054);
  disc(o,j%2?s.canary:s.ultramarine,[0,0,-.02],.92,.046);
  for(const k of [-1,1])box(o,s.chrome,[0,0,.031],[1.795,.04,.033],0).rotation.z=k*.785;
  hoop(o,s.ivory,[0,0,.019],.643,.034);
  const ball=dome(o,s.dotPaint.clone(),[0,0,.553],R,32);
  ball.userData.faceless=true; // Optical samples on the outer drum
  const lens=lead.root.clone();o.add(lens);
  return {lens,ball};
 });
 weld(plate);
 function draw(f:FrameState,ball:T.Mesh){
  const b=f.beat,k=b-341.392,start=smooth(341.392,342.29,b),orbit=smooth(343.722,346.777,b);
  const descend=smooth(347.776,350.63,b);
  const radial=.95*orbit+.23*k+descend*.807;
  updateCarriage(b);
  track.rotation.z=radial;
  plate.rotation.z=-.376*k;
  copies.forEach(({lens,ball},i)=>{
   const t=onsets[i],a=i*PI/4,scale=pop((b-t)/.598);
   lens.visible=ball.visible=b>t;
   const fly=out((b-t)/.381);
   ball.scale.setScalar(.001+.931*scale);ball.position.z=.553+.264*hit(b,t+.29);
   lens.scale.setScalar(.8*scale+.0001);
   lens.position.set((1-fly)*6*cos(a),(1-fly)*6*sin(a),1.56+.292*sin(i+k*3.68));
   lens.rotation.set(.151*cos(i+k),.156*sin(k-i),PI/2+a+(1-fly)*1.98+.263*sin(k*2.44));
  });
  // The central loupe stays in frame while the eight samples spin up.
  const spread=smooth(343.09,346.3,b),close=smooth(347.38,350.63,b);
  const distance=lerp(bedDepth,4.869,start)+7.68*spread-(12.549-labDepth)*close;
  const sweep=arc(ramp(341.392,350.63,b));
  const eye:XYZ=[-.32*distance*sweep*cos(k*.49),.19*distance*sweep*sin(k*.62),distance];
  const at:XYZ=[-.437*sweep*cos(k*.773),-.289*start-.635*spread+.924*close,0];
  const roll=-.109*sweep*cos(k*.516),fov=40+5.6*start-.78*close;
  const rush=.081+.14*arc(start)+.13*arc(close)+.106*smooth(350,350.63,b);
  const w=smooth(341.738,342.798,b);
  const p:XYZ=[0,0,0];
  lead.update(b);
  const mag=lead.root;
  mag.visible=w>0;
  mag.position.set(lerp(-4.346,eye[0]*.195,w),lerp(1.98,eye[1]*.195,w),1.241+.863*(1-w));
  mag.rotation.set(-eye[1]*.119,eye[0]*.153,1.733-k*.662-.835*sin(k*.98));
  mag.scale.setScalar(1.13+.085*sin(k*TAU)+.394*descend);
  ball.position.set(...p);
  s.aim(eye,at,fov,roll,.84+.029*smooth(350,350.63,b),rush,p);
  if(b>349){
    // The lens leaves its holder on the optical axis. The camera continues
    // into the bore, so the rim clears the frame before the carrier lets go.
    const fly=smooth(349,350.63,b);
    const axis=s.camera.getWorldDirection(new T.Vector3());
    mag.position.lerp(axis.multiplyScalar(1.34).add(s.camera.position),fly);
    const orientation=s.camera.quaternion.clone().multiply(
      new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),mag.rotation.z));
    mag.quaternion.slerp(orientation,fly);
  }
 }
 return {root,draw,loupe:lead.root};
}

// A cross section of the ceramic dot, with each layer mounted on an independent
// axis. The measuring jaws release it into the next shot at a prescribed speed.
function dissect(s:Studio){
 const root=group(s.world),core=group(root),mount=group(root),cage=group(root);
 const updateScope=collimator(root),readout=fingerprintReader(s,root);
 const cyan=flat('#72f8ff'),white=flat('#fff8da');
 const rings=Array.from({length:3},(_,j)=>{
  const g=group(mount);
  const r=1.291+j*.395;
  hoop(g,j===1?s.gold:s.chrome,[0,0,0],r,.054,96);
  hoop(g,j===1?cyan:white,[0,0,0],r-.071,.011,96);
  for(let i=0;i<42;i++){
   const a=i*TAU/42;
   box(g,i%6?s.gold:s.lacquer,[r*cos(a),r*sin(a),0],[i%6?.156:.227,i%6?.025:.097,.139],.009,1).rotation.z=a;
  }
  weld(g);return g;
 });
 const supports=Array.from({length:8},(_,i)=>{
  const a=i*PI/4;
  const wall=group(cage);
  box(wall,s.ultramarine,[0,4.08,0],[1.787,2.54,2.029],.151,2);
  box(wall,s.ebony,[0,3.387,.112],[1.963,1.117,2.217],.151,2);
  box(wall,s.ivory,[0,3.121,.218],[1.802,1.057,2.24],.167,2);
  for(const d of [-1,1]){
   box(wall,s.chrome,[d*.691,2.599,.688],[.281,.31,.758],.071,1);
   box(wall,i%2?cyan:s.canary,[d*.692,2.42,.687],[.202,.062,.645],.027,1);
   box(wall,s.ebony,[d*.667,3.373,1.337],[.124,.241,.032],0);
  }
  box(wall,s.ebony,[0,2.786,1.344],[.771,.181,.058],.028,1);
  box(wall,i%2?s.lacquer:s.canary,[0,2.785,1.379],[.693,.13,.032],.015,1);
  for(let j=-2;j<=2;j++)box(wall,s.ebony,[j*.131,3.194,1.341],[.064,.262,.041],.019,1);
  wall.rotation.z=a;
  weld(wall);
  return wall;
 });
 const pieces=Array.from({length:7},(_,i)=>{
  const cut=group(core);
  const a=Math.acos(1-2*i/7),z=Math.acos(1-2*(i+1)/7);
  mesh(cut,new T.SphereGeometry(R,80,12,0,TAU,a,z-a),s.dotPaint.clone());
  for(const [t,d] of [[a,1],[z,-1]]){
   if(t<.01||t>PI-.01)continue;
   const r=R*sin(t),y=R*cos(t);
   cylinder(cut,s.gold,[0,y,0],r,.008,72);
   cylinder(cut,s.ebony,[0,y+.006*d,0],r*.909,.008,72);
   cylinder(cut,i%2?s.canary:cyan,[0,y+.01*d,0],r*.497,.008,72);
   ring(cut,white,[0,y+.011*d,0],r*.703,.005,48,5);
  }
  return weld(cut);
 });
 const beam=group(root);
 hoop(beam,cyan,[0,0,0],.887,.015,64);
 hoop(beam,s.ivory,[0,0,0],.838,.017,64);
 const yAtEnd=(b:number)=>{
  const t=b-360;return -.401*t-.347*t*t;
 };
 function draw(f:FrameState,ball:T.Mesh){
  const b=f.beat,u=ramp(350.63,357.538,b),k=b-350.63;
  updateScope(b);
  const reading=readout(f);
  const explode=pop((b-351.341)/1.58)*(1-smooth(355.114,356.749,b));
  const release=smooth(356.72,358.889,b);
  const y=release*release*yAtEnd(b)+.137*arc(smooth(356.64,359.156,b));
  const p:XYZ=[0,y,0];
  core.visible=explode>.001;ball.visible=!core.visible;ball.position.set(...p);
  core.rotation.set(.391*explode*cos(k*1.211),.455*explode*sin(k*.71),explode*(k-.253)*.898);
  pieces.forEach((o,i)=>{
   const a=i*1.594+k*2.04;
   o.position.set(.235*explode*cos(a),(.246*(3-i)) * explode,.263*explode*sin(a));
   o.rotation.y=.323*i*k;
  });
  beam.visible=explode>.01;
  beam.rotation.x=PI/2+.295*sin(k*.874);
  beam.position.y=1.043*sin(k*2.44)*explode;
  beam.scale.setScalar(.931+.686*explode);
  cage.rotation.z=-.319*k-.937*u;
  const back=smooth(358.271,359.94,b)**2;
  cage.position.z=mount.position.z=-19*back;
  cage.scale.setScalar(1+back*11);
  mount.scale.setScalar(1+back*16);
  supports.forEach((o,i)=>{
   const l=explode*.506+.219*cos(i*PI+k*PI);
   o.position.set(-l*sin(i*PI/4),l*cos(i*PI/4),.241*sin(k*1.12+i*PI));
  });
  rings.forEach((o,i)=>{
   o.rotation.set(.322*sin(k*1.867+i)*explode,.54*cos(k*1.61+i)*explode,(-1)**i*k*(.79-i*.153));
   o.position.z=(1-i)*(.294+.281*cos(k+i));
  });
  const end=R*4.68/.72;
  // End on a 236px projected radius, then 435px/s down, at 1920x1080.
  const roll=.145*sin(k*.768)*(1-u);
  const r=lerp(lerp(labDepth,5.764,smooth(350.63,352.89,b))-1.537*smooth(353.18,356.641,b),end,release);
  const a=sin(PI*u)*.466*sin(k*.739);
  // Stop the lens down while both the report and its specimen are in view.
  const rush=(.187+.374*arc(u))*(1-release);
  s.aim([r*sin(a),r*.227*sin(k*.873)*(1-u),r*cos(a)],[0,0,0],lerp(44.82+explode*6.89,39,release),roll,.869-.717*reading,rush*(1-.91*reading),p);
 }
 return {root,draw};
}

export const createCounter:SetFactory=renderer=>{
 const s=new Studio(renderer);
 s.world.background=new T.Color('#ff9cb4');s.world.environmentIntensity=.68;
 s.key.position.set(-4,9,7.5);
 const board=playfield(s),bed=measure(s),lab=dissect(s);
 const ball=dome(s.world,s.dotPaint,[0,0,0],R,72);
 const lens=aperture(s,renderer,bed.loupe);
 function stage(which:typeof board|typeof bed|typeof lab){
   board.root.visible=which===board;
   bed.root.visible=which===bed;
   lab.root.visible=which===lab;
   (s.world.background as T.Color).set(which===board?'#ff9cb4':which===bed?'#1345ce':'#181066');
 }
 return {
  draw(f){
   const b=f.beat;
   ball.visible=true;
   lens.reset(ball);
   const end=smooth(356.784,359.491,b);
   s.world.environmentIntensity=lerp(.68,.52,end);s.key.position.set(-4,9+end,7.5-3.5*end);
   const inside=b>340.32&&b<341.392?bed:b>349&&b<350.63?lab:null;
   if(inside){
    stage(inside);
    inside.draw(f,ball);
    lens.capture(f,ball);
   }
   stage(b<341.392?board:b<350.63?bed:lab);
   (s.world.background as T.Color).lerp(new T.Color(.016,.05,.93),end);
   if(board.root.visible){
    const p=board.position(b);ball.position.set(...p);board.draw(f,p);
   }else if(bed.root.visible)bed.draw(f,ball);
   else lab.draw(f,ball);
   if(inside)lens.open(b,ball);
   s.draw(renderer,f);
  },
  dispose(){lens.dispose();s.dispose()}
 };
};
