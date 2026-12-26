import * as T from 'three';
import type {FrameState,SetInstance} from '../../types';
import {smooth,lerp,frac,ramp,arc} from '../../time';
import {Studio,XYZ,PI,TAU,sin,cos,exp,seed,group,mesh,box,dome,ring,cylinder,turn,tube,weld,paint,flat,V} from '../vinyl/studio';
import {glints,backdrop} from '../vinyl/accents';
import {carryDot,orchestraView} from '../vinyl/change';
import {drawRelay,hornIn} from '../vinyl/relay';
import {makeDrums} from '../vinyl/drums';

// Track units are beats. The eye, the machine and the ball share one physical
// corridor. A straight carriage of radial key valves leads to a bent cable loom.
const depth=(b:number)=>4.46*(205.28-b);
const bend=(b:number)=>{
  const w=smooth(211.2,213.9,b)*(1-smooth(217.55,219.89,b));
  return V(1.27*w*sin((b-212.14)*.936),.617*w*sin((b-212)*.824),depth(b));
};
const radial=(a:number,r:number)=>V(cos(a)*r,sin(a)*r,0);
const spoke=(b:number)=>-.49*PI+(b-207)*.834*PI;
const triple=(p:T.Vector3)=>p.toArray() as XYZ;
const pulse=(t:number)=>exp(-Math.abs(t)*7);
const orbit=(b:number)=>(b-211)*1.013;
function ballAt(b:number){
  const pos=bend(b);
  if(b<207){
    const u=smooth(204,207,b);
    pos.x+=lerp(-2.3,.0365,u)+2.33*sin(u*PI);
    pos.y+=lerp(-1.35,-1.164,u)+1.92*sin(u*PI);
  }else if(b<212){
    const i=Math.floor(b),p=frac(b);
    const from=radial(spoke(i),1.164),to=radial(spoke(i+1),i===211?0:1.164);
    pos.add(from.lerp(to,p)).addScaledVector(radial(spoke(i)+PI/2,.45),sin(p*PI));
  }else{
    const r=smooth(212,213.49,b)*(1-smooth(217.87,219.79,b));
    pos.add(radial(orbit(b),1.11*r));
    if(b>219.79)pos.x+=.97*arc((b-219.79)/1.98);
  }
  return pos;
}
function wheel(p:T.Object3D,m:T.Material,z:number,r:number,w:number,n=88){
  const o=ring(p,m,[0,0,z],r,w,n,10);
  o.rotation.x=PI/2;
  return o;
}
function horn(s:Studio,root:T.Group){
  const bell=group(root);
  const m=paint('#ffd478',.164,.927);m.side=T.DoubleSide;
  const profile=Array.from({length:49},(_,i)=>{
    const u=i/48;
    return [2.46+2.91*(1-u)**7+.61*(1-u)**2,-5.8*u] as [number,number];
  });
  turn(bell,m,0,0,profile,112).rotation.x=PI/2;
  wheel(bell,s.gold,.03,5.94,.218,144);
  wheel(bell,s.chrome,-.16,5.87,.117,144);
  wheel(bell,s.ultramarine,-.34,5.71,.216,144);
  wheel(bell,s.gold,-.42,5.51,.106,128);
  for(const i of [4,6,19,34,41,44]){
    wheel(bell,i===6||i===41?s.chrome:s.gold,profile[i]![1],profile[i]![0],.038,112);
  }
  const cage=group(root);
  for(let i=0;i<24;i++){
    const p=group(cage);p.rotation.z=i*TAU/24;
    const m=i%2?s.brass:s.ultramarine;
    tube(p,m,[[0,4,-2],[0,6.3,-2],[.26,7,-1],[.5,7.5,-.9],[.67,7.86,-1.2],[.67,8.23,-2],[1,9.61,-2]],.33,22,10);
    cylinder(p,s.chrome,[0,6.5,-1.92],.43,.61,18);
    cylinder(p,s.ebony,[.61,7.59,-1.01],.418,.42,18);
    dome(p,i%2?s.canary:s.ivory,[.48,7.69,-.66],.27,12);
  }
  weld(cage);weld(bell);
  const spark=glints(root,6);
  return (b:number)=>{
    cage.rotation.z=(b-204)*.25;
    for(let i=0;i<6;i++)spark(i,radial(i*PI/3-.61+(b-204)*.084,5.97).setZ(.243),b,3);
  };
}
function valve(s:Studio){
  const v=new T.Group();
  const base=group(v),slide=group(v);
  cylinder(base,s.ebony,[0,4.05,0],1.025,1.15,32);
  cylinder(base,s.brass,[0,3.56,0],.837,.961,36);
  cylinder(base,s.ultramarine,[0,3.35,0],.93,.295,32);
  ring(base,s.gold,[0,3.22,0],.94,.067,40);
  ring(base,s.chrome,[0,3.551,0],.94,.068,40);
  for(let i=0;i<6;i++){
    const a=TAU*i/6;
    cylinder(base,s.ivory,[.726*sin(a),3.048,.726*cos(a)],.102,.14,6);
  }
  cylinder(slide,s.chrome,[0,1.1,0],.573,2.14,40);
  cylinder(slide,s.brass,[0,.386,0],.813,.621,40);
  for(const t of [.654,.729])ring(slide,s.chrome,[0,t,0],.797,.047,34);
  cylinder(slide,s.gold,[0,.161,0],1.17,.245,44);
  cylinder(slide,s.ultramarine,[0,.017,0],1.046,.062,48);
  ring(slide,s.chrome,[0,.073,0],1.123,.084,48);
  ring(slide,s.bright,[0,-.009,0],.937,.037,48);
  cylinder(slide,s.ivory,[0,.006,0],.842,.075,46);
  ring(slide,s.lacquer,[0,-.034,0],.683,.037,48);
  cylinder(slide,s.canary,[0,-.037,0],.362,.018,36);
  weld(slide);weld(base);return v;
}
function carriage(s:Studio,root:T.Group){
  const pipes=group(root);
  const bank=valve(s);
  for(let i=0;i<14;i++){
    const p=group(pipes);p.rotation.z=i*TAU/14;
    const z=depth(209.15);
    cylinder(p,i%2?s.ebony:s.brass,[0,4.48,z],1.24,25.46,20).rotation.x=PI/2;
    cylinder(p,i%2?s.gold:s.ultramarine,[0,3.4,z],.467,25.46,20).rotation.x=PI/2;
    for(let j=0;j<5;j++){
      const d=depth(207.5+j);
      cylinder(p,s.chrome,[0,3.4,d],.54,.372,20).rotation.x=PI/2;
      dome(p,s.bright,[0,2.889,d],.109,10);
    }
  }
  for(let i=0;i<6;i++){
    const z=depth(206.5+i);
    wheel(pipes,s.gold,z,3.062,.354);
    wheel(pipes,s.chrome,z+.052,2.749,.101);
    wheel(pipes,s.ultramarine,z+.288,2.889,.088);
    wheel(pipes,s.bright,z-.14,2.709,.034);
  }
  weld(pipes);
  const hammers=Array.from({length:5},(_,i)=>{
    const b=207+i;
    const hub=group(root,0,0,depth(b));hub.rotation.z=spoke(b)-PI/2;
    const slides=Array.from({length:4},(_,n)=>{
      const leaf=bank.clone();leaf.rotation.z=n*PI/2;hub.add(leaf);
      if(n>0)leaf.scale.setScalar(.864);
      return leaf.children[1]!;
    });
    const bounce=ring(hub,s.bright,[0,1.542,0],1,.019,52);
    return {b,slides,bounce};
  });
  return (b:number)=>{
    for(const hammer of hammers){
      const dt=b-hammer.b,p=pulse(dt);
      hammer.slides[0]!.position.y=2.678-1.07*p;
      for(let i=1;i<4;i++){
        hammer.slides[i]!.position.y=3.07-.63*pulse(dt+.58+i*.23);
      }
      hammer.bounce.visible=dt>=0&&dt<.433;
      if(hammer.bounce.visible){
        hammer.bounce.position.y=1.544-.86*dt;
        hammer.bounce.scale.setScalar(.78+2.62*dt);
      }
    }
  };
}

