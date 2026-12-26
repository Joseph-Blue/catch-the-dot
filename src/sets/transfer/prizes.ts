import * as T from 'three';
import {box,flat,group,mesh,paint,PI,ring,TAU,tube,turn,weld} from '../vinyl/studio';

function medal(g:T.Group,gold:T.Material){
 const honey=paint('#bd4b06',.32,.43),sun=paint('#ffda44',.24,.29);
 // Mill the edge and stamp the same raised star on both faces as it spins.
 const rim=group(g);
 rim.rotation.x=PI/2;
 turn(rim,honey,0,0,[[0,-.112],[.97,-.112],[.97,.112],[0,.112]],44);
 for(let i=0;i<36;i++){
  const a=i*TAU/36;
  box(g,gold,[.98*Math.cos(a),.98*Math.sin(a),0],[.04,.108,.193],0).rotation.z=a;
 }
 const star=new T.Shape();
 for(let i=0;i<10;i++){
  const a=i*PI/5,r=i%2?.286:.61;
  if(i)star.lineTo(r*Math.sin(a),r*Math.cos(a));else star.moveTo(0,r);
 }
 star.closePath();
 const stamp=new T.ExtrudeGeometry(star,{depth:.038,bevelSize:.027,bevelThickness:.019,bevelSegments:1});
 for(const side of [0,PI]){
  const face=group(g);face.rotation.y=side;
  const die=group(face);die.rotation.x=PI/2;
  turn(die,gold,0,0,[[.96,.088],[.994,.11],[.976,.149],[.904,.169],[.846,.144],[.81,.114]],44);
  ring(die,sun,[0,.12,0],.751,.026,44,6);
  mesh(face,stamp,sun,0,0,.129);
 }
}

function processor(g:T.Group,gold:T.Material){
 const board=paint('#101539',.27,.19),blue=paint('#254fe1',.24,.37),aqua=flat('#69fbea');
 box(g,board,[0,0,0],[1.53,1.53,.27],.101,1);
 box(g,blue,[0,0,.123],[1.38,1.38,.074],.037,1);
 box(g,gold,[0,0,.17],[.92,.92,.091],.04,1);
 box(g,board,[0,0,.203],[.792,.792,.047],.018,1);
 // Four banks of folded leads, with traces leading into the die.
 for(let i=0;i<4;i++){
  const side=group(g);side.rotation.z=i*PI/2;
  for(let j=-2;j<=2;j++){
   const x=j*.257;
   box(side,gold,[x,.855,0],[.139,.29,.1],0);
   box(side,gold,[x,.951,-.091],[.139,.098,.082],0);
   box(side,aqua,[j*.17,.544,.163],[.038,j%2?.124:.2,.012],0);
  }
  box(side,aqua,[.179,.179,.232],[.298,.298,.024],.012,1);
  box(side,blue,[.201,.201,.245],[.232,.232,.011],0);
  box(side,gold,[.58,.58,.17],[.105,.105,.023],0);
 }
 // A heat spreader and solder lands keep the reverse distinct during a flip.
 box(g,blue,[0,0,-.135],[1.36,1.36,.028],.014,1);
 box(g,gold,[0,0,-.153],[.69,.69,.045],.022,1);
 for(let i=0;i<4;i++){
  const edge=group(g);edge.rotation.z=i*PI/2;
  for(let j=0;j<5;j++)box(edge,gold,[-.53+j*.212,.53,-.156],[.127,.127,.023],0);
 }
}

function trophy(g:T.Group,gold:T.Material){
 const lacquer=paint('#ec2412',.23,.16),trim=paint('#ffcf49',.23,.29);
 box(g,lacquer,[0,-.812,0],[.878,.37,.72],.074,1);
 box(g,gold,[0,-.807,.366],[.56,.163,.035],.017,1);
 box(g,trim,[0,-.627,0],[.813,.076,.675],.03,1);
 turn(g,gold,0,0,[[.338,-.59],[.338,-.54],[.18,-.475],[.113,-.406],
  [.092,-.24],[.146,-.176],[.22,-.126],[.396,-.04],[.488,.095],
  [.553,.337],[.599,.869],[.623,.936],[.56,.936],[.493,.322],[.38,.13],[0,.046]],32);
 ring(g,trim,[0,.937,0],.597,.059,32,8);
 ring(g,trim,[0,-.318,0],.123,.047,20,6);
 for(const s of [-1,1]){
  tube(g,trim,[[s*.55,.727,0],[s*.848,.78,0],[s*.934,.666,0],
   [s*.884,.423,0],[s*.704,.23,0],[s*.461,.132,0]],.065,16,8);
 }
}

/** Rigid, two-unit props facing +Z. The popping bubble owns the trajectory. */
export function prize(parent:T.Group,kind:'coin'|'chip'|'cup'):T.Group{
 const g=group(parent);
 const gold=paint('#ffbd35',.2,.69);
 if(kind==='coin')medal(g,gold);
 else if(kind==='chip')processor(g,gold);
 else trophy(g,gold);
 weld(g);
 // These small, free-falling props are never close enough to cast on a page.
 for(const part of g.children)part.castShadow=part.receiveShadow=false;
 return g;
}
