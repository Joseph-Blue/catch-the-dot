import * as T from 'three';
import {strokes} from './strike';
import {Studio,box,cylinder,group,mesh,paint,texture,weld} from '../vinyl/studio';
import {TAU,smooth} from '../../time';

type Pen=CanvasRenderingContext2D;
const navy='#121632',aqua='#55e2d3',amber='#ffca63',violet='#ba9bff',ice='#dae6ff',pink='#ff8d9f';

// One texel is 0.01 world units. The camera skims the bottom-left corner,
// so dock the live input scope directly below the current line.
function editor(c:Pen){
 c.resetTransform();
 function fill(x:number,y:number,w:number,h:number,color:string){
  c.fillStyle=color;c.fillRect(x,y,w,h);
 }
 function label(x:number,y:number,text:string,color:string,size:number){
  c.font='bold '+size+'px monospace';c.fillStyle=color;c.fillText(text,x,y);
 }
 fill(0,0,2200,1000,navy);
 fill(0,0,2200,85,'#292f5c');
 fill(0,0,530,82,'#373b72');
 fill(0,0,530,5,aqua);
 label(48,58,'TS',aqua,35);label(140,58,'keyboard.ts',ice,39);
 label(600,58,'mixer.ts','#939ac5',39);
 fill(0,85,116,755,'#1f2448');
 fill(115,85,3,755,'#3d4570');
 fill(8,752,1295,77,'#293561');
 fill(8,752,9,77,aqua);
 const lines=[
  'import { keys, mixer } from "studio"',
  '',
  'const input = keys.connect()',
  'const synth = mixer.channel(1)',
  '',
  'function play(key: string) {',
  '  const note = input.map(key)',
  '  synth.trigger(note)',
  '}',
  'input.on("down", play)',
 ];
 lines.forEach((line,i)=>{
  const y=164+i*71;
  label(29,y,String(i+1).padStart(2,'0'),i===9?ice:'#707eaa',41);
  let x=153;
  for(const token of line.match(/"[^"]*"|\w+|./g)??[]){
   const color=/^(function|import|from|const)$/.test(token)?pink:
    /^(input|synth|keys|mixer)$/.test(token)?violet:
    /^(connect|channel|map|trigger|on|play)$/.test(token)?aqua:
    /^(string|"|\d)/.test(token)?amber:ice;
   label(x,y,token,color,53);
   x+=c.measureText(token).width;
  }
  if(i===9)fill(x+8,y-47,9,60,amber);
 });
 // Track lanes and a time ruler in the opposite pane.
 fill(1303,85,897,755,'#1b2343');
 for(let col=0;col<16;col++){
  const x=1340+col*53;
  fill(x,175,col%4?2:4,612,col%4?'#2b3253':'#475179');
  if(!(col%4))label(x,149,'0'+(col/4+1),ice,32);
 }
 for(let i=0;i<5;i++){
  const y=215+i*118;
  fill(1340,y+91,820,2,'#39405d');
  for(let j=0;j<4;j++){
   const x=1340+j*212;
   if((i*3+j)%7===2)continue;
   fill(x,y,(i+j)%3===1?97:191,61,[violet,aqua,amber,pink,aqua][i]);
  }
 }
 fill(1595,177,5,621,ice);
 fill(0,840,2200,160,'#212948');
 fill(0,840,2200,4,'#5b6598');
 fill(1040,970,1140,10,'#404e80');

 label(1100,932,'IN   01',ice,42);
 label(1460,932,'48 kHz',aqua,42);
 label(1830,932,'STEREO',ice,42);
}

function glass(map:T.CanvasTexture){
 const m=paint('#506185',.24,.09);
 m.map=map;m.emissiveMap=map;m.emissive.set('#ffffff');m.emissiveIntensity=.78;
 // Reflect a pair of high windows in the same world-space direction
 // across both parts of the glass, independently of their texture UVs.
 m.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
   vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
   float windowX=-ray.x-.27*ray.z;
   float pane=smoothstep(.59,.604,windowX)*(1.-smoothstep(.61,.677,windowX));
   float trim=smoothstep(.568,.574,windowX)*(1.-smoothstep(.576,.583,windowX));
   outgoingLight+=vec3(.016,.024,.034)*(pane+.55*trim);
   #include <opaque_fragment>`);
 };
 return m;
}