function coils(s:Studio,root:T.Group){
  // Each helix is formed on the same curved axis as the camera. Small chase
  // lamps are threaded on the inlaid enamel channels, not a post-process.
  const loom=group(root);
  const sapphire=paint('#2736af',.237,.747);
  const violet=paint('#6d24de',.23,.553);
  const neon=flat('#80fff7');
  const phase=(b:number)=>.63*(b-212)+.118*sin((b-212)*.986);
  const guide=(b:number,angle:number,r:number)=>bend(b).add(radial(angle+phase(b),r));
  // Fluted sheet with a continuous profile. Each brass inlay shares its
  // boundary precisely with its neighbours, even in the two tight bends.
  const profile=[
    [0,2.738],[.022,2.704],[.053,2.719],[.081,2.793],
    [.106,2.831],[.149,2.797],[.219,2.692],[.304,2.604],
    [.395,2.551],[.516,2.53],[.639,2.549],[.76,2.602],
    [.879,2.697],[.926,2.772],[.951,2.804],[.97,2.768],[1,2.738],
  ];
  const slices=188;
  for(let i=0;i<14;i++){
    const stride=profile.length;
    const points=new Float32Array((slices+1)*stride*3);
    const indices:number[]=[];
    const geo=new T.BufferGeometry();
    for(let j=0;j<stride;j++){
      for(let k=0;k<=slices;k++){
        const b=211.42+8.419*k/slices;
        const a=TAU/14*(i+profile[j]![0]!);
        const p=guide(b,a,profile[j]![1]!);
        p.toArray(points,(k*stride+j)*3);
        if(k<slices&&j<stride-1){
          const w=k*stride+j;
          indices.push(w,w+1,w+stride,w+1,w+stride+1,w+stride);
        }
      }
    }
    geo.setAttribute('position',new T.BufferAttribute(points,3));
    geo.setIndex(indices);
    geo.addGroup(0,4*slices*6,0);
    geo.addGroup(4*slices*6,9*slices*6,1);
    geo.addGroup(13*slices*6,3*slices*6,2);
    geo.computeVertexNormals();
    loom.add(new T.Mesh(geo,[i%2?s.gold:s.chrome,i%3?sapphire:violet,i%2?s.brass:s.ultramarine]));
  }
  const join=group(loom);join.position.copy(bend(211.46));
  wheel(join,s.brass,0,2.737,.318);
  wheel(join,s.chrome,.15,2.546,.118);
  wheel(join,s.bright,0,2.449,.043);
  const loops=Array.from({length:7},(_,j)=>{
    const b=212.25+j*1.036;
    const rack=group(root);rack.position.copy(bend(b));
    const forward=bend(b-.02).sub(bend(b+.02)).normalize();
    rack.quaternion.setFromUnitVectors(V(0,0,1),forward);
    const g=group(rack);
    wheel(g,j%2?s.chrome:s.brass,0,2.511,.174,72);
    wheel(g,s.ebony,0,2.393,.104,72);
    wheel(g,j%2?neon:s.bright,0,2.341,.056,72);
    for(let i=0;i<14;i++){
      const p=group(g);p.rotation.z=i*TAU/14;
      cylinder(p,i%2?s.gold:s.ultramarine,[0,2.66,0],.21,.89,10);
      dome(p,i%2?s.bright:neon,[0,2.206,0],.145,10);
      box(p,s.chrome,[0,2.501,.21],[.155,.54,.084],0);
    }
    return weld(g);
  });
  const bulbs=Array.from({length:84},(_,j)=>dome(root,j%3?s.bright:s.canary,[0,0,0],.091,10));
  const glint=glints(root,14);
  return (b:number)=>{
    loops.forEach((g,i)=>{g.rotation.z=(i%2?-1:1)*b*.174});
    for(let i=0;i<bulbs.length;i++){
      const v=211.71+7.96*frac(b*.118+Math.floor(i/14)*.16666667+(i%3)*.043);
      const pos=guide(v,TAU*i/14,2.344);
      bulbs[i]!.position.copy(pos);
      if(i<14)glint(i,pos,b,1.647);
    }
  };
}
function iris(s:Studio,root:T.Group){
  const hub=group(root,0,0,depth(219.78));
  wheel(hub,s.gold,0,3.008,.478);
  wheel(hub,s.chrome,.247,2.659,.106);
  wheel(hub,s.ultramarine,.372,2.74,.117);
  const leaves=Array.from({length:14},(_,i)=>{
    const leaf=group(hub);leaf.rotation.z=i*TAU/14;
    const hinge=group(leaf,0,2.597,0);
    // Coaxial shutters with a bevelled gold edge.
    const shape=new T.Shape();
    shape.moveTo(-.631,0);shape.lineTo(.631,0);shape.lineTo(.091,-2.527);
    shape.quadraticCurveTo(0,-2.69,-.091,-2.527);shape.closePath();
    mesh(hinge,new T.ExtrudeGeometry(shape,{depth:.091,bevelThickness:.068,bevelSize:.039,bevelSegments:2}),
      i%2?s.ivory:s.canary,0,0,.02);
    tube(hinge,s.gold,[[-.61,0,.169],[-.307,-1.347,.169],[-.06,-2.49,.169]],.064,6,8);
    cylinder(hinge,s.chrome,[0,0,.13],.139,1.07,14).rotation.z=PI/2;
    dome(hinge,i%2?s.ultramarine:s.lacquer,[0,-.521,.176],.164,20);
    return weld(hinge);
  });
  return (b:number)=>{
    hub.rotation.z=.64*b+1.3*smooth(218.69,220.07,b);
    for(let i=0;i<leaves.length;i++)leaves[i]!.rotation.x=1.835*smooth(218.94+(i%2)*.17,219.816,b);
  };
}

