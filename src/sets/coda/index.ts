import * as T from 'three';
import type {FrameState,SetInstance} from '../../types';
import {Studio,type XYZ,PI,TAU,sin,cos,exp,abs,sat,frac,mix,range,smooth,ease,seed,group,dome,lerp3,flat,ring} from '../vinyl/studio';
import {makeDeck} from '../vinyl/deck';
import {makeDrive} from './drive';
import {makeMiniatures} from './miniatures';
import {carousel,orrery,celebration,spindle} from './armillary';

import {planetarium} from './planetarium';
import {boxDistance} from '../afterglow';
import {moonDial} from './moonDial';

export function createCoda(renderer:T.WebGLRenderer):SetInstance{
 const s=new Studio(renderer),sky=planetarium(s);
 const clockwork=group(s.world),base=group(clockwork),drive=makeDrive(s,base);
 const shaft=spindle(s,clockwork),platform=carousel(s,clockwork),show=makeMiniatures(s,platform.slots);
 const heavens=orrery(s,clockwork),burst=celebration(s,s.world);
 const ball=dome(s.world,s.dotPaint,[0,0,0],.34,64);
 let dial:ReturnType<typeof moonDial>|undefined;
 const deck=makeDeck(s);
 // Groups carry their own sort order. Keep all descendants of the deck
 // under the planetarium so its opening aperture exposes the whole room.
 deck.base.traverse(o=>{o.renderOrder=-2000;});
 const deckBall=deck.base.children.find(o=>o instanceof T.Mesh&&o.material===s.dotPaint)!;
 // The final frame shares the turntable with the succeeding vinyl shot. Feed
 // its reflection pass the actual incoming marble, even during the fly-in.
 const reflectors=new Set<{value:T.Vector3}>();
 deck.base.traverse(o=>{
   if(!(o instanceof T.Mesh))return;
   const m=o.material as T.Material;
   if(!['vinyl','label'].includes(m.customProgramCacheKey()))return;
   const compile=m.onBeforeCompile.bind(m);
   m.onBeforeCompile=(shader,renderer)=>{
     compile(shader,renderer);
     const u=shader.uniforms.ball??shader.uniforms.dotPosition;
     reflectors.add(u);
     u.value.copy(ball.position);
   };
 });
 const fill=new T.PointLight('#ff4226',.46,1.43,1.6);
 s.world.add(fill);
 const hits=Array.from({length:2},(_,i)=>{
   const m=flat(i?'#fffce0':'#ffcc02');m.transparent=true;m.depthWrite=false;
   const wave=ring(s.world,m,[0,0,0],1,.014,72);wave.castShadow=false;
   return {wave,m};
 });
 const center=(i:number,x:number,y:number,z:number)=>platform.slots[i]!.localToWorld(new T.Vector3(x,y,z)).toArray() as XYZ;
 const aim=(pivot:XYZ,r:number,a:number,h:number,fov:number,roll:number,blur=1.22,rush=.06,focus=pivot)=>{
    s.aim([pivot[0]+r*cos(h)*sin(a),pivot[1]+r*sin(h),pivot[2]+r*cos(h)*cos(a)],pivot,fov,roll,blur,rush,focus);
 };
 function draw(f:FrameState){
   const b=f.beat,p=b-624,k=f.kick;
   const u=(a:number,z:number)=>range(p,a,z),q=(a:number,z:number)=>smooth(u(a,z));
   const pulse=exp(-frac(p)*6);
   const flight=q(24,27.16);
   clockwork.visible=p<27.463;
   clockwork.scale.setScalar(1-.99999*q(23.98,27.46));
   clockwork.position.y=p<24?0:.129*flight;
   base.rotation.y=.106*(q(8,10)-.5)-.718*q(10,12)-.331*Math.max(0,p-12)-.655*q(16,18);
   base.position.y=-.472*(q(17,20)-q(22,24));
   drive(b);show(b);
   const stage=platform.pose(p);
   shaft(p,stage,base.position.y);
   const descent=q(18.52,21.43);
   const core=heavens(p,stage,k,descent);

   const marble=p>=24?(1-q(24,26.53))*.236+.355:
     .34+.221*q(10,12)+.052*(q(16,18)-q(22.5,23.7))+.038*k*q(10,12);
   const contact=Math.max(0,1-abs(p-Math.round(p/2)*2)*5)*.139;
   const squash=p<3?.139*(1-smooth(sat(abs(p-2)/.24))):p<8.11?contact:0;
   let pos:XYZ=[0,core+.263*sin(p*PI),0];
   if(p<8){
     const stops=[center(0,0,.77+.021*sin(p*PI),0),center(1,.56,2.448,0),center(2,0,2.68,0),center(3,0,2,.78)];
     const i=Math.min(2,Math.max(0,Math.floor((p-2)/2)));
     // Release from the compressed seat over a few frames. Keep the
     // free flight and the next landing on their original beats.
     const step=u(2+2*i,4+2*i);
     const t=i===0?step*(1-.78*(1-sat(step/.218))**2):step;
     pos=lerp3(stops[i]!,stops[i+1]!,t);
     const fly=4*t*(1-t);
     pos[1]+=fly*(i===0?1.17:.946)-squash*.29;
     pos[2]+=fly*.933;
     pos[0]+=.208*sin(2*t*PI);
   }else if(p<12.74){
     // Roll over the bell, drop beside the rim, pluck the teeth, rebound
     // over the stage, and settle in the centre of the armillary sphere.
     const land=q(8.19,9.62),rise=q(10,11.82),inside=q(11.29,12.74);
     const hop=u(9.62,10);
     const freeY=5.304+.264*sin(PI*u(8,8.72))-3.972*land+1.168*hop*(1-hop)+6.691*rise;
     pos=[.536*sin((p-8)*2.25)*(1-inside),mix(freeY,pos[1],inside),
       (5.2+1.379*q(8,8.54)-1.129*q(8.93,9.61)+1.089*q(10,10.64))*(1-inside)];
   }
   if(p>=24){
     const g=u(24,28);
     pos=[-2.49*g+.48*sin(g*PI),mix(core,.366,g)+3.12*4*g*(1-g),.28*g+1.12*sin(g*PI)];
   }
   ball.position.set(...pos);
   fill.position.copy(ball.position);
   fill.visible=true;
   ball.scale.set(1+squash*.5,1-squash,1+squash*.5).multiplyScalar(marble/.34);
   ball.visible=true;
   for(const [i,{wave,m}] of hits.entries()){
     const t=(p%2)-i*.08;
     wave.visible=p>=2&&p<8.83&&t>=0&&t<.617;
     if(!wave.visible)continue;
     const slot=Math.floor(p/2)-1;
     const c=center(slot,0,[.58,2.16,2.39,1.85][slot]!,slot===3?.7:0);
     wave.position.set(...c);wave.scale.setScalar(.217+1.2*ease(t/.618));
     m.opacity=1-smooth(t/.618);
   }
   deck.base.visible=p>=24;
   if(p>=24){
     deck.draw(f,'sleep',0);
     for(const u of reflectors)u.value.copy(ball.position);
     deckBall.visible=false;
     deck.base.position.y=-6.11*(1-q(24,26.84));
     deck.base.rotation.y=-1.161*(1-q(24,27.66));
   }
   // A single tracking move follows all four landings, drops to the comb,
   // then cranes up the front of the box. The bounce belongs to the marble.
   if(p<8){
     const coast=q(0,2),arc=q(1.23,8),approach=q(6.29,8);
     const pin:XYZ=[.161*q(2,3.21)-.161*q(4,5.31),4.07+1.272*q(1.86,3.64)-.342*approach,4.42+.239*q(2,4)+.325*approach];
     const pull=q(.04,2.176);
     const radius=(p<2.176?mix(boxDistance,4.49,pull):.459+4.031*pull)
        +2.112*q(1.57,3.43)-1.155*approach;
     // Leave room for the turntable to carry the shot once the dial opens.
     const yaw=.21-.355*q(0,1.93)-.225*q(2.25,5.46)+.431*arc;
     aim(lerp3(pos,pin,coast*.909),radius,yaw,.054+.236*coast+.081*arc,43+3*coast,-.039+.062*arc,1.49,.041+.238*sin(PI*coast),pos);
   }else if(p<10){
     const drop=q(8.055,9.69),inward=q(8.79,9.834);
     const target=lerp3([0,5,4.984],[0,1.472,4.788],drop);
     aim(target,5.447+.84*q(8,8.751)-2.441*inward,.061+.039*drop,.371-.292*drop,46-5*drop,.023-.035*drop,1.27,.041,lerp3(pos,target,.761));
   }else if(p<16){
     const t=q(10,16),lift=q(10,12.816),pan=q(10.22,15.98),high=q(12.09,16);
     const target=lerp3([0,1.472,4.788],[0,4.952,1.251],lift);
     const catchUp=q(10,11.412)-q(11.412,12.917);
     target[1]+=.479*high+2.536*catchUp;
     target[2]+=1.882*catchUp-1.251*high;
     aim(target,3.846+9.762*lift+1.603*high,.10+.832*pan,.079+.307*lift+1.167*high,41+7*lift+4*high,-.012+.046*t,.93-.43*lift,.041+.063*sin(PI*t),lerp3(pos,target,.713));
   }else if(p<24){
     // Descend on an arc around the spindle as its rings unfurl. Keeping
     // radius separate from pitch prevents a push through the outer ring.
     const open=u(16,20),t=u(20,24),settle=q(21.823,24);
     const pivot=mix(5.431+1.72*open,6.222-.562*settle,descent);
     const radius=mix(15.211+7.773*q(16,17.784)-5.83*open*open,21.411+2.65*sin(t*PI)-10.673*settle,descent);
     const azimuth=.932+.862*smooth(open)-.238*q(20,22)-2.133*smooth(t);
     const pitch=mix(1.553-.176*sin(open*PI),.335-.224*sin(t*PI)+.036*t,descent);
     aim([0,pivot,0],radius,azimuth,pitch,mix(52-3.7*open,49+t,descent),
       mix(.034-.114*smooth(open),-.041+.211*smooth(t),descent),.353,.075+.016*descent);
   }else{
     const t=u(24,28);
     s.aim(lerp3([-5.61,9.552,8.616],[-3.55,6.69,6.41],q(24,28)),[-.61*t,5.66*(1-t)+.461*4*t*(1-t),0],50,.17-.351*sin(t*PI),.532+1.098*t,.321*(1-t),lerp3(pos,[-.61,0,0],q(25.5,28)));
   }
   sky(p);
   burst(p,5.86-3.843*flight,ball.position);
   s.draw(renderer,f);
   if(p<1.72){
     (dial??=moonDial(renderer,s.camera,ball.position)).draw(f,p/1.72);
   }else if(dial){
     dial.dispose();dial=undefined;
   }
 }
 return {draw,dispose:()=>{dial?.dispose();s.dispose()}};
}
