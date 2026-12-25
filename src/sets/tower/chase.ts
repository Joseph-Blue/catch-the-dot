import * as T from 'three';
import {Studio,XYZ,group,box,cylinder,ring,seed,dome,weld,tube,PI,TAU,cos,sin,V} from '../vinyl/studio';
import {lerp,smooth,arc,frac,out,ramp} from '../../time';
import {city,Paints} from './world';
import {crane} from './crane';
export function chase(s:Studio,m:Paints){
 const shell=group(s.world),rigs=group(shell),rails=group(shell),suburb=group(shell,0,1,-6);
 const traffic=city(suburb,m,false);
 const crane1=group(rigs,-2.4,0,0),crane2=group(rigs,2.4,0,-.2);crane1.scale.x=-1;
 const left=crane(crane1,m,true),right=crane(crane2,m);
 // A causeway made from the same latch as the gate. The ball is carried by both rails.
 const point=(q:number):XYZ=>[3.5*sin(q*TAU-.4)-.67*sin(3*TAU*q)+1.36,1.38*sin(1.38*TAU*q)-.66*sin(1.99*TAU*q),6.2-23.73*q];
 const lateral=(q:number,l:number,h:number):XYZ=>{
  const p=V(...point(q)),t=V(...point(q+.001)).sub(p),side=V(0,1,0).cross(t).normalize();
  p.addScaledVector(side,l);p.y+=h;
  return p.toArray() as XYZ
 };
 const path=group(rails),halfGauge=.146,drop=.359,railRadius=.075;
 for(const side of [-1,1]){
  const source=Array.from({length:92},(_,i)=>lateral((i-5)/84,halfGauge*side,-drop));
  tube(path,m.gold,source,railRadius,196,10);
  const accent=Array.from({length:92},(_,i)=>lateral((i-5)/84,.403*side,-.411));
  tube(path,m.cobalt,accent,.04,196,9);
 }
 for(let i=0;i<=47;i++){
  const q=i/47,p=point(q),yaw=Math.atan2(point(q+.005)[0]-p[0],point(q+.005)[2]-p[2]);
  const base=group(path,...p);base.rotation.y=yaw;
  box(base,i%2?m.canary:m.red,[0,-.462,0],[.949,.127,.143],.029,1);
  if(i%5===0){
   cylinder(base,m.cream,[0,(-10-p[1])*.5-.421,0],.133,10+p[1],8);
   cylinder(base,m.red,[0,-.719,0],.194,.381,10);
  }
  if((i<=14&&i%2===0)||i===22||i===27||i===39||i===43){
   const brace=group(base,0,.441,0);
   // Thin arches past the POV section keep the ball readable in profile.
   const gauge=i>14?.094:.159;
   const a=ring(brace,i%4===0?m.orange:m.canary,[0,0,0],1.19,gauge,46,9);
   a.geometry.rotateX(PI*.5);
   const rim=ring(brace,m.chrome,[0,0,-.66*gauge],1.186,.55*gauge,46,8);
   rim.geometry.rotateX(PI*.5);
   for(let j=0;j<13;j++){
    const d=TAU*j/13;
    const dot=box(brace,j%2===0?m.glint:m.cobalt,[1.149*cos(d),1.149*sin(d),-gauge],[.106,.143,.076],.019,1);
    dot.rotation.z=d
   }
  }
 }
 weld(path);
 const sparks=Array.from({length:32},(_,i)=>dome(rails,[m.glint,m.gold,m.lemon,m.aqua][i%4],[0,0,0],.063,8));
 const anchors=[new T.Vector3(),new T.Vector3()];
 function animate(b:number,ball:T.Mesh){
   ball.scale.setScalar(1);
   ball.quaternion.identity();
   shell.visible=b>=140.63;
   if(!shell.visible)return false;
   const ride=b<150.62;
   rails.visible=ride;rigs.visible=!ride;
   traffic(b);
   suburb.position.z=ride?-6:-1;
   const u=(a:number,d:number)=>smooth(a,d,b),p=(a:number,d:number)=>ramp(a,d,b);
   let eye:XYZ=[0,0,11],target:XYZ=[0,0,0],roll=0,blur=1.39,rush=.069,fov=45;
   if(ride){
    const q=p(140.63,150.65),h=.31*arc(frac(b))*.47;
    ball.position.set(...point(q));ball.position.y+=h;
    const tangent=V(...point(q+.003)).sub(V(...point(q))).normalize();
    const side=V(0,1,0).cross(tangent).normalize();
    const center=ball.position.toArray() as XYZ;
    const relative=(l:number,y:number,z:number)=>V(...center).addScaledVector(side,l).add(V(0,y,0)).addScaledVector(tangent,z).toArray() as XYZ;
    target=center;
    if(b<143.78){
     const w=p(140.63,143.78);
     const follow=.428+1.319*out(p(140.63,141.58));
     eye=relative(.046*sin(w*TAU),.086+.156*out(w),-follow);
     roll=.048*arc(w);fov=54+2*arc(w);rush=.16+.03*arc(w)
    }else{
     // Stay on one side of the rails. Average the track either side of the
     // carriage so the camera does not inherit the ball's bounce or yaw.
     const w=p(143.78,150.62),fly=u(149.31,150.62);
     ball.position.y+=fly*(1+2*arc(fly));
     const pathCenter=V(...point(q-.075)).lerp(V(...point(q+.075)),.5).lerp(V(...point(q)),.31);
     const settle=u(143.78,144.71);
     pathCenter.lerp(ball.position,1-settle);
     target=[pathCenter.x+.379*fly,pathCenter.y+1.30*fly,pathCenter.z-.35*(1-w)*settle+.925*fly];
     eye=[target[0]-5.24,target[1]+2.39+1.7*arc(w),target[2]+2.16];
     fov=46;rush=.095;
     // Crush perpendicular to the rails and preserve the ball's volume.
     // Leave the camera on its dolly so it never inherits these impulses.
     if(b<149.55 && ball.geometry instanceof T.SphereGeometry){
       const weight=u(143.78,143.91)*(1-u(149.31,149.55));
       const dt=b-Math.round(b);
       const press=smooth(-.122,.006,dt)*(1-smooth(.036,.159,dt));
       const spring=smooth(.10,.21,dt)*(1-smooth(.22,.43,dt));
       const scale=1+weight*(.06*spring-.105*press),width=1/Math.sqrt(scale);
       const up=V(0,1,0),normal=tangent.clone().cross(side).normalize();
       ball.quaternion.setFromUnitVectors(up,normal);
       ball.scale.set(width,scale,width);
       // At contact the two rail centres sit on either side of the pole.
       // Project the clearance back to world Y on the steep banked turns.
       const r=ball.geometry.parameters.radius;
       const support=(r*scale+railRadius)*Math.sqrt(1-(halfGauge/(r*width+railRadius))**2);
       // On the tight uphill bend the outer tube curves above its tangent.
       const bend=.001+.013*smooth(.41,.58,tangent.y);
       const clearance=support/normal.y-drop+bend;
       const hop=.17*Math.max(0,arc(frac(b))-.145);
       ball.position.y+=weight*(clearance+hop-h);
     }
    }
    sparks.forEach((o,i)=>{
     const a=frac(b*1.79+seed(i*2.012));
     o.position.set(...lateral(q-a*.042,(i%2?1:-1)*(.127+.33*a),-.32+.736*arc(a)*seed(i)));
     o.scale.setScalar((.26+.83*seed(i+6))*(1-a))
    });
   }else{
    const q1=sin((b-150.86)*1.33),q2=sin((b-152.04)*1.18);
    const p1=cos((b-150.7)*1.14),p2=cos((b-151.16)*1.29);
    const ready=u(156.21,158.27);
    left.draw(lerp(-1.29*q1,3.87,u(154.7,157.56)),1.03-.74*p1+.96*(1-u(150.62,152.16)),q1,0,0,0);
    right.draw(lerp(-1.19*q2,-1.72,ready),lerp(.834-.59*p2,1.486,ready)+4.5*u(158.36,159.21),q2*(1-ready),0,0,0);
    left.hold.getWorldPosition(anchors[0]);right.hold.getWorldPosition(anchors[1]);
    const transfer=p(152.16,153.62);
    ball.position.copy(anchors[0]).lerp(anchors[1],transfer);
    ball.position.y+=2.88*4*transfer*(1-transfer);
    ball.position.z+=.465*arc(transfer);
    // Keep both hooks visible through the entire relay, then close in.
    if(b<158.41){
     const d=u(150.62,154.65),close=u(154.65,158.41);
     const height=1.36+.48*u(151.24,152.8)-.97*u(152.8,155.76);
     target=[lerp(-.98+1.51*d,.47,close),lerp(height,1.74,close),0];
     eye=[lerp(-1.86+3.11*d,.647,close),lerp(2.98,2.41,close),lerp(10.5,3.2,close)];
     fov=lerp(46,43.5,close);blur=1.39+.79*close;
    }else{
     const d=p(158.41,161),kickoff=u(158.41,159.25);
     const initial=V(.68,1.497,-.2);
     const vFov=43.5;
     const focal=540/Math.tan(vFov*PI/360);
     const zDist=.351*focal/145*1.032;
     const stop=V((502-960)*zDist/focal,1.14+(540-364)*zDist/focal,7-zDist);
     ball.position.copy(initial).lerp(stop,d);
     ball.position.y+=1.996*4*d*(1-d);
     eye=[.647*(1-kickoff),2.41-1.27*kickoff,3.2+3.8*kickoff];
     target=[.47*(1-kickoff),1.14+.6*(1-kickoff)+1.857*arc(d),0];
     roll=-.04*arc(d);fov=vFov;blur=2.18;rush=.212*arc(d)
    }
   }
   s.aim(eye,target,fov,roll,blur,rush,ball.position.toArray() as XYZ);
   return true
 }
 return animate
}
