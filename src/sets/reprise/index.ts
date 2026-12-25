import {postage} from '../postage';
import * as T from 'three';
import {Studio,PI,cos,sin,dome,mesh,group,paint} from '../vinyl/studio';
import {glints} from '../vinyl/accents';
import {clamp,smooth,lerp,arc,ramp,hash,out} from '../../time';
import type {FrameState} from '../../types';
import {makeRocket} from './rocket';
import {kickCamera,speedLines} from './ignition';
import {accelerator,platform,sign} from './props';
import {sky,gasGiant} from './space';

function letterStorm(s:Studio) {
  // A bank of sheets unrolls at the camera on the handoff to the press.
  const page=new T.PlaneGeometry(2.92,2.05,24,8);
  const paper=page.getAttribute('position');
  for(let j=0;j<paper.count;j++){
    const x=paper.getX(j),y=paper.getY(j);
    paper.setZ(j,.15*cos(x*2.84-y*.6)+x*y*.2);
  }
  page.computeVertexNormals();
  const white=paint('#fff9e9',.79),pale=paint('#ffde93',.73);
  white.side=pale.side=T.DoubleSide;
  const sheets=Array.from({length:31},(_,j)=>mesh(s.world,page,j%4===1?pale:white));
  const seal=postage(400),mat=seal.material;mat.side=T.DoubleSide;
  const hero=mesh(s.world,page,mat);hero.castShadow=false;
  return (b:number)=>{
    for(const [j,o] of sheets.entries()){
      const q=ramp(396.8+2.43*hash(j),399.08+hash(54+j)*2.6,b);
      o.visible=q>.001&&q<1;
      if(!o.visible)continue;
      const a=2.4*j+q;
      const rad=(.18+q*(4.6+hash(j+2)*6.6));
      o.position.set(rad*cos(a)*1.54,rad*sin(a),9.2+q*14);
      o.scale.setScalar(.16+q*.77);
      o.rotation.set(q*5+j*9.1,3.4*q-2.3,j+4*q);
    }
    const k=ramp(398.65,399.93,b);
    hero.visible=k>.001;
    if(hero.visible){
      seal.update(b);
      hero.position.set(2.26*arc(k),-5.93*(1-k)**1.9,14.82+4.58*k);
      hero.scale.setScalar(.05+4*k*k);
      hero.rotation.set(2.62*(1-k),1.71*(1-k),-.94+1.13*k);
    }
  };
}

