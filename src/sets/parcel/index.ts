import * as T from 'three';
import type {SetFactory} from '../../types';
import {Studio,group,box,cylinder,ring,mesh,dome,paint,flat,texture,print,weld,V,PI,TAU,cos,sin,seed,type XYZ} from '../vinyl/studio';
import {smooth,arc,ramp,lerp,pop} from '../../time';

const W=4.5,H=2.5,D=1.4;
const paper='#fff4d6',red='#ff3524',blue='#233dff';
// Airmail stock, guilloche and diagonal stripes on all four edges.
function stationery(w:number,h:number,side:boolean){
 const m=texture(768,c=>{
   c.scale(1000/w,1000/h);c.fillStyle=paper;c.fillRect(0,0,w,h);
   for(let i=0;i<4;i++){
    if(side&&i%2)continue;
    c.save(); c.translate(w/2,h/2); c.rotate(i*PI/2);
    const x=i%2?h:w,y=i%2?w:h;
    c.translate(-x/2,-y/2);
    c.fillStyle=blue;
    c.fillRect(.03,.168,x-.06,.011);
    for(let j=-2;j<18;j++){
      c.fillStyle=j%2?blue:red;
      c.beginPath();c.moveTo(j*.42,0); c.lineTo(j*.42+.285,0);
      c.lineTo(j*.42+.195,.133);c.lineTo(j*.42-.09,.133);c.fill();
    }
    c.restore()
   }
   if(side){
    c.strokeStyle='#e37553';c.lineWidth=.014;
    for(let j=0;j<4;j++){c.beginPath();c.arc(w*.814,h*.5,.23+j*.022,0,TAU);c.stroke()}
    for(let j=0;j<4;j++){c.beginPath();
     for(let k=0;k<81;k++)c.lineTo(w*.575+k*.012,h*.5-.123+j*.08+.03*sin(k*.14));
     c.stroke()}
    c.fillStyle='#242150';
    for(let j=0;j<44;j++) c.fillRect(.3+j*.022,h*.5-.176,.006+.012*seed(j),.353)
   }
 },Math.round(768*h/w));
 return print(m);
}
function zdisc(parent:T.Object3D,m:T.Material,p:XYZ,r:number,h:number){
 const o=cylinder(parent,m,p,r,h,84);o.rotation.x=PI/2;return o
}
function zring(parent:T.Object3D,m:T.Material,p:XYZ,r:number,t:number){
 const o=ring(parent,m,p,r,t);o.rotation.x=PI/2;return o
}
function table(s:Studio){
 const bed=group(s.world);
 const top=print(texture(1024,c=>{
  c.fillStyle='#2544dd';c.fillRect(0,0,1000,1000);
  c.strokeStyle='#496de7';c.lineWidth=1;
  for(let j=0;j<50;j++){
    c.beginPath(); c.moveTo(0,j*20);c.lineTo(1000,j*20);c.moveTo(j*20,0);c.lineTo(j*20,1000);c.stroke()
  }
  for(let j=0;j<25;j++)for(let k=0;k<25;k++){
   c.fillStyle='#9aaeff';c.fillRect(40*j-1,40*k-1,2,2)
  }
 }));
 box(bed,top,[0,0,-.24],[28,20,.22],.04);
 for(const d of [-1,1]){
  const x=5.96*d;
  box(bed,s.ebony,[x,0,-.08],[1.16,14,.34],.11);
  for(const j of [-1,1]){
   box(bed,s.canary,[x+.54*j,0,.085],[.19,14,.18],.08);
   box(bed,s.chrome,[x+.418*j,0,.086],[.075,14,.1],.03)
  }
  for(let j=-16;j<17;j++){
   const axle=cylinder(bed,s.steel,[x,j*.36,.025],.155,.79,24);axle.rotation.z=PI/2;
   if((j+16)%4===0){
    const rubber=cylinder(bed,s.lacquer,[x,j*.36,.025],.172,.451,24);rubber.rotation.z=PI/2;
   }
  }
  for(let j=-8;j<=8;j++){
    box(bed,s.ivory,[x-.906*d,j*.546,.005],[.228,.046,.039],.005).rotation.z=.54;
    if(j%4===0)zdisc(bed,s.gold,[x-.674*d,j*.546,.032],.082,.093);
  }
 }
 weld(bed);
}
function pack(s:Studio){
 const root=group(s.world);
 box(root,stationery(W,H,false),[0,0,0],[W,H,.058],.019);
 const pad=group(root);
 zdisc(pad,s.gold,[0,0,.046],.84,.02);
 zdisc(pad,s.ultramarine,[0,0,.067],.77,.024);
 zring(pad,s.ivory,[0,0,.084],.672,.025);
 const ball=dome(root,s.dotPaint,[0,0,.83],.614,64);
 const folds=Array.from({length:4},(_,j)=>{
   const dist=(j%2?W:H)/2,width=j%2?H:W;
   const phi=j*PI/2;
   const anchor=group(root,-sin(phi)*dist,cos(phi)*dist,0);
   anchor.rotation.z=phi;
   const face=group(anchor);
   box(face,stationery(width,D,true),[0,D/2,0],[width-.04,D,.058],.018);
   const flap=group(face,0,D,0);
   const depth=j%2?1.09:1.245;
   box(flap,j%2?s.canary:stationery(width,depth,false),[0,depth/2,0],[width-.045,depth,.049],.013);
   box(flap,j%2?s.canary:s.ivory,[0,depth/2,.031],[width-.08,depth-.05,.018],.008);
   const strap=group(face);
   const band=group(flap);
   for(const [g,len] of [[strap,D],[band,depth]] as [T.Group,number][]){
     box(g,s.lacquer,[0,len/2,-.056],[.45,len+.03,.045],.017);
     for(const k of [-1,1])box(g,s.gold,[k*.187,len/2,-.081],[.023,len,.011],.003);
   }
   return (b:number,unfold:number)=>{
    const side=j%2;
    const rise=smooth(side?2.22:2.86,side?3.38:4.02,b-.058*j);
    const close=smooth(side?3.32:4.02,side?4.07:4.98,b-.058*j);
    const open=smooth(.29,1.57,unfold);
    anchor.scale.y=lerp(.0001,1,open);
    anchor.position.z=side?0:.066*close;
    face.rotation.x=rise*PI/2;
    flap.rotation.x=close*PI/2;
    strap.scale.y=Math.max(.0001,smooth(4.98,5.53,b-.05*j));
    band.scale.y=Math.max(.0001,smooth(5.51,6.03,b-.05*j))
   }
 });
 return {root,draw(b:number,unfold:number){
  folds.forEach(f=>f(b,unfold));pad.visible=unfold>.58;
  pad.scale.setScalar(Math.max(.0001,pop((unfold-.58)/.7)));
  const drop=ramp(.84,2.26,b),bounce=arc(ramp(2.26,2.89,b));
  ball.visible=b>.84&&b<4.91;
  ball.position.set(lerp(-6.9,0,smooth(.84,2.37,b)),.21*sin(drop*PI),.701+1.4*(1-drop)+.88*arc(drop)+.31*bounce);
  const hit=arc(ramp(2.16,2.36,b));
  ball.scale.set(1+.13*hit,1+.13*hit,1-.17*hit);
  const lift=smooth(3.62,6.23,b);
  // The heavy seal seats first. The whole parcel yields, rebounds once,
  // then settles before the camera moves into the star.
  const release=smooth(7.49,7.94,b);
  const press=smooth(7.22,7.49,b)-release-.18*(release-smooth(7.94,8.48,b));
  root.position.z=.68*lift+.05*arc(ramp(4.93,5.55,b))-.16*press;
  root.rotation.set(-.14*lift,-.18*lift,.083*lift-.02*press)
 }};
}
// A continuous woven strip, with the selvages following the loop under torsion.
function silk(parent:T.Group,s:Studio,path:XYZ[],tail:boolean){
 const curve=new T.CatmullRomCurve3(path.map(p=>V(...p)));
 const width=tail?.45:.486;
 const n=68,m=9;
 const xyz:number[]=[],faces:number[]=[],colour:number[]=[];
 for(let i=0;i<=n;i++){
   const q=i/n;
   const tangent=curve.getTangentAt(q);
   let side=tail?V(0,0,1).cross(tangent).normalize():V(0,1,0);
   if(!tail){
     side.addScaledVector(tangent,-side.dot(tangent)).normalize();
     side.applyAxisAngle(tangent,.42*sin(q*TAU)-.17);
   }
   const normal=tangent.clone().cross(side);
   const center=curve.getPointAt(q);
   const bands=[-1,-.87,-.765,-.44,0,.44,.765,.87,1];
   for(let j=0;j<m;j++){
    const a=bands[j];
    const point=center.clone().addScaledVector(side,width*.5*a).addScaledVector(normal,.04*(1-a*a));
    if(tail&&q>.85)point.addScaledVector(tangent,-.16*(1-Math.abs(a))*smooth(.85,1,q));
    xyz.push(...point.toArray());
    if(i===n||j===m-1)continue;
    const p=i*m+j;faces.push(p,p+1,p+m,p+1,p+m+1,p+m);
    colour.push(j===1||j===6?1:0)
   }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 const order:number[]=[];
 for(let k=0;k<2;k++){
   const start=order.length;
   for(let j=0;j<colour.length;j++)if(colour[j]===k)order.push(...faces.slice(j*6,j*6+6));
   g.addGroup(start,order.length-start,k);
 }
 g.setIndex(order); g.computeVertexNormals();
 const velvet=paint('#fa1539',.264,.32);velvet.side=T.DoubleSide;
 const gold=s.gold.clone();gold.side=T.DoubleSide;
 const loop=new T.Mesh(g,[velvet,gold]);loop.castShadow=loop.receiveShadow=true;
 parent.add(loop);
}
function finish(s:Studio,parent:T.Group){
 const bow=group(parent,0,0,D+.155);
 for(const d of [-1,1]){
  const pair=group(bow);pair.scale.x=d;
  silk(pair,s,[[.0,0,.17],[.5,.22,.57],[1.3,.44,.85],[1.67,.54,.625],[1.55,.39,.19],[.76,.19,.091],[0,.07,.093]],false);
  silk(pair,s,[[0,0,.15],[.45,-.18,.14],[1.12,-.76,.29],[1.81,-.68,.17],[2.27,-1.07,.144]],true);
 }
 const medal=group(parent,0,0,D+.45);
 zdisc(medal,s.lacquer,[0,0,0],.615,.117);
 for(let i=0;i<40;i++){
   const a=i*TAU/40;
   zdisc(medal,s.lacquer,[.582*sin(a),.582*cos(a),0],.092,.12)
 }
 zdisc(medal,s.gold,[0,0,.086],.563,.097);
 zring(medal,s.gold,[0,0,.154],.521,.038);
 zdisc(medal,s.brass,[0,0,.14],.46,.052);
 for(let i=0;i<24;i++){
   const a=i*TAU/24;
   dome(medal,s.gold,[.438*sin(a),.438*cos(a),.177],.018,12)
 }
 const shape=new T.Shape();
 for(let i=0;i<10;i++){
   const a=i*TAU/10,r=i%2?.188:.391;
   if(i===0)shape.moveTo(r*sin(a),r*cos(a));else shape.lineTo(r*sin(a),r*cos(a));
 }
 shape.closePath();
 mesh(medal,new T.ExtrudeGeometry(shape,{depth:.047,bevelThickness:.013,bevelSize:.017,bevelSegments:3}),flat('#ffdb36'),0,0,.173);
 weld(medal);
 const sparks=Array.from({length:73},(_,i)=>{
   const o=box(parent,[s.lacquer,s.canary,s.gold,s.ivory,s.ultramarine][i%5],[0,0,0],[.094,.26,.042],.018);
   o.castShadow=false;return o
 });
 return (b:number)=>{
  const u=pop((b-5.85)/1.49);
  bow.visible=u>.01;bow.scale.set(u,u,u+.48*arc(ramp(6.19,7.31,b)));
  const h=pop((b-6.91)/1.08);
  medal.visible=h>.008;
  medal.scale.setScalar(h);
  medal.position.z=D+.74+1.52*(1-h);
  medal.rotation.z=(1-h)*.62;
  const open=smooth(8.18,10,b);
  medal.position.z+=open*.38;
  sparks.forEach((o,i)=>{
    const a=i*2.39,age=ramp(7.62+.27*seed(i),10.17,b);
    const r=.86+(1-(1-age)**2)*(2+4*seed(i+107));
    o.visible=age>0;
    o.position.set(r*sin(a),r*cos(a)-1.1*age*age,D+.22+arc(age)*seed(i+984)*1.04);
    o.rotation.set(a+age*5,a+age*7,a+age*11)
  });
 }
}
export const createParcel:SetFactory=renderer=>{
 const s=new Studio(renderer);s.key.position.set(-3,6,10);
 s.rim.position.set(6,-2,7);s.rim.intensity=.44;
 table(s);
 const present=pack(s),decorate=finish(s,present.root);
 return {draw(f){
  const b=f.beat-90;
  // Start on blank paper at 90.78. Only the pullback and paper unfold
  // run faster so the ball keeps its original approach and 92.26 landing.
  const intro=ramp(.78,1.93,b);
  present.draw(b,1.63*intro);decorate(b);
  const reveal=1-(1-intro)**2;
  const rise=smooth(2.14,6.76,b),approach=smooth(8.52,10,b);
  const target=present.root.localToWorld(V(0,0,D+.973+.38*smooth(8.18,10,b)));
  const eye:XYZ=[lerp(1.32*rise,target.x,approach),lerp(-.45*reveal-2.14*rise,target.y,approach),lerp(1.02+10.34*reveal-1.76*rise,target.z+.132,approach)];
  const aim:XYZ=[target.x*approach,lerp(-.63*reveal+.19*rise,target.y,approach),lerp(.94*rise,target.z,approach)];
  s.aim(eye,aim,41,0,.63,.034*rise);
  s.draw(renderer,f)
 },dispose(){s.dispose()}}
}