// The impulse from each key expands across the analyzer and fades.
// Use absolute beats so previews and non-sequential frame renders agree.
function analyzer(c:Pen,b:number){
 const last=strokes.findLast(s=>b>=s.beat)?.beat??-1.5;
 const age=b-last;
 const pulse=Math.exp(-3.7*age);
 c.resetTransform();
 c.fillStyle='#212948';c.fillRect(0,0,960,148);
 c.fillStyle=aqua;c.beginPath();c.moveTo(42,24);c.lineTo(102,60);c.lineTo(42,96);c.fill();
 c.fillStyle='#151e38';c.fillRect(142,0,818,120);
 for(let i=0;i<41;i++){
  const u=i/40;
  const wave=Math.exp(-55*(u-age*.94-.15)**2);
  const envelope=.10+.19*(1+Math.cos(u*TAU*1.85-b*10))+.54*wave+.24*pulse;
  const amplitude=.75+.24*Math.cos(i*2.15+b*7);
  const h=Math.min(109,10+95*amplitude*envelope);
  c.fillStyle=i<29?aqua:i<36?amber:pink;
  c.fillRect(163+i*19,60-h*.5,11,h);
 }
 const cursor=164+760*smooth(.3,2.73,b);
 c.fillStyle='#fff4de';c.fillRect(cursor,1,6,130);
 c.fillStyle=aqua;c.fillRect(14,133,cursor-11,9);
 return pulse;
}

export function monitor(s:Studio,desk:T.Group){
 const base=group(desk,-2.33,10.973,.15);
 const graphite=paint('#39465c',.32,.54),aluminum=paint('#9eb1c8',.32,.76);
 // A layered swivel foot doubles as the keyboard hub.
 box(base,s.ebony,[0,0,-.065],[7.76,3.7,.217],.105,3);
 box(base,aluminum,[0,0,.081],[7.93,3.87,.324],.145,4);
 box(base,s.steel,[0,.01,.217],[7.78,3.71,.094],.045);
 box(base,graphite,[-.71,-1.92,.051],[1.12,.14,.29],.067);
 box(base,s.chrome,[-.71,-2.048,.053],[.654,.36,.275],.078);
 box(base,s.ebony,[-.71,-2.218,.053],[.535,.394,.307],.102);
 for(let i=0;i<3;i++)cylinder(base,graphite,[-.71,-2.44-i*.096,.053],.184-i*.012,.057,24);
 const hinge=group(base,0,.33,.265);
 hinge.rotation.x=Math.PI/2;
 cylinder(hinge,graphite,[0,.067,0],1.38,.151);
 cylinder(hinge,s.chrome,[0,.17,0],1.28,.073);
 cylinder(hinge,aluminum,[0,.232,0],1.145,.088);
 box(base,graphite,[0,.33,1.66],[1.97,.683,2.39],.225,4);
 box(base,aluminum,[0,.029,1.65],[1.597,.189,2.308],.093);
 box(base,s.ebony,[0,-.049,1.65],[.852,.081,1.645],.039);
 // Thin stamped rim around the glass, black gasket and a deeper chin.
 const frame=group(base,0,0,1.15);
 frame.rotation.x=-.057;
 box(frame,graphite,[0,.119,5.39],[22.61,.965,10.78],.29,4);
 const edge=paint('#dce8fc',.25,.82);
 edge.emissive.set('#788ba4');
 box(frame,edge,[0,-.344,5.39],[22.58,.368,10.78],.146,4);
 box(frame,s.ebony,[0,-.46,5.404],[22.389,.198,10.52],.097,3);
 box(frame,aluminum,[0,-.546,.315],[22.272,.065,.31],.031);
 for(let i=0;i<12;i++)box(frame,s.ebony,[-9.56+i*.161,-.579,.317],[.071,.03,.156],.014);
 box(frame,s.ebony,[-10.396,-.578,.319],[.82,.054,.196],.026);
 const lamp=new T.MeshBasicMaterial({color:aqua});
 box(frame,lamp,[-10.396,-.612,.319],[.574,.026,.099],.012);
 weld(base);

 // Leave the display out of the structural weld. Only the small meter
 // texture is uploaded on each frame, and the glass never casts a shadow.
 const front=group(base);
 front.position.copy(frame.position);front.rotation.copy(frame.rotation);
 const screen=mesh(front,new T.PlaneGeometry(22,10),glass(texture(2200,editor,1000)),0,-.571,5.523);
 screen.rotation.x=Math.PI/2;
 const scope=texture(960,c=>analyzer(c,0),148);
 const pen=scope.image.getContext('2d')!;
 const strip=mesh(front,new T.PlaneGeometry(9.6,1.48),glass(scope),-5.958,-.582,1.295);
 strip.rotation.x=Math.PI/2;
 for(const pane of [screen,strip])pane.castShadow=pane.receiveShadow=false;
 return (b:number)=>{
  const pulse=analyzer(pen,b);
  lamp.color.set(aqua).multiplyScalar(.78+.72*pulse);
  scope.needsUpdate=true;
 };
}
