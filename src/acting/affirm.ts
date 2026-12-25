import type {Act} from './pose';
import {smooth} from '../time';

export const act:Act=(p,b)=>{
  if (b<107.67 || b>=120) return;
  const hold=(enter:number,peak:number,leave:number,end:number)=>
    smooth(enter,peak,b)-smooth(leave,end,b);

  // The first “你值得” takes the medallion by surprise. On the repeat,
  // look from the gold stars back to the viewer and smile.
  const wake=hold(107.67,107.76,107.84,108.26);
  const startled=hold(108.08,108.57,108.96,109.55);
  const stars=hold(108.38,108.74,109.13,109.54);
  const pleased=hold(109.71,110.12,110.5,110.97);
  const nod=hold(109.93,110.15,110.23,110.64);

  // Look up before leaving the setting, then meet the viewer's gaze
  // on “认真”. The long final vowel resolves into a second, softer smile.
  const lookUp=hold(110.78,111.39,111.89,112.57);
  const ready=hold(111.11,111.45,111.53,111.7);
  const takeoff=hold(111.52,112.03,112.18,112.94);
  const sincere=hold(112.04,112.62,113.58,114.37);
  const warm=hold(113.38,114.42,114.93,115.63);
  const reply=hold(114.87,115.41,115.96,116.49);

  // Track the approaching hook through the downward arc.
  const spot=hold(116.25,116.87,117.18,117.66);
  const follow=hold(116.42,117.05,118.74,119.56);
  const align=hold(117.67,118.51,119.04,119.64);
  const brace=hold(117.42,118.13,119.12,119.45);
  const catchHook=hold(119.24,119.5,119.59,119.87);
  const rebound=hold(119.61,119.78,119.8,120);

  p.x=.58*stars-.17*lookUp-.58*align;
  p.y=-.23*stars+.81*lookUp-.12*nod-.84*follow+.28*align;
  p.open*=1-.96*wake+.22*startled+.085*lookUp+.12*warm+.21*spot-.16*brace;
  p.glint+=.23*startled+.19*sincere+.43*warm+.12*spot;
  p.tilt+=-.23*startled+.27*sincere-.37*warm+.59*brace;
  p.smile=Math.max(pleased,.91*reply);
  p.squeeze=.9*catchHook;
  p.stretch+=-.046*nod-.058*ready+.078*takeoff+.039*brace-.092*catchHook+.031*rebound;
};
