import * as T from 'three';
import type {SetFactory} from '../../types';
import {arc,hash,lerp,pop,ramp,smooth} from '../../time';
import {XYZ,Studio,PI,TAU,V,box,cylinder,dome,group,mesh,paint,print,ring,texture,tube,turn,weld,lerp3} from '../vinyl/studio';
import {sky,palette,city,storey,seat} from '../tower/world';
import {crane} from '../tower/crane';
import {gala} from './gala';

const {sin,cos,exp}=Math;
const strikes=[100.6,102.03,103.88,105.43,106.75];
const pitch=4.87;
const hit=(b:number,d:number)=>b<d?0:exp(-7.5*(b-d));
const feed=(b:number)=>strikes.slice(1).reduce((x,d,i)=>x+smooth(strikes[i]+.23,d-.28,b),0);
const blue='#1934ed',red='#f42a18',paper='#fff5ce';

function star(sides:number,inset:number,height:number,round:number){
 const p=new T.Shape();
 for(let j=0;j<2*sides;j++){
  const r=j%2?inset:1,a=j*PI/sides+PI/2;
  if(j)p.lineTo(r*cos(a),r*sin(a));else p.moveTo(0,1)
 }
 p.closePath();
 return new T.ExtrudeGeometry(p,{depth:height,bevelSegments:3,bevelThickness:round,bevelSize:round});
}
function ticket(){
 return texture(1024,c=>{
  c.fillStyle='#fffae6';c.fillRect(0,0,1000,1000);
  c.lineWidth=4;c.strokeStyle='#373ad4';
  c.beginPath();c.roundRect(55,45,890,910,54);c.stroke();
  c.fillStyle=blue;
  c.beginPath();c.roundRect(87,89,140,103,20);c.fill();
  c.fillStyle=paper;
  c.beginPath();c.moveTo(117,112);c.lineTo(201,122);c.lineTo(136,173);c.lineTo(145,142);c.lineTo(180,127);c.lineTo(140,132);c.fill();
  c.fillStyle=blue;c.font='900 49px sans-serif';c.fillText('REPLY',249,156);
  for(let i=0;i<3;i++){c.beginPath();c.arc(807+40*i,131,14,0,TAU);c.fill()}
  c.fillStyle='#d9dff4';
  for(let i=0;i<7;i++){
   const y=269+78*i;
   c.fillRect(107,y,25,25);c.fillRect(157,y+4,(i%3===2)?433:728,17);
  }
  c.fillStyle=blue;
  for(let i=0;i<34;i++)c.fillRect(96+i*9,838,i%4===0?7:2+hash(i)*3,64);
  for(let i=0;i<3;i++)c.fillRect(479+i*146,874,122,6);
  c.fillStyle='#e0513c';c.fillRect(820,856,80,30)
 })
}
function inkStamp(){
 return texture(1024,c=>{
  c.translate(500,500);
  c.fillStyle='#fffae6';c.strokeStyle=red;
  c.beginPath();c.arc(0,0,449,0,TAU);c.fill();c.lineWidth=39;c.stroke();
  c.beginPath();c.arc(0,0,392,0,TAU);c.lineWidth=8;c.stroke();
  c.save();c.fillStyle=red;
  for(let i=-9;i<10;i++){
   const a=i*.194; const r=i%2===0?13:8;
   c.beginPath();c.arc(336*sin(a),-336*cos(a),r,0,TAU);c.fill()
  }
  c.fillStyle=red;
  c.beginPath();c.moveTo(-285,-13);c.lineTo(-211,-51);c.lineTo(-86,39);c.quadraticCurveTo(116,-188,305,-200);c.quadraticCurveTo(85,-82,-65,166);c.lineTo(-122,166);c.closePath();c.fill();
  c.font='900 95px sans-serif';c.textAlign='center';c.fillText('Y E S',0,292);
  c.restore();
  c.globalCompositeOperation='destination-out';
  for(let j=0;j<850;j++)c.fillRect(hash(j)*1000-500,hash(j+495)*1000-500,hash(j+222)*7,hash(j+52)*4)
 })
}
function station(s:Studio,g:T.Group){
 const frame=group(g);
 const mint=paint('#57dfca'),navy=paint('#1d235e');
 const stripe=paint('#ffefb6');
 box(frame,navy,[0,-.59,0],[35,.94,5.87],.24);
 box(frame,s.ultramarine,[0,-.64,0],[35,.57,6.04],.23);
 box(frame,s.ebony,[0,-.08,0],[35,.11,5.59],.05);
 for(const d of [-1,1]){
  const z=d*2.66;
  box(frame,s.canary,[0,-.01,z],[35,.36,.44],.129);
  box(frame,s.chrome,[0,.178,z-.16*d],[35,.18,.23],.082);
  box(frame,s.lacquer,[0,-.315,z+.36*d],[35,.068,.08],.026);
  for(let k=-14;k<=14;k++){
   const x=1.18*k;
   cylinder(frame,navy,[x,.171,z+.086*d],.09,.052,12);
   box(frame,s.chrome,[x,.201,z+.086*d],[.12,.015,.033],0).rotation.y=k*.38;
   box(frame,k%3?s.ivory:mint,[x+.57,.172,z+.063*d],[.55,.021,.121],.009);
   for(let j=0;j<3;j++)box(frame,stripe,[x+j*.193,-.62,z+.35*d],[.104,.255,.04],0).rotation.z=-.41;
  }
  const post=group(frame,d*4.18,0,-3.59);
  cylinder(post,s.ultramarine,[0,-.71,0],.85,5.61);
  cylinder(post,s.chrome,[0,2.12,0],.85,.19);
  cylinder(post,s.canary,[0,2.34,0],.72,.38);
  dome(post,s.gold,[0,2.49,0],.218);
  for(let j=0;j<3;j++)ring(post,s.ivory,[0,1.77-j*.26,0],.846,.04,28,7);
 }
 const celebrate=gala(s,g);
 box(frame,mint,[0,-5.64,0],[56,1,38],.22);
 for(let i=0;i<18;i++)box(frame,i%3?s.ultramarine:s.canary,[(i-8.5)*2.96,-5.11,0],[.21,.042,32],0).rotation.y=.46;
 weld(frame);
 const unprinted=print(ticket()),imprint=print(inkStamp());
 imprint.alphaTest=.49;
 const cards=Array.from({length:11},(_,i)=>{
  const sheet=group(g);
  box(sheet,s.ivory,[0,.009,0],[4.58,.086,4.58],.039);
  mesh(sheet,new T.PlaneGeometry(4.532,4.532).rotateX(-PI/2),unprinted,0,.055,0);
  const mark=mesh(sheet,new T.PlaneGeometry(3.04,3.04).rotateX(-PI/2),imprint,0,.063,0);
  mark.rotation.y=(hash(i)-.5)*.5;
  return {sheet,mark,index:i-3}
 });
 const head=group(g),hammer=group(head);
 cylinder(hammer,navy,[0,.15,0],1.48,.16);
 cylinder(hammer,s.lacquer,[0,.25,0],1.51,.105);
 cylinder(hammer,s.chrome,[0,.365,0],1.59,.15);
 cylinder(hammer,s.canary,[0,.51,0],1.64,.23);
 ring(hammer,s.gold,[0,.606,0],1.51,.089);
 for(let i=0;i<32;i++){
  const a=TAU*i/32;
  box(hammer,navy,[sin(a)*1.634,.512,cos(a)*1.634],[.157,.164,.032],.013).rotation.set(0,a,-.38,'YXZ')
 }
 turn(hammer,s.ultramarine,0,0,[[1.535,.584],[1.523,.682],[1.34,.763],[.946,.793],[.726,.938],[.59,1.083],[.56,1.371],[0,1.373]]);
 ring(hammer,s.chrome,[0,.776,0],1.194,.033);
 ring(hammer,s.gold,[0,1.146,0],.59,.077);
 for(let k=0;k<8;k++){
  const a=k*PI/4;
  cylinder(hammer,s.steel,[1.374*cos(a),.771,1.374*sin(a)],.084,.067,6);
 }
 weld(hammer);
 const shaft=cylinder(head,s.chrome,[0,0,0],.329,1);
 const spring=group(head,0,1.285);
 tube(spring,s.gold,Array.from({length:61},(_,i)=>[.529*sin(i*PI/6),i/60,.529*cos(i*PI/6)] as XYZ),.075,120,10);
 const knob=group(head);
 cylinder(knob,s.ebony,[0,-.611,0],.643,.129);
 ring(knob,s.canary,[0,-.556,0],.618,.075);
 dome(knob,s.dotPaint.clone(),[0,0,0],.866,64);
 ring(knob,s.chrome,[0,.032,0],.868,.045).rotation.z=.41;
 // The previous shot's gold field is the tiny inlaid star on the handle.
 const opening=group(knob,0,0,.813);
 cylinder(opening,s.gold,[0,0,0],.567,.197).rotation.x=PI/2;
 ring(opening,s.canary,[0,0,.102],.529,.034).rotation.x=PI/2;
 cylinder(opening,navy,[0,0,.096],.505,.028).rotation.x=PI/2;
 const cap=mesh(opening,star(5,.52,.03,.017),new T.MeshBasicMaterial({color:"#ffdf30"}),0,0,.119);
 cap.scale.setScalar(.429);
 const rise=(b:number)=>Math.min(...strikes.map(d=>b<d?1-smooth(d-.467,d,b):smooth(d+.103,d+.525,b)));
 return (b:number)=>{
  celebrate(b);
  const v=feed(b);
  cards.forEach(({sheet,mark,index})=>{
   sheet.position.x=(v-index)*pitch;sheet.visible=Math.abs(sheet.position.x)<16;
   mark.visible=(index<0||b>=strikes[index]);
  });
  const lift=rise(b),punch=strikes.reduce((sum,d)=>sum+hit(b,d),0);
  const extension=lift*1.1+.28+.24*sin(b*6)*lift;
  shaft.position.y=1.27+extension*.5;shaft.scale.y=extension+.2;
  spring.scale.y=extension;
  knob.position.y=extension+1.91;
  knob.rotation.y=PI*smooth(100.12,101.28,b)+.35*sin(b*2.36)*smooth(101.28,102,b)-(b-100)*.59;
  head.visible=b<107.69;
  head.position.y=lift*1.82+smooth(106.91,107.69,b)*10;
  head.rotation.y=(b-100)*.59+.24*punch;
  head.scale.set(1+.056*punch,1-.083*punch,1+.056*punch);
  const orb=knob.getWorldPosition(V(0,0,0));

  return {orb,punch}
 }
}
const release=111.62;
function prize(s:Studio,g:T.Group){
 const assembly=group(g);
 const rim=group(assembly),inner=group(assembly),wings=group(assembly);
 const tangerine=paint('#ff7c00',.2,.4);
 const ruffle=star(22,.82,.123,.026);
 const five=star(5,.54,.093,.032);
 mesh(rim,ruffle,s.ultramarine).scale.set(1.373,1.373,1);
 mesh(rim,ruffle,s.gold,0,0,.131).scale.set(1.208,1.208,1);
 for(let i=0;i<36;i++){
  const a=i*PI/18;
  box(rim,s.ivory,[1.01*cos(a),1.01*sin(a),.272],[.146,.032,.036],.009,1).rotation.z=a;
 }
 cylinder(rim,s.lacquer,[0,0,.305],.926,.116).rotation.x=PI/2;
 ring(rim,s.gold,[0,0,.34],.924,.055).rotation.x=PI/2;
 ring(rim,s.ivory,[0,0,.36],.807,.018).rotation.x=PI/2;
 mesh(inner,five,tangerine,0,0,.405).scale.set(1.1,1.1,1);
 mesh(inner,five,s.canary,0,0,.515).scale.set(.97,.97,1);
 ring(inner,s.gold,[0,0,.672],.437,.067).rotation.x=PI/2;
 ring(inner,s.ivory,[0,0,.706],.386,.029).rotation.x=PI/2;
 for(const d of [-1,1]){
  const ribbon=group(wings,d*.48,-.37,-.077);ribbon.rotation.z=d*.34;
  const p=new T.Shape();p.moveTo(-.39,.13);p.lineTo(.39,.13);p.lineTo(.39,-1.67);p.lineTo(0,-1.39);p.lineTo(-.39,-1.67);p.closePath();
  const tail=new T.ExtrudeGeometry(p,{depth:.09,bevelSegments:2,bevelSize:.023,bevelThickness:.021});
  mesh(ribbon,tail,s.lacquer);
  mesh(ribbon,tail,s.ivory,0,.025,.012).scale.set(.69,.93,1);
  mesh(ribbon,tail,s.ultramarine,0,.026,.029).scale.set(.47,.93,1);
 }
 weld(inner);weld(rim);weld(wings);
 const nub=dome(assembly,s.dotPaint,[0,0,.763],.38);
 const extras=Array.from({length:6},(_,i)=>{
  const g1=group(g);
  mesh(g1,five,tangerine);
  mesh(g1,five,s.canary,0,0,.097).scale.set(.83,.83,.75);
  return g1
 });
 const trail=Array.from({length:62},(_,i)=>{
  const geo=i%3?new T.BoxGeometry(.12,.31,.034):five;
  return mesh(g,geo,[s.canary,s.ivory,s.lacquer,s.chrome,s.gold,s.ultramarine][i%6])
 });
 return (b:number)=>{
  const a=smooth(107.67,109.18,b),bounce=pop((b-107.67)/1.13),launch=smooth(110.46,release,b);
  nub.visible=b<release;
  assembly.visible=b>=107.67;
  assembly.position.set(-.51*a+.66*launch,.077+3.33*a+.195*sin((b-108.7)*2.7)*a*(1-launch)+launch*1.36,.06+.71*a);
  assembly.rotation.set(-PI*.5*(1-a),.19*sin((b-108.31)*2.3)*a*(1-launch),-.42*(1-a)+.085*sin(b*2.4)*(1-launch));
  assembly.scale.setScalar(.01+1.355*bounce+.18*hit(b,108.68)+.229*hit(b,110.15));
  rim.rotation.z=-b*.44;inner.rotation.z=.087*sin(b*2);
  wings.scale.y=.01+pop((b-108.43)/.72);
  extras.forEach((o,i)=>{
   const d=108.22+i*.31,t=b-d,v=pop(t/.47)*(1-smooth(110.86,111.69,b));
   const dir=i%2?1:-1;
   const offset=((i>>1)-1)*1.67;
   o.visible=v>0;
   o.scale.setScalar(.561*v);
   o.position.set(dir*(3.33+.29*cos(t*3.3)-offset*offset*.083)*v,3.61+offset+.27*sin(b*4+i),.112+.519*cos(t*5.44));
   o.rotation.set(.23*sin(t*4.1),.537*cos(t*4.2)+TAU*pop(t/.68),.36*sin(t*3.41))
  });
  trail.forEach((o,i)=>{
   const beat=b<107.6?(strikes.findLast(d=>b>=d)??97):108.55+.813*(i%3);
   const lifespan=b<107.6?.861:2.154;
   const p=ramp(beat,beat+lifespan,b);
   const t=TAU*hash(i);
   const d=(1-(1-p)**2)*(1.56+hash(94+i)*4.63);
   const fall=1.75*p*p;
   o.visible=p>0&&p<1;
   const burst=(i%3?.821:.166)*arc(p)**.5;
   o.scale.setScalar(burst);
   if(b<107.6)o.position.set((feed(b)-feed(beat))*pitch+(d+1.04)*cos(t),.11+(1+hash(i+44))*arc(p),d*sin(t));
   else o.position.set((d+.91)*cos(t),3.54+d*sin(t)-fall,1+hash(i+7)*3*p);
   o.rotation.set(i+p*5,t+p*8,5*p)
  });
  return nub.getWorldPosition(V(0,0,0)).toArray() as XYZ
 }
}
function catchAtCrane(s:Studio,g:T.Group,m:ReturnType<typeof palette>){
 const holder=group(g,0,-1.41);
 const hook=crane(holder,m,false),town=city(holder,m,false);
 const floors=Array.from({length:7},(_,i)=>storey(holder,m,i,false));
 const ball=dome(g,s.dotPaint,[0,0,0],.351,48);
 const clouds=Array.from({length:14},(_,i)=>{
  const puff=group(g);
  for(let j=0;j<5;j++)dome(puff,m.white,[(j-2)*.82,.18*cos(j),.15*sin(j)],.47+.69*sin(PI*j/4),16).scale.y=.76;
  weld(puff);
  puff.children.forEach(o=>o.castShadow=false);return puff
 });
 const pos=V(0,0,0);
 return (b:number,origin:XYZ)=>{
  holder.visible=b>114.82;
  const v=Math.max(119.63,b);
  town(b);
  floors.forEach((o,i)=>{
   const swing=-sin((121.34-v)*1.743);
   o.position.set(i===2?2.75*swing:0,seat(i)+(i===2?4.02:0),0);
   o.rotation.z=i===2?.154*swing:0;
   o.rotation.y=.024*sin(i*2)+.09*o.rotation.z;
   o.visible=i>=2;
   if(i===2)hook.draw(o.position.x,o.position.y+2.445,swing,1.663,o.rotation.z,1)
  });
  hook.hold.getWorldPosition(pos);
  // The red cabochon rises out of the brooch. Stay on this side of the
  // conveyor and keep the crane on camera-right all the way to the catch.
  const lift=smooth(release,115.67,b),p=ramp(115.39,120,b);
  const flight=smooth(115.39,119.357,b),drop=smooth(117.024,119.27,b);
  const x=lerp(origin[0],pos.x-1.2*(1-flight),lift);
  const y=lerp(origin[1],pos.y+9.41*(1-drop)+1.77*arc(flight),lift);
  const z=lerp(origin[2],(1-smooth(118.89,119.64,b))*(2.06+.285*cos(p*6.232)),lift);
  ball.position.set(x,y,z);
  ball.scale.setScalar(lerp(.38*1.365/.351,1,lift));
  const focus:XYZ=[x,y,z];
  const end=smooth(117.96,120,b);
  const roll=.12*arc(p)*(1-flight)-.166*end;
  const to:XYZ=lerp3(focus,[-1.71,-.96,0],end);
  to[1]-=.34*arc(lift);
  const az=lerp(.18,-.41,smooth(115.39,119.69,b));
  const dist=lerp(3.58,1.82,lift)+1.299*flight+7.191*end;
  const h=lerp(.24,-.69,lift)+1.82*arc(p)+2.13*end;
  const eye:XYZ=[to[0]+dist*sin(az),to[1]+h,to[2]+dist*cos(az)];
  clouds.forEach((o,i)=>{
   const d=i%2?1:-1;
   o.position.set(d*(2.31+hash(i)*4.21),10.54-i*.75,-3.72+hash(i+142)*5.9-4.5*(1-smooth(114.63,116.72,b)));
   o.scale.setScalar(smooth(111.83,113.71,b)*(1-smooth(117.7,119.65,b))*(.41+hash(72+i)*.52));
   o.visible=b>111.83&&b<119.65;
  });
  s.aim(eye,to,46+2*lift-3*end,roll,1.03+.31*lift,.052*(1-flight),focus)
 }
}
export const createAffirm:SetFactory=renderer=>{
 const s=new Studio(renderer);
 const main=group(s.world),citySet=group(s.world);
 const m=palette(s),background=sky(s.world,m);
 const machine=station(s,main),award=prize(s,main);
 const catchBall=catchAtCrane(s,citySet,m);
 const origin=award(release);
 const fog=new T.FogExp2('#c3efff',.018);
 const daylight=V(-5.4,8.3,7.32);
 Object.assign(s.key.shadow.camera,{left:-9,right:9,top:9,bottom:-9,near:.05,far:52});s.key.shadow.camera.updateProjectionMatrix();
 return {
  draw(f){
   const b=f.beat;
   const up=smooth(release,114.7,b);
   main.visible=b<114.7;main.position.y=-10*up;
   citySet.visible=b>=release;
   fog.density=.018*up;s.world.fog=citySet.visible?fog:null;
   s.world.environmentIntensity=.58-.04*up;
   s.key.position.copy(daylight);
   background(b,0,1-smooth(106.28,110.25,b));
   const {orb,punch}=machine(b);
   const nub=award(b);
   if(citySet.visible)catchBall(b,origin);
   else{
    let eye:XYZ,to:XYZ,focus:XYZ|undefined;
    let roll=0,fov=47,blur=1.17;
    if(b<107.69){
     // Single, unbroken dolly from the inlaid star to the last stamped sheet.
     // Let the piston and the indexing of the tickets carry the beat.
     const wide=smooth(100.02,101.2,b);
     const approach=smooth(101,105.7,b),macro=smooth(105.85,107.69,b);
     const angle=.043*wide-.21*approach+.127*macro;
     const rail=1.21*approach*(1-macro);
     const depth=1.056+7.31*wide-1.95*approach-3.41*macro;
     eye=[rail+depth*sin(angle),lerp(orb.y,3.67,wide)+2.41*approach-.43*macro,depth*cos(angle)];
     to=[rail,lerp(orb.y,2.12,wide)-1.33*approach-.64*macro,0];
     roll=-.045*wide+.066*approach-.021*macro;
     fov=47+3*wide-4*approach-9*macro;
     blur=.59+.51*approach;
    }else{
     const q=smooth(107.69,109.34,b),z=smooth(110.23,release,b);
     const lift=lerp3([3.006*sin(-.04),5.65,3.006*cos(-.04)],[-1.18,3.68,8.15],q);
     const close:XYZ=[origin[0]+3.58*sin(.18),origin[1]+.24,origin[2]+3.58*cos(.18)];
     eye=lerp3(lift,close,z);
     to=lerp3([-.45*q,.15+3.08*q,.76*q],origin,z);
     focus=nub;
     fov=37+9*q;blur=1.1-.07*q;
    }
    s.aim(eye,to,fov-.22*punch,roll,blur,.045*punch,focus)
   }
   s.draw(renderer,f)
  },dispose(){s.dispose()}
 }
}
