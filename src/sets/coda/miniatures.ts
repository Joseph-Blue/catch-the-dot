import * as T from 'three';
import {Studio,type XYZ,PI,TAU,sin,cos,frac,smooth,range,group,mesh,box,ring,dome,cylinder,tube,turn,weld,paint,lerp3} from '../vinyl/studio';

// A mechanical theatre of small working models. All placement is local to the
// corresponding carousel platform, with the front facing the audience at +Z.
type Drive=(b:number)=>void;
function rod(g:T.Object3D,m:T.Material,a:XYZ,b:XYZ,r:number){
 const axis=new T.Vector3(...b).sub(new T.Vector3(...a));
 const o=cylinder(g,m,lerp3(a,b,.5),r,axis.length(),8);
 o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),axis.normalize());
 return o;
}
function star(g:T.Object3D,m:T.Material,x:number,y:number,z:number,r:number){
 const shape=new T.Shape();
 for(let i=0;i<10;i++){
  const a=i*PI/5,d=r*(i%2?.48:1);
  if(!i)shape.moveTo(0,r);else shape.lineTo(d*sin(a),d*cos(a));
 }
 shape.closePath();
 return mesh(g,new T.ExtrudeGeometry(shape,{depth:.065,bevelSize:.014,bevelThickness:.009,bevelSegments:1}),m,x,y,z);
}

function vessel(s:Studio,slot:T.Group):Drive{
 const sea=group(slot),teal=paint('#02a5e5',.19,.18),aqua=paint('#18decf',.18,.14);
 cylinder(sea,teal,[0,.042,0],1.334,.09);
 ring(sea,aqua,[0,.089,0],1.293,.034);
 for(let i=0;i<9;i++){
  const spin=group(sea);
  spin.rotation.y=i*TAU/9;
  ring(spin,i%2?s.bright:aqua,[0,.092,0],1.07,.021,12,6,.43);
 }
 for(let k=0;k<9;k++){
  const row=group(sea);row.rotation.y=k*TAU/9+.17;
  dome(row,s.bright,[0,.096,1.143],.046,10);
 }
 weld(sea);
 const boat=group(slot,0,.21,0);
 const pos:number[]=[],colors:number[]=[];
 const face=(a:XYZ,b:XYZ,c:XYZ,tint:string)=>{
  pos.push(...a,...b,...c);
  const col=new T.Color(tint);
  for(let i=0;i<3;i++)colors.push(col.r,col.g,col.b);
 };
 const strip=(a:XYZ,b:XYZ,c:XYZ,d:XYZ,tint:string)=>{face(a,b,c,tint);face(c,d,a,tint)};
 const front='#fff9e3',warm='#ffe9c1',coral='#ff3424',blue='#1e39ee';
 for(const side of [-1,1]){
  const bow:XYZ=[0,.29,.45*side],floor:XYZ=[0,-.067,.31*side],inside:XYZ=[0,.228,.339*side];
  for(const dir of [-1,1]){
   const tip:XYZ=[dir*1.319,.694,0],keel:XYZ=[dir*.727,-.044,.225*side];
   const base:XYZ=[dir*.818,.073,0];
   const band=(u:number)=>lerp3(bow,floor,u);
   const end=(u:number)=>lerp3(tip,keel,u*.55);
   for(const [u,v,color] of [[0,.089,coral],[.089,.148,front],[.148,.19,blue],[.19,1,dir>0?front:warm]] as const){
    strip(band(u),end(u),end(v),band(v),color);
   }
   face(end(1),keel,floor,warm);
   face(floor,keel,base,blue);
   face(tip,inside,bow,warm);
   face(tip,inside,base,'#dceaff');
   face(keel,tip,base,front);
   face(floor,inside,base,'#c88863');
   face(bow,floor,inside,warm);
   face(inside,[0,.178,0],base,warm);
  }
  const peak:XYZ=[.645,1.153,-.041],foot:XYZ=[.578,.161,.236*side];
  for(const corner of [[.153,.21,0],[1.012,.275,0]] as XYZ[]){
   const a=(u:number)=>lerp3(peak,corner,u),d=(u:number)=>lerp3(peak,foot,u);
   face(peak,a(.203),d(.203),coral);
   strip(a(.203),d(.203),d(.275),a(.275),front);
   strip(a(.275),d(.275),d(.314),a(.314),blue);
   strip(a(.314),d(.314),foot,corner,corner[0]>.5?front:warm);
  }
 }
 const geom=new T.BufferGeometry();
 geom.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 geom.computeVertexNormals();
 mesh(boat,geom,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.62}));
 const details=group(boat);
 for(const d of [-1,0,1]){
  const x=-.44+d*.125;
  dome(details,s.ultramarine,[x,.121,.324+x*.09],.044,12);
 }
 const seal=group(details,.54,.169,.285);
 seal.rotation.set(-.39,.32,0);
 ring(seal,s.lacquer,[0,0,0],.106,.01,28,6).rotation.x=PI/2;
 star(seal,s.lacquer,0,0,-.035,.068);
 weld(details);
 return b=>{
  // Broaden the moving reflection until the passenger clears the pond.
  teal.roughness=.19+.14*(1-smooth(range(b,626.72,627.95)));
  sea.rotation.y=b*.38;
  boat.rotation.z=.055*sin(b*PI);boat.position.y=.21+.019*sin(b*PI);
 };
}

