import * as T from 'three';
import {perform} from '../../acting';
import {arc,lerp,ramp,smooth,TAU} from '../../time';
import {box,dome,flat,group,mesh,paint,ring,Studio} from '../vinyl/studio';

const {sin,cos,PI}=Math;
// Echo the three window controls. Soft, unlit enamel takes the same
// hue as the flash so the eye can anticipate the next landing.
const tones=['#ff5f57','#ffbd2e','#28c840'];
const lamps=['#ff8782','#ffe071','#69f689'];
const padRadius=.641;
export const jumperRadius=.424;

// A pair of waves passes in front of and behind the first pearl.
function ripple(root:T.Group){
 const waves=[0,1].map(i=>{
  const mat=flat(i?'#fff3d9':'#ffada7');
  mat.transparent=true;mat.depthWrite=false;
  const wave=ring(root,mat,[0,0,0],1,i?.015:.027,88,10);
  wave.rotation.set(.28+.12*i,0,-.1+.06*i);
  return {wave,mat};
 });
 return (age:number)=>waves.forEach(({wave,mat},i)=>{
  const u=ramp(0,.59,age-.105*i);
  wave.visible=u>0&&u<1;
  mat.opacity=smooth(0,.1,u)*(1-smooth(.25,1,u));
  wave.scale.setScalar(.66+.58*(1-(1-u)**2));
  wave.position.y=.085+.16*u;
 });
}

// Alternate short, faceted rays and four-point glints. Leave a gap above
// the pad for Dot's face and below it for the tally light.
function flare(root:T.Group,glint:T.BufferGeometry){
 const gold=paint('#ffad15',.26,.18),cream=flat('#fff1a5');
 gold.emissive.set('#ffad15').multiplyScalar(.73);
 const ray=new T.OctahedronGeometry(1);
 const stars=[.04,.53,1.03,2.05,2.59,3.2,3.74,4.22,5.26,5.72].map((a,i)=>{
  const star=i===1||i===5||i===9;
  const o=mesh(root,star?glint:ray,star||i%3===0?cream:gold);
  return {o,a,star};
 });
 return (age:number)=>stars.forEach(({o,a,star},i)=>{
  const u=ramp(0,.5,age-.018*(i%3));
  o.visible=u>0&&u<1;
  const size=smooth(0,.19,u)*(1-smooth(.32,1,u));
  const r=.72+.37*(1-(1-u)**2),x=cos(a),y=sin(a);
  o.position.set(r*x,.07+r*y*(y<0?.765:.91),.15*cos(3*a)-.27*y);
  o.rotation.set(.18*sin(i),.21*x,star?.48*u:a);
  if(star)o.scale.setScalar(.196*size);
  else o.scale.set((i%2?.145:.234)*size,.045*size,.057*size);
 });
}

// The third burst is short: the console starts sliding away immediately.
function shards(root:T.Group){
 const green=paint('#54ee73',.19,.14),ice=flat('#deffdf');
 green.emissive.set('#4eff79').multiplyScalar(.71);
 const chip=new T.OctahedronGeometry(1),pearl=new T.SphereGeometry(1,12,8);
 const bits=Array.from({length:16},(_,i)=>mesh(root,i%2?pearl:chip,i%3?green:ice));
 return (age:number)=>bits.forEach((o,i)=>{
  const u=ramp(0,.41,age-.012*(i%3));
  o.visible=u>0&&u<1;
  const a=TAU*i/bits.length+.59*u;
  const r=.69+(.34+.14*sin(i*17))*(1-(1-u)**2);
  const size=smooth(0,.17,u)*(1-smooth(.47,1,u));
  const y=sin(a)*r;
  o.position.set(cos(a)*r,.09+y*(y<0?.72:.85),-.49*y);
  o.rotation.set(.4*cos(a),.42*sin(a),a+.7*u+PI/4);
  if(i%2)o.scale.setScalar(.042*size);
  else o.scale.set(.133*size,.073*size,.083*size);
 });
}

export function signals(s:Studio,housing:T.Group,idle:T.Material,glint:T.BufferGeometry){
 const bounce=new T.PointLight(0xffffff,0,1.06,2);
 housing.add(bounce);
 const pads=tones.map((tint,i)=>{
  const x=(i-1)*2.18,color=new T.Color(tint),mat=s.ivory.clone();
  const unlit=color.clone().multiplyScalar(.54).lerp(s.ivory.color,.007);
  const dot=dome(housing,mat,[x,-.528,.42],padRadius,64);
  const lamp=flat(lamps[i]);
  const light=box(housing,idle,[x,-1.516,-.197],[1.25,.077,.086],.035,3);
  const fx=group(housing,x,-.528,.42);
  const play=[ripple,flare,shards][i](fx,glint);
  fx.traverse(o=>{o.castShadow=o.receiveShadow=false});
  return {dot,color,unlit,mat,lamp,light,fx,play};
 });
 return (b:number,t:number,ball:T.Mesh)=>{
  bounce.visible=false;
  pads.forEach(({dot,color,unlit,mat,lamp,light,fx,play},i)=>{
   const d=b-9-i;
   const load=ramp(-.057,0,d);
   const press=(load+load*load*(1-load))*(1-smooth(.008,.132,d));
   const toss=arc(ramp(.077,.7,d));
   dot.position.y=-.528-.164*press+.37*toss;
   dot.scale.set(1+.118*press,1-.214*press+.071*toss,1);
   const top=dot.position.y+padRadius*dot.scale.y;
   // Seat both poles on one tangent plane before the pad yields. The
   // portrait shader's scale is applied later in Studio.draw.
   const touch=smooth(-.213,-.057,d)*(1-smooth(.055,.215,d));
   if(touch>0){
    const extent=jumperRadius*ball.scale.y*perform(t,b).stretch;
    const approach=Math.max(0,-d-.057)*(i===0?8.6:5.7);
    const release=Math.max(0,d-.055)*2.35;
    ball.position.x=lerp(ball.position.x,dot.position.x,touch);
    ball.position.z=lerp(ball.position.z,dot.position.z,touch);
    ball.position.y=lerp(ball.position.y,top+extent+approach+release,touch);
   }
   const on=smooth(-.045,.008,d),pulse=on*(1-smooth(.074,.39,d));
   mat.color.lerpColors(unlit,color,on);
   mat.emissive.copy(color).multiplyScalar(.044*on+.23*pulse);
   light.material=on?lamp:idle;
   light.scale.x=.16+.84*(1-smooth(.086,.69,Math.abs(d)))+.54*smooth(.086,.69,d);
   if(pulse>0){
    bounce.visible=true;
    bounce.color.copy(color);
    bounce.position.set(dot.position.x,top-.24,.62);
    bounce.intensity=.18*pulse;
   }
   fx.position.y=dot.position.y;
   play(d+.018);
  });
 };
}
