import * as T from 'three';
import {arc,clamp,cue,hash,lerp,ramp,smooth,TAU} from '../../time';
import type {FrameState} from '../../types';
import {flat,group} from '../vinyl/studio';
import {foldedLetter} from './airmail';
import {foil} from './foil';
import {prize} from './prizes';
import {soap} from './soap';

const wake=cue(28,9), hope=cue(31,5);
// Key positions are in the plane of the letter, before perspective.
// The first shell is struck by the visitor. Only the others carry cargo.
const tags=[
 ['AGI',0,108.24,wake,-3.72,2.03,1.04,-3.72,2.03,null],
 ['ASI',1,108.18,cue(30,5),-5.52,.81,.82,-5.03,2.99,'cup'],
 ['千亿美元',2,108.42,cue(30,2),.14,1.22,1.28,-2.94,2.72,'coin'],
 ['十倍目标',0,108.32,cue(30,6),5.15,.31,.98,5.03,2.33,'coin'],
 ['AI 赋能',1,108.54,cue(30,4),3.04,2.04,1.05,3.52,3.05,'chip'],
 ['即将上线',2,108.66,cue(30,3),2.83,-.53,.91,2.37,.68,'cup'],
 ['99.9%',0,109.85,cue(29,8)+.05,.21,-1.22,1.87,-.18,1.48,'chip'],
] as const;

// Small glints and droplets fly along the film's tangent, then fall.
// Closed-form timing keeps these particles identical on arbitrary seeks.
function droplets(parent:T.Group){
 const n=20,orb=new T.SphereGeometry(1,8,6);
 const pool=new T.InstancedMesh(orb,flat('#ffffff'),tags.length*n);
 pool.frustumCulled=false;
 parent.add(pool);
 const temp=new T.Object3D();
 const colors=['#edfbff','#59edff','#ffe590','#ff91d2'].map(col=>new T.Color(col));
 for(let i=0;i<tags.length*n;i++)pool.setColorAt(i,colors[i%colors.length]);
 return (index:number,g:T.Group,r:number,age:number)=>{
  if(!index)pool.count=0;
  if(age>=0&&age<.55){
   for(let i=0;i<n;i++){
    const phase=hash(170+i),u=clamp((age-phase*.06)/(.3+.18*hash(i+70)));
    if(!u||u===1)continue;
    const a=TAU*(i+.44*phase)/n,v=(1-Math.pow(1-u,2))*(.53+.44*phase);
    const d=r*(.86+v),size=(1-u)*(.025+.026*phase);
    temp.position.set(g.position.x+d*Math.cos(a),g.position.y+d*Math.sin(a)-u*u*.61,g.position.z+.4*phase);
    temp.rotation.z=a;
    temp.scale.set(size*(1.18+3.85*(1-u)),size,size);
    temp.updateMatrix();pool.setMatrixAt(pool.count++,temp.matrix);
   }
  }
  if(index===tags.length-1){pool.visible=pool.count>0;pool.instanceMatrix.needsUpdate=true}
 };
}

