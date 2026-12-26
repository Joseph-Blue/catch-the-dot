import {postage} from '../postage';
import * as T from 'three';
import type {FrameState} from '../../types';
import {beatAt,lyrics,frac,arc,lerp,pop,ramp,smooth,hash,clamp} from '../../time';
import {TypeCase} from '../keys/type';
import {group,box,weld,flat,mesh,dome,cylinder,Studio,TAU,PI,paint,texture} from '../vinyl/studio';
import {spark,bone} from '../../art/draw';

const lane=2.06, alpha=TAU/8;
const {sin,cos,exp,abs}=Math;

// A mechanical memory. Each syllable has its own escapement.
export function makeWheels(s:Studio){
 const base=group(s.world), stage=group(base),frame=group(stage);
 const type=new TypeCase(),casePaint=paint('#182ff7',.24,.18);
 const ice=flat('#97fffc'),bulb=flat('#fff6b1'),pulse=flat('#ff3524');
 const seal=postage(400), paper=seal.material, rubber=paint('#17152a',.46);
 const theta=(i:number)=>i*alpha;
 const col=[s.canary,s.ultramarine,s.lacquer,s.ebony,s.ivory,s.ultramarine,s.ivory,s.ebony];
 const side=[s.brass,s.steel,s.brass,s.steel,s.brass,s.chrome,s.brass,s.steel];
 const face=[s.ebony,s.ivory,s.ivory,s.canary,s.ultramarine,s.ivory,s.ebony,s.canary];
 const cut=['原则上','？！？','理论上','可不？','接住你','！？？','没问题','？？？'];
 const axle=(g:T.Group,m:T.Material,x:number,y:number,z:number,r:number,len:number,n=48)=>{
  const obj=cylinder(g,m,[x,y,z],r,len,n);obj.rotation.z=-PI/2;return obj;
 };
 const cap=(g:T.Group,m:T.Material,x:number,y:number,z:number,r:number,len:number,n=36)=>{
  const obj=cylinder(g,m,[x,y,z],r,len,n);obj.rotation.x=PI/2;return obj;
 };
 const rail=(x:number,y:number,z:number,w:number,h:number,d:number,m:T.Material,r=.04)=>box(frame,m,[x,y,z],[w,h,d],r);
 // Curved enamel housing and chrome lips
 rail(0,0,-1.3,8.75,6.2,2.4,casePaint,.49);
 rail(0,0,-.8,7.3,5,.9,rubber,.25);
 for(const side of [-1,1]){
   rail(3.66*side,0,.46,1.12,5.93,2.85,casePaint,.31);
   rail(3.61*side,0,1.79,.83,4.17,.32,s.chrome,.15);
   rail(3.61*side,0,1.93,.75,4.05,.21,s.ebony,.11);
   rail(3.61*side,0,2,.64,3.94,.14,s.canary,.095);
   rail(3.61*side,0,2.07,.51,3.67,.09,s.ebony,.08);
   for(let j=0;j<13;j++){
    const y=.245*(j-6);
    cap(frame,s.gold,side*3.61,y,2.133,.099,.064,20);
    dome(frame,j===6?pulse:bulb,[side*3.61,y,2.17],.079,12);
   }
   rail(0,side*2.55,.55,8.06,1.02,3.1,casePaint,.29);
   rail(0,side*2.23,1.83,6.12,.37,.45,s.chrome,.115);
   rail(0,side*2.19,2,6.04,.16,.17,s.gold,.069);
   rail(0,side*2.58,2.081,5.71,.42,.12,s.ebony,.066);
   for(let i=-27;i<=27;i++)rail(i*.098,side*2.58,2.157,.051,i%5===0?.26:.13,.038,abs(i)>20?pulse:ice,.008);
   for(const sign of [-1,1]){
    cap(frame,s.chrome,side*3.61,sign*2.52,2.11,.21,.103);
    cap(frame,s.brass,side*3.61,sign*2.52,2.19,.146,.09,6);
    rail(side*3.61,sign*2.52,2.24,.167,.035,.024,s.ebony,.006).rotation.z=sign*side*.47;
   }
   axle(frame,s.chrome,side*4.66,0,0,.37,1.3);
   axle(frame,s.gold,side*4.43,0,0,.67,.38);
   axle(frame,s.ebony,side*4.45,0,0,.6,.44);
   axle(frame,s.lacquer,side*5.27,0,0,1,.6,64);
   for(let i=-1;i<=1;i+=2)axle(frame,s.gold,side*5.27+i*.216,0,0,1.037,.04);
 }
 const pointer=group(stage,0,0,2.46);
 for(const sign of [-1,1]){
   const g=group(pointer,0,sign*1.055,0);
   const a=new T.ConeGeometry(.194,.33,3);
   if(sign>0)a.rotateZ(PI);
   mesh(g,a,s.lacquer);
   box(g,s.gold,[0,sign*.187,-.03],[.53,.104,.125],.04);
 }
 weld(pointer);
 weld(frame);
 const wheels=Array.from({length:3},(_,i)=>{
  const root=group(stage,lane*(i-1));
  axle(root,s.ebony,0,0,0,1.91,1.96,64);
  for(const q of [-1,1]){
   axle(root,s.chrome,q*.96,0,0,2.115,.078,64);
   axle(root,s.gold,q*.927,0,0,2.13,.036,64);
   for(let j=0;j<32;j++){
    const a=TAU*j/32;
    box(root,j%4?s.gold:s.lacquer,[q*.975,-2.111*sin(a),2.111*cos(a)],[.079,.2,.087],.014,1).rotation.x=a;
   }
  }
  const inscriptions=group(root);
  for(let j=0;j<8;j++){
   const segment=group(root),panel=group(inscriptions);
   const angle=-theta(j);
   segment.rotation.x=angle;panel.rotation.x=angle;
   box(segment,rubber,[0,0,1.946],[1.834,1.574,.213],.093);
   box(segment,side[j],[0,0,2.037],[1.796,1.548,.171],.087);
   box(segment,col[j],[0,0,2.083],[1.752,1.512,.164],.081);
   for(const u of [-1,1])for(const v of [-1,1]){
    cap(segment,s.chrome,.772*u,.633*v,2.164,.043,.049,10);
   }
   const ch=cut[j][i],k=j%2?1.01:1.24;
   // The same type matrices as the keyboard, pressed into metal slugs.
   const a=mesh(panel,type.glyph(ch),face[j],0,0,2.148);
   a.scale.set(k,k,.82);
   if(j%2)a.position.x=.028;
  }
  weld(root);
  return root;
 });
 const ball=dome(base,s.dotPaint,[0,0,0],.43,64);
 const lamp=dome(stage,s.canary,[0,0,0],.172,40);
 const rays=group(base);
 const radial=texture(512,c=>{
   c.fillStyle='#ffbd21';c.fillRect(0,0,1000,1000);
   for(let i=0;i<40;i++){
    c.fillStyle='#ffcf3b';c.beginPath();c.moveTo(500,500);
    c.arc(500,500,720,TAU*i/40,TAU*(i+.54)/40);
    c.closePath();c.fill()
   }
   for(let j=0;j<120;j++)spark(c,1000*hash(j*3),1000*hash(j*3+1),5+10*hash(j*3+2),bone);
 });
 const edge=new T.Plane(new T.Vector3(0,1,0));
 const backdrop=mesh(rays,new T.PlaneGeometry(87,87),new T.MeshBasicMaterial({map:radial,clippingPlanes:[edge]}),0,0,-12);
 backdrop.castShadow=false;backdrop.receiveShadow=false;
 // A quick card wipe from the previous press, always aligned to the camera.
 const sheet=mesh(base,new T.PlaneGeometry(2.1,1.34),paper);
 sheet.castShadow=false;sheet.receiveShadow=false;
 const seq=lyrics[49].words.map(([t])=>beatAt(t));
 function draw(f:FrameState,withdraw=0){
  const b=f.beat,dt=b-400;
  const blink=seq.reduce((a,t)=>a+exp(-7*abs(b-t)),0),kick=clamp(blink*.6+f.kick*.47);
  const returnLever=smooth(1.44,1.93,dt);
  for(const [i,w] of wheels.entries()){
   const start=seq[i],finish=seq[i+3],wait=clamp((b-start+.62)/.86);
   const jump=pop((b-finish+.39)/.66);
   w.rotation.x=(-4+4*pop(wait)+2*jump)*alpha;
   w.position.z=.156*exp(-7*Math.min(abs(b-finish),abs(b-start)));
  }
  const move=ramp(seq[0],seq[2],b)-returnLever+ramp(seq[3],seq[5],b);
  pointer.position.x=lerp(-lane,lane,move);
  pointer.scale.setScalar(1+.19*kick);
  // Rebound off the last pointer and drop down the seam between 论 and 上.
  // This leaves the type readable and lands on the first printing stroke.
  const returnBall=smooth(3.03,3.72,dt);
  const x=lerp(lerp(-3.04,3.06,ramp(.03,3.97,dt)),1.04,returnBall);
  const drop=ramp(3.29,4,dt);
  const hop=.37*smooth(2.63,3.24,dt)*(1-smooth(3.37,3.83,dt));
  ball.position.set(x,1.29+.236*arc(frac(dt))-2.2*drop**1.45,2.72+hop);
  ball.scale.set(1+.14*kick,1-.11*kick,1);
  lamp.position.set(pointer.position.x,-1.51,2.6);
  rays.rotation.z=dt*.087;
  // Hinge the whole escapement back at its upper chrome rail. As the
  // lower rail lifts it opens a matching slit in the sunburst behind it.
  const angle=stage.rotation.x=1.43*withdraw,c=cos(angle),v=sin(angle);
  stage.position.set(0,3.2*(1-c)+2.17*v+3.41*withdraw*withdraw,2.17*(1-c)-3.2*v);
  // No reverse angle on the second trip of the escapement.
  const dolly=smooth(-.18,4.27,dt);
  s.aim([lerp(-1.83,.83,dolly),lerp(-.19,.53,dolly),lerp(8.13,9.45,dolly)],
    [lerp(-.56,.06,dolly),lerp(.085,-.09,dolly),2.1],41,lerp(-.048,.018,dolly),1.12,0);
  const eye=s.camera.position,y=stage.position.y-3.1*c-2.1*v,z=stage.position.z-3.1*v+2.1*c;
  edge.constant=-eye.y-(y-eye.y)*(eye.z-backdrop.position.z)/(eye.z-z);
  sheet.visible=dt<.48;
  if(sheet.visible){
   seal.update(b);
   const pos=smooth(.014,.46,dt);
   sheet.quaternion.copy(s.camera.quaternion);
   sheet.rotation.z=-.05+.52*pos;
   sheet.position.set(-1.54*pos,1.12*pos,-1).applyQuaternion(s.camera.quaternion).add(s.camera.position);
  }
 }
 return {base,draw,ball};
}
