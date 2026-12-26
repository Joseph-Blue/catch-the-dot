import * as T from 'three';
import {Studio,group,mesh,box,ring,dome,cylinder,tube,turn,weld,paint,print,texture,paper,flat} from '../vinyl/studio';
import {TAU,hash} from '../../time';
const {sin,cos,PI}=Math;

/** Objects surrounding the keyboard share its XY work surface. */
export function desk(s:Studio,parent:T.Group){
 const paintLine=paint('#98d2e1',.59);
 const cableMat=paint('#1b2235',.27);
 const wood=paint('#efb466',.44),mint=paint('#45cfbd',.34),pink=paint('#f88582',.56);
 const page=paint('#fff8df',.46),tangerine=paint('#ff931f',.31);
 const props=group(parent,0,0,-1.055);
 const mat=print(texture(1024,c=>{
  paper(c,'#f7d195');
  for(let i=0;i<40;i++){
   c.fillStyle=i%4===0?'#efbb77':'#f2c789';
   c.fillRect(0,i*25,1000,i%4===0?1.6:1);
   c.fillRect(i*25,0,i%4===0?1.6:1,1000);
  }
  for(let i=0;i<10;i++)for(let j=0;j<10;j++){
   c.fillStyle='#edb16e';
   c.fillRect(i*100-6,j*100-1,12,2);
   c.fillRect(i*100-1,j*100-6,2,12);
  }
 }));
 mat.map!.wrapS=mat.map!.wrapT=T.RepeatWrapping;
 mat.map!.repeat.set(3,3);
 box(props,mat,[0,0,-.33],[102,102,.65],0);
 const base=group(props,-2.33,10.973,.15);
 box(base,s.steel,[0,0,0],[8.19,3.86,.34],.14,3);
 box(base,s.chrome,[0,.43,1.73],[2.86,.61,3.39],.23,3);
 box(base,cableMat,[0,.11,6.68],[22.67,1.11,10.73],.34,3);
 box(base,s.ebony,[0,-.37,6.68],[22.39,.365,10.52],.142,3);
 box(base,flat('#303da1'),[0,-.545,6.91],[21.94,.099,9.48],.046,2);
 for(let j=0;j<9;j++){
  const y=3+j*.864;
  box(base,j%2?mint:s.ivory,[-7.43,-.645,y],[1.46,.09,.182],.044);
  box(base,mint,[-2.53,-.645,y],[2.85+3.094*hash(j),.09,.182],.042);
 }
 // Threaded USB lead and ferrule visible just above the CODEX AGENT indicator.
 const cable=paint('#263386',.27);
 tube(props,cable,[[-2.09,3.49,.55],[-2.09,4.09,.54],[-2.56,4.74,.35],[-3.67,4.97,.17],[-4.87,5.05,.16],[-5.32,5.65,.16],[-4.87,6.39,.16],[-3.42,7,.16],[-3.04,8.79,.16],[-4.07,11,.16]],.137,100,14);
 for(let i=0;i<5;i++)cylinder(props,i===0?s.chrome:s.ebony,[-2.09,3.76+i*.083,.54],.212-i*.009,.071,24);
 function pencil(x:number,y:number,a:number,m:T.Material){
  const p=group(props,x,y,.214);p.rotation.z=a;
  cylinder(p,m,[0,0,0],.212,4.57,6);
  mesh(p,new T.ConeGeometry(.202,.68,6),wood,0,2.622,0);
  mesh(p,new T.ConeGeometry(.061,.188,12),s.ebony,0,2.916,0);
  cylinder(p,s.chrome,[0,-2.45,0],.219,.37,28);
  for(const i of [-1,0,1])ring(p,s.steel,[0,-2.45+i*.102,0],.221,.016,24,6);
  cylinder(p,pink,[0,-2.79,0],.207,.389,24);
 }
 pencil(-7.982,5.39,-1.083,s.canary);
 pencil(8.6,.02,-.18,s.lacquer);
 // Folded page edges and the wire loops of a ruled pad.
 const book=group(props,-9.83,1.47,.041);book.rotation.z=-.184;
 box(book,mint,[0,0,0],[3.79,5.52,.163],.052);
 box(book,page,[0,0,.215],[3.57,5.32,.326],.064);
 for(let i=0;i<14;i++){
  const y=-2.27+.35*i;
  box(book,paintLine,[.087,y,.381],[2.97,.024,.005],0);
  ring(book,s.chrome,[-1.73,y,.208],.246,.041,24,6);
 }
 const pad=group(props,.084,5.88,.044);pad.rotation.z=-.117;
 for(let i=0;i<4;i++){
  box(pad,[mint,tangerine,pink,s.canary][i],[i*.088,i*.085,i*.095],[2.94,2.96,.103],.042).rotation.z=.041*i;
 }
 const clip=group(pad,.785,-.851,.421);
 tube(clip,s.chrome,[[-.05,.37,0],[-.05,-.19,0],[.04,-.26,0],[.123,-.2,0],[.123,.49,0],[-.007,.602,0],[-.152,.481,0],[-.151,-.291,0],[-.025,-.394,0],[.208,-.274,0],[.209,.285,0]],.036,51,8);
 // Coffee in a glazed cup and a shallow saucer.
 const cup=group(props,5.35,5.97,.056);cup.rotation.x=PI/2;
 cylinder(cup,s.ivory,[0,.108,0],1.71,.182,64);
 ring(cup,mint,[0,.203,0],1.52,.049);
 cylinder(cup,mint,[0,.929,0],1.057,1.41,64);
 ring(cup,s.ivory,[0,1.63,0],1.04,.078);
 cylinder(cup,paint('#62351c',.26),[0,1.641,0],.952,.034,64);
 ring(cup,wood,[0,1.655,0],.88,.046);
 tube(cup,mint,[[.993,1.413,0],[1.471,1.449,0],[1.66,1.19,0],[1.573,.889,0],[.995,.626,0]],.136,30,10);
 for(let i=0;i<15;i++){
  const a=2.53+hash(i+33)*1.031;
  dome(cup,wood,[cos(a)*.78,1.66,sin(a)*.78],.018+hash(i)*.036,10);
 }
 box(props,s.ivory,[7.78,-5.311,.246],[2.23,.954,.451],.085).rotation.z=-.44;
 box(props,mint,[7.86,-5.347,.25],[1.31,.99,.491],.065).rotation.z=-.44;
 weld(props);
}

