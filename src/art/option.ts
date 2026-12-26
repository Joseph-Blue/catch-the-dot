import {clamp} from '../time';
import type {Candidate} from '../acting/sampling';
import {font} from './draw';

// Three full-width characters, or a two-word filter reason, fit without
// compressing the letterforms. Reserve the same columns on every frame.
export function option(c:CanvasRenderingContext2D,x:number,y:number,choice:Candidate,lock:number,alpha:number,held=false){
 if(alpha<=0)return;
 const {word,percent,reason}=choice;
 // Once a thought has been explicitly rejected it can finish in prose.
 const text=reason==='不想再说谎'?'没事':word;
 const fragment=/^[0-9A-F]{2} [0-9A-F]{2}$/.test(text);
 const face=fragment?font(32,'mono'):font(41,'Page'),base=fragment?10.5:14.9;
 const filtered=percent===null,k=filtered?0:clamp(lock);
 const scale=c.canvas.width/1920;
 const light=filtered?'#b7b7c2':`rgb(${211+44*k},${239-16*k},${255-130*k})`;
 const glow=`rgb(${117+138*k},${207-22*k},${255-203*k})`;
 c.save();
 c.translate(x,y);
 c.beginPath();c.rect(0,-28,376,56);c.clip();
 c.globalAlpha*=clamp(alpha);
 c.lineJoin='round';
 c.textBaseline='alphabetic';
 c.strokeStyle=filtered?'#100e24f0':'#130f30d9';
 c.shadowColor=filtered?'#0d0b20':'#150f30f2';
 c.shadowBlur=(filtered?7:5)*scale;
 c.shadowOffsetX=0;c.shadowOffsetY=1.5*scale;
 c.fillStyle=light;
 c.font=face;
 c.textAlign='left';c.lineWidth=filtered?3.8:3;
 c.strokeText(text,20,base,126);
 // A rejected branch uses both the meter and the number column for its cause.
 const value=reason??(percent+'%'),width=filtered?211:90;
 // The first personal answer carries the type of the moonlit buoys.
 const personal=reason==='不想再说谎';
 const typeset=(size:number)=>personal?font(size,'Page'):filtered
  ?'bold '+size+'px "Source Code Pro","Liberation Mono",Block,monospace'
  :font(size,'mono');
 const size=personal?38:filtered?28:34,baseline=personal?13.9:10.9;
 c.font=typeset(size);c.textAlign='right';c.lineWidth=filtered?3.8:2.8;
 const measure=c.measureText(value).width;
 if(measure>width)c.font=typeset(size*width/measure);
 if(!held)c.strokeText(value,367,baseline,width);
 c.shadowColor='transparent';
 if(personal)c.fillStyle='#d8ccca';
 if(!held)c.fillText(value,367,baseline,width);
 c.fillStyle=light;
 c.font=face;c.textAlign='left';
 c.fillText(text,20,base,126);
 if(filtered){c.restore();return}
 if(k>0){
  c.save();
  c.globalAlpha*=k;
  c.translate(7+2*k,0);
  c.beginPath();c.moveTo(-5,-7.5);c.lineTo(6,0);c.lineTo(-5,7.5);c.closePath();
  c.lineWidth=2.8;c.stroke();
  c.shadowColor=glow;c.shadowBlur=6*scale;
  c.fill();c.restore();
 }
 if(held){c.restore();return}
 // A narrow dark keyline keeps the waterline readable across the sun.
 const start=161,w=102;
 c.lineCap='round';c.beginPath();c.moveTo(start,0);c.lineTo(start+w,0);
 c.strokeStyle='#161739ce';c.lineWidth=9;c.stroke();
 c.strokeStyle='#bbdff24d';c.lineWidth=4;c.stroke();
 if(percent>0){
  const end=start+w*percent*.01;
  c.beginPath();c.moveTo(start,0);c.lineTo(end,0);
  const beam=c.createLinearGradient(start,0,end,0);
  beam.addColorStop(0,glow);beam.addColorStop(1,light);
  c.strokeStyle=beam;c.lineWidth=4.5+1.5*k;c.stroke();
  c.shadowOffsetY=0;c.shadowBlur=(4+4*k)*scale;c.shadowColor=glow;
  c.beginPath();c.arc(end,0,3.1+k,0,2*Math.PI);c.fillStyle='#fffdf0';c.fill();
 }
 c.restore();
}
