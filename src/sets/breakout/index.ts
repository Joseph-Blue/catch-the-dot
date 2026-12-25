import * as T from 'three';
import type {FrameState,SetInstance} from '../../types';
import {Studio,XYZ,lerp3,box,group} from '../vinyl/studio';
import {lerp,ramp,smooth} from '../../time';
import {stage,sky,carriage} from './field';
import {blocks,sparks} from './matrix';

// Two connected trajectories: a pullback to reveal the game, then a dolly
// anticipating the final volley. No camera impulse or recoil on contact.
function lenses(s:Studio,f:FrameState,pos:XYZ){
 const b=f.beat;
 const p=1-(1-smooth(68,69.97,b))**4,q=smooth(69.78,76.54,b);
 const eye=lerp3([-4.51,4.99,-.34],[-.88+1.34*q,12.85-1.08*q,6.85+.91*q],p);
 const aim=lerp3([-4.51,4.58,-.62],[0,.28,-.24+.31*q],p);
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
 s.key.position.set(-4.2,10,5.4);
 const desk=stage(s),heaven=sky(s),bat=carriage(s),wall=blocks(s),ball=sparks(s);
 const tab=group(s.world);
 const yellow=new T.MeshBasicMaterial({color:'#ffdc35'});
 box(tab,s.chrome,[0,0,-.09],[1.51,.947,.25],.081);
 box(tab,yellow,[0,0,0],[1.45,.906,.25],.082);
 const start=new T.Vector3(-5.49,.59,-2.05),end=new T.Vector3();
 return {
  draw(f:FrameState){
   const b=f.beat;
   desk(b);heaven(b);bat(b);wall(b);
   const pos=ball(b);lenses(s,f,pos);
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
   s.draw(renderer,f);
  },
  dispose(){s.dispose()}
 }
}
