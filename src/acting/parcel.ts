import type {Act} from './pose';
import {smooth} from '../time';

export const act:Act=(p,b)=>{
  // Fly in from frame left, looking down and right at the landing pad.
  const cue=(from:number,to:number)=>smooth(from,to,b);
  const aim=cue(90.88,91.25)-cue(91.91,92.24);
  const hit=cue(92.10,92.22)-cue(92.33,92.51);
  const rebound=cue(92.34,92.58)-cue(92.94,93.33);

  // The left flap lifts first. Catch sight of it, then meet the viewer's eyes.
  const glance=cue(92.35,92.61)-cue(92.96,93.24);
  const trust=cue(93.05,93.41)-cue(93.79,94.14);
  const smile=cue(93.78,94.11)-cue(94.94,95.32);
  p.x=.86*aim-.72*glance;
  p.y=-.46*aim+.3*glance+.12*trust;
  p.tilt=.32*aim-.22*trust;
  p.open*=1+.23*rebound+.08*trust;
  p.squeeze=hit;
  p.glint+=.13*rebound+.44*trust;
  p.smile=smile;
  // The parcel geometry already squashes on impact at 92.26.
  p.stretch+=.04*rebound-.026*smile;
};
