import * as T from 'three';
import {condition} from './imprint';
import {returnDrive} from './drive';
import {clauses} from '../defense/copy';
import type {FrameState} from '../../types';
import {beatAt,lyrics,lerp,ramp,smooth,hash,clamp,mod} from '../../time';
import {group,box,weld,flat,mesh,dome,cylinder,Studio,TAU,PI,XYZ,paint,texture,print} from '../vinyl/studio';
import {spark,arrow,red,bone,ink,blue,yellow,plain,line,dot} from '../../art/draw';

const {sin,cos,exp,abs}=Math;
const words=['通常来说','大体而言','在合理范围上'];
const tone=[bone,yellow,'#75efed','#ff9cba'];
const tapePitch=2.34,tabWidth=4.93, tabHeight=2;
const typeSize=(k:number)=>Math.min(174,713/words[k].length);

// Metallic guide rails, pinned continuous forms and an incoming perforator.
function stock(k:number,q:number){
 const bg=tone[(q+k)%tone.length],word=words[k],fg=(k+q)%2===0?blue:ink;
 const tex=texture(768,c=>{
   c.fillStyle=bg;c.fillRect(0,0,1000,1000);
   c.scale(1,tabWidth/tabHeight);
   const h=1000*tabHeight/tabWidth;
   c.strokeStyle=fg;c.lineWidth=6;c.strokeRect(46,22,908,h-44);
   c.setLineDash([7,5]);line(c,110,26,110,h-26,fg,4);line(c,881,26,881,h-26,fg,4);
   for(const x of [22,978])for(let i=0;i<7;i++)dot(c,x,28+i*(h-56)/6,11,ink);
   for(let j=0;j<5;j++)arrow(c,81,h-54-j*73,-PI/2,32,11,fg);
   c.fillStyle=fg;for(let j=0;j<30;j++)c.fillRect(894,37+j*11,49,2+hash(k*30+j)*7);
   for(let i=0;i<5;i++)dot(c,154+i*26,64,9,i===k?red:fg);
   plain(c,'0'+(k+1),770,68,44,fg,'mono');
   spark(c,838,64,29,red,0,9,.64);
   line(c,278,64,716,64,fg,4);
   plain(c,word,493,211,typeSize(k),fg);
   for(let i=0;i<18;i++)line(c,134+40*i,348,164+40*i,348,fg,5);
 },312);
 const mat=print(tex);mat.emissiveMap=tex;mat.emissive.setScalar(.11);return mat;
}

