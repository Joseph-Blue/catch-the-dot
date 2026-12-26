import {lerp,smooth} from '../time';
import type {Act} from './pose';

// Beat at which the eyes settle, gaze, aperture, brow, catchlight, lead in beats.
// Leave enough stillness between saccades to read the target, even in the tunnel.
type Look=[beat:number,x:number,y:number,open:number,tilt:number,glint:number,lead:number];
const looks:Look[]=[
  [440,0,0,1,0,1,0],
  // A glance between the rollers, then size up the mouth of the chute.
  [440.67,-.72,-.29,1.16,-.21,1.13,.47],
  [441.55,.84,.04,1.18,-.24,1.15,.34],
  [442.24,.05,-.63,.78,.31,1,.5],
  [443.26,.02,.66,1.12,.09,1.16,.5],
  [445.6,-.36,.57,.8,.58,.97,.49],
  [446.7,.47,.39,.91,.49,1,.32],
  [447.68,.01,.56,.76,.79,.95,.53],
  [449.48,0,.31,1.17,.25,1.12,.87],
  [450.75,.12,.29,.65,.87,.86,.66],
  [452.46,-.7,.02,1.18,-.32,1.15,.53],
  // Follow the impending bank, not every passing sheet. The opening turns pink.
  [454.26,.66,-.15,.85,.46,1.06,.56],
  [455.58,.39,.35,1.09,.13,1.12,.54],
  [457.12,-.49,.18,1.24,-.17,1.37,.86],
  [459.18,.12,.57,1.17,-.08,1.36,.87],
  // See the paper below, then look up into the last close-up of the fill.
  [460.44,-.07,-.71,1.17,-.28,1.22,.54],
  [460.95,-.12,-.48,.98,-.49,1.15,.35],
  [461.56,.01,.00,1.22,-.09,1.45,.44],
  [462.19,.06,-.23,1.16,-.15,1.32,.32],
  [462.72,-.1,-.68,.96,-.33,1.15,.44],
  [463.41,-.29,-.14,1.04,-.18,1.15,.33],
  [463.82,.01,.03,1.1,-.27,1.39,.95],
  [466.3,.21,-.59,1.07,-.16,1.18,.57],
  [467.79,-.15,-.69,.86,.29,.98,.66],
  [469.28,.06,.04,1.1,-.17,1.31,.63],
  [470.63,-.72,-.41,1.18,-.49,1.35,.59],
  [471.66,-.69,-.32,.84,-.28,1.09,.68],
  // The ball is off screen from 472 to 484 as the paper folds.
  [484,-.53,-.68,1.04,-.34,1.23,1],
  [487.67,-.22,-.86,1.19,-.39,1.29,1.49],
  [488.77,.11,-.65,.83,-.42,1.1,.61],
  [490.16,.03,-.79,1.17,-.28,1.29,.68],
  [491.78,0,-.51,.64,.29,.92,.77],
  // Two smaller rebounds melt into a smile, then a soft look at the listener.
  [492.76,.17,-.51,.88,-.24,1.27,.57],
  [494.58,-.11,-.12,.83,-.29,1.32,.61],
  [496,-.42,.21,.94,-.32,1.21,1.14],
];

export const act:Act=(p,b)=>{
  const i=Math.max(0,looks.findLastIndex(row=>row[0]<=b));
  const a=looks[i],z=looks[i+1]??a;
  const u=z===a?0:smooth(Math.max(a[0],z[0]-z[6]),z[0],b);
  p.x=lerp(a[1],z[1],u);
  p.y=lerp(a[2],z[2],u);
  p.open*=lerp(a[3],z[3],u);
  p.tilt=lerp(a[4],z[4],u);
  p.glint=lerp(a[5],z[5],u);

  const pulse=(start:number,inEnd:number,outStart:number,end:number)=>
    smooth(start,inEnd,b)-smooth(outStart,end,b);
  p.squeeze=pulse(450.82,451.09,451.66,452.08)+pulse(463,463.08,463.16,463.34)
    +pulse(491.55,491.86,492.13,492.39);
  p.smile=pulse(464.51,464.94,465.66,466.1)+pulse(492.5,492.98,493.89,494.6);
  const impact=(beat:number)=>pulse(beat-.18,beat,beat+.04,beat+.28);
  p.stretch=1-.057*(impact(442)+impact(444)+impact(446)+impact(448))
    +.07*pulse(450.67,451.28,451.67,452.67)-.047*impact(460)
    +.048*pulse(462.52,462.91,462.98,463.07)-.14*pulse(462.99,463.09,463.14,463.31)
    +.056*pulse(463.16,463.35,463.39,463.69)
    +.04*pulse(465,465.49,465.79,466.46)-.069*impact(468)
    +.055*pulse(489.66,491.16,491.69,491.97)-.098*impact(492)
    +.041*pulse(492.2,492.49,492.64,493.19)-.036*impact(493.43)-.018*impact(494.23);
};
