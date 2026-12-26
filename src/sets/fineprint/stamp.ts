import * as T from 'three';
import {layerInk} from './imprint';
import type {FrameState} from '../../types';
import {beatTime, cue, clamp, smooth, ramp, lerp, TAU} from '../../time';
import {group, box, weld, mesh, cylinder, dome, ring, tube, paint, flat, texture, print, seed, Studio} from '../vinyl/studio';

// Slug outlines from the project's Block.woff2 (Noto Sans CJK SC, OFL).
const typeSlugs = [
  "M35 469 L35 310 L967 310 L967 469 Z", // 一
  "M189 382 C174 215 127 78 20 2 C53 -19 114 -70 137 -96 C190 -51 232 8 263 79 C354 -53 484 -81 660 -81 L921 -81 C928 -37 951 33 972 67 C894 64 731 64 668 64 C636 64 605 65 576 68 L576 179 L838 179 L838 315 L576 315 L576 410 L766 410 L766 548 L230 548 L230 410 L424 410 L424 113 C379 141 342 184 318 251 C326 288 332 327 337 368 Z M399 827 C409 804 420 778 428 753 L64 753 L64 483 L207 483 L207 616 L787 616 L787 483 L937 483 L937 753 L595 753 C583 790 564 833 545 868 Z", // 定
  "M591 699 L787 699 L787 587 L591 587 Z M457 820 L457 466 L928 466 L928 820 Z M329 847 C250 812 131 782 21 764 C37 734 55 685 61 653 C96 657 132 663 169 669 L169 574 L36 574 L36 439 L150 439 C116 352 67 257 15 196 C37 159 68 98 81 56 C113 98 142 153 169 214 L169 -95 L310 -95 L310 268 C327 238 342 208 352 186 L432 297 L616 297 L616 235 L452 235 L452 114 L616 114 L616 50 L392 50 L392 -76 L973 -76 L973 50 L761 50 L761 114 L925 114 L925 235 L761 235 L761 297 L951 297 L951 421 L428 421 L428 307 C404 335 334 407 310 427 L310 439 L406 439 L406 574 L310 574 L310 699 C350 710 389 721 425 735 Z", // 程
  "M386 620 L386 566 L265 566 L265 453 L386 453 L386 301 L815 301 L815 453 L950 453 L950 566 L815 566 L815 620 L672 620 L672 566 L523 566 L523 620 Z M672 453 L672 409 L523 409 L523 453 Z M685 163 C656 141 621 122 583 106 C543 122 508 141 479 163 Z M269 275 L269 163 L362 163 L319 147 C348 113 381 84 417 58 C356 46 289 38 219 33 C241 2 267 -53 278 -88 C387 -76 488 -57 578 -27 C669 -61 773 -83 893 -94 C911 -57 947 2 977 32 C897 37 822 45 754 58 C820 103 874 161 912 235 L821 280 L796 275 Z M457 832 C463 815 469 796 475 776 L103 776 L103 511 C103 356 97 125 17 -30 C55 -41 121 -71 151 -92 C234 75 247 338 247 512 L247 642 L959 642 L959 776 L637 776 C629 805 617 837 605 864 Z", // 度
  "M390 844 L390 102 L39 102 L39 -45 L962 -45 L962 102 L547 102 L547 421 L891 421 L891 568 L547 568 L547 844 Z", // 上
];
function makeSlug(i:number) {
  const shape=new T.ShapePath();
  for(const part of typeSlugs[i].match(/[MLCZ][^MLCZ]*/g)!) {
    const a=part.slice(1).trim().split(' ').map((v,j)=>(Number(v)-(j%2===0?500:382))*.001);
    if(part[0]==='M')shape.moveTo(a[0],a[1]);
    if(part[0]==='L')shape.lineTo(a[0],a[1]);
    if(part[0]==='C')shape.bezierCurveTo(a[0],a[1],a[2],a[3],a[4],a[5]);
    if(part[0]==='Z')shape.currentPath?.closePath();
  }
  return shape.toShapes();
}

