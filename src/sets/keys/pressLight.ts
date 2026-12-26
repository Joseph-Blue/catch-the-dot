import * as T from 'three';
import {clamp,ramp,smooth,TAU} from '../../time';
import {flat,group,mesh} from '../vinyl/studio';

function contour(w:number,h:number,r:number,thickness:number){
 const shape=new T.Shape(),hole=new T.Path();
 for(const path of [shape,hole]){
  const gap=path===hole?thickness:0;
  const x=w/2-gap,y=h/2-gap,c=r-gap;
  path.moveTo(x-c,y);
  path.lineTo(-x+c,y);path.absarc(-x+c,y-c,c,TAU*.25,TAU*.5);
  path.lineTo(-x,-y+c);path.absarc(-x+c,-y+c,c,TAU*.5,TAU*.75);
  path.lineTo(x-c,-y);path.absarc(x-c,-y+c,c,TAU*.75,TAU);
  path.lineTo(x,y-c);path.absarc(x-c,y-c,c,0,TAU*.25);
 }
 shape.holes.push(hole);
 return new T.ShapeGeometry(shape,6);
}

// The inlaid rim travels with the cap. The wave and the cut-glass
// flecks lift off it, so the surrounding keys can occlude them.
export function pressLight(key:{g:T.Group,w:number,h:number},send:boolean,offset:number,rest:number){
 const {g,w,h}=key;
 const edge=send?'#fff088':'#53fffb';
 function rim(parent:T.Group,color:string,z:number,stroke:number){
  const m=flat(color);
  m.transparent=true;m.depthWrite=false;
  const o=mesh(parent,contour(w-.2,h-.185,.142,stroke),m,0,0,z);
  o.castShadow=o.receiveShadow=false;
  return {o,m};
 }
 const inlay=rim(g,edge,.621,send?.061:.046);
 const burst=group(g);
 const echoes=(send?['#fff1ac','#55faff']:['#22e8ff']).map(c=>rim(burst,c,0,.033));
 const palette=[edge,send?'#5cfdfc':'#ffb21b','#fffcef','#ffda29'].map(flat);
 const shard=new T.OctahedronGeometry(1);
 const raysCount=send?19:9;
 const rays=Array.from({length:raysCount},(_,i)=>{
  const a=TAU*(i+.31)/raysCount;
  const o=mesh(burst,shard,palette[i%4]);
  o.castShadow=o.receiveShadow=false;
  o.rotation.z=a;
  return {o,dx:Math.cos(a),dy:Math.sin(a),long:i%3===0};
 });
 return (age:number,press:number)=>{
  const life=send?.71:.48;
  inlay.o.visible=press>0;
  inlay.m.opacity=clamp(press*1.4);
  burst.visible=age>-.045&&age<life;
  if(!burst.visible)return;
  const u=ramp(-.045,life,age);
  const out=1-(1-u)**3;
  burst.position.z=.633+(rest-g.position.z)*smooth(0,.18,u)+.052*out;
  burst.position.y=-(send?.16:.055)*Math.sin(Math.PI*u);
  for(const [j,{o,m}] of echoes.entries()){
   const t=ramp(.214*j,1,u),dist=(1-(1-t)**2)*(send?1.48:.86)+.29*j;
   o.scale.set(1+dist/(w-.2),1+dist/(h-.185),1);
   m.opacity=smooth(0,.14,t)*.91*(1-smooth(.15,.88,t));
  }
  for(const [i,{o,dx,dy,long}] of rays.entries()){
   const v=ramp(.032*(i%4),1,u);
   const d=(send?1.48:.72)*(1-(1-v)**2)*(long?1:.77);
   const peak=smooth(0,.21,v)*(1-smooth(.29,.95,v));
   const len=(long?.26:.13)*peak*(send?1.59:1);
   const width=(long?.054:.037)*peak;
   // On the near side, let the sparks skim over the lip. A high
   // forward ray would cross the eyes as the camera dips to Send.
   const far=smooth(-.73,.36,dy);
   const r=.57+d+.14*(1-far);
   o.position.set(offset+r*dx,r*dy,.04+out*(.2+.8*far)*(send?.63:.41)*(1+.15*(i%4)));
   o.scale.set(len,width,width);
   o.rotation.x=v*4.7;
  }
 };
}
