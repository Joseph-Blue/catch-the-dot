import * as T from 'three';
import {carryDot,keysUp,keysDown,drumsIn} from '../vinyl/change';
import {mechanism,liveStrings} from './mechanism';
import {Studio, PI, TAU, group, box, cylinder, ring, dome, paint, flat, weld, type XYZ} from '../vinyl/studio';
import type {FrameState, SetInstance, Orchestra} from '../../types';
import {clamp, lerp, smooth, mod, frac} from '../../time';

// Upright with the front board removed. Key, hammer and camera are all
// evaluated from the beat grid, so scrubbing needs no physics warm-up.
export function createPiano(renderer:T.WebGLRenderer):SetInstance {
  const s=new Studio(renderer);
  const fixed=group(s.world);
  const felt=paint('#b11231',.82), wood=paint('#c87a41',.41), navy=paint('#0d146e',.29);
  const spark=flat('#ffca09'), jade=paint('#13d0b3',.28,.23), flare=s.gold.clone();
  for(const m of [spark,jade,flare]){ m.transparent=true; m.depthWrite=false; }
  const width=.94, pivot=-1.65, depth=4.5;
  const ball=dome(s.world,s.dotPaint,[0,0,0],.465,64);
  const low=-18,high=18, span=38;
  s.key.position.set(-3.4,10,4.5);
  s.key.shadow.camera.left=-9;
  s.key.shadow.camera.right=9;
  s.key.shadow.camera.updateProjectionMatrix();
  s.ivory.color.set('#f2e2bd');
  s.world.background=new T.Color('#1e32c2');
  const updateMechanism=mechanism(s,fixed,width);
  box(fixed,s.ultramarine,[0,-.95,.2],[span,.86,5.7],.11);
  box(fixed,s.ebony,[0,-.56,.5],[span,.16,4.9]);
  box(fixed,s.gold,[0,-.74,3.04],[span,.05,.05]);
  box(fixed,s.lacquer,[0,-.9,3.06],[span,.15,.06]);
  box(fixed,s.ultramarine,[0,.18,-1.52],[span,.76,.43],.08);
  box(fixed,s.gold,[0,.55,-1.28],[span,.07,.08]);
  box(fixed,felt,[0,.14,-1.24],[span,.18,.14]);
  box(fixed,s.brass,[0,2.9,-2.32],[span,.25,.15]);
  box(fixed,s.lacquer,[0,3.41,-2.31],[span,.4,.32],.08);
  box(fixed,s.ebony,[0,3.77,-2.4],[span,.34,.5]);
  box(fixed,s.gold,[0,3.96,-2.36],[span,.08,.61],.035);
  const keys:T.Group[]=[], hammers:T.Group[]=[], strings:ReturnType<typeof liveStrings>[]=[];
  for(let i=low;i<=high;i++){
    const x=i*width;
    const note=group(s.world,x,0,pivot);
    box(note,s.ivory,[0,-.18,depth/2],[width-.024,.36,depth],.048);
    box(note,wood,[0,-.366,depth/2],[width-.05,.073,depth-.12],.023,1);
    box(note,s.gold,[0,-.257,depth-.001],[width-.14,.025,.013],.004,1);
    const active=i>=-6&&i<=4&&i%2===0;
    if(active)keys.push(weld(note));
    else fixed.attach(note);
    if(![2,6].includes(mod(i+6,7))){
      box(fixed,s.ebony,[x+width/2,.18,-.279],[.55,.49,2.03],.052);
      box(fixed,navy,[x+width/2,.415,-.33],[.455,.035,1.89],.015,1);
    }
    // Each note has three strings, a capstan, a pivot screw and a felt head.
    for(const side of [-1,0,1]){
      if(!active)cylinder(fixed,side===0?s.chrome:s.gold,[x+side*.112,1.95,-2.19],.023,3.14,9);
      cylinder(fixed,s.gold,[x+side*.112,2.93+side*.082,-2.14],.044,.18,12).rotation.x=PI/2;
    }
    if(mod(i+6,7)===0){
      box(fixed,s.brass,[x-.46,1.7,-2.09],[.137,2.95,.2],.061,1);
      for(const y of [.83,2.65])cylinder(fixed,s.chrome,[x-.46,y,-1.955],.068,.12,12).rotation.x=PI/2;
    }
    box(fixed,s.canary,[x,.63,-1.54],[.57,.19,.46],.04,1);
    const arm=group(s.world,x,.71,-1.59);
    box(arm,wood,[0,.68,0],[.16,1.46,.17],.041,1);
    box(arm,s.gold,[0,.47,.065],[.075,.84,.056],.02,1);
    box(arm,s.ebony,[0,.07,0],[.315,.35,.27],.067,1);
    cylinder(arm,s.chrome,[0,0,.15],.098,.095,18).rotation.x=PI/2;
    box(arm,felt,[0,1.26,0],[.49,.505,.405],.13,2);
    box(arm,s.ivory,[0,1.26,-.18],[.512,.477,.31],.15,2);
    box(arm,s.brass,[0,1.26,.212],[.352,.09,.034],.016,1);
    arm.rotation.x=.48;
    if(active){
      hammers.push(weld(arm));
      strings.push(liveStrings(s,x));
    } else fixed.attach(arm);
  }
  weld(fixed);
  const impact=group(s.world);
  ring(impact,spark,[0,.01,0],.48,.026,48,7);
  for(let j=0;j<9;j++){
    const a=TAU*j/9;
    const glint=group(impact,Math.sin(a)*.61,.08,Math.cos(a)*.61);
    glint.rotation.order='YXZ';
    glint.rotation.y=a;
    glint.rotation.x=1.07;
    box(glint,j%3===0?jade:flare,[0,0,0],[.047,.23,.047],.021,1);
  }
  weld(impact);
  impact.children.forEach(child=>{ child.castShadow=false; });
  // Move the complete upright, including the working action, under the
  // falling soloist. Its lens and key light stay with the player.
  const sky=s.world.background;
  const parts=s.world.children.filter(o=>o!==ball&&o!==s.key&&o!==s.rim&&o!==s.key.target);
  const rig=group(s.world);
  rig.add(...parts);
  return {
    draw(f:FrameState,rear?:Orchestra){
      s.world.background=sky;
      rig.position.set(0,0,0);
      ball.scale.setScalar(1);
      const b=clamp(f.beat-44,0,6), u=b/6;
      const step=clamp((frac(b)-.082)/.918), last=smooth(5,6,b);
      const x=(b-3)*2*width, z=1.83+.19*Math.sin(b*PI*.8)+.46*last;
      let y=.465+4*step*(1-step)*(.99+.18*Math.cos(Math.floor(b)*2.5)+.55*Math.floor(b/5))+.77*last;
      const current=Math.min(5,Math.round(b));
      for(let j=0;j<6;j++){
        const age=b-j;
        const dip=smooth(0,.074,age)*(1-smooth(.074,.286,age));
        const strike=smooth(.006,.14,age)*(1-smooth(.14,.51,age));
        const angle=dip*(j===5?.087:.065);
        keys[j].rotation.x=angle;
        hammers[j].rotation.x=.48-.69*strike+.046*smooth(.38,.53,age)*(1-smooth(.53,.75,age));
        strings[j](age);
        if(j===current){
          y-=(z-pivot)*Math.tan(angle);
          impact.visible=f.beat>=44&&age>=0&&age<.44;
          const hitZ=1.83+.19*Math.sin(j*PI*.8);
          impact.position.set((2*j-6)*width,-(hitZ-pivot)*Math.tan(angle)+.03,hitZ);
          impact.rotation.x=angle;
          const r=.66+.72*smooth(0,.44,age);
          spark.opacity=jade.opacity=flare.opacity=1-smooth(.19,.44,age);
          impact.scale.set(r,r,r);
        }
      }
      updateMechanism(b);
      ball.position.set(x,y,z);
      const view:XYZ=[x-3.8+2.67*u,4.58+.77*u,7.45+.33*u];
      const aim:XYZ=[x+.74*(1-u),.79+.45*u,lerp(.98,2.29+.19*Math.sin(4.8*PI),u*u)];
      s.aim(view,aim,38,0,1.14,0,[x,y,z]);
      s.key.position.set(x-3.4,10,4.5);
      s.key.target.position.x=x;
      if(rear){
        const exit=f.beat>47;
        const stowed=exit?smooth(keysDown,drumsIn,f.beat):1-smooth(keysUp,44,f.beat);
        rig.position.set(0,-14.45*stowed,5.05*stowed);
        carryDot(s,ball,rear,exit?smooth(49.6,drumsIn,f.beat):1-smooth(43.71,44,f.beat));
      }
      s.draw(renderer,f);
    },
    dispose(){s.dispose();}
  };
}
