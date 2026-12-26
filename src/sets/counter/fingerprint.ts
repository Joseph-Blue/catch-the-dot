import {font,line,type Ctx} from '../../art/draw';

// Confidence in this shot is an in-world readout, independent of the boat's
// next-token sampler. The displayed numbers and fills come from the same row.
const matches=[
 ['gpt-6.3-astra',63.7],
 ['gpt-6.2-astra',36.2],
 ['gpt-6.2-sol',.1],
 ['gpt-6-astra/6.1-sol',0],
 ['gpt-5.6-luna',0]
] as const;

function whorl(c:Ctx){
 c.save();
 c.translate(78,64);c.strokeStyle='#84dcff';c.lineWidth=4.6;c.lineCap='round';
 const ridges=[
  'M-31 -16 C-21 -43 22 -46 33 -15',
  'M-32 4 C-29 -34 19 -36 25 -6 Q26 10 34 16',
  'M-32 22 C-15 8 -32 -14 -5 -17 C23 -19 10 11 28 25',
  'M-22 30 Q-11 17 -11 1 C-10 -9 4 -11 5 1 Q7 20 18 31',
  'M-11 35 Q-1 20 -3 2 M0 23 Q2 30 7 36'
 ];
 for(const d of ridges)c.stroke(new Path2D(d));
 c.restore();
}
const height=616;
function paint(c:Ctx){
 const bezel=new Path2D();
 bezel.roundRect(4,4,1016,height-8,28);
 const bg=c.createLinearGradient(0,0,0,height);
 bg.addColorStop(0,'#0d2847fa');bg.addColorStop(.21,'#080f1bfa');bg.addColorStop(1,'#070f20fa');
 c.fillStyle=bg;c.fill(bezel);
 c.strokeStyle='#81caff';c.lineWidth=5;c.stroke(bezel);
 whorl(c);
 c.textAlign='left';c.textBaseline='alphabetic';c.font=font(68);c.fillStyle='#f1faff';
 c.fillText('模型指纹置信度检测：',141,88);
 for(let i=0;i<5;i++)line(c,866+21*i,80,880+21*i,46,i<3?'#69baff':'#2d5273',10);
 line(c,28,123,996,123,'#477ca4',3);
 matches.forEach(([name,confidence],i)=>{
  const y=171+i*93;
  if(i)line(c,32,y-46,992,y-46,'#344052',2.2);
  c.font=font(42);c.textAlign='center';c.fillStyle='#a5b7cc';
  c.fillText(String(i+1),57,y+15);
  c.font=font(49);c.textAlign='left';c.fillStyle='#f2f6ff';
  c.fillText(name,108,y+16,495);
  c.save();
  c.beginPath();c.roundRect(626,y-10,181,20,10);c.clip();
  c.fillStyle='#28354b';c.fillRect(626,y-10,181,20);
  c.fillStyle='#60aaff';c.fillRect(626,y-10,181*confidence/100,20);
  c.restore();
  c.font=font(47);c.textAlign='right';c.fillStyle='#f2f6ff';
  c.fillText(confidence.toFixed(1)+'%',983,y+17);
 });
}
export const fingerprint={height,paint};
