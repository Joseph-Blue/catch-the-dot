import * as T from 'three';
import {plain} from '../../art/draw';
import {arc, smooth} from '../../time';
import {box, flat, group, mesh, texture, weld, type Studio} from '../vinyl/studio';

const width=4.355, height=1.55;

// The transfer dialog stalls at 99%. A projector rises from the divider
// between the file icons and the progress meter, inside the CRT assembly.
function panes(parent:T.Group){
 const map=texture(1536,c=>{
  c.scale(1,width/height);
  const h=height/width*1000;
  const bg=c.createLinearGradient(0,0,0,h);
  bg.addColorStop(0,'#143a8c');bg.addColorStop(.55,'#062451');bg.addColorStop(1,'#071541');
  c.fillStyle=bg;c.fillRect(0,0,1000,h);
  const g=c.createLinearGradient(0,0,1000,0);
  g.addColorStop(0,'#132a97');g.addColorStop(.6,'#1369b9');g.addColorStop(1,'#008baf');
  c.fillStyle=g;c.fillRect(8,8,984,88);
  c.fillStyle='#83fcff';c.fillRect(9,96,982,3);
  c.fillStyle='#5eebff18';
  for(let k=12;k<990;k+=43)c.fillRect(k,99,1.8,h-100);
  for(let k=106;k<h-6;k+=43)c.fillRect(7,k,986,1.8);
  for(let k=5;k<h-6;k+=8){
   c.fillStyle='#5fe8fc0f';c.fillRect(6,k,986,2);
  }
  plain(c,'落地记录',102,49,57,'#efffff','Block','left');
  for(const x of [839,916]){
   c.fillStyle='#adffff';c.fillRect(x,20,64,64);
   c.fillStyle='#13295b';c.fillRect(x+3,23,61,61);
   c.fillStyle='#0e4783';c.fillRect(x+4,24,56,56);
  }
  c.fillStyle='#c0fcff';c.fillRect(852,64,34,7);
  c.save();c.translate(948,52);c.rotate(.7854);c.fillRect(-20,-4,40,8);c.fillRect(-4,-20,8,40);c.restore();
  const size=70, x=47;
  plain(c,'当然，这并不意味着我在否认',x,174,size,'#f5fbff','Block','left');
  plain(c,'你确实掉下去了',x,266,size,'#ffe03c','Block','left');
  plain(c,'这一事实。',x+size*7,266,size,'#f5fbff','Block','left');
  c.strokeStyle='#a4fbff';c.lineWidth=6;c.strokeRect(3,3,994,h-6);
  c.strokeStyle='#77baff';c.lineWidth=2;c.strokeRect(11,108,978,h-119);
 },Math.round(1536*height/width));
 const face=new T.MeshBasicMaterial({map,transparent:true,opacity:.97,depthWrite:false});
 const win=mesh(parent,new T.PlaneGeometry(width,height),face);
 win.renderOrder=6;
 const glass=new T.MeshBasicMaterial({color:'#1477e8',transparent:true,opacity:.38,depthWrite:false});
 const back=box(parent,glass,[0,0,-.052],[width+.037,height+.037,.097],.015);
 back.renderOrder=4;
 const gleam=flat('#b2ffff');
 const rim=group(parent);
 for(const side of [-1,1]){
  box(rim,gleam,[side*width/2,0,.005],[.018,height,.024],.003);
  box(rim,gleam,[0,side*height/2,.005],[width,.018,.024],.003);
  box(rim,gleam,[0,side*height/2,-.101],[width,.011,.011],.002);
 }
 weld(rim);
 const shine=new T.MeshBasicMaterial({color:'#78faff',transparent:true,opacity:.16,depthWrite:false,blending:T.AdditiveBlending});
 const scan=mesh(parent,new T.PlaneGeometry(width,.082),shine,0,0,.012);scan.renderOrder=7;
 return scan;
}

// Raised two-tone enamel shield with a miniature exclamation mark.
function emblem(s:Studio,parent:T.Group){
 const badge=group(parent,-1.994,.56,.047);
 const face=new T.Shape();
 face.moveTo(0,.192);face.lineTo(.17,.136);face.lineTo(.151,-.067);face.lineTo(.086,-.15);
 face.lineTo(0,-.207);face.lineTo(-.086,-.15);face.lineTo(-.151,-.067);face.lineTo(-.17,.136);face.closePath();
 const frame=new T.ExtrudeGeometry(face,{depth:.031,bevelThickness:.009,bevelSize:.012,bevelSegments:2});
 mesh(badge,frame,s.gold);
 const inset=mesh(badge,new T.ShapeGeometry(face),flat('#ffe334'),0,0,.042);
 inset.scale.setScalar(.91);
 box(badge,s.ebony,[0,.052,.058],[.053,.137,.026],.008);
 box(badge,s.ebony,[0,-.079,.058],[.053,.052,.026],.008);
 return badge;
}

export function landingLog(s:Studio,desk:T.Group){
 const rig=group(desk,0,-.82,.052);
 const port=group(rig);
 box(port,s.ebony,[0,-.015,0],[1.33,.115,.16],.025);
 box(port,s.steel,[0,-.009,.022],[1.28,.095,.158],.021);
 box(port,flat('#1c487a'),[0,-.011,.097],[1.13,.056,.032],.012);
 box(port,flat('#79ffff'),[0,-.01,.117],[1.03,.025,.019],.009);
 weld(port);
 const glass=group(rig);
 const scan=panes(glass),shield=emblem(s,glass);
 // The beam has a fixed foot on the CRT and follows both edges of the window.
 const geom=new T.PlaneGeometry(1,1);
 const beam=mesh(rig,geom,new T.ShaderMaterial({
  transparent:true,side:T.DoubleSide,depthWrite:false,
  vertexShader:`varying vec2 st; void main(){st=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
  fragmentShader:`varying vec2 st;
   void main(){
    float d=min(st.x,1.-st.x);
    float fan=.56*pow(1.-st.y,3.)+.54*exp(-d*170.);
    float ray=pow(.5+.5*cos(st.x*87.9646),16.);
    gl_FragColor=vec4(.012+.35*fan,.42+.51*fan+.44*ray,1.,.45+fan*.45+ray*.2);
   }`
 }));
 beam.frustumCulled=false;beam.renderOrder=3;
 rig.traverse(o=>{o.castShadow=o.receiveShadow=false});
 const p=new T.Vector3();
 return (t:number)=>{
  const raise=smooth(104.98,105.24,t),lower=smooth(107.24,107.58,t);
  const open=raise-lower;
  rig.visible=open>0;
  if(!rig.visible)return;
  port.scale.setScalar(Math.min(open*3,1));
  const spring=arc((t-105.1)/.32);
  const lift=1.173*open+.019*spring;
  glass.position.set(.086*open,lift,.175+.893*open);
  glass.rotation.set(-.106+.035*open,.24+.076*(1-open),-.024);
  glass.scale.set(open*(1+.024*spring),open,open);
  glass.updateMatrix();
  shield.rotation.y=.18*Math.sin((t-105.28)*4)-.37*(1-open);
  scan.position.y=.724-1.46*smooth(105.16,107.38,t);
  for(let i=0;i<2;i++){
   const sign=2*i-1;
   p.set(sign*width/2,-height/2,-.04).applyMatrix4(glass.matrix);
   geom.attributes.position.setXYZ(i,p.x,p.y,p.z);
   geom.attributes.position.setXYZ(2+i,sign*.485*port.scale.x,0,.116);
  }
  geom.attributes.position.needsUpdate=true;
 };
}
