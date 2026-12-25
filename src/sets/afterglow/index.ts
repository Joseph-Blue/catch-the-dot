import {cast} from '../../acting/eyes';
import * as T from 'three';
import type {FrameState,SetInstance} from '../../types';
import {V,free,ease,makeUniforms,progress as r,target,lerp} from './helpers';
import {tables} from './tables';
import {sea} from './sea';
import {vessel} from './vessel';
import {galaxy} from './galaxy';
import {migration} from './flight';
import {lights} from './lights';
import {choices} from './choice';
import {grade} from './grade';
import {deckLoad,hopLoad,wingLoad} from '../../acting/sea';

export function createAfterglow(renderer:T.WebGLRenderer):SetInstance {
  const u=makeUniforms();
  const world=new T.Scene();
  const cam=new T.PerspectiveCamera(39,16/9,.04,1250);
  const mirror=cam.clone();
  const reflectM=new T.Matrix4().makeScale(1,-1,1);
  const release=tables(renderer,u);
  const {dome,water}=sea(u);
  const {boat,ruby,center}=vessel(u);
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
    u.epoch.value=elapsed;
    u.tempo.value=beat;
    flight.draw(t);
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
    boat.updateMatrixWorld(true);
    u.boatPlace.value.copy(boat.position);
    ruby.position.copy(center).applyMatrix4(boat.matrixWorld);
    ruby.position.y+=.077+.039*Math.cos(phase*1.8);
    ruby.scale.setScalar(.397);
    if(t<205.424){
      const p=r(203.0765,205.424,t);
      const eye=ruby.position.clone();
      eye.y-=.045;
      shot(eye,-.48+.21*p,.068-.072*p,2.13+.29*p,38,.684,.584+.049*p,-.047+.062*p);
      light(.605,.117,.038);
      u.aperture.value=.014;
    }else if(t<208.675){
      const p=r(205.424,208.675,t);
      shot(V(.0,.59,0),-.115+.16*p,.16-.075*p,10.78+5.98*p,38,.744-.121*ease(.02,1,p),.634+.049*ease(.02,1,p),.016-.025*p);
      light(.126,.141,.067);
      u.aperture.value=.00046;
    }else if(t<216.03){
      const p=r(208.675,216.03,t);
      const drift=1-ease(208.675,210.55,t);
      shot(V(0,.34,0),-.53+.97*p,.916+.38*p,6.8+4.7*p+6.46*drift,39,
        .309+.18*ease(.58,1,p)+.315*drift,.494+.177*drift+.036*ease(213.45,214.42,t),.08);
      light(.12,.127,.061);
      u.aperture.value=.003;
      const ripple=(start:number)=>{const x=t-start;return x>0?Math.exp(-x*.61):0};
      u.ring.value.set(-.64,.1,(t-210.4)*1.72,ripple(210.4)*2.62);
      u.ring2.value.set(-.64,.1,(t-213.53)*2.91,ripple(213.53)*4.71);
      // Cut down to the waterline on the first syllable, before the beacons.
      if(t>=210.55&&t<213.45){
        const arc=r(210.55,213.45,t);
        // Peek over the near fold so the downward glance and blink stay visible.
        ruby.position.y+=(.138+.02*ease(210.55,211.84,t))*(1-ease(212.08,213.45,t));
        shot(V(-.24,.47,0),-1.11+.23*arc,.054-.085*arc,8.12-1.24*arc,30,.261+.0535*arc,.533-.019*arc);
        light(.958,.123,.044);
        u.aperture.value=.004;
      }
    }else if(t<219.22){
      const p=r(216.03,219.22,t);
      // Two short hops on 没关系, with a planted beat between them.
      const first=t<216.867;
      const q=first?r(216.132,216.81,t):r(216.946,217.68,t);
      ruby.position.y+=(first?.148:.201)*4*q*(1-q)+ruby.scale.y*hopLoad(t);
      shot(V(0,.6,0),.29-.29*p,.086+.091*p,8.86-1.85*p,42,.503+.017*ease(0,.69,p),.488+.173*ease(0,.69,p),-.046+.052*p);
      light(.273,.128,.062);
      u.aperture.value=.004;
    }else if(t<222.49){
      const p=r(219.22,222.49,t);
      shot(V(-.42,.77,0),-.93+.71*p,.281-.26*p,4.94+.53*p,43,.482,.681,.088-.15*p);
      light(.038,.092,.066);
      u.aperture.value=.0062;
    }else if(t<226.6217){
      const p=r(222.49,226.6217,t);
      ruby.position.y+=p*p*.87;
      shot(V(0,.78+.76*p*p,0),-.116+.306*p,.378-.315*p,8.6+3.93*p,43,.54,.625,-.11+.17*p);
      light(.497,.112,.071);
    }else if(t<229.013){
      const p=r(226.6217,229.013,t);
      ruby.position.y+=.87+3.65*p*p;
      shot(ruby.position,.27-1.27*p,.097-.7*p,4.612-.48*p,43,.5-.015*ease(.27,1,p),.553-.173*ease(.27,1,p),-.026-.67*p*p);
      light(.14,.211,.059);
      u.aperture.value=.0021;
      u.white.value=ease(.88,1,p)*.65;
    }else if(t<247.89){
      boat.visible=false;
      water.visible=false;
      u.flight.value=1.;
      const drive=t-229.013;
      u.cloudPan.value=.167+.0116*drive;
      u.dusk.value=.179+.82*ease(232.31,238.33,t);
      if(t<238.818){
        ruby.position.set(.0,.407+.367/1.17*wingLoad(t),.038).applyMatrix4(flight.leadMatrix);
        ruby.scale.setScalar(.367);
        const follow=V(0,.407,.038).applyMatrix4(flight.leadMatrix).multiplyScalar(.79);
        follow.y-=.19;
        if(t<232.3122){
          const p=r(229.013,232.3122,t);
          shot(follow,-.57+.78*p,.51-.27*p,6.63-2.17*p,48,.488,.43,-.21+.34*p);
          light(.193,.127,.11);
          u.white.value=.386*(1-ease(0,.169,p));
        }else if(t<235.5656){
          const p=r(232.3122,235.5656,t);
          shot(follow,1.51-.51*p,.59-.38*p,3.88+1.46*p,43,.49,.451-.069*Math.sin(Math.PI*p)**2,.082-.29*p);
          light(-1.091,.066,.088);
          u.aperture.value=.0075;
        }else if(t<237.1916){
          const p=r(235.5656,237.1916,t);
          shot(follow,.32-.43*p,1.29-.36*p,6.21+.83*p,51,.5,.45,.10-.25*p);
          light(-.68,.17,.073);
        }else{
          const p=r(237.1916,238.818,t);
          shot(follow,.19-.5*p,.27-.118*p,7.33+2.27*p,48,.5,.44,-.15+.38*p);
          light(.08,.1,.098);
        }
      }else if(t<241.6673){
        const p=r(238.818,241.6673,t);
        // Start over the centre fold. Clear the passengers on the high
        // wing as the paper rolls out from underneath the pilot.
        const lift=r(238.818,239.3,t);
        ruby.position.set(.14*Math.sin(2.9*p)+.32*(1-ease(238.84,239.13,t)),
          .31+.49*p+.412*(4*lift*(1-lift))**2,.02*Math.sin(p*4.));
        ruby.scale.setScalar(.436);
        shot(ruby.position,-.33+.72*p,-.09-.61*p,4.86-2.33*p,42,.5,.41,.23-.79*p);
        light(.021,.33,.06);
        u.white.value=.484*ease(.81,1,p);
      }else{
        const p=r(241.6673,247.89,t);
        const release=ease(.679,1,p);
        const retreat=1-Math.exp(-p*16.);
        ruby.position.set(0,0,0);
        ruby.scale.setScalar(.553+.16*retreat-.231*release);
        // Crane under the orbital plane in one continuous move. The near
        // flock wipes the frame while the orbit opens into the lunar match.
        const crane=ease(242.82,245.46,t);
        const rail=ease(243.28,245.52,t)*(1-ease(245.85,247.62,t));
        shot(ruby.position,-.56+.81*p,-.18+.23*Math.sin(p*5.2)-1.06*crane,
          3.94+11.74*retreat-4.99*release-6.28*rail,48-17*rail,
          .5+.145*release-.12*rail,.426-.179*release,-.53+.79*p-.39*release);
        light(.1,.16,.079);
        u.aperture.value=.001+.005*rail;
        u.white.value=.877*(1-ease(0,.077,p));
      }
    }else if(t<253.26){
      const p=r(247.89,253.26,t);
      ruby.position.y+=2.88*(1-ease(0,.33,p));
      // Carry some descent velocity into the catch, then a very low hop.
      const close=r(249.3,249.66,t),hop=r(249.76,250,t);
      ruby.position.y+=1.55*Math.max(249.66-t,0)*close*close
        +.397*deckLoad(t)+.066*4*hop*(1-hop);
      u.ring.value.set(-.64,.1,(t-249.66)*2.18,t<249.66?0:Math.exp(-(t-249.66)*1.31)*4.22);
      shot(V(0,.54,0),-.3+.21*p,.14-.088*p,11.5-2.4*p,39,.69,.65,-.006);
      light(.243,.132,.056+.015*ease(.03,.51,p));
    }else{
      const p=r(253.26,255.086,t);
      const rush=ease(.831,1,p);
      ruby.position.y+=.73*ease(.094,.93,p);
      shot(ruby.position,-.22+.43*p,.047,lerp(3.42-.71*p,.46,rush),43,.631+.120*ease(0,.77,p)-.251*rush,.601+.013*ease(0,.77,p)-.104*rush,.051-.09*p);
      light(.234,.136,.057);
      u.aperture.value=.012;
      u.edge.value=ease(.962,1,p)*.75;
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
