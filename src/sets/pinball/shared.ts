import * as T from 'three';
import {Studio, V, XYZ, XY, ink, blue, sin, cos, TAU, PI, abs, max, min, pow, sat, range, mix, lerp3, smooth, seed, group, mesh, box, turn, cylinder, ring, flat, paint, annulus, texture, print, circle, dome, tube, weld, milk, mint, red, yellow, paper, text} from '../vinyl/studio';
import {beatAt,cue} from '../../time';
export const R=.322;
export const HIT=[36,37,38].map(id=>[1,3,5,7].map(i=>beatAt(cue(id,i))));
export const magenta='#ff318f',cyan='#4bfaff',amber='#ff9724',electric='#6a2fff',black='#0c1028';
export const chars='躲藏绕逃';
export const p=(g:T.Object3D)=>g.position.toArray() as XYZ;
export const jump=(u:number)=>4*u*(1-u);
export function hit(b:number,t:number,speed=6){return b<t?0:Math.exp(-(b-t)*speed)}
export const impact=(b:number,ts:number[],speed=6)=>ts.reduce((v,t)=>max(v,hit(b,t,speed)),0);
export function step(b:number,t:number,e:number){return smooth(range(b,t,e))}
export function polar(a:number,r:number,y:number):XYZ{return [cos(a)*r,y,sin(a)*r]}
export type Node=[b:number,point:XYZ,h?:number];
export function path(nodes:Node[],b:number):XYZ{
 const i=max(0,min(nodes.length-2,nodes.findLastIndex(([at])=>at<=b)));
 const [b0,p,h]=nodes[i];const [b1,q]=nodes[i+1];
 const u=range(b,b0,b1);const v=lerp3(p,q,u);
 v[1]+=jump(u)*(h||0);
 return v
}
export function decalMap(char:string,bg:string,fg:string,index:number){
 return texture(512,c=>{
  paper(c,bg);annulus(c,fg,442,15);annulus(c,fg,380,6);
  c.fillStyle=fg;
  for(let i=0;i<48;i++){
   const a=TAU*i/48;c.save();c.translate(500,500);c.rotate(a);
   c.fillRect(-7,-428,14,i%3===0?37:19);c.restore()
  }
  c.save();c.translate(500,498);c.transform(1,0,-.08,1,0,0);c.font='900 572px Block,"Noto Sans CJK SC",sans-serif';c.textAlign='center';c.textBaseline='alphabetic';c.fillText(char,0,204);c.restore();
 })
}
export const glowTexture=()=>texture(128,c=>{
 const g=c.createRadialGradient(500,500,5,500,500,498);
 g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.15,'rgba(255,255,255,.7)');
 g.addColorStop(.45,'rgba(255,255,255,.24)');g.addColorStop(1,'rgba(255,255,255,0)');
 c.fillStyle=g;c.fillRect(0,0,1000,1000);
});
export function halo(g:T.Object3D,map:T.Texture,x:number,y:number,z:number,col:string,w:number,intensity=.8){
 const o=new T.Sprite(new T.SpriteMaterial({map,color:col,blending:T.AdditiveBlending,transparent:true,opacity:intensity,depthWrite:false}));o.position.set(x,y,z);o.scale.setScalar(w);g.add(o);return o;
}
export function fluorescent(s:Studio){
 const lamp=flat('#b6ffff');
 return {lime:flat('#99ff52'),cyan:flat(cyan),hot:flat('#ff3672'),gold:flat(yellow),orange:flat('#ff6933'),violet:flat('#ad76ff'),lamp,black:paint(black,.21,.11),blue:paint('#2027ec',.2,.38),evergreen:paint('#027c9a',.24,.4),magenta:paint(magenta,.24,.26),aqua:paint('#00efca',.28,.24),purple:paint('#8800db',.21,.31)};
}
export type Finishes=ReturnType<typeof fluorescent>;
export function arrows(c:CanvasRenderingContext2D,x:number,z:number,roll:number,w:number,h:number,col:string,n=3){
 c.save();c.translate(x,z);c.rotate(roll);c.fillStyle=col;
 for(let k=0;k<n;k++){
  c.beginPath();c.moveTo(-w/2,0);c.lineTo(0,-h*.57);c.lineTo(w/2,0);c.lineTo(w/2,h*.43);c.lineTo(0,-.14*h);c.lineTo(-w/2,h*.43);c.closePath();c.fill();
  c.translate(0,.98*h)
 }c.restore()
}
export function facet(s:Studio,g:T.Object3D,point:XYZ,size=.1){
 cylinder(g,s.steel,point,size,.03,6);
 const screw=box(g,s.ebony,[point[0],point[1]+.019,point[2]],[size*1.3,.01,size*.22],.001,1);screw.rotation.y=.62;
}
export function pillar(s:Studio,g:T.Object3D,x:number,z:number,h=.5,r=.15){
 const body=new T.CylinderGeometry(r*.75,r*.75,h,16);mesh(g,body,s.steel,x,h/2,z);
 cylinder(g,s.chrome,[x,.102,z],r,.18,16);
 cylinder(g,s.chrome,[x,h,z],r,.102,16);
 facet(s,g,[x,h+.06,z],r*.61)
}
export function spotlight(s:Studio,x:number,y:number,z:number,span=9){
 s.key.position.set(x-5,y+13,z+4.7);s.key.target.position.set(x,y,z);
 const cam=s.key.shadow.camera;
 if(span!==cam.right){Object.assign(cam,{near:.5,far:40,left:-span,right:span,bottom:-span,top:span});cam.updateProjectionMatrix()}
}
