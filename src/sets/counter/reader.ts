import * as T from 'three';
import {smooth,TAU} from '../../time';
import type {FrameState} from '../../types';
import {makeHolo} from '../defense/holo';
import {Studio,box,cylinder,dome,flat,group,ring,weld} from '../vinyl/studio';

// A sliding readout on the near side of the collimator. The print travels
// with the rotating head, including when the jaws close around the sample.
export function promiseReader(s:Studio,parent:T.Group){
 const slide=group(parent,0,-.18,1.755),rail=group(slide);
 const pivot=group(slide),housing=group(pivot);
 const lens=flat('#ffb53f'),status=flat('#f26821');
 box(rail,s.ebony,[-1.96,-.245,0],[3.77,.14,.225],.032);
 for(const d of [-1,1]){
  const axle=cylinder(rail,s.chrome,[-1.999,-.227,d*.106],.036,3.918,20);
  axle.rotation.z=Math.PI/2;
  box(rail,s.canary,[-.535,-.222,d*.129],[.647,.034,.019],.007);
 }
 box(rail,s.ultramarine,[-.395,-.234,0],[.336,.233,.326],.036);
 box(rail,s.ivory,[-.403,-.241,0],[.216,.239,.342],.025);
 for(let j=-1;j<=1;j++)box(rail,s.ebony,[-.404+.049*j,-.239,.174],[.02,.106,.016],.006).rotation.z=-.33;
 for(const [y,r,d,m] of [
  [-.32,.165,.058,s.ebony],[-.266,.196,.054,s.gold],[-.194,.212,.097,s.ivory],
  [-.124,.19,.055,s.ebony],[-.079,.164,.046,s.chrome],[-.042,.146,.033,s.gold],
  [-.021,.119,.016,lens]
 ] as const)cylinder(housing,m,[0,y,0],r,d,40);
 dome(housing,lens,[0,-.021,0],.097,24).scale.y=.27;
 ring(housing,s.chrome,[0,-.021,0],.122,.008,40);
 for(let j=0;j<18;j++){
  const a=TAU*j/18;
  box(housing,j%3?s.steel:status,[.19*Math.sin(a),-.123,.19*Math.cos(a)],[.042,.032,.008],.004).rotation.y=a;
 }
 box(housing,s.ebony,[0,-.192,.208],[.159,.069,.022],.011);
 for(let j=-1;j<=1;j++)box(housing,j===1?lens:status,[.046*j,-.191,.221],[.032,.035,.012],.005);
 weld(rail);weld(housing);
 rail.scale.set(1,.79,.79);housing.scale.setScalar(.79);
 slide.traverse(o=>{o.castShadow=false;});
 const hologram=makeHolo(pivot,{id:'02',tone:'amber',focus:'承诺',
  lines:['「我会接住你」','是对未来的承诺，','并非既定事实。']});
 return (f:FrameState)=>{
  const b=f.beat;
  slide.visible=b>351.52&&b<358.26;
  if(!slide.visible)return 0;
  const extend=smooth(351.52,351.96,b)-smooth(357.87,358.26,b);
  const opened=smooth(351.97,352.31,b)-smooth(357.55,357.92,b);
  const scan=smooth(351.5,353.05,b)-smooth(353.28,356.33,b);
  const turn=smooth(351.8,353.15,b)-smooth(353.82,356.72,b);
  const release=smooth(356.58,358.2,b);
  const clamp=smooth(354.36,355.62,b)-smooth(356.02,356.78,b);
  slide.position.x=-1.159-.737*scan-.29*clamp+.37*release-3.7*(1-extend);
  pivot.rotation.y=.12+.43*turn;
  lens.color.set('#fff6b6').multiplyScalar(.12+opened);
  status.color.set('#ff8d21').multiplyScalar(.24+opened*(1+.25*f.kick));
  const near=smooth(353.85,355.1,b)-smooth(355.36,356.9,b);
  const width=.98+1.27*scan-.27*release-.152*near;
  hologram.root.scale.setScalar(width);
  hologram.root.position.y=width*(.5*hologram.height+.095);
  hologram.update(f,opened);
  return extend;
 };
}
