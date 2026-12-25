import * as T from 'three';
import type {FrameState} from '../../types';
import {type Studio,group,cylinder,dome,ring,box,weld,PI,sin,cos} from '../vinyl/studio';
import {makeHolo} from '../defense/holo';
import {type Finishes,impact,step,halo} from './shared';
import {Aevents} from './mission';

// The left rail opens on the first 躲 strike. The little light engine, lens
// and beam share one fixed pivot, so the camera can drift past the message.
export function makeShieldProjector(s:Studio,table:T.Group,m:Finishes,glow:T.Texture){
 const jack=group(table,-4.658,.439,.81);
 const body=group(jack);
 cylinder(body,s.brass,[0,.046,0],.224,.101,12);
 cylinder(body,m.black,[0,.114,0],.204,.061,32);
 ring(body,m.cyan,[0,.128,0],.187,.015,32,6);
 cylinder(body,s.gold,[0,.163,0],.166,.044,32);
 cylinder(body,s.ebony,[0,.189,0],.119,.031,24);
 const lens=dome(body,m.lamp,[0,.208,0],.102,20);
 lens.scale.y=.55;
 for(let j=0;j<6;j++){
  const a=j*PI/3;
  box(body,s.chrome,[.179*cos(a),.115,.179*sin(a)],[.051,.104,.038],.006,1).rotation.y=-a;
 }
 weld(body);
 const flare=halo(jack,glow,0,.26,0,'#42eaff',1.55);
 const pivot=group(jack,0,.262,0);
 pivot.rotation.set(-1.135,-.205,-.025);
 const panel=makeHolo(pivot,{id:'08',lines:['有必要先明确','「回避」具体指什么'],focus:'回避',tone:'cyan'});
 const width=4.78;
 panel.root.scale.setScalar(width);
 panel.root.position.y=(.5*panel.height+.095)*width;
 const start=Aevents[3],end=Aevents[10];
 return (f:FrameState)=>{
  const b=f.beat;
  jack.visible=b>start-.35&&b<end+.25;
  if(!jack.visible)return;
  const out=step(b,start-.35,start)*(1-step(b,end-.02,end+.25));
  const spread=step(b,start,start+.49)*(1-step(b,end-.49,end-.02));
  jack.scale.setScalar(out);
  flare.material.opacity=out*(.21+.27*spread+.49*impact(b,Aevents,4));
  panel.update(f,spread);
 };
}
