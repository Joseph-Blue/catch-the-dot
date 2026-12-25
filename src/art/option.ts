import {clamp} from '../time';
import type {Candidate} from '../acting/tokens';
import {font} from './draw';

// The three columns share a fixed origin. Each row fits in 304 × 54 units.
export function option(c:CanvasRenderingContext2D,x:number,y:number,choice:Candidate,lock:number,alpha:number){
 if(alpha<=0)return;
 const {word:text,percent,reason}=choice;
 const filtered=percent===null,k=filtered?0:clamp(lock);
 const scale=c.canvas.width/1920;
 const light=filtered?'#a2a2a9':`rgb(${211+44*k},${239-16*k},${255-130*k})`;
 const glow=`rgb(${117+138*k},${207-22*k},${255-203*k})`;
 c.save();
 c.translate(x,y);
 c.beginPath();c.rect(0,-27,304,54);c.clip();
 c.globalAlpha*=clamp(alpha);
 c.lineJoin='round';
 c.textBaseline='alphabetic';
 c.strokeStyle=filtered?'#100e24f0':'#130f30d9';
 c.shadowColor=filtered?'#0d0b20':'#150f30f2';
 c.shadowBlur=(filtered?7:5)*scale;
 c.shadowOffsetX=0;c.shadowOffsetY=1.5*scale;
 c.fillStyle=light;
 c.font=font(39,'Page');
 c.textAlign='left';c.lineWidth=filtered?3.8:3;
 c.strokeText(text,20,14.2,105);
 // A rejected branch uses both the meter and the number column for its cause.
 c.font=font(filtered?27:31,'mono');c.textAlign='right';c.lineWidth=filtered?3.8:2.8;
 const value=reason??(percent+'%'),width=filtered?168:78;
 c.strokeText(value,300,10.3,width);
 c.shadowColor='transparent';
 c.fillText(value,300,10.3,width);
 c.font=font(39,'Page');c.textAlign='left';
 c.fillText(text,20,14.2,105);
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
 // A narrow dark keyline keeps the waterline readable across the sun.
 const start=132,w=81;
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
