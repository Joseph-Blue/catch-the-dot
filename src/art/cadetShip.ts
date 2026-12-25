import * as T from 'three';
import type {FrameState} from '../types';
import {hash,frac,smooth} from '../time';
import {line,spark} from './draw';

const W=334,H=155;
const {sin,cos,PI,sqrt,max,min}=Math;
type Ctx=CanvasRenderingContext2D;

// A small flight instrument embedded in the scoreboard. The camera is
// independent of the main dolly. A local depth buffer keeps both views in
// focus without reserving another browser GL context.
function firmament(c:Ctx,b:number,hit:number,progress:number){
 const k=b-280;
 const grad=c.createLinearGradient(0,0,0,H);
 grad.addColorStop(0,'#060f2c');grad.addColorStop(.62,'#17275f');grad.addColorStop(1,'#101839');
 c.fillStyle=grad;c.fillRect(0,0,W,H);
 const glow=c.createRadialGradient(177,74,2,177,74,128);
 glow.addColorStop(0,'#148abc');glow.addColorStop(.62,'#1468a848');glow.addColorStop(1,'#46209500');
 c.fillStyle=glow;c.fillRect(0,0,W,H);
 for(let i=0;i<94;i++){
  const depth=.23+.77*hash(i+13.72);
  const t=frac(hash(i+923)-k*depth*.138);
  const x=t*388-28,y=frac(hash(2831+i)+k*depth*.062)*187-17;
  const length=(.8+3.64*depth**4)*(1+.93*hit+.5*progress);
  line(c,x,y,x+length,y-length*.19,i%3?'#93dcff97':'#fff3cad4',.45+.83*depth*depth);
  if(i%19===2)spark(c,x,y,1.9+1.17*sin(k*3+i),'#ffeac0');
 }
 // A broken orbit and pitch graduations on the instrument glass.
 c.strokeStyle='#82e8fc54';c.lineWidth=1;
 for(let i=0;i<4;i++){
  const a=i*PI*.5+k*.066;
  c.beginPath();c.ellipse(167,78,99,66,-.089,a+.197,a+1.51);c.stroke();
 }
 for(const d of [-1,1]){
  const x=167+d*151;
  for(let j=-4;j<=4;j++){
   const y=77.5+12*j;
   line(c,x,y,x-d*(j===0?17:j%2?5:9),y,j===0?'#fffbc0':'#7edff499',j===0?2:1);
  }
 }
}
type Point=[number,number,number];
type Finish=[number,number,number,number,number?];
const shell:Finish=[245,244,223,.48],rim:Finish=[173,206,242,.8];
const night:Finish=[21,32,61,.45],sapphire:Finish=[21,63,159,.38];
const vermilion:Finish=[237,43,26,.5],shadow:Finish=[147,25,39,.41];
const brass:Finish=[249,170,56,.8],pilot:Finish=[244,47,19,.33];
const cyan:Finish=[59,220,255,.2,1.14],glass:Finish=[14,163,206,.73];

