import type {Act} from './pose';
import {lerp,smooth} from '../time';

// Arrival, gaze X/Y, openness, inner tilt, catchlight, anticipation in beats.
type Cue=[number,number,number,number,number,number,number];
const marks:Cue[]=[
 [328,0,0,1,0,1,0],
 // The knob looks down the lever, then follows the three white-on-blue tiles.
 [328.69,-.78,-.42,1.15,-.1,1.2,.44],
 [329.06,-.75,-.42,.71,.54,1,.23],
 [329.84,-.94,.31,1.12,.21,1.14,.44],
 [330.61,-.74,.42,1.13,.13,1.14,.19],
 [331.26,-.57,.54,1.05,-.04,1.23,.23],
 [331.58,.03,.08,.98,0,1.26,.25],
 // Triumph, a glance back at the meter, and the uneasy qualification.
 [333.2,-.66,.65,1.15,-.06,1.29,.53],
 [335.14,-.87,.13,1.21,-.47,1.32,.37],
 [336.24,-.83,-.33,.64,-.72,.63,.63],
 [336.95,-.85,-.32,.55,.42,.91,.29],
 [337.83,-.92,.27,1.11,.23,1.04,.38],
 [338.61,-.79,.38,.92,-.31,1.04,.23],
 [339.37,-.58,.54,.72,-.73,1.16,.24],
 [339.92,.02,.04,.53,-.86,1.17,.32],
 [340.72,.05,.16,1.22,-.61,1.38,.33],
 [341.19,0,0,1.04,-.28,1.1,.32],
 // The first loupe arrives from the top left. Track the replicas, then
 // make direct eye contact when the camera dives into the centre glass.
 [342.13,-.86,.38,1.18,-.29,1.28,.41],
 [342.94,-.02,.06,.68,.54,.86,.42],
 [343.82,.65,.63,1.23,-.42,1.29,.31],
 [344.46,-.36,.82,1.14,-.24,1.23,.36],
 [345.19,-.76,-.53,1.11,-.36,1.23,.37],
 [346.21,.78,-.39,1.08,-.46,1.21,.47],
 [347.28,.64,.57,.63,.71,.84,.49],
 [348.4,.06,.01,.61,.59,.91,.41],
 [349.59,0,.12,1.21,-.68,1.47,.68],
 [350.65,0,0,1.14,-.53,1.38,.43],
 [351.32,0,0,.74,.29,.86,.31],
 // The main sphere is hidden while the seven exposed layers separate.
 [356.64,0,0,.7,-.55,.82,.37],
 [357.46,-.39,.34,1.22,-.52,1.4,.52],
 [358.12,.63,.16,1.08,-.25,1.27,.31],
 [358.75,0,.06,.93,-.12,1.15,.39],
 [359.69,0,0,1,0,1,.41]
];
export const act:Act=(p,b)=>{
 const i=Math.max(0,marks.findLastIndex(row=>row[0]<=b));
 const [a,x,y,h,r,g]=marks[i];
 const [z,u,v,k,j,l,d]=marks[i+1]??marks[i];
 const w=z===a?0:smooth(Math.max(a,z-d),z,b);
 const hold=(t0:number,t1:number,t2:number,t3:number)=>
  smooth(t0,t1,b)-smooth(t2,t3,b);
 const flip=hold(329.11,329.31,329.4,329.64);
 const recoil=hold(337.11,337.33,337.43,337.61);
 const dissect=hold(350.87,351.22,356.84,357.26);
 p.x=lerp(x,u,w);p.y=lerp(y,v,w);
 p.open*=lerp(h,k,w)*(1-hold(347.51,347.67,347.72,347.97));
 p.tilt=lerp(r,j,w);p.glint=lerp(g,l,w);
 p.smile=hold(331.48,331.79,332.51,332.93);
 p.squeeze=Math.max(flip,recoil,dissect);
 p.stretch+=-.068*(flip+recoil)+.068*hold(340.31,340.53,340.71,341.05)
  -.06*hold(356.77,356.97,357.02,357.35);
};