export function market(parent:T.Group){
 const drops=droplets(parent);
 const promises=tags.map(([name,tint,start,end,x,y,r,ex,ey,kind],i)=>{
  const shell=soap(parent,i===0?1:i+9);
  const label=foil(shell.root,name,tint);
  const trap=i===6;
  const cargo=kind?Array.from({length:kind==='coin'?3:1},()=>prize(parent,kind)):[];
  return (time:number)=>{
   const age=time-end,inflation=smooth(start,start+(trap?.89:.77),time);
   const rise=smooth(109.41,i===2?110.7:i===1?111.07:112,time),jitter=Math.sin(time*2.7+i*.74);
   const u=trap?smooth(start,start+.85,time):rise;
   const size=r*inflation*(i===2?1-.26*rise:1)*(1+.016*jitter+.04*arc((time-start)/.86));
   const burst=ramp(0,.158,age);
   const g=shell.root;
   g.visible=time>start && burst<1;
   const air=trap?0:1;
   const tug=i===0?smooth(-.14,0,age):0;
   // Pull the film against the point of contact just before it breaks.
   const dx=lerp(x,ex,u)+air*(.1*jitter-.086*tug);
   const dy=lerp(y,ey,u)+.12*(i===4?1:0)-(1-inflation)*air*3.65+air*.08*Math.sin(time*2+i);
   g.position.set(dx,dy,trap?.008:i===0?.13:-.68-.15*(i%3));
   g.scale.set(size*(1-.057*tug),size*(1+.034*tug),size);
   shell.update(time,1,0,burst);
   const shrink=1-smooth(-.03,.064,age);
   label.scale.setScalar((trap?.682:.775)*shrink);
   label.position.set(0,trap?-.16-.17*smooth(110.37,110.82,time):.035*jitter,trap?.29:.035);
   label.rotation.set(.065*Math.sin(time+i),-.084*dx+.13*jitter,.09*Math.sin(2.54*time+2*i));
   label.visible=shrink>.001;
   drops(i,g,size,age);
   cargo.forEach((piece,j)=>{
    const f=age-.036-j*.029;
    piece.visible=f>0&&f<1.12;
    if(!piece.visible)return;
    const throwing=kind==='coin',drift=throwing?(-1.68+1.68*j):Math.sign(ex)*.48;
    const a=(throwing?2.72-.28*j:1.63);
    piece.position.set(ex+f*drift,ey+f*(a-11.75*f),-.91+f*.64-.093*j);
    piece.scale.setScalar((throwing?.45:.75)*smooth(0,.085,f)*(1-smooth(.75,1.04,f)));
    piece.rotation.set(.25+f*(throwing?8.1:2.6),-.27+f*(throwing?7.8:2.3),-.38+f*(i%2?2.1:-2.9)+.47*j);
   });
  };
 });
 const light=new T.PointLight('#ffd671',0,3.3);
 parent.add(light);
 const little=soap(parent,18);
 const glider=foldedLetter(little.root);
 glider.scale.setScalar(.51);
 glider.traverse(o=>{o.castShadow=false;o.receiveShadow=false});
 // Pinpricks of colour drift up between the large bubbles. They disappear
 // before the paper plane enters, so its shell is the only one left.
 const specks=Array.from({length:15},(_,j)=>{
  const bubble=soap(parent,j+20),r=.104+.21*hash(j+8);
  const begin=108.22+hash(67+j)*1.56,stop=111.5+hash(79+j)*.98;
  return (time:number)=>{
   const x=(j%2?1:-1)*(1.7+hash(j+37)*6.48);
   const p=ramp(begin,stop,time);
   bubble.root.visible=time>=begin&&time<stop+.12;
   if(!bubble.root.visible)return;
   bubble.root.position.set(x+.32*Math.sin(time*2+j),-3.46+1.72*hash(j+7)+p*(3.55+4.77*hash(j+30)),-2.14-1.52*hash(j+18));
   bubble.root.scale.setScalar(r*smooth(0,.21,p));
   bubble.update(time,.69,0,smooth(stop,stop+.12,time));
  };
 });
 return (f:FrameState,head:T.Vector3)=>{
  const time=f.t;
  for(const move of promises)move(time);
  for(const float of specks)float(time);
  const arrive=smooth(112.49,113.12,time),catching=smooth(113.2,113.97,time);
  const warm=smooth(hope-.17,hope+.035,time),fly=smooth(hope+.06,115.08,time);
  const g=little.root;
  g.visible=arrive>0;
  light.intensity=0;
  if(!g.visible)return;
  const r=arrive*(.605+.011*Math.sin(6.3*time));
  const x=lerp(2.03-1.28*smooth(112.58,113.53,time),head.x,catching)+.66*fly;
  const y=lerp(1.86-.76*smooth(112.81,113.58,time),head.y+r-.016,catching)+.77*fly;
  g.position.set(x,y,lerp(-.4,head.z,catching));
  g.scale.set(r,r*(1-.059*arc((time-113.88)/.31)),r);
  little.update(time,1,warm,0);
  glider.rotation.set(1.04+.18*Math.sin(time*5),-.19+.14*Math.sin(time*3.5),-.82+.13*Math.cos(time*5.2),'ZXY');
  light.position.copy(g.position);light.position.x-=.65;light.position.z+=.22;
  light.intensity=warm*.63;
 };
}
