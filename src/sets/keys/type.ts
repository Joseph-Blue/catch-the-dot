import {desk} from './props';
import * as T from 'three';
import paths from '../../data/typepaths.json';
import {group,mesh,paint,box,weld,Studio,lerp3,flat,Material,ink,texture,dome} from '../vinyl/studio';
import {lerp,hash,ramp,smooth} from '../../time';
import {plain,bone,blue,spark,dot,arrow} from '../../art/draw';
const source=paths as Record<string,(string|number)[][]>;
export class TypeCase {
 cache=new Map<string,T.BufferGeometry>();
 glyph(ch:string){
  if(!this.cache.has(ch)){
   const path=new T.ShapePath(),x=(u:number)=>(u-500)*.001,y=(v:number)=>(v-378)*.001;
   if(!source[ch])throw Error('missing glyph: '+ch);
   for(const command of source[ch]){
    const v=command.slice(1) as number[];
    if(command[0]==='M')path.moveTo(x(v[0]),y(v[1]));
    else if(command[0]==='L')path.lineTo(x(v[0]),y(v[1]));
    else if(command[0]==='C'&&v.length===6)path.bezierCurveTo(x(v[0]),y(v[1]),x(v[2]),y(v[3]),x(v[4]),y(v[5]));
    else if(!v.length)path.currentPath?.closePath()
   }
   const geo=new T.ExtrudeGeometry(path.toShapes(),{depth:.148,bevelEnabled:true,bevelSegments:2,steps:1,bevelThickness:.008,bevelSize:.0065,curveSegments:5});
   geo.applyMatrix4(new T.Matrix4().set(1,.097,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1));
   this.cache.set(ch,geo)
  }
  return this.cache.get(ch)!
 }
 line(parent:T.Object3D,txt:string,face:Material,sides:Material){
  const root=group(parent);
  const chars=Array.from(txt,(ch,i)=>{
   const o=new T.Mesh(this.glyph(ch),[face,sides]);
   o.position.x=(i-(txt.length-1)*.5);o.castShadow=true;o.receiveShadow=true;root.add(o);
   return o
  });
  return {root,chars}
 }
}
export function mkKeyboard(s:Studio){
 const stage=group(s.world);
 const deck=group(stage);
 desk(s,stage);
 const paintA=paint('#f9f2d9',.315),paintB=paint('#e9d9ae',.37),paintC=paint('#ed734a',.34);
 const dark=paint('#131827',.32),base=paint('#1f30de',.25,.17),violet=paint('#5b6aff',.27),glowMint=flat('#70fefb');
 const body=group(deck),meter=group(deck);
 box(body,dark,[0,0,-.54],[15.56,7.54,.83],.36,5);
 box(body,base,[0,0,-.316],[15.51,7.46,.82],.32,5);
 box(body,s.chrome,[0,-.31,-.105],[15.12,6.18,.424],.24,3);
 box(body,dark,[0,-.31,-.096],[15,6.066,.441],.22,3);
 box(body,dark,[0,3.109,.057],[14.92,.895,.18],.08,3);
 for(let j=0;j<21;j++){
  box(meter,j<12?glowMint:j<16?s.canary:s.lacquer,[-2.25+j*.171,3.12,.197],[.088,.31+(j%4)*.041,.024],.012);
 }
 for(let j=0;j<26;j++)box(body,s.ebony,[1.93+j*.084,3.13,.188],[.051,.528,.027],.01);
 for(let j=0;j<11;j++)box(body,s.steel,[4.32+j*.085,3.119,.19],[.051,.529,.028],.013);
 for(let d=-1;d<=1;d+=2)for(let v=-1;v<=1;v+=2){
  const a=group(body,d*7.27,v*3.46,.128);
  box(a,s.steel,[0,0,0],[.18,.18,.062],.028);
  box(a,s.ebony,[0,0,.034],[.12,.025,.007],.003).rotation.z=.72
 }
 weld(body);
 const panel=texture(1024,c=>{
  c.fillStyle='#121021';c.fillRect(0,0,1000,1000);
  c.scale(1,5.2);
  spark(c,87,84,59,'#59f6f3',0,8,.34);
  plain(c,'CODEX',352,84,121,'#fff5c9','mono');
  plain(c,'AGENT',770,84,121,'#8ef9f8','mono')
 },196);
 const v=mesh(body,new T.PlaneGeometry(3.71,.713),new T.MeshBasicMaterial({map:panel}),-4.45,3.115,.154);v.castShadow=false;
 const lit=Array.from({length:3},(_,j)=>dome(body,j===0?s.lacquer:glowMint,[5.812+j*.45,3.12,.166],.133,24));
 const rowDefs=[
  ['?','!','@','#','%','+','1','2','3','4','5','6'],
  ['Q','W','E','R','T','Y','U','I','O','P','[',']'],
  ['A','S','D','F','G','H','J','K','L',';','<','>'],
  ['Z','X','C','V','B','N','M',',','.','/','↑','←'],
  ['Esc','Ctrl','Alt','输入消息','⌫','发送']
 ];
 const keymap:Record<string,T.Group>={};
 const keys:{g:T.Group,x:number,y:number,j:number,i:number,word:string}[]=[];
 const shapes=new Map<string,T.BufferGeometry>();
 function cap(m:Material,g:T.Group,ww:number,hh:number,z:number,size:number,r:number){
  const code=[ww,hh,z,size,r].join('-');
  if(!shapes.has(code)){const obj=box(g,m,[0,0,z],[ww,hh,size],r,3);shapes.set(code,obj.geometry);return obj}
  return mesh(g,shapes.get(code)!,m,0,0,z)
 }
 for(let j=0;j<rowDefs.length;j++){
  let xx=-7.256;
  for(let i=0;i<rowDefs[j].length;i++){
   const word=rowDefs[j][i],unit=j===4?[1,1.18,1.18,4.12,1.08,3.44][i]:1;
   const w=unit*1.211-.053,h=1.093;const x=xx+.6055*unit,y=2.005-j*1.154;
   xx+=1.211*unit;
   const g=group(deck,x,y,.13),send=word==='发送',space=word==='输入消息';
   const yellowKey=word==='?'||word==='!'||word==='Esc',alt=word==='Ctrl'||word==='Alt'||word==='⌫'||i===11;
   const frame=send?s.lacquer:yellowKey?s.canary:alt?violet:space?paintA:j===0?paintB:paintA;
   cap(dark,g,w,h,.038,.25,.1);
   cap(send?paintC:frame,g,w-.038,h-.032,.293,.482,.109);
   cap(frame,g,w-.142,h-.116,.483,.267,.112);
   const tex=texture(send||space?1024:224,c=>{
    const ratio=(w-.19)/(h-.18);
    c.scale(1,ratio);const cy=500/ratio;
    let fg=alt||send?bone:ink;
    if(send){
     plain(c,word,343,cy-1,142,fg);
     c.strokeStyle=bone;c.lineJoin='round';c.lineWidth=21;c.beginPath();
     c.moveTo(821,cy-58);c.lineTo(821,cy+12);c.lineTo(641,cy+12);c.stroke();
     arrow(c,755,cy+12,Math.PI,138,29,bone)
    }else if(space){
     plain(c,word,424,cy,114,'#222b75');
     for(let n=0;n<3;n++)dot(c,740+n*58,cy+32,17,blue)
    }else if(word==='⌫'){
     arrow(c,762,cy,Math.PI,567,158,bone);
    }else{
     plain(c,word,500,cy,Math.min(539,848/word.length),fg,word==='↑'||word==='←'?'Block':'mono');
    }
   },224);
   const mat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,alphaTest:.08});
   const face=mesh(g,new T.PlaneGeometry(w-.19,h-.18),mat,0,0,.62);face.castShadow=false;
   keys.push({g,x,y,j,i,word});keymap[word]=g;
  }
 }
 let ball=dome(stage,s.dotPaint,[0,0,0],.491,80);
 function draw(b:number,hit:number){
  for(const [i,bar] of meter.children.entries()){
   bar.scale.y=.64+.39*Math.cos(b*10-i*.58)+.61*hit;
  }
  lit.forEach((v,i)=>{v.scale.setScalar(.67+.45*Math.max(0,Math.cos((b-i*.46)*4.1)))});
  const contacts=['?','R','M','发送'];
  const q=ramp(-.534,2.73,b),phase=q*3,step=Math.min(Math.floor(phase),2),u=phase-step;
  for(const {g,x,y,i,j,word} of keys){
   const ripple=b*.92-i*.23+j*.38;
   const contact=contacts.indexOf(word);
   const tap=contact===-1?.55*Math.max(0,Math.sin(ripple*3.5))**5:Math.exp(-Math.abs(b-(-.534+1.088*contact))*7);
   const scatter=smooth(3.07+hash(i+j*4)*.13,3.88,b);
   g.position.set(x+scatter*x*.77,y+scatter*y*.57,.195+.085*Math.sin(ripple*3)-tap*.22+scatter*(3+hash(72+i+j*9)*3.96));
   g.rotation.y=scatter*(i-6)*.33;g.rotation.x=scatter*j*1.53;
  }
  const bounce=4*u*(1-u),after=ramp(2.73,3.8,b);
  const a=keymap[contacts[step]].position,d=keymap[contacts[step+1]].position;
  const x=lerp(a.x,d.x,u)*(1-after),y=lerp(a.y,d.y,u)*(1-after);
  const z=lerp(Math.min(.23,lerp(a.z,d.z,u))+1.11+bounce*1.47,8.56,after**1.225);
  ball.position.set(x,y,z);
  const squish=.097*Math.exp(-Math.abs(phase-Math.round(phase))*9)*(1-after);
  ball.scale.setScalar(1+after**1.49*2.69+squish);
  ball.scale.z*=1+.104*bounce-1.9*squish;
  const follow=smooth(1,2.6,b);
  const lift=smooth(2.73,3.8,b);
  // Pull out over the R-to-M bounce without jumping to a second lens.
  const wide=smooth(.26,1.59,b);
  const eye=lerp3([x-.71,y-1.16-1.98*smooth(-.5,.32,b),5.13+q*4.62],
    [2.7+follow*2.96-lift*5.55,-6.61+1.44*follow+lift*4.93,7.75-3.74*follow+lift*6.66],wide);
  const center=lerp3([x+1.28*(1-smooth(-.34,.53,b)),y-.113,1.46],[x+.07,y+.04,1.14+lift*6.66],wide);
  s.aim(eye,center,lerp(42,60-15*follow+8*lift,wide),lerp(-.175+.13*b,.172-.44*follow+lift*.71,wide),1.4,lift*.41+.15*hit,[x,y,z]);
 }
 return {stage,draw,deck,keys}
}