function crane(s:Studio,slot:T.Group):Drive{
 const g=group(slot),window=paint('#006cad',.2,.16);
 const deck=(parent:T.Group,x:number,y:number)=>{
  const h=group(parent,x,y,0);
  box(h,s.ivory,[0,.17,0],[.9,.34,.735],.027,1);
  for(let i=-1;i<=1;i++)box(h,window,[i*.277,.175,.368],[.206,.19,.022],.011,1);
  for(const j of [-1,1])box(h,window,[j*.451,.174,0],[.02,.187,.524],0);
  box(h,s.lacquer,[0,.346,0],[.965,.061,.825],.023,1);
 };
 cylinder(g,s.ultramarine,[0,.048,0],1.182,.097,40);
 for(let i=0;i<2;i++)deck(g,.459,.096+.376*i);
 box(g,s.ebony,[-.616,.135,0],[.652,.18,.619],.033,1);
 for(const j of [-1,1]){
  const z=j*.133;
  for(const i of [-1,1])box(g,s.canary,[-.616+i*.146,1.08,z],[.077,1.786,.079],.011,1);
  for(let i=0;i<6;i++){
   const dx=i%2?.134:-.134;
   rod(g,s.canary,[-.616+dx,.207+i*.292,z],[-.616-dx,.499+i*.292,z],.038);
  }
  for(let i=0;i<4;i++)rod(g,s.canary,[-.76,.265+i*.422,z],[-.473,.265+i*.422,z],.034);
  rod(g,s.ebony,[-.616,2.48,z],[1.035,2.104,z],.018);
  rod(g,s.ebony,[-.616,2.48,z],[-1.136,2.103,z],.018);
 }
 box(g,s.canary,[-.615,2.246,0],[.103,.48,.184],.02,1);
 box(g,s.canary,[-.027,2.019,0],[2.39,.178,.373],.023,1);
 box(g,s.ebony,[-1.018,1.842,0],[.367,.303,.388],.027,1);
 box(g,s.canary,[-.391,1.797,.024],[.531,.416,.496],.044,1);
 box(g,window,[-.357,1.818,.275],[.357,.217,.039],.022,1);
 for(let i=0;i<8;i++)box(g,s.ebony,[-.08+.155*i,2.017,.187],[.066,.147,.016],0).rotation.z=-.398;
 dome(g,s.lacquer,[-.616,2.493,0],.082,12);
 weld(g);
 const lift=group(slot),lines=group(slot,.459,1.942,0);
 for(const d of [-1,1]){
  cylinder(lines,s.ebony,[d*.081,-.5,0],.014,1,8);
  rod(lift,s.steel,[.459,.594,0],[.459+d*.388,.361,0],.022);
 }
 deck(lift,.459,0);
 box(lift,s.canary,[.459,.631,0],[.221,.165,.168],.028,1);
 weld(lift);weld(lines);
 return b=>{
  lift.position.y=1.049+.183*cos(b*PI*.997);
  lines.scale.y=1.947-lift.position.y-.64;
 };
}

