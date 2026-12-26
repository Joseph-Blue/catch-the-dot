import * as T from 'three';
import {at,box,dot,ellipse,font,line,spark,type Ctx} from '../../art/draw';
import {texture} from '../vinyl/studio';
import {hardware,paperFacts} from './paperFacts';

const paper='#fffbed',ink='#14234b',blue='#183dba',red='#d73127',rule='#bac9dc';
type Fact=(typeof paperFacts)[number];

// Work in projected page units. Use the same type scale on the printed title
// and keep a long benchmark name inside its own column.
function label(c:Ctx,str:string,x:number,y:number,size:number,width:number,
  color=ink,align:CanvasTextAlign='left'){
 c.fillStyle=color;
 c.font=font(size);
 c.textAlign=align;
 c.textBaseline='alphabetic';
 c.fillText(str,x,y+size*.36,width);
}

function bind(c:Ctx,d:Fact,n:number,h:number,wide:boolean){
 const top=wide?122:210;
 c.fillStyle=paper;c.fillRect(0,0,1000,h);
 c.strokeStyle=ink;c.lineWidth=11;c.strokeRect(5,5,990,h-10);
 c.fillStyle=blue;c.fillRect(64,19,915,top-19);
 c.fillStyle=red;c.fillRect(64,19,wide?112:142,top-19);
 label(c,'0'+(n+1),wide?120:135,(top+19)/2,wide?64:85,116,paper,'center');
 label(c,d.title,wide?202:228,(top+19)/2,wide?79:111,wide?652:625,paper);
 // A turned corner, two steel staples and the perforated binding strip.
 c.fillStyle='#0b246f';c.beginPath();c.moveTo(874,20);c.lineTo(979,129);c.lineTo(874,129);c.fill();
 c.fillStyle='#b4d2ff';c.beginPath();c.moveTo(887,19);c.lineTo(979,116);c.lineTo(887,116);c.fill();
 c.fillStyle=paper;c.beginPath();c.moveTo(887,19);c.lineTo(979,19);c.lineTo(979,116);c.fill();
 line(c,60,17,60,h-17,rule,3);
 for(let i=0;i<(wide?6:13);i++)dot(c,34,50+(h-100)*i/(wide?5:12),10,ink);
 for(const y of [h*.23,h*.77]){
  box(c,59,y+5,80,21,6,ink);
  box(c,59,y,75,12,4,'#acbbce');
  line(c,26,y-2,92,y-2,paper,4);
 }
 const base=wide?h-59:h-151;
 line(c,95,base,951,base,blue,5);
 if(wide){
  label(c,d.source,96,base+24,26,383,blue);
  label(c,d.note,951,base+24,26,455,ink,'right');
 }else{
  label(c,d.note,100,base+40,41,848);
  label(c,d.source,100,base+96,35,848,blue);
 }
}

// An abstract ink mark rather than a company seal.
function stamp(c:Ctx,x:number,y:number,r:number){
 at(c,x,y,-.31,r/100);
 c.globalAlpha=.87;
 for(const [radius,width] of [[92,12],[75,4]])ellipse(c,0,0,radius,radius,0,red,width);
 for(let i=0;i<18;i++){
  const a=i*Math.PI/9;
  dot(c,61*Math.cos(a),61*Math.sin(a),3.5,red);
 }
 spark(c,0,0,54,red);
 c.restore();
}

function funding(c:Ctx,d:Fact,wide:boolean){
 const [name,amount]=d.rows[0];
 const y=wide?172:314;
 label(c,d.subtitle,111,y,wide?54:81,815,blue);
 line(c,110,y+(wide?42:78),937,y+(wide?42:78),rule,4);
 label(c,name,111,wide?256:491,wide?41:66,wide?265:608);
 const baseline=wide?364:690;
 label(c,String(amount),96,baseline,wide?157:288,wide?421:813,red);
 label(c,d.unit,wide?501:111,wide?392:940,wide?61:122,wide?228:515);
 stamp(c,wide?848:788,wide?319:957,wide?91:135);
}

function bars(c:Ctx,d:Fact,wide:boolean){
 const y=wide?164:301;
 label(c,d.subtitle,105,y,wide?45:70,842,blue);
 const top=wide?205:405,bottom=wide?448:1080;
 const step=(bottom-top)/d.rows.length;
 const ranked=d.unit==='分',scale=d.barScale??100;
 const scoreWidth=(wide?137:213)+(ranked?23:0);
 const left=wide?(ranked?550:492):113;
 const width=wide?929-scoreWidth-left:807;
 const nameWidth=wide?left-126:807-scoreWidth;
 // The scale is fixed for all scores. Similar results must look similar.
 d.rows.forEach(([name,score],i)=>{
  const cy=top+(i+.5)*step;
  const color=i===0?red:blue;
  const barY=cy+(wide?0:step*.21),barH=wide?step*.44:step*.23;
  label(c,name,108,cy-(wide?0:step*.18),wide?Math.min(39,step*.68):55,nameWidth);
  c.fillStyle='#d9e1ee';c.fillRect(left,barY-barH/2,width,barH);
  c.fillStyle=color;c.fillRect(left,barY-barH/2,width*score/scale,barH);
  label(c,score+d.unit,943,cy-(wide?0:step*.18),wide?Math.min(44,step*.76):61,
    scoreWidth,color,'right');
 });
}

