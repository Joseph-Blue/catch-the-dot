import * as T from 'three';
import {Studio,type XYZ,PI,TAU,sin,cos,exp,abs,sat,frac,mix,range,smooth,ease,seed,group,mesh,box,cylinder,circle,dome,ring,tube,turn,paint,flat,weld} from '../vinyl/studio';
import {glints} from '../vinyl/accents';

// A scalloped eight-way mechanical substage. Hinged rides share the same
// telescoping bellows, so the overhead shot opens like an iris on the snare.
export function carousel(s:Studio,parent:T.Group){
 const slab=group(parent), center=group(slab);
 const {gold,ultramarine,chrome,ivory,lacquer,ebony,canary,brass}=s;
 cylinder(center,ultramarine,[0,0,0],5.6,.25,128);
 ring(center,gold,[0,-.094,0],5.58,.065,128);
 ring(center,gold,[0,.108,0],5.58,.043,128);
 ring(center,lacquer,[0,.125,0],4.875,.31,128);
 turn(center,ebony,0,0,[[.06,.15],[2.85,.15],[2.85,.28],[2.7,.32],[2.61,.59],[.01,.59]],96);
 ring(center,gold,[0,.291,0],2.85,.04,128);
 ring(center,chrome,[0,.525,0],2.668,.05,128);
 cylinder(center,ultramarine,[0,.58,0],2.32,.14,96);
 ring(center,ivory,[0,.644,0],2.31,.03,96);
 for(let i=0;i<88;i++){
   const a=TAU*i/88;
   const m=group(center);m.rotation.y=a;
   box(m,i%11===0?lacquer:ivory,[0,.592,2.475],[.071,.018,.23],0);
   if(i%11===0){
     for(const d of [-1,1]){
       tube(m,brass,[[d*.36,.7,1.69],[d*.38,1.24,1.54],[d*.31,1.342,1.24],[d*.18,1.601,.911],[d*.18,1.89,.669]],.064,24,7);
       cylinder(m,chrome,[d*.36,.77,1.69],.116,.27,16);
     }
     box(m,chrome,[0,.177,4.16],[1.21,.171,3.47],.06,1);
     box(m,ebony,[0,.267,4.16],[.872,.045,3.26],.019,1);
     cylinder(m,brass,[0,.178,5.782],.644,.179,36);
     ring(m,chrome,[0,.271,5.782],.613,.043,36);
   }else if(i%11===5){
     const v=group(m);v.rotation.y=PI/88;
     dome(v,chrome,[0,.159,5.1],.26,18);
   }
 }
 turn(center,brass,0,0,[[1.54,.651],[1.59,.756],[.846,1.121],[.813,1.67],[.582,1.86],[.536,2.22],[.01,2.27]]);
 for(let i=0;i<5;i++)ring(center,i%2?lacquer:chrome,[0,1.14+.119*i,0],.811,.06);
 cylinder(center,ebony,[0,2.27,0],.731,.121);
 ring(center,gold,[0,2.336,0],.691,.058);
 weld(center);
 const plinth=group(slab);
 cylinder(plinth,ebony,[0,-.15,0],1.435,.31,56);
 cylinder(plinth,ivory,[0,-.066,0],1.34,.134,56);
 ring(plinth,gold,[0,-.023,0],1.37,.04,56);
 ring(plinth,lacquer,[0,-.151,0],1.42,.079,56);
 ring(plinth,chrome,[0,-.276,0],1.397,.032,56);
 for(let i=0;i<44;i++){
   const a=i*TAU/44;
   dome(plinth,i%4?s.bright:canary,[1.488*sin(a),-.148,1.488*cos(a)],.055,8).scale.set(1,.81,1);
 }
 weld(plinth);slab.remove(plinth);
 const arms=Array.from({length:8},(_,i)=>{
   const pivot=group(slab),lever=group(pivot,0,.254,3.1);
   pivot.rotation.y=-i*PI/4;
   const reach=group(lever);
   box(reach,brass,[0,0,.5],[.73,.175,1],.05,1);
   for(const d of [-1,1])box(reach,chrome,[d*.34,.03,.5],[.126,.177,.98],.046,1);
   weld(reach);
   const pogo=cylinder(lever,chrome,[0,0,0],.211,1,24);
   const node=group(lever,0,.431,1.32);
   const track=plinth.clone();node.add(track);
   const slot=group(node);
   return {pivot,lever,reach,pogo,node,slot};
 });
 const flash=glints(parent,8);
 return {slots:arms.map(a=>a.slot),pose(p:number){
   const deploy=smooth(range(p,8.41,11.68)),extend=smooth(range(p,15.3,17.61));
   const retract=smooth(range(p,21.52,23.68)), spread=extend-retract;
   const close=smooth(range(p,23.52,25.95));
   const y=2.619+1.87*(smooth(range(p,17.2,20.16))-smooth(range(p,22,24.83)));
   // Match the rocking boat's angular velocity to the first gear,
   // without moving either stop or changing the subsequent dance.
   const rock=-.102*sin(PI*p/2),gear=(p-2)*PI/8-.046*sin(p*PI);
   const gap=abs(p-2);
   const speedDelta=PI*(1/8-.046-.102/2);
   const join=.5*speedDelta*gap*(1-smooth(range(gap,0,.46)));
   slab.rotation.y=p<8?(p<=2?rock:gear)-join:
     3*PI/4+.41*(p-8)+.62*smooth(range(p,15.8,17.54))+.068*Math.max(p-20,0)**2;
   slab.position.y=y;
   for(const [i,a] of arms.entries()){
     const h=frac(p*.5+i/4);
     const lob=4*h*(1-h);
     const distance=abs(p-(2*i+2));
     // The first spring rounds over at full compression before releasing.
     const load=i===0&&distance<.24?distance*(1-(1-distance/.24)**2):distance;
     const whack=exp(-load*7);
     const lift=(.11+lob*.49)*deploy;
     const stagger=i%2?.69:1.04;
     const z=1.32+3.42*stagger*spread;
     const yy=.431+lift+(.89+sin(p*1.49+i*PI/2)*.765)*spread-.067*whack;
     a.node.position.set(0,yy,z);
     a.node.rotation.set(-.18*spread+close*1.52, .08*sin(p+i*2)*deploy+TAU*smooth(range(p,18+i*.112,20.5+i*.112)), 0);
     a.slot.scale.setScalar(1-close*.96);
     a.reach.scale.z=z;
     a.pogo.scale.y=yy;
     a.pogo.position.set(0,yy/2,z);
     flash(i,a.node.localToWorld(new T.Vector3(-.688,0,1.25)),p,.971);
   }
   return y;
 }};
}

