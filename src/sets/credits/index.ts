import * as T from 'three';
import credits from '../../data/credits.json';
import {arc,pop,ramp,smooth} from '../../time';
import type {FrameState} from '../../types';
import {keysUp,keysDown} from '../vinyl/change';
import {finish,lettering} from './letters';
import {overprint} from './composite';

// Keep the names with their instruments. Clear the previous credit before
// the piano moves and the final one before the curtain closes.
const cues=[
 {start:36.25,end:39.5,x:393,y:233,roll:.060,turn:-.12,name:132,role:62,gap:113,curve:-9,wing:148,colour:'#aa2411'},
 {start:39.5,end:keysUp,x:1450,y:222,roll:.100,turn:.075,name:96,role:46,gap:91,curve:0,wing:39,colour:'#2b3cce'},
 {start:44.25,end:keysDown,x:441,y:225,roll:.05,turn:-.073,name:117,role:41,gap:99,curve:0,wing:0,colour:'#075979'},
 {start:50.25,end:54.75,x:960,y:868,roll:0,turn:0,name:94,role:62,gap:108,curve:15,wing:185,colour:'#982422'}
];

function wings(parent:T.Group,half:number,length:number,gilt:T.Material){
 for(const d of [-1,1]){
  const wing=new T.Group();
  parent.add(wing);wing.position.x=d*(half+14);wing.scale.x=d;
  const shape=(points:number[][])=>{
   const path=new T.Shape(points.map(([x,y])=>new T.Vector2(x,y)));
   const geo=new T.ExtrudeGeometry(path,{depth:7,bevelSize:.92,bevelThickness:1.35,bevelSegments:2});
   wing.add(new T.Mesh(geo,gilt));
  };
  shape([[0,0],[10,14],[20,0],[10,-14]]);
  if(length===0)continue; // Leave room for the high jump over the keys.
  for(let j=0;j<3;j++){
   const y=10-10*j,w=length*(1-.21*j);
   shape([[28,y-3],[27+w,y-3],[35+w,y+3],[32,y+3]]);
  }
 }
}
export function openingCredits(){
 const camera=new T.PerspectiveCamera(32,16/9,200,4000);
 camera.position.z=540/Math.tan(camera.fov*Math.PI/360);
 const stage=new T.Scene(),over=overprint();
 const light=new T.DirectionalLight(0xfff5cc,3.2);light.position.set(-.3,.9,.81);
 stage.add(light,new T.HemisphereLight(0xffecc2,0xb07442,1.65));
 const compose=lettering(),flash={value:-4};
 const gilt=new T.MeshStandardMaterial({color:'#ffca4d',roughness:.24,metalness:.21});
 const roles=finish(flash,'#fff3a4','#ffc53e','#c45b0d');
 const cards=credits.map(({name,role},i)=>{
  const cue=cues[i];
  const plate=new T.Group(),label=new T.Group(),body=new T.Group();
  stage.add(plate);plate.add(label,body);
  const face=finish(flash,'#fffdf2','#ffe3a0',cue.colour);
  const head=compose(label,role,roles,cue.role,(i===0||i===3)?.18:.01,0);
  const text=compose(body,name,face,cue.name,.016,cue.curve);
  wings(label,.5*head.width,cue.wing,gilt);
  label.position.y=cue.gap*.61;body.position.y=-cue.gap*.39;
  function move(b:number){
   const age=b-cue.start,left=cue.end-b;
   plate.visible=age>0&&left>0;
   if(!plate.visible)return 0;
   const enter=smooth(0,.54,age),leave=smooth(.39,0,left);
   const lift=arc(ramp(0,.85,age)),q=(1-enter)-leave;
   const drift=Math.sin(age*.88);
   plate.position.set(cue.x-960,540-cue.y-37*q+6*lift,18*drift-162*(1-enter)-95*leave);
   plate.rotation.set((i===3?.103:-.115)+.71*q,cue.turn+.036*drift,cue.roll+.019*(1-enter));
   label.scale.x=.68+.32*pop(age/.58);
   body.rotation.x=-.17*leave;
   const dir=i===1?-1:1;
   for(const {letter,x,y,u} of text.pieces){
    const v=pop((age-.08-.16*(dir>0?u:1-u))/.52);
    letter.position.set(x,y-34*(1-v),-66*(1-v));
    letter.rotation.x=-1.27*(1-v);
   }
   const sweep=ramp(1.51,Math.min(3.63,cue.end-cue.start-.39),age);
   flash.value=(cue.x-960)/960-.21*(540-cue.y)/540+1.48*(sweep-.5);
   return smooth(.0,.21,age)*smooth(.03,.32,left);
  }
  return move;
 });
 return {
  draw(renderer:T.WebGLRenderer,f:FrameState){
   let opacity=0;
   for(const move of cards)opacity+=move(f.beat);
   over.draw(renderer,stage,camera,f.width,f.height,opacity);
  },
  dispose(){
   const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>();
   stage.traverse(o=>{if(o instanceof T.Mesh){geometries.add(o.geometry);materials.add(o.material)}});
   geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
   over.dispose();
  }
 };
}
