import type {Act} from './pose';
import {cue,FPS,lerp,smooth} from '../time';

// Absolute beats, with short holds either side of the saccades.
// Each note is [beat, gaze X, gaze Y, openness, tilt, catchlight].
type Note=[number,number,number,number,number,number];
const score:Note[]=[
 // Notice the question mark, then spot the Send key.
 [-1,.04,.12,1.14,-.14,1.27],
 [-.28,.04,.12,1.14,-.14,1.27],
 [.04,.7,-.35,1.02,.06,1],
 [1.44,.68,-.26,.94,.26,1],
 [1.73,.9,-.56,.89,.51,1],
 [2.38,.8,-.62,.89,.54,1],
 [2.86,.1,.34,.87,.13,1],
 [3.19,.02,.26,1.24,-.25,1.39],
 [3.79,0,.03,1.18,-.13,1.3],
 // Watch the cursor from the right, then read the reply from the left.
 [4.3,-.82,-.18,1.04,0,1.06],
 [5.34,-.58,-.22,1,0,1],
 [5.74,-.13,-.77,1.1,-.21,1.16],
 [6.47,.68,.18,1.1,-.14,1.21],
 [7.71,.78,.1,1,0,1],
 [8.24,.04,.02,1,0,1],
 // Three thinking dots. Look down at the next one before landing.
 [8.7,-.69,-.59,1.11,-.14,1.18],
 [9,-.22,-.64,1,.04,1],
 [9.34,.65,-.39,1.02,.18,1],
 [10.59,.59,-.42,1,.21,1],
 [10.94,.08,-.74,.89,.33,1],
 [11.39,-.6,-.27,1.12,-.13,1.21],
 // Catch the top row, glance back to the start of the lower row.
 [11.88,.48,.17,1,.07,1],
 [12.22,.79,.54,1.05,.07,1.12],
 [13.15,.71,.35,.96,.12,1],
 [13.47,-.78,-.41,1.11,-.1,1.16],
 [13.75,-.66,-.42,1.09,-.1,1.15],
 [14.04,.68,.46,1.04,-.03,1.11],
 [14.59,.58,.37,1,0,1],
 [14.89,.79,.52,1.07,-.08,1.16],
 [15.41,.35,.34,1,0,1],
 [16.18,0,.04,1,0,1.06],
 // Meet the viewer on 我就在这. Settle into a determined look on the four 不.
 [17.04,-.25,-.27,1.04,0,1.11],
 [17.64,-.03,-.03,1.13,-.23,1.34],
 [19.4,0,0,1.12,-.17,1.33],
 [19.92,-.59,-.27,.94,.61,1],
 [21.3,-.48,-.25,.9,.65,1],
 [22.64,.52,-.3,.95,.52,1],
 // See the trampoline. Relax after the second bounce.
 [23.41,.12,-.85,1.19,-.43,1.25],
 [23.85,-.04,-.74,1.12,-.28,1.17],
 [24.48,.46,-.31,1.18,-.42,1.34],
 [25.25,.57,-.22,1.01,.09,1.1],
 [26.57,.55,-.23,.97,.17,1],
 [27.54,.01,.15,1.05,-.14,1.22],
 [28.41,0,0,1.08,-.2,1.32],
 [30.34,0,.13,1.05,-.14,1.3],
 [31.04,.08,.73,1.13,-.24,1.29],
 [32.33,.02,.84,1.23,-.4,1.41],
 [33.69,-.08,.55,1.16,-.21,1.25],
 [34.4,.1,-.72,1.12,.12,1.16],
 [35.63,0,-.64,.93,.46,1],
 [36,0,0,1,0,1]
];
const impacts=[.554,1.642,2.73,9,10,11,23.91,24.725,25.764,26.72,27.82,30,32];
// Keep the peak of each stroke and the squash on the same rendered frame.
export const keyContacts=[.95,.74,.8,1,1.15,.82,1].map((weight,i)=>({
 time:Math.round(cue(1,i)*FPS)/FPS,weight
}));
export const act:Act=(p,b,t)=>{
 const i=Math.max(0,score.findLastIndex(k=>k[0]<=b));
 const a=score[i],z=score[i+1]??a;
 const u=a===z?0:smooth(a[0],z[0],b);
 p.x=lerp(a[1],z[1],u);p.y=lerp(a[2],z[2],u);
 p.open*=lerp(a[3],z[3],u);p.tilt=lerp(a[4],z[4],u);
 p.glint=lerp(a[5],z[5],u);
 const hold=(on:number,full:number,off:number,end:number)=>
  smooth(on,full,b)*(1-smooth(off,end,b));
 p.squeeze=hold(2.51,2.66,2.79,2.99)+hold(23.67,23.85,24.02,24.27);
 p.smile=hold(7,7.35,7.96,8.38)+hold(15.45,15.73,16.09,16.52)
        +hold(27.58,28.07,29.36,30.28);
 // One contact per sung syllable. Let the eyelids take the hit, then
 // spring the body back before the next key. Preserve the row-change blink.
 for(const {time,weight} of keyContacts){
  const dt=t-time;
  if(dt<=-.035||dt>=.15)continue;
  const hit=smooth(-.035,0,dt)*(1-smooth(.016,.069,dt));
  const lift=smooth(.031,.077,dt)*(1-smooth(.087,.15,dt));
  p.stretch+=weight*(.067*lift-.123*hit);
  p.open*=1-.13*weight*hit;
 }
 for(const beat of impacts){
  const age=b-beat;
  if(age<-.18||age>.54)continue;
  const hit=1-smooth(.015,.17,Math.abs(age));
  p.stretch+=-.038*hit+.033*hold(beat+.07,beat+.24,beat+.29,beat+.54);
  p.open*=1-.19*hit;
 }
};
