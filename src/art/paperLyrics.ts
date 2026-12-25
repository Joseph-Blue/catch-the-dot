import type {FrameState} from '../types';
import {arc, clamp, idxAt, lerp, lyrics, out, pop, smooth} from '../time';
import {at, blue, bone, box, Ctx, font, ink, red, white, yellow} from './draw';
import {letters} from './letter';
import {seaLyrics} from './seaLyrics';

// One continuous pool of ink across both lines. Keeping the falloff fixed
// to the belt stops the moving ticket type from flashing through at a word cut.
function beltShadow(c:Ctx,b:number){
 const crane=smooth(410.4,412.92,b);
 at(c,960,942-30*crane,0,830,143+76*crane);
 c.globalAlpha*=smooth(.04,.49,b-(b>=424?424:408));
 const shade=c.createRadialGradient(0,0,0,0,0,1);
 shade.addColorStop(0,'#0c1131e8');
 shade.addColorStop(.45,'#0c1131dc');
 shade.addColorStop(.64,'#0c1131cf');
 shade.addColorStop(.77,'#0c11318f');
 shade.addColorStop(.93,'#0c11311d');
 shade.addColorStop(1,'#0c113100');
 c.fillStyle=shade;
 c.fillRect(-1,-1,2,2);
 c.restore();
}

// Keep the type smaller on the two close-ups with actual type wheels.
// The baseline behaves like a platen: each syllable drops onto it in turn.
function press(c:Ctx, {t,beat:b,kick}:FrameState, id:number){
 const line=lyrics[id], w=line.words, n=w.length;
 const row=(id-49)%4, second=id>=53;
 const split=row===0||row===2, size=[73,88,88,94][row];
 const age=t-line.s, dir=second?-1:1;
 const end=id===56?line.e+.058:lyrics[id+1].s-.043;
 const leave=smooth(end-(id===56?.24:.094),end,t);
 const arrive=pop((age+.067)/.17);
 const last=id===56?smooth(431.74,439.4,b):0;
 const spread=1+last*.31;
 const x=(j:number)=>size*((j-(n-1)/2)*1.13*spread+(split?(j<n/2?-.22:.22):0));
 const step=w.findLastIndex(([s])=>s<=t+.045);
 const active=clamp(step,0,n-1);
 const [s]=w[active];
 const hit=arc((t-s+.044)/.185);
 const head=lerp(x(Math.max(0,active-1)),x(active),smooth(-.045,.064,t-s));
 // The first tracking shot brings the bouncing ball down at x≈1150.
 const center=id===50?820:960;
 if((b>=408&&b<416)||(b>=424&&b<432))beltShadow(c,b);
 at(c,center-dir*67*(1-arrive)+dir*62*leave,910+14*(1-arrive)-13*leave,0);
 c.globalAlpha*=smooth(-.069,.006,age)*(1-leave);
 // Subdue the moving ticket type just behind the sung line.
 if(id===56&&b>=432){
  at(c,0,8,0,x(n-1)+244,169);
  const shade=c.createRadialGradient(0,0,0,0,0,1);
  shade.addColorStop(0,'#100e24ac');shade.addColorStop(.57,'#100e248d');
  shade.addColorStop(1,'#100e2400');
  c.fillStyle=shade;
  c.fillRect(-1,-1,2,2);
  c.restore();
 }
 // The registration mark steps across the type like a print head.
 const markerY=size*.69+last*5;
 const markWidth=size*(.69+.20*hit);
 box(c,head,markerY,markWidth,14,3,ink);
 box(c,head,markerY-1,markWidth-6,7,1,second?yellow:red);
 for(let j=0;j<n;j++){
  const [start,ch]=w[j];
  const d=t-start;
  const impact=arc((d+.035)/.182);
  const intro=pop((age+.07-j*.012)/.139);
  const emph=active===j;
  const lift=id===56?last*(8*Math.sin(3.5*b-j*.86)+kick*4):0;
  const y=(1-intro)*size*.38-impact*size*.081+lift;
  // Feed the second run from the opposite side and turn its letters face up.
  at(c,x(j),y,dir*(1-intro)*.15,1+impact*.051,.28+.72*intro+impact*.105);
  letters(c,{x:0,y:0,text:ch,size,skew:second?-.094:-.032,
   front:emph?yellow:d>0?white:bone,back:second?blue:red,
   depth:.063,stroke:.085});
  c.restore();
 }
 c.restore();
}

// The printer lets go of the page. The second question already speaks in
// the quieter serif of the sea; leave a blinking cursor on the unfinished line.
function drift(c:Ctx, {t}:FrameState, id:number){
 const {words:w,s,e}=lyrics[id], n=w.length, age=t-s;
 const later=id>=59, answer=id%2===0;
 const size=later?85:90, pitch=size*(later?1.2:1.13);
 const end=Math.min(lyrics[id+1].s-.074,e+(answer?.38:.14));
 const fade=smooth(end-.29,end,t);
 const enter=out((age+.072)/.33);
 const scale=c.canvas.width/1920;
 at(c,960,938+12*(1-enter)-9*fade,0);
 c.globalAlpha*=1-fade;
 c.textAlign='center'; c.textBaseline='alphabetic'; c.lineJoin='round';
 c.font=font(size,later?'Page':'Block');
 const x=(j:number)=>(j-(n-1)*.5)*pitch;
 for(let j=0;j<n;j++){
  const [start,ch]=w[j], d=t-start;
  const light=smooth(-.099,.073,d);
  const intro=out((age+.074-j*.031)/.27);
  if(!intro)continue;
  const swell=arc((d+.11)/.41);
  at(c,x(j),15*(1-intro)-7*swell+2*Math.sin(age*2-j*.77),0,1+.048*swell);
  c.globalAlpha*=intro*(.76+.24*light);
  c.shadowColor='#170e30e8';c.shadowOffsetY=4*scale;c.shadowBlur=13*scale;
  c.strokeStyle=later?'#24143acd':'#201636e0';
  c.lineWidth=later?5.2:6.5;
  c.strokeText(ch,0,size*.366);
  c.shadowColor='transparent';
  c.fillStyle=later?white:`rgb(255,${253-34*swell},${244-190*swell})`;
  c.fillText(ch,0,size*.366);
  c.restore();
 }
 if(answer){
  const u=t-w[n-1][0];
  at(c,x(n-1)+pitch*.71,0);
  c.globalAlpha*=smooth(.03,.18,u)*(.6+.38*Math.cos(7.3*(u-.19)));
  box(c,0,0,5,size*.89,2,bone,'#24143aba',2);
  c.restore();
 }
 c.restore();
}

export function paperLyrics(c:Ctx,f:FrameState){
 // The next vocal begins four frames ahead of the cut to the water.
 if(f.t>=lyrics[61].s-.16)return seaLyrics(c,f);
 const id=idxAt(f.t+.043);
 if(id<49||id>60||f.t>lyrics[id].e+.4)return;
 if(id<=56)press(c,f,id);
 else drift(c,f,id);
}
