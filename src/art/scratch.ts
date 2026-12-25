import {arc,clamp,lerp,lyrics,out,smooth,TAU} from '../time';
import {at,blue,bone,type Ctx,dot,ellipse,ink,line,mint,red,spark,yellow} from './draw';
import {letters} from './letter';

// The last three hits always lock into the same reading position. The needle
// skips the little repeats back into the groove as the answer comes in.
export function scratchWords(c:Ctx,t:number,id:number){
 const {words,s,e}=lyrics[id];
 const tail=words.length-3, lock=words[tail][0], end=words[tail+2][0];
 const n=words.findLastIndex(([time])=>time<=t);
 if(n<0||t>e+.37)return;
 const tint=[yellow,mint,yellow,mint][id-20];
 const back=id===22||id===21?red:blue;
 // The longest gap is the half-second rest in bar three. Leave room
 // between those two beats for the ball to dip into the groove.
 const repeats=[
  [836,1010],
  [290,464,638,812,986],
  [260,400,540,772,972],
  [112+102*smooth(s+.14,s+.31,t),398,592,790,992],
 ][id-20];
 const x=(i:number)=>i>=tail?1174+202*(i-tail):repeats[i];
 const y=(u:number)=>862-93*((u-535)/1170)**2+(id===22?29*(1-smooth(530,775,u)):id===23?31*(1-smooth(140,350,u)):0);
 const slope=(u:number)=>-186*(u-535)/(1170**2);
 const gone=smooth(e+.21,e+.37,t);
 const sweep=smooth(lock-.01,lock+.12,t);
 const onset=t-words[n][0], hit=arc(onset/.2);
 const head=lerp(x(Math.max(0,n-1)),x(n),out(onset/.096));
 const floor=(u:number)=>y(u)+121+16*smooth(1010,1170,u);
 const base=lerp(Math.max(67,x(0)-92),x(tail)-103,sweep);
 at(c,0,23*gone);c.globalAlpha*=1-gone;c.lineCap='round';c.lineJoin='round';

 // A short stereo groove, cut up to the play head one accent at a time.
 const limit=Math.max(base+3,head+58);
 for(let pass=0;pass<3;pass++){
  c.strokeStyle=[ink,bone,ink][pass];c.lineWidth=[19,10,4][pass];
  c.beginPath();
  for(let u=base;u<limit;u+=8)c.lineTo(u,floor(u));
  c.lineTo(limit,floor(limit));c.stroke();
 }
 for(let j=0;j<=n;j++){
  const u=x(j);
  if(u<base)continue;
  const p=arc((t-words[j][0])/.27);
  for(let k=-5;k<=5;k++){
   const a=u+k*13;if(a>head+46||a<base)continue;
   const h=(6+Math.abs(Math.sin(k*4.1+j*1.7))*10)*(1+1.13*p);
   const v=floor(a);
   line(c,a,v-h,a,v+h,ink,12);line(c,a,v-h,a,v+h,Math.abs(k)<3?tint:bone,5);
  }
 }
 // Miniature record for the travelling cue, with a punched centre.
 at(c,head,floor(head)-9*arc(onset/.1),(t-s)*7,1+.13*hit);
 dot(c,0,0,25,ink);ellipse(c,0,0,19,19,0,bone,3);
 for(let j=0;j<2;j++)ellipse(c,0,0,14,14,0,bone,2,j*Math.PI,j*Math.PI+.88);
 dot(c,0,0,10,tint);dot(c,0,0,4,ink);c.restore();

 for(let j=0;j<=n;j++){
  const a=t-words[j][0],u=x(j),core=j>=tail;
  // A very short vertical squash on impact. Earlier echoes contract in place.
  const born=out(a/.115),spring=arc(a/.172),rest=core?0:smooth(.08,.24,a);
  const fold=core?0:smooth(lock-.036+.013*(tail-1-j),lock+.083+.013*(tail-1-j),t);
  if(fold>=1)continue;
  const hold=core?1:1-.25*rest;
  const h=core?177:id===22&&j<3?117:id===23&&j===0?100:142;
  const duck=id===23&&j===0?1-smooth(.153,.31,a):id===22&&j===1?1-smooth(.09,.24,a):0;
  const scale=(.6+.4*born)*hold*(1-fold)*(1-.17*duck);
  const yy=y(u)+17*duck+h*(.13*rest+.34*(1-born)-.071*spring)+fold*41;
  const angle=slope(u)*.57+(core?0:(j%2?.054:-.054))+(j%2?1:-1)*.14*(1-born);
  at(c,u,yy,angle,scale*(1+.068*spring),scale*(.64+.36*born+.139*spring));
  letters(c,{text:words[j][1],x:0,y:0,size:h,instant:true,front:j===tail||(!core&&j===n)?tint:bone,
   back:core?back:red,skew:-.095,depth:.06,stroke:.072});
  c.restore();
  // Paired scratch marks lean with the direction of each flick.
  if(spring>.03 && !(id===22&&j<3||id===23&&j===0)){
   at(c,u,y(u),angle);
   for(let k=-1;k<=1;k++){
    const direction=-TAU/4+k*.4+.22*(j%2?1:-1);
    const d=h*(.62+.23*clamp((t-words[j][0])/.165)),tip=d+(k===0?36:22)*spring;
    line(c,d*Math.cos(direction),d*Math.sin(direction),tip*Math.cos(direction),tip*Math.sin(direction),ink,15*spring);
    line(c,d*Math.cos(direction),d*Math.sin(direction),tip*Math.cos(direction),tip*Math.sin(direction),tint,7*spring);
   }c.restore();
  }
 }
 if(t>=end){
  const k=out((t-end)/.15),a=(t-end)*2;
  for(const [u,v,r] of [[1718,686,50],[1766,754,24],[1081,701,26]]){
   spark(c,u,v,k*r*1.3,ink,a*.45);spark(c,u,v,k*r,tint,a*.45);
  }
 }
 c.restore();
}