function celebration(s:Studio,p:T.Object3D){
  const bits=Array.from({length:111},(_,i)=>{
    const m=[s.ivory,s.canary,s.lacquer,s.chrome,s.ultramarine][i%5]!;
    if(i%8)return box(p,m,[0,0,0],[.163,.366,.03],0);
    const points:XYZ[]=Array.from({length:23},(_,j)=>[.119*sin(j*.516),.059*j,.119*cos(j*.516)]);
    return tube(p,m,points,.039,24,6);
  });
  return (b:number,land:boolean)=>{
    const age=b-219.88;
    for(let i=0;i<bits.length;i++){
      const o=bits[i]!,u=age-seed(i)*.43;
      o.visible=u>0;
      if(!o.visible)continue;
      const a=i*2.78+.354*u,r=1.1+u*(.58+seed(i+17)*2.67),h=1.16*seed(i+44);
      if(land){
        o.position.set(r*cos(a),7.16-h*3.463-(u-1.11)**2*1.81,r*sin(a)+2.86);
      }else{
        o.position.set(r*cos(a),r*sin(a),depth(219.89)-(u+.05)*(1.134+h*4.28));
      }
      o.rotation.set(i+u*4.136,u*3.572,a+u*1.205);
      o.scale.setScalar(smooth(0,.21,u)*(1-smooth(222.667,223.996,b)));
    }
  };
}