/** Readout set into a board, with wires exiting through two recessed sockets. */
export function consoleEdges(s:Studio,parent:T.Group){
 const g=group(parent),navy=paint('#141950'),rim=paint('#394bcc'),mint=flat('#4bdcd4');
 for(const side of [-1,1]){
  const bay=group(g);bay.scale.x=side;
  for(const j of [0,1]){
   const panel=group(bay,5.341,j===0?3.31:-3.92,-1.84);
   box(panel,navy,[0,0,0],[4.79,3.28,.452],.19);
   box(panel,rim,[.035,.018,.14],[4.53,3.15,.316],.129);
   for(let k=0;k<10;k++){
    box(panel,navy,[-1.56+k*.304,0,.31],[.119,2.04,.061],.026);
   }
   for(const sy of [-1,1]){
    const cap=cylinder(panel,s.chrome,[-1.932,sy*1.158,.34],.114,.074,18);cap.rotation.x=PI*.5;
    box(panel,s.ebony,[-1.932,sy*1.158,.386],[.126,.032,.022],0).rotation.z=.36;
   }
  }
  for(let j=0;j<4;j++){
   const p=j*.15;
   tube(bay,[mint,s.gold,navy,s.lacquer][j],[
    [4.67+p,-.45,-1.084],[4.67+p,.563,-1.057],[4.22+p,1.183,-1.073],
    [2.45+p,1.86+p,-1.085],[2.16+p,3.05+p,-1.061],[1.94+p,5,-1.041]
   ],.066,42,10);
  }
  for(let i=0;i<4;i++){
   box(bay,i%2?s.chrome:navy,[4.323+.116*i,-.31,-.926],[.108,1.039,.59],.043);
  }
  for(let i=0;i<4;i++){
   const x=1.78-.41*i;
   box(bay,navy,[x,-3.32,-1.163],[.31,1.55,.467],.081);
   box(bay,i%2?mint:s.canary,[x,-2.815,-.908],[.172,.122,.071],.031);
  }
 }
 weld(g);
}

/** Tiered miniature grandstands. Leave the sightline behind
 * the lettering dark. Balloons sit outside the launch path. */
