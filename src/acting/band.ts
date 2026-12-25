import type {Act} from './pose';
import {lerp,smooth} from '../time';

// The bell throws the dot every two beats. The keyboard and the drum
// carousel halve that period, but the dot takes its time looking around.
export const act:Act=(p,b)=>{
  const hold=(start:number,on:number,off:number,end:number)=>
    smooth(start,on,b)-smooth(off,end,b);
  const startle=hold(36.03,36.37,36.98,37.43);
  const peek=hold(37.04,37.36,38.02,38.58);
  const glance=hold(38.19,38.47,39.05,39.47);
  const delight=hold(39.96,40.42,41.18,41.65);
  const findKeys=hold(42.22,42.67,44.39,44.94);
  const play=hold(44.46,44.98,48.54,49.29);
  const lookBack=hold(45.89,46.15,46.59,46.91);
  const windUp=hold(48.14,48.56,48.94,49.26);
  const airborne=hold(49.14,49.41,49.63,49.92);
  const findDrum=hold(49.54,49.83,50.22,50.55);
  const surprise=hold(50.08,50.31,50.83,51.38);
  const wheel=hold(50.63,51.11,52.08,52.59);
  const laugh=hold(52.06,52.42,53.06,53.52);
  const lookUp=hold(53.17,53.86,55.23,55.92);

  p.x=-.57*startle+.23*peek+.82*glance+.75*findKeys
    +play*lerp(.58,-.66,lookBack)+.3*windUp-.25*surprise+.74*wheel;
  p.y=.32*startle-.84*peek-.27*glance-.4*findKeys
    -play*(.35+.19*Math.sin((b-.48)*Math.PI*2))-.39*windUp
    +.54*airborne-.85*findDrum+.2*surprise-.26*wheel+.44*lookUp;
  p.open*=1+.22*startle-.19*peek+.13*findKeys-.34*windUp
    +.18*airborne+.23*surprise+.13*lookUp;
  p.tilt=-.54*peek+.23*findKeys+.35*play+.52*windUp-.34*surprise;
  p.glint=1+.31*startle+.27*peek+.24*airborne+.31*surprise+.45*lookUp;
  p.smile=Math.max(delight,.61*hold(46.93,47.22,47.55,47.98),laugh);
  p.squeeze=Math.max(hold(37.78,37.96,38.09,38.31),
    hold(48.83,49.01,49.11,49.31),hold(49.86,49.99,50.11,50.28));

  // The drums already deform the sphere. Ease off at the cut, carrying
  // the gaze through the landing without adding another squash.
  for(let hit=36;hit<50;hit+=hit<44?2:1){
    const press=hold(hit===36?36:hit-.09,hit+.045,hit+.078,hit+.22);
    const leap=hold(hit+.09,hit+.27,hit+.35,hit+.67);
    p.stretch+=(hit===49?1.4:1)*(.062*leap-.087*press);
  }
};