function star(g:T.Group,m:T.Material,size:number){
 const shape=new T.Shape();
 for(let i=0;i<10;i++){
   const a=i*TAU/10,r=i%2===0?size:size*.46;
   const x=r*sin(a),y=r*cos(a);
   if(i===0)shape.moveTo(x,y);else shape.lineTo(x,y);
 }
 shape.closePath();
 const geo=new T.ExtrudeGeometry(shape,{depth:size*.22,bevelEnabled:true,bevelSize:size*.09,bevelSegments:2,bevelThickness:size*.12});
 return mesh(g,geo,m);
}

export function orrery(s:Studio,parent:T.Group){
 const orbital=group(parent);
 const {gold,chrome,brass,ivory,lacquer,ultramarine,canary}=s;
 const rings=Array.from({length:4},(_,i)=>{
   const pivot=group(orbital),lane=group(pivot),r=1.46+i*.399;
   const accent=[lacquer,chrome,ultramarine,gold][i]!;
   ring(lane,accent,[0,0,0],r,.068,112,10);
   ring(lane,gold,[0,.078,0],r,.027,112,7);
   ring(lane,gold,[0,-.078,0],r,.027,112,7);
   for(let j=0;j<64;j++){
     const clock=group(lane);
     clock.rotation.y=j*TAU/64;
     if(j%16===0){
       const cap=group(clock,0,0,r);
       dome(cap,gold,[0,0,0],.186,24);
       if(j%32===0){
        cap.rotation.z=PI/2;
        ring(cap,ivory,[0,0,0],.183,.026,28,7);
       }
     }else if(j%8===4&&i%2){
       const a=star(clock,j%16===4?canary:gold,.224);
       a.position.set(0,0,r+.049);
       a.rotation.z=j*1.55;
     }else{
       box(clock,j%4?ivory:gold,[0,.0,r+.064],[j%4?.021:.047,j%4?.074:.141,.016],0);
     }
   }
   weld(lane);
   return {pivot,lane};
 });
 const core=group(orbital);
 for(let i=0;i<32;i++){
   const a=TAU*i/32;
   const finger=group(core);finger.rotation.y=a;
   const size=(i%4===0?.391:i%2?.145:.253);
   box(finger,i%2?gold:canary,[0,0,.784+size*.5],[.071,.12,size],.026,1);
   if(i%2===0) dome(finger,ivory,[0,0,.876+size],.056,12);
 }
 weld(core);
 const flash=glints(parent,9);
 return (p:number,y:number,k:number,descent:number)=>{
   const blow=smooth(range(p,11.23,12.58)),burst=smooth(range(p,15.2,17.67)),reset=smooth(range(p,21.89,24.77));
   const wide=burst-reset,fold=smooth(range(p,23.31,25.75));
   const height=y+2.57+1.14*blow+1.48*wide-2.34*fold;
   orbital.position.y=height;
   orbital.scale.setScalar(.733+blow*.17+.46*wide-.53*fold);
   // Tip the gimbal with the descending camera, while the inner dial
   // keeps spinning around the pilot at its original angular velocity.
   const open=descent*(1-smooth(range(p,24.55,25.63)));
   const spin=.842*p,pan=1.44-1.97*smooth(range(p,20,24));
   const yaw=mix(spin,3*TAU+pan,open);
   const pitch=mix(1.03-.165*sin(p*2.53)-1.1*wide,.917-.098*sin(p*2.53),open);
   core.rotation.set(pitch,yaw,0,'YXZ');
   if(open)core.rotateY(spin-yaw);
   core.scale.setScalar((1.03+.25*k)*(.89+.36*blow));
   for(const [i,{pivot,lane}] of rings.entries()){
     const h=smooth(range(p,15.8,17.16))-smooth(range(p,19.68,21.1));
     const openView=smooth(range(p,11.2,12.39))*(1-smooth(range(p,14.02,15.8)));
     const tilt=smooth(range(p,9.4,11.87))-.96*h-fold-.754*openView;
     pivot.rotation.set((.25+i*.228)*(.867+.52*sin(p*1.49+i))*tilt,
       p*(.31+i*.168),sin(i*1.58+p*1.21)*.312*tilt,'YXZ');
     lane.rotation.y=p*(i%2?-1:1)*(1.37-i*.184);
     lane.position.y=wide*((i-1.5)*1.372)+.081*sin(5*p+i*1.9);
     lane.scale.setScalar((1+wide*(.13+.35*i))*(1+.061*k));
     for(let j=0;j<2;j++)flash(i*2+j,lane.localToWorld(new T.Vector3(0,0,(j?1:-1)*(1.51+i*.399))),p,1.37);
   }
   return height;
 };
}

