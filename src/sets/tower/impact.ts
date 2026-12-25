import * as T from 'three';
import {Paints} from './world';
import {group,box,dome,PI,TAU,seed,sin,cos,ring} from '../vinyl/studio';
import {clamp,arc,out} from '../../time';

/** All particles are evaluated analytically to keep scrub and render identical. */
export function lockImpact(root:T.Group,m:Paints){
 const burst=group(root);
 const pieces=Array.from({length:48},(_,i)=>{
  const paint=[m.glint,m.canary,m.red,m.cobalt,m.glint,m.orange][i%6];
  const item=i%4===0?dome(burst,paint,[0,0,0],.084,8):
    box(burst,paint,[0,0,0],[.069,.157+seed(i)*.164,.035],.014,1);
  item.castShadow=false;item.receiveShadow=false;
  return item;
 });
 const pulse=ring(burst,m.glint,[0,0,0],1,.013,72,5);
 pulse.castShadow=pulse.receiveShadow=false;
 return (age:number,y:number,gate=false)=>{
  burst.visible=age>=0&&age<1.3;
  if(!burst.visible)return;
  burst.position.y=y;burst.rotation.x=gate?PI*.5:0;
  pulse.visible=age<.479;
  pulse.scale.setScalar((gate?1.45:2.04)+1.641*out(age/.479));
  pulse.scale.y*=Math.max(.012,1-age/.479);
  pieces.forEach((item,i)=>{
    const u=clamp(age/(.78+.43*seed(i+34)));
    item.visible=u<.995;
    const a=i*TAU/48+.14*seed(i+8);
    const r=(gate?1.34:1.89)+(.54+2.51*seed(i+734))*(1-(1-u)**2);
    item.position.set(r*cos(a),4*u*(1-u)*(.54+.319*seed(i))-.624*u,r*sin(a)*(gate?1:.8));
    item.scale.setScalar(arc(Math.min(1,.19+u*.81))*(gate?1.15:.94));
    item.rotation.set(i+u*5,a+u*9,i*13+u*4);
  })
 }
}
