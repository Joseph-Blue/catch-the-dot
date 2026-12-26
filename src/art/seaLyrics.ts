import {idxAt,lyrics,clamp,smooth,lerp} from '../time';
import {at,bone,Ctx,font,white,box,dot} from './draw';
import {spoken,type TokenStep} from '../acting/tokens';
import {distribution} from '../acting/sampling';
import {beaconCues} from '../sets/afterglow/choice';
import {option} from './option';
import {thread} from './thread';
import type {FrameState} from '../types';

// A soft pool of dusk keeps the lettering legible across the moving fleet.
function shade(c:Ctx,width:number,w:number,opacity:number) {
 if(!opacity)return;
 at(c,0,0,0,width*.5+w*3.25,w*2.25);
 c.globalAlpha*=opacity;
 const haze=c.createRadialGradient(0,0,0,0,0,1);
 haze.addColorStop(0,'#110e2b');
 haze.addColorStop(.46,'#110e2bc4');
 haze.addColorStop(.82,'#110e2b29');
 haze.addColorStop(1,'#110e2b00');
 c.fillStyle=haze;
 c.fillRect(-1,-1,2,2);
 c.restore();
}

// Use the same absolute commit times for seeking, frame export and playback.
// A new fork exists on the very frame that commits the previous ID.
const beacons=new Map(beaconCues.map(cue=>[cue.sing,cue]));
const airborne=beaconCues.find(cue=>cue.line===76)!;
const stream=Object.values(spoken).flat().flatMap(group=>
 group.steps.map(step=>({i:group.line,step})));
const prompts=stream.map(({i,step},j)=>{
 const prev=stream[j-1],beacon=beacons.get(step.at);
 const pickup=step.first===0&&(!prev||step.at-lyrics[prev.i].e>.64);
 const from=beacon?.start??(pickup?step.at-(i===61?.16:i===69?.27:.34):prev.step.at);
 return {i,step,from,beacon};
});
const lastCommit=(i:number)=>spoken[i].at(-1)!.steps.at(-1)!.at;

function closes(i:number) {
 const line=lyrics[i];
 if(i===62)return 208.675;
 if(i===64)return 213.45;
 if(i===68)return 226.62;
 if(i===76)return 247.57;
 if(i===78)return 255.06;
 // Give the first word its own slot, even between closely-spaced lines.
 const next=lyrics[i+1].s;
 const lead=Math.min(.115,(next-lastCommit(i))*.44);
 return Math.min(next-lead,line.e+(i>=69&&i<76?.08:.59));
}

function branches(c:Ctx,t:number,i:number,prompt:typeof prompts[number],x:number,y:number){
 const {step,from}=prompt;
 const duration=step.at-from;
 const phase=clamp((t-from)/duration);
 const rows=distribution(step.options,step.rule,phase);
 const inset=i<=64||i===77;
 const rx=i===61?691:i===62?792:i<=76?1434:714;
 const ry=i===61?162:i<65?230:i<69?238:i<=76?897:165;
 const dx=inset?Math.min(x,rx-89):x+24,dy=inset?y-64:y-8;
 // Only the winning path glows on the way back. The three labels are
 // already readable on the very first frame, even on six-frame notes.
 const waiting=i===airborne.line&&step===spoken[i][airborne.word-1].steps.at(-1);
 const lock=waiting?smooth(from,airborne.start,t)
   :smooth(-Math.min(.26,duration*.8),-Math.min(.062,duration*.36),t-step.at);
 const back=smooth(-Math.min(.225,duration*.61),0,t-step.at);
 // Hold the chosen 在 in its original row until the sung onset. Only its
 // glint moves home. The sky has the sole distribution in the meantime.
 const held=waiting&&t>=airborne.start;
 if(!held){at(c,rx+188,ry);shade(c,287,65,.81);c.restore()}
 // Lay the dormant forks underneath the live signal at the common origin.
 for(let j=rows.length-1;j>=0;j--){
  const {percent}=rows[j];
  const filtered=percent===null,selected=!filtered&&step.ids[j]===step.id;
  if(held&&!selected)continue;
  const row=ry+(j-1)*58;
  const k=selected?lock:0;
  const alpha=selected||filtered?1:1-lock*.19;
  thread(c,dx,dy,rx-4,row,(percent??0)*.01,1,selected?back:0,alpha,t-from,filtered);
  option(c,rx,row,rows[j],k,alpha,held);
 }
}

// Keep the lyric on its original syllable grid. Each committed ID owns
// a separate rail, even if the decoder needs two IDs to finish one glyph.
function track(c:Ctx,step:TokenStep,next:number,t:number,mid:number,span:number,
               available:number,w:number,scale:number,alpha:number){
 const hot=1-smooth(.08,.42,t-step.at);
 const by=w*.64,left=mid-span*.5,right=mid+span*.5;
 c.save();
 c.globalAlpha*=alpha;
 c.shadowOffsetY=scale;c.shadowBlur=5*scale;
 c.lineWidth=1.9;c.strokeStyle=hot>.1?'#ffdf9a':'#bcecff';
 c.beginPath();c.moveTo(left,by-5);c.lineTo(left,by);c.lineTo(right,by);c.lineTo(right,by-5);c.stroke();
 // The glint can traverse a two-character token on both sung onsets.
 const progress=smooth(step.at,Math.min(next,step.at+1.55),t);
 const glint=1-smooth(next,next+.075,t);
 dot(c,lerp(left,right,progress),by,glint*(2.8+hot*1.5),'#fff4c3');
 const id='['+step.id+']';
 c.font=font(w>=83?21:20,'mono');
 c.lineWidth=3;c.strokeStyle='#160f35d1';c.fillStyle=hot>.1?'#ffe199':'#c6edff';
 c.strokeText(id,mid,by+24,available);
 c.fillText(id,mid,by+24,available);
 c.restore();
}

