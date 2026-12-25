import {scratchWords} from './scratch';
import type {FrameState} from '../types';
import {arc,clamp,frac,hash,idxAt,lerp,lyrics,out,pop,ramp,smooth,TAU,cue} from '../time';
import {at,blue,bone,box,confetti,Ctx,dot,dots,ellipse,fill,font,ink,line,mint,orb,peach,plain,pointer,red,sky,spark,white,yellow} from './draw';
import {letters,echo,seal,strip} from './letter';
type Trio=[string,string,string];
const schemes:Trio[]=[[blue,bone,yellow],[red,bone,yellow],[yellow,ink,red],[mint,blue,ink],[bone,red,blue],[peach,ink,blue],[ink,bone,red],[yellow,blue,bone]];
export function splitAt(text:string,i:number){
 const dict:Record<number,number>={3:4,4:3,5:5,6:5,7:5,8:8,10:5,12:4,16:4,17:4,19:4,24:6,25:5,26:5,27:7,28:5,29:5,30:4,31:4,33:5,35:4,36:4,37:4,38:4,42:4,43:4,47:4,48:3,50:2,52:3,54:2,56:3,57:2,58:4,59:2,60:4};
 return dict[i]??(text.indexOf('，')>0?text.indexOf('，'):text.length);
}
export function popBackground(c:Ctx,f:FrameState,id:number,palette:Trio) {
 const [ground,front,accent]=palette,{t,beat:b,kick:k}=f;
 fill(c,ground);
 const beat=frac(b),phase=hash(99+id)*TAU;
 const mode=(id+80)%5;
 if(mode===0||mode===2){
  at(c,960+190*Math.sin(phase+t),540+110*Math.cos(phase+t),b*(mode===0?.05:-.05));
  for(let j=0;j<28;j++){
   const d=65+136*hash(j)+110*(1-k);
   c.rotate(TAU/28);
   c.fillStyle=mode===0?accent:front;c.globalAlpha=mode===0?.78:.22;
   c.beginPath();c.moveTo(d,0);c.lineTo(1690,0);c.lineTo(1690,74+100*hash(j));c.closePath();c.fill()
  }
  c.restore();
 }else if(mode===1){
  at(c,960,540,-.34+b*.061);c.lineWidth=10;
  for(let j=0;j<21;j++){
   const radius=(j+frac(b*.31))*93+2;
   ellipse(c,0,0,radius,radius*(.7+.11*Math.cos(t)),0,j%3===2?accent:front,j%3===0?19:5)
  }
  c.restore()
 }else if(mode===3){
  at(c,960,540,-.12);c.fillStyle=front;c.globalAlpha=.7;
  for(let i=-7;i<=7;i++)for(let j=-11;j<=11;j++){
   if((i+j)%2)continue;
   const x=(j+2*frac(.21*b))*110;
   c.fillRect(x,(i+frac(b*.15)*2)*110+41*Math.sin(x/252+t*3),110,110)
  }c.restore()
 }else{
  c.save();c.globalAlpha=.47;dots(c,-40,-20,2020,1160,6+3*k,34,front,frac(b*.34)*34);c.restore();
  for(let n=0;n<2;n++){
   at(c,n*1920,540,.25+(n-.5)*.52);
   c.lineWidth=25;c.strokeStyle=accent;c.beginPath();
   for(let j=-2;j<=14;j++)c.lineTo(j%2?440:80,(j-7+2*frac(b*.36))*122);
   c.stroke();c.restore()
  }
 }
}
function paper(c:Ctx,x:number,y:number,w:number,h:number,a:number,paperColor=bone){
 at(c,x,y,a);c.fillStyle=ink;c.fillRect(-w*.5-11,-h*.5+17,w+6,h+6);
 c.fillStyle=paperColor;c.fillRect(-w*.5,-h*.5,w,h);c.strokeStyle=ink;c.lineWidth=6;c.strokeRect(-w*.5,-h*.5,w,h);c.restore()
}
export function wordPulses(id:number,t:number) {
 return lyrics[id].words.map(([s])=>arc((t-s+.044)/.226));
}
export function popArt(c:Ctx,f:FrameState){
 const {t,beat:b,kick:k}=f;
 let id=Math.max(0,idxAt(t+.045));
 const l=lyrics[id],age=t-l.s+.045;
 const text=l.text.replace(/[，…]/g,''),m=splitAt(l.text,id);
 const words=wordPulses(id,t);
 const [ground,front,accent]=schemes[(id*3+1)%schemes.length];
 popBackground(c,f,id,[ground,front,accent]);
 if(t<1.78||f.section==='launch'||t>l.e+.73){
  at(c,960,540,-.085);
  const phrase=t<1.78?'稳稳地接住你':f.section==='launch'?'…':'下一步';
  letters(c,{text:phrase,size:Math.min(272,1570/phrase.length),x:0,y:0,age:t+.13,front:bone,back:ground===blue?red:blue,wave:b*1.52});
  c.restore();
  for(let j=0;j<7;j++){const a=b*.19+j*TAU/7;orb(c,960+929*Math.cos(a),540+497*Math.sin(a),45+hash(j)*64+k*21,ground===red?1:0)}
  return;
 }
 const rows=[text.slice(0,m),text.slice(m)].filter(Boolean);
 const flip=id%2?1:-1,delay=rows.length>1?l.words[m]?.[0]??l.s:l.s;
 const show=out((t-delay+.097)/.227),turn=id%3===1?1:-1;
 at(c,960,540,turn*(.093+Math.sin(.415*b)*.023),1+.026*k);
 for(let r=0;r<rows.length;r++){
  const row=rows[r],count=row.length;
  const px=Math.min(rows.length>1?331:421,1420/count);
  const when=(r?delay:l.s);
  const ent=pop((t-when+.086)/.24);
  if(ent<.01)continue;
  const y=rows.length>1?(r?171:-show*171):0;
  const x=flip*(r?152:-136)*show;
  const s=(r?1:1+.22*(1-show))*(.95+ent*.05);
  at(c,x+(1-ent)*(-flip*530),y,(r?1:-1)*.012,s);
  if((id+r)%3===1){
   paper(c,0,0,count*px*.997+90,px*1.19,.019,r?ink:bone);
   letters(c,{text:row,x:0,y:0,size:px,front:r?bone:ink,flat:true,skew:-.09,pace:.029,age:t-when+.096,markup:'type',bounce:words.slice(r?m:0)});
  }else{
   letters(c,{text:row,x:0,y:0,size:px,stroke:.076,depth:.068,front:r?yellow:bone,back:ground===red?blue:red,wave:b*1.51,age:t-when+.117,pace:.033,markup:'leap',bounce:words.slice(r?m:0)});
  }c.restore()
 }
 c.restore()
 const px=flip>0?1644:260;
 if(rows.length>1){
  const m=pop((age-.05)/.29);
  if(m>0)seal(c,id%2?'!':'?',px,224,118*m*(1+.073*k),.31*Math.sin(b*.54),accent,accent===ink?yellow:ink);
  orb(c,1920-px,806-50*Math.sin(b*2),93+6*k,ground===red?1:0);
  spark(c,1920-px-60,710,58,bone,b*.25);
 }else{confetti(c,b*.42,.95,[bone,yellow,red,ink],61)}
}
export function scratchType(c:Ctx,f:FrameState){
 const id=idxAt(f.t+.056);
 if(id===19&&f.t<lyrics[19].e+.16){const amount=1-smooth(lyrics[19].e,lyrics[19].e+.16,f.t);
  letters(c,{x:973,y:870+310*(1-amount),text:'我下一步可以',size:126,angle:-.054,front:bone,back:blue});return}
 if(id>=20&&id<=23)scratchWords(c,f.t,id);
}