function curve(c:Ctx,d:Fact,wide:boolean){
 label(c,d.subtitle,106,wide?164:300,wide?44:65,662,blue);
 label(c,d.unit,938,wide?164:300,wide?34:47,160,ink,'right');
 const y0=wide?391:985,dy=wide?134:463;
 const max=Math.max(...d.rows.map(row=>row[1]));
 const step=827/d.rows.length;
 const points=d.rows.map(([,v],i)=>[107+(i+.5)*step,y0-dy*v/max]);
 for(let i=0;i<=4;i++)line(c,107,y0-i*dy/4,934,y0-i*dy/4,rule,i===0?5:2);
 points.forEach(([x,y],i)=>{
  c.fillStyle='#aac4ff';c.fillRect(x-step*.25,y,step*.5,y0-y);
  if(i)line(c,points[i-1][0],points[i-1][1],x,y,blue,wide?10:18);
 });
 points.forEach(([x,y],i)=>{
  const [name,value]=d.rows[i];
  dot(c,x,y,wide?13:23,paper);dot(c,x,y,wide?9:16,red);
  const offset=i&&i<points.length-1?step*.13:0;
  label(c,String(value),x-offset,y-(wide?38:91),wide?34:50,step*.87,ink,'center');
  label(c,name,x,y0+(wide?34:60),wide?30:44,step*.86,blue,'center');
 });
}

function prices(c:Ctx,d:Fact,wide:boolean){
 const {dates,lines}=hardware;
 const top=wide?204:396,step=(wide?244:695)/lines.length;
 const from=wide?506:439,to=wide?863:846;
 const date=(s:string)=>s+'月';
 label(c,d.subtitle,108,wide?162:275,wide?39:62,wide?333:838,blue);
 const axis=wide?163:351;
 label(c,date(dates[0]),from,axis,wide?29:37,143,ink,'center');
 label(c,date(dates[dates.length-1]),to,axis,wide?29:37,143,ink,'center');
 const mid=(from+to)*.5;
 line(c,from+75,axis,mid-47,axis,rule,3);
 line(c,mid+47,axis,to-75,axis,rule,3);
 label(c,d.unit,mid,axis,wide?30:38,87,blue,'center');
 const left=from+(wide?98:113),right=to-(wide?98:115);
 lines.forEach(({name,spec,prices:values},i)=>{
  const middle=top+step*(i+.5),y=middle-(wide?0:17);
  line(c,108,middle-step*.5,944,middle-step*.5,rule,3);
  label(c,name,108,wide?y-13:y-3,wide?27:54,wide?295:216,ink);
  label(c,spec,108,wide?y+14:y+68,wide?22:36,wide?295:410,blue);
  label(c,String(values[0]),from,y,wide?39:52,wide?157:200,ink,'center');
  label(c,String(values[values.length-1]),to,y,wide?39:52,wide?157:200,red,'center');
  // Each sparkline follows one product's monthly price range. The printed
  // endpoints carry the absolute values across product categories.
  const lo=Math.min(...values),hi=Math.max(...values);
  const points=values.map((v,k)=>[
   left+(right-left)*k/(dates.length-1),
   y+(wide?32:92)*(hi>lo?.5-(v-lo)/(hi-lo):0)
  ]);
  for(let j=1;j<points.length;j++)
   line(c,points[j-1][0],points[j-1][1],points[j][0],points[j][1],blue,wide?6:10);
  points.forEach(([x,py],j)=>{
   dot(c,x,py,wide?8:11,paper);
   dot(c,x,py,wide?5:8,j===points.length-1?red:blue);
  });
 });
}

export function prospectus(kind:number,wide=false):T.MeshStandardMaterial{
 const d=paperFacts[kind],h=wide?520:1273;
 const large=wide||kind===4||kind===5;
 const map=texture(large?1024:512,c=>{
  c.scale(1,1000/h);
  bind(c,d,kind,h,wide);
  [funding,bars,bars,curve,prices,bars][kind](c,d,wide);
 },wide?768:large?1304:652);
 // On the bent platforms v=1 is the near (lower) edge. Flying pages keep
 // PlaneGeometry's normal UV orientation.
 map.flipY=!wide;
 const stock=new T.MeshStandardMaterial({map,roughness:.83,side:T.DoubleSide});
 // Duplex printing keeps the text legible when a loose sheet turns over.
 if(!wide)stock.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
   vec2 sheetUv=gl_FrontFacing ? vMapUv : vec2(1.-vMapUv.x,vMapUv.y);
   diffuseColor *= texture2D(map,sheetUv);
  `);
 };
 return stock;
}
