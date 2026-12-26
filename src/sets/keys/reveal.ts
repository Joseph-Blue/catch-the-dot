import * as T from 'three';
import type {FrameState} from '../../types';
import type {Studio} from '../vinyl/studio';

type Backstage={stage:T.Group,ball:T.Mesh,draw:(f:FrameState)=>void};

// Behind each opening, the following set is already moving on its own
// camera. Only the outgoing set carries the ball until the two paths meet.
export function reveal(s:Studio,renderer:T.WebGLRenderer){
 const target=new T.WebGLRenderTarget(1,1,{samples:4});
 const key=new T.Vector3(),aim=new T.Vector3();
 return {
  prepare(f:FrameState,next?:Backstage){
   if(!next)return;
   const before=renderer.getRenderTarget(),shadows=renderer.shadowMap.enabled;
   key.copy(s.key.position);aim.copy(s.key.target.position);
   try{
    next.stage.visible=true;
    next.draw(f);
    next.ball.visible=false;
    target.setSize(f.width,f.height);
    renderer.shadowMap.enabled=true;
    renderer.setRenderTarget(target);
    renderer.render(s.world,s.camera);
   }finally{
    renderer.setRenderTarget(before);
    renderer.shadowMap.enabled=shadows;
    s.key.position.copy(key);s.key.target.position.copy(aim);
    next.ball.visible=true;
    next.stage.visible=false;
   }
   // Only the shared camera pass adds the lens treatment and grain.
   s.world.background=target.texture;
  },
  dispose(){target.dispose()}
 };
}
