import * as T from 'three';
import {type Studio,type XYZ,group,paint,flat,mesh,box,cylinder,dome,tube,weld,range,sin,cos,PI} from '../vinyl/studio';
import {type Finishes,step,halo} from './shared';

// A two-level horseshoe at the head of the school table. Both the moving bead
// and the sweep of every rail use the same arc-length parametrised centreline.
function spline(pts:XYZ[]){
 const c=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
 c.arcLengthDivisions=720;
 return c;
}
const elbow=spline([[3.77,.342,-4.78],[3.768,.345,-4.877],[3.704,.353,-5.09],[3.34,.368,-5.83],[2.82,.363,-6.193],[2.58,.362,-6.26]]);
const flatway=spline([[2.58,.362,-6.26],[2.23,.362,-6.327],[1.34,.362,-6.417],[.36,.362,-6.44]]);
const fly=spline([
 [.36,.362,-6.44],[-.733,.362,-6.411],[-1.487,.371,-6.278],
 [-2.068,.561,-6.117],[-2.728,1.039,-5.956],[-3.426,1.426,-5.708],
 [-3.764,1.547,-4.953],[-3.385,1.429,-4.266],[-2.654,1.131,-4.125],
 [-1.873,.785,-4.431],[-1.229,.517,-4.529],[-.938,.363,-4.068],
 [-1.119,.35,-3.457],[-1.497,.352,-2.88],
]);
function onRamp(b:number){
 const u=range(b,283.91,285.1);
 // A short magnetic booster builds speed out of the crossover. Let the ball
 // coast a little at the high bank, then speed up through the descent.
 return u-.364*u*(1-u)**4+.024*sin(2*PI*u)*sin(PI*u);
}
export function climb(b:number):XYZ{
 if(b<283.37){
  const t=range(b,282.509,283.37);
  // Match the fast spring launch, brake through the outside turn, and
  // meet the floor comb at its entry speed.
  const u=t+t*(1-t)*(.757-.943*t)+.648*t*(1-t)**12;
  return elbow.getPointAt(u).toArray();
 }
 if(b<283.91){
  const t=range(b,283.37,283.91);
  return flatway.getPointAt(t*(.677+.323*t)).toArray();
 }
 return fly.getPointAt(onRamp(b)).toArray();
}