function folders(s:Studio,slot:T.Group):Drive{
 const body=group(slot),orange=paint('#ed7409',.274,.095);
 for(const j of [-1,1]){
  const g=group(body,.644*j,.097,0);g.rotation.y=-j*.357;
  box(g,orange,[0,.414,-.217],[1.063,.833,.077],.036,1);
  box(g,orange,[-.239,.849,-.216],[.58,.237,.074],.036,1);
  for(let i=0;i<3;i++)box(g,i===1?s.ultramarine:s.ivory,[0,.395+i*.035,-.155+.078*i],[.933,.799,.042],.017,1).rotation.x=.071*i;
  const flap=group(g);flap.rotation.x=.416;
  box(flap,s.canary,[0,.382,.083],[1.074,.76,.118],.051,2);
  box(flap,s.ivory,[0,.465,.147],[.564,.22,.024],.011,1);
  for(const x of [-1,0,1])dome(flap,s.ultramarine,[x*.116,.467,.163],.038,10);
  box(g,s.brass,[0,-.02,-.028],[1.035,.121,.5],.036,1);
 }
 weld(body);
 const pages=Array.from({length:3},()=>{
  const g=group(slot);
  box(g,s.ivory,[0,0,0],[.53,.733,.055],.026,1);
  box(g,s.lacquer,[-.091,.226,.03],[.235,.109,.012],0);
  for(let i=0;i<4;i++)box(g,s.ultramarine,[0,.068-i*.098,.03],[.386,.036,.012],0);
  return weld(g);
 });
 return b=>{
  pages.forEach((o,i)=>{
   const p=frac((b-630)*.37+.5+i/3),k=sin(PI*p);
   o.position.set(1.633*(p-.5),.6+1.382*k,-.033+.114*sin(p*TAU));
   o.rotation.set(.167*sin(p*TAU),-.383*cos(p*TAU),.41*cos(p*PI));
   o.scale.setScalar(.31+.63*k);
  });
 };
}

function horns(s:Studio,slot:T.Group):Drive{
 const body=group(slot);
 cylinder(body,s.ultramarine,[0,.133,0],1.09,.263,40);
 ring(body,s.chrome,[0,.243,0],1.074,.043,48,6);
 for(const d of [-1,1]){
  tube(body,s.gold,[[0,.246,.037],[.532*d,.808,.212],[.919*d,.598,.251],[.666*d,.334,.357],[.303*d,.508,.523],[.486*d,.907,.422],[.699*d,.972,.057]],.079,24,8);
  for(let i=0;i<3;i++){
   const x=(.281+i*.213)*d,z=.866-.079*i;
   cylinder(body,s.chrome,[x,.427,z],.063,.367,12);
   cylinder(body,s.ivory,[x,.623,z],.106,.085,12);
  }
 }
 cylinder(body,s.lacquer,[0,.676,0],.218,.875,32);
 for(let i=0;i<4;i++)ring(body,s.gold,[0,.472+i*.144,0],.226,.039,24,6);
 weld(body);
 const bells=[-1,0,1].map(d=>{
  const g=group(slot,.698*d,1,-.065);
  const m=s.brass.clone();m.side=T.DoubleSide;
  turn(g,m,0,0,[[.124,0],[.15,.344],[.18,.56],[.238,.713],[.351,.852],[.508,.951],[.645,.984]],40);
  ring(g,s.gold,[0,.982,0],.645,.046,44,8);
  ring(g,s.lacquer,[0,.927,0],.488,.034,40,6);
  cylinder(g,s.ebony,[0,.338,0],.151,.012,24);
  cylinder(g,s.chrome,[0,-.126,0],.128,.461,24);
  ring(g,s.lacquer,[0,.143,0],.155,.039,24,6);
  return weld(g);
 });
 return b=>{
  bells.forEach((g,i)=>{
   const d=i-1,p=1-frac(b+i*.24),hit=p**4;
   g.scale.setScalar((d?.646:1.107)*(1+.074*hit));
   g.position.y=(d?.911:1.112)+.148*hit;
   g.rotation.set(.738+.123*sin(b*PI+d),0,-d*.437+.105*sin(b*PI+d));
  });
 };
}

function keyboard(s:Studio,slot:T.Group):Drive{
 const frame=group(slot,0,.71,.023);
 frame.rotation.x=.9;
 const shell=group(frame);
 box(shell,s.ebony,[0,-.129,0],[2.174,.318,1.56],.142,2);
 box(shell,s.ultramarine,[0,-.03,0],[2.232,.255,1.578],.121,2);
 for(let row=0;row<3;row++)for(let col=0;col<5;col++){
  if(col>1&&row>0)continue;
  box(shell,row===2?s.canary:s.ivory,[(col-2)*.402,.169,.456*(row-1)],[.365,.265,.409],.077,1);
 }
 for(const x of [-1,1])cylinder(shell,s.gold,[x*.796,-.331,0],.171,.203,16);
 weld(shell);
 const key=group(frame,.404,.252,.219);
 box(key,s.lacquer,[0,0,0],[1.169,.62,.864],.126,2);
 tube(key,s.ivory,[[.342,.33,-.213],[.329,.33,.081],[.276,.33,.129],[-.34,.33,.129]],.049,22,8);
 for(const d of [-1,1])rod(key,s.ivory,[-.321,.33,.124],[-.111,.33,.117+.171*d],.053);
 weld(key);
 return b=>{key.position.y=.345-.171*(1-frac(b))**4;};
}

