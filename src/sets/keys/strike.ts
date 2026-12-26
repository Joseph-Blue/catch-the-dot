import * as T from 'three';
import {perform} from '../../acting';
import {clamp,lerp,ramp,smooth,TAU} from '../../time';
import {pressLight} from './pressLight';

// On the opening frame the question mark has just touched the switch.
// Each subsequent stroke bottoms out on the eye and squash cue.
export const strokes=[
 {word:'?',beat:-.446,travel:.292,down:.088,hold:.041,release:.139},
 {word:'R',beat:.554,travel:.314,down:.108,hold:.048,release:.143},
 {word:'M',beat:1.642,travel:.333,down:.116,hold:.046,release:.143},
 {word:'发送',beat:2.73,travel:.456,down:.149,hold:.064,release:.168},
];
const rest=.195, radius=.491, surface=.62;
type Key={word:string,g:T.Group,x:number,y:number,w:number,h:number};

// Short, stiff travel under the cap. A single small overshoot settles
// after the ball has left the key. The other caps stay at rest.
function load(s:typeof strokes[number],b:number){
 const d=b-s.beat;
 if(d<0)return 1-(1-ramp(-s.down,0,d))**2;
 const u=ramp(s.hold,s.hold+.182,d);
 return 1-u*u*(3-2*u)-.084*(smooth(.12,.213,d)-smooth(.213,.37,d));
}

export function keyAction(keys:Key[],ball:T.Mesh){
 const notes=strokes.map(s=>{
  const key=keys.find(k=>k.word===s.word)!;
  const x=key.x+(s.word==='发送'?.70:0);
  return {...s,x,y:key.y,key,flash:pressLight(key,s.word==='发送',x-key.x,rest)};
 });
 const touched=new Set(notes.map(n=>n.key));
 const other=keys.filter(k=>!touched.has(k));
 const last=notes[3];
 const light=new T.PointLight(0xffffff,0,2.65);
 ball.parent!.add(light);
 return (b:number,t:number)=>{
  light.intensity=0;
  for(const n of notes){
   const press=load(n,b);
   n.key.g.position.z=rest-n.travel*press;
   n.flash(b-n.beat,press);
   if(press>0){
    light.position.set(n.x-.08,n.y+.2,n.key.g.position.z+surface+.71);
    light.color.set(n===last?'#ffbb3b':'#5cedff');
    light.intensity=(n===last?3.8:1.7)*press;
   }
  }
  for(const key of other){
   // A little flex spreads across the deck only after a real strike.
   let flex=0;
   for(const n of notes){
    const dist=Math.hypot(key.x-n.x,key.y-n.y),age=b-n.beat-.056*dist;
    if(age<=0||age>.39)continue;
    flex-=n.travel*.15*Math.exp(-.46*dist)*Math.sin(TAU*age/.39)*(1-age/.39);
   }
   key.g.position.z=rest+flex;
  }
  const step=clamp(notes.findLastIndex(n=>b>=n.beat+n.release),0,2);
  const a=notes[step],z=notes[step+1];
  const u=ramp(a.beat+a.release,z.beat-z.down,b),air=4*u*(1-u);
  const slide=lerp(u,u*u*(3-2*u),.4);
  const x=lerp(a.x,z.x,slide),y=lerp(a.y,z.y,slide);
  const seat=lerp(a.key.g.position.z,z.key.g.position.z,u)+surface;
  const squeeze=Math.max(0,rest+surface-seat);
  const height=1-.79*squeeze+.103*air;
  const width=1/Math.sqrt(height);
  ball.scale.set(width,width,height);
  // The eye shader stretches Y and compensates on Z. Seat the actual
  // ellipsoid against the cap throughout the downstroke and return.
  const depth=radius*ball.scale.z/Math.sqrt(clamp(perform(t,b).stretch,.77,1.24));
  const h=seat+depth+1.47*air;
  ball.position.set(x,y,h);
  return {x,y,z:h};
 };
}
