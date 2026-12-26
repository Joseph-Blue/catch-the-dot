import type {Act} from './pose';
import {lerp,smooth} from '../time';

// Each gaze settles before the corresponding landing. Keep the eye line
// fixed on the target while the camera follows the glider into the folder.
type Look=[beat:number,x:number,y:number,open:number,tilt:number,glint:number,lead:number];
const looks:Look[]=[
 [232,0,0,1,0,1,0],
 [235.8,.71,.31,1.12,.18,1.08,.52],
 [237.3,.73,-.47,1,.28,1,.6],
 [238.21,.14,.19,1.13,0,1.28,.47],
 [239.39,.69,-.49,1,.08,1,.46],
 [240.57,-.52,-.38,.81,-.36,1.04,.49],
 [241.38,.67,-.44,1,.16,1,.31],
 [242.66,.04,.05,1.12,-.22,1.23,.56],
 // Hear the message, look into camera, then spot the folder lip.
 [243.92,.53,.23,1.18,.06,1.22,.5],
 [244.85,.09,.04,1.08,-.15,1.3,.44],
 [246.56,-.58,.11,.86,.48,1,.49],
 [247.29,.01,.61,1.23,-.16,1.27,.28],
 [248.12,.01,-.74,1.14,.23,1.05,.53],
 [248.82,-.84,-.36,.88,.67,1,.33],
 [249.88,-.43,-.74,.77,.76,1,.38],
 // Two affirmative checks, on the two "错" syllables.
 [250.55,.1,.06,1.17,0,1.28,.4],
 [251.51,.56,-.64,1.08,.03,1.1,.32],
 [252.16,.57,-.18,1.04,.09,1.18,.29],
 [252.62,.72,-.46,.88,.44,1,.53],
 [253.97,.26,-.82,.74,.73,1,.47],
 [254.73,-.18,.12,1.17,-.12,1.28,.43],
 // Stuck at 99%. Check the counter, the cancel button, then the viewer.
 [255.47,.86,.38,1.2,-.21,1.26,.42],
 [256.57,.77,.35,.57,-.43,.91,.44],
 [257.4,.71,-.64,.81,-.61,1.12,.26],
 [258.64,0,-.03,.68,-.84,1.36,.48],
 [260.26,0,.06,1.09,-.72,1.48,.83],
 [260.96,.85,.26,1.21,.08,1.27,.32],
 [261.78,.72,-.47,.91,.52,1,.44],
 [262.8,.1,.61,1.2,-.12,1.23,.52],
 // Track the shell, recoil, then look up into the smaller one.
 [265.21,-.79,.16,1.23,-.56,1.37,.38],
 [266.31,-.91,.06,.82,-.73,1.25,.52],
 [266.9,-.94,-.05,1.12,-.46,1.27,.31],
 [267.52,-.17,-.86,.89,-.13,1.25,.39],
 [268.54,.77,.16,1.23,-.18,1.38,.56],
 [269.53,.62,-.59,1.16,.14,1.2,.56],
 [270.12,.14,-.68,.83,.54,1.12,.42],
 [270.66,.87,.03,.88,.65,1.25,.43],
 [271.63,.15,-.77,.86,.36,1.08,.43],
 [272.6,-.78,.29,1.18,-.24,1.37,.53],
 [273.78,-.45,.48,1.14,-.35,1.46,.68],
 [274.87,.32,-.39,1.1,.09,1.25,.41],
 [275.65,.22,-.69,.87,.18,1.11,.44],
 [276.55,.62,.61,1.17,-.12,1.47,.48],
 [277.61,.16,.81,1.15,-.22,1.56,.61],
 [278.35,0,.63,1.17,-.14,1.51,.52],
 [279.28,.39,.68,1.08,-.05,1.36,.39],
 [279.69,-.66,.13,1.1,.14,1.33,.31],
 [279.99,.26,.31,1.06,-.03,1.23,.29],
];
export const act:Act=(p,b)=>{
 const i=Math.max(0,looks.findLastIndex(([at])=>b>=at));
 const a=looks[i],z=looks[i+1]??a;
 const u=a===z?0:smooth(z[0]-z[6],z[0],b);
 p.x=lerp(a[1],z[1],u);
 p.y=lerp(a[2],z[2],u);
 p.open*=lerp(a[3],z[3],u);
 p.tilt=lerp(a[4],z[4],u);
 p.glint=lerp(a[5],z[5],u);
 const hold=(start:number,end:number,attack=.16,release=.24)=>
   smooth(start-attack,start,b)*(1-smooth(end,end+release,b));
 p.smile=Math.max(hold(245.27,245.94,.18,.27),hold(250.52,251.02,.15),
   hold(254.65,255.03,.16),hold(272.11,272.48),hold(278.67,279.04,.3,.28));
 p.squeeze=Math.max(hold(247.67,247.83,.12,.16),hold(266.89,267.03,.11,.21));
 p.open*=1-hold(257.99,258.03,.12,.22);
 // Rest on the crease, then compress on each contact.
 p.stretch+=.10*hold(248.84,248.95,.105,.24)-.12*hold(248.66,248.68,.14,.09);
 for(const beat of [250.14,252,254.26]){
  const weight=beat===252?.79:1;
  p.squeeze=Math.max(p.squeeze,weight*hold(beat,beat+.11,.09,.125));
  p.stretch+=weight*(.06*hold(beat-.21,beat-.14,.19,.13)
   -.174*hold(beat+.08,beat+.11,.096,.111)+.101*hold(beat+.267,beat+.32,.081,.28));
 }
 for(const beat of [268,272,276]){
  const contact=hold(beat-.04,beat+.04,.13,.18);
  const rebound=hold(beat+.22,beat+.34,.14,.31);
  if(beat!==272)p.squeeze=Math.max(p.squeeze,contact);
  // The jumping paper already squashes its passenger at impact.
  p.stretch+=.38*(.089*rebound-.114*contact);
 }
};