export function createReprise(renderer:T.WebGLRenderer){
  const s=new Studio(renderer);
  const rocket=makeRocket(s),body=rocket.root;
  const ball=dome(body,s.dotPaint,[0,2.6,0],.72,72);
  const clouds=sky(s),stage=platform(s),gates=accelerator(s);
  const marquee=sign(s),planet=gasGiant(s),letters=letterStorm(s);
  const glint=glints(group(s.world),14);
  const shine=new T.Vector3(),axis=new T.Vector3(),face=new T.Vector3();
  const splash=Array.from({length:30},(_,i)=>dome(body,i%2?s.bright:s.canary,[0,0,0],.082,10));
  // The beat score is absolute so a seek into any cut has the same motion
  // as a full run, including the plume, smoke, sign bulbs and orbital pass.
  function draw(f:FrameState){
    const {beat:b,kick,t}=f;
    const hit=gates(b);
    const land=1-smooth(.01,.28,Math.abs(b-361.84));
    const lift=smooth(365.86,367.64,b);
    const thrust=clamp(.11*smooth(364,364.5,b)+.42*smooth(364.9,365.32,b)+.51*smooth(365.65,366.06,b));
    const base=-.21*land-.28*arc(ramp(364.8,366.2,b));
    stage(b,base-lift*15);
    const signRoot=marquee(t,b);
    letters(b);
    rocket.fire(b,thrust);
    ball.position.set(0,2.6+(1-ramp(360,361.83,b)**1.42)*1.43+.25*(1-ramp(360,360.5,b))**2,0);
    ball.scale.set(1+.09*land,1-.17*land,1+.09*land);
    body.visible=true;body.position.set(0,b<368?base:0,0);
    body.rotation.set(0,0,0,'ZXY');body.scale.setScalar(1);
    for(const [i,spark] of splash.entries()){
      const u=ramp(361.78,362.59+hash(i)*.64,b);
      spark.visible=u>0&&u<1;
      if(!spark.visible)continue;
      const a=i*2.39996,r=.79+(1-(1-u)**2)*(1.48+hash(1+i)*1.86);
      spark.position.set(r*cos(a),2.22+arc(u)*(.44+hash(i+52)*1.12),r*sin(a));
      spark.scale.setScalar(arc(u));spark.scale.y*=i%3?1:3;
    }
    const n=b-360;
    if(b<370){
      // Rise with the ball. Begin the crane move early enough that the
      // first gate passes below us without a cut or a new horizon.
      const down=smooth(360,361.83,b),reveal=smooth(361.76,364.52,b);
      const ignition=smooth(363.78,365.68,b),chase=smooth(365.56,367.72,b);
      const bank=smooth(366.61,369.28,b),exit=smooth(368.04,370,b);
      body.position.x=(-.57*chase+1.58*bank)*(1-exit);
      body.position.y+=(1.02*chase-.95*bank)*(1-exit);
      body.rotation.x=.16*chase*(1-exit);
      body.rotation.y=.34*chase-.62*bank+.57*exit;
      body.rotation.z=-.94*bank*(1-exit);
      const y=lerp(ball.position.y+.10*arc(ramp(360,361.8,b))-.11*down-2.42*reveal-.06*ignition+.31*bank,.56,exit);
      const d=lerp(4.68+.82*down+6.44*reveal-1.48*ignition+3.65*chase-3.09*bank-.18*land,Math.hypot(9.18,3.46),exit);
      const a=lerp(.03+.89*down-.65*reveal-.52*chase+.47*bank,Math.atan2(9.18,3.46),exit);
      const az=lerp(.43*sin(n*.76)-.17*bank,-.36,exit);
      s.aim([d*cos(a)*sin(az),y+d*sin(a),d*cos(a)*cos(az)],[0,y,0],
        39+reveal*3+3.7*chase+1.3*exit,lerp(.07*sin(n*.94),.075,exit),1.03,.21*land+.23*lift,
        [body.position.x,.75*reveal+ball.position.y*(1-reveal)+base+1.6*exit,.38*reveal*(1-exit)]);
    }else if(b<379.73){
      // Swing continuously through the wider spacing in the middle of the
      // accelerator, banking off the tail as the last gates fall away.
      const front=ramp(370,373.21,b),aft=ramp(375.66,379.73,b);
      const swing=smooth(373.08,375.75,b),arcAngle=PI*swing;
      const release=smooth(377.75,379.68,b);
      const az=-.36+.88*front+.22*swing+.46*aft-.68*release;
      const radius=3.46-.61*swing+7.82*sin(arcAngle)-.92*aft+8.75*release;
      const y=9.74+1.24*arc(front)-17*swing-2.42*arc(aft)+8.96*release;
      const rush=smooth(378.63,379.73,b);
      body.rotation.y=.29+1.11*front-.68*swing+1.32*aft;
      body.rotation.x=.86*release;
      body.rotation.z=-.69*release;
      // The camera lags the last burst of thrust. The exhaust leads
      // the eye up into the next shot of the flipping sign.
      const eject=10.6*smooth(378.51,380.04,b);
      body.position.set(.28*eject,1.38*rush+eject,-.12*eject);
      s.aim([radius*sin(az),y,radius*cos(az)],[0,.56+1.8*release,0],
        47-3*front+12.5*swing-.46*hit-8.5*release,.075-.21*front+.21*swing-.13*aft,
        1.04,.18+.14*hit+.17*rush,[0,2.35*(1-swing)+3.28*release,1.1*release]);
    }else if(b<387.5){
      // The empty strip between the raised marquee and the line of type
      // becomes a flight lane. Pull up just as the sign releases.
      const anticipate=out((b-379.73)/2.87),turn=smooth(381.7,386.79,b);
      const p=ramp(382.63,387.5,b);
      const fling=smooth(386.52,387.55,b);
      const accent=1-smooth(.01,.44,Math.abs(b-384));
      s.aim([-5.21+turn*8.64,-2.17+turn*3.62,7.2+anticipate*6.1-.27*accent],
         [-4.22+4.22*anticipate,-.26-.48*turn,.67],42-.36*kick,
         -.088+.146*turn,1.06-.52*smooth(382.54,383.07,b),.07*accent+.14*fling,[0,0,1.08+2.4*fling]);
      body.visible=p>0;
      if(body.visible){
        // Define the approach in the moving sign camera's view plane.
        // Render the ship at real depth so the foil and iris can overlap.
        const u=-58+765*p*(1.5-.5*p*p),v=711+8*sin(p*8)-217*fling;
        const focus=540/Math.tan(s.camera.fov*PI/360);
        const depth=9.42-1.27*p,scale=(40+7*p)*depth/(.72*focus);
        body.scale.setScalar(scale);
        // A tiny overshoot carries the turn's angular velocity across
        // the matched cut. The local roll lands on the next camera's axis.
        const pivot=ramp(386.1,387.5,b);
        const bank=-1.55+1.397*smooth(0,1,pivot)+1.12*pivot*pivot*(1-pivot);
        body.rotation.set(.42+.005*fling,3.133*p,bank);
        body.quaternion.premultiply(s.camera.quaternion);
        body.position.set((u-960)/focus,(540-v)/focus,-1)
          .multiplyScalar(depth).applyQuaternion(s.camera.quaternion).add(s.camera.position)
          .sub(shine.set(0,2.6*scale,0).applyQuaternion(body.quaternion));
      }
    }else{
      // A single elliptic pass in front of the ringed planet. The hull
      // banks into the turn, rolls upright, then pitches to face the lens.
      const q=clamp((b-387.5)/8.5),a=2*PI*q-.31;
      const follow=smooth(389.6,396,b);
      const bank=smooth(394,396.7,b),center=smooth(394.65,396.84,b);
      const shoot=smooth(396.86,399.26,b),last=ramp(396,400,b);
      const lift=smooth(390.7,393.11,b)*(1-smooth(394.76,396.4,b));
      const x=-6.64*cos(a),y=3.84*sin(a)-.79+2.21*lift;
      body.position.set(x*(1-center),y*(1-center),9.4+.81*sin(a)*(1-center)+1.12*last);
      body.rotation.set(lerp(.47+.13*sin(a),1.57-.021*shoot,bank),2.86+4*q+.86*last,
        -a-.62*(1-smooth(387.5,389,b))-.31*bank);
      body.scale.setScalar(.74+.13*smooth(387.5,390,b)-.34*shoot);
      ball.position.y+=12.2*shoot;
      const eyeX=(x*.88-1.26)*(1-center),eyeY=(y*.72+1.25)*(1-center)+.21*center;
      const aimX=.46*x*(1-center),aimY=(.45*y-.69)*(1-center)-.65*lift;
      const roll=(-.11+.19*sin(a-.6))*(1-center)-.22*center*(1-last);
      s.aim([eyeX,eyeY,25.83-5.37*follow],[aimX,aimY,9.4],
        43-3*follow-3.7*arc(last),roll,1.11*(1-smooth(398.6,399.5,b)),.13+.27*arc(shoot),
        [body.position.x,body.position.y,10.5+1.8*center+shoot*6]);
    }
    // Follow the lacquer surface, racking back to the engine while
    // trailing it and to the three letters before the ship returns.
    if(body.visible){
      const gaze=1-smooth(374.18,375.1,b)+smooth(378.27,378.71,b)*(1-smooth(379,379.56,b))
        +smooth(382.63,383.04,b);
      face.copy(ball.position).multiplyScalar(body.scale.x).applyQuaternion(body.quaternion).add(body.position);
      const depth=face.sub(s.camera.position).dot(s.camera.getWorldDirection(axis))-.6*body.scale.x;
      s.uniforms.focal.value=lerp(s.uniforms.focal.value,depth,.92*gaze);
    }
    kickCamera(s,t);
    planet(b);
    clouds(b);
    if(signRoot.visible)signRoot.updateMatrix();
    for(let i=0;i<14;i++){
      if(signRoot.visible){
        shine.set((i-7)*.92,2.06*cos(i*PI)+.15*sin(i+b*2),1.2).applyMatrix4(signRoot.matrix);
      }else{
        shine.set(.88*cos(i*1.6),1.44*sin(i*2.49)+.62,.68*sin(i*.576));
        shine.applyQuaternion(body.quaternion).multiplyScalar(body.scale.x).add(body.position);
      }
      glint(i,shine,b,.88,b<361.6||b>386.72&&b<387.5?0:1);
    }
    s.draw(renderer,f);
  }
  function overlay(c:CanvasRenderingContext2D,f:FrameState){
    const lift=smooth(365.69,367.8,f.beat);
    axis.set(0,lerp(-1.37,1.43,lift),0).applyMatrix4(body.matrixWorld).project(s.camera);
    speedLines(c,f.t,960*(1+axis.x),540*(1-axis.y));
  }
  return {draw,overlay,dispose:()=>s.dispose()};
}
