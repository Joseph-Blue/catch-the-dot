import type {FrameState} from '../../types';
import {arc,clamp,idxAt,lyrics,out,lerp,frac,pop,ramp,smooth} from '../../time';
import {at,bone,box,blue,Ctx,dot,ink,orb,plain,red,spark,white,yellow} from '../../art/draw';
import {letters} from '../../art/letter';
import {emotion} from '../emotion';
export function switchToDesk(c:Ctx,f:FrameState){
 const progress=smooth(231.19,232,f.beat);
 if(!progress)return;
 at(c,960,540,-.48+.87*progress,progress**2*10.4);
 box(c,0,0,232,308,1,'#fffdf6','#121333',5);box(c,-65,-117,62,16,0,blue);
 for(let j=0;j<5;j++)box(c,0,-67+22*j,187,5,0,'#8790a9');
 dot(c,63,91,29,red);spark(c,63,91,18,bone);c.restore()
}
// Match the close-ups in the 3D scene exactly, with text after the lens blur.
export function detailShot(localBeat:number){
 if(localBeat>=11.97&&localBeat<16)return 12;
 if(localBeat>=16&&localBeat<23.22)return 18;
 return 0;
}
function floatingLine(c:Ctx,f:FrameState,shot:number){
 const {t,beat}=f;
 const secondHalf=shot===18&&t>=lyrics[26].words[5][0]-.09;
 const words=shot===12?lyrics[25].words.slice(5):
   lyrics[26].words.slice(secondHalf?5:0,secondHalf?10:5);
 const reverse=shot===12||secondHalf;
 const navy='#0b2187',face=reverse?bone:navy,type=reverse?navy:bone;
 const phase=shot===12?ramp(12,16,beat-232):ramp(16,23.22,beat-232);
 const side=shot===18?(secondHalf?1:-1):0;
 const slam=secondHalf?out((t-lyrics[26].words[5][0]+.09)/.22):1;
 const hit=Math.exp(-frac(beat)*5);
 const pitch=shot===12?161:181;
 const w=pitch*words.length+142,h=226;
 const scale=1+.025*hit+.046*arc(phase)+.04*(1-slam);
 const x=960+side*(100+95*(1-slam))+57*Math.cos(phase*Math.PI);
 const y=858-11*hit-11*arc(phase);
 at(c,x,y,-.046-.027*side+.017*Math.sin(phase*6),scale);
 // Inset bevel and a stepped bottom lip borrow the window's pixel geometry.
 box(c,-9,13,w+10,h+10,3,ink);
 box(c,-5,7,w+6,h+5,2,reverse?'#dfa03a':'#447df0');
 box(c,0,0,w,h,2,face,ink,7);
 box(c,0,-h/2+9,w-12,6,0,reverse?white:'#426dda');
 for(const side of [-1,1])for(let i=0;i<3;i++)
  box(c,side*(w/2-36),i*26-26,11,15,0,reverse?red:yellow);
 words.forEach(([s,ch],i)=>{
  const jump=arc((t-s+.05)/.233);
  const px=(i-(words.length-1)*.5)*pitch;
  const active=t>=s-.05&&(i+1===words.length||t<words[i+1][0]-.05);
  plain(c,ch,px,-4-15*jump,pitch*(.89+jump*.045),active?(reverse?red:yellow):type);
 });
 c.restore();
}
export function deskLyrics(c:Ctx,f:FrameState){
 const {t,beat:b}=f;
 if(f.captions===false)return exitWipe(c,f);
 const close=detailShot(b-232);
 if(close){floatingLine(c,f,close);return}
 if(t<lyrics[28].s-.09)return;
 const i=clamp(idxAt(t+.06),28,31),l=lyrics[i];
 const m=[5,5,4,4][i-28],flip=i%2?-1:1;
 const show=pop((t-l.words[m][0]+.1)/.27);
 const inkA=i%2?blue:red;
 at(c,960,832,-.031*flip,.58);
 const rows=[l.words.slice(0,m),l.words.slice(m)];
 rows.forEach((row,r)=>{
  const when=row[0][0];
  const u=pop((t-when+.086)/.245);
  if(!u)return;
  const text=row.map(a=>a[1]).join('');
  const x=flip*(r?157:-157)*show-(1-u)*flip*(r?1260:-1260),y=r?158:-135*show;
  const size=row.length<3?231:198;
  const w=size*row.length+128;
  at(c,x,y,r?.014:-.008,1+(1-show)*.11);
  if(!r){
   box(c,-7,11,w,size+70,3,ink);
   box(c,0,0,w,size+70,3,bone,ink,8);
   box(c,0,-(size+48)/2,w-16,23,0,inkA);
   for(let j=0;j<3;j++)box(c,w*.5-23-j*28,-(size+48)/2,14,12,0,white)
  }
  letters(c,{text,x:0,y:r?0:7,front:r?yellow:ink,flat:!r,back:inkA,size,age:t-when+.11,pace:.022,bounce:row.map(([s])=>arc((t-s+.023)/.216))});c.restore()
 });
 c.restore();
 exitWipe(c,f);
}
function exitWipe(c:Ctx,{beat:b,t}:FrameState){
 const exit=smooth(278.25,280,b);
 if(exit>0){
  // Arc clear of both lines until the last sung syllable has landed.
  const swoop=smooth(279.24,279.99,b);
  const r=21+77*exit+1230*swoop**1.8;
  const x=lerp(1850,1490,exit)-530*swoop,y=lerp(69,166,exit)+374*swoop;
  orb(c,x,y,r);
  if(r>=900)return;
  // Keep the paper jump's neutral gaze, then check the landing before diving.
  const p=emotion(t,b);
  const look=smooth(278.45,278.86,b)*(1-smooth(279.18,279.6,b));
  at(c,x,y,0,r);
  c.globalAlpha*=1-smooth(400,900,r);
  for(const side of [-1,1]){
   at(c,side*.315+.18*(p.x-.8*look),-.085-.18*(p.y-.58*look),0,1,1.09*p.open);
   const iris=c.createLinearGradient(0,-.207,0,.207);
   iris.addColorStop(0,'#100f19');iris.addColorStop(1,'#2f2635');
   dot(c,0,0,.207,iris);
   dot(c,-.065,-.077,.062*p.glint,white);
   dot(c,.088,.079,.026*p.glint,white);
   c.restore()
  }
  c.restore()
 }
}
