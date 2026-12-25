import type {Act} from './pose';
import {smooth} from '../time';

export const act:Act=(p,b)=>{
  const hold=(a:number,on:number,off:number,z:number)=>
    smooth(a,on,b)-smooth(off,z,b);

  // The cup comes up underneath. Find the winding key on the right,
  // then follow the charge lamps up before looking straight ahead.
  const cup=hold(320.18,320.53,321.74,322.11);
  const key=hold(321.84,322.21,323.15,323.54);
  const lights=hold(323.15,323.54,324.23,324.66);
  const lift=hold(320.59,321.01,321.94,322.37);
  const focus=hold(324.22,324.86,325.43,326.02);
  const brace=hold(325.38,325.65,326.02,326.29);
  const flight=hold(326.06,326.36,326.88,327.42);

  p.x=.68*key+.81*lights;
  p.y=-.81*cup-.58*key+lights*(-.52+.7*smooth(323.69,324.35,b))
    +.35*focus+.13*flight;
  p.open*=1+.19*lift-.32*focus+.23*flight;
  p.tilt=-.41*cup-.24*key+.83*focus-.17*flight;
  p.glint=1+.29*lift-.14*focus+.4*flight;
  p.squeeze=brace;

  // The first two ratchet stops are light. At the last one the ball
  // crouches, then springs clear of the cup and relaxes into the wipe.
  p.stretch+=.034*lift-.033*hold(323.11,323.36,323.41,323.64)
    -.042*hold(324.14,324.37,324.42,324.64)
    -.072*hold(325.12,325.52,325.92,326.22)
    +.084*hold(326.15,326.43,326.61,327.19);
};
