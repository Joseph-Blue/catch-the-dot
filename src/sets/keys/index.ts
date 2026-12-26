import * as T from 'three';
import type {FrameState,Orchestra} from '../../types';
import {carryDot} from '../vinyl/change';
import {smooth} from '../../time';
import {Studio} from '../vinyl/studio';
import {mkKeyboard,TypeCase} from './type';
import {response,typing,pistons,cascade} from './response';
import {makeCatch} from './catch';
import {openKey} from './message';
import {reveal} from './reveal';

export function createKeys(renderer:T.WebGLRenderer){
 const s=new Studio(renderer),type=new TypeCase(),keys=mkKeyboard(s);
 const keyboard={stage:keys.stage,draw:(f:FrameState)=>keys.draw(f.beat,f.kick,f.t)};
 const launch=makeCatch(s,type),press=pistons(s,type),wheel=cascade(s,type);
 const reply=response(s,type);
 const shots=[keyboard,reply,typing(s),press,wheel,launch];
 const change=reveal(s,renderer);
 const paper=new T.Color('#fff4d6');
 return {
  draw(f:FrameState,rear?:Orchestra){
   const {beat:b,t}=f;
   const selected=b<3.8?0:b<8.62?1:b<11.76?2:t<7.28?3:t<9.86?4:5;
   const next=selected===0&&b>openKey?reply:selected===2&&t>4.76?press:selected===3&&t>6.97?wheel:selected===4&&t>9.63?launch:undefined;
   for(const set of shots)set.stage.visible=false;
   s.key.position.set(-4,selected===0?10:7,selected===0?4:8);s.key.target.position.set(0,0,0);
   s.world.background=paper;
   if(next===reply)s.key.position.set(-4,7,8);
   change.prepare(f,next);
   if(next===reply){
    const turn=smooth(3.43,3.8,b);
    s.key.position.set(-4,10-3*turn,4+4*turn);
   }
   shots[selected].stage.visible=true;
   if(selected===1&&b>8.12){
    shots[2].stage.visible=true;
    shots[2].draw(f);
   }
   shots[selected].draw(f);
   if(rear)carryDot(s,launch.ball,rear,smooth(35.46,36,b));
   s.draw(renderer,f);
  },
  dispose(){change.dispose();s.dispose()}
 };
}
