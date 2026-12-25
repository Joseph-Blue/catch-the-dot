import * as T from 'three';
import {Studio,XY,XYZ,Material,group,mesh,box,cylinder,dome,ring,tube,texture,
 flat,paint,weld,PI,TAU,sin,cos} from '../vinyl/studio';
import {Finishes,step,halo,impact} from './shared';
import {Aevents,scores} from './mission';

// The numerals share a single atlas. Each half-leaf has separate UVs so that
// even the back of the turning leaf shows the correct next half of a digit.
function dialType(){
 const map=texture(2048,c=>{
  for(let n=0;n<10;n++){
   c.save(); c.translate(n%5*200,Math.floor(n/5)*500);
   const ramp=c.createLinearGradient(0,0,0,500);
   for(const [at,tint] of [[0,'#263251'],[.48,'#121727'],[.5,'#090c1a'],[.51,'#151c32'],[1,'#19223c']] as const)
    ramp.addColorStop(at,tint);
   c.fillStyle=ramp;c.fillRect(0,0,200,500);
   c.fillStyle='#fff0cb';c.textBaseline='middle';c.textAlign='center';
   c.font='900 482px "Liberation Sans",sans-serif';c.fillText(String(n),100,268,161);
   c.fillStyle='#0b101c';c.fillRect(0,246,200,9);
   c.fillStyle='#627089';c.fillRect(0,256,200,3);c.restore();
  }
 },1024);
 return new T.MeshBasicMaterial({map});
}

function wheel(parent:T.Group,x:number,mat:Material){
 const pivot=group(parent,x,1.036,.322);
 const leaf=(g:T.Group,top:boolean,reverse=false)=>{
  const w=.649,h=.487;
  const geo=new T.PlaneGeometry(w,h);
  const uv=geo.getAttribute('uv');
  mesh(g,geo,mat,0,(top||reverse?1:-1)*.25,reverse?-.014:.014)
    .rotation.x=reverse?PI:0;
  let last=-1;
  return (digit:number)=>{
   if(last===digit)return;
   last=digit;
   const u=(digit%5)/5,v=1-Math.floor(digit/5)*.5-(top?0:.25);
   uv.setXY(0,u+.001,v-.003);uv.setXY(1,u+.199,v-.003);
   uv.setXY(2,u+.001,v-.248);uv.setXY(3,u+.199,v-.248);
   uv.needsUpdate=true;
  };
 };
 const front=group(pivot,0,0,.029);
 const upper=leaf(pivot,true),lower=leaf(pivot,false);
 const falling=leaf(front,true),rising=leaf(front,false,true);
 return (old:number,next:number,u:number)=>{
  upper(next);lower(u>=1?next:old);
  front.visible=old!==next&&u<1;
  if(front.visible){
   falling(old);rising(next);
   front.rotation.x=u*PI;
  }
 };
}

function plaque(g:T.Group,mat:Material,points:XY[],z:number,d=.045,b=.01){
 const shape=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
 shape.closePath();
 return mesh(g,new T.ExtrudeGeometry(shape,{
  depth:d,bevelThickness:b,bevelSize:b,bevelSegments:2
 }),mat,0,0,z);
}
function disk(g:T.Group,mat:Material,x:number,y:number,z:number,r:number,h:number,count=48){
 const o=cylinder(g,mat,[x,y,z],r,h,count);o.rotation.x=PI/2;return o
}
function bezel(g:T.Group,mat:Material,x:number,y:number,z:number,r:number,w:number){
 const o=ring(g,mat,[x,y,z],r,w,64,8);o.rotation.x=PI/2;return o
}

