import {arc,beatTime,FPS,lerp,smooth} from '../../time';
import type {FrameState} from '../../types';
import type {Studio,XYZ} from '../vinyl/studio';

// The last two strokes overlap 如果. Snap each transient independently so the
// longer interval in the seven-hit fill stays on the correct half-beat.
export const hits=[460,460.5,461,461.5,462,462.5,463].map(b=>Math.round(beatTime(b)*FPS)/FPS);

// The sheet cushions the catch before returning to its free curl.
export const cradle=(b:number)=>smooth(462.32,462.96,b)-smooth(463.65,464.74,b);
export const dent=(b:number)=>.17*(smooth(462.99,463.13,b)-smooth(463.13,463.46,b));

export function drumCamera(s:Studio,f:FrameState,x:number,y:number){
  const {beat:b,t}=f;
  const i=hits.findLastIndex(start=>t>=start);
  const focus:XYZ=[x,y,0];
  if(i>=0&&i<6){
    // Follow the same axis in and back out. Each size change lands just
    // beyond the resting size, with a lighter touch on the sixth stroke.
    const age=t-hits[i];
    const sign=i<4?1:-1;
    const strike=(1-smooth(0,.097,age))*(i===5?.65:1);
    const size=[.383,.513,.73,1.106,.632,.361][i]*(1+sign*(.056*strike+.021*arc(age/.205)));
    const d=[3.45,2.94,2.45,2.02,2.93,4.46][i]-.19*age*sign;
    const fov=2*Math.atan(.528/(size*Math.sqrt(d*d-.528*.528)))*180/Math.PI;
    const turn=.154*Math.sin(1.32*(b-461)), pitch=.055+.057*arc((b-460)/3);
    const ahead=d*Math.cos(pitch);
    const eye:XYZ=[x+ahead*Math.sin(turn),y+d*Math.sin(pitch),ahead*Math.cos(turn)];
    s.aim(eye,[x,y+(i<4?.045:-.069),0],fov,0,.53,.036+.38*strike,focus);
    return;
  }
  // The seventh stroke is the catch. Let the sheet rebound for one beat
  // before the bass brings the reading angle back around.
  const p=(b-465.5)/6.5;
  const settle=smooth(463.63,466,b);
  const yaw=lerp(.056,Math.atan2(4.19-4.67*p,2.53+.98*p),settle);
  const radius=lerp(8.15,Math.hypot(4.19-4.67*p,2.53+.98*p),settle);
  const eye:XYZ=[radius*Math.sin(yaw),lerp(2.85,3.36-1.35*p,settle),radius*Math.cos(yaw)];
  const aim:XYZ=[x*lerp(1,.81,settle),lerp(1.83,y-.15-.33*arc(p),settle),-.04];
  const hit=1-smooth(0,.16,t-hits[6]);
  s.aim(eye,aim,lerp(44,42-7*p,settle)+2.3*hit,lerp(0,.17-.299*p,settle),.88,.03+.38*hit,focus);
}