const up=new T.Vector3(0,1,0);
function pose(t:number){
 const p=fly.getPointAt(t),dir=fly.getTangentAt(t);
 const bank=-.36*step(t,.30,.456)*(1-step(t,.516,.66))+.148*step(t,.665,.797);
 const wing=new T.Vector3().crossVectors(up,dir).normalize().applyAxisAngle(dir,bank);
 const top=new T.Vector3().crossVectors(dir,wing);
 const at=(side:number,h:number)=>p.clone().addScaledVector(wing,side).addScaledVector(top,h);
 const axis=new T.Matrix4().makeBasis(wing,top,dir).setPosition(p);
 return {p,dir,wing,top,at,axis};
}
export function makeFlyover(s:Studio,base:T.Group,m:Finishes,glow:T.Texture){
 const unit=group(base);unit.name='Flyover';
 const frame=group(unit),gilt=paint('#fcb656',.26,.77),navy=paint('#09193e',.29,.34);
 const casing=paint('#07718d',.32,.42),trim=flat('#24dbef');
 const begin=.234,end=.872;
 const point=(j:number,n:number)=>begin+(end-begin)*j/n;
 const support=(u:number)=>{
  const {at}=pose(u),v=at(0,-.503);
  const height=v.y;
  if(height<.12)return;
  const stanchion=group(frame,v.x,0,v.z);
  cylinder(stanchion,navy,[0,height*.5,0],.12,height+.039,12);
  cylinder(stanchion,s.steel,[0,.079,0],.195,.148,8);
  cylinder(stanchion,gilt,[0,.165,0],.165,.035,16);
  cylinder(stanchion,trim,[0,height-.076,0],.133,.046,16);
  for(let j=0;j<3;j++){
   const a=2*PI*j/3;
   cylinder(stanchion,s.chrome,[.118*sin(a),height*.5,.118*cos(a)],.033,height*.87,8);
  }
  dome(stanchion,s.steel,[0,height,0],.123,12);
 };
 // The two chrome runners cradle the sphere. The taller cyan side rails
 // bank over the brass backstop, held in place by ribbed aquamarine ties.
 for(const d of [-1,1]){
  for(const [side,h,r,metal] of [
   [.205,-.306,.041,s.chrome],[.39,-.167,.046,s.steel],[.405,-.118,.023,trim],
   [.384,-.311,.046,casing],[.34,-.385,.026,gilt]
  ] as const){
   const samples=Array.from({length:81},(_,j)=>pose(point(j,80)).at(side*d,h).toArray());
   tube(frame,metal,samples,r,126,10);
  }
 }
 const deck=new T.BufferGeometry();
 const coords=[],indices=[];
 for(let j=0;j<=64;j++){
  const {at}=pose(point(j,64));
  for(const d of [-1,1])coords.push(...at(.364*d,-.372).toArray());
  const q=j*2;
  if(j<64)indices.push(q,q+2,q+1,q+2,q+3,q+1);
 }
 deck.setAttribute('position',new T.Float32BufferAttribute(coords,3));deck.setIndex(indices);deck.computeVertexNormals();
 const acrylic=new T.MeshStandardMaterial({color:'#4cacfb',transparent:true,opacity:.34,metalness:.33,roughness:.18,depthWrite:false,side:T.DoubleSide});
 const panel=mesh(unit,deck,acrylic);panel.castShadow=false;
 const count=22;
 const lamps=new T.InstancedMesh(new T.BoxGeometry(.062,.022,.136),flat('#ffffff'),2*count);
 const mat=new T.Matrix4();
 unit.add(lamps);
 for(let j=0;j<count;j++){
  const u=point(j,count-1),p=pose(u);
  const tie=group(frame);tie.applyMatrix4(p.axis);
  box(tie,navy,[0,-.424,0],[.917,.073,.106],.018,1);
  box(tie,j%3?s.steel:gilt,[0,-.388,0],[.774,.052,.081],.018,1);
  for(const d of [-1,1]){
   const x=d*.408;
   box(tie,j%3?casing:gilt,[x,-.266,0],[.093,.338,.092],.022,1);
   cylinder(tie,s.chrome,[x,-.122,0],.055,.068,8);
   const lug=box(tie,j%3?m.lamp:m.gold,[.043*d,-.351,.006],[.11,.016,.034],.003,1);
   lug.rotation.y=d*.54;
   lamps.setMatrixAt(2*j+Number(d>0),mat.makeTranslation(x,-.087,0).premultiply(p.axis));
  }
  if(j===3||j===7||j===11||j===15||j===18)support(u);
 }
 // A flush, interrupted launch comb leaves all three brass gates free to rise.
 const dashN=13;
 const comb=new T.InstancedMesh(new T.BoxGeometry(.174,.009,.065),flat('#ffffff'),dashN*2);
 unit.add(comb);
 for(let j=0;j<dashN;j++){
  const t=j/(dashN-1),x=2.067-3.52*t,z=-6.355-.081*sin(PI*t)+.066*t*t*t;
  for(const d of [-1,1]){
   const px=x+.016*sin(PI*t),pz=z+d*.073;
   box(frame,navy,[px,.008,pz],[.213,.008,.10],.005,1).rotation.y=-d*.989;
   comb.setMatrixAt(j*2+Number(d>0),mat.makeRotationY(-d*.989).setPosition(px,.016,pz));
  }
 }
 weld(frame);
 const glowPt=halo(unit,glow,-3.27,1.09,-5.116,'#33ceff',2.72,.12);
 const ice=new T.Color('#4bdfff'),aurora=new T.Color('#ffdf86'),off=new T.Color('#215387'),col=new T.Color();
 return (b:number)=>{
  const run=onRamp(b);
  const active=step(b,283.37,283.65)*(1-step(b,285.1,285.31));
  glowPt.material.opacity=.056+.49*active*Math.exp(-(((run-.48)*6)**2));
  for(const [o,n] of [[lamps,count],[comb,dashN]] as const){
   for(let i=0;i<n;i++){
    const t=i/(n-1),dt=o===lamps?run-point(i,n-1):range(b,283.48,284.21)-t;
    const voltage=.18+.13*sin(t*12+b*6.28)+active*.71*Math.exp(-dt*dt*39);
    col.copy(off).lerp(ice,voltage).lerp(aurora,active*Math.exp(-dt*dt*372));
    o.setColorAt(2*i,col);o.setColorAt(2*i+1,col);
   }
   o.instanceColor!.needsUpdate=true;
  }
 };
}
