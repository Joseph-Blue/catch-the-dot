import * as T from 'three';
import {box,group,mesh,paint,XY} from '../vinyl/studio';
import {smooth} from '../../time';

// The flap, folds and paper thickness are shared across both lenses. The
// origin of the paper is its centre; the seal sits on top of the closed flap.
export function envelope(parent:T.Object3D){
 const mail=group(parent);
 const ochre=paint('#e9901d',.36),butter=paint('#ffdd66',.42),white=paint('#fff6df',.47);
 function cut(g:T.Group,m:T.Material,points:XY[],z:number){
  const path=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
  mesh(g,new T.ExtrudeGeometry(path,{depth:.06,bevelEnabled:true,bevelSegments:1,curveSegments:10,bevelSize:.012,bevelThickness:.012}),m,0,0,z);
 }
 box(mail,butter,[0,0,0],[2.88,1.56,.19],.052);
 cut(mail,white,[[-1.4,-.72],[-1.4,.72],[0,-.15]],.115);
 cut(mail,white,[[1.4,-.72],[1.4,.72],[0,-.15]],.115);
 cut(mail,white,[[-1.41,-.74],[0,.15],[1.41,-.74]],.2);
 const flap=group(mail,0,.73,.29);
 cut(flap,ochre,[[-1.43,0],[1.43,0],[0,-1]],-.04);
 cut(flap,white,[[-1.43,0],[1.43,0],[0,-.92]],.05);
 return {mail,flap};
}

// Camera-relative banking continues over the cut. The seal separates by
// inertia as the lighter envelope veers away over the edge of the board.
export function deliver(mail:T.Group,b:number,seal:T.Vector3,rotation:T.Quaternion,scale:number){
 const launch=smooth(67.03,67.71,b);
 const drift=smooth(68,68.89,b);
 const bank=.32*Math.sin(Math.PI*smooth(67.03,68.24,b));
 mail.scale.setScalar(scale);
 mail.quaternion.copy(rotation);
 mail.rotateZ(.045*Math.sin((b-56)*1.6)*(1-launch)+bank-.11*launch-.53*drift);
 mail.rotateY(.27*launch+.95*drift);
 mail.rotateX(.15*launch+.46*drift);
 mail.position.set(0,.05,-.894).multiplyScalar(scale).applyQuaternion(mail.quaternion).add(seal);
 if(drift>0)mail.position.add(new T.Vector3(-7.8*drift,3.53*drift,-.75*drift).applyQuaternion(rotation));
}
