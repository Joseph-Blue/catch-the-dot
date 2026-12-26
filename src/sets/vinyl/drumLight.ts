import * as T from 'three';
import {ramp,smooth,TAU} from '../../time';
import {flat,group,mesh,paint,ring,seed} from './studio';
import {stabs} from './fill';

function hoop(parent:T.Group,color:string,width:number){
 const m=flat(color);
 m.transparent=true;m.depthWrite=false;
 const o=ring(parent,m,[0,.045,0],1,width,96,8);
 o.castShadow=o.receiveShadow=false;
 return (radius:number,y:number,alpha:number)=>{
  o.scale.setScalar(radius);
  o.position.y=y;
  m.opacity=alpha;
  o.visible=alpha>.001;
 };
}

// Keep the shock front and the flecks on the skin which made them.
// Strikes overlap when the horn plays two attacks in half a beat.
function accent(drum:T.Group,which:number){
 const g=group(drum);
 const tone=['#ffb51f','#13ebff','#ff5e1e'][which];
 const rim=hoop(g,tone,.049),inner=hoop(g,'#fffde3',.023);
 const echo=which===2?hoop(g,'#39fff5',.017):null;
 const colors=[flat(tone),flat('#ffdf35'),flat('#fffcda'),flat('#4bfff5')];
 const foil=[paint('#ffb62f',.22,.66),paint('#fff6da',.28,.12),paint(tone,.26,.16)];
 const ray=new T.OctahedronGeometry(1);
 const tab=new T.BoxGeometry(.09,.188,.018);
 const count=14+which*4;
 const rays=Array.from({length:count},(_,j)=>{
  const a=(j+.17)*TAU/count;
  const long=j%3===0;
  const o=mesh(g,ray,colors[(j+which)%colors.length]);
  o.castShadow=o.receiveShadow=false;
  const dx=Math.cos(a),dz=Math.sin(a);
  const slope=.17+(1.04+.15*which)*Math.abs(dx)*seed(509+j);
  const heading=new T.Vector3(dx,slope,dz).normalize();
  o.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),heading);
  return {o,dx,dz,slope,long};
 });
 const confetti=Array.from({length:6+which*5},(_,j)=>{
  const o=mesh(g,tab,foil[j%3]);o.castShadow=false;
  const side=j%2===0?-1:1;
  return {o,side,speed:.81+.84*seed(252+j),rise:.45+.96*seed(197+j),z:1.29-1.89*seed(j+53)};
 });
 return (age:number)=>{
  const life=.678+which*.101;
  g.visible=age>-.034&&age<life;
  if(!g.visible)return;
  const u=ramp(-.034,life,age),v=1-(1-u)**3;
  const alpha=smooth(0,.05,u)*(1-smooth(.22,.84,u));
  const r=.43+v*(1.04+.178*which),y=.052+.23*v;
  rim(r,y,alpha);
  inner(r-.088,y+.009,alpha);
  echo?.(r-.26,y+.085,alpha);
  for(const [j,{o,dx,dz,slope,long}] of rays.entries()){
   const t=ramp(j%4*.009,.66,u);
   const d=.51+(.96+.243*which)*(long?1.45:1)*(1-(1-t)**2);
   const strength=smooth(0,.18,t)*(1-smooth(.24,1,t));
   const width=strength*(long?.078:.047);
   o.position.set(d*dx,.06+(d-.46)*slope,d*dz);
   o.scale.set(strength*(long?.51:.25),width,width);
  }
  for(const [j,{o,side,speed,rise,z}] of confetti.entries()){
   const t=ramp(.04*(j%4),1,u);
   o.position.set(side*(.46+t*speed*1.6),.056+4.1*t*(1-t)*rise,z*(.28+t));
   o.rotation.set(j+t*8.5,t*6.41+j*1.4,t*9.71*side);
   o.scale.setScalar(smooth(0,.16,t)*(1-smooth(.6,1,t)));
  }
 };
}

// The four sixteenth scratches after the last accent close the register
// on the blank head. Its centre is where the sheet of paper unfolds.
function register(drum:T.Group){
 const g=group(drum);
 const brackets=Array.from({length:4},(_,j)=>{
  const m=flat(j%2?'#205cff':'#ff4320');
  const pivot=group(g);
  pivot.rotation.y=j*TAU/4+TAU/8;
  for(const sign of [-1,1]){
   const part=mesh(pivot,new T.BoxGeometry(.206,.017,.048),m,sign*.067,.027,.069);
   part.rotation.y=sign*-.76;part.castShadow=false;
  }
  return pivot;
 });
 const wave=hoop(g,'#ffb01b',.034);
 return (b:number)=>{
  g.visible=b>230.48&&b<231.38;
  if(!g.visible)return;
  const collapse=smooth(230.865,231.08,b);
  for(const [i,o] of brackets.entries()){
   const u=ramp(0,.123,b-230.478-i*.125);
   const r=(.62+.35*(1-u)**3)*(1-collapse);
   o.position.set(Math.sin(o.rotation.y)*r,0,Math.cos(o.rotation.y)*r);
   o.scale.setScalar(smooth(0,.34,u)*(1-collapse));
  }
  const t=ramp(230.98,231.38,b);
  wave(.05+1.115*(1-(1-t)**2),.055,1-smooth(.34,1,t));
 };
}

export function drumLight(base:T.Group,heads:{drum:T.Group}[]){
 const flash=new T.PointLight(0xffffff,0,3.65);
 base.add(flash);
 const effects=stabs.map((_,i)=>accent(heads[(8+i)%10].drum,i));
 const tail=register(heads[1].drum);
 return (b:number)=>{
  flash.visible=b>228.434&&b<230.27;
  flash.intensity=0;
  effects.forEach((fx,i)=>{
   const t=b-stabs[i];
   fx(t);
   if(t<-.055||t>.26)return;
   flash.position.set(.22,1.21,4.79);
   flash.color.set(i===1?'#60faff':'#ffb22b');
   flash.intensity=(3+1.15*i)*smooth(-.055,.017,t)*(1-smooth(.017,.26,t));
  });
  tail(b);
 };
}