export function makeCrown(s:Studio,base:T.Group,m:Finishes,glow:T.Texture){
 // The foot remains behind the backstop. Cant it towards the top camera
 // like a station departures board, with its dial suspended over the exit.
 const root=group(base,0,.035,-7.74);root.rotation.x=-.455;
 const shell=group(root);
 const navy=paint('#151f44',.28,.42),ink=paint('#0d1124',.4,.32);
 const enamel=paint('#15566a',.31,.29),gilt=paint('#ffc55a',.21,.75);
 const bone=flat('#ffebbb'),light=flat('#ffe19c');
 const atlas=dialType(),wheels:ReturnType<typeof wheel>[]=[];
 const bulbs=Array.from({length:8},()=>flat('#ffdb81'));
 const towers:{lens:T.MeshBasicMaterial,lamp:ReturnType<typeof halo>}[]=[];
 const pinion=group(root),brow=group(pinion);
 const clock=group(brow,0,2.354,.214);
 const hands=group(pinion,0,2.354,.568);
 const tick=group(pinion,0,2.354,.604);
 const doorParts:T.Group[]=[];
 const sides=[-1,1];

 // Two matching swept brass wings and banks of three split-flap registers.
 for(const d of sides){
  const x=2.475*d;
  box(shell,navy,[x,.76,-.172],[2.89,1.95,.74],.105);
  box(shell,gilt,[x,1.033,.136],[2.564,1.319,.217],.105);
  box(shell,enamel,[x,1.033,.208],[2.47,1.244,.141],.071);
  box(shell,ink,[x,1.033,.262],[2.34,1.135,.081],.051);
  for(let j=0;j<3;j++)wheels.push(wheel(root,x+(j-1)*.75,atlas));
  for(let j=0;j<4;j++){
   const ax=x+(j-1.5)*.75;
   box(shell,s.ebony,[ax,1.033,.309],[.063,1.068,.086],.019);
   box(shell,s.brass,[ax,1.033,.36],[.117,.067,.05],.014);
   disk(shell,s.chrome,ax,1.033,.396,.024,.028,10)
  }
  for(const k of sides){
   box(shell,gilt,[x,1.038+k*.593,.343],[2.407,.034,.042],.013);
  }
  box(shell,s.gold,[x,.2,.183],[2.9,.066,.12],.025);
  box(shell,enamel,[x,.076,.112],[2.9,.155,.119],.025);
  for(let j=0;j<10;j++){
   const bx=x+(j-4.5)*.242;
   box(shell,ink,[bx,.078,.18],[.151,.076,.026],.016);
   box(shell,bulbs[(j+3)%8],[bx,.078,.198],[.11,.04,.01],.004);
  }
  // Keep the two mirrored shapes front-facing after welding.
  const reflected=(p:XY[])=>p.map(([a,b]):XY=>[a*d,b]);
  plaque(shell,navy,reflected([[.85,1.56],[.8,2.66],[1.5,2.67],[2.25,2.5],
   [2.57,2.345],[3.13,2.17],[4.17,2.01],[4.13,1.4]]),-.461,.58,.025);
  const lip:XYZ[]=[[.71,2.65,.146],[1.367,2.663,.146],[1.981,2.549,.146],
   [2.827,2.268,.146],[3.533,2.087,.146],[4.17,2.05,.146]].map(([xx,y,z])=>[xx*d,y,z]);
  tube(shell,gilt,lip,.062,48,8);
  tube(shell,bone,lip.map(([xx,y,z]):XYZ=>[xx,y-.086,z+.026]),.023,40,6);
  const rail:XYZ[]=[[1.136*d,1.798,.175],[1.923*d,1.795,.175],[3.984*d,1.795,.175]];
  tube(shell,gilt,rail,.046,22,8);
  for(let j=0;j<14;j++){
   const xx=(1.26+j*.192)*d;
   const h=2.458-.638*step(j,0,14);
   const yy=(1.8+h)*.5;
   disk(shell,s.brass,xx,yy,.149,.075,.048,12);
   dome(shell,bulbs[j%8],[xx,yy,.198],.053,10);
  }
  // Enamel signal pylons on the ends, Fresnel lanterns under polished caps.
  const tx=4.197*d;
  box(shell,navy,[tx,.761,-.088],[.745,2.073,.721],.13);
  box(shell,gilt,[tx,.384,.102],[.829,.154,.47],.055);
  for(const xx of [-.253,0,.253]){
   box(shell,gilt,[tx+xx,1.001,.257],[.066,1.104+(xx===0?.29:0),.093],.026);
  }
  cylinder(shell,s.brass,[tx,1.736,0],.447,.157,24);
  cylinder(shell,ink,[tx,1.861,0],.397,.109,24);
  const lens=flat(d<0?'#e99649':'#68eef0');
  cylinder(shell,lens,[tx,2.149,0],.287,.496,24);
  for(let j=0;j<3;j++)ring(shell,gilt,[tx,2.002+j*.149,0],.288,.014,32,6);
  for(const xx of [-.29,.29])box(shell,s.gold,[tx+xx,2.129,.12],[.037,.558,.065],.01);
  cylinder(shell,gilt,[tx,2.436,0],.375,.086,28);
  mesh(shell,new T.ConeGeometry(.389,.23,20),navy,tx,2.587,0);
  dome(shell,s.gold,[tx,2.735,0],.088,14);
  const lamp=halo(root,glow,tx,2.153,.289,d<0?'#ffb147':'#5cfbff',.988,.17);
  towers.push({lens,lamp});
  // The two half-doors stow behind the counters as the dial lifts.
  const door=group(root);doorParts.push(door);
  box(door,ink,[d*.549,1.825,-.254],[1.077,.756,.164],.036);
  box(door,enamel,[d*.546,1.825,-.146],[1.038,.703,.068],.024);
  for(let k=0;k<4;k++){
   const x=d*(.115+k*.243);
   box(door,gilt,[x,1.825,-.094],[.032,.647,.054],.009);
  }
  for(let j=0;j<2;j++){
   box(door,j?m.lamp:gilt,[d*.537,1.72+j*.119,-.049],[.983,.053,.057],.011).rotation.z=-d*.344;
  }
  box(door,s.gold,[d*.046,1.825,-.059],[.045,.716,.055],.012);
  weld(door);
  box(shell,navy,[d*1.122,.857,.009],[.187,1.997,.346],.036);
  box(shell,s.brass,[d*1.086,.606,.211],[.061,1.21,.098],.022);
  box(brow,s.chrome,[d*1.002,1.46,.119],[.112,1.87,.123],.04);
  for(let i=0;i<3;i++){
   const r=1.69-i*.206,y=2.64-i*.185;
   plaque(brow,gilt,reflected([[.696,y],[r,y],[r-.162,y-.115],[.636,y-.115]]),.247,.064,.011);
  }
 }
 // Ivory railway clock with a folded paper-plane hand, red seconds needle,
 // and a semaphore that advances by one large mark at each real impact.
 disk(clock,navy,0,0,0,1.062,.24,84);
 bezel(clock,s.gold,0,0,.12,1.021,.056);
 bezel(clock,m.lamp,0,0,.153,.943,.019);
 disk(clock,gilt,0,0,.148,.901,.067,80);
 disk(clock,bone,0,0,.209,.818,.069,80);
 bezel(clock,ink,0,0,.241,.795,.011);
 bezel(clock,gilt,0,0,.254,.559,.009);
 for(let i=0;i<60;i++){
  const a=TAU*i/60,main=i%5===0,r=main?.68:.723;
  const mark=box(clock,main?navy:gilt,[sin(a)*r,cos(a)*r,.263],
    [main?.052:.017,main?.18:.065,.018],.002,1);
  mark.rotation.z=-a;
 }
 for(let i=0;i<12;i++){
  const a=TAU*(i+.5)/12;
  dome(clock,s.gold,[sin(a)*.918,cos(a)*.918,.194],.027,10);
 }
 plaque(hands,ink,[[0,.59],[.328,-.318],[0,-.154],[-.328,-.318]],0,.022);
 plaque(hands,enamel,[[0,.555],[.284,-.266],[.026,-.1]],.023,.014);
 plaque(hands,s.gold,[[0,.555],[-.284,-.266],[-.026,-.1]],.023,.014);
 box(tick,s.lacquer,[0,.204,.034],[.027,.912,.026],.007,1);
 disk(tick,s.lacquer,0,-.236,.035,.065,.032,16);
 disk(tick,s.brass,0,0,.071,.103,.04,24);
 disk(tick,navy,0,0,.1,.05,.04,18);
 weld(shell);weld(brow);weld(hands);weld(tick);
 const events=Aevents;
 const amber=new T.Color('#ffbe56'),ice=new T.Color('#3af7fa'),white=new T.Color('#fff5d0');
 return (b:number)=>{
  const n=events.findLastIndex(t=>b>=t)+1;
  const age=b-(events[n-1]??279);
  const active=impact(b,events,4.8);
  const raise=step(b,302,303.29);
  const swept=step(b,302.59,303.4);
  pinion.position.y=raise*.985;
  doorParts.forEach((door,i)=>door.position.x=sides[i]*swept*1.111);
  for(let i=0;i<6;i++){
   const p=10**(5-i),delay=(5-i)*.017;
   wheels[i](Math.floor(scores[Math.max(0,n-1)]/p)%10,Math.floor(scores[n]/p)%10,
     step(age,delay,delay+.235));
  }
  hands.rotation.z=-.64-PI/6*(n-1+step(age,0,.341))-.052*active;
  tick.rotation.z=-(b-280)*TAU/8;
  bulbs.forEach((m,j)=>m.color.copy(amber).lerp(ice,raise)
   .multiplyScalar(.314+.644*Math.pow(.5+.5*cos(TAU*((b-280)*.57-j/8)),2)+.211*active));
  towers.forEach(({lens,lamp},i)=>{
   const level=.18+.18*cos((b+i)*PI)+.66*active;
   lens.color.copy(i?ice:amber).lerp(white,Math.min(1,level*.78)).multiplyScalar(.72+level*.49);
   lamp.material.opacity=.09+level*.48;
  });
 };
}
