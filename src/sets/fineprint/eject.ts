import {postage} from '../postage';
import {condition,shield,stockColor} from './imprint';
import {clauses} from '../defense/copy';
import * as T from 'three';
import type {FrameState} from '../../types';
import {Studio,XYZ,box,cylinder,dome,group,mesh,paper,print,texture,weld,ink,blue} from '../vinyl/studio';
import {arc,hash,lerp,ramp,smooth} from '../../time';
import {plain,dot,line} from '../../art/draw';

const {sin,cos,PI}=Math;
const phrases=['原则上','理论上','一定程度上','通常来说','大体而言','在合理范围上'];

// Short perforated tickets. The stock number matches on both faces.
// Stack both impressions in one texture to avoid a second sheet and z-fighting.
function ticketStock(id:number){
 const index=id%phrases.length;
 const mat=print(texture(768,c=>{
  paper(c,stockColor[index]);
  c.scale(1,1.25);
  c.save();
  const fg=index%2===0?ink:blue;
  c.strokeStyle=fg;c.lineWidth=8;
  c.strokeRect(24,22,952,356);
  c.setLineDash([16,12]);
  line(c,800,33,800,368,fg,5);
  for(let i=0;i<2;i++)dot(c,800,i*400,26,fg);
  shield(c,113,89,47,fg,stockColor[index]);
  plain(c,'NO. '+String(id+1).padStart(2,'0'),255,85,44,fg,'mono');
  for(let j=0;j<3;j++)dot(c,725-51*j,91,17,fg);
  plain(c,phrases[index],415,243,Math.min(192,664/phrases[index].length),fg);
  let y=55;
  for(let k=1;k<30;k++){
   const w=3+hash(k+index)*15;
   c.fillRect(838,y,101,w); y+=w+6;
   if(y>329)break;
  }
  c.restore();
  c.translate(0,400);
  condition(c,id);
 },614));
 mat.side=T.DoubleSide;mat.emissiveMap=mat.map;mat.emissive.setScalar(.19);
 mat.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
    vec2 sheetUv=gl_FrontFacing ? vec2(vMapUv.x,.5+.5*vMapUv.y)
                                 : vec2(1.-vMapUv.x,.5*vMapUv.y);
    diffuseColor *= texture2D(map,sheetUv);
  `).replace('#include <emissivemap_fragment>','totalEmissiveRadiance *= texture2D(emissiveMap,sheetUv).rgb;');
 };
 return mat;
}

function curl(amount:number){
 const geo=new T.PlaneGeometry(2,.8,20,4),p=geo.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i);
  p.setXYZ(i,sin(x*amount)/amount,y,(1-cos(x*amount))/amount+.16*x*y);
 }
 geo.computeVertexNormals();return geo;
}

function outlet(s:Studio,base:T.Group){
 const shell=group(base);
 const guides=group(base);
 box(shell,s.ultramarine,[0,0,-2.3],[10.8,7,3.6],.62,4);
 box(shell,s.ivory,[0,0,-.68],[9.2,5.8,.82],.4,4);
 box(shell,s.chrome,[0,0,-.285],[8.1,4.28,.28],.14,3);
 box(shell,s.ebony,[0,0,-.17],[7.84,4.04,.18],.09,3);
 const axles=[];
 for(const d of [-1,1]){
  const axle=group(base);
  axles.push(axle);
  cylinder(axle,s.steel,[0,0,0],.24,7.8).rotation.z=PI/2;
  cylinder(axle,s.canary,[0,0,0],.586,6.54).rotation.z=PI/2;
  for(let j=0;j<12;j++){
   const a=j*PI/6;
   box(axle,s.brass,[0,.58*sin(a),.58*cos(a)],[6.46,.038,.019],.009,1).rotation.x=-a;
  }
  for(const e of [-1,1]){
   cylinder(axle,s.gold,[e*3.26,0,0],.598,.13).rotation.z=PI/2;
   cylinder(axle,s.chrome,[e*3.39,0,0],.55,.14).rotation.z=PI/2;
   for(const xx of [2.73,2.91,3.09])cylinder(axle,s.ebony,[e*xx,0,0],.591,.11).rotation.z=PI/2;
   cylinder(shell,s.steel,[d*4.21,e*2.53,-.254],.115,.067,16).rotation.x=PI/2;
   box(shell,s.ebony,[d*4.21,e*2.53,-.216],[.151,.029,.011],.005,1).rotation.z=d*e*.54;
  }
  weld(axle);
  box(guides,s.lacquer,[d*3.77,0,.055],[.48,3.63,.63],.21,3);
  box(shell,s.ultramarine,[0,d*2.42,-.18],[6.95,.44,.17],.08,2);
  for(let i=0;i<24;i++){
   box(shell,i<4||i>19?s.canary:s.bright,[(i-11.5)*.273,2.42*d,-.088],[.15,.248,.029],.009,1).rotation.z=.38;
  }
 }
 weld(shell);
 weld(guides);
 return {axles,guides,shell};
}

export function makeEject(s:Studio){
 const base=group(s.world),{axles,guides,shell}=outlet(s,base);
 const ball=dome(base,s.dotPaint,[0,0,0],.52,64);
 const skyGeo=new T.SphereGeometry(49,48,32);
 const shades=[];
 for(let i=0;i<skyGeo.attributes.position.count;i++){
  const y=skyGeo.attributes.position.getY(i)/49;
  const shade=new T.Color('#152bcd').lerp(new T.Color('#739bff'),smooth(-.9,.2,y)).lerp(new T.Color('#ffbdaf'),smooth(.14,.82,y));
  shades.push(shade.r,shade.g,shade.b);
 }
 skyGeo.setAttribute('color',new T.Float32BufferAttribute(shades,3));
 const sky=mesh(base,skyGeo,new T.MeshBasicMaterial({vertexColors:true,side:T.BackSide,depthWrite:false}));
 sky.castShadow=sky.receiveShadow=false;
 const stocks=clauses.map((_,i)=>ticketStock(i));
 const sheets=[-.65,.45,-.34,.92].map(curl);
 const confetti=[s.canary,s.lacquer,s.ivory,s.ultramarine];
 const blank=new T.PlaneGeometry(.09,.25);
 const pieces=Array.from({length:194},(_,i)=>{
  const small=i>=104;
  const stock=i%stocks.length;
  const piece=mesh(base,small?blank:sheets[i%4],small?confetti[i%4]:stocks[stock]);
  piece.castShadow=piece.receiveShadow=false;
  const stream=i%3!==0;
  return {piece,small,stream,reverse:!small&&i%4===1,a:i*2.399,side:i%2?1:-1,seed:hash(i+118),
   lag:.1+(stream?1.64:.88)*hash(i+11),size:.5+.62*hash(i+49),
   speed:hash(i+84),tilt:hash(i+32)-.5};
 });
 const seal=postage(440),page=mesh(base,curl(.22),seal.material);
 page.castShadow=page.receiveShadow=false;
 const view=new T.Vector3(),turn=new T.Quaternion(),euler=new T.Euler();
 function draw(f:FrameState){
  const age=f.beat-432,t=Math.max(0,age);
  shell.position.z=-.72*(1-smooth(0,.22,age));
  guides.scale.x=1+.72*(1-smooth(-.42,.13,age));
  const burst=smooth(0,1.85,t),spin=smooth(1.36,6.6,t),lift=smooth(.34,2.73,t);
  const push=smooth(6.65,8,t);
  axles.forEach((r,i)=>{
   const side=i===0?-1:1;
   // Give the final syllable its underline before the lower roller catches up.
   const gap=i===0?3.64*(1-smooth(-.26,.088,age)):
     1.4*(1-smooth(-.52,-.15,age))+.76*(1-smooth(-.19,.084,age));
   r.position.set(0,side*(1.085+.217*arc(t*.93)-.2*lift+.042*f.kick+gap),.218);
   r.rotation.x=side*(age*5+burst*1.57);
  });
  const x=1.47*sin(t*.79)*lift,y=lift*(2.48*t-.16*t*t),z=.15+2.9*t-.092*t*t;
  const center:XYZ=[x,y,z];
  ball.position.set(...center);
  const stretch=.147*arc(t*1.55);
  ball.scale.set(1-stretch*.45,1-stretch*.45,1+stretch);
  const yaw=-.31+.66*burst+2.48*spin;
  const distance=3.95+3.84*burst-2.45*spin-1.83*push;
  const eye:XYZ=[x+distance*sin(yaw),y+1.03-2.26*lift+4.75*arc(spin),z+distance*cos(yaw)];
  const at:XYZ=[x+.48*sin(t*1.3)*lift,y-.27-.37*burst,z];
  const bank=-.13+.3*burst+1.2*spin-.48*push;
  s.aim(eye,at,46+9*burst-12*spin+4*f.kick,bank,1.32,.26*burst+.11*f.high,center);
  const pitch=Math.atan2(at[1]-eye[1],Math.hypot(eye[0]-at[0],eye[2]-at[2]));
  const heading=Math.atan2(eye[0]-at[0],eye[2]-at[2]);
  for(const {piece,lag,side,small,stream,reverse,a,seed,speed,tilt,size} of pieces){
   const u=t-lag;
   piece.visible=u>0;
   if(u<=0)continue;
   const open=smooth(.08,1.08,u),scale=size*smooth(.01,.44,u);
   piece.scale.setScalar(scale);
   piece.position.set(
    side*(.62+1.85*seed+u*(1.8+speed)),open*((.8+sin(a)*3.28)*u-.42*u*u),.37+(3.68+tilt*3.3)*u
   );
   const phase=a+(1+speed)*u;
   const tumble=PI*.5+open*(PI*sin(a)+(1+speed)*u-PI*.5);
   piece.rotation.set(tumble,tilt*u*2,u*sin(a),'ZYX');
   if(!stream)continue;
   // Each sheet spins into the wake of the ball. Offset depth makes the
   // nearest sheets whip past as the camera banks behind the flying dot.
   const catchup=smooth(1.08+lag,3.05+lag,t);
   const h=(speed-.24)*20-4.42*push;
   const az=a+t*(.71+.28*speed)+1.2*spin;
   const r=(1.88+seed*2.82)*(1+.052*h)+.4*sin(a+t);
   view.set(r*cos(az),r*sin(az),-h).applyQuaternion(s.camera.quaternion).add(ball.position);
   piece.position.lerp(view,catchup);
   // Blend unwrapped rotations to prevent sudden half-turns mid-flight.
   turn.setFromEuler(euler.set(pitch*catchup,heading*catchup,bank*catchup,'YXZ'));
   piece.rotation.set(lerp(tumble,(small?2:.65)*sin(phase*2),catchup),
    lerp(tilt*u*2,tilt*2.3*sin(t+a),catchup),lerp(u*sin(a),.44*sin(t*2+a)+.65*tilt,catchup),'ZYX');
   piece.quaternion.premultiply(turn);
   if(reverse)piece.rotateY(PI);
  }
  // A final stamped sheet lifts into the lens before the paper corridor.
  const cover=ramp(7.23,7.972,t);
  page.visible=cover>0;seal.update(f.beat);
  view.set((1-cover)*1.55,(cover-1)*2,-3.15+2.46*cover);
  page.position.copy(view.applyQuaternion(s.camera.quaternion)).add(s.camera.position);
  page.rotation.set(.59*(1-cover),.27*(1-cover),-.76*(1-cover));
  page.quaternion.premultiply(s.camera.quaternion);
 }
 return {base,draw,ball,axles};
}
