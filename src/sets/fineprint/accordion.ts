import * as T from 'three';
import type {FrameState} from '../../types';
import {beatAt,lyrics,lerp,ramp,smooth,hash,arc} from '../../time';
import {TypeCase} from '../keys/type';
import {group,box,mesh,dome,Studio,TAU,PI,paint,texture,print,weld} from '../vinyl/studio';
import {plain,bone,blue,red,yellow,line,spark,dot} from '../../art/draw';

const {sin,cos}=Math;
const W=2.25,H=2.05;

// Six letterpress cards hang from a folded strip. The second reply is
// tucked behind the first, then drops from the seam on each new syllable.
export function makeAccordion(s:Studio){
 const base=group(s.world);
 const sky=texture(512,c=>{
   const tint=c.createLinearGradient(0,0,0,1000);
   tint.addColorStop(.14,'#1223a3');tint.addColorStop(.55,'#315bef');tint.addColorStop(.87,'#5dceee');
   c.fillStyle=tint;c.fillRect(0,0,1000,1000);
   for(let j=0;j<440;j++)spark(c,hash(j*3)*1000,hash(j*3+1)*1000,1+4*hash(j*3+2),'#ffffff72');
   // The tractor perforations only appear as the concertina folds away.
   c.fillStyle=bone;c.fillRect(0,0,23,1000);
   for(let j=0;j<36;j++)dot(c,11,14+j*28,6,'#122374');
 });
 const background=mesh(base,new T.PlaneGeometry(41,25),new T.MeshBasicMaterial({map:sky}),0,0,-9);
 background.castShadow=background.receiveShadow=false;
 const ribbon=group(base),type=new TypeCase();
 const cream=paint('#fff4d5',.65),coral=paint('#ff3823',.54);
 const poppy=paint('#ff391b',.25,.16), navy=paint('#15288f',.35,.055);
 const pages=Array.from('原则上理论上',(ch,i)=>{
  const second=i>=3,fg=second?bone:blue,bg=second?'#f53d24':bone;
  const paper=print(texture(384,c=>{
   c.fillStyle=bg;c.fillRect(0,0,1000,1000);
   c.strokeStyle=fg;c.lineWidth=5;c.strokeRect(41,46,918,906);
   c.setLineDash([8,9]);
   line(c,48,175,952,175,fg,4);line(c,48,863,952,863,fg,4);
   spark(c,116,110,42,second?yellow:red,0,11,.68);
   plain(c,'0'+(i+1),848,113,78,fg,'mono');
   for(let j=0;j<26;j++)c.fillRect(205+j*18,89,6+hash(j+i)*7,46);
   for(let j=0;j<15;j++)dot(c,113+j*55,908,12,j===(i+1)*2?second?yellow:red:fg);
  }));
  paper.emissiveMap=paper.map;paper.emissive.setScalar(.19);
  const hinge=group(ribbon),page=group(hinge,0,second?-H/2:H/2);
  box(page,second?coral:cream,[0,0,0],[W-.009,H-.011,.048],.016,1);
  mesh(page,new T.PlaneGeometry(W-.045,H-.052),paper,0,0,.025);
  const glyph=new T.Mesh(type.glyph(ch),[second?s.bright:navy,second?s.brass:s.ultramarine]);
  glyph.castShadow=glyph.receiveShadow=true;
  glyph.position.set(-.025,-.028,.021);glyph.scale.set(1.31,1.31,.44);
  page.add(glyph);
  return {hinge,glyph};
 });
 const pleats=Array.from({length:2},(_,i)=>{
  const root=group(ribbon);
  const sheets=Array.from({length:9},(_,j)=>{
   const piece=group(root);
   box(piece,[s.canary,poppy,cream,s.ultramarine][(j+i)%4],[0,0,0],[.89,H-.01,.041],.018,1);
   for(let k=-1;k<=1;k++)box(piece,(j+i)%4===2?navy:cream,[0,k*.55,.021],[.42,.053,.013],.004,1);
   for(let k=-1;k<=1;k+=2)box(piece,cream,[0,k*.872,.021],[.82,.049,.013],.005,1);
   weld(piece);
   return piece;
  });
  return {root,sheets,d:i?1:-1};
 });
 const radius=.337,ball=dome(base,s.dotPaint,[0,0,0],radius,48);
 const chips=Array.from({length:49},(_,i)=>{
  const m=box(base,[s.canary,s.ivory,s.lacquer,s.gold][i%4],[0,0,0],[.132,.34,.026],.012,1);
  m.castShadow=m.receiveShadow=false;
  return m;
 });
 const times=lyrics[53].words.map(([t])=>beatAt(t)-416);
 function draw(f:FrameState,withdraw=0){
  const t=f.beat-416;
  const lower=smooth(1.21,2.79,t),stretch=smooth(-.11,1.6,t),sink=smooth(3.56,4.17,t);
  const nodes:[number,number][]=[[0,0]];
  for(let i=0;i<3;i++){
   const open=smooth(times[i]-.49,times[i]+.18,t);
   const theta=(i===1?-1:1)*lerp(1.528,.174,open*(1-withdraw));
   const [x,z]=nodes[i];
   const dx=W*cos(theta),dz=-W*sin(theta);
   nodes.push([x+dx,z+dz]);
   for(let j=i;j<6;j+=3){
    const {hinge,glyph}=pages[j],age=t-times[j];
    const fold=smooth(-.39,.22,age);
    hinge.position.set(x+dx/2,0,z+dz/2);
    hinge.rotation.set(j>2?(1-fold)*(PI-.054)+fold*.066:0,theta,0,'YXZ');
    if(j>2){
     // Give the paper clearance as it comes out of the stacked position.
     hinge.position.z-=.118*(1-fold);
    }
    glyph.scale.z=.367+.51*arc(ramp(-.034,.434,age));
   }
  }
  ribbon.position.set(-nodes[3][0]/2+8.6*withdraw,lerp(-.82,.46,lower)-.35*sink,.08);
  ribbon.rotation.x=lerp(-.126,.082,lower)+.213*sink;
  for(const {root,sheets,d} of pleats){
   const [x,z]=nodes[d===1?3:0];
   root.position.set(x,H/2,z);
   let xx=0,zz=0;
   sheets.forEach((m,j)=>{
    const angle=(j%2?1:-1)*d*lerp(1.12-.34*stretch+.15*sin(t*2.37-j*.61),1.45,withdraw);
    const dx=.89*d*cos(angle),dz=-.89*d*sin(angle);
    m.position.set(xx+dx/2,0,zz+dz/2);
    m.rotation.y=angle;
    xx+=dx;zz+=dz;
   });
  }
  const walk=ramp(.03,1.42,t),returnToStart=smooth(1.42,2.05,t);
  const seam=ramp(2.05,3.53,t);
  const x=lerp(-2.26,2.32,walk)+1.47*returnToStart-7.71*seam;
  const step=.64,phase=t%step;
  const y=lerp(1.54,.36,returnToStart)+.142*arc(phase/step)-sink*.76;
  // Load the ball at each landing, then release it into the next hop.
  // At the ends of the seam the load comes from the side instead.
  const pulse=(d:number,rise:number,fall:number)=>smooth(-rise,0,d)*(1-smooth(0,fall,d));
  const contact=phase>step/2?phase-step:phase;
  const active=smooth(.02,.22,t)*(1-smooth(3.84,3.98,t));
  const press=pulse(contact,.105,.135)*active;
  const spring=pulse(contact-.165,.115,.15)*active;
  const turn=pulse(t-2.05,.133,.16)+.68*pulse(t-3.53,.126,.146);
  const sx=1-.135*turn+.074*pulse(t-2.26,.129,.21);
  const sy=1-.116*press+.071*spring*(1-turn);
  ball.scale.set(sx/Math.sqrt(sy),sy/Math.sqrt(sx),1/Math.sqrt(sx*sy));
  ball.position.set(x,y+radius*(sy-1),.57+.37*sin(PI*returnToStart));
  for(let i=0;i<chips.length;i++){
   const chip=chips[i],d=i%2?1:-1,k=hash(16+i);
   const phase=t+hash(i*2+3)*TAU;
   chip.position.set(d*(3.28+hash(i*7)*4.9-.34*cos(phase)),4.37-k*8.77-.64*t+.47*sin(phase),hash(i+171)*6.18-5.04);
   chip.scale.setScalar(1-withdraw);
   chip.rotation.set(phase*1.7,phase*.86,phase*1.36);
  }
  const retreat=smooth(.39,3.32,t);
  background.position.x=36*withdraw;
  s.aim([lerp(-1.23,.64,retreat),lerp(.84,.13,retreat),lerp(6.42,9.17,retreat)],
   [0,-.12,0],42,lerp(-.034,.031,retreat),1.04,0);
 }
 return {base,draw,ball};
}
