import type {FrameState} from '../types';
import {arc,clamp,lyrics,pop,smooth} from '../time';
import {at,blue,bone,Ctx,ink,mint,red,spark,white,yellow} from './draw';
import {letters} from './letter';

type Volley = [
  line:number, first:number, count:number, end:number,
  x:number, y:number, size:number, tilt:number, accent:number,
];
// Keep “不用向我解释” clear of the paddle's lettering on the left.
const rallies:Volley[]=[
 [5,0,7,29.645,499,182,112,-.064,3],
 [5,7,5,31.07,1452,185,139,.056,0],
 [6,0,5,32.58,456,183,136,-.061,3],
 [6,5,6,34.68,1392,914,111,0,4],
 [7,0,5,36.02,960,904,125,-.025,3],
 [7,5,5,37.69,960,904,124,.022,1],
 [8,0,6,38.89,960,904,116,-.022,1],
 [8,6,3,39.57,960,904,136,.012,0],
 [8,9,4,40.86,960,904,130,-.025,2],
];
function rally(c:Ctx,f:FrameState,[id,first,n,end,x,y,size,tilt,accent]:Volley){
 const words=lyrics[id].words.slice(first,first+n),t=f.t,start=words[0][0];
 const age=t-start+.071;
 if(age<0||t>=end)return;
 const side=x===960?0:x<960?-1:1,sign=y<540?-1:1;
 const arrive=pop(age/.21),exit=smooth(end-.119,end,t);
 const emphasis=t-words[accent][0],impact=arc((emphasis+.043)/.26);
 const bob=words.map(([cue])=>arc((t-cue+.048)/.194));
 // The second “我” lands alone; leave the audible hesitation before “真的”.
 const stagger=words.map((w,i)=>id===7&&first===5&&i>0?words[1][0]-start+(i-1)*.023:i*.022);
 const mark=id===7&&first===5?mint:yellow;
 const front=words.map(([cue],i)=>t>=cue-.028&&i>=accent&&!(id===5&&first===0&&i>4)?mark:bone);
 const scale=1+.025*impact+.013*f.kick;
 at(c,x+side*(112*(1-arrive)+22*exit),y+sign*(86*exit+5*(1-arrive))-8*impact,
    tilt+side*(.046*(1-arrive)+.018*exit),scale,scale*(1-.54*exit));
 c.globalAlpha*=1-exit;
 letters(c,{x:0,y:0,size,text:words.map(w=>w[1]).join(''),front,
  back:side<0?blue:red,age,paceByLetter:stagger,stroke:.092,depth:.079,
  skew:-.17,spacing:1.014,bounce:bob,markup:'leap'});
 // A quick glint at the striking edge follows the singer, not the camera cut.
 for(let i=accent;i<words.length;i++){
  const u=clamp((t-words[i][0]+.014)/.231);
  if(u<=0||u>=1)continue;
  const px=(i-(n-1)/2+.37+.11*u)*size,py=-(.48+u*.27)*size;
  spark(c,px,py,size*.197*arc(u),ink,u*.89);
  spark(c,px,py,size*.148*arc(u),white,u*.89);
 }
 c.restore();
}

// A grease-pencil swoop is written in the same direction as the sung line.
function flourish(c:Ctx,x:number,y:number,w:number,q:number){
 if(q<=0)return;
 at(c,x,y,-.018);
 c.lineCap='round';
 for(const [color,width] of [[ink,18],[red,11]] as const){
  c.beginPath();c.moveTo(0,0);
  for(let k=1;k<=24;k++){
   const u=q*k/24;
   c.lineTo(w*u,17*u*u-22*u);
  }
  c.lineWidth=width;c.strokeStyle=color;c.stroke();
 }
 spark(c,w*q,17*q*q-22*q,32*arc(q),yellow,-q*.72);
 c.restore();
}

function doubleStamp(c:Ctx,t:number,id:9|11,x:number,y:number,end:number){
 const by=lyrics[id].words;
 const exit=smooth(end-.081,end,t);
 if(exit>=1||t<by[0][0]-.075)return;
 for(let k=0;k<2;k++){
  const words=by.slice(3*k,3*k+3),age=t-words[0][0]+(id===9&&k===0?.012:.075);
  if(age<=0)continue;
  const contact=arc((age-.06)/.125),hit=arc((t-words[2][0]+.025)/.22);
  const press=pop(age/.185);
  const bounce=words.map(([cue])=>arc((t-cue+.036)/.167));
  const tx=x+(k-.5)*414,ty=y+(k?-8:8)-22*(1-press)+contact*9+exit*55;
  at(c,tx,ty,k?.037:-.064,1+.045*contact,1-.098*contact);
  c.globalAlpha*=smooth(0,.045,age)*(1-exit);
  letters(c,{x:0,y:0,size:119,text:words.map(w=>w[1]).join(''),front:k?yellow:bone,
   back:k?red:blue,stroke:.09,depth:.073,skew:-.107,spacing:1.036,
   age:age+.012,pace:.005,bounce,markup:'stamp'});
  spark(c,189,-55,39*hit,ink,.06+hit*.36);
  spark(c,189,-55,30*hit,white,.06+hit*.36);
  c.restore();
 }
}
function response(c:Ctx,t:number,id:10|12,end:number){
 const words=lyrics[id].words,age=t-words[0][0]+.059;
 if(age<=0||t>=end)return;
 const sky=id===12,size=sky?119:123;
 const exit=smooth(end-(sky?.24:.092),end,t);
 const mark=sky?4:5;
 const front=words.map(([s],i)=>i>=mark&&t>s-.02?yellow:bone);
 const bounce=words.map(([s])=>arc((t-s+.044)/(sky?.295:.179)));
 const pause=words[mark][0]-words[0][0];
 const stagger=words.map((w,i)=>i>=mark?pause+(i-mark)*.04:i*(sky?.056:.024));
 at(c,sky?449:960,(sky?934:891)-exit*(sky?118:-80),sky?-.024:0,1+.032*arc((age-pause)/.41));
 c.globalAlpha*=1-exit;
 letters(c,{x:0,y:0,size,text:words.map(w=>w[1]).join(''),age,front,back:blue,
   paceByLetter:stagger,bounce,skew:-.14,depth:.081,stroke:.089,spacing:1.012,markup:'leap'});
 const u=smooth(words[mark][0],words[words.length-1][0]+.098,t);
 flourish(c,(mark-words.length*.5)*size,size*.64,(words.length-mark)*size,u);
 c.restore();
}

export function brickLyrics(c:Ctx,f:FrameState){
 const t=f.t;
 if(t<41)for(const line of rallies)rally(c,f,line);
 else if(t<42.59)doubleStamp(c,t,9,521,876,42.59);
 else if(t<44.42)response(c,t,10,44.42);
 else if(t<45.65)doubleStamp(c,t,11,1388,882,45.65);
 else response(c,t,12,49.15);
}
