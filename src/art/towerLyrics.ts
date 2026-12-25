import type {FrameState} from '../types';
import {arc, cue, idxAt, lerp, lyrics, pop, ramp, smooth} from '../time';
import {at, blue, bone, box, ink, red, spark, yellow, type Ctx} from './draw';
import {letters} from './letter';

const phrase=(id:number,start=0,end?:number)=>lyrics[id].words.slice(start,end).map(([,char])=>char).join('');
const hits=(id:number,t:number)=>lyrics[id].words.map(([s])=>arc((t-s+.048)/.22));

// Each storey locks onto a short strip of the crane's yellow/black livery.
function beam(c:Ctx,w:number,sign:number){
 if(w<22)return;
 at(c,0,0);c.transform(1,0,-.42*sign,1,0,0);
 box(c,0,0,w,22,2,yellow,ink,7);
 for(let i=0;i<Math.floor(w/48);i++)box(c,(i-(Math.floor(w/48)-1)/2)*48,0,23,22,0,ink);
 c.restore();
}

function build(c:Ctx,f:FrameState,id:number){
 const {t}=f;
 const mirror=id===14,side=mirror?1:-1;
 const answer=t>=cue(id,4)-.058;
 const start=cue(id,answer?4:0);
 const age=t-start+.084;
 const exit=smooth(lyrics[id].e-.028,lyrics[id].e+.12,t);
 if(exit>=1)return;
 const move=pop(age/.23),hit=arc((t-cue(id,answer?6:3)+.052)/.19);
 const drop=(1-move)*(answer?150:225);
 const width=answer?564:632;
 const tilt=side*(.061+.12*(1-move)+.011*Math.sin(age*4));
 const x=960+side*(answer?535:494);
 at(c,x+side*exit*207,812+side*drop+hit*8+exit*326,tilt,1+hit*.045,1-hit*.08);
 at(c,0,answer?123:106);
 beam(c,width*smooth(0,.22,age),side);
 c.restore();
 letters(c,{text:phrase(id,answer?4:0,answer?7:4),size:answer?187:158,x:0,y:0,
  skew:-.116,stroke:.083,depth:.082,age,pace:.028,markup:'type',front:answer?yellow:bone,
  back:mirror?red:blue,bounce:hits(id,t).slice(answer?4:0)});
 c.restore();
}

export function towerLyrics(c:Ctx,f:FrameState){
 const {t,beat:b}=f,id=idxAt(t+.056);
 if(id<13||id>19)return;
 if(id<=14){build(c,f,id);return}
 const l=lyrics[id],age=t-l.s+.077,bounce=hits(id,t);
 const exit=smooth(l.e-.023,l.e+.12,t);
 if(exit>=1)return;
 if(id===15){
  // The two cities return upright together.
  const tilt=.137*Math.sin(ramp(133.51,136,b)*Math.PI*2);
  letters(c,{text:phrase(id),x:960,y:855,angle:tilt,size:165,age,pace:.031,markup:'leap',
   front:[bone,yellow,bone,bone],back:blue,bounce});
 }else if(id===16){
  // Two clauses interlock as the opposed gold rails meet.
  const join=pop((t-cue(id,4)+.10)/.24);
  for(let i=0;i<2;i++){
   const begin=t-cue(id,i*4)+.095;
   if(begin<0)continue;
   const x=i===0?960-295*join:1255+660*(1-join);
   at(c,x,862,(i?1:-1)*.033);
   letters(c,{text:phrase(id,i*4,i*4+4),size:140,x:0,y:0,age:begin,pace:.023,front:i?yellow:bone,
    back:i?red:blue,bounce:bounce.slice(4*i)});
   c.restore();
  }
 }else if(id===17){
  const pair=pop((t-cue(id,2)+.125)/.26);
  const lift=pop((t-cue(id,4)+.125)/.29);
  const swing=Math.sin((b-140.62)*1.24);
  at(c,960+56*swing+144*(2-pair-lift),863+exit*342,-.037*swing,1+.065*lift);
  letters(c,{text:phrase(id),x:0,y:0,size:146,age,paceByLetter:[0,.046,cue(id,2)-l.s,cue(id,2)-l.s+.046,cue(id,4)-l.s,cue(id,4)-l.s+.065],
   front:[bone,bone,bone,bone,yellow,yellow],back:blue,curve:31*lift,markup:'leap',
   bounce,wave:(b-139.86)*2.08,strength:.038});
  const glitter=arc((b-143.43)/1.49);
  spark(c,506,-58,58*glitter,ink,b*.47);
  spark(c,506,-58,43*glitter,bone,b*.47);
  c.restore();
 }else if(id===18){
  // A second hook catches the echo. It hangs while the ball changes hands.
  const shift=smooth(151.96,152.49,b);
  for(let i=0;i<2;i++){
   const when=t-cue(18,i*3)+.07;
   if(when<0)continue;
   const side=i?1:-1;
   const scale=(i?1:.86)*(1-exit*.89);
   const sway=side*(.073+.047*Math.sin(3.3*(b-150.7)-i));
   const x=960+side*(i?301:315*shift);
   at(c,x,844+side*24*shift+exit*210,sway,i?scale:lerp(1,scale,shift));
   letters(c,{text:phrase(id,i*3,i*3+3),size:184,x:0,y:0,age:when,pace:.047,
    front:i?yellow:bone,back:i?red:blue,bounce:bounce.slice(i*3),markup:'leap'});
   c.restore();
  }
 }else{
  // Lock exactly onto scratchType's lettering before the camera cuts at beat 161.
  const hold=smooth(159.54,160.62,b);
  const phase=1-hold;
  const reveal=smooth(157.97,158.47,b);
  at(c,973+141*(1-reveal),870,-.054+.034*phase*Math.sin(3*b),1+.14*phase);
  letters(c,{text:phrase(id),x:0,y:0,size:126,front:bone,back:blue,
   age,paceByLetter:[0,.046,.092,.138,cue(id,4)-l.s,cue(id,4)-l.s+.083],
   bounce,curve:-24*phase,markup:'leap'});
  c.restore();
 }
}