export function stadium(s:Studio,parent:T.Group){
 const scene=group(parent),seats=group(scene);
 const indigo=paint('#1725a0',.36),teal=paint('#35d6c1',.38);
 const lavender=paint('#737cff',.32),lapis=paint('#2337ce',.42);
 const soft=paint('#fc9b92',.36),bulb=flat('#fff9d6');
 const colors=[s.canary,s.ivory,teal,lavender,soft,s.ultramarine];
 // Tiered risers and an outer guard rail with lines of tiny bulbs.
 const floor=paint('#3345d6',.63);
 cylinder(seats,floor,[0,-2.21,0],11.5,.23,96);
 cylinder(seats,indigo,[0,-1.916,0],4.131,2.052,72);
 for(let i=0;i<4;i++){
  const q=group(seats);q.rotation.y=PI/4+i*PI/2;
  for(let j=-1;j<=1;j++)box(q,teal,[j*.25,-2.065,4.96],[.061,.03,.82],.012,1);
 }
 const count=36;
 for(let k=0;k<count;k++){
  const a=k*TAU/count;
  const q=group(seats,0,0,0);
  q.rotation.y=a;
  for(let i=0;i<4;i++){
   const r=6.61+i*1.056,y=-2.43+i*.536,w=r*.177;
   box(q,i%2?lapis:indigo,[0,y,-r],[w,1.02,1.04],.044,1);
   box(q,i%2?lavender:indigo,[0,y+.445,-r+.507],[w,.096,.068],.016,1);
   if(i===0){
    box(q,s.chrome,[0,y+.54,-r+.52],[w,.077,.08],.026,1);
    for(const dx of [-.31,0,.31])dome(q,bulb,[dx,y+.19,-r+.51],.062,8);
   }
   if(i===3){
    box(q,indigo,[0,y+.62,-r-.45],[w,.36,.18],.035,1);
    box(q,s.canary,[0,y+.818,-r-.45],[w,.09,.16],.013,1);
   }
   for(let j=0;j<3;j++){
    const seed=1223+k*33+i*3+j;
    const mat=hash(seed)<.38||Math.abs(sin(a))<.493&&i<2?lapis:colors[Math.floor(hash(seed*3)*colors.length)];
    const xx=(j-1)*w*.295;
    const key=box(q,mat,[xx,y+.593,-r+.065],[(i>1?.345:.289),.337,.495],.09,1);
    key.rotation.x=.299+.13*hash(seed);
    key.rotation.y=.155*(hash(seed*4)-.5);
   }
  }
 }
 // Rim lights run down the sides of the runway.
 for(const sign of [-1,1]){
  for(const j of [0,1]){
   const lamp=group(seats,sign*(j?14.95:9.93),j?2.41:2.21,j?-9.1:-3.95);
   lamp.rotation.y=sign*-.62;
   cylinder(lamp,s.steel,[0,-3,0],.117,6.04,12);
   cylinder(lamp,indigo,[0,-1.04,0],.165,.344,12);
   const top=group(lamp);
   top.rotation.x=.287;
   box(top,indigo,[0,0,0],[2.05,1.35,.362],.143,3);
   box(top,s.steel,[0,0,.122],[1.974,1.247,.259],.09,2);
   box(top,indigo,[0,0,.218],[1.827,1.119,.206],.065,2);
   for(let i=0;i<6;i++){
    const x=(i%3-1)*.566,y=(i<3?1:-1)*.277;
    cylinder(top,s.brass,[x,y,.353],.231,.152,20).rotation.x=PI/2;
    dome(top,bulb,[x,y,.426],.184,12).scale.z=.49;
   }
  }
 }
 weld(seats);
 seats.traverse(obj=>{obj.castShadow=false});
 // Stadium pennants in the foreground and at the back rim.
 const crowd=group(scene);
 const angle=[-.83,-1.14,-1.38,-1.56,-1.78,.88,1.15,1.39,1.61,1.86];
 const flags=angle.map((a,i)=>{
  const mast=group(crowd,7.5*sin(a),-.79,-7.5*cos(a));
  mast.rotation.y=-a*.66;
  const g=group(mast);
  cylinder(g,s.chrome,[0,.567,0],.025,1.19,10);
  dome(g,s.canary,[0,1.175,0],.052,10);
  const shape=new T.Shape();
  shape.moveTo(0,0);shape.lineTo(.78,-.207);shape.lineTo(0,-.427);shape.closePath();
  const fabric=new T.ExtrudeGeometry(shape,{steps:1,depth:.023,bevelEnabled:false});
  mesh(g,fabric,[s.canary,teal,s.lacquer,s.ivory][i%4],.011,1.102,.012);
  return {g,a,i};
 });
 const flight=group(parent);
 const balloons=Array.from({length:18},(_,i)=>{
  const side=i%2===0?-1:1;
  const j=Math.floor(i/2),x=side*(j<3?8.64+hash(i)*2.2:9.17+hash(i)*6.1);
  const y=j<3?1.74+.947*j+hash(i+4):3.39+hash(i+73)*7.18,z=-7.67-hash(141+i)*9.18;
  const balloon=group(flight,x,y,z);
  const scale=.41+hash(76+i)*.391;
  const mat=[teal,s.canary,s.lacquer,s.ivory,soft,s.canary][i%6];
  const skin=dome(balloon,mat,[0,0,0],1,24);
  skin.scale.set(.881,1.09,.881);
  mesh(balloon,new T.ConeGeometry(.119,.21,12),mat,0,-1.103,0);
  tube(balloon,s.ivory,[[0,-1.05,0],[.13,-2,0],[-.24,-2.57,.13],[-.18,-3.19,.11]],.017,16,6);
  balloon.scale.setScalar(scale);weld(balloon);
  return {balloon,x,y,z};
 });
 return (b:number)=>{
  scene.visible=b<32;
  for(const {g,i} of flags)g.rotation.z=sin(b*2.47+i*3)*.297-.113;
  flight.visible=b<32;
  balloons.forEach(({balloon,x,y},i)=>{
   balloon.position.x=x+sin(i+b*.638)*.37;
   balloon.position.y=y+.37*sin(i*4+b*.78)+.19*(b-24);
   balloon.rotation.z=.19*sin(i*3+.64*b);
  });
 }
}
