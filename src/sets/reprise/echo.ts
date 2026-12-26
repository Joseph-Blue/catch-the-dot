import type {PerspectiveCamera} from 'three';
import {lerp,ramp,smooth} from '../../time';

// The last vowel is cut into quarters, eighths and sixteenths. The last
// four offbeats in the recording are also picked out by the percussion.
// Measure the displacement at the centre of a 1080p frame. A short return
// stroke between hits keeps the frame from drifting as they get closer.
const strikes=Array.from({length:32},(_,i)=>{
  const beat=i<8?384+i:i<16?392+(i-8)/2:396+(i-16)/4;
  const gain=i<8?6+.98*i:i<16?14+.82*(i-8):21+.48*(i-16);
  const bank=[-.45,.33,-.26,.47,-.35,.29,-.43,.24][i%8];
  return {beat,gain,bank};
});

export function echoPose(b:number){
  let x=0,y=0,roll=0;
  for(const {beat,gain,bank} of strikes){
    const dt=b-beat;
    if(dt<-.14||dt>.55)continue;
    const fast=beat>=396;
    const recoil=fast?.125:beat>=392?.149:.174;
    const strength=fast?lerp(.32,.58,ramp(398.85,399.75,beat)):.46;
    // The vocal attack peaks on the measured beat. Each recoil meets
    // the next attack at rest, even during the final six-frame strokes.
    const attack=fast?.103:.123;
    const pulse=smooth(-attack,0,dt)-smooth(0,recoil,dt);
    const back=smooth(0,recoil,dt)-smooth(recoil,fast?.205:recoil*2,dt);
    const tail=fast?0:.13*(smooth(recoil,recoil*2,dt)-smooth(recoil*2,recoil*3,dt));
    const kick=gain*(pulse-strength*back+tail);
    x+=bank*kick;
    y+=Math.sqrt(1-bank*bank)*kick;
    roll+=bank*kick*.00056;
  }
  return {x,y,roll};
}

export function shakeEcho(camera:PerspectiveCamera,b:number){
  if(b<=383.86||b>=400)return;
  const {x,y,roll}=echoPose(b);
  const px=Math.tan(camera.fov*Math.PI/360)/540;
  camera.rotateX(Math.atan(y*px));
  camera.rotateY(Math.atan(x*px));
  camera.rotateZ(roll);
}
