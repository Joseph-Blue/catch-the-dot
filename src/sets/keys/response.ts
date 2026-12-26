import {sendFlight} from './message';
import {keyContacts} from '../../acting/keys';
import {consoleEdges} from './props';
import {jumperRadius,signals} from './signal';
import * as T from 'three';
import type {FrameState} from '../../types';
import {TAU,lerp,hash,clamp,ramp,frac,smooth,pop,arc,cue,out} from '../../time';
import {group,mesh,paint,box,weld,Studio,XYZ,flat,ink,texture,dome,cylinder,ring,lerp3} from '../vinyl/studio';
import {TypeCase} from './type';
import {mark} from './brand';
import {plain} from '../../art/draw';
const {cos,sin,PI}=Math;

function badge(parent:T.Group,bg:string,fg:string,w:number){
 const map=texture(768,c=>{
   c.fillStyle=bg;c.fillRect(0,0,1000,1000);c.scale(1,6);
   mark(c,1000/6,bg===ink?'white':'black');
   plain(c,'CODEX AGENT',571,82,116,fg,'mono');
 },128);
 const plate=group(parent);
 mesh(plate,new T.PlaneGeometry(w,w/6),new T.MeshBasicMaterial({map}),0,0,.075);
 box(plate,paint(bg),[0,0,0],[w+.12,w/6+.07,.14],.064,3);
 return plate;
}
function die(shape:T.Shape,d=.16,r=.04){
 return new T.ExtrudeGeometry(shape,{bevelEnabled:true,bevelSegments:4,steps:1,curveSegments:12,depth:d,bevelThickness:r,bevelSize:r});
}
function glint(){
 const shape=new T.Shape();
 shape.moveTo(1,0);
 for(let i=0;i<4;i++){
  const a=i*PI/2,b=(i+1)*PI/2;
  shape.bezierCurveTo(.29*cos(a),.29*sin(a),.29*cos(b),.29*sin(b),cos(b),sin(b));
 }
 return die(shape,.085,.014)
}
function chat(w:number,l:number){
 const shape=new T.Shape(),h=1.18,r=.596;
 shape.moveTo(-w+r,-h);
 if(l===1){shape.lineTo(-w+.96,-h);shape.lineTo(-w+.61,-h-.5);shape.lineTo(-w+1.91,-h)}
 if(l===-1){shape.lineTo(w-1.99,-h);shape.lineTo(w-.67,-h-.46);shape.lineTo(w-.93,-h)}
 shape.lineTo(w-r,-h);shape.absarc(w-r,-h+r,r,-PI/2,0,false);
 shape.lineTo(w,h-r);shape.absarc(w-r,h-r,r,0,PI/2,false);
 shape.lineTo(-w+r,h);shape.absarc(-w+r,h-r,r,PI/2,PI,false);
 shape.lineTo(-w,-h+r);shape.absarc(-w+r,-h+r,r,PI,1.5*PI,false);
 return die(shape,.35,.094)
}
// Both shots follow the same world-space jump. The reply board turns
// away underneath Dot while the red lamp rises to meet the landing.
const replyRadius=.528;
function toLights(ball:T.Mesh,b:number,radius:number){
 if(b<=8.09||b>=8.943)return;
 const u=ramp(8.09,8.943,b),blend=smooth(8.09,8.43,b);
 const fall=smooth(8.5,8.943,b);
 const target=new T.Vector3(
  -2.18+(.52+3.5*u)*(1-u),
  -.96+1.49*u+7.05*u*(1-u),
  .66+1.62*(1-fall)
 );
 ball.position.lerp(ball.parent!.worldToLocal(target),blend);
 ball.scale.setScalar(lerp(1,lerp(.675,jumperRadius,fall)/radius,blend));
}
function response(s:Studio,type:TypeCase){
 const stage=group(s.world),set=group(stage);
 const royal=paint('#1927b4',.29),lemon=paint('#ffdc30',.185),cyan=paint('#3dfaec'),grape=paint('#140a63');
 const shape=glint();
 const beams=group(set);
 for(let i=0;i<38;i++){
  const a=i/38*TAU,l=lerp(2.8,7,hash(i)),r=6.28+l*.5;
  const stripe=box(beams,i%4===0?cyan:i%2?royal:s.ultramarine,[cos(a)*r,sin(a)*r,-1.65],[l,i%3?.115:.45,.12],.047);
  stripe.rotation.z=a;
 }
 weld(beams);
 const burst=Array.from({length:28},(_,i)=>{
  const o=mesh(set,shape,[s.canary,s.chrome,s.ivory,cyan][i%4]);
  return o
 });
 const bezel=group(set);
 for(let i=0;i<4;i++){
  const radius=4.98+i*.253;
  const frame=ring(bezel,[s.chrome,s.lacquer,s.gold,s.chrome][i],[0,0,-1.23],radius,i===1?.139:.051,120,12);
  frame.rotation.x=PI/2;
 }
 for(let i=0;i<60;i++){
  const a=i/60*TAU;
  box(bezel,i%5===0?s.canary:s.ivory,[cos(a)*4.78,sin(a)*4.78,-1.23],[i%5===0?.23:.1,.052,.04],.016).rotation.z=a;
 }
 weld(bezel);
 const finish=royal.clone(),panel=box(set,finish,[0,0,-2.28],[40,22,.5],0);
 const response=['当然可以','好问题'].map((txt,j)=>{
  const root=group(set),width=j?3.33:4.15;
  const balloon=chat(width,j?-1:1);
  mesh(root,balloon,grape,.064,-.107,-.6);
  mesh(root,balloon,j?s.ivory:lemon,0,0,-.419);
  const line=type.line(root,txt,j?s.lacquer:royal,j?s.brass:s.ebony);
  line.root.position.set(-.03,0,.012);
  line.root.scale.setScalar(1.69);
  return {root,line};
 });
 const logo=badge(response[0].root,ink,'#8ef9f8',3.25);
 logo.position.set(-1.95,1.42,.15);
 const ball=dome(set,s.dotPaint,[0,0,0],replyRadius,64);
 const cursor=box(response[0].root,cyan,[0,0,0],[.208,1.46,.19],.033);
 function draw(f:FrameState){
  const {beat:b,t,kick}=f;
  const step=smooth(5.2,6.21,b),exit=smooth(8.09,8.65,b);
  const open=ramp(3.8,4.76,b);
  // The two chat bubbles part to reveal the physical three-dot console.
  // Move both camera rigs to the same axis while the red dot is airborne.
  const reveal=smooth(7.98,8.61,b);
  stage.position.set(-.02*reveal,.47*reveal,1.42*reveal);
  finish.color.lerpColors(royal.color,s.ultramarine.color,smooth(8.03,8.29,b));
  panel.position.z=-2.28-5*reveal;
  bezel.scale.set(1+1.8*reveal,1+1.8*reveal,1);
  beams.scale.copy(bezel.scale);
  beams.rotation.z=.84-.44*b;
  bezel.rotation.z=b*.34;
  set.rotation.z=.035*sin(2.76*b)+exit*.41;
  for(const [i,o] of burst.entries()){
   const a=i/28*TAU+.2*b,r=lerp(4.11,7.6,frac(hash(i+12)+b*.281))*(1+2.1*reveal);
   o.position.set(cos(a)*r,sin(a)*r*.86,-.64+sin(4*a)*.39);
   o.rotation.set(.22*sin(a),.35*cos(b+i),a*2+.73*b);
   o.scale.setScalar((.088+hash(i+263)*.534)*(.8+.35*sin(7*b+i)));
  }
  response.forEach(({root,line},j)=>{
   const time=cue(0,j?4:0)-.115,appear=ramp(time,time+.29,t);
   root.visible=appear>0;
   const bounce=arc(appear),x=j?1.29:-1.05,y=j?-1.33:1.2;
   root.scale.setScalar(.28+.72*pop(appear)+.042*bounce);
   root.rotation.set(-.04-.16*bounce,(j?-.17:.16)*(1.4-step*.66)-.45*bounce,(j?.128:.091)+sin(3*b+j)*.032+.16*bounce);
   root.position.set(x+(j?6:-4)*(1-pop(appear)),y-.35*bounce+.052*sin(b*4)+(j?-1:1)*6.7*reveal,j?.43:-.21);
   line.chars.forEach((c,i)=>{
    const on=cue(0,(j?4:0)+i),v=ramp(on-.091,on+.099,t),fall=ramp(on,on+.22,t);
    const swell=arc(fall);
    c.visible=v>0;
    c.rotation.set((1-v)*1.31,0,.084*swell*(i%2?-1:1));
    c.scale.setScalar(.07+pop(v)*.925+.081*swell);
    c.position.y=.044*swell;
    c.position.z=.119*swell;
   });
  });
  const path=frac((b-4)*2),count=clamp(Math.floor((b-4+.15)*2),0,3);
  cursor.visible=b<5.34;
  cursor.position.set(1.69*(count-.957),-.05,.23);
  cursor.scale.y=.7+.3*arc(path);
  const hop=ramp(5.64,6.72,b),shift=ramp(7.64,8.65,b);
  ball.position.set(3.26-6.65*smooth(0,1,hop)+shift*3.58,2-hop*3.55-arc(hop)*2.7+arc((b-4)/1.44)*.48+shift*1.46,.72+1.56*arc(hop));
  ball.scale.setScalar(1);
  toLights(ball,b,replyRadius);
  const z=lerp(7.33,9.65,step)+1.14*smooth(3.89,4.22,b)*(1-smooth(4.7,5.84,b))+.66*open-.24*kick;
  const settle=smooth(3.8,4.27,b);
  s.aim(lerp3([lerp(-2.7,1.31,open)-step*.61,1.13-step*1.63,z],[0,.41,8.65],reveal),
    lerp3([-.92+step*.975,1.19-step*1.16,.105],[0,.41,0],reveal),lerp(40.5+step*1.8,40,reveal),
    (.24*(1-open)+.08*sin(2.3*b))*(1-reveal),.92*settle,(.047+.313*settle)*(1-open)+.11*kick+.084*arc(reveal));
  sendFlight(s,ball,b);
 }
 return {stage,draw,ball}
}

