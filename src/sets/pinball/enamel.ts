import * as T from 'three';
import {type Studio, type XY,type XYZ,mesh,group,weld,print,flat,paint,texture,PI,TAU,sin,cos,seed,box,cylinder,tube,ring} from '../vinyl/studio';
import {type Finishes,impact,HIT,step,facet} from './shared';

// The engraved chart and its cut-out share the instrument's local coordinates.
// Distances are those of the actual playfield, including the brass ferrule.
const X=-.18,Z=-1.16,bore=1.825;
const hues=['#ff528a','#5dbdff','#ffba36','#41ffe2'];
function chart(stations:XY[]) {
 return texture(1536,c=>{
  c.translate(500,500);c.scale(1000/9.6,1000/14);
  const ink=c.createLinearGradient(-3,-7,3,7);
  ['#072451','#194188','#123577','#181c59','#091737'].forEach((v,i)=>ink.addColorStop(i/4,v));
  c.fillStyle=ink;c.fillRect(-5,-7,10,14);
  const line=(width:number,tint:string)=>{c.lineWidth=width;c.strokeStyle=tint;c.stroke()};
  const arc=(x:number,y:number,r:number,w:number,tint:string,a=0,b=TAU)=>{
   c.beginPath();c.arc(x,y,r,a,b);line(w,tint);
  };
  const mist=(x:number,y:number,r:number,tint:string)=>{
   const v=c.createRadialGradient(x,y,0,x,y,r);
   v.addColorStop(0,tint);v.addColorStop(1,tint.slice(0,7)+'00');
   c.fillStyle=v;c.fillRect(x-r,y-r,r*2,r*2);
  };
  function star(x:number,z:number,r:number,a:number,hue:string){
   c.save();c.translate(x,z);c.rotate(a);c.beginPath();
   for(let i=0;i<8;i++){
    const f=i*PI/4,k=(i%2?.21:1)*r;
    c.lineTo(cos(f)*k,sin(f)*k*1.35);
   }
   c.closePath();c.fillStyle=hue;c.fill();c.restore();
  }
  // Pigment swirls, then fine parallels and meridians behind the markers.
  for(let j=0;j<33;j++){
   const t=j/32;
   mist(1.78-4.65*t+.42*sin(j*.77),-6.04+t*12,.74+1.03*seed(j+92),j<19?'#007fde25':'#694dcb23');
  }
  mist(.1,2.48,2.43,'#0f8ba08a');mist(-3.19,.5,3.1,'#1f096d9a');
  for(let k=-7;k<8;k++){
   c.beginPath();c.ellipse(X,Z,2.37+.744*Math.abs(k),7.97,.44*k,0,TAU);line(.009,'#6dbbff39');
  }
  for(let k=0;k<18;k++)arc(X,Z,2.08+.277*k,.008,'#9cdfe43e');
  for(let i=0;i<2400;i++){
   const x=seed(2*i+523)*9.5-4.75,z=seed(2*i+8592)*14-7,r=.004+.015*(seed(i+124)**5);
   c.fillStyle=i%8?'#beecff94':'#ffdc82c0';c.beginPath();c.arc(x,z,r,0,TAU);c.fill();
   if(i%37===0){mist(x,z,r*11,'#8debff4f');star(x,z,r*4,.22,'#fff1b0ef')}
  }
  // The four navigation lines arrive at the tangents of the instrument.
  for(const [j,[x,z]] of stations.entries()){
   const hue=hues[j],a=Math.atan2(z-Z,x-X);
   mist(x,z,1.7,hue+'6e');
   arc(x,z,1.019,.199,'#071231');arc(x,z,1.14,.016,hue);
   arc(x,z,.921,.018,'#ffcf85');arc(x,z,1.09,.015,'#b4925a');
   for(let h=0;h<48;h++){
    const b=TAU*h/48;
    arc(x,z,1.011,h%4?.04:.099,h%4?hue+'aa':'#fff0bb',b-.019,b+.019);
   }
   const dir=x>0?1:-1;
   c.save();c.translate(X,Z);c.rotate(a);
   for(const d of [-.39,-.3,.3,.39]){
    c.beginPath();c.moveTo(1.86,d);c.lineTo(Math.hypot(z-Z,x-X)-.98,d);line(.017,'#e7c27f');
   }
   c.restore();
   for(const r of [1.46,1.51,1.56]){
    arc(x,z,r,.014,'#ffce757a',a+.15*dir,a+.85);
   }
  }
  arc(X,Z,2.026,.06,'#081433');
  for(let j=0;j<120;j++){
   const a=TAU*j/120;
   arc(X,Z,2.004,j%5?.027:.125,j%5?'#95dadc':'#ffe886',a-.007,a+.007);
  }
  // Double-track route around a letter flying up the north/south axis.
  for(const side of [-1,1]){
   c.save();c.scale(side,1);
   for(let k=0;k<3;k++){
    const t=k*.084;
    c.beginPath();c.moveTo(.19+t,5.9);c.bezierCurveTo(1.5+t,4.48,2.64+t,2.53,1.41+t,1.79);
    c.bezierCurveTo(.99+t,1.43,.71+t,1.27,.43+t,.53);
    line(k===1?.041:.015,k===1?'#57ddebab':'#ffd887c4');
   }
   for(let k=0;k<2;k++){
    c.beginPath();c.moveTo(.35+.089*k,-6.54);c.quadraticCurveTo(.57+.16*k,-4.72,1.61+.084*k,-3.62);
    line(.017,'#ffdf8bd6');
   }
   c.restore();
  }
  for(const [z,r] of [[2.49,.75],[-4.78,.56]]){
   c.save(); c.translate(0,z);c.scale(r,r);
   arc(0,0,1,.022,'#f6c97d');arc(0,0,.887,.06,'#10184e');
   arc(0,0,.842,.02,'#66d5fa');mist(0,0,.96,'#009eae92');
   for(const d of [-1,1]){
    c.save();c.scale(d,1);c.beginPath();c.moveTo(0,-.78);c.lineTo(.61,.39);
    c.lineTo(.17,.245);c.lineTo(0,.61);c.closePath();
    c.fillStyle=d<0?'#fff0b0':'#dda260';c.fill();
    c.beginPath();c.moveTo(0,-.78);c.lineTo(.17,.245);c.lineTo(0,.61);
    c.fillStyle=d<0?'#aa693c':'#744457';c.fill();c.restore();
   }
   c.restore();
  }
  for(let j=0;j<3;j++)star(0,3.61+.28*j,.089-j*.013,0,'#fdd48b');
  for(const [x,y] of [[.81,1.47],[-.81,1.47],[-3.41,-5.44],[-3.68,-4.83],[1.47,4.69]]){
   star(x,y,.16,0,'#ffe5ac');star(x,y,.084,PI/4,'#ffdc85');
  }
 },2240);
}

