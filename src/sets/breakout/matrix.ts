import * as T from 'three'
import {Studio,mesh,group,ring,cylinder,box,flat,ink,red,blue,milk,mint,pink,yellow,turn,text,tube,texture,paint,print,weld,annulus,dome,TAU,PI,XYZ} from '../vinyl/studio'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {hash,lerp,frac,arc,ramp,smooth} from '../../time'
import {laneX,rowZ,timesByRow,wallHits,atBeat,catches,route,r,previous} from './score'
const {sin,cos,exp,abs}=Math;
const rows=[
 ['我','就在','这','当然','可以','好','问题','稳稳','接住'],
 ['你','不用','硬撑','不','用','向我','解释','…','↵'],
 ['真','的','懂了','我','懂了','已读','回复','确定','！'],
 ['你','愿意','交给','我','我会','认真','回应','你的','消息'],
 ['我','很','感激','收到','你','OK','谢谢','了','。'],
];
const colors=[yellow,'#09debf',pink,'#3251ff','#ff7645',milk];
function tilePrint(label:string,color:string){
 return texture(384,c=>{
  c.fillStyle=color; c.fillRect(0,0,1000,1000);
  const fg=color===colors[3]?milk:ink;
  c.save();c.scale(1,1.84);text(c,label,Math.min(356,678/label.length),fg,500,251);
  c.fillStyle=fg;
  for(let d of [1,-1]){
   for(let k=0;k<3;k++)c.fillRect(485+d*425,108+k*127,32,83)
  }
  c.restore()
 },208)
}
export function blocks(s:Studio) {
 const all=group(s.world);

 const mats=colors.map((c,i)=>paint(c,.238,.061));
 const item=new RoundedBoxGeometry(1.404,.811,.88,2,.103);
 const bezel=new RoundedBoxGeometry(1.442,.149,.897,2,.069);
 const face=new T.PlaneGeometry(1.229,.671).rotateX(-PI/2);
 const lower=new T.PlaneGeometry(1.047,.378);

 const jobs=rows.map((row,i)=>row.map((w,j)=>{
  const x=laneX(j),z=rowZ(i),g=group(all,x,.505,z);
  const color=i===2&&j===0?0:(i*5+j*5+(i%2?1:3))%6;
  const top=print(tilePrint(w,colors[color]),'#ffffff',.31);
  const turn=timesByRow[i as keyof typeof timesByRow][j];
  const hit=wallHits[turn],delay=.067*Math.abs(hit.column-j);
  const t=hit.b+delay;
  mesh(g,bezel,s.chrome,0,-.315,0);
  mesh(g,item,mats[color],0,.017,0);
  mesh(g,face,top,0,.425,0).castShadow=false;
  mesh(g,lower,top,0,.016,.443).castShadow=false;
  const stripe=mesh(g,new T.BoxGeometry(.475,.045,.024),s.bright,0,-.243,.442);stripe.castShadow=false;
  return {o:g,x,z,t,i,j,hit,color}
 })).flat();
 return (b:number)=>{
  jobs.forEach(({o,x,z,t,i,j,hit})=>{
   const a=b-t;
   const vanish=smooth(.34,1.04,a),pop=smooth(-.048,.146,a),d=ramp(0,1.04,a);
   o.visible=vanish<.999;
   if(!o.visible)return;

   const drop=1-smooth(68.15+i*.065,69.17+i*.068,b);
   const ripple=sin(PI*d)*2.45;
   const rebound=b<t?.074*(1+cos(b*PI-j*.42-i*.37)):0;
   const flip=(j+i)%2?1:-1;
   o.position.set(x+flip*d*d*1.86,.516+rebound+drop*(4+hash(j+i*5)*3)+ripple*(.6+hash(j+i*9)),-d*(.6+hash(j)*1.71)+z);
   o.rotation.set(pop+2.51*d,flip*d*3.082,flip*(d*.955-.02*rebound)+drop*2.1);
   const ss=Math.max(.001,1-vanish);
   o.scale.set(ss*(1-.126*pop),ss*(1+pop*.063),ss)
  })
 }
}
export function sparks(s:Studio){
 const tones=[s.canary,s.chrome,s.lacquer,paint(pink),paint(mint),s.ivory,s.ultramarine,paint("#a2fbff",.06,.56)];
 const frame=group(s.world);
 const effects=Array.from({length:3},(_,i)=>{
   const g=group(frame);
   const spark=Array.from({length:46},(_,j)=>{
    const geom=j%5===0?new T.OctahedronGeometry(.161):j%7===0?new T.TetrahedronGeometry(.166):new T.BoxGeometry(.043+hash(j+44)*.131,.032,.094+hash(j+132)*.245);
    const o=mesh(g,geom,tones[j%5===0?7:j%tones.length]);o.castShadow=false;return o;
   });
   const rings=[ring(g,s.bright,[0,0,0],1,.019,64,5),ring(g,s.canary,[0,0,0],1,.031,64,5)];
   return (b:number)=>{
    const q=route.filter(v=>v.b<=b&&v.row!==-2).at(-1-i);
    g.visible=!!q&&b-q.b<1.97;
    if(!q||!g.visible)return;
    const bat=q.row===-1;
    const life=bat?.796:1.97,d=ramp(0,life,b-q.b);
    if(d>.999){g.visible=false;return}
    g.position.set(...q.p);
    const burst=1-(1-d)**2;
    spark.forEach((o,j)=>{
      const a=TAU*hash(j+12+q.b),dist=(.54+hash(j+.22)*4.1)*(bat?.47:1);
      o.visible=!bat||j<23;
      o.position.set(cos(a)*dist*burst,Math.max(-.44,(bat?.671:1)*(1+hash(68+j)*2.542)*sin(PI*d*1.22)),sin(a)*dist*burst);
      o.rotation.set(a*5+16*d,a+7.75*d,a*2.11+10.3*d);
      o.scale.setScalar((.66+.75*hash(j+23))*(1-smooth(.28,.91,d))*(bat?.56:1));
    });
    rings.forEach((ring,i)=>{
      const p=ramp(0,.44,b-q.b-i*.095);ring.visible=p>.005&&p<.994;
      ring.scale.setScalar((.31+1.29*Math.sin(p*PI/2))*(bat?.82:1));
      ring.position.y=.052-p*.52;
    })
   }
 });
 const ball=dome(s.world,s.dotPaint,[0,1,0],r,64);
 const tailLength=27,sides=9;
 const tailGeometry=new T.BufferGeometry();
 const points=new T.BufferAttribute(new Float32Array((tailLength+1)*sides*3),3);
 const shade=new T.BufferAttribute(new Float32Array(points.count*4),4);
 const indices:number[]=[];
 const color=new T.Color();
 for(let i=0;i<=tailLength;i++){
  const u=i/tailLength;
  color.set('#ff3825').lerp(new T.Color('#ffe923'),smooth(.15,.55,u));
  color.lerp(new T.Color('#fff9e7'),smooth(.49,.9,u));
  for(let j=0;j<sides;j++){
   const start=i*sides+j,end=i*sides+(j+1)%sides;
   if(i<tailLength)indices.push(start,end,start+sides,start+sides,end,end+sides);
   shade.setXYZW(start,color.r,color.g,color.b,(1-u)**.83);
  }
 }
 tailGeometry.setAttribute('position',points);tailGeometry.setAttribute('color',shade);tailGeometry.setIndex(indices);
 const trail=mesh(s.world,tailGeometry,new T.MeshBasicMaterial({transparent:true,depthWrite:false,vertexColors:true,side:T.DoubleSide,forceSinglePass:true}));
 trail.frustumCulled=false;trail.castShadow=trail.receiveShadow=false;
 const tailUpdate=(b:number)=>{
  trail.visible=b>68.56&&b<97.61;
  if(!trail.visible)return;
  for(let i=0;i<=tailLength;i++){
   const u=i/tailLength,tm=b-u*.316;
   const q=atBeat(tm),a=atBeat(tm+.026),c=atBeat(tm-.026);
   const angle=Math.atan2(a[0]-c[0],a[2]-c[2]),width=.136*(1-u)*(1-smooth(96.4,97.61,b));
   for(let j=0;j<sides;j++){
    const v=j*TAU/sides;
    points.setXYZ(i*sides+j,q[0]+cos(angle)*width*cos(v),q[1]+width*sin(v),q[2]-sin(angle)*width*cos(v));
   }
  }
  points.needsUpdate=true;
 };
 const light=new T.PointLight('#ff2910',.677,2.42);s.world.add(light);
 const ringG=group(s.world,0,1.43,-18.2);
 for(let j=0;j<11;j++){
   const tube=ring(ringG,j%3===0?s.chrome:j%3===1?s.canary:s.lacquer,[0,0,j*.837],2.176+j*.47,.083,100);
   tube.rotation.x=PI*.5;
 }
 const screen=mesh(ringG,new T.CircleGeometry(15,160),flat('#ffdb36'),0,0,-.065);
 screen.castShadow=false;
 return (b:number)=>{
  for(const f of effects)f(b);
  const loc=atBeat(b),prev=previous(b),hit=prev.b<69?0:exp(-Math.max(0,b-prev.b)*16);
  ball.position.set(...loc);light.position.copy(ball.position);light.position.y+=.18;
  ball.scale.set(1+.082*hit,1+.092*hit,1-.144*hit);
  tailUpdate(b);
  ringG.visible=b>96.12;
  ringG.scale.setScalar(.1+.9*smooth(96.12,98,b));ringG.scale.x*=1+.44*smooth(99.47,99.97,b);ringG.scale.y=ringG.scale.x;
  ringG.rotation.z=b*.53;
  screen.visible=b>96.12;screen.scale.setScalar(.149+.9*smooth(98.61,99.82,b));
  return loc
 }
}