// The camera settles before the first dot. The three hits stay locked off.
function typing(s:Studio){
 const stage=group(s.world),tray=group(stage),housing=group(tray),body=group(housing);
 const night=paint('#121440',.27),lapis=paint('#1528b2',.32);
 consoleEdges(s,housing);
 box(housing,night,[0,5.09,-1.16],[15.8,.25,.67],.063);
 box(housing,s.chrome,[0,5.19,-.84],[15.77,.096,.052],.024);
 box(tray,s.ultramarine,[0,-3.69,-2.33],[30,18,.42],0);
 box(tray,s.chrome,[0,5.28,-2.12],[30,.105,.11],.04);
 box(tray,s.canary,[0,5.12,-2.12],[30,.071,.11],.03);
 for(const sign of [-1,1]){
  for(let j=0;j<3;j++){
   box(body,j===1?s.chrome:lapis,[sign*5.8,-.54+.23*j,-.95],[4.1,.133,.17],.056);
  }
 }
 const casing=chat(3.92,1);
 mesh(body,casing,night,.06,-.6,-1.3).scale.set(1.1,1.43,1);
 mesh(body,casing,s.chrome,0,-.52,-1.04).scale.set(1.084,1.4,1);
 mesh(body,casing,s.ivory,0,-.48,-.94).scale.set(1.064,1.358,1);
 mesh(body,casing,night,0,-.48,-.72).scale.set(1.016,1.205,1);
 for(const sign of [-1,1]){
  for(let j=0;j<4;j++){
   box(body,lapis,[3.55*sign,-.906+.243*j,-.259],[.22,.067,.065],.026).rotation.z=.24;
  }
 }
 weld(body);
 const play=signals(s,housing,lapis,glint());
 const ball=dome(stage,s.dotPaint,[0,0,0],jumperRadius,64);
 const eye=new T.Vector3(0,0,8.65);
 function draw({beat:b,t}:FrameState){
  const leave=ramp(11,11.76,b);
  const reveal=smooth(8.12,8.9,b);
  housing.visible=reveal>0;
  housing.scale.set(.51+.49*reveal,.71+.29*reveal,.51+.49*reveal);
  housing.position.y=-7.86*(1-reveal);
  // The last dot releases the steel drawer as the ball rises off it.
  const drop=smooth(4.76,5.04,t);
  tray.position.y=-9.88*drop;
  tray.rotation.z=.037*arc(drop);
  ball.visible=b>=8.62;
  const beat=b-Math.round(b),hit=Math.exp(-beat*beat*87);
  const travel=frac(b),hop=4*travel*(1-travel);
  const x=b<9?-2.18:b>11?lerp(2.18,-.39,leave):2.18*(b-10);
  const y=b<9?.37:b>11?.37+1.45*arc(leave):.37+1.49*hop;
  ball.position.set(x,y-.194*hit,.66+2.27*leave**3);
  ball.scale.setScalar(1+.73*leave**3);
  toLights(ball,b,jumperRadius);
  // Carry the last bounce towards the lens along the sightline, then
  // let it fall through the cut while the housing stays locked off.
  const down=smooth(.6,1,leave),approach=.82*down+.58*arc(down);
  ball.scale.y*=1-.155*hit+.074*hop*(1-down)*smooth(8.62,8.81,b);
  ball.position.lerp(eye,approach/(eye.z-ball.position.z));
  ball.position.y-=.23*down;
  play(b,t,ball);
  const settle=.41*(1-smooth(8.64,8.95,b));
  s.aim([0,settle,eye.z],[0,settle,0],40,0,(1-.34*down)*(1-drop),.25*drop);
 }
 return {stage,draw};
}