function trainingGlider(){
 const points:T.Vector3[]=[],normals:T.Vector3[]=[];
 const triangles:[number,number,number,Finish,boolean][]=[];
 function add(g:T.BufferGeometry,color:Finish,paper=false){
  if(!g.attributes.normal)g.computeVertexNormals();
  const start=points.length,p=g.attributes.position,n=g.attributes.normal;
  for(let i=0;i<p.count;i++){
   points.push(new T.Vector3().fromBufferAttribute(p,i));
   normals.push(new T.Vector3().fromBufferAttribute(n,i));
  }
  const idx=(i:number)=>start+(g.index?g.index.getX(i):i);
  for(let i=0;i<(g.index?.count??p.count);i+=3)triangles.push([idx(i),idx(i+1),idx(i+2),color,paper]);
  g.dispose();
 }
 const facet=(color:Finish,...p:Point[])=>{
  const v:number[]=[];
  for(let i=1;i<p.length-1;i++)v.push(...p[0],...p[i],...p[i+1]);
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));add(g,color,true);
 };
 const oval=(color:Finish,p:Point,r:Point,n=24)=>add(new T.SphereGeometry(1,n,n/2).scale(...r).translate(...p),color);
 const barrel=(color:Finish,from:number,to:number,r0:number,r1:number,y:number,z:number,h=1)=>
  add(new T.CylinderGeometry(r1,r0,to-from,20).rotateZ(-PI/2).scale(1,h,1).translate((from+to)*.5,y,z),color);

 // Central crease, recessed fuselage and the two folded delta wings.
 barrel(night,-76,23,11,23,0,0,.72);
 barrel(sapphire,22,84,23,8,0,0,.72);
 barrel(brass,83,89,8.2,7.2,0,0,.75);
 barrel(vermilion,89,126,7.2,.37,0,0,.76);
 for(const d of [-1,1]){
  const root:Point=[-66,4,d*13],nose:Point=[110,1,0],tip:Point=[-78,8,d*83];
  const trailing:Point=[-44,1,d*44],crease:Point=[-31,9,d*18];
  facet(sapphire,root,[-37,-12,d*37],tip,nose);
  facet(rim,root,trailing,tip);
  facet(shell,nose,tip,crease);
  facet(rim,nose,crease,root);
  facet(shadow,tip,[-45,1,d*44],crease);
  facet(vermilion,tip,[-65,9,d*68],[-40,7,d*50],[82,3,d*12]);
  facet(brass,tip,nose,[-64,8.6,d*72]);
  facet(vermilion,[-64,8,d*76],[-86,27,d*81],tip,[-44,6,d*67]);
  facet(shell,[-65,13,d*77],[-81,22,d*80],[-74,13,d*79]);
  // Rudder and starboard nacelles, with separately spun rims.
  const z=d*35;
  barrel(night,-78,-25,9.8,11.5,1,z);
  barrel(brass,-78,-73,10.6,10.89,1,z);
  barrel(rim,-70,-53,11.16,11.54,1,z);
  barrel(vermilion,-59,-44,12,11.88,1,z);
  barrel(sapphire,-50,-29,11.89,11.6,1,z);
  barrel(shell,-32,-11,11.98,10.44,1,z);
  barrel(brass,-11,-7,10.93,9.94,1,z);
  barrel(vermilion,-7,9,9.94,2.2,1,z);
  oval(cyan,[8,1,z],[4,3,3],12);
  oval(cyan,[-78,1,z],[3,8,8],16);
  facet(vermilion,[-65,9,z],[-80,39,z+d*8],[-64,37,z+d*7],[-24,9,z]);
  facet(brass,[-71,20,z+d*3.25],[-55,21,z+d*3.25],[-45,15,z+d*1.7],[-68,15,z+d*1.7]);
  facet(shell,[-80,39,z+d*8],[-64,37,z+d*7],[-58,32,z+d*6],[-77,34,z+d*7]);
  // A folded strip runs along the leading edge of the white paper.
  facet(vermilion,[113,1.4,0],[-78,8.5,d*83],[-71,8.78,d*72],[104,2.5,0]);
  facet(brass,[96,3,d],[-59,9.4,d*66],[-55,9.5,d*61],[94,3,0]);
  // Forward porcelain fairing and paired cabin ports.
  facet(shell,[107,2,0],[43,16,d*6],[33,8,d*19],[88,3,d*7]);
  facet(brass,[92,5,d*7],[32,9,d*20],[29,7,d*22],[82,2,d*10]);
  for(let j=0;j<3;j++){
   const port:Point=[48+9*j,12-j*1.6,d*(10-1.2*j)];
   oval(night,port,[3.9,2.1,3],10);
   oval(cyan,[port[0],port[1]+1.2,port[2]],[2.6,1.5,1.86],10);
  }
  // A four-point enamel postmark on the outer fold.
  for(let j=0;j<8;j++){
   const emblem=(j:number):Point=>[-38+(j%2?3:9)*cos(PI*j*.25),9.2,d*(52+(j%2?3:8)*sin(PI*j*.25))];
   facet(vermilion,[-38,9.2,d*52],emblem(j),emblem(j+1));
  }
 }
 // Porcelain collar, pilot's brass seal and the blue observation blister.
 oval(night,[8,10,0],[41,12,27]);
 oval(brass,[10,12,0],[39,12,27.2]);
 oval(glass,[11,15,0],[36,15,26]);
 oval(sapphire,[9,20,0],[30,10,24]);
 oval(pilot,[10,34,0],[23,23,23],32);
 return {points,normals,triangles};
}

