import {font} from '../../art/draw';
import {smooth,lerp,ramp} from '../../time';
import type {FrameState} from '../../types';
import {clauses} from '../defense/copy';
import {makeHolo} from '../defense/holo';
import {Studio, group, box, cylinder, ring, dome, weld, flat} from '../vinyl/studio';

const headlines=['充分证据','严格来说','几个维度','落地记录','掉下去了','短暂的','完全合理','回避','行为动机','防御性文本','无法证实','如何定义','不过'];

// A strip of registered pages on each roll. The line width and cap height
// compensate for the paper stretching from 1:1 in UV to 1:1.77 in the press.
export function defensePrint(c:CanvasRenderingContext2D,n:number,ink:string,mark:string,paper:string){
  const text=clauses[n];
  c.save();
  c.translate(500,441);
  c.scale(1,2.035/3.61);
  c.strokeStyle=mark;c.lineWidth=9;
  c.beginPath();c.roundRect(-323,-485,646,970,21);c.stroke();
  c.fillStyle=mark;
  c.beginPath();c.roundRect(-323,-485,646,158,[21,21,0,0]);c.fill();
  c.fillStyle=paper;c.textBaseline='middle';c.textAlign='center';
  c.font=font(86,'mono');c.fillText(String(n+1).padStart(2,'0'),-244,-403);
  c.fillRect(-166,-458,6,100);
  c.font=font(112);c.fillText(headlines[n],77,-413,420);
  const rows:string[]=[];
  for(const ch of text){
    if(!rows.length||rows.at(-1)!.length>=8&&!/[。，」]/u.test(ch))rows.push('');
    rows[rows.length-1]+=ch;
  }
  const dy=Math.min(105,762/rows.length);
  const size=Math.min(74,dy*.9);
  c.font=font(size);c.textAlign='left';c.fillStyle=ink;
  rows.forEach((line,i)=>c.fillText(line,-290,79+(i-(rows.length-1)/2)*dy,595));
  c.restore();
}

// Integral of a linear braking ramp. Pay back the lost travel before the
// first circular gate so the physical belt, roller phase and ball stay in sync.
export function pressBeat(b:number){
  if(b<=446.74||b>=451.4)return b;
  const ease=(a:number,end:number)=>{
    const r=ramp(a,end,b);
    return r*r*(end-a)*.5+Math.max(0,b-end);
  };
  return b-ease(446.74,447.26)+ease(448.02,448.62)+1.32*smooth(448.45,451.4,b);
}

export function flyingPress(s:Studio){
  const rig=group(s.world);
  const first=makeHolo(rig,{lines:['不再对此进行','不必要的展开。'],focus:'不必要',id:'13',tone:'cyan'});
  const again=makeHolo(rig,{lines:['不过，有一点我仍然','认为有必要澄清。'],focus:'不过',id:'13',tone:'amber'});
  const chassis=group(rig);
  const lamp=flat('#78fbff');
  // Twin thrusters flank a gimballed projector. The socket stays exactly at
  // the apex of the beam through both the pitch-over and the climb.
  box(chassis,s.ultramarine,[0,-.116,0],[.91,.156,.31],.07);
  box(chassis,s.gold,[0,-.117,.148],[.78,.036,.025],.01);
  cylinder(chassis,s.ebony,[0,-.103,0],.202,.181,30);
  ring(chassis,s.chrome,[0,-.053,0],.19,.027,32,6);
  cylinder(chassis,lamp,[0,-.028,0],.158,.041,30);
  dome(chassis,lamp,[0,-.026,0],.105,22).scale.y=.46;
  ring(chassis,s.chrome,[0,-.19,0],.173,.014,28,6);
  cylinder(chassis,s.ultramarine,[0,-.192,0],.161,.022,28);
  for(let i=0;i<5;i++)box(chassis,lamp,[(i-2)*.046,-.206,0],[.022,.016,.18-.027*Math.abs(i-2)],.005,1);
  for(const d of [-1,1]){
    const x=d*.418;
    box(chassis,lamp,[d*.288,-.113,.173],[.143,.032,.021],.007,1);
    cylinder(chassis,s.chrome,[x,-.102,0],.136,.156,22);
    ring(chassis,s.lacquer,[x,-.059,0],.134,.018,28,6);
    cylinder(chassis,s.ebony,[x,-.211,0],.102,.065,22);
    cylinder(chassis,lamp,[x,-.242,0],.076,.025,22);
    dome(chassis,s.canary,[x,-.016,0],.103,22).scale.y=.55;
  }
  weld(chassis);
  return (f:FrameState)=>{
    const b=f.beat;
    rig.visible=b>442.8&&b<454;
    if(!rig.visible)return;
    const arrival=smooth(442.8,444.05,b);
    const grow=smooth(444,445.87,b),swing=smooth(447.33,448.23,b);
    const lift=smooth(448.34,451.76,b),dive=smooth(452.98,454,b);
    const turn=smooth(448.04,452.63,b);
    const fall=smooth(446.88,447.55,b);
    const width=lerp(2.58+grow*1.9-.88*fall,3.68-.34*turn,swing);
    const a=lerp(-1.3,.19-.36*turn,swing);
    const yaw=lerp(.125,-.34+.72*turn,swing);
    const bank=lerp(.32-.46*grow,-.068+.158*turn,swing);
    rig.rotation.set(a,yaw,bank);
    const h=lerp(first.height,again.height,swing);
    const glide=smooth(448.91,449.95,b)-smooth(449.86,450.79,b);
    const hop=smooth(449.65,450.5,b)-smooth(450.75,451.7,b);
    rig.position.set(
      -.14+.13*Math.sin((b-444)*1.21)-1.67*(1-arrival)-.63*dive-.78*swing-.27*turn+.44*glide,
      lerp(1.51+1.27*grow-.4*fall,2.72+.89*lift+.084*hop,swing)+1.12*(1-arrival)+.87*dive,
      lerp(-1.71,-1.09+.97*turn,swing)-4.5*(1-arrival)+4.8*dive);
    chassis.position.y=-(h*.5+.095)*width;
    first.root.scale.setScalar(width);
    again.root.scale.setScalar(width);
    lamp.color.set(swing<.6?'#78fbff':'#ffdf64');
    first.update(f,smooth(443.91,444.23,b)-smooth(447.24,447.51,b));
    again.update(f,smooth(448.08,448.42,b)-smooth(452.94,453.33,b));
  };
}