function blocks(s:Studio,slot:T.Group):Drive{
 const cabinet=group(slot);
 box(cabinet,s.ultramarine,[0,.948,0],[2.081,1.895,.453],.133,2);
 box(cabinet,s.ebony,[0,.96,.204],[1.877,1.676,.218],.096,1);
 for(let i=0;i<3;i++)for(let j=0;j<4;j++){
  if(i===2&&j===1)continue;
  box(cabinet,[s.lacquer,s.canary,s.ivory][i],[(j-1.5)*.421,1.585-.243*i,.344],[.381,.211,.215],.044,1);
 }
 box(cabinet,s.canary,[0,.038,0],[1.604,.075,.931],.034,1);
 weld(cabinet);
 const bat=box(slot,s.lacquer,[0,.298,.437],[.68,.17,.252],.081,2);
 const bead=dome(slot,s.chrome,[0,0,.428],.124,18);
 return b=>{
  bat.position.x=.472*cos(b*PI);
  bead.position.set(.553*cos(b*PI),.508+.39*Math.abs(sin(b*PI)),.428);
 };
}

function stamp(s:Studio,slot:T.Group):Drive{
 const fixed=group(slot);
 cylinder(fixed,s.ultramarine,[0,.101,0],.965,.203,40);
 cylinder(fixed,s.ivory,[0,.213,0],.844,.033,40);
 ring(fixed,s.lacquer,[0,.23,0],.683,.039,36,6);
 const seal=star(fixed,s.lacquer,0,.229,0,.578);
 seal.rotation.x=-PI/2;
 weld(fixed);
 const handle=group(slot);
 cylinder(handle,s.ebony,[0,.05,0],.662,.1,36);
 cylinder(handle,s.canary,[0,.182,0],.729,.227,36);
 ring(handle,s.chrome,[0,.271,0],.684,.043,36,6);
 turn(handle,s.lacquer,0,0,[[.439,.245],[.339,.462],[.226,.584],[.237,.732],[.451,.897],[.481,1.069],[.374,1.282],[.147,1.355],[0,1.361]],36);
 ring(handle,s.gold,[0,.647,0],.231,.05,28,6);
 weld(handle);
 const stars=[-1,1].map(j=>star(slot,s.canary,.948*j,1.516,.074,.283));
 return b=>{
  const p=frac(b*.5),lift=sin(PI*p);
  handle.position.y=.268+.593*lift;
  stars.forEach((o,i)=>{
   o.rotation.set(-.16,sin(b*PI)*.62,b*.48+i*2);
   o.position.y=1.082+.841*lift;
  });
 };
}

function drum(s:Studio,slot:T.Group):Drive{
 const shell=group(slot);
 cylinder(shell,s.lacquer,[0,.564,0],.889,.916,48);
 for(const y of [.112,1.017])ring(shell,s.chrome,[0,y,0],.891,.09,48,8);
 for(let i=0;i<12;i++){
  const g=group(shell);
  g.rotation.y=i*TAU/12;
  rod(g,i%2?s.ivory:s.canary,[-.22,.14,.883],[.22,1,.883],.051);
 }
 cylinder(shell,s.ivory,[0,1.049,0],.872,.067,48);
 ring(shell,s.lacquer,[0,1.088,0],.567,.037,36,6);
 cylinder(shell,s.canary,[0,1.086,0],.279,.033,36);
 for(const j of [-1,1]){
  cylinder(shell,s.chrome,[.952*j,.612,-.326],.061,1.226,12);
  cylinder(shell,s.ebony,[.952*j,.093,-.326],.107,.186,12);
 }
 weld(shell);
 const arms=[-1,1].map(j=>{
  const a=group(slot,j*.952,1.23,-.326);
  rod(a,s.gold,[0,0,0],[-j*.841,.048,.484],.065);
  dome(a,s.ebony,[0,0,0],.141,14);
  dome(a,s.ivory,[-j*.841,.048,.484],.169,18);
  return weld(a);
 });
 return b=>arms.forEach((a,i)=>{a.rotation.z=(1-2*i)*1.26*Math.abs(sin((b+i*.5)*PI));});
}

export function makeMiniatures(s:Studio,slots:T.Group[]):Drive{
 const motors=[vessel,crane,folders,horns,keyboard,blocks,stamp,drum].map((make,i)=>make(s,slots[i]));
 return b=>{for(const drive of motors)drive(b);};
}
