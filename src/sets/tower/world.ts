import * as T from 'three';
import {Studio,XYZ,group,box,paint,flat,mesh,cylinder,texture,print,seed,dome,weld,PI,TAU,cos,sin,V} from '../vinyl/studio';

export const H=1.52,GAP=1.54,BASE=-(GAP+H*7);
export const seat=(i:number)=>-GAP-H*(i+.5);

function pane(color:string,lit:boolean){
 const tex=texture(192,c=>{
   c.fillStyle=color;c.fillRect(0,0,1000,1000);
   c.globalAlpha=.2;c.fillStyle='#f3fcff';
   c.beginPath();c.moveTo(350,0);c.lineTo(860,0);c.lineTo(0,980);c.lineTo(0,440);c.fill();
   c.globalAlpha=.11;c.beginPath();c.moveTo(960,0);c.lineTo(1040,0);c.lineTo(1000,110);c.lineTo(176,1000);c.lineTo(80,1000);c.fill();
   c.globalAlpha=.65;c.fillStyle=lit?'#fff3c4':'#0d277d';c.fillRect(0,0,1000,106);
 });
 return print(tex,'#ffffff',.24);
}
function signage(text:string,bg:string,fg:string){
 const tex=texture(256,c=>{
  c.fillStyle=bg;c.fillRect(0,0,1000,1000);
  c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';
  c.font='900 '+(text.length>1?461:756)+'px Block,"Noto Sans CJK SC",sans-serif';
  c.fillText(text,500,464)
 });
 return print(tex);
}
export function palette(s:Studio){
 const stripes=texture(384,c=>{
   c.fillStyle='#ffbf11';c.fillRect(0,0,1000,1000);
   c.fillStyle='#221725';
   for(let i=-1;i<6;i++){
    c.beginPath();c.moveTo(i*208+85,0);c.lineTo(i*208+195,0);c.lineTo(i*208+92,1000);c.lineTo(i*208-18,1000);c.fill();
   }
 },96);
 return {
  cobalt:s.ultramarine,cream:s.ivory,black:s.ebony,chrome:s.chrome,steel:s.steel,red:s.lacquer,
  gold:s.gold,canary:s.canary,metal:s.brass,
  glint:flat('#fffee4'),earth:paint('#e6a437',.44),lemon:paint('#ffed84',.34),orange:paint('#ff812e',.3),coral:paint('#ff6585',.34),blush:paint('#ffbfa9',.28),lilac:paint('#9a90fb',.24),
  green:paint('#2cc089',.29),aqua:paint('#36e0de',.27),navy:paint('#182284',.23),sky:paint('#87f7ff',.26),white:paint('#fffdeb',.32),
  sea:paint('#00a68a'),lime:paint('#cbef3a'),stripe:print(stripes),
  blueGlass:pane('#1886cc',false),greenGlass:pane('#1babc1',false),orangeGlass:pane('#ffcb40',true),
  badge:[signage('对','#fff7df','#1337e0'),signage('成立','#fff7df','#fa4922')],
 };
}
export type Paints=ReturnType<typeof palette>;
export function bar(g:T.Group,mat:T.Material,a:XYZ,b:XYZ,r:number,s=8){
 const start=V(...a),end=V(...b),dir=end.clone().sub(start);
 const m=cylinder(g,mat,[(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5],r,dir.length(),s);
 m.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());
 return m;
}
export function strut(g:T.Group,mat:T.Material,a:XYZ,b:XYZ,w:number,d=w){
 const m=box(g,mat,[(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5],[w,V(...a).distanceTo(V(...b)),d],0);
 m.quaternion.setFromUnitVectors(V(0,1,0),V(...b).sub(V(...a)).normalize());return m;
}
function tree(g:T.Group,m:Paints,x:number,y:number,z:number,s=1){
 cylinder(g,m.earth,[x,y+.2*s,z],.044*s,.44*s,9);
 const k=dome(g,m.green,[x,y+.55*s,z],.246*s,12);k.scale.y=1.43;
 const t=dome(g,m.lime,[x+.09*s,y+.52*s,z+.05*s],.154*s,12);t.scale.y=1.25;
}
export function storey(parent:T.Group,m:Paints,index:number,invert:boolean){
 const g=group(parent),it=invert?1:0;
 const paintA=invert?[m.red,m.orange,m.coral][index%3]:[m.cobalt,m.aqua,m.navy][index%3];
 const paintB=invert?m.blush:m.sky;
 const sub=invert?m.red:m.cobalt;
 const paintC=index===0?m.white:m.cream;
 box(g,paintB,[0,-.687,0],[3.85,.142,2.99],.064,1);
 box(g,paintA,[0,-.55,0],[3.86,.204,2.98],.077,1);
 box(g,paintC,[0,.067,0],[3.652,1.185,2.824],.127,2);
 box(g,paintA,[0,.652,0],[3.85,.19,2.98],.074,1);
 box(g,paintC,[0,.732,0],[3.63,.057,2.79],.027,1);
 for(let face=0;face<4;face++){
   const length=(face%2)?2.83:3.65, depth=(face%2)?1.825:1.41;
   const side=group(g);side.rotation.y=face*PI*.5;
   const n=face%2?3:4;
   for(let i=0;i<n;i++){
    const x=(i-(n-1)*.5)*(length-.06)/n,top=.071;
    const gl=seed(index*52+i+face*5)>.71?m.orangeGlass:(invert?m.greenGlass:m.blueGlass);
    box(side,sub,[x,top,depth-.014],[.73,.784,.088],.044,1);
    box(side,paintB,[x,top,depth+.001],[.677,.724,.069],.03,1);
    box(side,gl,[x,top,depth+.03],[.591,.644,.055],.026,1);
    box(side,m.white,[x+.014,top+.1,depth+.061],[.59,.036,.022],0);
    box(side,m.cream,[x,-.317,depth+.031],[.803,.08,.15],.029,1);
   }
   if(face===0||face===2){
    const x=(index%2?1:-1)*.899;
    box(side,paintB,[x,-.398,depth+.113],[1.82,.105,.328],.033,1);
    box(side,paintA,[x,-.326,depth+.256],[1.808,.143,.094],.024,1);
    for(let j=0;j<7;j++)box(side,m.cream,[x+(j-3)*.276,-.218,depth+.26],[.039,.214,.042],0);
    box(side,m.cream,[x,-.116,depth+.26],[1.814,.064,.062],.026,1);
    if(index%2===0){
      cylinder(side,m.earth,[x-.59,-.234,depth+.136],.111,.204,12);
      for(const dir of [-1,0,1]){const leaf=dome(side,dir===0?m.lime:m.sea,[x-.59+dir*.067,-.054,depth+.132],.089,12);leaf.scale.y=1.81;leaf.rotation.z=-dir*.61}
    }
    if(index===0&&face===0){
     box(side,m.canary,[.457,.078,depth+.101],[.919,1.066,.194],.084);
     box(side,m.chrome,[.457,.078,depth+.195],[.809,.907,.061],.03);
     mesh(side,new T.PlaneGeometry(.761,.824),m.badge[it],.457,.078,depth+.23);
    }
   }
 }
 for(const x of [-1.59,1.59])for(const z of [-1.26,1.26]){
   cylinder(g,m.chrome,[x,.768,z],.09,.028,12);cylinder(g,m.gold,[x,.798,z],.067,.039,12)
 }
 for(let j=0;j<4;j++)box(g,m.chrome,[(j-1.5)*.2,.766,.021],[.105,.021,1.31],.007,1);
 return weld(g)
}

function makeVilla(parent:T.Group,m:Paints,h:number,i:number){
 const col=[m.lilac,m.cream,m.aqua,m.lemon,m.coral,m.sky,m.blush,m.green][i%8];
 const rim=[m.navy,m.red,m.white,m.orange,m.navy,m.coral,m.cream,m.lemon][i%8]||m.white;
 const w=1.7+seed(i+58)*1.38,d=1.67+seed(i+77)*1.39;
 box(parent,col,[0,h*.5,0],[w,h,d],.068,1);
 box(parent,rim,[0,h-.062,0],[w+.13,.175,d+.13],.06,1);
 box(parent,col,[0,h+.137,0],[w*.6,.258,d*.62],.05,1);
 const cnt=Math.floor(h/.84);
 for(let j=0;j<cnt;j++){
  const y=h-.56-j*.84;
  box(parent, i%3?m.greenGlass:m.blueGlass,[0,y,0],[w+.02,.46,d+.02],.063,1);
 }
 for(let j=-1;j<=1;j++)box(parent,col,[j*w*.31,h/2,0],[.15,h-.17,d+.045],0);
 if(i%2){
  cylinder(parent,m.steel,[w*.25,h+.647,0],.06,.97,8);
  dome(parent,m.red,[w*.25,h+1.169,0],.11,9)
 }
}
export function city(prop:T.Group,m:Paints,mirror:boolean){
 const g=group(prop,0,BASE,0);
 const avenue=group(g);
 box(avenue,m.sky,[0,-.49,0],[35,.76,29],.27,1);
 box(avenue,m.navy,[0,-.216,0],[33,.244,27],.052,1);
 let i=0;
 for(let j=-3;j<=3;j++)for(let row=-3;row<=2;row++){
  const x=j*4.81,z=row*4.36;
  if((Math.abs(j)<=1&&row===0)||(j===0&&Math.abs(row)<=1))continue;
  i+=1;
  const d=group(avenue,x,0,z);
  box(d,m.cream,[0,-.031,0],[3.69,.163,3.43],.077,1);
  const seedling=seed(i+((mirror)?10:0));
  let h=(row<0?3.5+seedling*7.7:1.02+seedling*4.96);
  if(j===0&&row===-2)h*=.63;
  if(j===-2&&row===-1)h*=1.21;
  if(row===2&&Math.abs(j)<2)h*=.42;
  makeVilla(d,m,h,i+(mirror?3:0));
  if(i%3===0)tree(d,m,-1.55,.05,1.21)
 }
 for(let j=-3;j<3;j++)for(let k=-15;k<15;k++){
  box(avenue,m.cream,[(j+.5)*4.81,-.086,k*.86],[.09,.018,.46],0)
 }
 for(let j=-3;j<2;j++)for(let k=-17;k<17;k++){
  box(avenue,m.lemon,[k*.86,-.085,(j+.5)*4.36],[.43,.018,.075],0)
 }
 box(avenue,m.green,[0,-.009,0],[5.06,.124,3.4],.062,1);
 for(const sign of [-1,1]){
   for(let k=0;k<5;k++)tree(avenue,m,sign*(2.17+seed(k)*.25),0,(k-2)*.61,1+.4*seed(k+2))
 }
 weld(avenue);avenue.children.forEach(d=>{if(d instanceof T.Mesh)d.castShadow=false});
 const cars=Array.from({length:14},(_,j)=>{
  const car=group(g);box(car,j%2?m.red:m.canary,[0,.092,0],[.33,.185,.682],.063,1);
  box(car,m.black,[0,.191,.048],[.288,.161,.369],.058,1);
  box(car,m.white,[0,.262,.07],[.28,.036,.298],.016,1);
  for(let k=0;k<2;k++)box(car,m.white,[(k-.5)*.178,.084,-.322],[.082,.068,.065],0);
  return car
 });
 return (b:number)=>{
  cars.forEach((car,j)=>{
   const t=((b*j*.15+b*1.03+seed(j)*30)%28)-14;
   const sign=j%3?1:-1;
   if(j%2){
    car.position.set(t,-.064,((j%5)-2+.5)*4.36+.23*sign);car.rotation.y=-PI*.5
   }else{
    car.position.set(((j%6)-3+.5)*4.81+.23*sign,-.062,t*sign);car.rotation.y=sign>0?PI:0
   }
  })
 };
}

export function sky(root:T.Object3D,m:Paints){
 const skyMat=new T.ShaderMaterial({
   uniforms:{weight:{value:0},time:{value:0}},depthTest:false,depthWrite:false,
   vertexShader:`varying vec2 st;void main(){st=position.xy;gl_Position=vec4(position.xy,1.,1.);}`,
   fragmentShader:`varying vec2 st;uniform float weight,time;
   void main(){
    float tint=clamp(.54+.4*st.y-.08*sin(time*.53+st.x*1.3),.0,1.);
    vec3 day=mix(vec3(.636,.981,.98),vec3(.058,.475,.976),tint);
    vec3 rose=mix(vec3(1.,.878,.654),vec3(.946,.331,.507),tint);
    float ray=pow(max(.0,1.-distance(st,vec2(-.57,.54))*.58),3.);
    vec3 base=mix(day,rose,weight)+.3*ray;
    gl_FragColor=vec4(base,1.);
    #include <colorspace_fragment>
   }`
 });
 const grad=new T.Mesh(new T.PlaneGeometry(2,2),skyMat);
 grad.frustumCulled=false;grad.renderOrder=-2000;root.add(grad);
 const cloudBase=group(root);
 const clouds=Array.from({length:35},(_,j)=>{
   const cloud=group(cloudBase),k=seed(j+55);
   const radii=[.68,.94,1.63,1.22,.76];
   for(let u=0;u<radii.length;u++){
    const r=radii[u]*(.82+.29*seed(j*6+u));
    const sphere=dome(cloud,m.white,[(u-2)*1.029,r*.63,.29*Math.cos(u)],r,13);sphere.scale.y=.73
   }
   cloud.scale.setScalar(.47+k*.89);
   cloud.rotation.y=seed(22+j)*.94-.47;
   weld(cloud);
   for(const mesh of cloud.children)if(mesh instanceof T.Mesh)mesh.castShadow=false;
   return cloud
 });
 return (b:number,rotate:number,weight:number)=>{
  cloudBase.rotation.z=rotate;
  clouds.forEach((cloud,i)=>{
   const u=seed(4+i)*TAU+b*.012*(1+seed(i*3));
   const depth=(14+12*seed(i+21));
   cloud.position.set(sin(u)*depth,(i%2?1:-1)*(3.7+seed(i+183)*11.5),-Math.abs(cos(u))*depth-1.1)
  });
  skyMat.uniforms.weight.value=weight;skyMat.uniforms.time.value=b;
 };
}