export function makeStamp(s:Studio){
 const base=group(s.world);
 const chassis=group(base);
 const pitch=2.14;
 const face=paint('#1834f8',.25,.17),yellow=paint('#ffba03',.28,.13),trough=paint('#14143c',.35,.12);
 const cold=flat('#79fef7'),hot=flat('#ffdf36');
 const ink=[flat('#ff3212'),flat('#1c35fe')];
 const xAt=(i:number)=>(i-2)*pitch;
 // A short section of continuous forms and its tractor feed.
 box(chassis,trough,[0,-.78,1],[18,1.28,28],.18);
 box(chassis,s.ebony,[0,-.114,1],[12.4,.19,27],.05);
 const formMap=texture(1024,c=>{
   c.fillStyle='#fff5da';c.fillRect(0,0,1000,1000);
   c.fillStyle='#1f2246';
   for(const x of [23,977])for(let j=0;j<16;j++){
     c.beginPath();c.arc(x,31.25+62.5*j,8,0,TAU);c.fill();
   }
   c.strokeStyle='#ac8980';c.lineWidth=1.7;c.setLineDash([9,5]);
   for(const x of [44,956]){
      c.beginPath();c.moveTo(x,0);c.lineTo(x,1000);c.stroke();
   }
   for(const y of [140,500,860]){
     c.beginPath();c.moveTo(0,y);c.lineTo(1000,y);c.stroke();
   }
   c.setLineDash([]);c.fillStyle='#b1a596';
   for(const y of [163,523,883]){
     for(let j=0;j<15;j++)c.fillRect(73+j*6,y,1+(j*3)%5,14);
     for(let j=0;j<4;j++){c.fillStyle=['#fd3930','#2938f8','#ffbb24','#1f2246'][j];c.fillRect(858+j*18,y,14,14)}
     c.fillStyle='#b1a596';
   }
 });
 formMap.wrapT=T.RepeatWrapping;formMap.repeat.y=2;
 const paper=mesh(base,new T.PlaneGeometry(12,24),print(formMap),0,0,0);
 paper.rotation.x=-Math.PI*.5;paper.castShadow=false;
 // Continuous rolls and compressed-gas manifold behind the types.
 box(chassis,s.ultramarine,[0,2.38,-2.12],[14.7,6.2,.68],.22);
 box(chassis,trough,[0,2.52,-1.82],[11.63,5.25,.48],.2);
 for(let j=0;j<20;j++){
   box(chassis,j%4?s.ultramarine:trough,[0,.36+.235*j,-1.575],[11.5,.128,.09],.035,1);
 }
 for(const d of [-1,1]){
   box(chassis,s.ultramarine,[d*6.97,-.02,1],[1.74,.78,28],.18);
   box(chassis,s.chrome,[d*6.14,.22,1],[.19,.28,28],.075);
   box(chassis,s.canary,[d*6.35,.332,1],[.23,.085,28],.036);
   box(chassis,yellow,[d*5.96,2.21,-.76],[.91,5.81,1.54],.17);
   for(let j=0;j<11;j++)box(chassis,s.ebony,[d*5.96,.54+j*.39,.018],[.58,.18,.053],.019,1).rotation.z=d*.27;
   for(let j=0;j<15;j++){
     const z=j*1.45-6;
     cylinder(chassis,s.steel,[d*6.87,.399,z],.215,.087,12);
     cylinder(chassis,s.ebony,[d*6.87,.45,z],.103,.035,6);
     box(chassis,cold,[d*7.35,.378,z],[.12,.041,.88],.02,1);
   }
   cylinder(chassis,s.chrome,[d*5.53,2.55,-1.46],.13,5.39,24);
 }
 box(chassis,s.canary,[0,4.92,-.24],[13.54,1.12,2.48],.23);
 box(chassis,s.ebony,[0,4.98,.991],[12.74,.46,.12],.056);
 for(let j=0;j<61;j++){
   box(chassis,j%5===0?s.lacquer:s.canary,[(j-30)*.2,4.98,1.061],[.096,j%5?.18:.35,.026],.008,1);
 }
 const block=group(base);
 box(block,s.ebony,[0,.052,0],[1.94,.104,1.98],.035);
 box(block,s.chrome,[0,.153,0],[2.025,.143,2.07],.046);
 box(block,yellow,[0,1.024,0],[2,1.75,1.97],.156,3);
 box(block,s.chrome,[0,1.03,.909],[1.74,1.58,.217],.105,3);
 box(block,face,[0,1.03,.976],[1.605,1.432,.17],.085,2);
 for (const d of [-1,1]) {
   for (const sign of [-1,1]) {
      const bolt=cylinder(block,s.chrome,[d*.681,1.03+sign*.594,1.071],.051,.052,8);
      bolt.rotation.x=Math.PI*.5;
   }
 }
 cylinder(block,s.ebony,[0,1.886,0],.759,.141);
 cylinder(block,s.steel,[0,2.01,0],.688,.147);
 ring(block,s.chrome,[0,2.079,0],.634,.064,40);
 cylinder(block,s.chrome,[0,2.999,0],.326,1.856);
 weld(block);
 const shapeSpring=group(base);
 const helix=Array.from({length:84},(_,i):[number,number,number]=>{
   const p=i/83,t=p*TAU*4.15;return [.53*Math.sin(t),p,.53*Math.cos(t)];
 });
 tube(shapeSpring,s.lacquer,helix,.091,108,10);
 const heads=typeSlugs.map((_,i)=>{
   const x=xAt(i),shapes=makeSlug(i);
   const head=i?block.clone():block;if(i)base.add(head);
   head.position.x=x;
   const spring=i?shapeSpring.clone():shapeSpring;if(i)base.add(spring);
   spring.position.x=x;
   const mark=mesh(base,new T.ShapeGeometry(shapes,5),ink[i%2],x,.008,0);
   mark.rotation.x=-Math.PI/2;mark.scale.setScalar(1.52);mark.castShadow=false;
   // A second die under the ball marks the same sheet on each impact.
   const stain=mesh(base,new T.PlaneGeometry(1.97,.788),layerInk(i),x,.011,1.61);
   stain.rotation.x=-Math.PI/2;stain.castShadow=stain.receiveShadow=false;
   const glyph=mesh(base,new T.ExtrudeGeometry(shapes,{depth:.094,bevelThickness:.013,bevelSize:.01,bevelSegments:2,curveSegments:4}),s.ivory,x,0,1.079);
   glyph.scale.setScalar(1.131);
   const lamp=box(base,cold,[x,0,.886],[1.34,.085,.27],.035);
   cylinder(chassis,s.chrome,[x,4.31,0],.76,.172);
   cylinder(chassis,s.ebony,[x,4.219,0],.578,.115);
   cylinder(chassis,s.gold,[x,4.552,0],.44,.94);
   cylinder(chassis,s.chrome,[x,2.12,-1.27],.22,4.4);
   return {head,spring,mark,stain,glyph,lamp};
 });
 weld(chassis);
 const ball=dome(base,s.dotPaint,[0,0,0],.435,52);
 const surround=mesh(base,new T.SphereGeometry(29,24,14),new T.MeshBasicMaterial({side:T.BackSide,map:texture(256,c=>{
   c.fillStyle='#11ccda';c.fillRect(0,0,1000,1000);
   c.fillStyle='#18b8f9';for(let i=0;i<50;i++)c.fillRect(20*i,0,9,1000);
 })}));
 surround.castShadow=false;surround.receiveShadow=false;
 const flares=Array.from({length:15},(_,i)=>{
   const spark=box(base,[ink[0],hot,ink[1]][i%3],[0,0,0],[.069,.419,.061],.013,1);
   spark.castShadow=false;
   return spark;
 });
 const rows=[50,54].map((idx,k)=>typeSlugs.map((_,i)=>i?cue(idx,i):beatTime(404+k*16)));
 function draw(f:FrameState){
   const repeat=f.beat>412,t=f.t,keys=rows[Number(repeat)],endBeat=repeat?424:408;
   const i=Math.max(0,keys.findLastIndex(s=>s<=t));
   const dt=t-keys[i],last=t-keys[4],u=ramp(endBeat-4,endBeat,f.beat);
   const jump=ramp(keys[i],keys[i+1]??beatTime(endBeat),t);
   const feed=smooth(.089,.505,last);
   const shift=(repeat?6.77:5.42)*feed;
   formMap.offset.y=.32+shift/12;
   face.color.set(repeat?'#e73114':'#1834f8');
   yellow.color.set(repeat?'#263cf9':'#ffbc06');
   surround.rotation.y=.15*f.beat;
   for(let j=0;j<5;j++){
     const {head,spring,mark,stain,glyph,lamp}=heads[j];
     const age=t-keys[j];
     const release=smooth(.048,.218,age);
     const fall=smooth(-.102,0,age);
     const y=(1-fall)*1.615+release*(1.59+.12*Math.sin((age-.185)*27)*Math.exp(-Math.max(0,age-.19)*10));
     head.position.y=y;
     glyph.position.y=y+1.027;
     glyph.material=age>=0?s.canary:s.ivory;
     lamp.position.y=y+1.823;lamp.material=age>=0?hot:cold;
     spring.position.y=y+2.079;spring.scale.y=4.245-spring.position.y;
     mark.visible=age>=0;mark.position.z=shift;
     const stampColor=ink[(j+Number(repeat))%2];
     mark.material=stampColor;
     stain.visible=mark.visible;stain.position.z=shift+1.61;
     (stain.material as T.MeshBasicMaterial).color.copy(stampColor.color);
   }
   const end=i===4;
   const x=xAt(i)+(end?-feed*4.25:jump*pitch),lift=4*jump*(1-jump);
   const z=1.652+(end?feed*(repeat?4.15:2.95):.196*lift);
   const squash=.256*(dt<0?smooth(-.058,0,dt):Math.exp(-48*dt));
   const y=.436*(1-squash)+(end?1.64:repeat?1.58:1.19)*lift;
   ball.position.set(x,y,z);ball.scale.set(1+squash*.55,1-squash,1+squash*.55);
   flares.forEach((spark,j)=>{
     const a=(j+.22)*TAU/flares.length;
     const phase=clamp(dt/(.125+seed(j+7)*.107));
     const r=.366+phase*(.55+.48*seed(j+2));
     spark.visible=dt>=0&&phase<1;
     spark.position.set(xAt(i)+r*Math.cos(a),.06+phase*(.38+.54*seed(j+1)),1.66+.57*r*Math.sin(a));
     spark.rotation.set(.68*Math.sin(a),0,-1.16*Math.cos(a));
     spark.scale.setScalar((1-phase*phase)*1.1);
   });
   const thump=dt<0?smooth(-.082,0,dt):Math.exp(-dt*29),close=smooth(.195,.488,last);
   if(!repeat){
     const slide=smooth(0,.8,u),reveal=smooth(.36,.875,u);
     // Keep the landing at the same screen position as the last reel.
     const entry=1-smooth(0,.33,u);
     const tx=lerp(lerp(-3.78,3.72,slide),0,reveal*.96)-.84*entry,tz=.87+3.72*feed;
     const range=6.2+2.14*reveal;
     s.aim([tx-2.55+5.38*slide,2.62+2.22*slide+1.76*feed+.26*entry,range+2.61*feed],
       [tx,.764+.26*slide-.095*thump-.64*feed+.26*entry,tz],42+6.7*reveal-3*thump,-.14+.235*u-.14*close,1.19,.082*thump+.16*close,[tx,1.38,tz]);
   } else {
     const run=smooth(.01,.84,u),drop=smooth(.18,.65,u);
     // Pick up on the left where the ball leaves the concertina.
     const entry=1-smooth(0,.41,u);
     const offset=1.35*entry;
     const tx=lerp(-3.52,2.45,run)*(1-feed)+1.58*entry,tz=1.02+shift*.92-offset;
     s.aim([tx+2.14-4.44*run+2.01*feed,6.89-3.7*drop+5.1*feed,4.46+3.9*run+3.71*feed-offset],
       [tx,.79+.17*run-.094*thump-.81*feed,tz],41.6+6.8*run-8*close-2.4*thump,.17-.35*run+.29*feed,1.19,.1*thump+.22*feed,[tx,1.31-.97*feed,tz]);
   }
 }
 return {base,draw,ball};
}