const resolution=2;
function instrument(){
 const {points,normals,triangles}=trainingGlider();
 const w=W*resolution,h=H*resolution;
 const canvas=new OffscreenCanvas(w,h),ctx=canvas.getContext('2d')!;
 const data=ctx.createImageData(w,h),pixels=data.data,zbuffer=new Float32Array(w*h);
 const coords=points.map(()=>new T.Vector3()),n=normals.map(()=>new T.Vector3());
 const attitude=new T.Euler(),pose=new T.Matrix4();
 const jets=[new T.Vector3(),new T.Vector3()],orb=new T.Vector3(),shine=orb.clone();
 function frame(c:Ctx,b:number,hit:number,progress:number){
  const k=b-280;
  const heading=-.569-.116*cos(.43*k),pitch=.259+.083*sin(.702*k)+.023*progress;
  const bank=.637+.134*sin(.765*k+.24);
  pose.makeRotationFromEuler(attitude.set(bank,heading,pitch,'ZXY'));
  const zoom=.951+.023*cos(.434*k)+.031*sin(.84*k);
  const x=171+4.2*sin(.631*k)+2.43*hit,y=85.4+3.3*cos(.7*k)-1.4*progress;
  const place=(v:T.Vector3)=>{
   v.applyMatrix4(pose);const factor=zoom*520/(520-v.z);
   v.x=x+v.x*factor;v.y=y-v.y*factor;return v;
  };
  for(let i=0;i<points.length;i++){
   const v=place(coords[i].copy(points[i]));
   // Keep 1/w and n/w for perspective-correct depth and shading.
   v.x*=resolution;v.y*=resolution;v.z=520/(520-v.z);
   n[i].copy(normals[i]).applyMatrix4(pose).multiplyScalar(v.z);
  }
  for(let i=0;i<2;i++){
   const jet=place(jets[i].set(-78,1,(i*2-1)*35));
   const length=(32+hit*16+progress*12)*(1+.15*cos(k*19+i*3));
   c.save();c.translate(jet.x,jet.y);c.rotate(-pitch);c.scale(length,12);
   const torch=c.createRadialGradient(0,0,0,0,0,1);
   torch.addColorStop(0,'#f8ffff');torch.addColorStop(.41,'#68ffffe5');torch.addColorStop(.73,'#368effa0');torch.addColorStop(1,'#1051fd00');
   c.fillStyle=torch;c.fillRect(-1,-1,1.24,2);c.restore();
  }
  zbuffer.fill(-Infinity);pixels.fill(0);
  const blink=smooth(.024,.16,Math.abs(frac(.252*k+.095)-.5)*3.97);
  const gaze=.119+.088*sin(k*1.065);
  for(const [ia,ib,ic,material,paper] of triangles){
   const a=coords[ia],b=coords[ib],d=coords[ic],na=n[ia],nb=n[ib],nc=n[ic];
   const ax=b.x-a.x,ay=b.y-a.y,bx=d.x-a.x,by=d.y-a.y;
   const det=ax*by-ay*bx;
   if((!paper&&det>0)||Math.abs(det)<.0001)continue;
   const u0=by/det,u1=-bx/det,v0=-ay/det,v1=ax/det;
   const x0=max(0,Math.ceil(min(a.x,b.x,d.x)-.5)),x1=min(w-1,Math.floor(max(a.x,b.x,d.x)-.5));
   const y0=max(0,Math.ceil(min(a.y,b.y,d.y)-.5)),y1=min(h-1,Math.floor(max(a.y,b.y,d.y)-.5));
   const [red,green,blue,specular,lit=0]=material;
   for(let row=y0;row<=y1;row++){
    const dy=row+.5-a.y;
    for(let col=x0;col<=x1;col++){
     const dx=col+.5-a.x;
     const u=dx*u0+dy*u1,v=dx*v0+dy*v1,q=1-u-v;
     if(u<0||v<0||q<0)continue;
     const idx=row*w+col;
     const z=a.z*q+b.z*u+d.z*v;
     if(zbuffer[idx]>=z)continue;
     zbuffer[idx]=z;
     let nx=na.x*q+nb.x*u+nc.x*v,ny=na.y*q+nb.y*u+nc.y*v,nz=na.z*q+nb.z*u+nc.z*v;
     const inv=(nz>=0?1:-1)/sqrt(max(.0001,nx*nx+ny*ny+nz*nz));
     nx*=inv;ny*=inv;nz*=inv;
     const key=max(0,.79*ny-.38*nx+.476*nz);
     const spec=max(0,.456*ny-.216*nx+.863*nz);
     const reflection=max(0,ny*.631+nx*.241+nz*.737);
     const glint=specular*(229*sq8(sq8(spec))+106*sq8(reflection));
     const val=.47+key*.58+lit;
     const edge=1-nz,silver=edge*edge*50;
     let r=val*red+glint+silver,g=val*green+glint+silver*1.28,bv=val*blue+glint+silver*1.64+16*(1-key);
     if(material===pilot){
      const gleam=189*sq8(sq8(max(0,-.447*nx+.566*ny+.693*nz)))+43*sq8(max(0,-.62*nx+.422*ny+.648*nz));
      r+=gleam+35*(1-ny);g+=gleam;bv+=gleam+9*(1-ny);
      const ex=nx-gaze,sy=ex<0?-1:1;
      const px=ex-sy*.322,py=ny-.04-sy*.026;
      const ry=.042+.223*blink+.026*hit;
      const oval=(px/.219)**2+(py/ry)**2;
      if(oval<1&&nz>.45){
       const lamp=(px+.052)**2+(py-.084*blink)**2;
       const star=(px-.086)**2+(py+.089*blink)**2;
       const light=(lamp<.0048?245:star<.0012?188:0)*blink;
       r=14+light;g=10+light;bv=26+light;
      }
     }
     const j=idx*4;pixels[j]=r;pixels[j+1]=g;pixels[j+2]=bv;pixels[j+3]=255;
    }
   }
  }
  ctx.putImageData(data,0,0);c.drawImage(canvas,0,0,W,H);
  place(orb.set(10,34,0));const R=zoom*520/(520-orb.z)*27.75;
  const gloss=c.createRadialGradient(orb.x,orb.y,0,orb.x,orb.y,R);
  gloss.addColorStop(0,'#9cfcff00');gloss.addColorStop(.59,'#9cfcff00');
  gloss.addColorStop(.91,'#7fd8ff26');gloss.addColorStop(.99,'#bdf3fc84');gloss.addColorStop(1,'#f4ffff');
  c.beginPath();c.arc(orb.x,orb.y,R,PI*.87,PI*2.19);
  c.fillStyle=gloss;c.fill();c.strokeStyle='#eaffffbd';c.lineWidth=.94;c.stroke();
  c.beginPath();c.arc(orb.x,orb.y,R-2.5,PI*1.12,PI*1.36);
  c.strokeStyle='#fffedb';c.lineWidth=2.67;c.lineCap='round';c.stroke();
  place(shine.set(89,4,3));
  spark(c,shine.x,shine.y,1.5+6.5*hit,'#fffac1',.41*hit);
 }
 return frame;
}
function sq8(x:number){const a=x*x,b=a*a;return b*b}
let model:ReturnType<typeof instrument>|null=null;

export function cadetShip(c:Ctx,f:FrameState,hit=0,progress=0){
 c.save();
 c.beginPath();c.rect(0,0,W,H);c.clip();
 firmament(c,f.beat,hit,progress);
 (model??=instrument())(c,f.beat,hit,progress);
 c.restore();
}