export function makeLine(s:Studio){
 const base=group(s.world),frame=group(base),wing=group(base);
 const ultraviolet=paint('#101965',.29,.44),emission=flat('#6efef5');
 const bed=group(frame);
 const turnDrive=returnDrive(base);
 box(bed,ultraviolet,[0,-.92,0],[6.65,1.28,41],.16,1);
 box(bed,s.ebony,[0,-.36,0],[5.61,.65,41],.12,1);
 for(const d of [-1,1]){
  const set=(x:number,y:number,w:number,h:number,m:T.Material)=>box(bed,m,[d*x,y,0],[w,h,41],.045,1);
  set(2.81,.05,.48,.57,s.ultramarine);set(2.61,.17,.096,.16,s.chrome);
  set(3.09,-.04,.128,.53,s.chrome);set(3.21,.03,.18,.27,s.canary);
  set(2.83,.342,.178,.02,s.ebony);
  for(let j=-22;j<=22;j++){
   box(bed,j%5===0?s.canary:emission,[d*2.83,.359,.87*j],[.095,.036,.57],.01,1);
   const bearing=cylinder(bed,s.gold,[d*2.558,.236,.87*j],.091,.16,10);
   bearing.rotation.x=PI/2;
  }
 }
 // Chrome pipes span the transverse gaps between the slugs.
 for(let i=-19;i<=19;i++)cylinder(bed,s.steel,[0,-.299,i],.286,5.22,12).rotation.z=PI/2;
 weld(bed);
 const stocks=words.map((_,k)=>[0,1,2,3].map(m=>stock(k,m)));
 // The centre belt delivers 01–05. The two outer runs add 06–09 and 10–13.
 const proofs=clauses.map((_,i)=>{
   const tex=texture(1024,c=>{
     c.scale(1,2.5);condition(c,i,i%2?'#88ecfa':bone);
   },416);
   const mat=print(tex);mat.emissiveMap=tex;mat.emissive.setScalar(.11);return mat;
 });
 const plane=new T.PlaneGeometry(tabWidth,tabHeight).rotateX(-PI/2);
 const reverse=[4,3,0,1,2];
 const taps=[1,2,0,3,2,3,2,3,1,3,0,3,1,3,2,3,0,3];
 const tabs=Array.from({length:taps.length},(_,j)=>{
  const o=mesh(frame,plane,stocks[j%3][j%4]);o.castShadow=false;return o;
 });
 const swivels=group(frame);
 const axle=(g:T.Group,m:T.Material,x:number,y:number,z:number,r:number,len:number,n=48)=>{
   const o=cylinder(g,m,[x,y,z],r,len,n);o.rotation.z=PI/2;return o;
 };
 const roller=group(swivels,0,1.19,-4.95);
 axle(roller,s.canary,0,0,0,1.113,5.18);
 for(let j=0;j<24;j++){
   const a=TAU*j/24;
   box(roller,j%3?s.brass:s.ebony,[0,1.117*cos(a),1.117*sin(a)],[4.98,.019,j%3?.021:.069],0).rotation.x=a;
 }
 for(const d of [-1,1]){
   axle(roller,s.chrome,d*2.71,0,0,.53,1.32);
   axle(roller,s.lacquer,d*2.57,0,0,1.161,.21);
   axle(roller,s.chrome,d*2.41,0,0,1.149,.074);
   axle(roller,s.ebony,d*2.19,0,0,1.125,.198);
   axle(roller,s.gold,d*2.35,0,0,1.145,.08);
   axle(roller,s.ebony,d*3.08,0,0,.89,.34);
   axle(roller,s.gold,d*3.28,0,0,.76,.11);
   for(let j=0;j<10;j++){
    const a=TAU*j/10;
    axle(roller,s.ebony,d*3.36,.506*cos(a),.506*sin(a),.122,.11,10);
    box(roller,s.steel,[d*3.08,.929*cos(a),.929*sin(a)],[.265,.18,.23],.022,1).rotation.x=a;
   }
 }
 weld(roller);
 const fixtures=group(swivels);
 for(const d of [-1,1]){
  box(fixtures,s.lacquer,[d*2.817,.59,-4.95],[.366,2.54,1.91],.18,2);
  box(fixtures,s.gold,[d*2.817,.82,-4.016],[.204,1.44,.118],.056,1);
  box(fixtures,s.chrome,[d*2.817,1.94,-4.95],[.373,.39,1.72],.151,2);
  axle(fixtures,s.chrome,d*3.036,1.19,-4.95,1.194,.1);
 }
 weld(fixtures);
 const foils=group(base);
 const flash=Array.from({length:19},(_,i)=>{
  const obj=box(foils,[emission,s.canary,s.ivory,s.bright][i%4],[0,0,0],[.037,.037,.38],0);obj.castShadow=false;return obj;
 });
 const twins=[-1,1].map(d=>{
  const g=group(wing,6.84*d,-.52,-2.36);
  const sideFrame=bed.clone(),guards=fixtures.clone(),axle=roller.clone();
  g.add(sideFrame,guards,axle);
  const cards=tabs.map(o=>{const m=o.clone();g.add(m);return m});
  return {g,axle,cards,d};
 });
 const ball=dome(base,s.dotPaint,[0,0,0],.499,64);
 const ellipses=Array.from({length:9},(_,i)=>{
  const m=dome(base,i%2?s.canary:s.ivory,[0,0,0],.18,12);m.castShadow=false;return m;
 });
 const background=mesh(base,new T.SphereGeometry(47,18,12),new T.MeshBasicMaterial({side:T.BackSide,color:'#0921bb'}));
 background.castShadow=background.receiveShadow=false;
 // A narrow stripe of red ink follows the syllables on the printed stock.
 const inkBar=flat('#dd2036');
 const track=mesh(frame,new T.PlaneGeometry(1,.043).rotateX(-PI/2),inkBar);
 const head=mesh(frame,new T.PlaneGeometry(1,.109).rotateX(-PI/2),inkBar);
 for(const m of [track,head])m.castShadow=m.receiveShadow=false;
 const starts=[51,55].map(id=>[...lyrics[id].words,...lyrics[id+1].words].map(([t])=>beatAt(t)));
 const pitch=(i:number)=>i>=8?.48:.81;

 const peel=new T.Plane();
 function draw(f:FrameState,unwind=0){
  const b=f.beat,again=b>=424,t=b-(again?424:408),table=starts[+again];
  const xAt=(i:number)=>pitch(i)*(i>=8?i-10.5:(i%4)-1.5)*(again?-1:1);
  const i=Math.max(0,table.findLastIndex(s=>s<=b));
  const impact=b-table[i],hit=exp(-11*impact);
  const next=table[i+1]??(again?432:416);
  const u=ramp(table[i],next,b),hop=4*u*(1-u),out=i===13;
  // The last bounce of the first pass climbs to the top of the folded
  // strip, so the viewer can follow the ball through the change of lens.
  const glide=smooth(0,1,u),leave=out&&!again?glide:0;
  const x=lerp(xAt(i),out?0:xAt(i+1),glide)-2.61*leave;
  // Pull the proof slips through the gap between phrases. The slower feed
  // under each sung line keeps the marked type just in front of the ball.
  const advance=again
    ? .95+.29*t+1.08*smooth(2.14,2.96,t)+.45*smooth(4.82,5.44,t)
    : .5+.20*t+1.61*smooth(2.08,2.86,t)+1.34*smooth(4.20,5.05,t);
  // Outer rollers keep feeding all eight side proofs at their original rate.
  const outer=1.1*(.742*t+.42*smooth(2,2.49,t)+.45*smooth(4.22,4.86,t));

  const zoom=smooth(5.46,7.82,t);
  const lift=1.25*leave,drift=leave*(1.45-.27*hop);
  // On the first two big leaps, land on the far edge of the fresh ticket.
  const leap=(j:number)=>smooth(table[j-1],table[j],b)*(1-smooth(table[j],table[j+2],b));
  const back=again?0:3.38*leap(4)+2.36*leap(8);
  const z=.97+.7*sin(.86*t)+.22*hop-zoom*.39-drift-back;
  const height=i===7&&!again?1.13:1.71;
  const y=.515+hop*(out?1:i===3||i===7?height:.828)-.09*hit+lift;
  const center:XYZ=[x,y,z];
  ball.position.set(...center);
  ball.scale.set(1+.09*hit,1-.18*hit+.064*hop,1+.08*hit);
  foils.position.set(xAt(i),.05,z);
  flash.forEach((o,j)=>{
   const a=j*TAU/flash.length,u=clamp(impact/(.23+.14*hash(j))),r=.29+u*(.57+.35*hash(j+32));
   o.position.set(r*sin(a),.42*u,r*cos(a));o.rotation.y=a;
   o.scale.setScalar(1-u*u);o.visible=u<1;
  });
  ellipses.forEach((m,j)=>{
    const a=(j+1)/10;
    m.position.set(lerp(xAt(i),x,1-a),.48+(hop*.85+lift)*(1-a),z-.24*a+drift*a);
    m.scale.setScalar(hop*(1-a));m.visible=abs(xAt(i)-x)>.54;
  });
  const feed=advance*tapePitch;
  turnDrive(feed);
  // The drum travels down the moving belt on the last hop. Correct for the
  // near/far depth ratio to keep its projected speed even as it approaches.
  swivels.position.z=10.26*unwind/(.54+.46*unwind);
  roller.rotation.x=(unwind?swivels.position.z-feed:feed)/1.113;
  wing.visible=again;
  for(let j=0;j<tabs.length;j++){
   const tab=tabs[j],pos=mod(j+advance,taps.length)-10;
   tab.position.set(0,.018,pos*tapePitch);
   if(taps[j]===3){
     // Lay 05 and 04 in the second pass, then let 01 repeat in close-up.
     const proof=mod((9-j)/2,5);
     tab.material=proofs[again?reverse[proof]:proof];
   }else tab.material=stocks[taps[j]][j%4];
   for(const {cards,d} of twins){
    cards[j].position.set(0,.018,(mod(j+outer+d*.32,taps.length)-10)*tapePitch);
    cards[j].material=j%2?stocks[mod(1-j+d,3)][(j+1)%4]:proofs[(d<0?5:9)+mod((10-j)/2,4)];
   }
  }
  // Follow one ticket per line even when another copy enters the shot.
  const key=i<4?0:i<8?1:2,start=key*4;
  const ticket=tabs[10-2*key];
  const unit=tabWidth/1000,em=unit*typeSize(key);
  const left=-7*unit-em*words[key].length/2;
  const written=i-start+(i>start?smooth(0,.17,impact):1);
  const textZ=ticket.position.z+211*unit-.5*tabHeight+.55*em+.039;
  track.visible=head.visible=f.captions!==false;
  track.position.set(left+.5*em*written,.026,textZ);
  track.scale.x=written*em;
  head.position.set(left+(written-.5)*em,.027,textZ);
  head.scale.x=.85*em;
  for(const {axle,d,g} of twins){
   axle.rotation.x=outer*tapePitch/1.113;
   g.rotation.z=d*.05;
   g.position.y=-.66;
  }
  // Each pass has one boom move. Keep the roll, focus and lens independent
  // of the impacts so the paper and the punctuation carry the rhythm.
  const q=again?smooth(1.12,8.15,t):smooth(-.22,8.12,t);
  const radius=again?lerp(13.75,4.21,q):lerp(5.99,7.41,q);
  const tilt=again?lerp(1.26,.26,q):lerp(.37,1.14,q);
  const pan=again?lerp(.085,-.205,q):lerp(-.325,-.029,q);
  const roll=again?lerp(.026,-.058,q):lerp(-.047,.018,q);
  const target:XYZ=again?[0,lerp(.49,.43,q),lerp(.77,.9,q)]
                         :[lerp(-.28,.04,q),lerp(.98,.44,q),lerp(1.31,.85,q)];
  const eye:XYZ=[
   target[0]+radius*cos(tilt)*sin(pan),
   target[1]+radius*sin(tilt),
   target[2]+radius*cos(tilt)*cos(pan)
  ];
  s.aim(eye,target,again?46:42,roll,.89,0);
  if(unwind){
   // The folded reverse opens along the far tangent of the drum. Cut the
   // backing and its gear train along that same sightline, even on a roll.
   const y=roller.position.y,z=roller.position.z+swivels.position.z;
   const pitch=Math.atan2(eye[2]-z,eye[1]-y)+Math.asin(1.13/Math.hypot(eye[1]-y,eye[2]-z));
   peel.normal.set(0,-sin(pitch),cos(pitch));
   peel.constant=sin(pitch)*eye[1]-cos(pitch)*eye[2];
  }
 }
 return {base,draw,ball,peel};
}
