import type {FrameState} from '../types';
import {clamp,smooth} from '../time';
import {mission} from '../sets/pinball/mission';
import {cadetShip} from './cadetShip';
import {type Ctx,at,dot,font} from './draw';

// Five-column LED glyphs, high row first. Digit drums roll independently
// behind the smoked window and land in sync with the score above the gate.
const numbers=[
 [14,17,19,21,25,17,14],[4,12,4,4,4,4,14],[14,17,1,2,4,8,31],
 [30,1,1,14,1,1,30],[2,6,10,18,31,2,2],[31,16,16,30,1,1,30],
 [14,16,16,30,17,17,14],[31,1,2,4,8,8,8],[14,17,17,14,17,17,14],
 [14,17,17,15,1,1,14]
];
type Ink=string|CanvasGradient;
const shell=['#fff6cc','#99876b','#d8e1e9','#5a697e','#364256','#8592aa','#15172d'];
const gold=['#ffeab7','#c47b27','#ffe7a0','#fba844','#ffedb5','#91522c','#ffe58e'];
function wash(c:Ctx,y:number,h:number,colors:string[],x=0){
 const g=c.createLinearGradient(0,y,x,y+h);
 colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color));
 return g;
}
// Chamfered surfaces. All small parts are drawn relative to the enclosing
// 390 × 512 faceplate so that no component jitters with the world camera.
function cut(c:Ctx,x:number,y:number,w:number,h:number,r:number){
 c.beginPath();
 c.moveTo(x+r,y);c.lineTo(x+w-r,y);c.lineTo(x+w,y+r);c.lineTo(x+w,y+h-r);
 c.lineTo(x+w-r,y+h);c.lineTo(x+r,y+h);c.lineTo(x,y+h-r);c.lineTo(x,y+r);c.closePath();
}
function plate(c:Ctx,x:number,y:number,w:number,h:number,r:number,color:Ink,line?:Ink,lw=1){
 cut(c,x,y,w,h,r);c.fillStyle=color;c.fill();
 if(line){c.strokeStyle=line;c.lineWidth=lw;c.stroke()}
}
function bolt(c:Ctx,x:number,y:number,a:number){
 at(c,x,y,a);dot(c,0,1,6,'#03081b');dot(c,0,0,5,wash(c,-5,10,shell));
 c.fillStyle='#637b89';c.fillRect(-3.8,-.2,7.6,1.55);
 c.fillStyle='#131b28';c.fillRect(-3.8,-1,7.6,1.55);
 c.restore();
}
function label(c:Ctx,txt:string,x:number,y:number,h:number,ink:Ink,align:CanvasTextAlign='center'){
 c.font=font(h);c.textBaseline='alphabetic';c.textAlign=align;c.fillStyle=ink;c.fillText(txt,x,y+h*.364);
}
function housing(c:Ctx,scale:number){
 c.save();
 c.shadowColor='#070313d1';c.shadowBlur=12*scale;c.shadowOffsetY=8*scale;
 plate(c,0,3,390,512,29,'#080b18');c.restore();
 plate(c,1,1,388,508,28,wash(c,0,510,shell,94),'#070d19',2.2);
 plate(c,6,6,378,496,24,wash(c,0,488,['#4b6a99','#192245','#23589c','#112552','#0c1232']),'#141324',2);
 plate(c,13,13,364,482,19,wash(c,0,500,['#0c1630','#172946','#0a1331']),wash(c,0,491,gold,28),2.6);
 for(const d of [-1,1]){
  at(c,195,38,0,d,1);
  for(let j=0;j<3;j++){
   const far=139-24*j,near=34-j*3;
   c.beginPath();c.moveTo(near,-10+8*j);c.lineTo(far,-10+8*j);c.lineTo(far-11,-5+8*j);
   c.lineTo(near,-5+8*j);c.closePath();c.fillStyle=wash(c,-11,25,gold);c.fill();
  }
  c.restore();
  bolt(c,195+160*d,37,d*.62);
  bolt(c,195+160*d,482,-d*.93);
 }
 // A cut brass star is the badge on the wings of the letter plane.
 at(c,195,38);
 dot(c,0,0,21.5,wash(c,-22,44,gold));dot(c,0,0,19.5,'#0a1940');
 for(let i=0;i<10;i++){
  const a=i*Math.PI*.2-Math.PI*.5,z=a+Math.PI*.2;
  const r=i%2===0?18.8:8.7,q=27.5-r;
  c.beginPath();c.moveTo(0,0);c.lineTo(r*Math.cos(a),r*Math.sin(a));
  c.lineTo(q*Math.cos(z),q*Math.sin(z));c.closePath();
  c.fillStyle=i%2===0?'#ffa631':'#fff3b0';c.fill();
 }
 c.restore();
 // Portrait CRT with a raised outer lip, dark gasket, and recessed glass.
 plate(c,20,63,350,173,16,wash(c,63,172,['#121831','#7b87a4','#f2e6c7']));
 plate(c,23,65,344,167,14,'#000516',wash(c,64,168,['#233456','#0c101f','#29354d']),2);
 plate(c,20,241,350,224,14,wash(c,242,221,['#080c20','#4e5974','#a6bed8']));
 plate(c,23,243,344,218,12,wash(c,241,217,['#05071b','#151525','#0b162f']),'#081126',2);
 for(let i=0;i<16;i++){
  const x=78+15*i;
  plate(c,x,476,9,10,2,'#040815','#465d7b',1);
 }
}
function score(c:Ctx,age:number,current:number,previous:number,scale:number){
 const w=8,slot=52;
 c.save();cut(c,29,248,332,74,6);c.clip();
 const glass=wash(c,248,74,['#1e1018','#0f060c','#1b1218']);
 c.fillStyle=glass;c.fillRect(29,248,332,74);
 // The unlit grid is fixed behind the counter.
 for(let k=0;k<6;k++) {
  const p=Math.pow(10,5-k),x=195+slot*(k-2.5);
  const prev=Math.floor(previous/p)%10,next=Math.floor(current/p)%10;
  const delay=(5-k)*.017;
  const lift=smooth(delay,delay+.235,age);
  const flip=prev!==next&&lift<1;
  c.save();c.beginPath();c.rect(x-24,254,48,61);c.clip();
  c.fillStyle='#412127';
  for(let i=0;i<5;i++)for(let j=0;j<7;j++){
   c.fillRect(x+(i-2)*w-3.22,285+(j-3)*w-3.22,6.44,6.44);
  }
  c.beginPath();
  const lights=(value:number,base:number)=>{
   for(let i=0;i<5;i++)for(let j=0;j<7;j++)if(numbers[value][j]&(16>>i)){
    const X=x+(i-2)*w,Y=base+(j-3)*w;
    c.roundRect(X-3.43,Y-3.43,6.86,6.86,1.29);
   }
  };
  if(flip)lights(prev,285-60*lift);
  lights(next,285+(flip?60*(1-lift):0));
  c.shadowBlur=7*scale;c.shadowColor='#ff5921';
  c.fillStyle=flip?'#fff5ba':current<p?'#aa4e22':'#ffbb52';c.fill();
  c.shadowBlur=0;c.fillStyle='rgba(255,240,155,'+(.49*Math.exp(-age*3.4))+')';c.fill();
  c.restore();
 }
 const reflection=c.createLinearGradient(0,245,43,390);
 reflection.addColorStop(0,'#ffeabc2b');reflection.addColorStop(.367,'#ffd7bc09');reflection.addColorStop(.39,'#faead600');
 c.fillStyle=reflection;c.fillRect(29,248,332,74);
 c.restore();
}
function telemetry(c:Ctx,f:FrameState,scale:number){
 const b=f.beat,info=mission(b);
 const {score:total,chain,bonus,task,done,total:steps,last}=info;
 const age=Math.max(0,b-last),power=Math.exp(-age*4.55),ratio=clamp(done/Math.max(1,steps));
 const before=mission(last-.001);
 // The exterior module lights up from the same impulse as the ball.
 c.save();cut(c,28,72,334,155,11);c.clip();c.translate(28,72);
 cadetShip(c,f,power,ratio);
 const screen=wash(c,0,155,['#8cdeff14','#9ce4ff04','#040c2882']);
 c.fillStyle=screen;c.fillRect(0,0,334,155);
 c.fillStyle='#06102a19';for(let j=3;j<155;j+=4)c.fillRect(0,j,334,.96);
 c.restore();
 score(c,age,total,before.score,scale);
 const accent=ratio>=1?'#f9d16d':'#68ebff';
 plate(c,30,326,329,49,6,'#0b172a','#2a4763',1.3);
 c.save();c.font=font(33,'mono');c.textAlign='left';c.textBaseline='alphabetic';
 c.shadowColor='#ff4f21';c.shadowBlur=scale*(1.4+8*power);
 c.fillStyle=power>.43?'#fff6b2':'#ffb648';c.fillText('+'+bonus,47,362,142);
 c.restore();
 c.fillStyle='#4c617d';c.fillRect(194,333,1.4,35);
 label(c,'连击',238,349,26,'#7ddded');
 c.save();c.font=font(34,'mono');c.textAlign='left';c.fillStyle='#ecfdff';
 c.fillText('×'+chain,274,361,76);c.restore();
 // A punchy gold mission plaque. Meter geometry always reflects actual hits.
 plate(c,31,386,67,40,7,wash(c,386,40,['#ffed9e','#fabe48']));
 label(c,'任务',64,405,25,'#152744');
 label(c,task,180,405,32,'#fff2d7');
 c.save();c.font=font(30,'mono');c.textAlign='right';c.fillStyle=accent;
 c.fillText(done+'/'+steps,351,416,74);c.restore();
 const spacing=5,width=(324-spacing*(steps-1))/steps;
 c.save();c.shadowColor=accent;c.shadowBlur=power*scale*5;
 for(let j=0;j<steps;j++){
  const x=33+j*(width+spacing);
  const active=j<done,ready=j===done;
  plate(c,x,437,width,13,3,active?accent:ready?'#234359':'#14263e','#3b5473',1.15);
  if(active){c.fillStyle='#f4fffd99';c.fillRect(x+3,439,width-6,2)}
  if(ready){
   c.save();cut(c,x,437,width,13,3);c.clip();
   const phase=(b%1)*17;
   c.fillStyle='#427593';
   for(let i=-2;i<width/17+1;i++){
    const a=x+i*17+phase;
    c.beginPath();c.moveTo(a,438);c.lineTo(a+7,438);c.lineTo(a,449);c.lineTo(a-7,449);c.fill();
   }c.restore();
  }
 }
 c.restore();
}

export function flightDeck(c:Ctx,f:FrameState){
 const b=f.beat;
 if(b<283.91||b>=303.79)return;
 const scale=c.canvas.width/1920;
 const stow=smooth(303.35,303.79,b);
 at(c,1472+472*stow,58);
 housing(c,scale);telemetry(c,f,scale);
 c.restore();
}
