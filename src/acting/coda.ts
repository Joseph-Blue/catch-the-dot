import type {Act} from './pose';
import {lerp,smooth} from '../time';

// Arrival beat, duration of the look, horizontal and vertical focus,
// eyelid opening, tilt and catchlight. Leave time to hold each thought.
type Look=[number,number,number,number,number,number,number];
const looks:Look[]=[
  [624,0,0,0,1,0,1],
  [624.74,.65,.05,.06,1.16,-.22,1.42],
  // Recognise the carousel, then scout the next landing before jumping.
  [625.72,.38,-.84,.36,.94,.34,1.12],
  [626.56,.54,-.62,.5,1.16,.18,1.23],
  [627.74,.57,-.25,-.73,.81,.61,.93],
  [628.69,.44,-.84,-.34,1.06,.28,1.08],
  [629.57,.36,-.21,-.77,1.11,.1,1.28],
  [630.74,.44,-.85,-.2,1.08,.29,1.19],
  // The horn looks like a safe perch until the plucking comb comes into view.
  [631.82,.54,-.14,-.79,.87,.39,1.05],
  [632.49,.41,.15,-.83,1.23,-.65,1.45],
  [633.21,.52,-.53,-.61,1.07,-.31,1.14],
  [634.27,.46,.37,.84,.88,.51,1.04],
  [635.13,.56,.23,.69,1.18,.05,1.33],
  [636.36,.59,-.16,-.52,1.03,-.17,1.25],
  [637.18,.45,.53,.31,1.21,-.29,1.38],
  [638.17,.5,.01,.04,1.03,0,1.25],
  // Hold still for the overhead mandala. Follow the opening rings, then
  // look down as the music box folds away under the marble.
  [640.64,.66,-.64,.11,1.09,.07,1.26],
  [642.42,1.22,.61,.27,1.12,-.13,1.31],
  [644.38,.69,.06,-.49,1.14,-.16,1.23],
  [645.88,.55,-.69,.21,.91,.17,1.1],
  [647.59,.56,.09,.77,.74,.69,.96],
  [648.51,.63,.16,.69,1.21,-.14,1.39],
  [650.45,.84,-.56,-.68,1.17,-.37,1.22],
  [651.71,.48,.54,-.47,.81,.52,1.04],
  [652.72,.46,.71,.34,1.11,.13,1.18],
  [653.67,.48,.31,-.78,.93,.34,1.04],
  // One last sideways glance at the lifting tonearm. As the record stops,
  // meet the audience, give a small blink and keep the smile through black.
  [654.84,.51,.12,.29,1.09,-.28,1.33],
  [655.87,.36,.85,.24,.93,.04,1.12],
  [657.33,.82,.01,.04,1.12,-.31,1.47],
  [659.34,.72,0,.02,.96,-.08,1.28],
];
export const act:Act=(p,b)=>{
  const i=Math.max(0,looks.findLastIndex(a=>a[0]<=b));
  const a=looks[i],z=looks[i+1]??a;
  const u=z===a?0:smooth(z[0]-z[1],z[0],b);
  p.x=lerp(a[2],z[2],u);
  p.y=lerp(a[3],z[3],u);
  p.open*=lerp(a[4],z[4],u);
  p.tilt=lerp(a[5],z[5],u);
  p.glint=lerp(a[6],z[6],u);
  const hold=(start:number,on:number,off:number,end:number)=>smooth(start,on,b)-smooth(off,end,b);
  p.squeeze=hold(627.82,627.98,628.09,628.32)+hold(633.33,633.53,633.77,634.12)
    +hold(651.78,651.97,652.1,652.33);
  p.smile=hold(637.92,638.31,639.34,639.82)+hold(648.68,649.1,649.54,649.96)
    +smooth(659.34,659.98,b);
  p.open*=1-hold(658.03,658.21,658.3,658.62);
  // Only add compression where the physical rig is rigid. The crane,
  // paper, horn and label already compress the ball at their contacts.
  p.stretch+=.056*hold(632.42,632.95,633.2,633.43)-.075*hold(633.43,633.6,633.71,634.05)
    +.062*hold(634.06,634.39,634.72,635.46)+.048*hold(647.94,648.46,648.88,649.57)
    -.066*hold(651.84,652,652.07,652.27)+.053*hold(652.14,652.47,652.81,653.33);
};
