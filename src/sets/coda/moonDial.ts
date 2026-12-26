import * as T from 'three';
import type {FrameState} from '../../types';
import {createAfterglow} from '../afterglow';
import {free,quad,target} from '../afterglow/helpers';

// The circular edge of the passenger becomes the brass scale of the orrery.
// Keep the sea running outside the rim. Let the matched marble pick up
// studio light before the graduated scale travels over the boat.
const bezel=/* glsl */`
varying vec2 vUv;
uniform sampler2D moon;
uniform vec2 hub;
uniform float phase,aspect,reach;
float bell(float x,float width){return exp2(-x*x/(width*width));}
void main(){
  vec2 q=(vUv-hub)*vec2(aspect,1.);
  float r=length(q);
  float angle=atan(q.y,q.x);
  float open=phase*phase*(3.-2.*phase);
  float radius=mix(.134,reach,open);
  float d=r-radius;
  // Feather the moving rim over approximately one frame of travel.
  // The only aperture is radial, so it never strands a wedge of sky.
  float feather=.009+.022*4.*phase*(1.-phase);
  float alpha=1.-smoothstep(.0,.18,phase)*(1.-smoothstep(-feather,feather,d));
  if(alpha<.0001)discard;
  vec3 col=texture2D(moon,vUv).rgb;
  float turn=angle/6.2831853+.075*phase;
  float tick=abs(fract(turn*96.+.5)-.5);
  float hour=abs(fract(turn*12.+.5)-.5);
  float brass=.66+.34*cos(angle*3.+phase*5.);
  float scale=bell(tick,.043)*bell(d-.015,.006)+bell(hour,.007)*bell(d-.018,.016);
  float rail=bell(d-.002,.0022)+.67*bell(d-.024,.0011);
  float glow=bell(d-.005,.019);
  float glint=bell(length(q-radius*vec2(cos(1.98-7.*phase),sin(1.98-7.*phase))),.038);
  float gain=smoothstep(.058,.196,phase)*(1.-smoothstep(.71,.965,phase));
  col+=gain*(vec3(1.,.78,.37)*brass*(.89*rail+.53*scale+.23*glow)+vec3(1.,.96,.82)*glint);
  gl_FragColor=vec4(col,alpha);
}
`;

export function moonDial(renderer:T.WebGLRenderer,camera:T.PerspectiveCamera,passenger:T.Vector3){
  const sea=createAfterglow(renderer,{camera,passenger});
  const plate=target(1,1,false,0,false);
  const lens=new T.Camera(),point=new T.Vector3();
  const uniforms={
    moon:{value:plate.texture},phase:{value:0},aspect:{value:16/9},reach:{value:1},hub:{value:new T.Vector2()}
  };
  const rim=quad(bezel,uniforms);
  rim.material.transparent=true;
  return {
    draw(f:FrameState,phase:number){
      const dest=renderer.getRenderTarget(),auto=renderer.autoClear;
      try{
        plate.setSize(f.width,f.height);
        renderer.setRenderTarget(plate);
        sea.draw(f);
        renderer.setRenderTarget(dest);
        point.copy(passenger).project(camera);
        uniforms.hub.value.set(.5+.5*point.x,.5+.5*point.y);
        uniforms.phase.value=phase;
        uniforms.aspect.value=f.aspect;
        // Finish beyond the farthest corner even when the passenger
        // drifts off centre. The plate must already be clear at handoff.
        const {x,y}=uniforms.hub.value;
        uniforms.reach.value=Math.hypot((.5+Math.abs(x-.5))*f.aspect,.5+Math.abs(y-.5))+.045;
        renderer.autoClear=false;
        renderer.render(rim,lens);
      }finally{
        renderer.autoClear=auto;
        renderer.setRenderTarget(dest);
      }
    },
    dispose(){sea.dispose();plate.dispose();free(rim)}
  };
}
