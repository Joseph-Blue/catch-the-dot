import {spark} from '../../src/art/draw';
import {rng} from '../../src/sets/afterglow/helpers';
type Ctx=CanvasRenderingContext2D;
function flare(c:Ctx,x:number,y:number,r:number,tone='#fff4d3'){
 c.save();
 c.translate(x,y);
 c.globalCompositeOperation='lighter';
 const core=c.createRadialGradient(0,0,0,0,0,r*1.6);
 core.addColorStop(0,tone+'a2');
 core.addColorStop(.17,tone+'29');core.addColorStop(.42,tone+'0f');
 core.addColorStop(1,tone+'00');
 c.fillStyle=core;c.fillRect(-r*1.6,-r*1.6,r*3.2,r*3.2);
 c.scale(.78,1.04);
 spark(c,0,0,r,tone,0,4,.093);
 c.restore();
}
function starlight(c:Ctx){
 const roll=rng(29123);
 c.save();c.globalCompositeOperation='lighter';
 for(let i=0;i<910;i++){
  const x=roll()*1920,y=roll()*1080,r=.3+1.8*roll()**9;
  if(Math.hypot(x-1425,y-479)<149||x>1100&&y>497&&y<820)continue;
  c.globalAlpha=.11+.45*roll();
  c.fillStyle=roll()>.42?'#928adc':'#ffd4ac';
  c.beginPath();c.arc(x,y,r,0,2*Math.PI);c.fill();
 }
 c.restore();
 [[183,212,8],[88,810,4],[823,132,12],[528,119,6],[696,881,6],[279,969,9],
 [1154,252,11],[1231,906,16],[1759,149,14],[1578,91,7],[1882,684,6],
 [1088,718,9],[927,261,8],[1092,80,6],[1891,297,5],[1478,1023,6]].forEach(([x,y,r])=>flare(c,x,y,r));
}
function type(c:Ctx){
 c.save();
 c.translate(525,536);c.rotate(-.12);
 c.textBaseline='middle';c.textAlign='center';
 c.save();
 c.transform(1,0,-.170,1,0,0);
 c.shadowColor='#13072f8e';const scale=c.canvas.width/1920; c.shadowBlur=21*scale;c.shadowOffsetY=7*scale;
 const palette=c.createLinearGradient(0,-267,0,267);
 palette.addColorStop(0,'#fffef2');palette.addColorStop(.43,'#fff6db');
 palette.addColorStop(.63,'#fff8f3');palette.addColorStop(1,'#ffe8c8');
 c.fillStyle=palette;c.strokeStyle=palette;c.lineWidth=2.2;c.lineJoin='round';
 function letter(ch:string,x:number,y:number,s:number){
  c.font='600 '+s+'px Page';
  c.strokeText(ch,x,y);c.fillText(ch,x,y);
 }
 letter('稳',-306,-131,247);letter('稳',-53,-129,243);letter('地',188,-110,205);
 letter('接',-170,133,248);letter('住',78,133,244);letter('你',323,126,249);
 c.restore();
 c.fillStyle='#ffe5ba';c.font='500 26px "Liberation Serif",serif';c.letterSpacing='12px';
 c.fillText('I’LL CATCH YOU',-83,-325);
 const tail=c.createLinearGradient(-422,0,281,0);
 tail.addColorStop(0,'#ffdaa700');tail.addColorStop(.17,'#ffdaa7da');tail.addColorStop(.45,'#fff7cc');tail.addColorStop(.83,'#ffdaa7ad');tail.addColorStop(1,'#ffdaa700');
 c.fillStyle=tail;c.fillRect(-422,-327,134,1.2);c.fillRect(108,-327,173,1.2);
 spark(c,113,-326,7,'#ffebc6',0,4,.34);
 spark(c,-295,-326,7,'#ffebc6',0,4,.34);
 c.restore();
}
function ribbon(c:Ctx){
 c.save();
 c.globalCompositeOperation='lighter';
 const arc=c.createLinearGradient(0,0,1357,0);
 arc.addColorStop(0,'#deb3ff00');arc.addColorStop(.28,'#ffdda695');arc.addColorStop(.67,'#fff4c8');arc.addColorStop(.76,'#f9c073');arc.addColorStop(1,'#ffbc5211');
 c.fillStyle=arc; c.shadowColor='#ffa642f4';c.shadowBlur=13*c.canvas.width/1920;
 c.beginPath();c.moveTo(-5,913);c.bezierCurveTo(379,1019,939,711,1258,807);c.bezierCurveTo(934,725,399,1024,-5,913);c.fill();
 c.strokeStyle=arc;c.lineWidth=1;c.beginPath();c.moveTo(34,962);c.bezierCurveTo(602,977,927,676,1238,790);c.stroke();
 c.strokeStyle='#ffe7af50';c.lineWidth=1;c.beginPath();c.moveTo(324,921);c.bezierCurveTo(659,851,917,883,1067,803);c.stroke();
 c.restore();
 flare(c,863,821,21,'#ffefba');
}

export function title(c:Ctx){
 const shade=c.createLinearGradient(0,0,1184,0);
 shade.addColorStop(0,'#08062eb8');
 shade.addColorStop(.40,'#0a092ab0');
 shade.addColorStop(.74,'#08062487');
 shade.addColorStop(1,'#120a2a00');
 c.fillStyle=shade;c.fillRect(0,0,1920,1080);
 starlight(c);ribbon(c);type(c);
 flare(c,1741,404,33,'#ffcc79');
 flare(c,1379,437,15,'#ffd696');
}
