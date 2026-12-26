import type {Act} from './pose';
import {lerp,smooth} from '../time';

// A look lands on the specified beat, then holds until the next lead-in.
type Look=[at:number,x:number,y:number,eyes:number,brow:number,spark:number,lead:number];
const looks:Look[]=[
  [204,0,0,1,0,1,0],
  [204.43,.79,.15,1.21,-.24,1.32,.40], // spot the bell
  [205.58,.19,.03,1.08,.16,1.11,.61],
  [206.28,.04,-.78,.81,.64,.96,.34],
  // Read the next pad just before ricocheting to it.
  [207.33,.47,.76,1.12,-.13,1.18,.32],
  [208.28,-.77,-.45,.91,.41,1,.33],
  [209.27,.87,.04,.81,.69,.96,.34],
  [210.31,-.74,.47,1.04,.26,1.05,.34],
  [211.46,.3,-.19,1.09,-.21,1.21,.52],
  // Pause to take in the spiral. Follow the far aperture, not each lamp.
  [212.46,.16,.04,1.24,-.19,1.48,.61],
  [213.63,-.39,-.47,1.14,-.12,1.29,.67],
  [214.74,.44,.05,1.06,.11,1.14,.68],
  [216.09,.46,.51,1.18,0,1.34,.78],
  [217.45,-.68,.28,1.08,.24,1.04,.86],
  [218.38,-.22,-.21,.67,.79,.93,.54],
  [219.09,.02,.04,.73,.72,1,.48],
  [219.96,0,.13,1.24,-.16,1.44,.36],
  [220.66,0,0,1.02,0,1.15,.41],
  // Hold one expression through the red match cut. Then notice the drop.
  [221.96,0,.06,1.04,0,1.1,.32],
  [222.38,.02,-.82,1.24,-.48,1.38,.32],
  [223.57,.02,-.54,.76,.52,.94,.56],
  [224.43,-.48,-.21,1.13,-.09,1.16,.52],
  [225.71,.24,.24,1.04,.13,1.06,.47],
  [226.62,.09,-.44,.84,.33,1.01,.43],
  [227.53,0,.12,1.09,-.05,1.31,.58],
  [228.37,-.34,-.53,1.06,.06,1.18,.29],
  [228.86,-.45,.41,1.16,-.15,1.21,.31],
  [229.37,.25,-.61,1.13,.38,1.34,.28],
  [229.69,.58,.2,1.19,-.23,1.29,.22], // screen-left exit to the paper
  [230.15,-.69,.28,.81,.69,1,.34],
  [230.87,-.41,.15,1.07,.14,1.18,.43],
  [231.63,0,0,1,0,1,.53],
];

export const act:Act=(p,b)=>{
  const i=Math.max(0,looks.findLastIndex(row=>row[0]<=b));
  const from=looks[i],to=looks[i+1]??from;
  const u=from===to?0:smooth(to[0]-to[6],to[0],b);
  p.x=lerp(from[1],to[1],u);
  p.y=lerp(from[2],to[2],u);
  p.open*=lerp(from[3],to[3],u);
  p.tilt=lerp(from[4],to[4],u);
  p.glint=lerp(from[5],to[5],u);
  const hold=(start:number,end:number,rise=.18,fall=.22)=>
    smooth(start-rise,start,b)*(1-smooth(end,end+fall,b));
  p.squeeze=hold(206.93,207.05)+hold(210.94,211.12)+hold(219.22,219.52)
    +hold(223.91,224.09)+.69*hold(226.95,227.07);
  p.smile=hold(215.05,215.63,.26,.32)+hold(220.71,221.94,.31,.27)
    +hold(227.76,228.18,.24,.18)+hold(228.43,228.54,.095,.13);
  p.squeeze+=.89*hold(229.465,229.53,.09,.126)+hold(229.954,230.061,.092,.116);
  // Both rigs already flatten on impact; add just a touch of rebound.
  p.stretch+=.043*hold(207.23,207.38)+.047*hold(211.26,211.53)
    +.057*hold(219.97,220.3,.28,.38)+.059*hold(222.48,223.52,.47,.29)
    +.043*hold(224.29,224.54);
};
