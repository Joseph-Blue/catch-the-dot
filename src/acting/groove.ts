import type {Act} from './pose';
import {lerp,smooth} from '../time';

// The needle is on the right of the record. The microscopic dolly overtakes
// the ball and the needle then falls behind it. Each row gives the arrival
// of a look and how far in advance to start moving the pupils and lids.
type Look=[beat:number,lead:number,x:number,y:number,open:number,tilt:number,glint:number];
const looks:Look[]=[
  [161,0,0,0,1,0,1],
  [161.35,.34,.54,-.62,1.18,-.19,1.18],
  [162.14,.38,.86,.11,1.05,.09,1.07],
  [163.19,.53,.13,.06,.87,.37,1],
  // The first scratch is a surprise. It gets the timing of the second.
  [164.31,.26,.86,-.12,1.22,-.36,1.31],
  [165.14,.28,-.66,.22,1.09,-.16,1.14],
  [165.95,.34,.53,.1,.68,.71,1],
  [166.59,.38,.04,.07,1.05,.05,1.14],
  [168.38,.55,.91,.02,1.13,.12,1.1],
  [170.18,.66,.79,-.31,.65,.75,.89],
  [171.88,.32,-.41,.12,1.17,-.29,1.2],
  [172.42,.24,.73,.04,1.1,.12,1.14],
  [173.15,.28,-.57,-.1,.83,.53,.98],
  [173.93,.31,.76,.23,1.03,.44,1.1],
  [174.68,.34,.12,.04,.91,.19,1.12],
  [175.84,.4,.91,-.4,1.22,-.36,1.3],
  // Red enters from camera left beside the bright stylus. Look at the tip,
  // recoil from the sparks and then look back at the rows of moving keys.
  [178.32,.74,.85,-.42,1.21,-.43,1.36],
  [179.21,.31,.61,-.73,1.12,-.38,1.22],
  [179.92,.29,.24,.43,.68,.47,.94],
  [180.57,.28,.83,.34,1.16,-.31,1.27],
  [181.15,.28,-.62,.18,1.01,.26,1.03],
  [181.92,.29,-.18,.71,.74,.8,.97],
  [182.68,.4,.14,.04,1.13,.19,1.14],
  [183.66,.27,.44,-.75,.94,.42,1.05],
  [184.38,.33,-.61,.37,1.16,-.21,1.22],
  [185.16,.52,.04,.09,.76,.61,1.04],
  // Hold eye contact over the exact sphere match at 186.32. Only then
  // glance over at the repeated character arriving on screen left.
  [185.92,.48,.01,.04,1.21,-.19,1.32],
  [186.74,.26,-.84,.19,1.11,-.38,1.19],
  [187.44,.27,-.67,-.34,.76,.51,.98],
  [188.47,.39,.71,.08,1.04,.29,1.07],
  [189.34,.26,-.67,.18,.81,.64,.96],
  [190.29,.48,.03,.01,1.04,.12,1.12],
  [191.81,.28,-.21,-.74,1.17,-.39,1.24],
  // Drum skins already squash the body. The eyes lead each new landing.
  [192.44,.3,.49,.53,1.2,-.35,1.3],
  [193.03,.36,.46,-.66,1.05,.09,1.08],
  [193.58,.29,-.07,.18,.89,.47,.98],
  [194.38,.33,-.44,.49,1.16,-.24,1.24],
  [195.39,.42,-.7,.13,.86,.44,1.02],
  [196.14,.45,.04,-.32,.92,.12,1.02],
  // From above the next skin rolls in on the right. Brace, glance up at
  // the cymbal on the rebound, then pick out the following drum.
  [196.66,.34,.68,-.4,1.17,-.28,1.23],
  [197.05,.24,.29,-.77,.81,.52,.97],
  [197.53,.32,.72,-.22,1.1,-.14,1.19],
  [197.96,.28,.24,-.67,.82,.5,1],
  [198.48,.32,-.47,.68,1.23,-.32,1.29],
  [198.85,.24,.61,-.32,1.09,.11,1.18],
  [199.12,.16,.28,-.68,.89,.43,1.01],
  [199.82,.62,.62,-.51,.97,.23,1.11],
  [200.46,.34,.37,.67,1.2,-.39,1.31],
  [201.21,.42,.05,.08,1.06,-.14,1.18],
  [202.41,.32,-.62,-.31,.92,.34,1.04],
  [203.4,.43,.72,.45,1.17,-.23,1.23],
  [204,.31,0,0,1,0,1],
];

export const act:Act=(p,b)=>{
  const i=Math.max(0,looks.findLastIndex(row=>row[0]<=b));
  const a=looks[i],z=looks[i+1]??a;
  const u=z===a?0:smooth(z[0]-z[1],z[0],b);
  p.x=lerp(a[2],z[2],u);
  p.y=lerp(a[3],z[3],u);
  p.open*=lerp(a[4],z[4],u);
  p.tilt=lerp(a[5],z[5],u);
  p.glint=lerp(a[6],z[6],u);
  const hold=(start:number,end:number,lead=.21,tail=.25)=>
    smooth(start-lead,start,b)*(1-smooth(end,end+tail,b));
  p.smile=hold(166.53,167.35)+hold(174.63,175.17)
    +hold(182.84,183.22)+hold(190.59,191.26)+hold(201.38,202.04);
  p.squeeze=hold(179.56,179.72,.14,.18)+hold(193.95,194.1,.16,.2)
    +hold(195.96,196.25)+hold(197.97,198.055,.12,.14)+hold(199.97,200.1,.15,.17);
  p.stretch+=.045*hold(161.33,161.54)-.036*hold(179.54,179.68)
    +.055*hold(182.24,182.62,.26,.45)+.032*hold(185.54,185.79,.33,.21)
    +.046*hold(192.32,192.53)+.047*hold(200.36,200.57);
};