export function createTurbine(renderer:T.WebGLRenderer):SetInstance{
  const s=new Studio(renderer);
  const machine=group(s.world);
  const sky=backdrop(machine);
  const enter=horn(s,machine),pound=carriage(s,machine),twist=coils(s,machine),open=iris(s,machine);
  const ball=dome(machine,s.dotPaint,[0,0,0],.506,64);
  const beam=new T.PointLight('#ffee99',6.25,5.11);
  const rim=new T.PointLight('#aba9ff',9.71,6.27);
  machine.add(beam,rim);
  const tail=Array.from({length:12},(_,j)=>dome(machine,j%2?s.canary:s.bright,[0,0,0],.057,14));
  const burst=celebration(s,s.world);
  const landing=makeDrums(s);
  const drumDot=landing.dot;
  const rear=orchestraView(s,renderer);
  const house=s.world.background;
  machine.traverse(o=>{o.castShadow=false;o.receiveShadow=false});
  // Turn the tunnel's light tent into the camera space of the overhead rig.
  // At full cover the highlights follow the same arc on both sides of the cut.
  const drop=7.788,topStart=8.307,roll=.05;
  const landingLens=new T.PerspectiveCamera();
  landingLens.position.set(-.00974,topStart-drop,-.157);
  landingLens.lookAt(0,0,0);landingLens.rotateZ(roll);
  const landingInverse=landingLens.quaternion.clone().invert();
  const key=s.key.position.clone(),fill=s.rim.position.clone();
  function draw(f:FrameState){
    const b=f.beat,land=b>=221.66;
    s.world.background=house;
    landing.base.position.set(0,0,0);
    const pass=smooth(220.57,221.66,b);
    s.world.environmentRotation.set(0,0,0);
    s.key.position.copy(key);s.rim.position.copy(fill);
    machine.visible=!land;
    landing.base.visible=land;
    s.key.castShadow=land;
    if(land){
      landing.draw(f,'bird',0);
      const u=ramp(221.66,224,b);
      // One measured crane out from the red wipe. Keep the struck head close
      // before widening to the original overhead composition at beat 224.
      const fly=smooth(221.71,223.999,b);
      // Roll out the last part of the crane travel while the skin starts
      // to yield. At beat 224 both lenses and the loaded snare now agree.
      const settle=smooth(223.43,224,b);
      const rise=u+(1-u)*settle;
      const load=smooth(223.8,224,b);
      const pos=V(0,lerp(drop,.437,rise**1.57)-.244*load,lerp(3.83,4.41,fly));
      drumDot.position.copy(pos);
      drumDot.scale.set(1+.126*load,1-.211*load,1+.126*load);
      // Start at the same apparent radius as the tunnel exit. Let the ball
      // fall away first, then ease the crane into its full upward travel.
      const top=lerp(topStart,13.718,rise*smooth(221.66,222.58,b));
      const target=V(0,lerp(pos.y,.212,fly),pos.z-4.093*fly*(top-pos.y-.244*load)/13.281);
      const eye=V(lerp(landingLens.position.x,.012,settle),top,target.z+landingLens.position.z);
      s.aim(triple(eye),triple(target),50,lerp(roll,.188,settle),.692+.56*(1-fly),.231*(1-fly),triple(pos.clone().lerp(target,settle)));
    }else{
      sky('#32ecd9','#1748ef',b*.414,.169,.412);
      enter(b);pound(b);twist(b);open(b);
      const pos=ballAt(b);
      ball.position.copy(pos);
      const impact=b>206.5&&b<211.5?pulse(b-Math.round(b)):0;
      ball.rotation.z=spoke(Math.round(b))-PI/2;
      ball.scale.set(1+.161*impact,1-.223*impact,1+.161*impact);
      beam.position.copy(pos).add(V(-.76,1.59,1.71));
      beam.intensity=(4.958+f.kick*4.156)*(1-pass);
      rim.intensity=9.71*(1-pass);
      rim.position.copy(pos).add(V(.54,-.78,-2.468));
      const start=1-smooth(204,206.85,b),spiral=smooth(211.23,212.74,b)*(1-smooth(218.5,219.95,b));
      const rush=smooth(220.01,221.66,b);
      const range=lerp(1.038+.313*start-.112*spiral,.136,rush);
      const eye=bend(b-range);
      eye.x+=start*3.224;
      eye.y+=start*1.248;
      // Reverse dolly out of a ball-size match cut on the first drum strike.
      const lift=1-smooth(204,205.632,b);
      eye.lerp(pos.clone().add(V(2.364,.491,3.431)),lift);
      const axis=pos.clone().sub(eye).normalize();
      for(let i=0;i<tail.length;i++){
        const dt=.134+i*.029;
        const q=ballAt(b-dt);
        const radius=smooth(205.68,206.47,b)*(1-smooth(219.7,220.29,b));
        tail[i]!.visible=radius>0;
        tail[i]!.position.copy(q).add(radial(3.155*b+.39*i,.428+.43*i/13));
        // Fade the trail where it would cross the red silhouette.
        const off=tail[i]!.position.clone().sub(eye);
        const gap=off.clone().cross(axis).length()/off.dot(axis)*pos.distanceTo(eye);
        tail[i]!.scale.setScalar((1-i/13)*radius*smooth(.517,.737,gap));
      }
      // The pistons throw the ball from wall to wall. Track the centreline
      // rather than whip the camera toward every impact and every turn.
      const target=bend(b).lerp(pos,.087+.598*start+.29*lift+.039*spiral+.913*rush);
      const fov=61+5*spiral-11*start-11*rush;
      const tilt=.054*start+.05*rush;
      s.aim(triple(eye),triple(target),fov,tilt,.625+.63*start,.172+.194*spiral+.109*f.kick,triple(pos));
      if(pass>0){
        const relative=s.camera.quaternion.clone().multiply(landingInverse);
        const rotation=new T.Quaternion().slerp(relative,pass);
        s.world.environmentRotation.setFromQuaternion(rotation);
        s.key.position.applyQuaternion(rotation);s.rim.position.applyQuaternion(rotation);
      }
    }
    burst(b,land);
    if(b<204){
      const horn=rear.capture(f,ball);
      machine.visible=false;
      landing.base.visible=true;
      s.key.castShadow=true;
      landing.draw(f,'snap',ramp(200,204,b));
      const lift=smooth(hornIn,204,b);
      carryDot(s,drumDot,horn,smooth(203.24,203.97,b),.72*lift);
      const y=5.31*lift*lift;
      landing.base.position.y=-y;drumDot.position.y+=y;
      drawRelay(s,renderer,f,drumDot,horn,smooth(203.41,203.99,b));
      return;
    }
    s.draw(renderer,f);
  }
  return {draw,dispose(){rear.dispose();s.dispose()}};
}
