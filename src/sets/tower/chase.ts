import * as T from 'three';
import {Studio,XYZ,group,box,cylinder,ring,seed,dome,weld,tube,PI,TAU,cos,sin,V,lerp3} from '../vinyl/studio';
import {lerp,smooth,arc,frac,out,ramp} from '../../time';
import {city,Paints} from './world';
import {crane} from './crane';
export function chase(s:Studio,m:Paints){
 const shell=group(s.world),rigs=group(shell),rails=group(shell),suburb=group(shell,0,1,-1);
 const traffic=city(suburb,m,false);
 const crane1=group(rigs,-2.4,0,0),crane2=group(rigs,2.4,0,-.2);crane1.scale.x=-1;
 const left=crane(crane1,m,true,true),right=crane(crane2,m,false,true);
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
  if((i<=14&&i%2===0)||i===22||i===27||i===36||i===39){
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
 // The track approaches from the right of the receiving crane, so the
 // last hill and both hooks can be photographed on one continuous dolly.
 const heading=new T.Quaternion().setFromAxisAngle(V(0,1,0),1.14);
 const station=V(-1.8,-.08,1.18).sub(V(...point(1)).applyQuaternion(heading));
 rails.quaternion.copy(heading);
 const fromTrack=(pos:XYZ)=>V(...pos).applyQuaternion(heading).add(station);
 const anchors=[new T.Vector3(),new T.Vector3()];
 const releaseHeight=1.497;
 function animate(b:number,ball:T.Mesh,active=b>=140.63){
   ball.scale.setScalar(1);
   ball.quaternion.identity();
   shell.visible=active;
   if(!shell.visible)return false;
   traffic(b);
   const u=(a:number,d:number)=>smooth(a,d,b),p=(a:number,d:number)=>ramp(a,d,b);
   let eye:XYZ=[0,0,11],target:XYZ=[0,0,0],roll=0,blur=1.39,rush=.069,fov=45;
   const flight=u(149.46,150.62),dock=u(148.82,151.32);
   rails.visible=b<151.75;
   rails.position.copy(station);
   rails.position.y-=10*u(149.61,151.75);
   rigs.visible=b>=146.33;
   rigs.position.y=-22*(1-u(146.33,149.95));
   if(rigs.visible){
    const q1=sin((b-150.86)*1.33),q2=sin((b-152.04)*1.18);
    const p1=cos((b-150.7)*1.14),p2=cos((b-151.16)*1.29);
    const ready=u(156.21,158.27);
    // The sling slides onto the ball from behind, and backs away before
    // release. Keep its centres on the original two musical landing marks.
    const release=(a:number)=>.69*(u(a-.26,a)-u(a+.28,a+.61));
    const reachLeft=.69*(1-u(150.53,150.79))+release(152.16);
    const reachRight=.69*(u(153.1,153.38)-u(153.62,153.88))+release(158.41);
    // Load the first hook and let the second give under the catch.
    const give=(at:number)=>1.25*(b-at)*Math.max(0,1-((b-at)/.36)**2)**3;
    const hoist=lerp(releaseHeight,5.986,u(158.41,159.82));
    left.draw(lerp(-1.29*q1,3.87,u(154.7,157.56)),1.03-.74*p1+.96*(1-u(150.62,152.16))+give(152.16),q1,0,0,0,reachLeft);
    right.draw(lerp(-1.19*q2,-1.72,ready),lerp(.834-.59*p2,hoist,ready)-give(153.62),q2*(1-ready),0,0,0,reachRight);
    left.hold.getWorldPosition(anchors[0]).z+=reachLeft;
    right.hold.getWorldPosition(anchors[1]).z+=reachRight;
   }
   if(dock<1){
    // Decelerate the rail camera before it hands off to the crane.
    const coast=(end:number,span=.25)=>b<=end-span?b:b>=end+span?end:end-(end+span-b)**2/(4*span);
    // Roll in along the lead-in rails; match speed at the original first arch.
    const q=b<140.63?.055*(Math.exp((b-140.63)/(.055*10.02))-1):ramp(140.63,150.65,coast(150.65));
    ball.position.set(...point(q));
    const tangent=V(...point(q+.003)).sub(V(...point(q))).normalize();
    const side=V(0,1,0).cross(tangent).normalize();
    const normal=tangent.clone().cross(side).normalize();
    const r=(ball.geometry as T.SphereGeometry).parameters.radius;
    const rest=Math.sqrt((r+railRadius)**2-halfGauge**2)/normal.y-drop+.002;
    const h=lerp(rest,.146,arc(frac(b)));
    ball.position.y+=h;
    const center=ball.position.toArray() as XYZ;
    const relative=(l:number,y:number,z:number)=>V(...center).addScaledVector(side,l).add(V(0,y,0)).addScaledVector(tangent,z).toArray() as XYZ;
    target=center;
    const view=p(140.63,143.78),swing=u(143.26,146.08);
    const follow=.428+1.319+3.25*(1-u(139.42,141.58));
    eye=relative(.046*sin(view*TAU),.086+.156*out(view),-follow);
    roll=.048*arc(view);fov=54+2*arc(view);rush=.16+.03*arc(view);
    if(swing>0){
     // Stay on one side of the rails. Average the track either side of the
     // carriage so the camera does not inherit the ball's bounce or yaw.
     const w=ramp(143.78,150.62,coast(150.62));
     const pathCenter=V(...point(q-.075)).lerp(V(...point(q+.075)),.5).lerp(V(...point(q)),.31);
     const settle=u(143.78,145.61);
     pathCenter.lerp(ball.position,1-settle);
     target=[pathCenter.x+.379*flight,pathCenter.y+1.30*flight,pathCenter.z-.35*(1-w)*settle+.925*flight];
     // Begin the turn inside the last gold hoop. Wait until the lens has
     // cleared its rim to slide out on the same side as the following bend.
     const start=V(...eye).sub(ball.position),end=V(-5.24,2.39+1.7*arc(w),2.16);
     const yaw=lerp(Math.atan2(start.x,start.z),Math.atan2(end.x,end.z),swing);
     const pitch=lerp(Math.asin(start.y/start.length()),Math.asin(end.y/end.length()),swing);
     const dist=start.length()*(end.length()/start.length())**u(144.23,146.08);
     eye=[target[0]+dist*cos(pitch)*sin(yaw),target[1]+dist*sin(pitch),target[2]+dist*cos(pitch)*cos(yaw)];
     fov=lerp(fov,46,swing);rush=lerp(rush,.095,swing);
     // Crush perpendicular to the rails and preserve the ball's volume.
     // Leave the camera on its dolly so it never inherits these impulses.
     if(b<149.55){
       const weight=u(143.78,143.91)*(1-u(149.31,149.55));
       const dt=b-Math.round(b);
       const press=smooth(-.122,.006,dt)*(1-smooth(.036,.159,dt));
       const spring=smooth(.10,.21,dt)*(1-smooth(.22,.43,dt));
       const scale=1+weight*(.06*spring-.105*press),width=1/Math.sqrt(scale);
       ball.quaternion.setFromUnitVectors(V(0,1,0),normal);
       ball.scale.set(width,scale,width);
       // At contact the two rail centres sit on either side of the pole.
       // Project the clearance back to world Y on the steep banked turns.
       const support=(r*scale+railRadius)*Math.sqrt(1-(halfGauge/(r*width+railRadius))**2);
       // On the tight uphill bend the outer tube curves above its tangent.
       const bend=.001+.013*smooth(.41,.58,tangent.y);
       const clearance=support/normal.y-drop+bend;
       const hop=.17*Math.max(0,arc(frac(b))-.145);
       ball.position.y+=weight*(clearance+hop-h);
     }
    }
    // Keep sparks at the edge of the face while the lens circles the ball.
    const sight=V(...eye).sub(ball.position),distance=sight.length(),offset=V(0,0,0);
    sight.normalize();
    sparks.forEach((o,i)=>{
     const a=frac(b*1.79+seed(i*2.012));
     o.position.set(...lateral(q-a*.042,(i%2?1:-1)*(.127+.33*a),-.32+.736*arc(a)*seed(i)));
     const depth=offset.subVectors(o.position,ball.position).dot(sight);
     const gap=offset.addScaledVector(sight,-depth).length()-r*(1-depth/distance);
     o.scale.setScalar((.26+.83*seed(i+6))*(1-a)*(1-flight)*smooth(-.04,.08,gap))
    });
    eye=fromTrack(eye).toArray() as XYZ;
    target=fromTrack(target).toArray() as XYZ;
    ball.position.applyQuaternion(heading).add(station);
    ball.quaternion.premultiply(heading);
    if(flight>0){
     ball.position.lerp(anchors[0],flight);
     ball.position.y+=1.57*arc(flight);
    }
   }
   if(dock>0){
    const railEye=eye,railTarget=target;
    if(b>=150.62){
     // Match both hooks' velocities while keeping the apex on its beat.
     const transfer=u(152.16,153.62);
     ball.position.copy(anchors[0]).lerp(anchors[1],transfer);
     ball.position.y+=2.88*4*transfer*(1-transfer);
     ball.position.z+=.465*arc(transfer);
    }
    // Keep both hooks visible through the entire relay, then close in.
    if(b<158.41){
     const d=u(150.62,154.65),close=u(154.65,158.41);
     const height=1.36+.48*u(151.24,152.8)-.97*u(152.8,155.76);
     target=[lerp(-.98+1.51*d,.47,close),lerp(height,1.74,close),0];
     eye=[lerp(-1.86+3.11*d,.647,close),lerp(2.98,2.41,close),lerp(10.5,3.2,close)];
     if(dock<1){
      eye=lerp3(railEye,eye,dock);
      target=lerp3(railTarget,target,dock);
      rush=lerp(rush,.069,dock);
     }
     fov=lerp(46,43.5,close);blur=1.39+.79*close;
    }else{
     // Ease out of the close-up, rejoining the original arc and framing
     // well before the next shot's record cue.
     const t=p(158.41,161),d=t*(1-(1-ramp(0,.51,t))**2);
     const kickoff=u(158.41,160.24);
     const initial=V(.68,releaseHeight,-.2);
     const vFov=43.5;
     const focal=540/Math.tan(vFov*PI/360);
     const zDist=.351*focal/145*1.032;
     const stop=V((502-960)*zDist/focal,1.14+(540-364)*zDist/focal,7-zDist);
     ball.position.copy(initial).lerp(stop,d);
     ball.position.y+=1.996*4*d*(1-d);
     eye=[.647*(1-kickoff),2.41-1.27*kickoff,3.2+3.8*kickoff];
     target=[.47*(1-kickoff),1.14+.6*(1-kickoff)+1.857*arc(d),0];
     roll=-.04*arc(d);fov=vFov;blur=2.18;rush=.069*(1-kickoff)+.212*arc(d)
    }
   }
   s.aim(eye,target,fov,roll,blur,rush,ball.position.toArray() as XYZ);
   return true
 }
 return animate
}
