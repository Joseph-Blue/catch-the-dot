import type {Act} from './pose';
import {smooth} from '../time';

export const act:Act=(p,b)=>{
  const cue=(start:number,peak:number,hold:number,end:number)=>
    smooth(start,peak,b)*(1-smooth(hold,end,b));
  // Land under the tray and listen for the left delivery chute.
  const fall=cue(80.61,81.04,81.85,82.1);
  const left=cue(82.15,82.58,84.47,85.87);
  const ready=cue(83.05,83.52,84.37,84.84);
  const track=cue(84.1,84.74,85.68,86.11);
  // First “懂” — a soft catch, followed by a very satisfied grin.
  const catchA=cue(85.9,86.04,86.09,86.27);
  const smug=cue(85.93,86.24,86.78,87.13);
  // Jump early for the feint, then track the letter as it sails overhead.
  const right=cue(86.82,87.17,88.12,88.69);
  const bluff=cue(87.32,87.63,87.99,88.16);
  const high=cue(88.03,88.46,89.58,89.94);
  const miss=cue(88.41,88.73,89.08,89.85);
  const chase=cue(88.77,89.17,89.59,89.86);
  const catchB=cue(89.89,90.04,90.09,90.24);
  const release=cue(90.24,90.39,90.6,90.77);

  p.x+=-.9*left+.89*right-.94*miss;
  p.y+=-.54*fall+.118*left+.86*track+.149*right+.83*high;
  p.open*=1+.19*fall-.27*ready+.13*track+.21*bluff+.22*miss;
  p.tilt+=.81*ready-.66*bluff-.53*miss+.84*chase;
  p.smile=smug+release;
  p.squeeze=catchB;
  p.glint+=.2*track+.45*bluff+.37*miss;
  p.stretch+=.062*fall-.077*cue(82.09,82.24,82.31,82.51)
    -.084*catchA+.039*smug+.062*chase-.114*catchB+.055*release;
};
