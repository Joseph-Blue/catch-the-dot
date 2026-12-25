import {beatTime,hash,smooth,TAU} from '../../time';
import type {Ctx} from '../../art/draw';
import type {Studio} from '../vinyl/studio';

const {sin,cos}=Math;
const ignite=beatTime(365),release=beatTime(365.94),level=beatTime(368.93);

// A small vibration as the motor spools up, then one recoil and a damped
// oscillation in camera space. The driver has no state between frames.
export function kickCamera(s:Studio,t:number){
 if(t<ignite-.096||t>=level)return;
 const dt=t-release;
 const pre=smooth(ignite-.096,ignite+.12,t);
 const open=smooth(-.067,.03,dt);
 const settle=1-smooth(release+.14,level,t);
 const shake=(.35*pre*(1-open)+open*Math.exp(-1.84*Math.max(dt,0)))*settle;
 const kick=open*Math.exp(-6.8*Math.max(dt,0))*settle;
 const phi=dt*TAU;
 const x=shake*(.0054*sin(7.27*phi)+.0026*sin(11.49*phi+.74));
 const y=shake*(.0089*cos(8.2*phi+.75)+.0046*sin(12.01*phi))-.016*kick*cos(3.24*phi-.36);
 s.camera.rotateX(y);
 s.camera.rotateY(x);
 s.camera.rotateZ(.0048*shake*sin(4.66*phi+.48));
 s.camera.fov-=.24*pre*(1-open)+2.12*kick*cos(3.13*phi-.58);
 s.uniforms.rush.value+=.085*shake+.30*kick;
}

// Lay a broken fan of nib strokes around the frame. The tips are attached
// to the actual projected engine axis. Each group has a different ink load
// and breathing rate, but stays on the same angle throughout the shot.
const strokes=Array.from({length:98},(_,i)=>{
 const a=(i+.82*hash(i+55))*TAU/98;
 const cx=cos(a),cy=sin(a),d=1.028/Math.max(Math.abs(cx),Math.abs(cy));
 return {x:960*(1+cx*d),y:540*(1+cy*d),size:hash(i+41),seed:hash(112+i),
  ink:hash(718+i),adjacent:i%4===1||i%7===0};
});

export function speedLines(c:Ctx,t:number,x:number,y:number){
 if(t<ignite-.096||t>=level)return;
 const dt=t-release;
 const blast=smooth(-.085,.056,dt);
 const pressure=(.36*smooth(ignite-.096,ignite+.092,t)+.64*blast)*(1-smooth(.23,level-release,dt));
 const impulse=blast*(1-smooth(.092,.48,dt));
 c.save();
 for(const [i,n] of strokes.entries()){
   const dx=n.x-x,dy=n.y-y,len=Math.hypot(dx,dy);
   const beat=sin(dt*(14.2+13*n.ink)+TAU*n.seed);
   const tooth=i%6===0;
   const reach=(.105+n.size*.206+(tooth?.108:.018)+beat*.047+.041*impulse)*pressure;
   const width=(tooth?13+n.ink*13:1.12+8*n.ink**3)*(.61+.44*impulse+.18*beat);
   // A clear arc over the cockpit, even when the camera dips under the ship.
   const protect=1-.64*(1-smooth(0,359,Math.abs(n.x-x)))*(1-smooth(0,245,n.y));
   const span=reach*len*protect;
   if(span<13)continue;
   c.save();
   c.translate(n.x,n.y);
   c.rotate(Math.atan2(dy,dx));
   function nib(h:number,w:number,o:number,color:string,alpha:number){
     c.fillStyle=color;
     c.globalAlpha=alpha*pressure;
     c.beginPath();c.moveTo(0,o-w*.54);c.lineTo(-h,o*(1-h/len));
     c.lineTo(0,o+w*.46);c.closePath();c.fill();
   }
   nib(span*1.035,width+2.3,1.9,'#081467',tooth?.69:.49);
   nib(span,width,0,tooth&&i%12===0?'#ffe358':n.ink>.21?'#fffbe7':'#c6fdff',.85+.12*impulse);
   if(n.adjacent||tooth){
     nib(span*.81,width*.29+1,width*.76+4,'#fffef4',.89);
     nib(span*.62,1.95,-width*.58-4,'#fffae7',.63);
   }
   c.restore();
 }
 c.restore();
}
