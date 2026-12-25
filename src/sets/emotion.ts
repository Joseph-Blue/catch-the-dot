import {lerp,smooth} from '../time';

export type Mood=ReturnType<typeof emotion>;

// Gaze is in the camera tangent plane: right and up are positive. Every row
// is a landing, followed by a hold until the next saccade starts. A quick
// look takes ~5 frames. A reluctant one can take more than half a second.
type Pose=[beat:number,x:number,y:number,open?:number,tilt?:number,glint?:number,lead?:number];
const poses:Pose[]=[
 [-2,0,0],
 // The falling punctuation lands on the rocket. It beams at "好问题",
 // then checks the launch pad and braces as the engine catches.
 [360.4,-.04,-.59,1.12,-.34,1.17,.4],
 [361.52,.03,-.83,1.22,-.18,1.16,.42],
 [362.22,0,.05,1.12,0,1.26,.49],
 [364.54,-.52,-.51,.77,.22],
 [365.39,.16,.85,.69,.76,1,.37],
 [366.53,.21,.76,1.23,.15,1.22,.47],
 [367.93,.72,.31,1.06,.08],
 [369.64,.21,.04,1.16,0,1.25,.64],
 [371.51,-.53,.18,1.01,.24],
 [373.46,.05,.09,.93,.38,1,.54],
 [375.95,.17,.56,.78,.85],
 // It breaks eye contact just before the qualifier. When the rocket
 // returns from behind the sign, the eyes are still looking back at it.
 [378.22,.04,.08,1.08,0,1.09,.53],
 [379.26,-.88,-.28,.63,-.69,.84,.34],
 [383.01,-.95,-.15,.58,-.74,.78],
 [383.91,-.78,.41,.74,-.66,.92],
 [385.2,.7,-.33,.69,-.86,.92,.36],
 // Look into the bend, then pick up the far rim of the rings on the
 // way out. The cockpit moves across the screen before its nose turns.
 [386.55,.32,.78,.88,-.71,1.2,.63],
 [387.88,.71,.54,.79,-.37,1,.49],
 [389.14,.91,-.04,1.01,-.22,1.16,.83],
 [390.27,.63,-.61,1.13,-.35,1.2,.8],
 [391.24,.07,-.83,1.19,-.59,1.19,.58],
 [392.23,-.8,-.38,1.02,-.55,1,.75],
 [393.16,-.88,-.08,.93,-.55,1,.45],
 [394.69,-.4,.68,1.11,-.14,1.1,.64],
 [395.4,.69,.19,.96,-.38,1.07,.46],
 [396.31,.78,-.26,.52,-.88,.81,.46],
 [397.2,-.79,-.02,.62,-.68,.86,.24],
 [397.94,0,.57,1.22,-.65,1.26,.41],
 // Qualifiers on the wheels, a nervous check of the stamping line,
 // and finally the accordion's reversal. Look across *before* the jump.
 [400.46,.82,-.53,.69,-.64,.91],
 [401.82,-.91,-.32,.51,-.84,.86,.32],
 [403.21,-.35,.05,.77,-.38,.97,.55],
 [403.95,.71,-.21,.94,.52],
 [406.61,-.75,.18,1.03,-.42,1.08,.43],
 [408,.72,-.41,.91,.3],
 [409.7,-.88,.26,1.17,-.21],
 [410.52,.72,-.12,1.02,.28],
 [411.89,-.72,.24,1.13,-.19],
 [412.7,.65,-.14,.88,.27],
 [414.89,-.11,-.55,.66,-.65,1,.59],
 [416.2,.86,-.42,.78,-.59],
 [416.88,.9,.09,.94,-.38,1.06,.39],
 [417.39,.49,-.7,.83,-.51,1,.33],
 [417.86,-.91,-.15,1.14,-.24,1.2,.46],
 [418.62,-.7,-.52,.97,-.18,1.12,.46],
 [419.42,-.7,.04,.71,-.41],
 [420.06,.7,-.25,.8,.56],
 [422.58,-.6,.26,1.1,-.44,1.23],
 [424.1,-.69,-.51,.94,.23],
 [425.72,.82,.21,1.07,-.29],
 [426.62,-.5,-.36,.73,.33],
 [427.84,.85,.09,1.13,-.43],
 [429.28,-.71,-.08,.68,-.41,1,.53],
 [430.58,0,.04,.53,-.76,.81,.68],
 [431.48,.03,-.78,1.23,-.32,1.21,.33],
 // Released: follow a sheet, notice the viewer, see the paper corridor.
 [432.88,.71,.38,1.17,-.39,1.16],
 [434.71,-.66,.4,.97,-.37,1.07,.48],
 [436.45,-.13,.18,1.14,-.5,1.32,.77],
 [437.92,0,.04,.89,-.54,1.22,.66],
 [439.32,.79,-.56,1.23,-.12,1.2],
 [440,0,0]
];

