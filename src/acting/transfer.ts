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
 [251.51,.82,-.19,1.12,.03,1.1,.32],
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
 // The three sheets catch the dot in turn. On the last bounce
 // it finally relaxes and looks up towards the light.
 [265.42,-.53,-.68,1.21,-.71,1.37,.38],
 [267.52,-.09,-.86,.83,-.69,1.25,.7],
 [268.54,.77,.16,1.23,-.18,1.38,.56],
 [269.53,.72,-.16,1.08,.14,1.2,.56],
 [270.51,.57,-.57,.93,.29,1.12,.42],
 [271.63,.15,-.77,.86,.36,1.08,.43],
 [272.6,-.73,.19,1.18,-.24,1.37,.53],
 [273.78,-.35,.48,1.14,-.35,1.46,.68],
 [274.87,-.48,-.63,1.1,.09,1.25,.41],
 [275.65,-.03,-.8,.87,.18,1.11,.44],
 [276.46,.59,.57,1.17,-.12,1.47,.48],
 [277.61,.44,.61,1.21,-.22,1.5,.46],
 [278.25,0,0,1,0,1,.44],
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
   hold(254.65,255.03,.16),hold(272.11,272.48),hold(276.41,277.05,.18,.35));
 p.squeeze=hold(247.67,247.83,.12,.16);
 p.open*=1-hold(257.99,258.03,.12,.22);
 for(const beat of [250.14,254.26,268,272,276]){
  const contact=hold(beat-.04,beat+.04,.13,.18);
  const rebound=hold(beat+.22,beat+.34,.14,.31);
  if(beat!==272)p.squeeze=Math.max(p.squeeze,contact);
  // The jumping paper already squashes its passenger at impact.
  p.stretch+=(beat<260?1:.38)*(.089*rebound-.114*contact);
 }
};