export function celebration(s:Studio,parent:T.Object3D){
 const groupFx=group(parent),starBase=group(groupFx);
 star(starBase,s.gold,.239);
 groupFx.remove(starBase);
 const shapes=[starBase,...[s.lacquer,s.canary,s.ivory,s.ultramarine,s.chrome].map(m=>{
   const g=group(groupFx);
   box(g,m,[0,0,0],[.145,.328,.026],0);
   groupFx.remove(g);return g;
 })];
 const pieces=Array.from({length:154},(_,i)=>{
   const ob=shapes[i%6]!.clone();groupFx.add(ob);
   ob.children[0]!.castShadow=false;
   return ob;
 });
 const projected=new T.Vector3(),target=new T.Vector3();
 return (p:number,y:number,ball:T.Vector3)=>{
   const start=p>=23.93?23.93:p>=19.92?19.92:p>=15.91?15.91:12.65;
   groupFx.visible=p>=12.65;
   if(!groupFx.visible)return;
   s.camera.updateMatrixWorld();
   target.copy(ball).project(s.camera);
   for(const [i,o] of pieces.entries()){
     const u=range(p,start+.291*seed(i),start+3.54+seed(i)*.92);
     const t=1-(1-u)**2;
     const a=i*TAU*.618033989+u*(seed(i+31)-.5);
     const r=.341+(6+9*seed(i+101))*t;
     const h=y+t*8*(seed(i+181)-.27)-6*u*u;
     o.position.set(r*cos(a),h,r*sin(a));
     projected.copy(o.position).project(s.camera);
     const radial=Math.hypot((projected.x-target.x)*s.camera.aspect,projected.y-target.y);
     const shutter=smooth(range(s.camera.position.distanceTo(o.position),2.4,5.364))*smooth(range(radial,.142,.294));
     o.scale.setScalar(shutter*(.53+seed(i+13))*(1-smooth(range(u,.54,1)))*smooth(range(u,0,.074)));
     o.rotation.set(p*1.847+i,p*4.1+i*1.264,p*2.716);
   }
 };
}

// As the two turntables separate, the drive shaft and its coil are exposed.
export function spindle(s:Studio,parent:T.Group){
 const axle=group(parent),sleeve=group(axle),tubeBody=group(axle);
 cylinder(sleeve,s.lacquer,[0,.5,0],1.143,1,56);
 cylinder(sleeve,s.chrome,[0,.5,0],1.51,.58,64);
 for(let i=0;i<4;i++){
   ring(sleeve,i%2?s.gold:s.ultramarine,[0,.275+i*.149,0],1.56,.119,72,10);
 }
 weld(sleeve);
 for(let i=0;i<8;i++){
   const pipe=group(tubeBody);
   pipe.rotation.y=i*TAU/8;
   const r=i%2?3.075:2.524;
   cylinder(pipe,s.gold,[0,.5,r],.15,1,16);
   tube(pipe,s.chrome,Array.from({length:81},(_,n)=>[.36*sin(n*PI/8),n/80,r+.36*cos(n*PI/8)]),.049,80,6);
 }
 weld(tubeBody);
 return (p:number,y:number,lower:number)=>{
   axle.position.y=lower+2.373;
   axle.rotation.y=.81*p;
   axle.scale.y=Math.max(.01,y-axle.position.y-.048);
   axle.visible=axle.scale.y>.141;
 };
}
