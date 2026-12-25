import type {Act} from './pose';
import {beatAt,cue,lerp,smooth} from '../time';

// Land the gaze a few frames before the ball changes course. Keep the
// pupils on the next target while the body catches up to them.
type Look=[at:number,x:number,y:number,open:number,tilt:number,glint:number,lead?:number];
const hits=[36,37,38].map(line=>[1,3,5,7].map(i=>beatAt(cue(line,i))));
const [table,rail,disc]=hits;
const looks:Look[]=[
  [280,0,0,1,0,1],
  [280.39,-.84,-.37,1.15,-.46,1.28,.27], // Look back at the spring.
  [280.87,.74,.36,.59,.84,.88,.32],
  [281.34,.79,.42,1.24,-.25,1.38,.23],
  [281.98,.23,.79,1.06,.04,1.19,.6],
  [282.43,-.81,.34,.94,.42,1,.32],
  [283.74,-.94,-.05,1.16,-.12,1.13],
  [284.46,.02,-.85,1.19,-.26,1.24,.29],
  [285.02,.74,-.46,.92,.51,1],
  [286.69,-.17,-.76,1.13,.16,1.05],
  [287.76,-.64,.61,1.16,.18,1.11],
  [288.49,.84,.08,.95,.51,1],
  [289.59,-.58,-.72,1.18,-.35,1.2],
  [290.05,.39,.79,.96,.34,1,.2],
  [290.79,-.31,.83,.93,.57,1],
  [291.63,.83,.12,1.06,.26,1.1],
  [292.56,-.61,-.58,1.06,.17,1.11],
  [293.58,.16,-.77,1.19,-.52,1.26],
  [294.39,.67,.58,.87,.65,1],
  [295.26,-.38,.79,.79,.86,1.09,.37],
  // First refrain. Sight along the rows of the four printed bumpers.
  [table[0]-.09,.85,.21,1.12,.21,1.17],
  [table[1]-.11,-.58,-.66,.98,.56,1],
  [table[2]-.12,.86,.08,1.08,.48,1.08],
  [table[3]-.12,-.27,.84,1.08,.37,1.08],
  [303.52,.04,.59,1.23,-.52,1.39,.54],
  // In the chase shot the signs pass overhead. One flinch, a cautious
  // peek at the second sign, then a grin once the last gate clears.
  [304.6,.13,.76,.78,.73,1,.38],
  [rail[0]+.4,-.58,.41,1.22,-.57,1.35,.31],
  [rail[1]-.24,-.05,.75,.7,.65,1,.43],
  [rail[1]+.39,.61,.06,1.13,.14,1.1,.44],
  [rail[2]-.29,.12,.67,.87,.72,1,.46],
  [rail[2]+.47,.64,-.19,1.18,.03,1.25,.42],
  [rail[3]-.19,-.09,.43,.95,.51,1,.4],
  [310.73,0,.09,1.05,0,1.16],
  [311.67,-.54,.47,1.18,-.21,1.28,.42],
  // Final refrain. Read the circle, find the pad and face the viewer.
  [disc[0]-.1,.86,.28,1.09,.39,1.09],
  [disc[1]-.09,-.78,-.37,.97,.58,1],
  [disc[2]-.12,.81,-.16,1.12,.35,1.14],
  [disc[3]-.13,-.62,.53,1.06,.23,1.1],
  [319.28,-.12,-.63,1.2,-.48,1.36,.4],
  [319.86,0,0,1,0,1,.41]
];
// Only the catch cup squeezes vertically. All other contacts follow
// the impact axis of the physical prop in the pinball set.
const contacts=[319.7];

export const act:Act=(p,b)=>{
  if(b<280||b>=320)return;
  const i=looks.findLastIndex(v=>v[0]<=b);
  const a=looks[i],z=looks[i+1]??a;
  const u=a===z?0:smooth(z[0]-(z[6]??.27),z[0],b);
  p.x=lerp(a[1],z[1],u);
  p.y=lerp(a[2],z[2],u);
  p.open*=lerp(a[3],z[3],u);
  p.tilt=lerp(a[4],z[4],u);
  p.glint=lerp(a[5],z[5],u);

  const hold=(start:number,end:number,rise=.15,fall=.21)=>
    smooth(start-rise,start,b)-smooth(end,end+fall,b);
  p.squeeze=Math.max(hold(281,281.075,.11,.16),hold(294.45,294.54),
    hold(rail[0]-.044,rail[0]+.076));
  p.smile=Math.max(hold(295.63,295.96),hold(310.58,311.16,.22,.27));
  p.open*=1-Math.max(hold(286.8,286.85,.11,.16),hold(300.39,300.45,.11,.16),
    hold(316.32,316.39,.1,.19));
  for(const h of contacts){
    const press=hold(h-.02,h+.04,.078,.12);
    const rebound=hold(h+.17,h+.22,.11,.24);
    p.stretch+=.039*rebound-.066*press;
  }
  p.stretch=lerp(p.stretch,1,smooth(319.77,320,b));
};
