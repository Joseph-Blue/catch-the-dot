import {idxAt,lyrics,clamp,smooth,lerp} from '../time';
import {at,bone,Ctx,font,white,box,dot} from './draw';
import {spoken,type Chosen} from '../acting/tokens';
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
 const lock=smooth(-Math.min(.26,duration*.8),-Math.min(.062,duration*.36),t-step.at);
 const back=smooth(-Math.min(.225,duration*.61),0,t-step.at);
 at(c,rx+188,ry);shade(c,287,65,.81);c.restore();
 // Lay the dormant forks underneath the live signal at the common origin.
 for(let j=rows.length-1;j>=0;j--){
  const {percent}=rows[j];
  const filtered=percent===null,selected=!filtered&&step.ids[j]===step.id;
  const row=ry+(j-1)*58;
  const k=selected?lock:0;
  const alpha=selected||filtered?1:1-lock*.19;
  thread(c,dx,dy,rx-4,row,(percent??0)*.01,1,selected?back:0,alpha,t-from,filtered);
  option(c,rx,row,rows[j],k,alpha);
 }
}

// The same word may have one ID for two glyphs or two IDs for one glyph.
// Keep the numbers stationary as the bracket grows. Draw a separator only
// after its right neighbour exists, never a preview of a future choice.
function labels(c:Ctx,a:Chosen,done:number,t:number,w:number,gap:number,x:number,y:number){
 const ids=a.steps.map(step=>String(step.id));
 // Fit the completed sequence once. On a short first syllable the opening
 // bracket stays below that syllable, even if the next ID spans two glyphs.
 const run=(a.text.length-1)*gap,rail=run+w*.98;
 const cells=ids.join(', ').length+2;
 const size=clamp(Math.round(rail/(cells*.6)),18,21);
 c.font=font(size,'mono');
 const mono=c.measureText('0').width,cell=Math.min(mono,rail/cells);
 const head=(a.steps[0].text.length-1)*gap;
 const origin=x+Math.min(run-cells*cell,head+w*.12-(ids[0].length+2)*cell)*.5;
 c.translate(origin,y);c.scale(cell/mono,1);
 c.lineWidth=3;c.strokeStyle='#160f35d1';c.textAlign='left';
 let pen=0;
 function write(text:string,color:string){
  c.fillStyle=color;c.strokeText(text,pen,0);c.fillText(text,pen,0);
  pen+=text.length*mono;
 }
 for(let j=0;j<done;j++){
  const hot=smooth(.12,.42,t-a.steps[j].at)<.8;
  const tint=hot?'#ffda87':'#b4d8f0';
  write(j?', ':'[',tint);
  write(ids[j],hot?'#ffe199':'#c6edff');
  if(j===done-1)write(']',tint);
 }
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
 const width=(length-1)*gap+pause+(i===78?w*1.25:0);
 const P=i===76?smooth(0,5,age):0,mag=1+.075*P;
 const pos=(j:number)=>j*gap-width/2+(j>=3?pause:0);
 const scale=c.canvas.width/1920;
 const busy=i>=69&&i<=76;
 const sunset=i<63||i>=65&&i<69;
 c.save();
 if(quiet&&t>254.8){
  const p=clamp((t-253.26)/(255.086-253.26));
  const rush=smooth(.831,1,p);
  const dist=lerp(3.42-.71*p,.46,rush);
  const radius=540*.397/(Math.tan(43*Math.PI/360)*Math.sqrt(dist*dist-.397*.397));
  c.beginPath();c.rect(0,0,1920,1080);
  c.arc(1920*(.751-.251*rush),1080*(.614-.104*rush),radius+2,0,Math.PI*2);
  c.clip('evenodd');
 }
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
  const done=a.steps.findLastIndex(s=>s.at<=t)+1;
  const latest=a.steps[done-1];
  const left=pos(a.first)-w*.48;
  const last=latest.first+latest.text.length-1;
  const right=pos(last)+w*.48+(latest.text?0:gap*.5);
  cursor=right;
  c.font=font(w,'Page');
  for(let k=0;k<done;k++){
   const step=a.steps[k],d=t-step.at;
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
  }
  if(quiet||!settle)continue;
  c.save();
  c.globalAlpha*=settle;
  c.shadowOffsetY=1*scale;c.shadowBlur=5*scale;
  const by=w*.64,hot=1-smooth(.08,.42,t-latest.at);
  const edge=a.steps[done]?.at??a.end;
  const run=smooth(latest.at,Math.min(edge,latest.at+1.55),t);
  const from=done===1?left:pos(latest.first)-gap*.5;
  c.lineWidth=1.8;c.strokeStyle=hot>.1?'#ffdf9a':'#bcecff';
  c.beginPath();c.moveTo(left,by-5);c.lineTo(left,by);c.lineTo(right,by);c.lineTo(right,by-5);c.stroke();
  dot(c,lerp(from,right,run),by,2.8+hot*1.5,'#fff4c3');
  labels(c,a,done,t,w,gap,pos(a.first),by+23);
  c.restore();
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
