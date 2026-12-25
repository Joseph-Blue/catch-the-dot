import {ramp,smooth} from '../../time';
import type {SetFactory} from '../../types';
import {Studio} from '../vinyl/studio';
import {makeWheels} from './wheels';
import {makeAccordion} from './accordion';
import {makeStamp} from './stamp';
import {makeLine} from './line';
import {paperFeed} from './feed';
import {makeEject} from './eject';

// The two presses hand the ball to the conveyor at different depths.
// Match its apparent size and carry its motion through the change of set.
function handoff(s:Studio,b:number){
 const camera=s.camera;
 function slide(mag:number,x:number,y:number,q:number){
  camera.fov=360/Math.PI*Math.atan(Math.tan(camera.fov*Math.PI/360)/(1+(mag-1)*q));
  camera.translateX(x*q);camera.translateY(y*q);
  camera.updateProjectionMatrix();
 }
 if(b>407.2&&b<408)slide(1.39,.55,0,smooth(407.2,408,b));
 if(b>=408&&b<409.2)slide(.64,-.14,0,1-smooth(408,409.2,b));
 if(b>423.1&&b<424)slide(.89,-.22,.54,smooth(423.1,424,b));
 if(b>=424&&b<425.12){
  const q=1-ramp(424,425.12,b);
  slide(1.16,.75,-1.36*q,q*q);
 }
}

export const createFineprint:SetFactory=renderer=>{
 const s=new Studio(renderer);
 const sets={wheels:makeWheels(s),accordion:makeAccordion(s),stamp:makeStamp(s),line:makeLine(s),eject:makeEject(s)};
 const feed=paperFeed(s,renderer);
 return {
   draw(f){
     const b=f.beat;
     const active=b<404 ? sets.wheels :
                  b<408 ? sets.stamp :
                  b<416 ? sets.line :
                  b<420 ? sets.accordion :
                  b<424 ? sets.stamp :
                  b<432 ? sets.line : sets.eject;
     const feeding=feed.prepare(f,sets.stamp.ball,state=>{
       for(const rig of Object.values(sets))rig.base.visible=rig===sets.stamp;
       sets.stamp.draw(state);
       handoff(s,state.beat);
     });
     for(const rig of Object.values(sets))rig.base.visible=rig===active;
     active.draw(f);
     handoff(s,b);
     sets.line.ball.renderOrder=feeding?6:0;
     if(feeding)feed.release(sets.line.ball);
     s.draw(renderer,f);
   },
   dispose(){feed.dispose();s.dispose()}
 };
};