export {response,typing};

export function pistons(s:Studio,type:TypeCase){
 const stage=group(s.world);
 const vermilion=paint('#f53216',.28),wine=paint('#9e100e',.29),black=s.ebony;
 const rows=[group(stage),group(stage)];
 const supports=rows.map((row,i)=>{
  const base=group(row);
  box(base,vermilion,[0,i?-7:7,-2.84],[44,14,.4],0);
  return base;
 });
 const wheels=Array.from({length:7},(_,i)=>{
  const r=1.8+.94*i;
  const o=group(stage,0,0,-2.49);
  const tor=ring(o,i%2?s.chrome:wine,[0,0,0],r,.112,88);tor.rotation.x=PI/2;
  for(let j=0;j<32;j++){
   const a=TAU*j/32;
   box(o,i%2?s.canary:vermilion,[cos(a)*r,sin(a)*r,.146],[.67,.174,.122],.032,1).rotation.z=a+.24;
  }
  return weld(o);
 });
 const text=type.line(stage,'当然可以好问题',s.ebony,s.brass);
 const press=text.chars.map((obj,i)=>{
  const j=i<4?0:1, x=(j?(i-5):(i-1.5))*2.71+(j?1.1:-.73),y=j?-1.59:1.27;
  const holder=group(rows[j],x,y,-.23),base=supports[j];
  for(let u=-1;u<=1;u+=2){
   cylinder(base,s.chrome,[x+u*.73,y+j*-5.65+(1-j)*5.65,-1.41],.13,10.25,30);
   for(let k=0;k<3;k++){
    cylinder(base,k%2?s.brass:black,[x+u*.73,y+(j?-1:1)*(1.62+.17*k),-1.4],.235,.16,32);
   }
  }
  box(base,black,[x,y,-1.48],[2.68,2.68,.51],.44,3);
  box(base,s.chrome,[x,y,-1.27],[2.57,2.57,.42],.37,3);
  box(base,black,[x,y,-1.14],[2.44,2.44,.42],.35,3);
  const f=group(holder);
  box(f,j?s.brass:s.ultramarine,[0,0,-.245],[2.467,2.467,.81],.341,5);
  box(f,j?s.canary:s.ivory,[0,0,.061],[2.35,2.35,.453],.273,5);
  box(f,j?s.lacquer:s.ebony,[0,0,-.522],[2.27,2.27,.408],.226,4);
  const icon=mesh(f,glint(),j?s.canary:s.chrome,0,0,-.808);
  icon.scale.setScalar(.76);
  weld(f);
  holder.add(obj);
  obj.material=[j?s.lacquer:s.ultramarine,j?wine:s.ebony];
  obj.position.set(0,0,.294);obj.scale.setScalar(1.81);
  return {holder,x,y};
 });
 supports.forEach(weld);
 const ball=dome(stage,s.dotPaint,[0,0,0],.588,60);
 // Stroke heights meet the deformed sphere at each raised glyph.
 // The lower caps sit nearer the bottom edge. Seat the first one
 // farther up the rim and flatten the arc towards the second.
 const stroke=[.680,.726,.84,.714,.682,.475,.482];
 const rim=[1.14,1.14,1.14,1.14,.54,.71,.84];
 const arcY=[-.38,-.38,-.38,-.29,0,-.32,-.63];
 const keys=[...press.map(({x,y},i)=>[keyContacts[i].time,x+.97,y-rim[i]]),[7.385,.06,.65]];
 function draw(f:FrameState){
  const {t,kick,beat:b}=f;
  const begin=ramp(5,5.743,t),switchRow=smooth(5.674,6.311,t),end=smooth(6.916,7.284,t);
  // The two rails retract in opposite directions. The outer flywheels
  // open around the next bank of keycaps, following the ball uphill.
  const part=smooth(6.97,7.28,t);
  rows.forEach((row,i)=>row.position.y=(i?-1:1)*(9.3*part+2.6*part**4));
  wheels.forEach((o,i)=>{
   o.rotation.z=(i%2?1:-1)*b*.421;
   const spread=1+8.7*part*part;
   o.scale.set(spread,spread,1);
  });
  press.forEach(({holder,x,y},i)=>{
   const u=keyContacts[i].time,on=ramp(u-.177,u+.067,t),impact=arc(ramp(u-.034,u+.265,t));
   const reach=arc(ramp(u-.114,u+.116,t)),sink=arc(ramp(u,u+.265,t));
   holder.position.set(x,y+sin(b*3+i)*.028,-.33+stroke[i]*reach-.39*sink+.47*arc(ramp(u+.265,u+.549,t)));
   holder.rotation.x=(i<4?-1:1)*(1-pop(on))*PI+.09*impact;
   holder.rotation.z=(i%2?1:-1)*.096*impact;
  });
  const ix=Math.max(0,keys.findLastIndex(([time])=>t>=time)),a=keys[ix],next=keys[ix+1];
  const u=ramp(a[0],next[0],t)**(ix===6?2.71:1),air=4*u*(1-u),start=smooth(4.94,5.12,t);
  // Ease the short strikes close to the surface. The two longer
  // hops have room for a full arc from the first frame after contact.
  const lift=ix>=4?air:air*(1-(1-air)**3);
  ball.position.set(lerp(a[1],next[1],u),lerp(a[2],next[2],u)+arcY[ix]*air+(1-start)*2,
    1.31+.59*lift+1.11*(1-start));
  // The lens catches up with the descending dot before the first
  // strike. Translate eye and target together to preserve key clearance.
  const hit=keyContacts[0].time;
  const slide=.27*(1-smooth(hit-.09,hit-.04,t));
  const dip=.365*(1-smooth(hit-.10,hit,t));
  const match=.375*(1-smooth(hit-.084,hit-.048,t));
  ball.scale.setScalar(1+2.04*(1-start)+.139*end-match);
  const pull=out(begin);
  const target:XYZ=[-3.76+pull*3.01+.62*switchRow+slide,1.07-switchRow*1.26-dip,.175];
  s.aim([-6.11+pull*8.21-4*switchRow+slide,3.4-4*pull+switchRow*1.59-dip,6.05+4.03*pull+.24*switchRow-.26*kick-2.27*end],target,45,.16-.32*pull+.28*switchRow-end*.45,1.04*(1-part),.32*(1-pull)+.47*end);
  // Pass outside the last key, landing on the next shot's opening eyeline.
  if(t>6.916){
   s.camera.updateMatrixWorld();
   const q=ramp(6.916,7.28,t),v=smooth(0,1,q);
   const pt=ball.position.clone().project(s.camera);
   pt.x=lerp(.582,.615,v)+(.184+.046*smooth(.46,.84,q))*arc(q);
   pt.y=lerp(-.66,.594,v);
   ball.position.copy(pt.unproject(s.camera));
  }
 }
 return {stage,draw,ball}
}

