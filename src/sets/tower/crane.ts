import * as T from 'three';
import {XYZ,group,box,mesh,cylinder,ring,dome,weld,PI,TAU,cos,sin,V} from '../vinyl/studio';
import {clamp} from '../../time';
import {Paints,BASE,bar,strut} from './world';
const X=4.83,level=7.36;
export function crane(parent:T.Group,m:Paints,mirror=false,relay=false){
 const base=group(parent),rig=group(base,X,0,0);
 const prime=mirror?m.orange:m.canary;
 for(const a of [-1,1]){
  for(const d of [-1,1]){
   box(rig,prime,[.435*a,(BASE+level)*.5,d*.43],[.134,level-BASE,.134],.017,1);
   for(let i=0;i<15;i++){
    const y=BASE+i*1.27;
    if(a===1){
     strut(rig,prime,[(i%2?-.435:.435),y,d*.43],[i%2?.435:-.435,y+1.27,d*.43],.094,.081);
     box(rig,prime,[0,y,d*.43],[.853,.099,.128],0)
    }else{
     strut(rig,prime,[d*.43,y,i%2?-.43:.43],[d*.43,y+1.27,i%2?.43:-.43],.093,.09);
     box(rig,prime,[d*.43,y,0],[.117,.099,.83],0);
    }
   }
  }
 }
 for(let i=0;i<18;i++)box(rig,m.steel,[-.09,level-.47-i*.29,.537],[.373,.042,.042],0);
 for(const a of [-1,1]){
  box(rig,m.steel,[a*.176-.09,level-2.96,.511],[.051,5.15,.051],0);
 }
 for(const z of [-.35,.35]){
  for(const y of [level+.44,level-.05])box(rig,prime,[-2.921,y,z],[11.773,.114,.104],.013,1);
  for(let i=0;i<28;i++){
   const x=-8.79+.419*i;
   strut(rig,prime,[x,level+(i%2?.417:-.019),z],[x+.419,level+(i%2?-.019:.417),z],.082,.097)
  }
  for(let i=0;i<14;i++)box(rig,prime,[-8.79+.838*i,level-.052,0],[.094,.114,.68],0);
  strut(rig,prime,[-.48,level,z],[0,level+2.777,z],.143,.128);
  strut(rig,prime,[.47,level,z],[0,level+2.777,z],.141,.129);
  for(const x of [-8.5,-4.71,2.647])bar(rig,m.black,[0,level+2.66,z],[x,level+.45,z],.032);
 }
 for(let i=0;i<3;i++)box(rig,i===1?m.orange:m.cream,[2.273+i*.27,level-.381,0],[.254,.602,.801],.041,1);
 box(rig,prime,[-.647,level-.777,0],[1.038,1.314,1.17],.151,2);
 box(rig,m.blueGlass,[-.691,level-.745,0],[1.075,.981,1.205],.111,1);
 box(rig,prime,[-.9,level-.745,.605],[.075,.992,.064],0);
 box(rig,m.black,[-.65,level-1.397,0],[1.074,.146,1.236],.068,1);
 dome(rig,m.red,[0,level+2.82,0],.168,16);
 weld(rig);
 const tri=group(base,0,level-.12,0);
 box(tri,m.black,[0,.082,0],[.987,.221,.703],.059,1);
 for(const side of [-1,1]){
  box(tri,prime,[0,-.059,.326*side],[.887,.327,.141],.065,1);
  for(const dir of [-1,1])cylinder(tri,m.chrome,[dir*.296,-.03,side*.408],.079,.043,14).rotation.x=PI*.5
 }
 weld(tri);
 const line=Array.from({length:2},()=>cylinder(base,m.black,[0,0,0],.033,1,10));
 // The load hoist has a plunger inside its latch. On the relay jibs the
 // plunger retracts above the eye so the stretched ball can sit inside it.
 const rise=relay?.204:0;
 const hold=group(base),holder=group(hold),head=group(holder,0,rise,0);
 box(head,m.black,[0,.49,0],[.758,.479,.371],.08,2);
 box(head,prime,[0,.524,0],[.854,.405,.416],.054,1);
 mesh(head,new T.PlaneGeometry(.769,.242),m.stripe,0,.532,.21);
 for(const i of [-1,1]){
  cylinder(head,m.steel,[i*.283,.491,.229],.046,.054,12).rotation.x=PI*.5;
  box(head,m.black,[i*.28,.742,0],[.12,.109,.16],.039,1);
 }
 cylinder(holder,m.steel,[0,relay?.455:.283,0],.11,relay?.13:.397,24);
 const rim=ring(holder,m.chrome,[0,relay?0:.014,0],relay?.426:.408,.044,56,8,TAU*.91);rim.geometry.rotateX(PI*.5);rim.rotation.z=PI*.2;
 weld(holder);
 const pendants=Array.from({length:4},()=>cylinder(base,m.black,[0,0,0],.027,1,9));
 const up=new T.Vector3(0,1,0);
 function rope(o:T.Mesh,p:XYZ,q:XYZ){
  const a=V(...p),b=V(...q);o.position.copy(b).lerp(a,.5);
  const d=b.sub(a);o.scale.y=Math.max(.003,d.length());
  o.quaternion.setFromUnitVectors(up,d.normalize())
 }
 return {base,hold,draw(x:number,y:number,swing:number,spread:number,match:number,attachment=1,recess=0){
   const top=y+.74+rise;
   const wobble=clamp(swing*.56,-.91,.91);
   tri.position.x=x+wobble;
   hold.position.set(x,y,-recess);hold.rotation.z=.092*swing;
   line.forEach((o,i)=>{const dx=i===0?-.279:.279;rope(o,[x+dx,top,-recess],[x+wobble+dx,level-.14,0])});
   pendants.forEach((o,i)=>{
    const dx=(i%2?1:-1)*1.51,dz=i>1?1.15:-1.15;
    const tilt=match*dx;
    o.visible=attachment>.001;
    rope(o,[x,-.26+y,.03],[x+dx*attachment,y-.26-(spread-tilt-.26)*attachment,dz*attachment])
   });
 }};
}
export function halo(g:T.Group,m:Paints){
 const half=group(g),left=group(half);
 for(const [r,t,mat] of [[1.338,.229,m.canary],[1.136,.108,m.chrome],[1.53,.063,m.red],[1.342,.051,m.lemon]] as [number,number,T.Material][]){
  const o=ring(left,mat,[0,0,r===1.342?.206:0],r,t,72,12,PI);
  o.geometry.rotateX(PI*.5);o.rotation.z=PI;
 }
 for(let j=0;j<18;j++){
  const a=PI*(j+.5)/18;
  const x=1.348*cos(a),y=-1.348*sin(a);
  const o=box(left,j%3?m.navy:m.glint,[x,y,.234],[.123,.116,.066],.024,1);
  o.rotation.z=-a;
 }
 for(const sign of [-1,1]){
  box(left,m.gold,[sign*1.335,-.104,0],[.623,.154,.746],.064,1);
  box(left,m.black,[sign*1.335,-.025,0],[.545,.044,.682],.019,1);
  strut(left,m.canary,[sign*1.57,-1.54,-.143],[sign*1.23,-.706,-.143],.189,.339);
  cylinder(left,m.chrome,[sign*.916,-1.371,0],.125,.347,23)
 }
 weld(left);return half
}
