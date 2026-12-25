import * as T from 'three';
import {Studio,group,cylinder,mesh,flat,circle,dome,TAU,PI,ring,paint,box,texture,print,annulus,weld} from '../vinyl/studio';
import {hit,step,HIT,polar,halo,chars} from './shared';

function die(i:number){
 // 512 is also the register used by the launcher's replacement chevrons.
 return texture(512,c=>{
   const g=c.createRadialGradient(310,198,27,505,510,512);
   g.addColorStop(0,'#2a4175');g.addColorStop(.66,'#111329');g.addColorStop(1,'#101227');
   c.fillStyle=g;c.fillRect(0,0,1000,1000);
   annulus(c,'#fff2cd',468,14);
   c.translate(500,500);
   for(let j=0;j<12;j++){
    c.rotate(TAU/12);c.fillStyle='#d89951';
    c.fillRect(-5,-445,10,21);
   }
   c.font='900 654px Block,"Noto Sans CJK SC",sans-serif';
   c.textBaseline='alphabetic';c.textAlign='center';c.transform(1,0,-.06,1,14,0);
   c.fillStyle='#a04f22';c.fillText(chars[i],11,238);
   c.fillStyle='#fff7df';c.fillText(chars[i],0,222);
 })
}
export function turret(s:Studio,parent:T.Group,glow:T.Texture,i:number,a:number,tint:string){
 const root=group(parent,...polar(a,3.777,0));
 const stem=group(root),cap=group(root),spool=group(root),springs=group(root);
 const mat=paint(tint,.179,.344),navy=paint('#0e1e4a',.23,.24);
 const lamina=flat(tint),goldEdge=paint('#f4cb72',.28,.51);
 const hot=new T.Color('#fff3a6'),tone=new T.Color(tint);
 cylinder(stem,s.ebony,[0,.054,0],.815,.12,72);
 cylinder(stem,s.brass,[0,.126,0],.785,.072);
 ring(stem,s.chrome,[0,.162,0],.737,.036);
 cylinder(stem,navy,[0,.263,0],.541,.278);
 cylinder(stem,s.gold,[0,.366,0],.427,.317);
 for(let j=0;j<3;j++)ring(springs,j===1?lamina:s.chrome,[0,.168+j*.098,0],.606,.046,56,8);
 cylinder(cap,navy,[0,.515,0],.739,.237);
 ring(cap,s.gold,[0,.444,0],.725,.037);
 cylinder(cap,mat,[0,.664,0],.731,.22);
 ring(cap,s.gold,[0,.764,0],.707,.046);
 ring(cap,lamina,[0,.804,0],.653,.044);
 ring(cap,goldEdge,[0,.809,0],.606,.018);
 cylinder(cap,navy,[0,.787,0],.6,.06);
 const sign=print(die(i),'#ffffff',.307);sign.metalness=.067;
 circle(cap,sign,[0,.827,0],.599);
 for(let j=0;j<16;j++){
   const b=j*TAU/16;
   box(spool,j%2?goldEdge:s.chrome,polar(b,.731,.582),[.046,.173,.071],.007,1).rotation.y=-b+.17;
   if(j%2===0)dome(spool,lamina,polar(b-.16,.73,.569),.041,12);
   const tongue=group(stem,...polar(b,.799,.085));tongue.rotation.y=-b;
   box(tongue,j%4===0?s.chrome:goldEdge,[.013,0,0],[.104,.076,.129],.014,1);
 }
 weld(stem);weld(springs);weld(cap);weld(spool);
 const rocker=group(root);rocker.rotation.y=-a;
 // The pair of swept, articulated wings opens tangentially. Their root
 // pivots are behind the strike face, out of the incoming ball's path.
 const fins=[-1,1].map(dir=>{
  const mount=group(rocker,.066,.17,dir*.684);
  const casing=group(mount);casing.scale.z=dir;
  cylinder(casing,s.brass,[0,.013,0],.159,.168,24);
  cylinder(casing,s.chrome,[0,.122,0],.098,.075,18);
  dome(casing,lamina,[0,.152,0],.062,16);
  const feathers=group(mount);feathers.scale.z=dir;
  for(let j=0;j<3;j++){
   const len=.83-j*.144,r=.101+j*.028;
   const shape=new T.Shape();
   shape.moveTo(-r,0);shape.lineTo(-r,len*.67);shape.lineTo(r,len);
   shape.lineTo(r,0);shape.closePath();
   const unit=group(feathers,.135-j*.201,.042+j*.016,.097);
   unit.rotation.y=.197-.064*j;
   mesh(unit,new T.ExtrudeGeometry(shape,{depth:.05,bevelSegments:2,bevelSize:.017,bevelThickness:.009}).rotateX(PI/2),j?goldEdge:s.gold);
   box(unit,j===0?lamina:navy,[.027,.009,len*.412],[.057,.018,len*.68],.008,1);
  }
  weld(casing);weld(feathers);
  return {mount,feathers,dir};
 });
 const arc=halo(root,glow,0,.863,0,tint,2.19,.13);
 const corona=ring(root,lamina,[0,.027,0],.845,.024,72,7);
 const active=flat(tint),edge=group(root);
 edge.rotation.y=-a;
 for(let k=0;k<7;k++){
   const z=(k-3)*.13;
   const w=box(edge,active,[.54,.18,z],[.37,.038,.049],.012,1);w.rotation.y=-z*.74;
 }
 weld(edge);
 return (b:number)=>{
  const d=b-HIT[2][i],pulse=hit(d,0,3.9);
  const down=step(d,-.037,.089)-step(d,.09,.326);
  const after=d>0?Math.sin(d*17)*Math.exp(-d*3.17):0;
  const snap=step(d,-.02,.271);
  const held=step(d,.095,.319);
  cap.position.y=spool.position.y=-.211*down+.034*after;
  springs.scale.y=1-.55*down;
  spool.rotation.y=-b*.217+.985*snap;
  corona.position.y=.023+.066*down;
  arc.material.opacity=.082+.41*pulse+.04*held;
  arc.position.y=.86+cap.position.y;
  const punch=step(d,-.35,-.054)*(1-held);
  lamina.color.copy(tone).multiplyScalar(.69+.22*held+.46*punch).lerp(hot,pulse);
  active.color.copy(tone).multiplyScalar(.38+punch*.57+.69*snap);
  sign.emissive.copy(tone).multiplyScalar(.127*held+.051*punch);
  mat.emissive.copy(tone).multiplyScalar(.147*held+.24*pulse);
  for(const {mount,feathers,dir} of fins){
    mount.rotation.y=dir*(.71-.69*snap-.15*after);
    feathers.scale.z=dir*(.506+.49*snap+.054*after);
    feathers.rotation.x=-dir*(.032+.416*down+.19*after+.146*held);
  }
 }
}
