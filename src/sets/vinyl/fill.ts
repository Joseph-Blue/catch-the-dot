import {clamp,lerp,ramp,smooth} from '../../time';
import type {XYZ} from './studio';

// The two syncopated horn stabs precede the final downbeat. Keep wheel
// velocity continuous as the intervals contract to half a beat and brake
// the empty white drum exactly under the paper on 231.
export const stabs=[228.5,229.5,230];
const cues=[227,...stabs,231];
const velocity=[1,.8,4/3,1.68,0];
export function fillClock(beat:number){
 if(beat<=227)return beat;
 if(beat>=231)return 231;
 const i=cues.findLastIndex(t=>beat>=t);
 const span=cues[i+1]-cues[i],u=(beat-cues[i])/span;
 return 227+i+u*u*(3-2*u)+u*(1-u)*span*((1-u)*velocity[i]-u*velocity[i+1]);
}

export function drumFill(b:number){
 const side=smooth(225.82,227.48,b)*(1-smooth(230.12,231.09,b));
 const weight=smooth(226.85,227.16,b)*(1-smooth(230.73,231,b));
 const i=clamp(cues.findLastIndex(t=>b>=t),0,3);
 const u=ramp(cues[i]+.041,cues[i+1]-.034,b);
 const arc=4*u*(1-u),air=1.19*arc*arc/(arc+.19);
 const lift=air*[1.96,1.77,1.33,1.65][i];
 const drift=air*[-.46,.43,-.24,.32][i];
 const hits=stabs.map((at,k)=>{
  const age=b-at;
  const depth=[.238,.28,.336][k];
  const down=smooth(-.144,-.018,age)*(1-smooth(.028,.185,age));
  const recoil=Math.sin(Math.PI*ramp(.13,.333,age))**2;
  const skin=-depth*down+.064*recoil;
  const kick=smooth(-.068,.025,age)*(1-smooth(.025,.257,age));
  return {age,skin,kick,down};
 });
 const kick=hits.reduce((v,h,k)=>v+h.kick*(.62+k*.19),0);
 const squash=hits.reduce((v,h,k)=>v+h.down*(.242+k*.052),0);
 const bounce=hits.reduce((v,h)=>v+h.skin,0);
 const stretch=1-squash+.134*4*air*(1-air);
 const exit=smooth(230.061,231,b);
 return {side,weight,lift,drift,hits,kick,stretch,bounce,exit};
}

export function fillView(b:number,side:number,kick:number,eye:XYZ,at:XYZ){
 // Travel down beside the rim, hold the drum in shot through all three
 // accents, then meet the top-down letter hand-off on the same axis.
 const sweep=1-2*smooth(227.36,230.34,b);
 // Return X before the boom reaches vertical, where a very small
 // sideways offset would spin lookAt around its up vector.
 const view:XYZ=[.65*sweep*(1-smooth(230.1,230.76,b)),4.9-.25*kick,.46+.41*kick];
 const target:XYZ=[0,1.05-.125*kick,4.41];
 for(let j=0;j<3;j++){
  eye[j]=lerp(eye[j],view[j],side);
  at[j]=lerp(at[j],target[j],side);
 }
 return side*(.074*sweep+.028*kick);
}