export function makeEnamel(s:Studio,base:T.Group,m:Finishes,caps:XY[],times:number[][]){
 const g=group(base),navy=paint('#071637',.29,.46),rim=paint('#0f798f',.29,.34);
 const plate=new T.Shape([[-4.8,-7],[4.8,-7],[4.8,7],[-4.8,7],[-4.8,-7]].map(([x,y])=>new T.Vector2(x,y)));
 const well=new T.Path();well.absarc(X,-Z,bore,0,TAU,true);plate.holes.push(well);
 const geo=new T.ShapeGeometry(plate,96),p=geo.getAttribute('position'),uv=geo.getAttribute('uv');
 for(let i=0;i<p.count;i++)uv.setXY(i,p.getX(i)/9.6+.5,p.getY(i)/14+.5);
 const body=mesh(base,geo.rotateX(-PI/2),print(chart(caps),'#ffffff',.42),0,.002,0);
 body.castShadow=false;
 for(const d of [-1,1]){
  // Open-backed housing, leaving enough depth for all three pinions.
  box(g,navy,[4.844*d,-1.231,0],[.793,2.436,14.72],.103);
  box(g,navy,[0,-1.235,d*7.16],[9.38,2.431,.641],.089);
  box(g,s.brass,[4.88*d,-.391,0],[.83,.119,14.824],.053);
  box(g,rim,[4.88*d,-.874,0],[.82,.786,14.77],.12);
  box(g,s.gold,[5.147*d,.004,0],[.048,.095,14.2],.018,1);
  const x=4.658*d;
  box(g,navy,[x,.157,0],[.223,.371,13.974],.065);
  box(g,rim,[x,.188,0],[.237,.132,13.958],.042);
  box(g,s.gold,[x,.369,0],[.165,.143,13.973],.058);
  box(g,s.chrome,[x-d*.143,.342,0],[.077,.075,13.86],.027);
  for(let j=0;j<11;j++){
   const z=(j-5)*1.342;
   box(g,s.brass,[x,.238,z],[.279,.448,.159],.036,1);
   facet(s,g,[x,.471,z],.068);
  }
  box(g,s.brass,[0,-.223,7.31*d],[9.14,.088,.411],.038,1);
 }
 // A continuous brass fairway runs from the flipper to the launch curve.
 const wall:XY[]=[[-2.59,4.8],[-3.53,4.46],[-4.069,3.22],[-4.162,1.62],[-4.18,-2.63],[-4.05,-4.77],[-3.28,-6.08],[-1.84,-6.741],[-.21,-6.84],[2.3,-6.834]];
 for(const [k,h] of [.128,.233,.403].entries()){
  const rail=wall.map(([x,z])=>[x,h,z] as XYZ);
  tube(g,[rim,navy,s.gold][k],rail,[.106,.094,.066][k],132,12);
 }
 for(const [x,z] of wall.slice(1,-2)){
  cylinder(g,s.brass,[x,.235,z],.118,.474,20);facet(s,g,[x,.49,z],.074);
 }
 const ink=caps.map((p,i)=>flat(hues[i]));
 for(const [i,[x,z]] of caps.entries()){
  const a=Math.atan2(z-Z,x-X);
  // Flush jewels echo the colour of the station they point to.
  for(let k=-1;k<=1;k++){
   const theta=a+(k*.253),u=x+1.216*cos(theta),v=z+1.216*sin(theta);
   if(u>3.24||u< -4.09)continue;
   cylinder(g,s.brass,[u,.006,v],.091,.008,12);
   cylinder(g,ink[i],[u,.012,v],.064,.006,12);
  }
 }
 weld(g);
 return (b:number)=>ink.forEach((m,i)=>m.color.set(hues[i]).multiplyScalar(.23+1.5*impact(b,times[i],4)+.77*step(b,HIT[0][i],HIT[0][i]+.25)));
}
