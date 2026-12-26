// Draw tapered ribbons and drifting sparks *behind* the aeroplanes. Their
// silhouettes cut into the light so the near and far formations read clearly.
import * as T from 'three';
import {rng,V,type Atmosphere} from '../../src/sets/afterglow/helpers';
import {passengers} from '../../src/sets/afterglow/riders';
import {planes} from '../../src/sets/afterglow/planes';
import {classic,wide,type Layout} from './layout';

type Vec=[number,number];
type RGB=[number,number,number];
const amber:RGB=[1.64,.62,.053],milk:RGB=[1.69,1.36,.84],mint:RGB=[.16,1.18,1.64];
export function escorts(u:Atmosphere,cam:T.PerspectiveCamera,world:T.Scene,layout:Layout){
 // Stage the formation in the gaps around the title. Unproject the marks to
 // actual depths, letting perspective and the film's depth of field scale them.
 function point(x:number,y:number,d:number){
   const ray=V(x/960-1,1-2*y/layout.height,.5).applyMatrix4(cam.projectionMatrixInverse);
   return ray.multiplyScalar(-d/ray.z).applyMatrix4(cam.matrixWorld);
 }
 const fold={...u,flight:{value:0}};
 // Gate coordinates, depth, scale and the three bank angles in radians.
 const routes=layout===classic?[
   [290,1159,12,.795,-.23,2.32,.38],
   [540,1083,15,.636,-.235,2.087,.222],
   [696,1016,18,.463,-.276,1.996,.161],
   [1141,192,13,.639,-.34,2.24,.46],
   [940,128,16,.374,-.4,2.11,.25],
   [1614,1217,12,.713,-.47,2.27,.09],
   [1807,1044,17,.448,-.38,2.26,.37]
 ]:[
   [347,972,15,.578,-.177,2.275,.382],
   [543,924,18,.487,-.235,2.087,.222],
   [682,873,19,.422,-.276,1.996,.161],
   [992,152,13,.609,-.34,2.24,.46],
   [852,68,16,.357,-.4,2.11,.25],
   [1658,901,12,.61,-.47,2.27,.09],
   [1822,801,17,.448,-.38,2.26,.37]
 ];
 const flock=planes(fold,routes.length,[.144,.79,.129,.62,.88,.123,.51]);
 const tags=flock.geometry.getAttribute('identity');
 for(const [i,[x,y,d,s,ax,ay,az]] of routes.entries()){
   const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(ax,ay,az,'YXZ'));
   m.scale(V(s,s,s));m.setPosition(point(x,y,d));
   flock.setMatrixAt(i,m);
   tags.setY(i,0);
 }
 world.add(flock,passengers(fold,flock));
}
export function trails(layout:Layout){
 const {heroX,heroY,zoom,height}=layout;
 const compact=layout===classic;
 const xyz:number[]=[],points:number[]=[],tints:number[]=[],indices:number[]=[];
 function path(controls:[Vec,Vec,Vec,Vec],width:number,rgb:RGB,power:number,steps=95){
   const toVec=([x,y]:Vec)=>new T.Vector2(x,y);
   const [a,b,c,d]=controls.map(toVec);
   const curve=new T.CubicBezierCurve(a,b,c,d);
   const v=new T.Vector2(),tangent=v.clone();
   for(let j=0;j<=steps;j++){
     const u=j/steps;
     curve.getPoint(u,v);curve.getTangent(u,tangent);
     const size=width*(.12+.88*Math.sin(u*Math.PI)**.74);
     const i=xyz.length/3;
     for(const side of [-1,1]){
       xyz.push(v.x-tangent.y*size*side,v.y+tangent.x*size*side,0);
       points.push(u,side);
       tints.push(...rgb,power);
     }
     if(j<steps)indices.push(i,i+1,i+2,i+1,i+3,i+2);
   }
 }
 const rand=rng(78243);
 function ribbon(knots:[Vec,Vec,Vec,Vec],rgb:RGB,power:number,gap:number){
   for(let j=0;j<7;j++){
    const points=knots.map(([x,y],k)=>[x,y+gap*(j===0?0:rand()-.5)*(k===2?.4:1)]) as typeof knots;
    path(points,j===0?30:5+rand()*9,j===0?rgb:j===1?milk:rgb,power*(j===0?1:.45*rand()+.12));
   }
 }
 if(compact){
   ribbon([[-259,1289],[581,1205],[1325,864],[1669,422]],amber,1.42,132);
   ribbon([[843,1612],[1805,1306],[1936,819],[1726,479]],mint,1.07,116);
   ribbon([[521,-164],[963,53],[1252,171],[1634,535]],milk,.57,102);
   ribbon([[1316,1467],[1803,1153],[2061,942],[2148,243]],amber,.85,83);
   ribbon([[-211,1118],[377,1067],[883,918],[1145,688]],mint,.63,52);
 }else{
   ribbon([[-259,1047],[471,1071],[1358,790],[1669,243]],amber,1.42,132);
   ribbon([[1062,1195],[1842,967],[1844,529],[1678,254]],mint,1.07,116);
   ribbon([[347,-131],[1062,51],[1189,99],[1634,355]],milk,.57,102);
   ribbon([[1455,1070],[1875,875],[2080,695],[2138,68]],amber,.73,83);
   ribbon([[-211,995],[329,889],[944,812],[1118,613]],mint,.568,52);
 }
 // Wing-tip vortices converge back on the bright rim of the gate.
 const wing=xyz.length;
 path([[1113,240],[1151,119],[1324,66],[1435,181]],32,mint,1.74);
 path([[1117,235],[1136,109],[1348,87],[1452,156]],10,milk,1.59);
 path([[1809,664],[1916,594],[1934,408],[1758,271]],30,amber,2.13);
 path([[1805,665],[1892,589],[1943,404],[1773,255]],12,milk,1.56);
 if(compact)for(let i=wing;i<xyz.length;i+=3){
   xyz[i]=heroX+(xyz[i]-wide.heroX)*zoom;
   xyz[i+1]=heroY+(xyz[i+1]-wide.heroY)*zoom;
 }
 for(let i=0;i<685*height/1080;i++){
    const x=rand()*1980-30,y=rand()*(height+60)-30;
    const theta=Math.atan2(y-(compact?heroY-26:358),x-(compact?heroX+114:1534));
    const boost=rand()**4;
    const r=3+boost*118;
    const dx=Math.cos(theta+.21)*r,dy=Math.sin(theta+.21)*r;
    const tint=rand()>.56?mint:rand()>.38?amber:milk;
    const color=rand()*.72+.28;
    const behindTitle=x<(compact?980:840)&&y>109&&y<887;
    path([[x+dx,y+dy],[x+.72*dx,y+.72*dy],[x+.4*dx,y+.4*dy],[x,y]],
      (.5+rand()**3*4.7)*(1.+boost),tint,color*(behindTitle?(compact?.09:.28):1.18),6);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(points,2));
 geo.setAttribute('tint',new T.Float32BufferAttribute(tints,4));
 geo.setIndex(indices);
 const mat=new T.ShaderMaterial({
  transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
  vertexShader:`
   attribute vec4 tint;
   varying vec4 tone;
   varying vec2 path;
   void main(){
    tone=tint;path=uv;
    gl_Position=vec4(position.x/960.-1.,1.-position.y/${height/2}.,.999998,1.);
   }`,
  fragmentShader:`
    varying vec4 tone;
    varying vec2 path;
    void main(){
     float strength=smoothstep(.0,.047,path.x)*(1.-smoothstep(.28,1.,path.x));
     float width=abs(path.y);
     float shine=.203*exp(-width*3.1)+.72*exp(-width*12.)+.523*exp(-width*width*192.);
     gl_FragColor=vec4(tone.rgb,shine*tone.a*strength);
    }`
 });
 mat.forceSinglePass=true;
 const lines=new T.Mesh(geo,mat);
 lines.frustumCulled=false;
 return lines;
}