export function seaLyrics(c:Ctx,f:FrameState){
 const t=f.t;
 const current=idxAt(t),prompt=prompts.find(p=>t>=p.from&&t<p.step.at);
 // Keep one active caption and one dock. At a line break the upcoming
 // choices stay tethered to the end of the outgoing line until it clears.
 const i=spoken[current]&&t<closes(current)?current:prompt?.i;
 if(!i||prompt?.beacon&&i===prompt.i&&t<lyrics[i].s)return;
 const line=lyrics[i],pieces=spoken[i];
 // The moonlit lanterns have already retired the interface. The returned
 // word becomes the first letter of a final, unannotated thought.
 const quiet=i===78;
 const age=t-line.s;
 const length=line.words.length;
 const fast=i>=69&&i<76;
 const end=closes(i);
 const fade=Math.min(i===78?.082:fast?.052:.145,(end-lastCommit(i))*.38);
 // A continuous handoff keeps ink behind the lines on the final frame.
 const opacity=1-(prompt&&prompt.i!==i?.39:1)*smooth(end-fade,end,t);
 // Keep the first sky dock clear of the near edge of the paper boat.
 const dock=i===62&&age<0?61:i;
 const x=i<63?477:i<65?1432:i<77?960:485;
 const y=dock===61?352:i===62?462:i<65?464:i<69?242:i<76?922:i===76?906:i===77?360:482;
 const w=i<65?83:i<69?77:i===76?94:i===78?79:i>=77?87:74;
 const gap=w*(i===76?1.36:i===78?1.13:1.18);
 const pause=i===65?w*.48:0;
 // A prefix with no printable character reserves a second label slot.
 // Both slots are fixed before the first note, with no ink until commit.
 const fragments=pieces.flatMap(a=>a.steps.filter(s=>!s.text).map(s=>s.first));
 const extra=gap*.78;
 const width=(length-1)*gap+pause+(i===78?w*1.25:0)+fragments.length*extra;
 const P=i===76?smooth(0,5,age):0,mag=1+.075*P;
 const pos=(j:number)=>j*gap-width/2+(j>=3?pause:0)
   +fragments.reduce((d,k)=>d+(j<k?0:j===k?extra/2:extra),0);
 const scale=c.canvas.width/1920;
 const busy=i>=69&&i<=76;
 const sunset=i<63||i>=65&&i<69;
 c.save();
 at(c,x,y-P*12,0,mag);
 c.globalAlpha=opacity;
 const flare=smooth(241.08,241.64,t)*(1-smooth(241.72,242.3,t));
 if(age>=0)shade(c,width,w,busy?(i>=75?.47+.07*flare:.42):sunset?.38:.23);
 c.shadowColor='#140f2bf0';c.shadowBlur=12*scale;c.shadowOffsetY=3*scale;
 c.textAlign='center';c.textBaseline='alphabetic';
 c.lineJoin='round';c.lineWidth=busy?3.2:2.6;
 c.strokeStyle=busy?'#100c2cb0':'#160e3480';
 let cursor=pos(0)-w*.65;
 const settle=1-smooth(lastCommit(i)+.49,lastCommit(i)+1.34,t);
 for(const a of pieces){
  if(a.start>t)break;
  c.font=font(w,'Page');
  for(const [k,step] of a.steps.entries()){
   if(step.at>t)break;
   const d=t-step.at;
   const hot=1-smooth(.08,.42,d);
   const swell=quiet||beacons.has(step.at)?0:Math.sin(Math.PI*clamp(d/.255));
   // A single token can light several characters. Only the secondary
   // singing accent depends on the individual syllable under each glyph.
   for(let j=0;j<step.text.length;j++){
    const ch=step.text[j],idx=step.first+j;
    const note=t-line.words[idx][0];
    const pulse=note<0?0:1-smooth(.04,.36,note);
    c.fillStyle=`rgb(255,${Math.round(252-6*hot-16*pulse)},${Math.round(244-37*hot-69*pulse)})`;
    at(c,pos(idx),-swell*3-pulse*2,0,1+.033*swell+.025*pulse);
    c.strokeText(ch,0,w*.366);c.fillText(ch,0,w*.366);
    c.restore();
   }
   // A complete multi-glyph token spans its first and last glyph. For
   // 躲 the left and right byte pieces share the centre of one character.
   const shared=fragments.includes(step.first);
   const cell=shared?(gap+extra)/2:gap;
   const run=Math.max(0,step.text.length-1)*gap;
   const mid=pos(step.first)+run/2+(shared?(step.text?1:-1)*cell/2:0);
   const span=run+(shared?cell*.77:w*.94);
   cursor=mid+span/2;
   if(!quiet&&settle)track(c,step,a.steps[k+1]?.at??a.end,t,mid,span,run+cell-4,w,scale,settle);
  }
 }
 if(quiet){
  for(let j=0;j<3;j++){
   const birth=254.65+.05*j;
   dot(c,width/2-w*.42+j*w*.34,9,4.6*smooth(birth,birth+.115,t),white);
  }
 }else{
  c.globalAlpha*=settle*(.59+.31*Math.cos(7*(age-.12)));
  box(c,cursor+w*.14,0,3,w*.78,1,bone);
 }
 c.restore();
 if(!quiet&&prompt&&!prompt.beacon)branches(c,t,dock,prompt,x+cursor*mag,y-P*12);
 c.restore();
}