export function cascade(s:Studio,type:TypeCase){
 const stage=group(s.world);
 const panel=group(stage),turquoise=paint('#4cebd8',.23),navy=paint('#131352',.32);
 const aperture=new T.RingGeometry(0,32,128);
 mesh(stage,aperture,navy,0,0,-4.775);
 const rim=ring(stage,s.chrome,[0,0,-4.71],1,.025,128);
 rim.rotation.x=PI/2;
 const symbols=[s.ivory,s.ivory,s.canary,turquoise,s.lacquer,s.ultramarine].map(m=>{
  const cap=new T.Group();
  box(cap,navy,[0,0,-.06],[1.11,1.11,.41],.143);
  box(cap,m,[0,0,.098],[1.074,1.074,.402],.137);
  const symbol=mesh(cap,glint(),m===s.ivory?s.ultramarine:s.ivory,0,0,.287);
  symbol.scale.setScalar(.364);
  return weld(cap);
 });
 const keys=Array.from({length:62},(_,i)=>{const g=symbols[i%6].clone();panel.add(g);return g});
 const core=group(stage);
 for(let i=0;i<6;i++){
  const r=4.28+i*.38;
  const ringObj=ring(core,[s.chrome,s.ultramarine,turquoise][i%3],[0,0,-3+.162*i],r,i%3?.151:.072,96,12);
  ringObj.rotation.x=PI/2;
 }
 weld(core);
 const ball=dome(stage,s.dotPaint,[0,0,0],.632,60);
 const words=['我就在这','不躲不藏','不绕不逃'].map((txt,j)=>{
  const root=group(stage),line=type.line(root,txt,s.ivory,s.ultramarine);
  line.chars.forEach((c,i)=>{
   c.material=[j===0?(i===3?s.canary:s.ivory):i%2===0?s.canary:s.ivory, j&&i%2===0?s.lacquer:s.ultramarine];
  });
  return {root,line}
 });
 const logo=badge(stage,'#ffdc30',ink,3.15);
 const pointer=group(stage);
 const arrow=new T.Shape();
 [[0,0],[0,-1.72],[.431,-1.34],[.773,-1.99],[1.187,-1.789],[.849,-1.16],[1.457,-1.153]].forEach(([x,y],i)=>i?arrow.lineTo(x,y):arrow.moveTo(x,y));
 arrow.closePath();
 const arrowGeo=die(arrow,.112,.023);
 mesh(pointer,arrowGeo,s.ivory);mesh(pointer,arrowGeo,s.ebony,.084,-.068,-.14).scale.setScalar(1.044);
 function draw(f:FrameState){
  const {t,beat:b,kick}=f;
  const swap=smooth(8.243,8.408,t),last=smooth(8.68,9.116,t),exit=smooth(9.58,9.96,t);
  // Open the central ring onto the target. Let the keys and the metal
  // bezel keep their own depth as the aperture passes them.
  const openRing=smooth(9.63,9.86,t);
  const p=aperture.attributes.position;
  for(let i=0;i<=128;i++){
   const a=TAU*i/128;
   p.setXY(i,16*openRing*cos(a),16*openRing*sin(a));
  }
  p.needsUpdate=true;
  rim.visible=openRing>0;
  rim.scale.setScalar(openRing*16);
  core.scale.set(1+2.54*openRing,1+2.54*openRing,1);
  for(const [i,g] of keys.entries()){
   const a=TAU*i/31+.36*b*(i<31?1:-1),r=lerp(5.47,6.67,i<31?0:1)+.68*sin(i+b*2)+9*openRing;
   g.position.set(cos(a)*r,sin(a)*r*.86,-1.8+1.23*sin(a*3+b)+exit*3.3);
   g.rotation.set(1.82*b+i,.471*b+i,a);
   g.scale.setScalar(.78+.285*sin(i+b*4));
  }
  core.rotation.set(.29*sin(b)*(1-openRing),.44*cos(.52*b)*(1-openRing),b);
  const open=ramp(7.27,7.76,t);
  logo.position.set(-2.47,1.76+.01325*sin(b*4),.238);logo.rotation.z=.076;
  logo.scale.setScalar((1-swap)*pop(open));logo.visible=swap<1;
  words.forEach(({root,line},j)=>{
   const v=j===0?1-swap:1;
   const q=j===2?-.92:j===1?.21+.99*last:.0;
   root.position.set(j===0?0:j===1?-.447:.493,q+swap*(j===0?2.9:0)+.0195*sin(b*4),-.01);
   root.rotation.set(.01775*sin(b*2),.03175*cos(b*2),j===0?.065:j===1?.115:.097);
   root.scale.setScalar(v*(j===0?2.16:1.987));root.visible=v>.01;
   line.chars.forEach((o,i)=>{
    const cueT=cue(j===0?2:3,i+(j===2?4:0)),u=ramp(cueT-(j===1&&i===0?.041:.126),cueT+.082,t),bounce=arc(ramp(cueT-.087,cueT+.199,t));
    const off=smooth(9.62+.018*i,9.79+.019*i,t);
    o.visible=u>0&&off<1;
    o.rotation.set(-.53*(1-u)+(j===1?1:-1)*off,.92*(1-u),.08*bounce);
    o.position.set((i-1.5)*1.067,.09*bounce+(j===1?1:-1)*off*3,(j===0?.65:.45)*(1-u)+.079*bounce+off*1.6);
    o.scale.setScalar(pop(u)+.016*bounce);
   });
  });
  const point=smooth(7.31,8.13,t);
  pointer.position.set(-2.5+point*6.82,-.818-.31*arc(point)-swap*2.98,.73);
  pointer.rotation.z=.21*sin(b*5);pointer.scale.setScalar(.974*(1-swap));
  pointer.visible=swap<1;
  const u=ramp(7.28,9.63,t);
  ball.position.set((u<.5?lerp(-.38,4.62,u*2):lerp(-4.66,4.62,2-2*u))*(1-exit)+exit*1.87,2.15+sin(b*5)*.26+.62*swap+arc(exit)*1.27-exit*.45,1+.58*sin(b*2));
  ball.scale.setScalar(.87+.363*exit);
  const pull=pop(open),roll=sin(4*b)*.0225;
  s.aim([-.39+.3525*sin(b*2),.285*cos(b*1.6),6.91+2.54*pull-.36*kick+.8*last-.66*exit],[-3.29*(1-pull),.28*last+exit*.83,0],43.58,roll+.27*(1-pull)-.16*swap+.21*last,1.28,.35*(1-pull)+.4*exit);
  s.uniforms.blur.value*=1-openRing;
  // The rolling camera used to carry the dot above the top edge.
  // Keep its arc in frame and let it pass in front of the outgoing keys.
  if((t>8.26&&t<8.8)||(t>9.42&&t<9.88)){
   s.camera.updateMatrixWorld();
   const pt=ball.position.clone().project(s.camera);
   const hold=smooth(8.26,8.36,t)*(1-smooth(8.67,8.8,t))
             +smooth(9.42,9.56,t)*(1-smooth(9.76,9.88,t));
   const top=t<9?.66+.067*arc(ramp(8.26,8.8,t)):.721-.133*smooth(9.66,9.86,t);
   pt.y=lerp(pt.y,top,hold);
   const exitHop=smooth(9.63,9.71,t)*(1-smooth(9.79,9.88,t));
   pt.x-=.11*exitHop;
   const depth=1-.62*exitHop;
   ball.position.copy(pt.unproject(s.camera)).lerp(s.camera.position,1-depth);
   ball.scale.multiplyScalar(depth);
  }
  if(t>9.71){
   const match=smooth(9.76,9.86,t);
   s.camera.fov-=7.15*match;
   s.camera.translateX(-.184*arc(smooth(9.71,9.86,t)));
   s.camera.translateY(.195*match);
   s.camera.updateProjectionMatrix();
  }
 }
 return {stage,draw,ball}
}
