import * as T from 'three';
import type {FrameState,SetInstance} from '../../types';
import {Studio,XYZ,lerp3,box,group} from '../vinyl/studio';
import {lerp,ramp,smooth} from '../../time';
import {stage,sky,carriage} from './field';
import {blocks,sparks} from './matrix';
import {atBeat,r} from './score';
import {envelope,deliver} from '../theatre/delivery';

// Two connected trajectories: a pullback to reveal the game, then a dolly
// anticipating the final volley. No camera impulse or recoil on contact.
function openingView(b:number){
 const p=.78+.22*smooth(67.04,69.84,b),q=smooth(69.78,76.54,b);
 const eye=lerp3([-4.51,4.99,-.34],[-.88+1.34*q,12.85-1.08*q,6.85+.91*q],p);
 const aim=lerp3([-4.51,4.58,-.62],[0,.28,-.24+.31*q],p);
 const room=.9*(1-smooth(68,69.36,b));
 aim[1]+=room;aim[2]-=room;
 return {eye,aim,p,q};
}
// Hand off position, velocity, scale and key direction at the very same
// sample, even when the edit is approached by a non-sequential seek.
const sun:XYZ=[-4.2,10,5.4];
export function landingView(seal:number){
 const lens=new T.PerspectiveCamera();
 function offset(b:number){
  const {eye,aim}=openingView(b);
  lens.position.set(...eye);lens.lookAt(...aim);lens.updateMatrixWorld();
  return new T.Vector3(...atBeat(b)).applyMatrix4(lens.matrixWorldInverse).multiplyScalar(seal/r);
 }
 const next=offset(68.001),end=offset(68);
 const velocity=next.sub(end).multiplyScalar(1000);
 const key=new T.Vector3(...sun).applyQuaternion(lens.quaternion.invert());
 return {end,velocity,key};
}
function lenses(s:Studio,f:FrameState,pos:XYZ){
 const b=f.beat,{eye,aim,p,q}=openingView(b);
 // Lower the camera through the 76.54 rebound in a single take. Carry the
 // moving target and focal distance with it as the ball heads to the bat.
 const travel=smooth(76.54,80.4,b),slide=smooth(76.12,77.08,b);
 const low:XYZ=[3.45-5.81*travel,7.04-2.12*travel,9.6-2.1*travel];
 const pocket:XYZ=[.54-4.63*travel,.33,.95-.89*travel];
 s.aim(lerp3(eye,low,slide),lerp3(aim,pocket,slide),
   lerp(46.9+.67*q,45.9,slide),(-.045+.046*travel)*slide,
   lerp(.36,.82,slide),lerp(.07*(1-p),.016,slide),pos);
}
export function createBreakout(renderer:T.WebGLRenderer):SetInstance{
 const s=new Studio(renderer);
 s.key.position.set(...sun);
 const desk=stage(s),heaven=sky(s),bat=carriage(s),wall=blocks(s),ball=sparks(s);
 const {mail}=envelope(s.world);
 const tab=group(s.world);
 const yellow=new T.MeshBasicMaterial({color:'#ffdc35'});
 box(tab,s.chrome,[0,0,-.09],[1.51,.947,.25],.081);
 box(tab,yellow,[0,0,0],[1.45,.906,.25],.082);
 const start=new T.Vector3(-5.49,.59,-2.05),end=new T.Vector3();
 return {
  draw(f:FrameState){
   const b=f.beat;
   desk(b);heaven(b);bat(b);
   // Start dropping the bank behind the rising cloth, clearing space for
   // the paper and the seal. Return to score time before the first hit.
   wall(b+1.03*(1-smooth(68,69.97,b)));
   const pos=ball(b);lenses(s,f,pos);
   // The theatre supplies the seal while its curtain is in front.
   // Release it on the unchanged parabolic route to the first paddle.
   s.dotPaint.visible=b>=68;
   mail.visible=b>=68&&b<68.89;
   if(mail.visible)deliver(mail,b,new T.Vector3(...pos),s.camera.quaternion,r/.48);
   tab.visible=b>=79.97;
   if(tab.visible){
    const q=ramp(79.97,80.39,b),a=q*q;
    end.set(0,0,-.46).applyQuaternion(s.camera.quaternion).add(s.camera.position);
    tab.position.lerpVectors(start,end,a);
    tab.position.y+=Math.sin(q*Math.PI)*.66;
    tab.quaternion.copy(s.camera.quaternion);
    tab.rotateX(-1.18*(1-q));tab.rotateZ(-.26*(1-q));
    tab.scale.setScalar(.78+q*.74);
   }
   // The theatre applies the lens once to the composite. Deliver linear
   // light to its rear plate to avoid double-grading the field at the cut.
   if(b<68){
    const shadows=renderer.shadowMap.enabled;
    renderer.shadowMap.enabled=true;
    try{renderer.render(s.world,s.camera)}
    finally{renderer.shadowMap.enabled=shadows}
   }else s.draw(renderer,f);
  },
  dispose(){s.dispose()}
 }
}
