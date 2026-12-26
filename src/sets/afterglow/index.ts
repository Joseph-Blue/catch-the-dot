import {cast} from '../../acting/eyes';
import * as T from 'three';
import type {FrameState,SetInstance} from '../../types';
import {V,free,ease,makeUniforms,progress as r,target,lerp} from './helpers';
import {tables} from './tables';
import {shore,travel} from './shore';
import {formation} from './escort';
import {sea} from './sea';
import {vessel} from './vessel';
import {galaxy} from './galaxy';
import {migration,pickup} from './flight';
import {lights} from './lights';
import {beaconCues,choices} from './choice';
import {grade} from './grade';
import {deckLoad,hopLoad,wingLoad} from '../../acting/sea';

// Match projected radii on the downbeat. Both lenses use the same 43° field.
export const boxDistance=3.05;
export function createAfterglow(renderer:T.WebGLRenderer,box?:{
  camera:T.PerspectiveCamera,passenger:T.Vector3
}):SetInstance {
  const u=makeUniforms();
  const world=new T.Scene();
  const cam=new T.PerspectiveCamera(39,16/9,.04,1250);
  const mirror=cam.clone();
  const reflectM=new T.Matrix4().makeScale(1,-1,1);
  const release=tables(renderer,u);
  const {dome,water}=sea(u);
  const {boat,ruby,center,nest}=vessel(u);
  const eyes=cast(ruby.material);
  const finish=grade(renderer,u);
  const flight=migration(u);
  const field=galaxy(u);
  const local=target(1,1,true,4);
  local.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType);
  const refl=target(1,1,true);
  refl.texture.generateMipmaps=true;
  refl.texture.minFilter=T.LinearMipmapLinearFilter;
  u.waterMap.value=refl.texture;
  world.add(dome,water,boat,ruby,lights(u),flight.cluster,field.group);
  const sampler=choices();
  const airborne=beaconCues.find(cue=>cue.line===76)!;
  world.add(sampler.group);
  const size=new T.Vector2();

  function shot(subject:T.Vector3,yaw:number,pitch:number,dist:number,fov:number,x=.5,y=.5,roll=0){
    const cos=Math.cos(pitch)*dist;
    cam.position.copy(subject).add(V(Math.sin(yaw)*cos,Math.sin(pitch)*dist,Math.cos(yaw)*cos));
    cam.up.set(0,1,0);
    cam.lookAt(subject);
    cam.rotateZ(roll);
    cam.fov=fov;
    cam.setViewOffset(size.x,size.y,(.5-x)*size.x,(.5-y)*size.y,size.x,size.y);
    cam.updateMatrixWorld(true);
    u.focus.value=dist;
  }
  function light(azimuth:number,elevation:number,radius:number){
    u.sun.value.set(Math.sin(azimuth),elevation,-Math.cos(azimuth)).normalize();
    u.sunSize.value=radius;
  }
  // Cut points follow the delivered vocal, then the roll and the double hit.
  // Every pose is reconstructed from absolute time, including the ripple phase.
  function direct(state:FrameState){
    const {t,beat}=state;
    const elapsed=t-203.0765;
    // Ease into the held reverse angle while the choices are being read.
    // The eyes, beat, lead wing, lyric commits and next downbeat stay live.
    const hold=ease(239.05,239.8,t)*(1-ease(airborne.leave,241.52,t));
    const fleetTime=lerp(t,240.72,.68*hold);
    u.epoch.value=fleetTime-203.0765;
    u.tempo.value=beat;
    flight.draw(t,fleetTime);
    field.draw(t);
    u.pulse.value=state.kick;
    u.heat.value=ease(213,232,t)*(1-ease(233,239,t));
    u.dusk.value=.32*ease(207,213,t)*(1-ease(213.8,218,t))+.93*ease(234,240,t)*(1-ease(244,248,t))+.84*ease(247.2,247.8,t);
    u.white.value=0;
    u.flight.value=0;
    u.skyRoll.value=.14*elapsed;
    u.cloudPan.value=.32+.0013*elapsed;
    u.edge.value=0;
    u.exposure.value=1.012;
    u.aperture.value=.001;
    u.ring.value.set(0,0,0,0);
    u.ring2.value.set(0,0,0,0);
    boat.visible=true;
    water.visible=true;
    const phase=elapsed*.99;
    boat.position.set(-.16*Math.sin(phase*.64),.039+.034*Math.sin(phase*2.34),.098*Math.cos(phase*.77));
    // Let the hull take the weight just as the first ripple leaves it.
    if(t>249.66&&t<250.18){
      boat.position.y-=.046*(ease(249.66,249.77,t)-ease(249.77,249.98,t))
        -.013*(ease(249.87,250.01,t)-ease(250.01,250.18,t));
    }
    boat.rotation.set(.044*Math.sin(phase*1.34),.11*Math.cos(phase*.92),.038*Math.sin(phase*1.49));
    // Fold the long hull inward as it becomes the first carousel miniature.
    const landing=nest.value=ease(254.45,255.086,t);
    const scale=.397/.34;
    boat.scale.setScalar(lerp(1,scale,landing));
    if(landing>0){
      const turn=Math.max(0,beat-624)*Math.PI;
      boat.rotation.set(boat.rotation.x*(1-landing),lerp(boat.rotation.y,-.102*Math.sin(turn/2),landing),
        lerp(boat.rotation.z,.055*Math.sin(turn),landing));
    }
    boat.updateMatrixWorld(true);
    u.boatPlace.value.copy(boat.position);
    ruby.position.copy(center).applyMatrix4(boat.matrixWorld);
    ruby.position.y+=.077+.039*Math.cos(phase*1.8);
    ruby.scale.setScalar(.397);
    if(t<pickup){
      const lens=shore(t,ruby.position);
      ruby.position.y+=lens.lift;
      if(t>=216.03&&t<219.22){
        const first=t<216.867;
        const q=first?r(216.132,216.81,t):r(216.946,217.68,t);
        ruby.position.y+=(first?.148:.201)*4*q*(1-q)+ruby.scale.y*hopLoad(t);
      }
      shot(lens.aim,lens.yaw,lens.tilt,lens.range,lens.fov,lens.x,lens.y,lens.roll);
      light(lens.sun,lens.height,lens.radius);
      u.aperture.value=lens.aperture;
      if(t<219.22){
        const ripple=(start:number)=>{const x=t-start;return x>0?Math.exp(-x*.61):0};
        u.ring.value.set(-.64,.1,(t-210.4)*1.72,ripple(210.4)*2.62);
        u.ring2.value.set(-.64,.1,(t-213.53)*2.91,ripple(213.53)*4.71);
      }
      u.flight.value=ease(228.24,pickup,t);
    }else if(t<247.89){
      boat.visible=false;
      water.visible=false;
      u.flight.value=1.;
      const drive=t-229.013;
      const board=ease(pickup,229.56,t);
      u.cloudPan.value=lerp(u.cloudPan.value,.167+.0116*drive,ease(pickup,230.24,t));
      u.dusk.value=.179*board+.82*ease(232.31,238.33,t);
      if(t<241.6673){
        ruby.position.set(.0,.407+.367/1.17*wingLoad(t),.038).applyMatrix4(flight.leadMatrix);
        // The wing picks up the rising pilot on the snare. Keep the pilot
        // framed while the camera rolls above the paper, then let it settle.
        const height=4.2*(1-ease(pickup,229.04,t))**1.6;
        const approach=V(.76*height,height,.84*height);
        ruby.position.add(approach);
        const p=r(238.818,241.6673,fleetTime),lift=r(238.818,239.3,t);
        const leap=ease(238.818,239.13,t);
        ruby.position.lerp(V(.14*Math.sin(2.9*p)+.32*(1-ease(238.84,239.13,t)),
          .31+.49*p,.02*Math.sin(p*4.)),leap);
        ruby.position.y+=.412*(4*lift*(1-lift))**2;
        ruby.scale.setScalar(lerp(.367,.436,leap));
        const follow=V(0,.407,.038).applyMatrix4(flight.leadMatrix).multiplyScalar(.79);
        follow.add(approach);
        follow.y-=.19;
        follow.lerp(ruby.position,leap);
        const {p:[a,b,c,d],mix}=formation(t);
        // Climb over the green passenger as the starboard wing banks up.
        const bank=ease(231.53,232.40,t)*(1-ease(232.55,233.21,t));
        // Leave the wingtip above the lyric and its token branches.
        const clear=ease(231.97,232.78,t)*(1-ease(235.32,236.24,t));
        let lens={aim:follow,
          yaw:mix(-.57+.78*a,1.51-.51*b,.32-.43*c,.19-.5*d),
          tilt:mix(.51-.27*a,.59-.38*b,1.29-.36*c,.27-.118*d)+.59*bank,
          range:mix(6.63-2.17*a,3.88+1.46*b,6.21+.83*c,7.33+2.27*d)+.83*bank+.94*clear,
          fov:mix(48,43,51,48),x:mix(.488,.49,.5,.5),
          y:mix(.43,.451-.069*Math.sin(Math.PI*b)**2,.45,.44)-.038*clear,
          roll:mix(-.21+.34*a,.082-.29*b,.10-.25*c,-.15+.38*d),
          sun:mix(.193,-1.091,-.68,.08),height:mix(.127,.066,.17,.1),radius:mix(.11,.088,.073,.098),
          aperture:mix(.001,.0075,.001,.001),lift:0};
        if(board<1){
          const sky=shore(t,ruby.position);
          sky.aim=ruby.position;
          sky.range*=.367/.397;
          lens=travel(sky,lens,board);
        }
        if(t>238.36){
          // Match the angular radius on both sides of the starburst.
          const flare=ease(241.18,241.6673,t);
          const close={aim:ruby.position,yaw:-.33+.72*p-.59*flare,tilt:-.09-.61*p+.32*flare,
            range:4.86-2.33*p+(3.94*.436/.553-2.53)*r(241.44,241.6673,t)**3,
            fov:42+6*flare,x:.5,y:.41+.016*flare,roll:.23-.79*p+.03*flare,
            sun:lerp(.021,.1,flare),height:lerp(.33,.16,flare),radius:lerp(.06,.079,flare),aperture:.001,lift:0};
          lens=travel(lens,close,ease(238.36,239.18,t));
        }
        shot(lens.aim,lens.yaw,lens.tilt,lens.range,lens.fov,lens.x,lens.y,lens.roll);
        light(lens.sun,lens.height,lens.radius);
        u.aperture.value=lens.aperture;
        u.white.value=.31*ease(pickup,229.013,t)*(1-ease(0,.169,a))
          +lerp(.484,.63,ease(241.18,241.6673,t))*ease(.81,1,r(238.818,241.6673,t));
      }else{
        const p=r(241.6673,247.89,t);
        const release=ease(.679,1,p);
        const settle=1-ease(241.6673,242.13,t);
        const retreat=(1-Math.exp(-p*16.))*(1-.63*settle);
        ruby.position.set(0,0,0);
        ruby.scale.setScalar(.553+.16*retreat-.231*release);
        // Crane under the orbital plane in one continuous move. The near
        // flock wipes the frame while the orbit opens into the lunar match.
        const crane=ease(242.82,245.46,t);
        const rail=ease(243.28,245.52,t)*(1-ease(245.85,247.62,t));
        shot(ruby.position,-.56+.81*p+.36*settle,-.18+.23*Math.sin(p*5.2)-1.06*crane-.2*settle,
          3.94+11.74*retreat-4.99*release-6.28*rail,48-17*rail,
          .5+.145*release-.12*rail,.426-.179*release,-.53+.79*p-.39*release);
        light(.1,.16,.079);
        u.aperture.value=.001+.005*rail;
        u.white.value=.63*(1-ease(0,.077,p));
      }
    }else{
      const p=r(247.89,253.26,t);
      ruby.position.y+=2.88*(1-ease(0,.33,p));
      // Carry some descent velocity into the catch, then a very low hop.
      const close=r(249.3,249.66,t),hop=r(249.76,250,t);
      ruby.position.y+=1.55*Math.max(249.66-t,0)*close*close
        +.397*deckLoad(t)+.066*4*hop*(1-hop);
      if(t<253.26)u.ring.value.set(-.64,.1,(t-249.66)*2.18,t<249.66?0:Math.exp(-(t-249.66)*1.31)*4.22);
      // Let the passenger rise for the ellipsis and return to the same seat
      // on beat 624. Keep the former lyric area clear until the type lifts.
      const exit=r(253.26,255.086,t);
      ruby.position.y+=.73*ease(.094,.93,exit);
      if(landing>0)ruby.position.lerp(V(0,(.56+.002*Math.sin(beat*Math.PI))*scale,0).add(boat.position),landing);
      const turn=lerp(.3,exit,ease(.20,.50,exit));
      const wide={aim:V(0,.54,0),yaw:-.3+.21*p,tilt:.14-.088*p,range:11.5-2.4*p,
        fov:39,x:.69,y:.65,roll:-.006,sun:.243,height:.132,radius:.056+.015*ease(.03,.51,p),aperture:.001,lift:0};
      const portrait={aim:ruby.position,yaw:-.22+.43*turn,tilt:.047+.007*landing,
        range:lerp(3.42-.71*exit,boxDistance*.397/.34,landing),
        fov:43,x:lerp(.631+.120*ease(0,.77,turn),.5,landing),y:lerp(.601+.013*ease(0,.77,turn),.5,landing),
        roll:.051-.09*turn,sun:.234,height:.136,radius:.057,aperture:.012,lift:0};
      let lens=travel(wide,portrait,ease(253.20,254.18,t));
      if(t<248.78){
        // Follow the same spark into the moon. The horizon enters from
        // below as the camera pulls away from the airborne pilot.
        const approach=ease(247.89,248.78,t);
        u.flight.value=1-ease(247.89,248.52,t);
        u.dusk.value=lerp(u.dusk.value,.999,u.flight.value);
        ruby.scale.setScalar(lerp(.1632,.397,approach));
        lens=travel({...wide,aim:ruby.position,tilt:-.55,range:4.55,x:.645,y:.247},wide,approach);
        lens.y+=.32*approach*(1-approach);
      }
      shot(lens.aim,lens.yaw,lens.tilt,lens.range,lens.fov,lens.x,lens.y,lens.roll);
      light(lens.sun,lens.height,lens.radius);
      if(t<248.78){
        const drift=ease(247.89,248.78,t);
        const moon=V(.29+.05*drift,.506-.054*drift,.5).unproject(cam).sub(cam.position).normalize();
        u.sun.value.lerp(moon,1-ease(248.62,248.78,t)).normalize();
      }
      u.aperture.value=lens.aperture;
      if(box){
        // The outer part of the iris still sees live water. Rebase the
        // miniature camera at the sea passenger, preserving scale and roll.
        cam.position.copy(box.camera.position).sub(box.passenger).multiplyScalar(scale).add(ruby.position);
        cam.quaternion.copy(box.camera.quaternion);
        cam.fov=box.camera.fov;
        cam.updateProjectionMatrix();
        cam.updateMatrixWorld(true);
        u.focus.value=cam.position.distanceTo(ruby.position);
      }
    }
    flight.renderEscort(cam,t);
    u.heart.value=ruby.scale.x;
    u.jewel.value.copy(ruby.position);
  }
  function show(camera:T.PerspectiveCamera){
    u.invProj.value.copy(camera.projectionMatrixInverse);
    u.invView.value.copy(camera.matrixWorld);
    renderer.render(world,camera);
  }
  function draw(state:FrameState){
    const previous=renderer.getRenderTarget();
    if(previous)size.set(previous.width,previous.height);else renderer.getDrawingBufferSize(size);
    const auto=renderer.autoClear;
    renderer.autoClear=true;
    local.setSize(size.x,size.y);
    refl.setSize(Math.ceil(size.x*.86),Math.ceil(size.y*.86));
    u.viewSize.value.copy(size);
    try{
      direct(state);
      eyes.apply(world,cam,state);
      sampler.direct(state.t,cam,ruby.position,size.y);
      if(water.visible){
        mirror.matrixAutoUpdate=false;
        mirror.matrix.copy(reflectM).multiply(cam.matrixWorld).multiply(reflectM);
        mirror.updateMatrixWorld(true);
        mirror.projectionMatrix.copy(cam.projectionMatrix);
        mirror.projectionMatrix.elements[9]*=-1;
        mirror.projectionMatrixInverse.copy(mirror.projectionMatrix).invert();
        water.visible=false;
        renderer.setRenderTarget(refl);
        show(mirror);
        water.visible=true;
      }
      renderer.setRenderTarget(local);
      show(cam);
      finish.draw(local,previous);
    }finally{
      eyes.restore();
      renderer.autoClear=auto;
      renderer.setRenderTarget(previous);
    }
  }
  return {draw,overlay:(c,f)=>sampler.labels(c,f.t),dispose(){free(world);release();finish.dispose();local.dispose();refl.dispose()}};
}
