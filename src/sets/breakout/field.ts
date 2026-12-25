import * as T from 'three'
import {Studio,mesh,group,ring,cylinder,box,flat,ink,red,blue,milk,mint,pink,yellow,turn,text,tube,texture,paint,print,weld,annulus,dome,TAU,PI,XYZ} from '../vinyl/studio'
import {hash,lerp,frac,arc,ramp,smooth} from '../../time'
import {batAt,batZ} from './score'
const {sin,cos}=Math;
const aqua='#03d8cc',apricot='#ffd72c';
function paperBand(){
 const m=texture(2048,c=>{
  c.fillStyle='#ffefce';c.fillRect(0,0,1000,1000);
  c.fillStyle='#fff9de';c.fillRect(79,0,842,1000);
  for(let i=0;i<57;i++){c.fillStyle='#507fde33';c.fillRect(39,i*1000/57,922,.92)}
  for(let i=0;i<41;i++){c.fillStyle='#3d7cd02f';c.fillRect(79+i*21,0,.77,1000)}
  for(const side of [-1,1]){
   c.save();c.translate(500,0);c.scale(side,1);
   c.fillStyle='#eb5623';c.fillRect(421,0,2.7,1000);
   c.fillStyle='#242167';c.fillRect(462,0,4,1000);
   for(let j=0;j<25;j++){
    c.fillStyle='#19162b';c.beginPath();c.ellipse(442,20+40*j,7.3,8.3,0,0,TAU);c.fill();
    c.fillStyle='#d67c46';c.beginPath();c.ellipse(441,21.7+40*j,5.2,5.9,0,0,TAU);c.fill();
   }
   for(let j=0;j<160;j++){
    c.fillStyle='#2735c5';c.fillRect(479,j*6.25,j%10===0?20:7,1.8)
   }
   for(let j=0;j<120;j++){
    c.fillStyle='#d6925066';c.fillRect(408,j*1000/120,1.4,5.6);
   }
   c.restore()
  }
  // Banknote-like screen-printed speed markings underneath the glass.
  c.save();c.translate(500,535);c.scale(1,1.14);
  const rich='#162fe8',line='#fe603a';
  for(let j=0;j<36;j++){
   c.rotate(TAU/36);
   c.fillStyle=j%3?'#ed822025':'#f6d02f57';
   c.beginPath();c.moveTo(-10,-149);c.lineTo(12,-149);c.lineTo(4,-281-55*hash(903+j));c.closePath();c.fill()
  }
  for(const [i,r] of [163,155,144,133].entries())annulus(c,i===1?line:rich,r,i===1?7.5:2.7,0,0);
  for(let i=0;i<48;i++){c.rotate(TAU/48);c.fillStyle=rich;c.fillRect(-1,137,2,5)}
  c.fillStyle='#2626c7';c.beginPath();c.arc(0,0,127,0,TAU);c.fill();
  c.save();c.translate(-10,0);c.rotate(-.17);
  c.beginPath();c.moveTo(-76,-43);c.lineTo(89,-19);c.lineTo(-76,56);c.lineTo(-48,7);c.lineTo(47,-15);c.lineTo(-50,-6);c.closePath();c.fillStyle=milk;c.fill();
  c.fillStyle=apricot;c.beginPath();c.moveTo(-38,19);c.lineTo(42,-6);c.lineTo(-24,46);c.closePath();c.fill();
  c.restore();c.restore();
  for(const side of [-1,1]){
    c.save();c.translate(500+side*300,531);c.rotate(side*.17);
    for(let j=0;j<4;j++){
     c.fillStyle=j%2===0?rich:'#ff512a';
     c.beginPath();c.moveTo(-41,-72+41*j);c.lineTo(0,-98+41*j);c.lineTo(41,-72+41*j);c.lineTo(41,-54+41*j);c.lineTo(0,-80+41*j);c.lineTo(-41,-54+41*j);c.closePath();c.fill()
    }
    c.restore()
  }
  c.save();c.translate(492,967);c.scale(1,1.14);
  text(c,'R E P L Y    /    T O K E N',18,rich,0,0);c.restore();
 },1792);
 m.wrapT=T.RepeatWrapping;return m
}
export function stage(s:Studio){
 const g=group(s.world),base=group(g);
 const redRubber=paint('#f34d3e',.3),cyan=paint(aqua),inkBlue=paint('#191a69',.34),indigo=paint('#2534dc',.26,.08);
 const right=7.125;
 box(base,inkBlue,[0,-.64,0],[14.5,.71,12.62],.26,5);
 box(base,indigo,[0,-.44,0],[14.7,.45,12.6],.19,3);
 box(base,s.chrome,[0,-.203,0],[14.51,.19,12.54],.091,3);
 const paper=paperBand(),mat=print(paper,'#ffffff',.41);
 const plane=mesh(g,new T.PlaneGeometry(13.74,12.21).rotateX(-PI/2),mat,0,0,0);plane.castShadow=false;
 for(const d of [-1,1]){
  const edge=group(base,d*right,0,0);
  box(edge,s.canary,[0,.04,0],[.62,.38,12.64],.158,4);
  box(edge,s.chrome,[-d*.26,.226,0],[.135,.196,12.11],.061,4);
  box(edge,redRubber,[-d*.306,.35,0],[.125,.22,12.09],.059,4);
  box(edge,s.ebony,[.064*d,.212,0],[.266,.068,11.31],.027,2);
  for(let j=0;j<27;j++){
   const m=(j%6===0||j%6===1)?cyan:s.ivory;
   box(edge,m,[.065*d,.25,j*.412-5.356],[.155,.032,.304],.014,1)
  }
  for(const side of [-1,1]){
   const loc=group(edge,0,.16,side*5.92);
   cylinder(loc,s.chrome,[0,.06,0],.271,.127,24);
   cylinder(loc,s.ebony,[0,.136,0],.183,.058,6);
   box(loc,s.steel,[0,.168,0],[.213,.024,.044],.009).rotation.y=d*side*.89
  }
  const axle=group(base,0,-.261,6.07*d);axle.rotation.z=PI/2;
  cylinder(axle,s.chrome,[0,0,0],.276,13.81,48);
  for(const sign of [-1,1]){
   cylinder(axle,s.ebony,[0,6.213*sign,0],.304,.779,48);
   cylinder(axle,s.canary,[0,6.59*sign,0],.309,.086,48);
   cylinder(axle,s.canary,[0,5.87*sign,0],.309,.086,48);
  }
 }
 const dial=group(base,0,-.015,batZ+.659);
 box(dial,s.ebony,[0,.066,0],[12.9,.088,.79],.044);
 box(dial,indigo,[0,.131,0],[12.87,.061,.38],.021);
 box(dial,s.steel,[0,.178,0],[12.87,.104,.181],.05);
 for(let j=-36;j<=36;j++){
  box(dial,j%4?cyan:s.canary,[j*.173,.112,.298],[j%4?.022:.049,.021,j%4?.11:.17],.007,1)
 }
 weld(base);
 // Motion through variable-density paper feed in the final rack.
 return (b:number)=>{paper.offset.y=.009*Math.sin(.8*b)+smooth(94.3,99.21,b)*.19;
  const dark=smooth(82.19,84.11,b)-smooth(91.1,92.7,b);
  mat.color.setRGB(1-.69*dark,1-.26*dark,1);
 }
}
function cursorStamp(){
 return texture(1024,c=>{
  c.fillStyle='#1923a6';c.fillRect(0,0,1000,1000);
  c.save();c.scale(1,3.75);
  text(c,'接 住',183,milk,500,120);
  for(let i=0;i<3;i++)for(let d of [-1,1]){
    const x=500+(298+i*65)*d;
    c.fillStyle=i===0?yellow:mint;
    c.beginPath();c.moveTo(x,61);c.lineTo(x,196);c.lineTo(x-d*44,128);c.closePath();c.fill()
  }c.restore();
 },272)
}
export function carriage(s:Studio){
 const g=group(s.world,0,0,batZ);
 const h=group(g),p=group(g);
 const redRubber=paint('#ff4d26'),cyan=paint(aqua);
 box(h,s.ebony,[0,.32,.699],[2.645,.297,.824],.135);
 box(h,s.ivory,[0,.497,.664],[2.521,.294,.739],.145,4);
 box(h,s.canary,[0,.66,.724],[.978,.062,.323],.027);
 for(let i=-2;i<=2;i++)box(h,s.ebony,[i*.164,.696,.727],[.066,.032,.163],.016).rotation.y=.38;
 for(let d of [-1,1]){
   cylinder(h,s.chrome,[.907*d,.697,.714],.209,.047);
   cylinder(h,s.ebony,[.907*d,.731,.714],.108,.026,8);
   box(h,s.ivory,[.907*d,.753,.714],[.139,.033,.034],.012).rotation.y=.63;
   const pivot=group(p,1.629*d,.511,0);pivot.rotation.z=PI/2;
   cylinder(pivot,s.lacquer,[0,0,0],.46,.517);
   cylinder(pivot,s.chrome,[0,.248*d,0],.489,.125);
   cylinder(pivot,s.canary,[0,-.243*d,0],.492,.129);
   cylinder(pivot,s.ebony,[0,-.316*d,0],.499,.061);
   cylinder(pivot,s.chrome,[0,-.365*d,0],.392,.077);
   cylinder(pivot,cyan,[0,-.405*d,0],.294,.036);
   for(let i=-1;i<=1;i++)ring(pivot,s.chrome,[0,i*.103,0],.456,.013,42,5)
 }
 box(p,s.chrome,[0,.508,.023],[3.312,.817,.815],.201,5);
 box(p,s.ultramarine,[0,.562,.054],[3.14,.876,.789],.238,4);
 box(p,s.canary,[0,.465,-.337],[2.921,.453,.137],.059);
 box(p,redRubber,[0,.472,-.403],[2.377,.268,.041],.021);
 box(p,s.bright,[0,.61,-.402],[2.176,.029,.032],.014);
 box(p,s.ebony,[0,1.005,.049],[2.002,.102,.581],.044);
 weld(h);weld(p);
 const decal=mesh(p,new T.PlaneGeometry(1.919,.508).rotateX(-PI/2),print(cursorStamp()),0,1.06,.048);
 decal.castShadow=false;
 return (b:number)=>{
   const {x,angle,compression,since}=batAt(b);
   g.position.x=x;
   p.position.set(0,.023*sin(11*b)+.095*compression,.255*compression);
   p.rotation.y=angle;p.rotation.x=.071*compression;
   p.scale.set(1+.1*compression,1+.09*compression,1-.15*compression)
 }
}
// The game hovers above a toy landscape. The far layers are tinted toward
// the horizon, keeping the strong lacquer red reserved for the player.
function aerostat(root:T.Group,stripe:string,trim:string){
 const g=group(root);
 const map=texture(512,c=>{
  c.fillStyle='#fff7d7';c.fillRect(0,0,1000,1000);
  for(let j=0;j<12;j++){
   if(j%2===0){
    c.fillStyle=stripe;c.fillRect(j*1000/12,0,1000/12,1000);
   }
   c.fillStyle='#8071b438';c.fillRect(j*1000/12,0,4,1000);
  }
  c.fillStyle=trim;c.fillRect(0,0,1000,87);c.fillRect(0,839,1000,161);
  c.fillRect(0,812,1000,10);
 });
 const profile=[[.16,-1.31],[.41,-1],[.69,-.66],[.91,-.29],[1,.1],[.995,.36],[.917,.64],[.743,.9],[.515,1.07],[.28,1.152],[0,1.19]] as [number,number][];
 const cloth=print(map,'#ffffff',.73);
 const canopy=turn(g,cloth,0,0,profile,72);
 const pos=canopy.geometry.getAttribute('position');
 for(let i=0;i<pos.count;i++){
  const bulb=1-.026*cos(TAU*12*canopy.geometry.getAttribute('uv').getX(i));
  pos.setXYZ(i,pos.getX(i)*bulb,pos.getY(i),pos.getZ(i)*bulb);
 }
 canopy.geometry.computeVertexNormals();
 const rim=paint(trim),cord=paint('#59849e');
 cylinder(g,rim,[0,-1.3,0],.22,.13,20);
 box(g,paint('#d28e58'),[0,-1.83,0],[.47,.34,.43],.064);
 box(g,rim,[0,-1.68,0],[.497,.075,.451],.026);
 for(const x of [-1,1]) for(const z of [-1,1]){
  tube(g,cord,[[.23*x,-1.64,.19*z],[.32*x,-.945,.29*z]],.021,3,5);
 }
 weld(g);
 return g;
}
function windIsland(root:T.Group){
 const g=group(root);
 const teal=paint('#43bbad'),lime=paint('#a5db67'),rock=paint('#77bfd2');
 const cream=paint('#fff6ce'),blue=paint('#5384cc'),melon=paint('#f29a57');
 turn(g,rock,0,0,[[0,-2.4],[.41,-2.2],[1.17,-1.23],[1.82,-.72],[2,-.29],[2,-.14],[0,-.14]],10);
 cylinder(g,teal,[0,-.19,0],2.06,.33,16);
 dome(g,lime,[0,-.08,0],2.05,24).scale.y=.19;
 for(let j=0;j<7;j++){
  const a=j*2.37,x=cos(a)*1.51,z=sin(a)*1.39;
  dome(g,j%3?teal:lime,[x,.15,z],.36+.11*hash(j),12).scale.y=.86+hash(j+5);
 }
 const tower=group(g,-.18,.24,-.16);
 turn(tower,cream,0,0,[[.625,0],[.32,1.63],[0,1.63]],20);
 mesh(tower,new T.ConeGeometry(.49,.57,20),melon,0,1.91);
 cylinder(tower,melon,[0,1.57,0],.48,.1,20);
 box(tower,blue,[.08,.32,.555],[.29,.55,.094],.03);
 for(const sign of [-1,1])box(tower,blue,[sign*.285,.91,.374],[.14,.216,.089],.028);
 weld(g);
 const rotor=group(g,-.18,1.84,.53);
 for(let j=0;j<4;j++){
  const arm=group(rotor);
  arm.rotation.z=PI*j/2;
  box(arm,blue,[0,.69,0],[.094,1.38,.083],.03);
  box(arm,cream,[.126,.88,0],[.235,1.05,.069],.02);
  box(arm,melon,[.123,1.27,.02],[.253,.17,.054],.015);
 }
 dome(rotor,melon,[0,0,0],.236,16);
 weld(rotor);
 return {g,rotor};
}
function glider(root:T.Group){
 const g=group(root);
 // Pleated wings echo the paper-plane emblem printed on the board.
 const paper=paint('#fffde9'),fold=paint('#ffe17c');
 paper.side=fold.side=T.DoubleSide;
 const tip=[1.39,.16,0];
 for(const d of [-1,1]){
  const keel=[-.65,-.33,0],crease=[-1,.14,.14*d],wing=[-.95,.22,1.13*d];
  for(const [end,mat] of [[wing,paper],[keel,fold]] as const){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute([...tip,...crease,...end],3));
   geo.computeVertexNormals();mesh(g,geo,mat);
  }
 }
 const path=(k:number)=>new T.Vector3(-9+6.2*(k-8.54),-2.78+.74*sin((k-8.54)*1.15),-22.8-1.25*(k-8.54));
 const ribbon=new T.BufferGeometry(),v=new T.BufferAttribute(new Float32Array(37*6),3);
 const idx:number[]=[];
 for(let i=0;i<36;i++){const a=2*i;idx.push(a,a+1,a+2,a+1,a+3,a+2)}
 ribbon.setAttribute('position',v);ribbon.setIndex(idx);
 const haze=new T.MeshBasicMaterial({color:'#e7fcff',transparent:true,opacity:.66,side:T.DoubleSide,depthWrite:false});
 mesh(root,ribbon,haze).frustumCulled=false;
 return (u:number)=>{
  const p=path(u),axis=path(u+.025).sub(p).normalize();
  g.position.copy(p);g.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),axis);
  g.rotateX(-.46+.25*sin(.93*u));
  for(let i=0;i<37;i++){
   const q=i/36,pt=path(u-.129-q*1.72);
   for(let k=0;k<2;k++)v.setXYZ(2*i+k,pt.x,pt.y+(k?1:-1)*.087*(1-q),pt.z);
  }
  v.needsUpdate=true;
 };
}
export function sky(s:Studio){
 const skyRoot=group(s.world);
 const u={phase:{value:0}};
 const m=new T.ShaderMaterial({
  uniforms:u,depthWrite:false,depthTest:false,
  vertexShader:'varying vec2 st;void main(){st=position.xy;gl_Position=vec4(position.xy,1.,1.);}',
  fragmentShader:`varying vec2 st;uniform float phase;
   void main(){
    vec2 p=st*vec2(1.777,1.);
    vec3 a=vec3(.028,.251,.88),b=vec3(.08,.823,.96);
    vec3 col=mix(a,b,smoothstep(-1.25,1.29,-st.y+.12*st.x));
    vec2 sun=p-vec2(1.48,.91);
    col+=vec3(.58,.56,.20)*exp(-1.39*dot(sun,sun));
    float v=st.y+.24*st.x+phase*.008;
    col+=vec3(.075,.061,.03)*pow(.5+.5*sin(26.*v+1.5*sin(13.*v)),3.)*smoothstep(.4,1.15,st.x);
    gl_FragColor=vec4(col,1.);
    #include <colorspace_fragment>
   }`
 });
 const o=new T.Mesh(new T.PlaneGeometry(2,2),m);o.frustumCulled=false;o.renderOrder=-500;skyRoot.add(o);
 const skyTints=['#fffbe1','#c9eeff','#90dcfb'].map((tone,i)=>{
  const m=paint(tone,.98);
  m.emissive.set(i===0?'#566884':i===1?'#5d8fb6':'#4f91c5');
  return m;
 });
 const clouds=Array.from({length:26},(_,j)=>{
  const g=group(skyRoot),layer=j%3;
  const span=3+hash(j+.4)*2.2,count=5+j%5;
  for(let k=0;k<count;k++){
   const a=k/(count-1),d=sin(PI*a),size=.51+(.32+hash(j*51+k)*.63)*d;
   const puff=dome(g,skyTints[layer],[(a-.5)*span,.22*d+.23*hash(j*25+k),hash(k+j*15)-.51],size,14);
   puff.scale.set(1.21,.52+.44*hash(j*21+k),.93);
  }
  weld(g);
  const a=j*2.398,dist=14+layer*6;
  const x=cos(a)*dist,z=sin(a)*dist-5-layer*2+(j===9?6:j===0?-9:j===21?7:0);
  g.scale.setScalar(.84+hash(j+31)*.72);
  g.rotation.y=(hash(j+12)-.5)*.92;
  return {g,x,y:-5.1-layer*4-hash(j+43)*1.9,z,v:.37-layer*.081};
 });
 const islands=windIsland(skyRoot);
 const peach=aerostat(skyRoot,'#ff9778','#f8bb64');
 const blue=aerostat(skyRoot,'#6b7edf','#ffe468');
 const plane=glider(skyRoot);
 skyRoot.traverse(n=>{n.castShadow=false;n.receiveShadow=false});
 return (b:number)=>{
  const t=b-68;
  u.phase.value=t;
  clouds.forEach(({g,x,y,z,v},j)=>{
   g.position.set(x+v*(t-5),y+.21*sin(j+t*.48),z-.27*t);
  });
  const {g,rotor}=islands;
  g.position.set(-11.27-.114*t,-6.56+.32*sin(t*.57),1.46-.217*t);
  g.scale.setScalar(.904);g.rotation.set(-.57,.54,.026*sin(t*.69));
  rotor.rotation.z=-t*.67+.36;
  peach.position.set(13.42-.283*t,-3.42+.14*t,-5.68+.56*t);
  peach.rotation.set(-.55,.24*t,.083*cos(t*.89));
  blue.position.set(-18.54+.268*t,-4.73+.166*t,-7.09+.22*t);
  blue.rotation.set(-.38,-.18*t,.128*sin(t*.62));
  blue.scale.setScalar(.84);
  plane(t);
 };
}