// A few scripted closures land with the consonants or bridge gaze changes.
// Fractional beat offsets avoid a mechanical "blink on every kick" pattern.
const closures=[
  2.74,9.02,13.61,21.84,27.76,34.51,42.01,49.03,55.09,64.97,
  82.83,92.23,101.55,109.22,119.05,127.73,132.52,141.16,151.37,158.44,
  163.61,173.1,183.78,190.66,196.18,205.13,217.42,228.02,
  237.88,243.61,251.88,257.34,268,277.17,
  283.79,290.8,300.67,311.23,318.05,323.35,
  329.31,336.86,345.57,350.99,357.09,
  364.21,371.33,378.98,384.82,390.48,396.02,402.87,410.35,
  415.68,420.01,426.28,434.49,
  442.07,451.41,459.34,468.25,487.75,
  499.48,508.14,517.39,529.92,538.41,545.62,554.08,
  563.86,574.16,581.07,592.61,604.35,615,622.05,
  629.94,633.54,645.27,653.98,
];

export function blink(t:number,b:number){
  const i=closures.findIndex(v=>v>b-.47);
  if(i<0)return 1;
  const d=b-closures[i];
  const width=t>193?1.56:1;
  return 1-smooth(-.153,-.021,d/width)+smooth(.044,.268,d/width);
}

// Time-independent sampling makes scrubbing and parallel rendering identical.
export function emotion(t:number,b:number){
  const i=Math.max(0,poses.findLastIndex(row=>row[0]<=b));
  const [a,x0,y0,h0=1,r0=0,g0=1]=poses[i];
  const [z,x1,y1,h1=1,r1=0,g1=1,lead=.29]=poses[i+1]??poses[i];
  const u=z>a?smooth(Math.max(a,z-lead),z,b):0;
  const x=lerp(x0,x1,u),y=lerp(y0,y1,u),tilt=lerp(r0,r1,u);
  const open=lerp(h0,h1,u)*blink(t,b),glint=lerp(g0,g1,u);
  const hold=(start:number,end:number,rise=.22,fall=.28)=>
    smooth(start-rise,start,b)*(1-smooth(end,end+fall,b));
  const smile=hold(362.27,363.59)+hold(369.77,370.52);
  const squeeze=hold(361.79,361.93,.14,.16)+hold(365.74,366.13)
    +hold(394.03,394.34)+hold(431.91,432.34,.17,.32);
  const stretch=1+.062*hold(360.49,361.39,.45,.22)
    -.088*hold(365.58,365.84,.61,.22)+.046*hold(366.23,366.57,.24,.72)
    // The ball shares the rocket's local axis. Load it against the rim
    // when the pilot pulls up, banks and accelerates out of the turn.
    -.093*hold(386.31,386.52,.36,.28)+.066*hold(386.86,387.09,.27,.51)
    -.067*hold(389.11,389.32,.46,.35)+.042*hold(389.81,390.01,.3,.45)
    -.092*hold(391.74,392.03,.48,.33)+.075*hold(392.48,392.63,.31,.57)
    -.084*hold(394.04,394.33,.33,.22)+.063*hold(394.73,394.89,.28,.5)
    +.091*hold(397.37,398.12,.31,.47)-.12*hold(431.93,432.04,.2,.2)
    +.083*hold(432.26,432.42,.21,.51);
  return {x,y,open,tilt,smile,squeeze,stretch,glint};
}
