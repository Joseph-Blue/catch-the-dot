import type {FrameState} from '../types';
import {arc,idxAt,clamp,lyrics,pop} from '../time';
import {at,blue,bone,box,Ctx,ink,red,yellow,mint,spark} from './draw';
import {letters} from './letter';
import {flightDeck} from './flightDeck';

// Follow the launch up the outside lane, then settle just above the
// flipper. The last four calls share an anchor through both camera cuts.
const calls=[
 {split:4,heights:[904,678]},
 {split:5,heights:[749,749]},
 {split:3,heights:[749,749]},
 {split:4,heights:[749,749]},
];
export function pinLyrics(c:Ctx,f:FrameState){
 flightDeck(c,f);
 if(f.captions===false)return;
 const {t,beat:b}=f,id=clamp(idxAt(t+.048),32,38);
 const l=lyrics[id],age=t-l.s;
 if(t>l.e+.18)return;
 if(id<36){
  const {split,heights}=calls[id-32],answer=t>=l.words[split][0]-.053;
  const part=answer?l.words.slice(split):l.words.slice(0,split);
  const text=part.map(k=>k[1]).join(''),size=Math.min(139,466/part.length);
  const stamp=part.map(([j])=>arc((t-j+.04)/.17));
  // On the echo of 这一次 keep the same three glyphs in place.
  // Each syllable strikes again and turns its own face gold.
  const repeat=id===34&&answer;
  const front=repeat?part.map(([j])=>t>=j-.02?yellow:bone):answer?yellow:bone;
  const since=t-(repeat?l.s:part[0][0]);
  at(c,1580,heights[Number(answer)],-.056);
  letters(c,{text,x:0,y:0,size,front,back:answer?blue:red,age:since+.085,
    pace:.016,stroke:.091,skew:-.17,bounce:stamp});
  if(repeat)stamp.forEach((q,i)=>{
   if(q<=0)return;
   const x=(i-1)*size*.979+.39*size,y=(text[i]==='一'?-.31:-.71)*size;
   spark(c,x,y,q*27,ink,q*.45);
   spark(c,x,y,q*21,yellow,q*.45);
   spark(c,x,y,q*11,bone,q*.45);
  });
  c.restore()
 }else{
  const pos=l.words.findLastIndex(([s])=>s<=t+.044);
  if(pos<0||b>320.3)return;
  const rowColors=['#ff779e','#79dfff',yellow,mint];
  const phrase= Math.floor(pos/2);
  const all=l.words;
  // The first four replies follow the four bumper positions and their
  // lacquer. On the sky rail and in orbit they continue along the lower edge.
  const consoleMode=id===36;
  if(consoleMode)at(c,1656,755,0,.775);
  else at(c,960,922);
  for(let j=0;j<4;j++){
   const enter=pop((age+.064-j*.057)/.21);
   if(!enter)continue;
   const q=j===phrase?arc((t-all[j*2][0]+.063)/.63):0;
   const hot=j===phrase,off=267*(consoleMode?j%2-.5:j-1.5);
   const row=consoleMode?146*(Math.floor(j/2)-.5):0;
   at(c,off,row+4*(1-enter)-(consoleMode?11:17)*q,(j-1.5)*.019,enter*(1+q*.061));
   box(c,-5,9,248,117,59,ink);box(c,0,0,248,117,59,hot?rowColors[j]:ink,bone,5);
   letters(c,{x:-3,y:-5,size:84,flat:true,text:all[j*2][1]+all[j*2+1][1],front:hot?ink:bone,skew:-.114,spacing:1.012});
   c.restore()
  }
  c.restore()
 }
}
